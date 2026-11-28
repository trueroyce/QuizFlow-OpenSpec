import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { loadConfig } from '../src/config.js';
import { startDatabase } from '../tools/database.js';
import { migrate } from '../tools/migrate.js';
import { createPool } from '../src/server/database.js';
import { createApp } from '../src/server/app.js';
async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No local test port');
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return address.port;
}
test('local PostgreSQL, idempotent migration, API readiness, restart persistence and private configuration', { timeout: 60000 }, async () => {
  const baseDir = await mkdtemp(join(tmpdir(), 'qf-env-'));
  // Force a path longer than a Windows Unix socket's 107 bytes while staying
  // well below the classic Windows filesystem path limit.
  const dir = process.platform === 'win32' ? join(baseDir, 'x'.repeat(Math.max(1, 120 - baseDir.length))) : baseDir;
  if (dir !== baseDir) await mkdir(dir);
  process.env.QF_DATA_DIR = dir;
  process.env.QF_DB_PORT = String(await freePort());
  const config = loadConfig();
  // POSIX mode bits cannot validate Windows ACLs; keep the same startup,
  // private-output, database and restart checks on both platforms.
  if (process.platform !== 'win32') {
    assert.equal((await stat(join(dir, 'config.json'))).mode & 0o777, 0o600);
    assert.equal((await stat(dir)).mode & 0o777, 0o700);
  }
  assert.equal(loadConfig().dbPassword, config.dbPassword);
  let database = await startDatabase(config);
  try {
    const wrongPassword = createPool({ ...config, appPassword: 'deliberately-invalid-test-password' });
    try { await assert.rejects(wrongPassword.query('SELECT 1')); } finally { await wrongPassword.end(); }
    await migrate(config); await migrate(config);
    const pool = createPool(config,'quizflow',true);
    try {
      const migrations = await pool.query('SELECT version FROM schema_migrations');
      assert.deepEqual(migrations.rows.map(x=>x.version).sort(), ['001_environment','002_quizflow','003_google','004_google_session_cleanup','005_classroom_rounds','006_activity_trash','007_original_sheets_export']);
      await pool.query('CREATE TABLE environment_test_marker (value text NOT NULL)');
      await pool.query('INSERT INTO environment_test_marker(value) VALUES ($1)', ['synthetic-restart-marker']);
      const version = await pool.query('SHOW server_version');
      console.log('PostgreSQL version:', version.rows[0].server_version);
    } finally { await pool.end(); }
    const app = await createApp(createPool(config));
    try {
      const health = await app.inject({ url: '/api/health' });
      assert.equal(health.statusCode, 200);
      assert.deepEqual(health.json(), { status: 'ok', database: 'ready' });
      assert.equal(health.headers['cache-control'], 'no-store');
      assert.ok(!health.body.includes(config.dbPassword));
      assert.equal((await app.inject({ url: '/api/teacher/activities', method: 'POST', headers: {origin:'http://127.0.0.1:5173'}, payload: {} })).statusCode, 404);
    } finally { await app.close(); }
    await database.stop();
    const offline = await createApp(createPool(config));
    try {
      const health = await offline.inject({ url: '/api/health' });
      assert.equal(health.statusCode, 503);
      assert.deepEqual(health.json(), { status: 'unavailable', database: 'unavailable' });
      assert.ok(!health.body.includes(config.dbPassword));
    } finally { await offline.close(); }
    database = await startDatabase(config);
    const restored = createPool(config,'quizflow',true);
    try {
      const marker = await restored.query('SELECT value FROM environment_test_marker');
      assert.deepEqual(marker.rows, [{ value: 'synthetic-restart-marker' }]);
    } finally { await restored.end(); }
    assert.equal(JSON.parse(await readFile(join(dir, 'config.json'), 'utf8')).dbPassword, config.dbPassword);
  } finally { await database.stop(); }
  console.log('Synthetic test database preserved under temporary directory; no classroom data used.');
});

test('Ctrl+C shuts down the dev process group without dumping connection details', {
  timeout: 45000,
  skip: process.platform === 'win32' ? 'Negative-PID POSIX process-group signals are not supported on Windows' : false,
}, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'qf-dev-stop-'));
  const apiPort = await freePort();
  const dbPort = await freePort();
  const webPort = await freePort();
  const child = spawn(process.execPath, ['--import', 'tsx', 'tools/dev.ts'], {
    cwd: new URL('../', import.meta.url), detached: true,
    env: { ...process.env, QF_DATA_DIR: dir, QF_DB_PORT: String(dbPort), QF_API_PORT: String(apiPort), QF_WEB_PORT: String(webPort) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', chunk => { output += String(chunk); });
  child.stderr.on('data', chunk => { output += String(chunk); });
  const exited = once(child, 'exit');
  try {
    let ready = false;
    for (let attempt = 0; attempt < 150; attempt++) {
      if (child.exitCode !== null) break;
      try { const response = await fetch(`http://127.0.0.1:${apiPort}/api/health`); if (response.ok && output.includes('environment ready:')) { ready = true; break; } } catch { /* wait for owned test service */ }
      await delay(100);
    }
    assert.ok(ready, 'owned test environment becomes ready');
    process.kill(-child.pid!, 'SIGINT');
    const deadline = new AbortController();
    let result: unknown[];
    try { result = await Promise.race([exited, delay(10000, undefined, { signal: deadline.signal }).then(() => { throw new Error('shutdown timeout'); })]); }
    finally { deadline.abort(); }
    // exit-hook reports the standard shell interrupt status 130 after SIGINT.
    assert.ok(result[0] === 0 || result[0] === 130);
    const local = JSON.parse(await readFile(join(dir, 'config.json'), 'utf8'));
    assert.ok(!output.includes(local.dbPassword));
    assert.ok(!output.includes('Unhandled'));
    assert.ok(!output.includes('secretKey'));
    await assert.rejects(fetch(`http://127.0.0.1:${apiPort}/api/health`));
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      try { process.kill(-child.pid!, 'SIGTERM'); } catch { /* owned child already exited */ }
      await exited;
    }
  }
});
