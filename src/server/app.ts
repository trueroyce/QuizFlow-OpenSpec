import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { projectRoot } from '../config.js';
import type pg from 'pg';
export async function createApp(pool: pg.Pool) {
  const app = Fastify({ logger: false });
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
  app.setErrorHandler((_, __, reply) => reply.code(500).send({ error: 'SERVICE_UNAVAILABLE' }));
  app.addHook('onClose', async () => { await pool.end(); });
  return app;
}
