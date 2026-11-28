import {startAdaptiveLan} from '../src/server/adaptive-lan.js';
import { createServer } from 'vite';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server/app.js';
import { createPool } from '../src/server/database.js';
import { startDatabase } from './database.js';
import { migrate } from './migrate.js';
const config = loadConfig();
let database: Awaited<ReturnType<typeof startDatabase>> | undefined;
let app: Awaited<ReturnType<typeof createApp>> | undefined;
let web: Awaited<ReturnType<typeof createServer>> | undefined;
let lan:Awaited<ReturnType<typeof startAdaptiveLan>>;
let stopping = false;
async function stop() {
  if (stopping) return; stopping = true;
  await lan?.close(); await web?.close(); await app?.close(); await database?.stop();
}
try {
  database = await startDatabase(config);
  await migrate(config);
  app = await createApp(createPool(config),config);
  await app.listen({ host: '127.0.0.1', port: config.apiPort });
  web = await createServer({ server: { host:'127.0.0.1', port: config.webPort, strictPort:true, proxy: { '/api': `http://127.0.0.1:${config.apiPort}` } } });
  await web.listen();
  lan=await startAdaptiveLan(config);
  console.log(`QuizFlow environment ready: http://127.0.0.1:${config.webPort} (Ctrl+C to stop; data is preserved).`);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void stop(); });
} catch {
  await stop(); console.error('Environment startup failed; check ports and local PostgreSQL support. Existing data is preserved.'); process.exitCode = 1;
}
