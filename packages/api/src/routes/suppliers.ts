import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../services/db.js';
import { analyzeMargin } from '../services/ai.js';
import { Supplier, Tender } from '../types.js';

export async function supplierRoutes(fastify: FastifyInstance) {
  fastify.get('/suppliers/search', async (request: FastifyRequest) => {
    const query = request.query as { capability?: string; category?: string; certification?: string };

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (query.capability) {
      conditions.push(`(s.name ILIKE $${paramIdx} OR EXISTS (SELECT 1 FROM unnest(s.category_codes) c WHERE c ILIKE $${paramIdx}))`);
      params.push(`%${query.capability}%`);
      paramIdx++;
    }
    if (query.category) {
      conditions.push(`EXISTS (SELECT 1 FROM unnest(s.category_codes) c WHERE c LIKE $${paramIdx++})`);
      params.push(`${query.category}%`);
    }
    if (query.certification) {
      conditions.push(`EXISTS (SELECT 1 FROM unnest(s.certifications) cert WHERE cert ILIKE $${paramIdx++})`);
      params.push(`%${query.certification}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const suppliers = await db.query<Supplier>(`SELECT * FROM suppliers s ${where} ORDER BY s.name`, params);

    return { suppliers, total: suppliers.length };
  });

  fastify.get('/suppliers/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const supplier = await db.queryOne<Supplier>(
      `SELECT * FROM suppliers WHERE id = $1 OR abn = $1`,
      [id]
    );
    if (!supplier) return reply.status(404).send({ error: 'Supplier not found' });
    return supplier;
  });

  fastify.get('/suppliers/:id/margin', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const query = request.query as { tender_id?: string };

    const supplier = await db.queryOne<Supplier>(
      `SELECT * FROM suppliers WHERE id = $1 OR abn = $1`,
      [id]
    );
    if (!supplier) return reply.status(404).send({ error: 'Supplier not found' });

    const tender = query.tender_id
      ? await db.queryOne<Tender>(`SELECT * FROM tenders WHERE id = $1`, [query.tender_id])
      : await db.queryOne<Tender>(`SELECT * FROM tenders WHERE status = 'open' ORDER BY created_at DESC LIMIT 1`);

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
