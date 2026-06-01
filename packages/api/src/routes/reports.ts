import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { MOCK_REPORTS, MOCK_TENDERS, MOCK_METRICS, MOCK_CAPABILITY_PROFILE } from '../mockData.js';
import { generateReport } from '../services/ai.js';
import { Report } from '../types.js';

const MAX_REPORTS = 100;
const reports = [...MOCK_REPORTS];

export async function reportRoutes(fastify: FastifyInstance) {
  fastify.get('/reports', async (_request: FastifyRequest) => {
    return reports.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  });

  fastify.get('/reports/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const report = reports.find(r => r.id === id);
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

    try {
      const data = {
        tenders: MOCK_TENDERS.filter(t => t.status === 'open').slice(0, 5),
        metrics: MOCK_METRICS as unknown as Record<string, unknown>,
        profile: MOCK_CAPABILITY_PROFILE,
      };

      const content = await generateReport(body.report_type, data);

      const newReport: Report = {
        id: `r-${Date.now()}`,
        user_id: 'u-001',
        report_type: body.report_type,
        title,
        content,
        created_at: new Date().toISOString(),
      };

      // Cap the in-memory store to prevent unbounded growth
      if (reports.length >= MAX_REPORTS) {
        reports.splice(0, reports.length - MAX_REPORTS + 1);
      }
      reports.push(newReport);
      return reply.status(201).send(newReport);
    } catch (err) {
      fastify.log.error(err);
      // Return stub report if AI fails
      const stubReport: Report = {
        id: `r-${Date.now()}`,
        user_id: 'u-001',
        report_type: body.report_type,
        title,
        content: `# ${title}\n\nReport generation failed. Please check your ANTHROPIC_API_KEY environment variable.\n`,
        created_at: new Date().toISOString(),
      };
      if (reports.length >= MAX_REPORTS) {
        reports.splice(0, reports.length - MAX_REPORTS + 1);
      }
      reports.push(stubReport);
      return reply.status(201).send(stubReport);
    }
  });

  fastify.delete('/reports/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const idx = reports.findIndex(r => r.id === id);
    if (idx === -1) return reply.status(404).send({ error: 'Report not found' });
    reports.splice(idx, 1);
    return reply.status(204).send();
  });
}
