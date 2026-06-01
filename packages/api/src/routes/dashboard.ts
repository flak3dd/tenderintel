import { FastifyInstance, FastifyRequest } from 'fastify';
import { MOCK_METRICS, MOCK_TENDERS, MOCK_SCORES } from '../mockData.js';

export async function dashboardRoutes(fastify: FastifyInstance) {
  fastify.get('/dashboard/metrics', async (_request: FastifyRequest) => {
    return MOCK_METRICS;
  });

  fastify.get('/dashboard/feed', async (_request: FastifyRequest) => {
    const topTenders = MOCK_TENDERS
      .filter(t => t.status === 'open')
      .map(t => {
        const score = MOCK_SCORES.find(s => s.tender_id === t.id);
        return { ...t, score: score || null };
      })
      .sort((a, b) => {
        const scoreA = a.score?.fit_score ?? 0;
        const scoreB = b.score?.fit_score ?? 0;
        return scoreB - scoreA;
      })
      .slice(0, 10);

    const upcomingDeadlines = MOCK_TENDERS
      .filter(t => t.status === 'open')
      .sort((a, b) => new Date(a.close_date).getTime() - new Date(b.close_date).getTime())
      .slice(0, 5)
      .map(t => ({
        id: t.id,
        title: t.title,
        agency: t.agency,
        close_date: t.close_date,
        state: t.state,
      }));

    const recentActivity = [
      { type: 'score', message: 'AI scored "WofG Cloud Panel" — 88/100 Bid recommended', time: '2 hours ago' },
      { type: 'alert', message: 'New tender: "ACT Digital Identity Framework" matches your profile', time: '5 hours ago' },
      { type: 'score', message: 'AI scored "NSW Cyber Managed Services" — 84/100 Bid recommended', time: '1 day ago' },
      { type: 'deadline', message: 'QLD Cybersecurity Panel closes in 14 days', time: '1 day ago' },
      { type: 'score', message: 'AI scored "Services Australia Digital Transform" — 75/100 Maybe', time: '2 days ago' },
    ];

    return {
      feed: topTenders,
      upcoming_deadlines: upcomingDeadlines,
      recent_activity: recentActivity,
    };
  });
}
