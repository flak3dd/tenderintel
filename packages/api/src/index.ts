import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { tenderRoutes } from './routes/tenders.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { bidRoutes } from './routes/bids.js';
import { reportRoutes } from './routes/reports.js';
import { supplierRoutes } from './routes/suppliers.js';
import { profileRoutes } from './routes/profile.js';
import { agentRoutes } from './routes/agent.js';

const fastify = Fastify({
  logger: { level: process.env.LOG_LEVEL || 'info' },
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

fastify.get('/health', async () => ({ status: 'ok', service: 'tenderintel-api', ts: new Date().toISOString() }));

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';

try {
  await fastify.listen({ port: PORT, host: HOST });
  console.log(`TenderIntel API running at http://localhost:${PORT}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
