'use client';

import { useState } from 'react';
import { TENDERS, METRICS, BIDS } from '@/data/mockData';
import { TenderCard } from '@/components/TenderCard';
import { TenderModal } from '@/components/TenderModal';
import { formatDate, daysUntil, stateLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Tender } from '@/data/mockData';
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

const RECENT_ACTIVITY = [
  { type: 'score', icon: Zap, msg: 'AI scored "WofG Cloud Panel" — 88/100 Bid recommended', time: '2 hours ago', color: 'text-blue-400' },
  { type: 'alert', icon: Star, msg: 'New tender: "ACT Digital Identity Framework" matches your profile', time: '5 hours ago', color: 'text-yellow-400' },
  { type: 'score', icon: Zap, msg: 'AI scored "NSW Cyber Managed Services" — 84/100 Bid recommended', time: '1 day ago', color: 'text-blue-400' },
  { type: 'deadline', icon: AlertTriangle, msg: 'QLD Cybersecurity Panel closes in 14 days', time: '1 day ago', color: 'text-orange-400' },
  { type: 'submitted', icon: CheckCircle2, msg: 'Bid submitted: QLD Cybersecurity Advisory Panel', time: '2 days ago', color: 'text-green-400' },
];

export default function DashboardPage() {
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);

  const topTenders = TENDERS
    .filter(t => t.status === 'open' && t.score)
    .sort((a, b) => (b.score?.fit_score ?? 0) - (a.score?.fit_score ?? 0))
    .slice(0, 6);

  const upcomingDeadlines = TENDERS
    .filter(t => t.status === 'open')
    .sort((a, b) => new Date(a.close_date).getTime() - new Date(b.close_date).getTime())
    .slice(0, 6);

  const metricCards = [
    { label: 'Active Tenders', value: METRICS.total_active_tenders, icon: FileText, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
    { label: 'Avg Match Score', value: `${METRICS.avg_fit_score}/100`, icon: Target, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
    { label: 'Bids in Progress', value: METRICS.bids_in_progress, icon: Kanban, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
    { label: 'Deadlines This Week', value: METRICS.deadlines_this_week, icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
  ];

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
          Live — {METRICS.new_this_week} new tenders this week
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
          <div className="grid gap-3 sm:grid-cols-2">
            {topTenders.map(tender => (
              <TenderCard key={tender.id} tender={tender} onClick={() => setSelectedTender(tender)} />
            ))}
          </div>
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
              {upcomingDeadlines.map(t => {
                const days = daysUntil(t.close_date);
                const urgent = days <= 14;
                return (
                  <div
                    key={t.id}
                    className="px-4 py-3 hover:bg-slate-800/50 cursor-pointer transition-colors"
                    onClick={() => setSelectedTender(t)}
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
              })}
            </div>
          </div>

          {/* Recent activity */}
          <div>
            <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-blue-400" />
              Recent AI Activity
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
              {RECENT_ACTIVITY.map((item, i) => (
                <div key={i} className="px-4 py-3 flex items-start gap-3">
                  <item.icon className={cn('w-3.5 h-3.5 mt-0.5 flex-shrink-0', item.color)} />
                  <div>
                    <div className="text-xs text-slate-300 leading-snug">{item.msg}</div>
                    <div className="text-xs text-slate-600 mt-1">{item.time}</div>
                  </div>
                </div>
              ))}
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
                const count = BIDS.filter(b => b.stage === stage).length;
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
