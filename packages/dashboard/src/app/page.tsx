'use client';

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';
import { TenderCard } from '@/components/TenderCard';
import { TenderModal } from '@/components/TenderModal';
import { formatDate, daysUntil, stateLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Tender, DashboardMetrics } from '@/data/mockData';
import {
  FileText,
  Target,
  Kanban,
  Clock,
  TrendingUp,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Star,
} from 'lucide-react';

interface ActivityItem {
  type: string;
  message: string;
  time: string;
}

interface FeedResponse {
  feed: Tender[];
  upcoming_deadlines: { id: string; title: string; agency: string; close_date: string; state: string }[];
  recent_activity: ActivityItem[];
}

interface PipelineSummary {
  spotted: number;
  qualifying: number;
  bidding: number;
  submitted: number;
}

const ACTIVITY_ICONS: Record<string, { icon: typeof Zap; color: string }> = {
  score: { icon: Zap, color: 'text-blue-400' },
  alert: { icon: Star, color: 'text-yellow-400' },
  deadline: { icon: AlertTriangle, color: 'text-orange-400' },
  submitted: { icon: CheckCircle2, color: 'text-green-400' },
};

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-800 rounded" />
          <div className="h-4 w-72 bg-slate-800 rounded" />
        </div>
        <div className="h-8 w-48 bg-slate-800 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-4 h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 grid gap-3 sm:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl h-40" />
          ))}
        </div>
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl h-64" />
          <div className="bg-slate-900 border border-slate-800 rounded-xl h-48" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [pipeline, setPipeline] = useState<PipelineSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<DashboardMetrics>('/api/dashboard/metrics'),
      apiFetch<FeedResponse>('/api/dashboard/feed'),
      apiFetch<{ id: string; stage: string }[]>('/api/bids'),
    ])
      .then(([m, f, bids]) => {
        setMetrics(m);
        setFeed(f);
        const summary: PipelineSummary = { spotted: 0, qualifying: 0, bidding: 0, submitted: 0 };
        for (const bid of bids) {
          if (bid.stage in summary) summary[bid.stage as keyof PipelineSummary]++;
        }
        setPipeline(summary);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="text-center">
          <div className="text-slate-400 text-sm mb-2">Unable to load dashboard data</div>
          <div className="text-slate-600 text-xs">{error}</div>
        </div>
      </div>
    );
  }

  const metricCards = [
    { label: 'Active Tenders', value: metrics?.total_active_tenders ?? 0, icon: FileText, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    { label: 'Avg Match Score', value: `${metrics?.avg_fit_score ?? 0}/100`, icon: Target, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
    { label: 'Bids in Progress', value: metrics?.bids_in_progress ?? 0, icon: Kanban, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
    { label: 'Deadlines This Week', value: metrics?.deadlines_this_week ?? 0, icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
  ];

  const topTenders = feed?.feed ?? [];
  const upcomingDeadlines = feed?.upcoming_deadlines ?? [];
  const recentActivity = feed?.recent_activity ?? [];

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Command Centre</h1>
          <p className="text-sm text-slate-400 mt-0.5">Your AI-powered Australian Government tender intelligence</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          Live — {metrics?.new_this_week ?? 0} new tenders this week
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className={cn('bg-slate-900 border rounded-xl p-4', bg)}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <Icon className={cn('w-4 h-4', color)} />
            </div>
            <div className={cn('text-2xl font-bold', color)}>{value}</div>
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Opportunity Feed */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              Top Scored Opportunities
            </h2>
            <a href="/tenders" className="text-xs text-blue-400 hover:text-blue-300">View all →</a>
          </div>
          {topTenders.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-sm">
              No tenders found. The crawler hasn&apos;t run yet.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {topTenders.map(tender => (
                <TenderCard key={tender.id} tender={tender} onClick={() => setSelectedTender(tender)} />
              ))}
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Upcoming deadlines */}
          <div>
            <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-orange-400" />
              Upcoming Deadlines
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
              {upcomingDeadlines.length === 0 ? (
                <div className="px-4 py-6 text-center text-slate-600 text-xs">No upcoming deadlines</div>
              ) : (
                upcomingDeadlines.map(t => {
                  const days = daysUntil(t.close_date);
                  const urgent = days <= 14;
                  return (
                    <div
                      key={t.id}
                      className="px-4 py-3 hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-medium text-slate-200 line-clamp-1 mb-1">{t.title}</div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500">{stateLabel(t.state)} · {t.agency.split(' ').slice(0, 2).join(' ')}</span>
                        <span className={cn('text-xs font-semibold', urgent ? 'text-orange-400' : 'text-slate-400')}>
                          {days <= 0 ? 'Closed' : `${days}d`}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Recent activity */}
          <div>
            <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-blue-400" />
              Recent AI Activity
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
              {recentActivity.length === 0 ? (
                <div className="px-4 py-6 text-center text-slate-600 text-xs">No AI activity yet</div>
              ) : (
                recentActivity.map((item, i) => {
                  const IconConfig = ACTIVITY_ICONS[item.type] ?? ACTIVITY_ICONS.score;
                  const Icon = IconConfig.icon;
                  return (
                    <div key={i} className="px-4 py-3 flex items-start gap-3">
                      <Icon className={cn('w-3.5 h-3.5 mt-0.5 flex-shrink-0', IconConfig.color)} />
                      <div>
                        <div className="text-xs text-slate-300 leading-snug">{item.message}</div>
                        <div className="text-xs text-slate-600 mt-1">
                          {typeof item.time === 'string' && item.time.includes('T')
                            ? new Date(item.time).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })
                            : item.time}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Pipeline summary */}
          <div>
            <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2 mb-3">
              <Kanban className="w-4 h-4 text-purple-400" />
              Pipeline Summary
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              {(['spotted', 'qualifying', 'bidding', 'submitted'] as const).map(stage => {
                const count = pipeline?.[stage] ?? 0;
                const labels: Record<string, string> = { spotted: 'Spotted', qualifying: 'Qualifying', bidding: 'Bidding', submitted: 'Submitted' };
                const colors: Record<string, string> = { spotted: 'bg-slate-500', qualifying: 'bg-blue-500', bidding: 'bg-purple-500', submitted: 'bg-orange-500' };
                return (
                  <div key={stage} className="flex items-center justify-between py-1.5">
                    <div className="flex items-center gap-2">
                      <div className={cn('w-2 h-2 rounded-full', colors[stage])} />
                      <span className="text-xs text-slate-400">{labels[stage]}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-200">{count}</span>
                  </div>
                );
              })}
              <a href="/pipeline" className="block text-center text-xs text-blue-400 hover:text-blue-300 mt-3 pt-3 border-t border-slate-800">
                View full pipeline →
              </a>
            </div>
          </div>
        </div>
      </div>

      {selectedTender && (
        <TenderModal tender={selectedTender} onClose={() => setSelectedTender(null)} />
      )}
    </div>
  );
}
