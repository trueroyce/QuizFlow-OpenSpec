import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { projectRoot, loadConfig, type Config } from '../config.js';
import type pg from 'pg';
import { registerProduct } from './product.js';
export async function createApp(pool: pg.Pool, config: Config = loadConfig(), googleFetch?: import('./google-client.js').GoogleFetch) {
  const app = Fastify({ logger: false, bodyLimit: 1024*1024 });
  app.get('/api/health', async (_, reply) => {
    reply.header('Cache-Control', 'no-store');
    try {
      await pool.query('SELECT 1');
      return { status: 'ok', database: 'ready' };
    } catch {
      return reply.code(503).send({ status: 'unavailable', database: 'unavailable' });
    }
  });
  const web = join(projectRoot, 'dist/web');
  if (existsSync(web)) await app.register(fastifyStatic, { root: web });
  await registerProduct(app,pool,config,googleFetch);
  app.addHook('onClose', async () => { await pool.end(); });
  return app;
}
