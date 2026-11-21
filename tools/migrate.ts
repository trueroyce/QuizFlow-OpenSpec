import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, projectRoot, type Config } from '../src/config.js';
import { createPool } from '../src/server/database.js';
export async function migrate(config: Config) {
  const pool = createPool(config, 'quizflow', true);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(1600514)");
    await client.query(readFileSync(join(projectRoot, 'db/migrations/001_environment.sql'), 'utf8'));
    await client.query("INSERT INTO schema_migrations(version) VALUES ('001_environment') ON CONFLICT DO NOTHING");
    for (const file of readdirSync(join(projectRoot,'db/migrations')).filter(x=>x.endsWith('.sql')).sort()) {
      const version=file.slice(0,-4);
      if (!(await client.query('SELECT 1 FROM schema_migrations WHERE version=$1',[version])).rowCount) {
        await client.query(readFileSync(join(projectRoot,'db/migrations',file),'utf8'));
        await client.query('INSERT INTO schema_migrations(version) VALUES ($1)',[version]);
      }
    }
    if (!(await client.query("SELECT 1 FROM pg_roles WHERE rolname='quizflow_app'")).rowCount) await client.query('CREATE ROLE quizflow_app LOGIN');
    if (!/^[a-f0-9]{64}$/.test(config.appPassword)) throw new Error('Invalid application credential');
    await client.query("ALTER ROLE quizflow_app PASSWORD '"+config.appPassword+"'");
    await client.query('GRANT CONNECT ON DATABASE quizflow TO quizflow_app');
    await client.query('GRANT USAGE ON SCHEMA public TO quizflow_app');
    await client.query('GRANT SELECT ON ALL TABLES IN SCHEMA public TO quizflow_app');
    await client.query('GRANT INSERT,UPDATE ON activities,activity_groups,questions,sessions,login_blocks TO quizflow_app');
    await client.query('GRANT INSERT ON submissions,activity_events,login_failures TO quizflow_app');
    await client.query('GRANT DELETE ON questions,sessions,google_connections TO quizflow_app');
    await client.query('GRANT INSERT,UPDATE ON google_clients,google_connections,google_oauth_states,google_operations,google_sources,judgements TO quizflow_app');
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); await pool.end(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await migrate(loadConfig()); console.log('Environment migration complete.'); }
  catch { console.error('Migration failed; start PostgreSQL first.'); process.exitCode = 1; }
}
