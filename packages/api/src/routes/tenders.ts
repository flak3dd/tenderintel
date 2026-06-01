import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../services/db.js';
import { scoreTender, analyzeMargin } from '../services/ai.js';
import { Tender, TenderScore, Supplier } from '../types.js';

export async function tenderRoutes(fastify: FastifyInstance) {
  // GET /api/tenders
  fastify.get('/tenders', async (request: FastifyRequest, reply: FastifyReply) => {
    const q = request.query as {
      state?: string;
      status?: string;
      category?: string;
      search?: string;
      min_score?: string;
      page?: string;
      limit?: string;
    };

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (q.state && q.state !== 'ALL') {
      conditions.push(`t.state = $${paramIdx++}`);
      params.push(q.state);
    }
    if (q.status && q.status !== 'ALL') {
      conditions.push(`t.status = $${paramIdx++}`);
      params.push(q.status);
    }
    if (q.category) {
      conditions.push(`EXISTS (SELECT 1 FROM unnest(t.categories) cat WHERE cat LIKE $${paramIdx++})`);
      params.push(`${q.category}%`);
    }
    if (q.search) {
      conditions.push(
        `(t.title ILIKE $${paramIdx} OR t.agency ILIKE $${paramIdx} OR t.description ILIKE $${paramIdx})`
      );
      params.push(`%${q.search}%`);
      paramIdx++;
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT t.*, ts.id as score_id, ts.fit_score, ts.category_score, ts.value_score,
             ts.compliance_score, ts.geo_score, ts.competitive_score, ts.agency_score,
             ts.win_probability, ts.bid_recommendation, ts.reasoning,
             ts.created_at as score_created_at
      FROM tenders t
      LEFT JOIN tender_scores ts ON ts.tender_id = t.id AND ts.user_id = '00000000-0000-0000-0000-000000000001'
      ${where}
      ORDER BY t.created_at DESC
    `;

    const rows = await db.query<Record<string, unknown>>(sql, params);

    const tenders = rows.map(row => {
      const score: TenderScore | null = row.score_id
        ? {
            id: row.score_id as string,
            tender_id: row.id as string,
            user_id: '00000000-0000-0000-0000-000000000001',
            fit_score: row.fit_score as number,
            category_score: row.category_score as number,
            value_score: row.value_score as number,
            compliance_score: row.compliance_score as number,
            geo_score: row.geo_score as number,
            competitive_score: row.competitive_score as number,
            agency_score: row.agency_score as number,
            win_probability: row.win_probability as number,
            bid_recommendation: row.bid_recommendation as TenderScore['bid_recommendation'],
            reasoning: row.reasoning as string,
            created_at: row.score_created_at as string,
          }
        : null;

      const { score_id, fit_score, category_score, value_score, compliance_score,
              geo_score, competitive_score, agency_score, win_probability,
              bid_recommendation, reasoning, score_created_at, ...tender } = row;
      return { ...tender, score };
    });

    let result = tenders;
    if (q.min_score) {
      const minScore = parseInt(q.min_score, 10);
      result = tenders.filter(t => {
        const s = t.score as TenderScore | null;
        return !s || s.fit_score >= minScore;
      });
    }

    return {
      tenders: result,
      total: result.length,
      page: parseInt(q.page || '1', 10),
      limit: parseInt(q.limit || '50', 10),
    };
  });

  // GET /api/tenders/:id
  fastify.get('/tenders/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const rows = await db.query<Record<string, unknown>>(
      `SELECT t.*, ts.id as score_id, ts.fit_score, ts.category_score, ts.value_score,
              ts.compliance_score, ts.geo_score, ts.competitive_score, ts.agency_score,
              ts.win_probability, ts.bid_recommendation, ts.reasoning,
              ts.created_at as score_created_at
       FROM tenders t
       LEFT JOIN tender_scores ts ON ts.tender_id = t.id AND ts.user_id = '00000000-0000-0000-0000-000000000001'
       WHERE t.id = $1 OR t.portal_id = $1
       LIMIT 1`,
      [id]
    );

    if (!rows[0]) {
      return reply.status(404).send({ error: 'Tender not found' });
    }

    const row = rows[0];
    const score: TenderScore | null = row.score_id
      ? {
          id: row.score_id as string,
          tender_id: row.id as string,
          user_id: '00000000-0000-0000-0000-000000000001',
          fit_score: row.fit_score as number,
          category_score: row.category_score as number,
          value_score: row.value_score as number,
          compliance_score: row.compliance_score as number,
          geo_score: row.geo_score as number,
          competitive_score: row.competitive_score as number,
          agency_score: row.agency_score as number,
          win_probability: row.win_probability as number,
          bid_recommendation: row.bid_recommendation as TenderScore['bid_recommendation'],
          reasoning: row.reasoning as string,
          created_at: row.score_created_at as string,
        }
      : null;

    const { score_id, fit_score, category_score, value_score, compliance_score,
            geo_score, competitive_score, agency_score, win_probability,
            bid_recommendation, reasoning, score_created_at, ...tender } = row;
    return { ...tender, score };
  });

  // POST /api/tenders/:id/score
  fastify.post('/tenders/:id/score', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const tender = await db.queryOne<Tender>(
      `SELECT * FROM tenders WHERE id = $1 OR portal_id = $1`,
      [id]
    );
    if (!tender) {
      return reply.status(404).send({ error: 'Tender not found' });
    }

    const profile = await db.queryOne<{ id: string; user_id: string; name: string; unspsc_categories: string[]; certifications: string[]; geo_regions: string[]; min_contract_value: number | null; max_contract_value: number | null; description: string | null }>(
      `SELECT * FROM capability_profiles WHERE user_id = '00000000-0000-0000-0000-000000000001' LIMIT 1`
    );

    const capProfile = profile ?? {
      id: '00000000-0000-0000-0000-000000000002',
      user_id: '00000000-0000-0000-0000-000000000001',
      name: 'My Organisation',
      unspsc_categories: [],
      certifications: [],
      geo_regions: [],
      min_contract_value: null,
      max_contract_value: null,
      description: null,
    };

    try {
      const result = await scoreTender(tender, capProfile);
      const scoreData = {
        tender_id: tender.id,
        user_id: '00000000-0000-0000-0000-000000000001',
        ...result,
        created_at: new Date().toISOString(),
      };

      await db.query(
        `INSERT INTO tender_scores (id, tender_id, user_id, fit_score, category_score, value_score,
          compliance_score, geo_score, competitive_score, agency_score, win_probability,
          bid_recommendation, reasoning, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (tender_id, user_id) DO UPDATE SET
           fit_score=EXCLUDED.fit_score, category_score=EXCLUDED.category_score,
           value_score=EXCLUDED.value_score, compliance_score=EXCLUDED.compliance_score,
           geo_score=EXCLUDED.geo_score, competitive_score=EXCLUDED.competitive_score,
           agency_score=EXCLUDED.agency_score, win_probability=EXCLUDED.win_probability,
           bid_recommendation=EXCLUDED.bid_recommendation, reasoning=EXCLUDED.reasoning,
           created_at=EXCLUDED.created_at`,
        [
          `s-${Date.now()}`, scoreData.tender_id, scoreData.user_id,
          result.fit_score, result.category_score, result.value_score,
          result.compliance_score, result.geo_score, result.competitive_score,
          result.agency_score, result.win_probability, result.bid_recommendation,
          result.reasoning, scoreData.created_at,
        ]
      );

      return scoreData;
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'AI scoring failed' });
    }
  });

  // GET /api/tenders/:id/margin
  fastify.get('/tenders/:id/margin', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const tender = await db.queryOne<Tender>(
      `SELECT * FROM tenders WHERE id = $1 OR portal_id = $1`,
      [id]
    );
    if (!tender) {
      return reply.status(404).send({ error: 'Tender not found' });
    }

    const suppliers = await db.query<Supplier>(`SELECT * FROM suppliers LIMIT 10`);

    try {
      const analysis = await analyzeMargin(tender, suppliers);
      return { tender_id: tender.id, ...analysis };
    } catch {
      return {
        tender_id: tender.id,
        estimated_margin_low: 18,
        estimated_margin_high: 32,
        estimated_revenue_low: tender.value_min,
        estimated_revenue_high: tender.value_max,
        key_cost_drivers: ['Senior consultant day rates', 'IRAP assessment costs', 'Security clearance overhead'],
        pricing_risks: ['Fixed-price risk if scope unclear', 'Market rate pressure'],
        recommendation: 'Target 25-28% gross margin. Use blended team to optimise margin.',
      };
    }
  });
}
