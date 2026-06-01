import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { MOCK_SUPPLIERS, MOCK_TENDERS } from '../mockData.js';
import { analyzeMargin } from '../services/ai.js';

export async function supplierRoutes(fastify: FastifyInstance) {
  fastify.get('/suppliers/search', async (request: FastifyRequest) => {
    const query = request.query as { capability?: string; category?: string; certification?: string };

    let suppliers = [...MOCK_SUPPLIERS];

    if (query.capability) {
      const q = query.capability.toLowerCase();
      suppliers = suppliers.filter(
        s => s.name.toLowerCase().includes(q) || s.category_codes.some(c => c.includes(q))
      );
    }
    if (query.category) {
      suppliers = suppliers.filter(s => s.category_codes.some(c => c.startsWith(query.category!)));
    }
    if (query.certification) {
      const cert = query.certification.toLowerCase();
      suppliers = suppliers.filter(s => s.certifications.some(c => c.toLowerCase().includes(cert)));
    }

    return { suppliers, total: suppliers.length };
  });

  fastify.get('/suppliers/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const supplier = MOCK_SUPPLIERS.find(s => s.id === id || s.abn === id);
    if (!supplier) return reply.status(404).send({ error: 'Supplier not found' });
    return supplier;
  });

  fastify.get('/suppliers/:id/margin', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const query = request.query as { tender_id?: string };

    const supplier = MOCK_SUPPLIERS.find(s => s.id === id || s.abn === id);
    if (!supplier) return reply.status(404).send({ error: 'Supplier not found' });

    const tender = query.tender_id
      ? MOCK_TENDERS.find(t => t.id === query.tender_id)
      : MOCK_TENDERS[0];

    if (!tender) return reply.status(404).send({ error: 'Tender not found' });

    try {
      const analysis = await analyzeMargin(tender, [supplier]);
      return { supplier_id: supplier.id, tender_id: tender.id, ...analysis };
    } catch {
      return {
        supplier_id: supplier.id,
        tender_id: tender.id,
        estimated_margin_low: 20,
        estimated_margin_high: 30,
        estimated_revenue_low: tender.value_min,
        estimated_revenue_high: tender.value_max,
        key_cost_drivers: ['Labour costs', 'Compliance overhead', 'Travel and expenses'],
        pricing_risks: ['Fixed price exposure', 'Scope creep risk'],
        recommendation: 'Target 25% gross margin with T&M risk provisions.',
      };
    }
  });
}
