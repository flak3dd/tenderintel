import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { query, queryOne } from '../services/db.js';
import { extractRequirements, matchSuppliersToTender, TenderRequirements, SupplierMatch } from '../services/ai.js';
import { Tender, Supplier } from '../types.js';

type TenderWithDetails = Tender & { details?: Record<string, unknown>; requirements?: TenderRequirements };

export async function analysisRoutes(fastify: FastifyInstance) {
  // POST /api/analysis/requirements/:tenderId
  // Extract requirements from a tender using Claude AI
  fastify.post('/analysis/requirements/:tenderId', async (request: FastifyRequest, reply: FastifyReply) => {
    const { tenderId } = request.params as { tenderId: string };

    const tender = await queryOne<TenderWithDetails>(
      `SELECT * FROM tenders WHERE id = $1`,
      [tenderId]
    );
    if (!tender) return reply.status(404).send({ error: 'Tender not found' });

    try {
      const requirements = await extractRequirements(tender);

      // Cache requirements on the tender record
      await query(
        `UPDATE tenders SET requirements = $1 WHERE id = $2`,
        [JSON.stringify(requirements), tenderId]
      );

      return { tender_id: tenderId, requirements };
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Failed to extract requirements', detail: (err as Error).message });
    }
  });

  // POST /api/analysis/match/:tenderId
  // Cross-reference tender requirements against all suppliers in DB
  fastify.post('/analysis/match/:tenderId', async (request: FastifyRequest, reply: FastifyReply) => {
    const { tenderId } = request.params as { tenderId: string };

    const tender = await queryOne<TenderWithDetails>(
      `SELECT * FROM tenders WHERE id = $1`,
      [tenderId]
    );
    if (!tender) return reply.status(404).send({ error: 'Tender not found' });

    // Get or extract requirements
    let requirements: TenderRequirements;
    if (tender.requirements) {
      requirements = tender.requirements;
    } else {
      try {
        requirements = await extractRequirements(tender);
        await query(
          `UPDATE tenders SET requirements = $1 WHERE id = $2`,
          [JSON.stringify(requirements), tenderId]
        );
      } catch (err) {
        fastify.log.error(err);
        return reply.status(500).send({ error: 'Failed to extract requirements', detail: (err as Error).message });
      }
    }

    // Get all suppliers
    const suppliers = await query<Supplier & { capabilities?: string }>(
      `SELECT * FROM suppliers ORDER BY name`
    );

    if (!suppliers.length) {
      return { tender_id: tenderId, requirements, matches: [], message: 'No suppliers in database' };
    }

    try {
      const matches = await matchSuppliersToTender(tender, requirements, suppliers);

      // Cache match results in details JSONB
      const existingDetails = (tender.details as Record<string, unknown>) || {};
      await query(
        `UPDATE tenders SET details = $1 WHERE id = $2`,
        [JSON.stringify({ ...existingDetails, _supplier_matches: matches, _matches_updated_at: new Date().toISOString() }), tenderId]
      );

      return { tender_id: tenderId, requirements, matches };
    } catch (err) {
      fastify.log.error(err);
      return reply.status(500).send({ error: 'Failed to match suppliers', detail: (err as Error).message });
    }
  });

  // GET /api/analysis/match/:tenderId
  // Return cached match results for a tender
  fastify.get('/analysis/match/:tenderId', async (request: FastifyRequest, reply: FastifyReply) => {
    const { tenderId } = request.params as { tenderId: string };

    const tender = await queryOne<TenderWithDetails>(
      `SELECT id, title, requirements, details FROM tenders WHERE id = $1`,
      [tenderId]
    );
    if (!tender) return reply.status(404).send({ error: 'Tender not found' });

    const details = (tender.details as Record<string, unknown>) || {};
    const matches = (details._supplier_matches as SupplierMatch[]) || null;
    const updatedAt = details._matches_updated_at as string | undefined;

    if (!matches) {
      return reply.status(404).send({ error: 'No cached match results. POST to /api/analysis/match/:tenderId first.' });
    }

    return {
      tender_id: tenderId,
      requirements: tender.requirements || null,
      matches,
      cached_at: updatedAt,
    };
  });
}
