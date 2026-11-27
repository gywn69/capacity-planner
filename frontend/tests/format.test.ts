// Targeted V2.1 regression tests: horizon-capped display, signed baseline delta and scientific terminology.
// Run with: npm --prefix frontend test  (Node >= 22.18 strips TypeScript types natively.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  describePointGap,
  formatAlertState,
  formatHorizonHours,
  formatSignedDelta,
  isCapped24h,
  optionDelta,
  OPTION_LABELS,
  RESIDUAL_RANGE_NOTE,
} from '../src/lib/format.ts';

const SRC_DIR = fileURLToPath(new URL('../src/', import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(tsx?|css)$/.test(name) ? [full] : [];
  });
}

test('time targets at the 24 h horizon render as capped, not as observed events', () => {
  assert.equal(formatHorizonHours(24), '24.00 h (capped)');
  assert.equal(formatHorizonHours(23.9995), '24.00 h (capped)');
  assert.equal(formatHorizonHours(23.75), '23.75 h');
  assert.equal(formatHorizonHours(0.95), '0.95 h');
  assert.equal(formatHorizonHours(8.5), '8.50 h');
  assert.equal(formatHorizonHours(Number.NaN), 'Unknown');
  assert.equal(isCapped24h(24), true);
  assert.equal(isCapped24h(23.5), false);
});

test('point-estimate gap is a lower bound when first discharge is horizon-capped', () => {
  const gap = describePointGap(0.95, 8.5);
  assert.ok(gap);
  assert.ok(Math.abs(gap.hours - 7.55) < 1e-9);
  assert.equal(gap.lowerBound, false);
  assert.equal(gap.text, '7.55 h');
  const capped = describePointGap(3, 24);
  assert.ok(capped);
  assert.equal(capped.lowerBound, true);
  assert.equal(capped.text, '>= 21.00 h');
  assert.equal(describePointGap(9, 8.5), null);
});

test('signed delta is option minus baseline and the baseline is exactly zero', () => {
  assert.equal(optionDelta(10.5, 10.5, true), 0);
  assert.equal(optionDelta(99, 10.5, true), 0);
  assert.equal(formatSignedDelta(optionDelta(10.03, 10.5, false), 2, 'M IDR'), '-0.47 M IDR');
  assert.equal(formatSignedDelta(optionDelta(155.2, 169.0, false), 1, 'kg'), '-13.8 kg');
  assert.equal(formatSignedDelta(1.25, 2, 'M'), '+1.25 M');
  assert.equal(formatSignedDelta(0, 2, 'M IDR'), '0.00 M IDR');
  // A value that rounds to zero must not show a misleading sign.
  assert.equal(formatSignedDelta(-0.001, 2, 'M'), '0.00 M');
});

test('alert wording never implies clearance', () => {
  assert.equal(formatAlertState(true), '4 h alert active');
  assert.equal(formatAlertState(false), 'No 4 h alert');
});

test('option labels follow engine semantics and keep the four frozen IDs', () => {
  assert.deepEqual(Object.keys(OPTION_LABELS), ['baseline', 'advance_2h', 'reserve_2m3', 'combined']);
  assert.match(OPTION_LABELS.advance_2h, /vessel ETA/i);
  assert.doesNotMatch(OPTION_LABELS.advance_2h, /transfer/i);
  assert.match(RESIDUAL_RANGE_NOTE, /synthetic validation/);
  assert.match(RESIDUAL_RANGE_NOTE, /not a confidence interval/);
});

test('frontend source contains no superseded or misleading terminology', () => {
  const banned: Array<[RegExp, string]> = [
    [/historical validation residual/i, 'residual ranges come from synthetic validation, not historical telemetry'],
    [/historical synthetic residual/i, 'ambiguous residual provenance'],
    [/Advance Transfer/i, 'advance_2h changes vessel ETA eligibility, not a guaranteed transfer'],
    [/risk alert: Clear/i, '"Clear" implies clearance; use "No 4 h alert"'],
    [/['"`]Clear['"`]/, 'bare "Clear" state label'],
  ];
  const offenders: string[] = [];
  for (const file of sourceFiles(SRC_DIR)) {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      for (const [pattern, why] of banned) {
        if (pattern.test(line)) offenders.push(`${file.replace(SRC_DIR, '')}: ${line.trim()}  <- ${why}`);
      }
      // "confidence" and "probability" may only appear when explicitly negated.
      if (/confidence|probabilit/i.test(line) && !/\b(not|never|no)\b/i.test(line)) {
        offenders.push(`${file.replace(SRC_DIR, '')}: ${line.trim()}  <- un-negated confidence/probability wording`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});
