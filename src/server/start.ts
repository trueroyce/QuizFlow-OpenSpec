import { loadConfig } from '../config.js';
import { createPool } from './database.js';
import { createApp } from './app.js';
const config = loadConfig();
const app = await createApp(createPool(config),config);
try { await app.listen({ host: '127.0.0.1', port: config.apiPort }); }
catch { await app.close(); console.error('Unable to start local API; check port and database.'); process.exitCode = 1; }
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close(); });
