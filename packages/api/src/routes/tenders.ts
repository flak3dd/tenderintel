import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  MOCK_TENDERS,
  MOCK_SCORES,
  MOCK_CAPABILITY_PROFILE,
  MOCK_SUPPLIERS,
} from '../mockData.js';
import { scoreTender } from '../services/ai.js';

export async function tenderRoutes(fastify: FastifyInstance) {
  // GET /api/tenders
  fastify.get('/tenders', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as {
      state?: string;
      status?: string;
      category?: string;
      search?: string;
      min_score?: string;
      page?: string;
      limit?: string;
    };

    let tenders = [...MOCK_TENDERS];

    if (query.state && query.state !== 'ALL') {
      tenders = tenders.filter(t => t.state === query.state);
    }
    if (query.status && query.status !== 'ALL') {
      tenders = tenders.filter(t => t.status === query.status);
    }
    if (query.category) {
      tenders = tenders.filter(t => t.categories.some(c => c.startsWith(query.category!)));
    }
    if (query.search) {
      const q = query.search.toLowerCase();
      tenders = tenders.filter(
        t =>
          t.title.toLowerCase().includes(q) ||
          t.agency.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      );
    }

    const tendersWithScores = tenders.map(t => {
      const score = MOCK_SCORES.find(s => s.tender_id === t.id);
      return { ...t, score: score || null };
    });

    if (query.min_score) {
      const minScore = parseInt(query.min_score, 10);
      return tendersWithScores.filter(t => !t.score || t.score.fit_score >= minScore);
    }

    return {
      tenders: tendersWithScores,
      total: tendersWithScores.length,
      page: parseInt(query.page || '1', 10),
      limit: parseInt(query.limit || '50', 10),
    };
  });

  // GET /api/tenders/:id
  fastify.get('/tenders/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const tender = MOCK_TENDERS.find(t => t.id === id || t.portal_id === id);
    if (!tender) {
      return reply.status(404).send({ error: 'Tender not found' });
    }
    const score = MOCK_SCORES.find(s => s.tender_id === tender.id);
    return { ...tender, score: score || null };
  });

  // POST /api/tenders/:id/score
  fastify.post('/tenders/:id/score', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const tender = MOCK_TENDERS.find(t => t.id === id || t.portal_id === id);
    if (!tender) {
      return reply.status(404).send({ error: 'Tender not found' });
    }

    try {
      const result = await scoreTender(tender, MOCK_CAPABILITY_PROFILE);
      return {
        tender_id: tender.id,
        user_id: 'u-001',
        ...result,
        created_at: new Date().toISOString(),
      };
    } catch (err) {
      fastify.log.error(err);
      // Return mock score if AI fails
      const existingScore = MOCK_SCORES.find(s => s.tender_id === tender.id);
      if (existingScore) return existingScore;
      return reply.status(500).send({ error: 'AI scoring failed' });
    }
  });

  // GET /api/tenders/:id/margin
  fastify.get('/tenders/:id/margin', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const tender = MOCK_TENDERS.find(t => t.id === id || t.portal_id === id);
    if (!tender) {
      return reply.status(404).send({ error: 'Tender not found' });
    }

    // Return mock margin analysis
    return {
      tender_id: tender.id,
      estimated_margin_low: 18,
      estimated_margin_high: 32,
      estimated_revenue_low: tender.value_min,
      estimated_revenue_high: tender.value_max,
      key_cost_drivers: ['Senior consultant day rates ($1,800-$2,500)', 'IRAP assessment costs ($25K)', 'Security clearance overhead (8%)'],
      pricing_risks: ['Fixed-price risk if scope unclear', 'Currency of AUD rates vs market pressure'],
      recommendation: 'Target 25-28% gross margin. Use blended team of senior/mid-weight consultants to optimise margin.',
    };
  });
}
