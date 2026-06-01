import { FastifyInstance } from 'fastify';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CRAWLER_DIR = process.env.CRAWLER_DIR || path.resolve(__dirname, '../../../packages/crawler');

export async function ingestRoutes(fastify: FastifyInstance) {
  fastify.post('/ingest/run', async (_request, reply) => {
    // Fire and forget — returns immediately
    const proc = spawn('python3', ['ingest.py', '--max-pages', '5'], {
      cwd: CRAWLER_DIR,
      detached: true,
      stdio: 'ignore',
    });
    proc.unref();
    return reply.send({ status: 'started', message: 'Ingestion running in background' });
  });

  fastify.get('/ingest/stats', async () => {
    return new Promise((resolve) => {
      let out = '';
      const proc = spawn('python3', ['ingest.py', '--stats'], { cwd: CRAWLER_DIR });
      proc.stdout.on('data', (d: Buffer) => { out += d.toString(); });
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
