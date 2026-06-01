'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '@/lib/api';
import { TenderModal } from '@/components/TenderModal';
import { formatValueRange, formatDate, daysUntil, scoreBg, recommendationBadge, stateLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Tender } from '@/data/mockData';
import { Search, SlidersHorizontal, Calendar, Building2 } from 'lucide-react';

const STATES = ['ALL', 'FED', 'NSW', 'VIC', 'QLD', 'WA', 'SA', 'ACT', 'NT', 'TAS'];
const STATUSES = ['ALL', 'open', 'closed', 'awarded'];

interface TendersResponse {
  tenders: Tender[];
  total: number;
}

export default function TendersPage() {
  const [search, setSearch] = useState('');
  const [state, setState] = useState('ALL');
  const [status, setStatus] = useState('open');
  const [minScore, setMinScore] = useState(0);
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);
  const [sortBy, setSortBy] = useState<'score' | 'close_date' | 'value'>('score');
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTenders = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (state !== 'ALL') params.set('state', state);
    if (status !== 'ALL') params.set('status', status);
    if (search) params.set('search', search);
    if (minScore > 0) params.set('min_score', String(minScore));

    apiFetch<TendersResponse>(`/api/tenders?${params}`)
      .then(data => {
        let results = [...data.tenders];
        results.sort((a, b) => {
          if (sortBy === 'score') return (b.score?.fit_score ?? 0) - (a.score?.fit_score ?? 0);
          if (sortBy === 'close_date') return new Date(a.close_date).getTime() - new Date(b.close_date).getTime();
          if (sortBy === 'value') return (b.value_max ?? 0) - (a.value_max ?? 0);
          return 0;
        });
        setTenders(results);
        setError(null);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [search, state, status, minScore, sortBy]);

  useEffect(() => {
    const timer = setTimeout(fetchTenders, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchTenders, search]);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Tender Discovery</h1>
        <p className="text-sm text-slate-400 mt-0.5">Browse and filter Australian Government opportunities</p>
      </div>

      {/* Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <div className="flex-1 min-w-64 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search tenders, agencies..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* State filter */}
          <select
            value={state}
            onChange={e => setState(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {STATES.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All States' : stateLabel(s)}</option>)}
          </select>

          {/* Status filter */}
          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {STATUSES.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="score">Sort: AI Score</option>
            <option value="close_date">Sort: Closing Soon</option>
            <option value="value">Sort: Value</option>
          </select>

          {/* Min score */}
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <span className="text-xs text-slate-400">Min Score:</span>
            <input
              type="range"
              min="0"
              max="90"
              step="10"
              value={minScore}
              onChange={e => setMinScore(Number(e.target.value))}
              className="w-20 accent-blue-500"
            />
            <span className="text-xs text-slate-300 w-6">{minScore > 0 ? minScore : 'All'}</span>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="text-xs text-slate-500">
        {loading ? 'Loading...' : `Showing ${tenders.length} tender${tenders.length !== 1 ? 's' : ''}${search ? ` matching "${search}"` : ''}`}
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
          Failed to load tenders: {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden animate-pulse">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="px-4 py-4 border-b border-slate-800 last:border-0">
              <div className="h-4 w-2/3 bg-slate-800 rounded mb-2" />
              <div className="h-3 w-1/3 bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      {!loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400">Tender</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 hidden md:table-cell">Agency</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 hidden lg:table-cell">Value (AUD)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 hidden md:table-cell">Closes</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-slate-400">Score</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 hidden sm:table-cell">Rec</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {tenders.map(tender => {
                const days = daysUntil(tender.close_date);
                const urgent = days > 0 && days <= 14;
                return (
                  <tr
                    key={tender.id}
                    onClick={() => setSelectedTender(tender)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-mono">{stateLabel(tender.state)}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-200 line-clamp-1">{tender.title}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5 md:hidden">{tender.agency.split(' ').slice(0, 3).join(' ')}</div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Building2 className="w-3 h-3 flex-shrink-0" />
                        <span className="line-clamp-2">{tender.agency}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="text-sm text-slate-300">{formatValueRange(tender.value_min, tender.value_max)}</span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className={cn('flex items-center gap-1.5 text-xs', urgent ? 'text-orange-400' : days <= 0 ? 'text-slate-500' : 'text-slate-400')}>
                        <Calendar className="w-3 h-3" />
                        {days <= 0 ? 'Closed' : formatDate(tender.close_date)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {tender.score ? (
                        <span className={cn('text-xs px-2 py-0.5 rounded font-bold', scoreBg(tender.score.fit_score))}>
                          {tender.score.fit_score}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center hidden sm:table-cell">
                      {tender.score ? (
                        <span className={cn('text-xs px-2 py-0.5 rounded capitalize', recommendationBadge(tender.score.bid_recommendation))}>
                          {tender.score.bid_recommendation.replace('_', ' ')}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {tenders.length === 0 && !error && (
            <div className="px-4 py-12 text-center text-slate-500">
              {search ? `No tenders match "${search}"` : 'No tenders found. The crawler hasn\'t run yet.'}
            </div>
          )}
        </div>
      )}

      {selectedTender && (
        <TenderModal tender={selectedTender} onClose={() => setSelectedTender(null)} />
      )}
    </div>
  );
}
