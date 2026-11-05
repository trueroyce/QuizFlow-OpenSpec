import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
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
  const dir = await mkdtemp(join(tmpdir(), 'qf-env-'));
  process.env.QF_DATA_DIR = dir;
  process.env.QF_DB_PORT = String(await freePort());
  const config = loadConfig();
  assert.equal((await stat(join(dir, 'config.json'))).mode & 0o777, 0o600);
  assert.equal((await stat(dir)).mode & 0o777, 0o700);
  assert.equal(loadConfig().dbPassword, config.dbPassword);
  let database = await startDatabase(config);
  try {
    const wrongPassword = createPool({ ...config, dbPassword: 'deliberately-invalid-test-password' });
    try { await assert.rejects(wrongPassword.query('SELECT 1')); } finally { await wrongPassword.end(); }
    await migrate(config); await migrate(config);
    const pool = createPool(config);
    try {
      const migrations = await pool.query('SELECT version FROM schema_migrations');
      assert.deepEqual(migrations.rows, [{ version: '001_environment' }]);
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
      assert.equal((await app.inject({ url: '/api/teacher/activities', method: 'POST', payload: {} })).statusCode, 404);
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
    const restored = createPool(config);
    try {
      const marker = await restored.query('SELECT value FROM environment_test_marker');
      assert.deepEqual(marker.rows, [{ value: 'synthetic-restart-marker' }]);
    } finally { await restored.end(); }
    assert.equal(JSON.parse(await readFile(join(dir, 'config.json'), 'utf8')).dbPassword, config.dbPassword);
  } finally { await database.stop(); }
  console.log('Synthetic test database preserved under temporary directory; no classroom data used.');
});
