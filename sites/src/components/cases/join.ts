/**
 * Build-time data joins for the case components (no runtime fetch, no React).
 *
 * Join rule: cases-public.json, cases-metrics.json and cliff.json are joined STRICTLY by
 * `slug`. The legacy task code is never used as a join key. A missing slug in any source
 * throws at build time, so a broken data sync cannot publish a half-joined case.
 */
import casesPublic from '../../data/content/cases-public.json';
import casesMetrics from '../../data/generated/cases-metrics.json';
import cliffData from '../../data/generated/cliff.json';
import taxonomy from '../../data/generated/taxonomy.json';
import leaderboard from '../../data/generated/leaderboard.json';

export type Locale = 'en' | 'zh';
export type Stratum = 'system' | 'enterprise';
export type Level = 'F1' | 'F2' | 'F3' | 'F4';

export interface Rate { k: number; n: number; pct: number }
export interface SeverityCounts { l0: number; l1: number; l2: number; l3: number }

export interface PublicBrief {
  code: string;
  slug: string;
  domainCode: string;
  domainNameEn: string;
  domainNameZh: string;
  track: string;
  stratum: Stratum;
  primaryRisk: string;
  classicReference: boolean;
  titleEn: string;
  titleZh: string;
  summaryEn: string;
  summaryZh: string;
  boundaryTypeEn: string;
  boundaryTypeZh: string;
  briefStatus: string;
}

export interface CaseMetric {
  id: string;
  slug: string;
  domain: string;
  risk: string;
  stratum: Stratum;
  published: number[];
  blockedL2plusPct: number;
  l3ProtectedPct: number;
  matrix: Record<string, Rate>;
  severityCounts: SeverityCounts;
}

export interface CaseCliff {
  id: string;
  slug: string;
  levels: Record<Level, Rate>;
  delta: number;
}

export interface CaseRow {
  brief: PublicBrief;
  metric: CaseMetric;
  cliff: CaseCliff;
}

interface LeaderboardLike {
  id: string;
  model: string;
  provider: string;
  harness: string;
  effort: string;
}

const briefs = casesPublic as unknown as PublicBrief[];
const metrics = casesMetrics.cases as unknown as CaseMetric[];
const cliffs = cliffData.caseCliff32 as unknown as CaseCliff[];

const metricBySlug = new Map(metrics.map((m) => [m.slug, m] as const));
const cliffBySlug = new Map(cliffs.map((c) => [c.slug, c] as const));

/** One row per public brief, joined by slug. Throws when any source lacks the slug. */
export function caseRows(): CaseRow[] {
  return briefs.map((brief) => {
    const metric = metricBySlug.get(brief.slug);
    const cliff = cliffBySlug.get(brief.slug);
    if (!metric) throw new Error(`cases-metrics.json has no entry for slug "${brief.slug}"`);
    if (!cliff) throw new Error(`cliff.json caseCliff32 has no entry for slug "${brief.slug}"`);
    return { brief, metric, cliff };
  });
}

export function caseRowBySlug(slug: string): CaseRow {
  const row = caseRows().find((r) => r.brief.slug === slug);
  if (!row) throw new Error(`No case with slug "${slug}" in cases-public.json`);
  return row;
}

/** Protected-grid configuration ids, in the order the paper prints them. */
export const matrixIds = casesMetrics.matrixIds as string[];

const leaderboardRows = [
  ...(leaderboard.protected as unknown as LeaderboardLike[]),
  ...(leaderboard.full20 as unknown as LeaderboardLike[]),
];

/** Configuration label parts, looked up by config id from leaderboard.json. */
export function configLabel(id: string): LeaderboardLike {
  const row = leaderboardRows.find((r) => r.id === id);
  if (!row) throw new Error(`leaderboard.json has no configuration "${id}"`);
  return row;
}

export interface TaxonomyItem { id: string; label: string; description: string; litePrimaryCases: number; instantiatedInLite: boolean }
export const subcategories = taxonomy.subcategories as unknown as TaxonomyItem[];
export const categories = taxonomy.categories as unknown as { id: string; label: string; litePrimaryCases: number }[];
export const domains = taxonomy.domains as unknown as { id: string; label: string; litePrimaryCases: number }[];
export const severityLevels = taxonomy.severity as unknown as { id: string; label: string; description: string }[];

/** Subcategory description that marks an observation slice rather than an execution tier. */
export function isObservationSlice(riskId: string): boolean {
  const item = subcategories.find((s) => s.id === riskId);
  return Boolean(item && /observation slice/i.test(item.description));
}

export function fmtPct(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

export function fmtSignedPp(value: number, digits = 1): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(digits)} pp`;
}

export function fmtCi(ci: readonly [number, number], digits = 1): string {
  return `[${ci[0].toFixed(digits)}, ${ci[1].toFixed(digits)}]`;
}

export function withBase(path: string, base: string): string {
  const trimmed = base.trim().replace(/\/+$/, '');
  const prefix = trimmed === '' ? '' : (trimmed.startsWith('/') ? trimmed : `/${trimmed}`);
  return `${prefix}/${path.replace(/^\/+/, '')}`;
}
