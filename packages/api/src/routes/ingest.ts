import { FastifyInstance } from 'fastify';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CRAWLER_DIR = process.env.CRAWLER_DIR || path.resolve(__dirname, '../../../../packages/crawler');
const PYTHON3 = process.env.PYTHON3 || '/Users/adminuser/tenderintel/bin/python3';
const SPAWN_OPTS = {
  cwd: CRAWLER_DIR,
  env: { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:${process.env.PATH || ''}` },
} as const;

export async function ingestRoutes(fastify: FastifyInstance) {
  fastify.log.info(`IngestRoutes init: PYTHON3=${PYTHON3}, CRAWLER_DIR=${CRAWLER_DIR}`);
  fastify.post('/ingest/run', async (_request, reply) => {
    // Fire and forget — returns immediately
    const proc = spawn(PYTHON3, ['ingest.py', '--max-pages', '5'], {
      ...SPAWN_OPTS,
      detached: true,
      stdio: 'ignore',
    });
    proc.on('error', (err) => fastify.log.error(`Ingest spawn error: ${err.message}`));
    proc.unref();
    return reply.send({ status: 'started', message: 'Ingestion running in background' });
  });

  fastify.get('/ingest/stats', async () => {
    return new Promise((resolve) => {
      let out = '';
      const proc = spawn(PYTHON3, ['ingest.py', '--stats'], SPAWN_OPTS);
      proc.stdout?.on('data', (d: Buffer) => { out += d.toString(); });
      proc.stderr?.on('data', (_d: Buffer) => { /* ignore */ });
      proc.on('error', (err) => { resolve({ stats: {}, error: err.message }); });
      proc.on('close', () => {
        const lines = out.split('\n').filter(Boolean);
        const stats: Record<string, number> = {};
        for (const line of lines) {
          const m = line.match(/(\w+):\s*(\d+)/);
          if (m) stats[m[1]] = parseInt(m[2]);
        }
        resolve({ stats, raw: out });
      });
    });
  });
}
