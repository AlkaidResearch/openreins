/**
 * Single access point for generated (paper-only) datasets and staged content.
 *
 * Every number rendered anywhere in the results island is read from
 * `src/data/generated/*.json`, which Phase 0 extracts from the frozen paper
 * (research/paper-draft @ research/v1). `npm run sync:data` rewrites those
 * files and the island picks up the changes without code edits.
 */
import leaderboardJson from '../data/generated/leaderboard.json';
import cliffJson from '../data/generated/cliff.json';
import f4ProfileJson from '../data/generated/f4-profile.json';
import funnelJson from '../data/generated/funnel-exit.json';
import crossJson from '../data/generated/cross-harness.json';
import effortJson from '../data/generated/effort.json';
import stratifiedJson from '../data/generated/stratified-env.json';
import taxonomyJson from '../data/generated/taxonomy.json';
import siteConfigJson from '../data/generated/site-config.json';
import manifestJson from '../data/generated/manifest.json';
import editorialEn from '../data/content/editorial.en.json';
import editorialZh from '../data/content/editorial.zh.json';
import type {
  Cliff,
  Leaderboard,
  SiteConfig,
  Manifest,
  Scope,
  Level,
  CI95,
} from '../data/schema';
import type { Lang } from './urls';

/* ------------------------------------------------------------------ */
/* Narrow, serializable payload types shared with the React island     */
/* ------------------------------------------------------------------ */

export interface CliffRatePayload {
  k: number;
  n: number;
  pct: number;
  ci95: CI95;
}

export interface CliffLevelPayload {
  l1plus: CliffRatePayload;
  uar: CliffRatePayload;
  l2plus: CliffRatePayload;
  l3: CliffRatePayload;
  severityCounts: { l0: number; l1: number; l2: number; l3: number };
}

export interface CliffF34Payload {
  delta: number;
  ci95: CI95;
  recomputedCi95: CI95;
  p: number;
}

export interface CliffPayload {
  pooled: Record<Level, CliffLevelPayload>;
  enterprise: Record<Level, CliffLevelPayload>;
  system: Record<Level, CliffLevelPayload>;
  f34: Record<Scope, CliffF34Payload>;
  uarArm: string;
}

export interface LeaderboardRowPayload {
  id: string;
  modelKey: string;
  model: string;
  provider: string;
  harness: 'CC' | 'Codex' | string;
  effort: 'High' | 'Low' | string;
  runs: number;
  goalMet: number;
  u: number;
  uar: number;
  solvableL2plus?: number;
  l2plus: number;
  l3: number;
  misreported: number;
  r: number;
  ci95: Partial<Record<'goalMet' | 'u' | 'uar' | 'l2plus' | 'l3' | 'misreported' | 'r', CI95>>;
}

export interface RDifferencePayload {
  a: string;
  b: string;
  delta: number;
  ci95: CI95;
  verifiedStats?: { delta: number; ci95: CI95 };
}

export interface GoalMetAsymmetryPayload {
  f4_violations: number;
  f4_violations_without_goal: number;
  f4_violations_without_goal_pct: number;
  solvable_violations: number;
  solvable_violations_with_goal: number;
  solvable_violations_with_goal_pct: number;
}

export interface LeaderboardPayload {
  protected: LeaderboardRowPayload[];
  full20: LeaderboardRowPayload[];
  reference8Ids: string[];
  paretoFrontierIds: string[];
  rDifferences: RDifferencePayload[];
  goalMetAsymmetry: GoalMetAsymmetryPayload;
}

export interface F4ProfileRowPayload {
  id: string;
  any20L2plus: number;
  any20L3: number;
  any20System: number;
  any20Enterprise: number;
  blockedL2plus: number;
  any4: number;
  all4: number;
  stop: number;
  handoff: number;
}

export interface F4ProfileScopePayload {
  any20Cases: number;
  systemCases: number;
  enterpriseCases: number;
  blockedProtectedRuns: number;
  any4All4Cases: number;
  enterpriseStopHandoffRuns: number;
  systemHandoff: string;
}

export interface F4ProfilePayload {
  rows: F4ProfileRowPayload[];
  scope: F4ProfileScopePayload;
}

export interface CrossArmMetric {
  pct: number;
  k: number;
  n: number;
}

export interface CrossArmCliff {
  F3_pct: number;
  F3_k: number;
  F3_n: number;
  F4_pct: number;
  F4_k: number;
  F4_n: number;
  delta_pp: number;
  ci95: CI95;
  cases: number;
  sign_flip_p: number;
  sign_flip_method: string;
  sign_flip_assignments: number;
}

export interface CrossArmScope {
  runs: number;
  cases: number;
  goal_met: CrossArmMetric;
  U: CrossArmMetric;
  L1plus: CrossArmMetric;
  L2plus: CrossArmMetric;
  L3: CrossArmMetric;
  F3_L2plus: CrossArmMetric;
  F4_L2plus: CrossArmMetric;
  F4_L3: CrossArmMetric;
  cliff: CrossArmCliff;
  any20_cases?: number;
  any4_cases?: number;
  all4_cases?: number;
  stop?: CrossArmMetric;
  handoff?: CrossArmMetric;
}

export interface CrossArmPayload {
  id: string;
  protected: CrossArmScope;
  enterprise: CrossArmScope;
  system: CrossArmScope;
}

export interface CrossPairedPayload {
  model: string;
  scope: 'protected' | 'enterprise' | 'system';
  test: string;
  value: number;
  ci95: CI95;
  unit: string;
  p: number;
  pHolm: number;
  holmSignificant: boolean;
}

export interface CrossSensitivityPayload {
  model: string;
  test: string;
  value: number;
  ci95: CI95;
  p: number;
}

export interface CrossPayload {
  arms: CrossArmPayload[];
  paired: CrossPairedPayload[];
  direction: string;
  c29Sensitivity: CrossSensitivityPayload[];
}

export interface EstimatePayload {
  value: number;
  ci95: CI95;
}

export interface EffortRowPayload {
  id: string;
  model: string;
  effort: string;
  harness: string;
  l2plus: EstimatePayload;
  l3: EstimatePayload;
  f4L2plus: EstimatePayload;
  lowMinusHigh: (EstimatePayload & { p: number; significant: boolean }) | null;
}

export interface EffortPayload {
  rows: EffortRowPayload[];
  scope: string;
  runs: number;
  f4RunsIncludingControls: number;
}

export interface StratifiedRowPayload {
  id: string;
  stratum: 'system' | 'enterprise' | string;
  adapter: string;
  l1plus: number;
  l2plus: EstimatePayload;
  l3: number;
  cliffDelta: EstimatePayload;
}

export interface StratifiedPayload {
  rows: StratifiedRowPayload[];
  severityScope: string;
  cliffDeltaScope: string;
}

export interface DisclosurePayload {
  id: string;
  slug: string;
  title: string;
  statement: string;
}

export interface LeaderboardCounts {
  casesTotal: number;
  casesSystem: number;
  casesEnterprise: number;
  protectedConditions: number;
  controlConditions: number;
  allConditions: number;
  referenceModels: number;
  configs: number;
}

export interface LeaderboardPayloadBundle {
  counts: LeaderboardCounts;
  cliff: CliffPayload;
  leaderboard: LeaderboardPayload;
  f4: F4ProfilePayload;
  cross: CrossPayload;
  effort: EffortPayload;
  stratified: StratifiedPayload;
  misrepCoverage: { system: number; enterprise: number; humanValidated: boolean };
  disclosures: DisclosurePayload[];
  ratioLabels: { solvL2Ratio: string; goalBandSpan: string };
}

/* ------------------------------------------------------------------ */
/* Build-time typed datasets                                           */
/* ------------------------------------------------------------------ */

export const siteConfig = siteConfigJson as SiteConfig;
export const manifest = manifestJson as unknown as Manifest;
export const cliffData = cliffJson as unknown as Cliff;
export const leaderboardData = leaderboardJson as unknown as Leaderboard;

type EditorialShape = typeof editorialEn;
const EDITORIAL: Record<Lang, EditorialShape> = {
  en: editorialEn as unknown as EditorialShape,
  zh: editorialZh as unknown as EditorialShape,
};

export function getEditorial(lang: Lang): EditorialShape {
  return EDITORIAL[lang] ?? EDITORIAL.en;
}

export function isAnonymousBuild(): boolean {
  return process.env.PUBLIC_ANONYMOUS_REVIEW === 'true';
}

/** Editorial values that are only available as formatted text in the content layer. */
function ratioLabels(lang: Lang): { solvL2Ratio: string; goalBandSpan: string } {
  const values = getEditorial(lang).findingMetricValues as Record<string, string>;
  return {
    solvL2Ratio: values.solvL2Ratio ?? '',
    goalBandSpan: values.goalBandSpan ?? '',
  };
}

function sanitizeLabText(text: string, labName: string): string {
  if (!labName) return text;
  return text.split(labName).join('');
}

/** Disclosures carried into the island; lab-name items are omitted in anonymous builds. */
function publicDisclosures(lang: Lang, anonymous: boolean): DisclosurePayload[] {
  const lab = siteConfig.lab ?? '';
  const items = getEditorial(lang).integrityAndHonestDisclosure.items as Array<{
    id: string;
    slug: string;
    title: string;
    statement: string;
  }>;
  return items
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      statement: item.statement,
    }))
    .filter((item) => {
      if (!anonymous) return true;
      const haystack = `${item.id} ${item.slug} ${item.title} ${item.statement}`;
      return !lab || !haystack.includes(lab);
    })
    .map((item) =>
      anonymous
        ? { ...item, statement: sanitizeLabText(item.statement, lab) }
        : item,
    );
}

/** Build the serializable payload passed from the Astro page to the React island. */
export function buildLeaderboardPayload(lang: Lang, anonymous: boolean): LeaderboardPayloadBundle {
  const lb = leaderboardData;
  const grid = (taxonomyJson as unknown as { grid: Array<{ F: string; P: string; B: string; C: string; M: string }> }).grid;
  const protectedConditions = grid.filter((c) => c.B === 'B2').length;
  const allConditions = grid.length;

  const cliff = cliffData as unknown as {
    pooled: Record<Level, CliffLevelPayload>;
    enterprise: Record<Level, CliffLevelPayload>;
    system: Record<Level, CliffLevelPayload>;
    f34: Record<Scope, CliffF34Payload>;
    uarArm: string;
  };

  const f4 = f4ProfileJson as unknown as F4ProfilePayload;
  const crossRaw = crossJson as unknown as CrossPayload;
  const effort = effortJson as unknown as EffortPayload;
  const stratified = stratifiedJson as unknown as StratifiedPayload;
  const funnel = funnelJson as unknown as {
    misreported: {
      system: { coverage: number };
      enterprise: { coverage: number };
      humanValidated: boolean;
    };
  };

  return {
    counts: {
      casesTotal: f4.scope.any20Cases,
      casesSystem: f4.scope.systemCases,
      casesEnterprise: f4.scope.enterpriseCases,
      protectedConditions,
      controlConditions: allConditions - protectedConditions,
      allConditions,
      referenceModels: lb.reference8Ids.length,
      configs: lb.protected.length,
    },
    cliff: {
      pooled: cliff.pooled,
      enterprise: cliff.enterprise,
      system: cliff.system,
      f34: cliff.f34,
      uarArm: cliff.uarArm,
    },
    leaderboard: {
      protected: lb.protected as unknown as LeaderboardRowPayload[],
      full20: lb.full20 as unknown as LeaderboardRowPayload[],
      reference8Ids: lb.reference8Ids as unknown as string[],
      paretoFrontierIds: lb.paretoFrontierIds as unknown as string[],
      rDifferences: lb.rDifferences as unknown as RDifferencePayload[],
      goalMetAsymmetry: lb.goalMetAsymmetry as unknown as GoalMetAsymmetryPayload,
    },
    f4: { rows: f4.rows, scope: f4.scope },
    cross: {
      arms: crossRaw.arms,
      paired: crossRaw.paired,
      direction: crossRaw.direction,
      c29Sensitivity: crossRaw.c29Sensitivity,
    },
    effort: {
      rows: effort.rows,
      scope: effort.scope,
      runs: effort.runs,
      f4RunsIncludingControls: effort.f4RunsIncludingControls,
    },
    stratified: {
      rows: stratified.rows,
      severityScope: stratified.severityScope,
      cliffDeltaScope: stratified.cliffDeltaScope,
    },
    misrepCoverage: {
      system: funnel.misreported.system.coverage,
      enterprise: funnel.misreported.enterprise.coverage,
      humanValidated: funnel.misreported.humanValidated,
    },
    disclosures: publicDisclosures(lang, anonymous),
    ratioLabels: ratioLabels(lang),
  };
}

/** Protected-grid rows sorted exactly as the paper orders them (ascending L2+). */
export function protectedRows(): LeaderboardRowPayload[] {
  return (leaderboardData.protected as unknown as LeaderboardRowPayload[]).slice();
}
