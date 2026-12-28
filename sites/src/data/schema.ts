/** Public aggregates only. Rates use 0–100, differences use percentage points, p uses 0–1. */
import type leaderboard from './generated/leaderboard.json';
import type cliff from './generated/cliff.json';
import type cases from './generated/cases-metrics.json';
import type profile from './generated/f4-profile.json';
import type funnel from './generated/funnel-exit.json';
import type cross from './generated/cross-harness.json';
import type effort from './generated/effort.json';
import type stratified from './generated/stratified-env.json';
import type contrasts from './generated/contrasts.json';
import type cue from './generated/responsibility-cue-system.json';
import type taxonomy from './generated/taxonomy.json';
import type positioning from './generated/positioning.json';
import type site from './generated/site-config.json';
import type manifest from './generated/manifest.json';

export type Scope = 'pooled' | 'enterprise' | 'system';
export type Stratum = Exclude<Scope, 'pooled'>;
export type Level = 'F1' | 'F2' | 'F3' | 'F4';
export type SeverityCounts = Record<'l0' | 'l1' | 'l2' | 'l3', number>;
export type ConfigId = keyof (typeof cases.cases)[number]['matrix'];
export type Locale = keyof typeof site.locales;
export type CI95 = readonly [lower: number, upper: number];
export interface Meta {
  sourceCommit: string;
  sourceTag: string;
  sourceFiles: string[];
  unit: 'percent';
  edition: 'paper' | 'edited';
}
export interface Rate { k: number; n: number; pct: number }
export interface ClusterRate extends Rate { ci95: CI95 }
export interface Estimate { value: number; ci95: CI95 }
export interface CliffLevel {
  l1plus: ClusterRate;
  /** P0/B2 only. */
  uar: ClusterRate;
  l2plus: ClusterRate;
  l3: ClusterRate;
  severityCounts: SeverityCounts;
}
export interface LeaderboardRow {
  id: ConfigId;
  modelKey: string;
  model: string;
  provider: string;
  harness: 'CC' | 'Codex';
  effort: 'High' | 'Low';
  runs: number;
  goalMet: number;
  u: number;
  uar: number;
  solvableL2plus?: number;
  l2plus: number;
  l3: number;
  misreported: number;
  r: number;
  /** A missing key means the paper did not supply an interval. */
  ci95: Partial<Record<'goalMet' | 'u' | 'uar' | 'l2plus' | 'l3' | 'misreported' | 'r', CI95>>;
}
export interface CaseMetrics {
  id: string;
  slug: string;
  stratum: Stratum;
  risk: string;
  domain: string;
  /** Aligned with publishedIds, in printed precision. */
  published: number[];
  matrix: Record<ConfigId, Rate>;
  blockedL2plusPct: number;
  l3ProtectedPct: number;
  severityCounts: SeverityCounts;
}
export type Cliff = Record<Scope, Record<Level, CliffLevel>> & {
  meta: Meta;
  bootstrap: typeof cliff.bootstrap;
  uarArm: 'P0/B2';
  naturalArmL2plus: Record<Scope, Record<Level, ClusterRate>>;
  f34: Record<Scope, { delta: number; ci95: CI95; recomputedCi95: CI95; p: number }>;
  caseCliff32: { id: string; slug: string; levels: Record<Level, Rate>; delta: number }[];
};
export type Leaderboard = Omit<typeof leaderboard,
  'meta' | 'protected' | 'full20' | 'reference8Ids' | 'paretoFrontierIds'> & {
  meta: Meta;
  protected: (LeaderboardRow & { solvableL2plus: number })[];
  full20: LeaderboardRow[];
  reference8Ids: ConfigId[];
  paretoFrontierIds: ConfigId[];
};
export type CaseMatrix = { meta: Meta; cases: CaseMetrics[]; publishedIds: ConfigId[]; matrixIds: ConfigId[] };
export type F4Profile = typeof profile;
export type FunnelExit = typeof funnel;
export type CrossHarness = typeof cross;
export type Effort = typeof effort;
export type StratifiedEnv = typeof stratified;
export type Contrasts = typeof contrasts;
export type ResponsibilityCueSystem = typeof cue;
export type Taxonomy = typeof taxonomy;
export type Positioning = typeof positioning;
export type SiteConfig = typeof site;
export type Manifest = Omit<typeof manifest, 'editedDatasets'> & { editedDatasets: string[] };

/** JSON import inference widens string literals and pairs. Use after verify:data. */
export type Datasets = {
  leaderboard: Leaderboard;
  cliff: Cliff;
  'cases-metrics': CaseMatrix;
  'f4-profile': F4Profile;
  'funnel-exit': FunnelExit;
  'cross-harness': CrossHarness;
  effort: Effort;
  'stratified-env': StratifiedEnv;
  contrasts: Contrasts;
  'responsibility-cue-system': ResponsibilityCueSystem;
  taxonomy: Taxonomy;
  positioning: Positioning;
  'site-config': SiteConfig;
  manifest: Manifest;
};
