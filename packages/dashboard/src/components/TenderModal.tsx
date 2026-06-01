'use client';

import { useState } from 'react';
import { Tender } from '@/data/mockData';
import { formatValueRange, formatDate, scoreBg, recommendationBadge, stateLabel } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { X, ExternalLink, Calendar, Building2, Tag, Users, Loader2, ChevronRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';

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

interface SupplierMatch {
  supplier_id: string;
  supplier_name: string;
  match_score: number;
  capability_gaps: string[];
  capability_strengths: string[];
  estimated_margin_pct: number;
  bid_viability: 'strong' | 'viable' | 'marginal' | 'unsuitable';
  recommendation: string;
}

interface AnalysisResult {
  requirements: {
    service_categories: string[];
    mandatory_certifications: string[];
    security_clearances: string[];
    delivery_location: string[];
    estimated_duration_months: number | null;
    contract_type: string;
    key_skills: string[];
    summary: string;
  } | null;
  matches: SupplierMatch[];
}

const VIABILITY_COLOURS: Record<string, string> = {
  strong: 'bg-green-500/10 text-green-400 border border-green-500/20',
  viable: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  marginal: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  unsuitable: 'bg-red-500/10 text-red-400 border border-red-500/20',
};

function SupplierMatchCard({ match }: { match: SupplierMatch }) {
  return (
    <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="text-sm font-bold text-slate-100">{match.supplier_name}</div>
          <div className="text-xs text-slate-500 mt-0.5">{match.recommendation}</div>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span className={cn('text-xs px-2 py-0.5 rounded capitalize font-medium', VIABILITY_COLOURS[match.bid_viability] || '')}>
            {match.bid_viability}
          </span>
          <span className="text-xs text-slate-400 font-mono">~{match.estimated_margin_pct}% margin</span>
        </div>
      </div>

      {/* Match score bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all',
              match.match_score >= 70 ? 'bg-green-500' : match.match_score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
            )}
            style={{ width: `${match.match_score}%` }}
          />
        </div>
        <span className="text-xs font-mono text-slate-300 w-8 text-right">{match.match_score}</span>
      </div>

      {/* Strengths */}
      {match.capability_strengths.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 mb-1">Strengths</div>
          <ul className="space-y-0.5">
            {match.capability_strengths.slice(0, 3).map((s, i) => (
              <li key={i} className="flex items-start gap-1.5 text-xs text-green-400">
                <span className="text-green-500 mt-0.5">+</span> {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Gaps */}
      {match.capability_gaps.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 mb-1">Gaps</div>
          <ul className="space-y-0.5">
            {match.capability_gaps.slice(0, 3).map((g, i) => (
              <li key={i} className="flex items-start gap-1.5 text-xs text-orange-400">
                <span className="text-orange-500 mt-0.5">!</span> {g}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function TenderModal({ tender, onClose }: TenderModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'suppliers'>('overview');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const runAnalysis = async () => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    try {
      // Run match (which also extracts requirements if needed)
      const result = await apiFetch<AnalysisResult>(`/api/analysis/match/${tender.id}`, {
        method: 'POST',
      });
      setAnalysis(result);
    } catch (err) {
      setAnalysisError((err as Error).message);
    } finally {
      setAnalysisLoading(false);
    }
  };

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

        {/* Tabs */}
        <div className="sticky top-[73px] bg-slate-900 border-b border-slate-800 px-6 z-10">
          <div className="flex gap-1 -mb-px">
            {([
              { id: 'overview' as const, label: 'Overview', icon: null },
              { id: 'suppliers' as const, label: 'Supplier Match', icon: <Users className="w-3 h-3" /> },
            ]).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors',
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                )}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {activeTab === 'overview' && (
            <>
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
            </>
          )}

          {activeTab === 'suppliers' && (
            <div className="space-y-5">
              {!analysis && !analysisLoading && (
                <div className="text-center py-8 space-y-4">
                  <div className="text-slate-400 text-sm">
                    Use AI to extract requirements from this tender and match against all suppliers in the database.
                  </div>
                  <button
                    onClick={runAnalysis}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    <Users className="w-4 h-4" />
                    Analyse Requirements & Match Suppliers
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {analysisLoading && (
                <div className="flex flex-col items-center justify-center py-12 space-y-3">
                  <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                  <div className="text-sm text-slate-400">Extracting requirements and matching suppliers...</div>
                  <div className="text-xs text-slate-500">This may take 10–20 seconds</div>
                </div>
              )}

              {analysisError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
                  Analysis failed: {analysisError}
                  <button onClick={() => setAnalysisError(null)} className="ml-3 underline text-red-300 text-xs">Dismiss</button>
                </div>
              )}

              {analysis && !analysisLoading && (
                <>
                  {/* Requirements summary */}
                  {analysis.requirements && (
                    <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 space-y-3">
                      <div className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Extracted Requirements</div>
                      <p className="text-sm text-slate-300 leading-relaxed">{analysis.requirements.summary}</p>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        {analysis.requirements.mandatory_certifications.length > 0 && (
                          <div>
                            <div className="text-slate-500 mb-1">Certifications</div>
                            <div className="flex flex-wrap gap-1">
                              {analysis.requirements.mandatory_certifications.map(c => (
                                <span key={c} className="bg-blue-500/10 text-blue-300 border border-blue-500/20 px-1.5 py-0.5 rounded">{c}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {analysis.requirements.key_skills.length > 0 && (
                          <div>
                            <div className="text-slate-500 mb-1">Key Skills</div>
                            <div className="flex flex-wrap gap-1">
                              {analysis.requirements.key_skills.slice(0, 4).map(s => (
                                <span key={s} className="bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">{s}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {analysis.requirements.contract_type && (
                          <div>
                            <div className="text-slate-500 mb-1">Contract Type</div>
                            <span className="text-slate-200 capitalize">{analysis.requirements.contract_type}</span>
                          </div>
                        )}
                        {analysis.requirements.estimated_duration_months && (
                          <div>
                            <div className="text-slate-500 mb-1">Duration</div>
                            <span className="text-slate-200">{analysis.requirements.estimated_duration_months} months</span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={runAnalysis}
                        className="text-xs text-blue-400 hover:text-blue-300 underline"
                      >
                        Re-run analysis
                      </button>
                    </div>
                  )}

                  {/* Supplier match cards */}
                  <div>
                    <div className="text-sm font-semibold text-slate-300 mb-3">
                      Supplier Matches ({analysis.matches.length})
                    </div>
                    <div className="space-y-3">
                      {analysis.matches.map(match => (
                        <SupplierMatchCard key={match.supplier_id} match={match} />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
