import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import path from 'node:path';
import { parseArgs, validateNode, resolveSettings, checkPorts, installedStore } from '../tools/launch.mjs';

test('reject unsupported Node releases and unknown/missing arguments', () => {
  for (const version of ['24.20.0', '25.0.0', '22.22.1']) assert.throws(() => validateNode(version));
  validateNode('24.22.1');
  validateNode('24.23.0');
  assert.throws(() => parseArgs(['--lan']));
  assert.throws(() => parseArgs(['--data-dir']));
  assert.deepEqual(parseArgs(['--build', '--setup-only']), { build: true, setupOnly: true });
});

test('explicit and saved data locations survive subsequent starts', () => {
  const root = '/projects/quizflow';
  const first = resolveSettings(root, { runtimeDir: '/local/runtime', dataDir: '/local/existing' }, {}, {}, 'linux', '/home/test');
  assert.equal(first.dataDir, '/local/existing');
  assert.deepEqual(resolveSettings(root, {}, first, {}, 'linux', '/home/test'), first);
  assert.equal(resolveSettings(root, {}, first, { QF_DATA_DIR: '/local/selected' }, 'linux', '/home/test').dataDir, '/local/selected');
});

test('Windows Chinese home chooses isolated ASCII runtime; unsafe paths fail early', () => {
  const settings = resolveSettings('/project', {}, {}, { SystemDrive: 'C:' }, 'win32', 'C:/Users/同學');
  assert.match(settings.runtimeDir, /^C:\\QuizFlowLocal\\openspec-[a-f0-9]{12}$/);
  assert.ok(!/[^\x00-\x7f]/.test(settings.dataDir));
  assert.throws(() => resolveSettings('/project', {runtimeDir: 'relative'}, {}, {}, 'linux', '/home/test'));
  assert.throws(() => resolveSettings('/project', {runtimeDir: '/project/cache'}, {}, {}, 'linux', '/home/test'));
  assert.throws(() => resolveSettings('C:\\project', {runtimeDir: 'C:\\工具'}, {}, {}, 'win32', 'C:\\Users\\test'));
  assert.throws(() => resolveSettings('C:\\project', {runtimeDir: 'C:\\bad"path'}, {}, {}, 'win32', 'C:\\Users\\test'));
  assert.throws(() => resolveSettings('C:\\project', {runtimeDir: '\\\\server\\share'}, {}, {}, 'win32', 'C:\\Users\\test'));
});

test('occupied and duplicate ports reject without stopping the existing listener', async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    await assert.rejects(checkPorts({QF_WEB_PORT: String(server.address().port)}), /已被使用/);
    assert.ok(server.listening);
    await assert.rejects(checkPorts({QF_WEB_PORT: '6000', QF_API_PORT: '6000'}), /不同/);
    await assert.rejects(checkPorts({QF_WEB_PORT: 'wrong'}), /1024/);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('existing pnpm JSON/YAML metadata keeps the installed store instead of recreating it', () => {
  const project = path.resolve('example');
  const store = path.resolve('runtime/packages');
  assert.equal(installedStore(JSON.stringify({virtualStoreDir:store}), project), store);
  assert.equal(installedStore('virtualStoreDir: .pnpm\n', project), path.join(project, 'node_modules', '.pnpm'));
  assert.throws(() => installedStore('unexpected: value', project));
});
