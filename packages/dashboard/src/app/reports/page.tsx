'use client';

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';
import type { Report } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { BarChart3, Plus, X, ChevronRight, FileText, TrendingUp, Kanban, Users } from 'lucide-react';

const REPORT_TYPES = [
  { id: 'market_analysis', label: 'Market Analysis', icon: TrendingUp, description: 'Overview of current tender opportunities and market trends' },
  { id: 'bid_analysis', label: 'Bid/No-Bid Analysis', icon: FileText, description: 'Detailed analysis for a specific tender opportunity' },
  { id: 'pipeline_review', label: 'Pipeline Review', icon: Kanban, description: 'Health check on your current bid pipeline' },
  { id: 'competitor_analysis', label: 'Competitor Analysis', icon: Users, description: 'Competitive landscape in Australian government markets' },
];

const TYPE_BADGE_COLORS: Record<string, string> = {
  market_analysis: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  bid_analysis: 'bg-green-500/10 text-green-400 border-green-500/20',
  pipeline_review: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  competitor_analysis: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
};

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const html = lines.map(line => {
    if (line.startsWith('# ')) return `<h1 class="text-xl font-bold text-white mb-3 mt-4">${line.slice(2)}</h1>`;
    if (line.startsWith('## ')) return `<h2 class="text-lg font-semibold text-slate-200 mb-2 mt-4">${line.slice(3)}</h2>`;
    if (line.startsWith('### ')) return `<h3 class="text-sm font-semibold text-slate-300 mb-2 mt-3">${line.slice(4)}</h3>`;
    if (line.startsWith('- ')) return `<li class="text-sm text-slate-400 ml-4 list-disc mb-1">${line.slice(2)}</li>`;
    if (line.startsWith('| ')) {
      const cells = line.split('|').filter(Boolean).map(c => c.trim());
      if (cells.every(c => c.match(/^-+$/))) return '';
      const isHeader = lines.indexOf(line) + 1 < lines.length && lines[lines.indexOf(line) + 1]?.includes('---');
      const cellTag = isHeader ? 'th' : 'td';
      const cellClass = isHeader ? 'class="px-3 py-2 text-left text-xs font-semibold text-slate-300 bg-slate-800"' : 'class="px-3 py-2 text-sm text-slate-400"';
      return `<tr>${cells.map(c => `<${cellTag} ${cellClass}>${c}</${cellTag}>`).join('')}</tr>`;
    }
    if (line.startsWith('**') && line.endsWith('**') && line.length > 4) return `<p class="text-sm font-bold text-slate-200 mb-1">${line.replace(/\*\*/g, '')}</p>`;
    if (line.match(/^\d+\. /)) return `<li class="text-sm text-slate-400 ml-4 list-decimal mb-1">${line.replace(/^\d+\. /, '')}</li>`;
    if (line.trim() === '') return '<br />';
    return `<p class="text-sm text-slate-400 mb-2">${line.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-slate-200">$1</strong>')}</p>`;
  }).join('\n');

  return (
    <div
      className="prose prose-invert max-w-none"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedType, setSelectedType] = useState('market_analysis');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Report[]>('/api/reports')
      .then(data => { setReports(data); setError(null); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const generateReport = async () => {
    setGenerating(true);
    try {
      const newReport = await apiFetch<Report>('/api/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ report_type: selectedType }),
      });
      setReports(prev => [newReport, ...prev]);
      setSelectedReport(newReport);
      setShowGenerator(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const deleteReport = async (id: string) => {
    try {
      await apiFetch(`/api/reports/${id}`, { method: 'DELETE' });
      setReports(prev => prev.filter(r => r.id !== id));
      if (selectedReport?.id === id) setSelectedReport(null);
    } catch {
      // ignore
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports Library</h1>
          <p className="text-sm text-slate-400 mt-0.5">AI-generated market intelligence and bid analysis reports</p>
        </div>
        <button
          onClick={() => setShowGenerator(true)}
          className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Generate Report
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Reports list */}
        <div className="xl:col-span-1 space-y-2">
          {loading && (
            <div className="animate-pulse space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl h-20" />
              ))}
            </div>
          )}
          {!loading && reports.map(report => (
            <div
              key={report.id}
              onClick={() => setSelectedReport(report)}
              className={cn(
                'bg-slate-900 border rounded-xl p-4 cursor-pointer transition-all hover:border-slate-700',
                selectedReport?.id === report.id ? 'border-blue-500/50 bg-blue-500/5' : 'border-slate-800'
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className={cn('text-xs px-2 py-0.5 rounded border', TYPE_BADGE_COLORS[report.report_type] || 'bg-slate-800 text-slate-400 border-slate-700')}>
                  {REPORT_TYPES.find(t => t.id === report.report_type)?.label || report.report_type}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={e => { e.stopPropagation(); deleteReport(report.id); }}
                    className="text-slate-600 hover:text-red-400 transition-colors p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-slate-500 flex-shrink-0" />
                </div>
              </div>
              <div className="text-sm font-semibold text-slate-200 mb-1 line-clamp-2">{report.title}</div>
              <div className="text-xs text-slate-500">
                {new Date(report.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
            </div>
          ))}
          {!loading && reports.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">No reports yet. Generate your first report.</div>
          )}
        </div>

        {/* Report viewer */}
        <div className="xl:col-span-2">
          {selectedReport ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
                <div>
                  <span className={cn('text-xs px-2 py-0.5 rounded border mb-2 inline-block', TYPE_BADGE_COLORS[selectedReport.report_type] || 'bg-slate-800 text-slate-400 border-slate-700')}>
                    {REPORT_TYPES.find(t => t.id === selectedReport.report_type)?.label}
                  </span>
                  <h2 className="text-base font-bold text-white">{selectedReport.title}</h2>
                </div>
              </div>
              <div className="p-6 max-h-[70vh] overflow-y-auto">
                {selectedReport.content ? (
                  <MarkdownRenderer content={selectedReport.content} />
                ) : (
                  <p className="text-slate-500 text-sm">No content available.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center h-96">
              <div className="text-center">
                <BarChart3 className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">Select a report to view it</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Generate modal */}
      {showGenerator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowGenerator(false)} />
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Generate New Report</h2>
              <button onClick={() => setShowGenerator(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 mb-5">
              {REPORT_TYPES.map(type => (
                <label
                  key={type.id}
                  className={cn(
                    'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all',
                    selectedType === type.id ? 'border-blue-500/50 bg-blue-500/10' : 'border-slate-800 hover:border-slate-700'
                  )}
                >
                  <input
                    type="radio"
                    name="reportType"
                    value={type.id}
                    checked={selectedType === type.id}
                    onChange={() => setSelectedType(type.id)}
                    className="sr-only"
                  />
                  <type.icon className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-slate-200">{type.label}</div>
                    <div className="text-xs text-slate-500">{type.description}</div>
                  </div>
                </label>
              ))}
            </div>
            <button
              onClick={generateReport}
              disabled={generating}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {generating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating with AI...
                </>
              ) : (
                <>
                  <BarChart3 className="w-4 h-4" />
                  Generate Report
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
