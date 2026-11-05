import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export interface Config { dataDir: string; dbPort: number; apiPort: number; dbPassword: string }
function port(value: string | undefined, fallback: number): number {
  const result = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(result) || result < 1024 || result > 65535) throw new Error('Invalid local port');
  return result;
}
export function loadConfig(): Config {
  const id = createHash('sha256').update(projectRoot).digest('hex').slice(0, 12);
  const dataDir = process.env.QF_DATA_DIR ?? join(homedir(), '.quizflow-local', id);
  if (!isAbsolute(dataDir)) throw new Error('QF_DATA_DIR must be absolute');
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  chmodSync(dataDir, 0o700);
  const file = join(dataDir, 'config.json');
  if (!existsSync(file)) {
    try { writeFileSync(file, JSON.stringify({ dbPassword: randomBytes(32).toString('hex') }) + '\n', { mode: 0o600, flag: 'wx' }); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
  chmodSync(file, 0o600);
  const saved: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!saved || typeof saved !== 'object' || !('dbPassword' in saved) || typeof saved.dbPassword !== 'string' || !/^[a-f0-9]{64}$/.test(saved.dbPassword)) {
    throw new Error('Local configuration invalid; preserve existing files and restore configuration');
  }
  return { dataDir, dbPassword: saved.dbPassword, dbPort: port(process.env.QF_DB_PORT, 55432), apiPort: port(process.env.QF_API_PORT, 3000) };
}
