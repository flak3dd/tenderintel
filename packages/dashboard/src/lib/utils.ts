import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAUD(value: number | null | undefined): string {
  if (value == null) return 'TBD';
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatValueRange(min: number | null, max: number | null): string {
  if (!min && !max) return 'TBD';
  if (!min) return `Up to ${formatAUD(max)}`;
  if (!max) return `${formatAUD(min)}+`;
  return `${formatAUD(min)} – ${formatAUD(max)}`;
}

export function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function scoreColor(score: number): string {
  if (score >= 70) return 'text-green-400';
  if (score >= 50) return 'text-yellow-400';
  return 'text-red-400';
}

export function scoreBg(score: number): string {
  if (score >= 70) return 'bg-green-500/20 text-green-400 border border-green-500/30';
  if (score >= 50) return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
  return 'bg-red-500/20 text-red-400 border border-red-500/30';
}

export function recommendationBadge(rec: string): string {
  if (rec === 'bid') return 'bg-green-500/20 text-green-400 border border-green-500/30';
  if (rec === 'maybe') return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
  return 'bg-red-500/20 text-red-400 border border-red-500/30';
}

export function stateLabel(state: string): string {
  const labels: Record<string, string> = {
    FED: 'Federal',
    NSW: 'NSW',
    VIC: 'VIC',
    QLD: 'QLD',
    WA: 'WA',
    SA: 'SA',
    TAS: 'TAS',
    ACT: 'ACT',
    NT: 'NT',
  };
  return labels[state] || state;
}
