import { FastifyInstance, FastifyRequest } from 'fastify';
import { db } from '../services/db.js';
import { DashboardMetrics, TenderScore } from '../types.js';

export async function dashboardRoutes(fastify: FastifyInstance) {
  fastify.get('/dashboard/metrics', async (_request: FastifyRequest) => {
    const rows = await db.query<Record<string, unknown>>(`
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

    const row = rows[0] ?? {};
    const metrics: DashboardMetrics = {
      total_active_tenders: Number(row.total_active_tenders ?? 0),
      avg_fit_score: Math.round(Number(row.avg_fit_score ?? 0)),
      bids_in_progress: Number(row.bids_in_progress ?? 0),
      deadlines_this_week: Number(row.deadlines_this_week ?? 0),
      new_this_week: Number(row.new_this_week ?? 0),
      high_score_count: Number(row.high_score_count ?? 0),
    };
    return metrics;
  });

  fastify.get('/dashboard/feed', async (_request: FastifyRequest) => {
    const tenderRows = await db.query<Record<string, unknown>>(`
      SELECT t.*, ts.id as score_id, ts.fit_score, ts.category_score, ts.value_score,
             ts.compliance_score, ts.geo_score, ts.competitive_score, ts.agency_score,
             ts.win_probability, ts.bid_recommendation, ts.reasoning,
             ts.created_at as score_created_at
      FROM tenders t
      LEFT JOIN tender_scores ts ON ts.tender_id = t.id AND ts.user_id = '00000000-0000-0000-0000-000000000001'
      WHERE t.status = 'open'
      ORDER BY COALESCE(ts.fit_score, 0) DESC
      LIMIT 10
    `);

    const feed = tenderRows.map(row => {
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

    const deadlineRows = await db.query<Record<string, unknown>>(`
      SELECT id, title, agency, close_date, state
      FROM tenders
      WHERE status = 'open'
      ORDER BY close_date ASC
      LIMIT 5
    `);

    const upcomingDeadlines = deadlineRows.map(r => ({
      id: r.id,
      title: r.title,
      agency: r.agency,
      close_date: r.close_date,
      state: r.state,
    }));

    // Recent activity from DB — empty if no data
    const activityRows = await db.query<Record<string, unknown>>(`
      SELECT 'score' as type,
             CONCAT('AI scored "', t.title, '" — ', ts.fit_score::text, '/100 ',
               CASE ts.bid_recommendation WHEN 'bid' THEN 'Bid recommended'
                 WHEN 'no_bid' THEN 'No bid recommended' ELSE 'Maybe' END) as message,
             ts.created_at as time
      FROM tender_scores ts
      JOIN tenders t ON t.id = ts.tender_id
      WHERE ts.user_id = '00000000-0000-0000-0000-000000000001'
      ORDER BY ts.created_at DESC
      LIMIT 5
    `);

    const recentActivity = activityRows.map(r => ({
      type: r.type,
      message: r.message,
      time: r.time,
    }));

    return { feed, upcoming_deadlines: upcomingDeadlines, recent_activity: recentActivity };
  });
}
