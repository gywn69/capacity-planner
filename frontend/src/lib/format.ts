import type { OptionId } from '../types/api';

// Option IDs are frozen engine identifiers. Labels follow engine semantics: advance_2h lets the
// discharge window open 2 h before the scheduled vessel ETA (phase5.sim: t >= eta - adv); it
// does not guarantee an earlier transfer, because setup and the weather window still apply.
export const OPTION_LABELS: Record<OptionId, string> = {
  baseline: 'Baseline schedule',
  advance_2h: 'Advance vessel ETA by 2 h (scenario)',
  reserve_2m3: 'Reserve +2 m3 capacity',
  combined: 'Combined (ETA -2 h + 2 m3)',
};

export const OPTION_SHORT_LABELS: Record<OptionId, string> = {
  baseline: 'Baseline',
  advance_2h: 'ETA -2 h',
  reserve_2m3: 'Reserve +2 m3',
  combined: 'Combined',
};

export const OPTION_DESCRIPTIONS: Record<OptionId, string> = {
  baseline: 'Scheduled vessel ETA with nominal synthetic capacity.',
  advance_2h:
    'Scenario: vessel ETA 2 h earlier. Discharge still needs 1.5 h setup inside weather limits, so an earlier transfer is not guaranteed.',
  reserve_2m3: 'Adds 2 m3 synthetic buffer capacity to the nominal cap.',
  combined: 'Vessel ETA 2 h earlier plus 2 m3 synthetic buffer capacity.',
};

/** Phase 6 residual90 comes from F15 synthetic validation scenarios, not historical telemetry. */
export const RESIDUAL_RANGE_NOTE = '90th-percentile synthetic validation residual range; not a confidence interval';

export const HORIZON_H = 24;

export function isCapped24h(value: number): boolean {
  return Number.isFinite(value) && value >= 23.999;
}

/** Engine time targets are censored at the 24 h horizon; a capped value is not an observed event at 24 h. */
export function formatHorizonHours(value: number, isCensoredTarget = true): string {
  if (!Number.isFinite(value)) return 'Unknown';
  if (isCensoredTarget && isCapped24h(value)) {
    return '24.00 h (capped)';
  }
  return `${value.toFixed(2)} h`;
}

export function formatHours(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return 'Unknown';
  return `${value.toFixed(decimals)} h`;
}

/** Signed delta = option minus baseline. Zero renders unsigned so the baseline reads as the reference. */
export function formatSignedDelta(value: number, decimals = 2, unit = ''): string {
  if (!Number.isFinite(value)) return 'Unknown';
  if (Math.abs(value) < 1e-9 || Number(Math.abs(value).toFixed(decimals)) === 0) {
    return unit ? `${(0).toFixed(decimals)} ${unit}` : (0).toFixed(decimals);
  }
  const sign = value > 0 ? '+' : '-';
  const formatted = Math.abs(value).toFixed(decimals);
  return unit ? `${sign}${formatted} ${unit}` : `${sign}${formatted}`;
}

/** Option delta against baseline; baseline itself is pinned to exactly zero. */
export function optionDelta(optionValue: number, baselineValue: number, isBaseline: boolean): number {
  return isBaseline ? 0 : optionValue - baselineValue;
}

/**
 * Point-estimate gap between projected no-transfer full time and first simulated discharge.
 * When discharge is horizon-capped the true gap is only known to be at least this large.
 */
export function describePointGap(fullH: number, releaseH: number): { hours: number; text: string; lowerBound: boolean } | null {
  if (!Number.isFinite(fullH) || !Number.isFinite(releaseH) || releaseH - fullH <= 1e-6) return null;
  const hours = releaseH - fullH;
  const lowerBound = isCapped24h(releaseH);
  return { hours, lowerBound, text: `${lowerBound ? '>= ' : ''}${hours.toFixed(2)} h` };
}

/** The guarded 4 h t0 alert is a screening flag; "no alert" never means cleared or risk-free. */
export function formatAlertState(active: boolean): string {
  return active ? '4 h alert active' : 'No 4 h alert';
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

export function formatUtcTime(iso: string | null | undefined): string {
  if (!iso) return 'not run';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(11, 19) + ' UTC';
}
