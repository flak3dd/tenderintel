import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../services/db.js';
import { generateReport } from '../services/ai.js';
import { Report, Tender, DashboardMetrics, CapabilityProfile } from '../types.js';

export async function reportRoutes(fastify: FastifyInstance) {
  fastify.get('/reports', async (_request: FastifyRequest) => {
    const reports = await db.query<Report>(
      `SELECT * FROM reports WHERE user_id = '00000000-0000-0000-0000-000000000001' ORDER BY created_at DESC`
    );
    return reports;
  });

  fastify.get('/reports/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const report = await db.queryOne<Report>(
      `SELECT * FROM reports WHERE id = $1 AND user_id = '00000000-0000-0000-0000-000000000001'`,
      [id]
    );
    if (!report) return reply.status(404).send({ error: 'Report not found' });
    return report;
  });

  fastify.post('/reports/generate', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as { report_type: string; title?: string };
    if (!body.report_type) {
      return reply.status(400).send({ error: 'report_type is required' });
    }

    const reportTitles: Record<string, string> = {
      market_analysis: `Market Analysis - ${new Date().toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}`,
      bid_analysis: 'Bid Pipeline Analysis',
      pipeline_review: 'Pipeline Health Review',
      competitor_analysis: 'Competitive Landscape Analysis',
    };

    const title = body.title || reportTitles[body.report_type] || 'Intelligence Report';

    // Gather live context from DB
    const tenders = await db.query<Tender>(
      `SELECT * FROM tenders WHERE status = 'open' ORDER BY created_at DESC LIMIT 5`
    );

    const metricsRows = await db.query<Record<string, unknown>>(`
      SELECT
        COUNT(*) FILTER (WHERE t.status = 'open') as total_active_tenders,
        COALESCE(AVG(ts.fit_score) FILTER (WHERE t.status = 'open'), 0) as avg_fit_score,
        COUNT(DISTINCT b.id) FILTER (WHERE b.stage NOT IN ('won','lost')) as bids_in_progress,
        COUNT(*) FILTER (WHERE t.status = 'open' AND t.close_date BETWEEN NOW() AND NOW() + INTERVAL '7 days') as deadlines_this_week,
        COUNT(*) FILTER (WHERE t.publish_date >= NOW() - INTERVAL '7 days') as new_this_week,
        COUNT(*) FILTER (WHERE ts.fit_score >= 70) as high_score_count
      FROM tenders t
      LEFT JOIN tender_scores ts ON ts.tender_id = t.id AND ts.user_id = '00000000-0000-0000-0000-000000000001'
      LEFT JOIN bids b ON b.tender_id = t.id AND b.user_id = '00000000-0000-0000-0000-000000000001'
    `);
    const metricsRow = metricsRows[0] ?? {};
    const metrics: DashboardMetrics = {
      total_active_tenders: Number(metricsRow.total_active_tenders ?? 0),
      avg_fit_score: Math.round(Number(metricsRow.avg_fit_score ?? 0)),
      bids_in_progress: Number(metricsRow.bids_in_progress ?? 0),
      deadlines_this_week: Number(metricsRow.deadlines_this_week ?? 0),
      new_this_week: Number(metricsRow.new_this_week ?? 0),
      high_score_count: Number(metricsRow.high_score_count ?? 0),
    };

    const profile = await db.queryOne<CapabilityProfile>(
      `SELECT * FROM capability_profiles WHERE user_id = '00000000-0000-0000-0000-000000000001' LIMIT 1`
    ) ?? {
      id: '00000000-0000-0000-0000-000000000002', user_id: '00000000-0000-0000-0000-000000000001', name: 'My Organisation',
      unspsc_categories: [], certifications: [], geo_regions: [],
      min_contract_value: null, max_contract_value: null, description: null,
    };

    const reportId = `r-${Date.now()}`;
    const now = new Date().toISOString();

    try {
      const data = {
        tenders,
        metrics: metrics as unknown as Record<string, unknown>,
        profile,
      };

      const content = await generateReport(body.report_type, data);

      await db.query(
        `INSERT INTO reports (id, user_id, report_type, title, content, created_at)
         VALUES ($1, '00000000-0000-0000-0000-000000000001', $2, $3, $4, $5)`,
        [reportId, body.report_type, title, content, now]
      );

      return reply.status(201).send({ id: reportId, user_id: '00000000-0000-0000-0000-000000000001', report_type: body.report_type, title, content, created_at: now });
    } catch (err) {
      fastify.log.error(err);
      const stubContent = `# ${title}\n\nReport generation failed. Please check your ANTHROPIC_API_KEY environment variable.\n`;

      await db.query(
        `INSERT INTO reports (id, user_id, report_type, title, content, created_at)
         VALUES ($1, '00000000-0000-0000-0000-000000000001', $2, $3, $4, $5)`,
        [reportId, body.report_type, title, stubContent, now]
      );

      return reply.status(201).send({ id: reportId, user_id: '00000000-0000-0000-0000-000000000001', report_type: body.report_type, title, content: stubContent, created_at: now });
    }
  });

  fastify.delete('/reports/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const existing = await db.queryOne<Report>(
      `SELECT id FROM reports WHERE id = $1 AND user_id = '00000000-0000-0000-0000-000000000001'`,
      [id]
    );
    if (!existing) return reply.status(404).send({ error: 'Report not found' });
    await db.query(`DELETE FROM reports WHERE id = $1`, [id]);
    return reply.status(204).send();
  });
}
