import type { OptionId } from '../types/api';

export const OPTION_LABELS: Record<OptionId, string> = {
  baseline: 'Baseline Schedule',
  advance_2h: 'Advance Transfer (-2 h)',
  reserve_2m3: 'Reserve +2 m3',
  combined: 'Combined (-2 h + 2 m3)',
};

export const OPTION_SHORT_LABELS: Record<OptionId, string> = {
  baseline: 'Baseline',
  advance_2h: 'Advance -2 h',
  reserve_2m3: 'Reserve +2 m3',
  combined: 'Combined',
};

export function formatHorizonHours(value: number, isCensoredTarget = true): string {
  if (!Number.isFinite(value)) return 'Unknown';
  if (isCensoredTarget && value >= 23.999) {
    return '24.00 h (capped)';
  }
  return `${value.toFixed(2)} h`;
}

export function formatHours(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return 'Unknown';
  return `${value.toFixed(decimals)} h`;
}

export function formatSignedDelta(value: number, decimals = 2, unit = ''): string {
  if (!Number.isFinite(value)) return 'Unknown';
  if (Math.abs(value) < 1e-9) {
    return unit ? `${(0).toFixed(decimals)} ${unit}` : (0).toFixed(decimals);
  }
  const sign = value > 0 ? '+' : '-';
  const formatted = Math.abs(value).toFixed(decimals);
  return unit ? `${sign}${formatted} ${unit}` : `${sign}${formatted}`;
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unknown';
  return value.toFixed(decimals);
}

export function formatScore(value: number): string {
  if (!Number.isFinite(value)) return 'Unknown';
  return value.toFixed(4);
}

export function formatUtcTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Not yet executed';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function isCapped24h(value: number): boolean {
  return Number.isFinite(value) && value >= 23.999;
}
