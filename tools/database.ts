import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, type Config } from '../src/config.js';
import { createPool } from '../src/server/database.js';
export async function startDatabase(config: Config) {
  const databaseDir = join(config.dataDir, 'postgres');
  // All application DB connections use loopback TCP. On Windows an unused Unix
  // socket would prevent startup when the data path exceeds its 107-byte limit.
  const postgresFlags = ['-h', '127.0.0.1', ...(process.platform === 'win32'
    ? ['-c', 'unix_socket_directories='] : ['-k', config.dataDir])];
  const database = new EmbeddedPostgres({ databaseDir, user: 'quizflow_dev', password: config.dbPassword,
    port: config.dbPort, persistent: true, authMethod: 'scram-sha-256',
    autoRehydrateSymlinks: true, createPostgresUser: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags,
    onLog: () => {}, onError: () => {} });
  if (!existsSync(join(databaseDir, 'PG_VERSION'))) {
    // The runner passes initdb a temporary password file; force owner-only creation.
    const previousMask = process.umask(0o077);
    try { await database.initialise(); } finally { process.umask(previousMask); }
  }
  await database.start();
  try {
    const admin = createPool(config, 'postgres', true);
    try {
      const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = 'quizflow'");
      if (!exists.rowCount) await admin.query('CREATE DATABASE quizflow');
    } finally { await admin.end(); }
  } catch (error) { await database.stop(); throw error; }
  return database;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  try {
    const database = await startDatabase(config);
    console.log(`Local PostgreSQL ready on 127.0.0.1:${config.dbPort}. Ctrl+C stops it without deleting data.`);
    for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void database.stop(); });
    await new Promise(() => {});
  } catch { console.error('Unable to start local PostgreSQL. Check ports, local directory and platform support; existing data is preserved.'); process.exitCode = 1; }
}
