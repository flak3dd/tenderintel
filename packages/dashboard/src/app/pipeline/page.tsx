'use client';

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';
import { TenderModal } from '@/components/TenderModal';
import { formatValueRange, formatDate, scoreBg, stateLabel, daysUntil } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Bid, Tender } from '@/data/mockData';
import { Plus, ArrowRight, Calendar, Building2 } from 'lucide-react';

const STAGES = [
  { id: 'spotted', label: 'Spotted', color: 'border-slate-500', headerBg: 'bg-slate-500/10', dot: 'bg-slate-500' },
  { id: 'qualifying', label: 'Qualifying', color: 'border-blue-500', headerBg: 'bg-blue-500/10', dot: 'bg-blue-500' },
  { id: 'bidding', label: 'Bidding', color: 'border-purple-500', headerBg: 'bg-purple-500/10', dot: 'bg-purple-500' },
  { id: 'submitted', label: 'Submitted', color: 'border-orange-500', headerBg: 'bg-orange-500/10', dot: 'bg-orange-500' },
  { id: 'won', label: 'Won', color: 'border-green-500', headerBg: 'bg-green-500/10', dot: 'bg-green-500' },
  { id: 'lost', label: 'Lost', color: 'border-red-500', headerBg: 'bg-red-500/10', dot: 'bg-red-500' },
] as const;

type Stage = typeof STAGES[number]['id'];

export default function PipelinePage() {
  const [bids, setBids] = useState<Bid[]>([]);
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Bid[]>('/api/bids')
      .then(data => { setBids(data); setError(null); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const moveBid = async (bidId: string, newStage: Stage) => {
    setBids(prev => prev.map(b => b.id === bidId ? { ...b, stage: newStage } : b));
    try {
      await apiFetch(`/api/bids/${bidId}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: newStage }),
      });
    } catch {
      // Revert on failure
      apiFetch<Bid[]>('/api/bids').then(data => setBids(data)).catch(() => {});
    }
  };

  const totalValue = bids
    .filter(b => !['won', 'lost'].includes(b.stage))
    .reduce((sum, b) => sum + (b.tender?.value_max ?? 0), 0);

  if (loading) {
    return (
      <div className="p-6 space-y-5 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-7 w-32 bg-slate-800 rounded" />
            <div className="h-4 w-48 bg-slate-800 rounded" />
          </div>
          <div className="h-9 w-32 bg-slate-800 rounded-lg" />
        </div>
        <div className="flex gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="w-72 h-64 bg-slate-900 border border-slate-800 rounded-xl flex-shrink-0" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Bid Pipeline</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {error ? (
              <span className="text-red-400">{error}</span>
            ) : (
              <>
                {bids.filter(b => !['won', 'lost'].includes(b.stage)).length} active bids •
                Pipeline value: {totalValue >= 1_000_000 ? `$${(totalValue / 1_000_000).toFixed(0)}M+` : totalValue > 0 ? `$${(totalValue / 1000).toFixed(0)}K+` : '$0'} AUD
              </>
            )}
          </p>
        </div>
        <button className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-4 h-4" />
          Add Tender
        </button>
      </div>

      {/* Kanban board */}
      <div className="overflow-x-auto -mx-6 px-6">
        <div className="flex gap-4 min-w-max pb-4">
          {STAGES.map(stage => {
            const stageBids = bids.filter(b => b.stage === stage.id);
            return (
              <div key={stage.id} className={cn('w-72 rounded-xl border', stage.color)}>
                {/* Column header */}
                <div className={cn('px-3 py-2.5 rounded-t-xl flex items-center justify-between', stage.headerBg)}>
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full', stage.dot)} />
                    <span className="text-sm font-semibold text-slate-200">{stage.label}</span>
                  </div>
                  <span className="text-xs bg-slate-800/60 text-slate-400 px-2 py-0.5 rounded-full">{stageBids.length}</span>
                </div>

                {/* Cards */}
                <div className="p-2 space-y-2 min-h-32">
                  {stageBids.map(bid => (
                    <BidCard
                      key={bid.id}
                      bid={bid}
                      stages={STAGES}
                      onMove={moveBid}
                      onViewTender={() => bid.tender && setSelectedTender(bid.tender)}
                    />
                  ))}
                  {stageBids.length === 0 && (
                    <div className="py-6 text-center text-xs text-slate-600">No bids at this stage</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {bids.length === 0 && !error && (
        <div className="text-center py-12 text-slate-500 text-sm">
          No bids in your pipeline yet. Add a tender to get started.
        </div>
      )}

      {selectedTender && (
        <TenderModal tender={selectedTender} onClose={() => setSelectedTender(null)} />
      )}
    </div>
  );
}

function BidCard({ bid, stages, onMove, onViewTender }: {
  bid: Bid;
  stages: typeof STAGES;
  onMove: (id: string, stage: Stage) => void;
  onViewTender: () => void;
}) {
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const days = bid.tender ? daysUntil(bid.tender.close_date) : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 hover:border-slate-700 transition-colors">
      <div
        className="text-xs font-semibold text-slate-200 mb-1 cursor-pointer hover:text-blue-400 transition-colors line-clamp-2"
        onClick={onViewTender}
      >
        {bid.tender?.title ?? 'Unknown Tender'}
      </div>

      {bid.tender && (
        <>
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
            <Building2 className="w-3 h-3" />
            <span className="truncate">{bid.tender.agency.split(' ').slice(0, 3).join(' ')}</span>
          </div>
          <div className="text-xs text-slate-400 font-medium mb-2">
            {formatValueRange(bid.tender.value_min, bid.tender.value_max)} AUD
          </div>
        </>
      )}

      {bid.score && (
        <div className="mb-2">
          <span className={cn('text-xs px-1.5 py-0.5 rounded font-bold', scoreBg(bid.score.fit_score))}>
            {bid.score.fit_score}
          </span>
        </div>
      )}

      {bid.notes && (
        <div className="text-xs text-slate-500 italic mb-2 line-clamp-2">{bid.notes}</div>
      )}

      <div className="flex items-center justify-between">
        {days !== null && days > 0 && (
          <div className={cn('flex items-center gap-1 text-xs', days <= 14 ? 'text-orange-400' : 'text-slate-500')}>
            <Calendar className="w-3 h-3" />
            {days}d left
          </div>
        )}

        <div className="relative ml-auto">
          <button
            onClick={() => setShowMoveMenu(!showMoveMenu)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            Move <ArrowRight className="w-3 h-3" />
          </button>
          {showMoveMenu && (
            <div className="absolute right-0 bottom-full mb-1 bg-slate-800 border border-slate-700 rounded-lg py-1 z-10 shadow-xl min-w-32">
              {stages.map(s => (
                <button
                  key={s.id}
                  onClick={() => { onMove(bid.id, s.id); setShowMoveMenu(false); }}
                  className={cn(
                    'w-full px-3 py-1.5 text-left text-xs hover:bg-slate-700 transition-colors',
                    s.id === bid.stage ? 'text-slate-500' : 'text-slate-200'
                  )}
                  disabled={s.id === bid.stage}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
