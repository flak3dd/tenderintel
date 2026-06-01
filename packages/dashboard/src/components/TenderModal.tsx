'use client';

import { Tender } from '@/data/mockData';
import { formatValueRange, formatDate, scoreBg, recommendationBadge, stateLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { X, ExternalLink, Calendar, Building2, Tag } from 'lucide-react';

interface TenderModalProps {
  tender: Tender;
  onClose: () => void;
}

const SCORE_DIMENSIONS = [
  { key: 'category_score', label: 'Category Match' },
  { key: 'value_score', label: 'Value Alignment' },
  { key: 'compliance_score', label: 'Compliance' },
  { key: 'geo_score', label: 'Geography' },
  { key: 'competitive_score', label: 'Competitive Position' },
  { key: 'agency_score', label: 'Agency Relationship' },
] as const;

export function TenderModal({ tender, onClose }: TenderModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-start justify-between gap-4 rounded-t-2xl z-10">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">
                {tender.portal_id}
              </span>
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                {stateLabel(tender.state)}
              </span>
              {tender.score && (
                <>
                  <span className={cn('text-xs px-2 py-0.5 rounded font-bold', scoreBg(tender.score.fit_score))}>
                    AI Score: {tender.score.fit_score}/100
                  </span>
                  <span className={cn('text-xs px-2 py-0.5 rounded capitalize', recommendationBadge(tender.score.bid_recommendation))}>
                    {tender.score.bid_recommendation.replace('_', ' ')}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg font-bold text-white leading-snug">{tender.title}</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                <Building2 className="w-3 h-3" /> Agency
              </div>
              <div className="text-sm font-medium text-slate-200">{tender.agency}</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="text-xs text-slate-500 mb-1">Contract Value</div>
              <div className="text-sm font-semibold text-slate-200">{formatValueRange(tender.value_min, tender.value_max)} AUD</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                <Calendar className="w-3 h-3" /> Published
              </div>
              <div className="text-sm text-slate-200">{formatDate(tender.publish_date)}</div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                <Calendar className="w-3 h-3" /> Closes
              </div>
              <div className="text-sm font-semibold text-slate-200">{formatDate(tender.close_date)}</div>
            </div>
          </div>

          {/* Categories */}
          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
              <Tag className="w-3 h-3" /> UNSPSC Categories
            </div>
            <div className="flex flex-wrap gap-2">
              {tender.categories.map(cat => (
                <span key={cat} className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded font-mono">
                  {cat}
                </span>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-2">Description</h3>
            <p className="text-sm text-slate-400 leading-relaxed">{tender.description}</p>
          </div>

          {/* AI Score Breakdown */}
          {tender.score && (
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-3">AI Score Breakdown</h3>
              <div className="space-y-2.5">
                {SCORE_DIMENSIONS.map(({ key, label }) => {
                  const value = tender.score![key] ?? 0;
                  return (
                    <div key={key} className="flex items-center gap-3">
                      <div className="w-36 text-xs text-slate-400">{label}</div>
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={cn('h-full rounded-full transition-all', value >= 70 ? 'bg-green-500' : value >= 50 ? 'bg-yellow-500' : 'bg-red-500')}
                          style={{ width: `${value}%` }}
                        />
                      </div>
                      <div className="w-8 text-xs text-slate-300 text-right font-mono">{value}</div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                <div className="text-xs font-semibold text-blue-400 mb-1.5">AI Reasoning</div>
                <p className="text-sm text-slate-300 leading-relaxed">{tender.score.reasoning}</p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">Win Probability</div>
                  <div className="text-xl font-bold text-slate-100">{(tender.score.win_probability ?? 0).toFixed(0)}%</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">Recommendation</div>
                  <div className={cn('text-sm font-bold capitalize', tender.score.bid_recommendation === 'bid' ? 'text-green-400' : tender.score.bid_recommendation === 'maybe' ? 'text-yellow-400' : 'text-red-400')}>
                    {tender.score.bid_recommendation.replace('_', ' ')}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Documents */}
          {tender.documents.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-2">Documents</h3>
              <div className="space-y-2">
                {tender.documents.map((doc, i) => (
                  <a
                    key={i}
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {doc.name}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
