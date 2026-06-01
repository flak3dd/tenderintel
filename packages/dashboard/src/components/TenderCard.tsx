'use client';

import { Tender } from '@/data/mockData';
import { formatValueRange, formatDate, daysUntil, scoreBg, recommendationBadge, stateLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Calendar, Building2, ExternalLink } from 'lucide-react';

interface TenderCardProps {
  tender: Tender;
  onClick?: () => void;
}

export function TenderCard({ tender, onClick }: TenderCardProps) {
  const days = daysUntil(tender.close_date);
  const isUrgent = days <= 14 && days > 0;
  const isPast = days <= 0;

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all cursor-pointer group',
        onClick && 'hover:bg-slate-800/50'
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">
              {stateLabel(tender.state)}
            </span>
            {tender.score && (
              <>
                <span className={cn('text-xs px-2 py-0.5 rounded font-semibold', scoreBg(tender.score.fit_score))}>
                  {tender.score.fit_score}
                </span>
                <span className={cn('text-xs px-2 py-0.5 rounded capitalize', recommendationBadge(tender.score.bid_recommendation))}>
                  {tender.score.bid_recommendation.replace('_', ' ')}
                </span>
              </>
            )}
          </div>
          <h3 className="text-sm font-semibold text-slate-100 leading-snug line-clamp-2 group-hover:text-white">
            {tender.title}
          </h3>
        </div>
      </div>

      {/* Agency */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
        <Building2 className="w-3 h-3 flex-shrink-0" />
        <span className="truncate">{tender.agency}</span>
      </div>

      {/* Value */}
      <div className="text-sm font-semibold text-slate-200 mb-3">
        {formatValueRange(tender.value_min, tender.value_max)} AUD
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className={cn(
          'flex items-center gap-1.5 text-xs',
          isPast ? 'text-slate-500' : isUrgent ? 'text-orange-400' : 'text-slate-400'
        )}>
          <Calendar className="w-3 h-3" />
          <span>
            {isPast ? 'Closed' : isUrgent ? `${days}d remaining` : `Closes ${formatDate(tender.close_date)}`}
          </span>
        </div>
        {tender.raw_url && (
          <a
            href={tender.raw_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="text-slate-500 hover:text-slate-300 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* Score bars */}
      {tender.score && (
        <div className="mt-4 pt-4 border-t border-slate-800">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Category', value: tender.score.category_score },
              { label: 'Compliance', value: tender.score.compliance_score },
              { label: 'Competitive', value: tender.score.competitive_score },
            ].map(({ label, value }) => (
              <div key={label}>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>{label}</span>
                  <span>{value}</span>
                </div>
                <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full', value >= 70 ? 'bg-green-500' : value >= 50 ? 'bg-yellow-500' : 'bg-red-500')}
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
