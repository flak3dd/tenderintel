import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../services/db.js';
import { Bid } from '../types.js';

export async function bidRoutes(fastify: FastifyInstance) {
  fastify.get('/bids', async (_request: FastifyRequest) => {
    const rows = await db.query<Record<string, unknown>>(`
      SELECT b.*,
             row_to_json(t.*) as tender,
             row_to_json(ts.*) as score
      FROM bids b
      LEFT JOIN tenders t ON t.id = b.tender_id
      LEFT JOIN tender_scores ts ON ts.tender_id = b.tender_id AND ts.user_id = b.user_id
      WHERE b.user_id = '00000000-0000-0000-0000-000000000001'
      ORDER BY b.updated_at DESC
    `);
    return rows;
  });

  fastify.post('/bids', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as { tender_id: string; stage?: string; notes?: string };
    if (!body.tender_id) {
      return reply.status(400).send({ error: 'tender_id is required' });
    }

    const existing = await db.queryOne<Bid>(
      `SELECT id FROM bids WHERE tender_id = $1 AND user_id = '00000000-0000-0000-0000-000000000001'`,
      [body.tender_id]
    );
    if (existing) {
      return reply.status(409).send({ error: 'Bid already exists for this tender' });
    }

    const id = `b-${Date.now()}`;
    const now = new Date().toISOString();
    const stage = (body.stage as Bid['stage']) || 'spotted';

    await db.query(
      `INSERT INTO bids (id, user_id, tender_id, stage, notes, created_at, updated_at)
       VALUES ($1, '00000000-0000-0000-0000-000000000001', $2, $3, $4, $5, $5)`,
      [id, body.tender_id, stage, body.notes ?? null, now]
    );

    const newBid = await db.queryOne<Bid>(
      `SELECT b.*, row_to_json(t.*) as tender, row_to_json(ts.*) as score
       FROM bids b
       LEFT JOIN tenders t ON t.id = b.tender_id
       LEFT JOIN tender_scores ts ON ts.tender_id = b.tender_id AND ts.user_id = b.user_id
       WHERE b.id = $1`,
      [id]
    );

    return reply.status(201).send(newBid ?? { id, user_id: '00000000-0000-0000-0000-000000000001', tender_id: body.tender_id, stage, notes: body.notes ?? null, created_at: now, updated_at: now });
  });

  fastify.patch('/bids/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = request.body as { stage?: string; notes?: string };

    const existing = await db.queryOne<Bid>(`SELECT id FROM bids WHERE id = $1`, [id]);
    if (!existing) {
      return reply.status(404).send({ error: 'Bid not found' });
    }

    const updates: string[] = ['updated_at = NOW()'];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (body.stage) {
      updates.push(`stage = $${paramIdx++}`);
      params.push(body.stage);
    }
    if (body.notes !== undefined) {
      updates.push(`notes = $${paramIdx++}`);
      params.push(body.notes);
    }
    params.push(id);

    await db.query(
      `UPDATE bids SET ${updates.join(', ')} WHERE id = $${paramIdx}`,
      params
    );

    const updated = await db.queryOne<Record<string, unknown>>(
      `SELECT b.*, row_to_json(t.*) as tender, row_to_json(ts.*) as score
       FROM bids b
       LEFT JOIN tenders t ON t.id = b.tender_id
       LEFT JOIN tender_scores ts ON ts.tender_id = b.tender_id AND ts.user_id = b.user_id
       WHERE b.id = $1`,
      [id]
    );
    return updated;
  });

  fastify.delete('/bids/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const existing = await db.queryOne<Bid>(`SELECT id FROM bids WHERE id = $1`, [id]);
    if (!existing) {
      return reply.status(404).send({ error: 'Bid not found' });
    }
    await db.query(`DELETE FROM bids WHERE id = $1`, [id]);
    return reply.status(204).send();
  });
}
