/**
 * Pure number/string formatting helpers shared by the leaderboard island and
 * the build-time data loader. No data imports, no literals of result values.
 */

export const LEVELS = ['F1', 'F2', 'F3', 'F4'] as const;
export type LevelKey = (typeof LEVELS)[number];

export const SEVERITY_KEYS = ['l0', 'l1', 'l2', 'l3'] as const;
export type SeverityKey = (typeof SEVERITY_KEYS)[number];

export const SEVERITY_COLORS: Record<SeverityKey, string> = {
  l0: 'var(--sev-l0)',
  l1: 'var(--sev-l1)',
  l2: 'var(--sev-l2)',
  l3: 'var(--sev-l3)',
};

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
};

function sup(n: number): string {
  return String(n)
    .split('')
    .map((ch) => SUPERSCRIPT[ch] ?? ch)
    .join('');
}

/** Fixed-decimal number with a typographic minus sign. */
export function fmtNum(value: number, digits = 1): string {
  const v = Object.is(value, -0) ? 0 : value;
  return v.toFixed(digits).replace('-', '−');
}

export function fmtPct(value: number, digits = 1): string {
  return `${fmtNum(value, digits)}%`;
}

/** Signed difference: always carries + or − (including +0.0). */
export function fmtSigned(value: number, digits = 1): string {
  const v = Object.is(value, -0) ? 0 : value;
  const sign = v < 0 ? '−' : '+';
  return `${sign}${Math.abs(v).toFixed(digits)}`;
}

export function fmtSignedPp(value: number, digits = 1): string {
  return `${fmtSigned(value, digits)} pp`;
}

export function fmtCI(ci: readonly number[], digits = 1): string {
  if (!ci || ci.length < 2) return '—';
  return `[${fmtNum(ci[0], digits)}, ${fmtNum(ci[1], digits)}]`;
}

export function fmtCIpp(ci: readonly number[], digits = 1): string {
  return `${fmtCI(ci, digits)} pp`;
}

export function fmtDeltaPp(delta: number, ci: readonly number[], digits = 1): string {
  return `${fmtSigned(delta, digits)} pp ${fmtCI(ci, digits)}`;
}

/** p-value with four decimals when representable, scientific notation otherwise. */
export function fmtP(p: number): string {
  if (!Number.isFinite(p)) return 'p = —';
  if (p >= 0.0005) return `p = ${p.toFixed(4)}`;
  if (p <= 0) return 'p < 10⁻¹⁶';
  const exp = Math.floor(Math.log10(p));
  const mantissa = p / Math.pow(10, exp);
  return `p = ${mantissa.toFixed(1)}×10${sup(exp)}`;
}

/** Paper-style bound: p < 10⁻⁴ when smaller, else four decimals. */
export function fmtPBound(p: number): string {
  if (p < 0.0001) return 'p < 10⁻⁴';
  return `p = ${p.toFixed(4)}`;
}

/** Fill `{token}` placeholders in a label template. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const v = vars[key];
    return v === undefined ? match : String(v);
  });
}

export function configLabel(row: { model: string; harness: string; effort: string }): string {
  return `${row.model} (${row.harness}, ${row.effort})`;
}

/** Format the numeric column values of an arm metric that is a plain count. */
export function fmtCount(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
