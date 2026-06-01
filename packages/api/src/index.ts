import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
// Load .env from monorepo root.
// tsx sets import.meta.url to the source file path (packages/api/src/index.ts)
// so go up 3 levels; fall back to 2 levels if DB URL not found.
const __dir = dirname(fileURLToPath(import.meta.url));
const loaded = config({ path: resolve(__dir, '../../../.env') });
if (loaded.error || !process.env.DATABASE_URL) {
  config({ path: resolve(__dir, '../../.env') });
}
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { tenderRoutes } from './routes/tenders.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { bidRoutes } from './routes/bids.js';
import { reportRoutes } from './routes/reports.js';
import { supplierRoutes } from './routes/suppliers.js';
import { profileRoutes } from './routes/profile.js';
import { agentRoutes } from './routes/agent.js';
import { ingestRoutes } from './routes/ingest.js';
import { analysisRoutes } from './routes/analysis.js';

const fastify = Fastify({
  logger: { level: process.env.LOG_LEVEL || 'info' },
  bodyLimit: 1_048_576, // 1 MB request body limit
});

await fastify.register(cors, {
  origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
  credentials: true,
});

const API_PREFIX = '/api';

fastify.register(tenderRoutes, { prefix: API_PREFIX });
fastify.register(dashboardRoutes, { prefix: API_PREFIX });
fastify.register(bidRoutes, { prefix: API_PREFIX });
fastify.register(reportRoutes, { prefix: API_PREFIX });
fastify.register(supplierRoutes, { prefix: API_PREFIX });
fastify.register(profileRoutes, { prefix: API_PREFIX });
fastify.register(agentRoutes, { prefix: API_PREFIX });
fastify.register(ingestRoutes, { prefix: API_PREFIX });
fastify.register(analysisRoutes, { prefix: API_PREFIX });

fastify.get('/health', async () => ({ status: 'ok', service: 'tenderintel-api', ts: new Date().toISOString() }));

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';

// Graceful shutdown
const shutdown = async (signal: string) => {
  fastify.log.info(`Received ${signal} — shutting down gracefully`);
  try {
    await fastify.close();
    process.exit(0);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

try {
  await fastify.listen({ port: PORT, host: HOST });
  console.log(`TenderIntel API running at http://localhost:${PORT}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
