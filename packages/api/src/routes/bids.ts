import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { MOCK_BIDS, MOCK_TENDERS, MOCK_SCORES } from '../mockData.js';
import { Bid } from '../types.js';

const bids = [...MOCK_BIDS];

export async function bidRoutes(fastify: FastifyInstance) {
  fastify.get('/bids', async (_request: FastifyRequest) => {
    return bids.map(bid => {
      const tender = MOCK_TENDERS.find(t => t.id === bid.tender_id);
      const score = MOCK_SCORES.find(s => s.tender_id === bid.tender_id);
      return { ...bid, tender: tender || null, score: score || null };
    });
  });

  fastify.post('/bids', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as { tender_id: string; stage?: string; notes?: string };
    if (!body.tender_id) {
      return reply.status(400).send({ error: 'tender_id is required' });
    }

    const existing = bids.find(b => b.tender_id === body.tender_id && b.user_id === 'u-001');
    if (existing) {
      return reply.status(409).send({ error: 'Bid already exists for this tender' });
    }

    const newBid: Bid = {
      id: `b-${Date.now()}`,
      user_id: 'u-001',
      tender_id: body.tender_id,
      stage: (body.stage as Bid['stage']) || 'spotted',
      notes: body.notes || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    bids.push(newBid);
    return reply.status(201).send(newBid);
  });

  fastify.patch('/bids/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = request.body as { stage?: string; notes?: string };

    const bidIdx = bids.findIndex(b => b.id === id);
    if (bidIdx === -1) {
      return reply.status(404).send({ error: 'Bid not found' });
    }

    if (body.stage) {
      bids[bidIdx].stage = body.stage as Bid['stage'];
    }
    if (body.notes !== undefined) {
      bids[bidIdx].notes = body.notes;
    }
    bids[bidIdx].updated_at = new Date().toISOString();

    return bids[bidIdx];
  });

  fastify.delete('/bids/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const bidIdx = bids.findIndex(b => b.id === id);
    if (bidIdx === -1) {
      return reply.status(404).send({ error: 'Bid not found' });
    }
    bids.splice(bidIdx, 1);
    return reply.status(204).send();
  });
}
