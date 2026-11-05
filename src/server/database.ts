import pg from 'pg';
import type { Config } from '../config.js';
export function createPool(config: Config, database = 'quizflow', admin = false): pg.Pool {
  const pool = new pg.Pool({ host: '127.0.0.1', port: config.dbPort, user: admin ? 'quizflow_dev' : 'quizflow_app',
    password: admin ? config.dbPassword : config.appPassword, database, max: 10, connectionTimeoutMillis: 3000,
    query_timeout: 3000 });
  // Idle connections may be interrupted by a database shutdown. Do not log pg error objects or credentials.
  pool.on('error', () => {});
  return pool;
}
