// Dependency-free bootstrap: usable before node_modules exists.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';

const root = fileURLToPath(new URL('../', import.meta.url));
const settingsFile = path.join(root, '.local', 'launcher.json');
export function validateNode(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  if (major !== 24 || minor < 22 || (minor === 22 && patch < 1)) {
    throw new Error(`需要 Node.js >=24.22.1 且 <25；目前 ${version}。請依 README 更新 Node.js。`);
  }
}
export function parseArgs(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === '--build') options.build = true;
    else if (flag === '--setup-only') options.setupOnly = true;
    else if (flag === '--check') options.check = true;
    else if (flag === '--runtime-dir' || flag === '--data-dir') {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw new Error(`${flag} 需要完整路徑。`);
      options[flag === '--runtime-dir' ? 'runtimeDir' : 'dataDir'] = value;
    } else throw new Error(`不支援參數 ${flag}。可用 --check、--build、--setup-only、--runtime-dir 路徑、--data-dir 路徑。`);
  }
  return options;
}
export function resolveSettings(project, options, saved, env, platform = process.platform, home = homedir()) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const id = createHash('sha256').update(project).digest('hex').slice(0, 12);
  const legacy = p.join(home, '.quizflow-local', id);
  const fallback = platform === 'win32' && /[^\x00-\x7f]/.test(home)
    ? p.join(env.SystemDrive || 'C:', '\\QuizFlowLocal', `openspec-${id}`)
    : legacy;
  const runtimeDir = options.runtimeDir || env.QF_RUNTIME_DIR || saved.runtimeDir || fallback;
  const dataDir = options.dataDir || env.QF_DATA_DIR || saved.dataDir ||
    (existsSync(p.join(legacy, 'config.json')) ? legacy : p.join(runtimeDir, 'data'));
  for (const [label, location] of Object.entries({ runtimeDir, dataDir })) {
    if (typeof location !== 'string' || !p.isAbsolute(location)) throw new Error(`${label} 必須是完整路徑。`);
    const relative = p.relative(p.resolve(project), p.resolve(location));
    if (!relative || (!relative.startsWith(`..${p.sep}`) && relative !== '..' && !p.isAbsolute(relative))) {
      throw new Error(`${label} 必須在專案之外，避免資料與憑證進入 Git。`);
    }
    if (platform === 'win32' && (!/^[A-Za-z]:[\\/]/.test(location) || /[<>"|?*\x00-\x1f]/.test(location))) throw new Error(`${label} 必須是有效的本機磁碟路徑。`);
    if (platform === 'win32' && /[^\x00-\x7f]/.test(location)) {
      throw new Error(`${label} 在 Windows 必須使用純英文路徑。既有資料請先停止服務並完整備份，參考 docs/LOCAL-SETUP.md。`);
    }
  }
  return { runtimeDir: p.normalize(runtimeDir), dataDir: p.normalize(dataDir) };
}
function privateDirectory(directory) {
  const created = !existsSync(directory);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (process.platform === 'win32' && created) {
    try {
    const identity = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      '[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value'], { encoding: 'utf8', windowsHide: true });
    const sid = identity.stdout?.trim();
    if (identity.status !== 0 || !/^S-1-\d+(?:-\d+)+$/.test(sid || '')) throw new Error('無法確認目前使用者，未啟動資料庫。');
    const result = spawnSync('icacls.exe', [directory, '/inheritance:r', '/grant:r', `*${sid}:(OI)(CI)F`, '*S-1-5-18:(OI)(CI)F'], { stdio: 'pipe', windowsHide: true });
    if (result.status !== 0) throw new Error('無法設定新資料目錄權限，未啟動資料庫。請選擇自己有權限的英文路徑。');
    } catch (error) {
      // Only remove our new empty directory, never existing files or a data tree.
      try { rmdirSync(directory); } catch { /* preserve any concurrently created contents */ }
      throw error;
    }
  }
}
export async function checkPorts(env) {
  const values = ['QF_WEB_PORT', 'QF_API_PORT', 'QF_DB_PORT'].map((key, i) => Number(env[key] ?? [5173, 3000, 55432][i]));
  if (new Set(values).size !== values.length) throw new Error('網站、API、資料庫必須使用三個不同連接埠。');
  for (const port of values) {
    if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('連接埠必須是 1024–65535 的整數。');
    await new Promise((resolve, reject) => {
      const server = createServer();
      server.once('error', () => reject(new Error(`連接埠 ${port} 已被使用或無法綁定。若 QuizFlow 已啟動，請使用原網站；不要重複開啟或強制關閉不明程序。`)));
      server.listen({ host: '127.0.0.1', port, exclusive: true }, () => server.close(resolve));
    });
  }
}
function pnpm(command, env, capture = false) {
  // Only fixed commands from this file enter cmd.exe; user paths travel in env.
  const result = process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', `pnpm.cmd --config.virtual-store-dir="%QF_PACKAGE_DIR%" ${command}`], { cwd: root, env, encoding: 'utf8', windowsVerbatimArguments: true, stdio: capture ? 'pipe' : 'inherit' })
    : spawnSync('pnpm', [`--config.virtual-store-dir=${env.QF_PACKAGE_DIR}`, ...command.split(' ')], { cwd: root, env, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit' });
  if (result.error || result.status !== 0) throw new Error(command === '--version' ? '無法執行 pnpm.cmd／pnpm。請安裝 pnpm 11.25.0 並重新開啟終端機。' : `pnpm ${command} 未完成。請查看上方錯誤並依 docs/LOCAL-SETUP.md 排錯；既有資料保留。`);
  return result.stdout?.trim();
}
export function installedStore(text, project) {
  let value;
  if (text.trimStart().startsWith('{')) value = JSON.parse(text).virtualStoreDir;
  else value = text.match(/^virtualStoreDir:\s*(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g, '');
  if (typeof value !== 'string' || !value) throw new Error('無法辨識既有套件目錄，請參考「既有安裝」排錯；不會覆寫 node_modules。');
  return path.resolve(project, 'node_modules', value);
}
export async function main(args = process.argv.slice(2)) {
  const options = parseArgs(args);
  validateNode(process.versions.node);
  const saved = existsSync(settingsFile) ? JSON.parse(readFileSync(settingsFile, 'utf8')) : {};
  const settings = resolveSettings(root, options, saved, process.env);
  const env = { ...process.env, PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH || ''}`,
    QF_DATA_DIR: settings.dataDir, npm_config_virtual_store_dir: path.join(settings.runtimeDir, 'packages'),
    TEMP: path.join(settings.runtimeDir, 'tmp'), TMP: path.join(settings.runtimeDir, 'tmp'), TMPDIR: path.join(settings.runtimeDir, 'tmp') };
  // Do not silently recreate an existing modules tree with a different store.
  const modules = path.join(root, 'node_modules', '.modules.yaml');
  if (existsSync(modules)) {
    const previous = installedStore(readFileSync(modules, 'utf8'), root);
    if (process.platform === 'win32' && (!/^[A-Za-z]:[\\/]/.test(previous) || /[<>"|?*\x00-\x1f]/.test(previous))) throw new Error('既有套件目錄不是有效的本機磁碟路徑。');
    if (process.platform === 'win32' && /[^\x00-\x7f]/.test(previous)) throw new Error('既有套件目錄含中文。請先停止此專案，再依 docs/LOCAL-SETUP.md 的「既有安裝」步驟處理；啟動器不會自動刪除它。');
    env.npm_config_virtual_store_dir = previous;
  }
  env.QF_PACKAGE_DIR = env.npm_config_virtual_store_dir;
  if (pnpm('--version', env, true) !== '11.25.0') throw new Error('需要 pnpm 11.25.0。請依 README 安裝指定版本。');
  if (!options.setupOnly) await checkPorts(env);
  console.log(`Node.js ${process.versions.node} / pnpm 11.25.0\n資料位置：${settings.dataDir}\n教師密碼檔：${path.join(settings.dataDir, 'teacher-password.txt')}`);
  if (options.check) { console.log('環境預檢通過（尚未安裝套件或啟動服務）。'); return; }
  privateDirectory(settings.runtimeDir);
  privateDirectory(settings.dataDir);
  mkdirSync(env.TEMP, { recursive: true, mode: 0o700 });
  mkdirSync(path.dirname(settingsFile), { recursive: true });
  writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + '\n', { mode: 0o600 });
  pnpm('install --frozen-lockfile', env);
  if (options.build || !existsSync(path.join(root, 'dist', 'web', 'index.html'))) pnpm('build', env);
  if (options.setupOnly) { console.log('環境準備完成。再次雙擊啟動器即可啟動。'); return; }
  console.log('啟動中；請保持視窗開啟，按 Ctrl+C 停止。資料不會刪除。');
  const child = spawn(process.execPath, ['--import', 'tsx', 'tools/dev.ts'], { cwd: root, env, stdio: 'inherit' });
  // Windows console broadcasts Ctrl+C to parent and child; do not terminate the parent before DB cleanup.
  const interrupt = () => { if (process.platform !== 'win32') child.kill('SIGINT'); };
  const terminate = () => child.kill('SIGTERM');
  process.on('SIGINT', interrupt);
  process.on('SIGTERM', terminate);
  try {
    process.exitCode = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) => resolve(code ?? (signal === 'SIGINT' ? 130 : 1)));
    });
  } finally { process.off('SIGINT', interrupt); process.off('SIGTERM', terminate); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { console.error(`啟動失敗：${error.message}`); process.exitCode = 1; });
}
