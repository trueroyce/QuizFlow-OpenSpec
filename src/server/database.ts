import pg from 'pg';
import type { Config } from '../config.js';
export function createPool(config: Config, database = 'quizflow'): pg.Pool {
  return new pg.Pool({ host: '127.0.0.1', port: config.dbPort, user: 'quizflow_dev',
    password: config.dbPassword, database, max: 10, connectionTimeoutMillis: 3000,
    query_timeout: 3000 });
}
