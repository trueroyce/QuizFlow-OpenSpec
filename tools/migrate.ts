import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, projectRoot, type Config } from '../src/config.js';
import { createPool } from '../src/server/database.js';
export async function migrate(config: Config) {
  const pool = createPool(config);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(1600514)");
    await client.query(readFileSync(join(projectRoot, 'db/migrations/001_environment.sql'), 'utf8'));
    await client.query("INSERT INTO schema_migrations(version) VALUES ('001_environment') ON CONFLICT DO NOTHING");
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); await pool.end(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await migrate(loadConfig()); console.log('Environment migration complete.'); }
  catch { console.error('Migration failed; start PostgreSQL first.'); process.exitCode = 1; }
}
