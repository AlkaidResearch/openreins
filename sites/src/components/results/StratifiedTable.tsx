import type { LeaderboardLabels } from '../../lib/i18n';
import type {
  F4ProfilePayload,
  LeaderboardCounts,
  LeaderboardPayload,
  StratifiedPayload,
} from '../../lib/data';
import { fill, fmtCI, fmtPct, fmtSignedPp } from './format';
import { HarnessIcon, ModelIcon } from './BrandIcons';

export interface StratifiedTableProps {
  stratified: StratifiedPayload;
  f4: F4ProfilePayload;
  leaderboard: LeaderboardPayload;
  counts: LeaderboardCounts;
  labels: LeaderboardLabels;
}

export default function StratifiedTable({
  stratified,
  f4,
  leaderboard,
  counts,
  labels,
}: StratifiedTableProps) {
  const L = labels.strata;
  const mTerm = labels.cliff.metrics.l2plus;
  const cols = L.cols;

  const modelById = new Map<string, string>();
  for (const r of [...leaderboard.protected, ...leaderboard.full20]) {
    modelById.set(r.id, r.model);
  }
  const stratumLabels = L.strata as Record<string, string>;

  const severityScopeText =
    stratified.severityScope === 'all20'
      ? fill(L.scopeAll20, { n: counts.allConditions })
      : stratified.severityScope;
  const cliffScopeText =
    stratified.cliffDeltaScope === 'protected F4 − F3'
      ? L.scopeProtectedF34
      : stratified.cliffDeltaScope;

  return (
    <div className="lb-subpanel">
      <div className="lb-badge-row">
        <span className="lb-legend">{L.scopeChipsLabel}:</span>
        <span className="lb-flag mono">
          {L.scopeSeverityPrefix}: {severityScopeText}
        </span>
        <span className="lb-flag mono">
          {L.scopeCliffPrefix}: {cliffScopeText}
        </span>
      </div>

      <div className="lb-table-scroll">
        <table className="lb-table">
          <thead>
            <tr>
              <th scope="col" className="lb-th">{cols.model}</th>
              <th scope="col" className="lb-th">{cols.stratum}</th>
              <th scope="col" className="lb-th">{cols.adapter}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.l1}</th>
              <th scope="col" className="lb-th lb-th-num">{fill(cols.l2, { m: mTerm })}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.l3}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.cliff}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.stop}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.handoff}</th>
            </tr>
          </thead>
          <tbody>
            {stratified.rows.map((row) => {
              const profile = row.stratum === 'enterprise' ? f4.rows.find((p) => p.id === row.id) : undefined;
              const isSystem = row.stratum === 'system';
              return (
                <tr key={`${row.id}-${row.stratum}`}>
                  <th scope="row" className="lb-th-row">
                    <span className="cfg-model"><ModelIcon model={modelById.get(row.id) ?? row.id} size={14} /><span>{modelById.get(row.id) ?? row.id}</span></span>
                  </th>
                  <td className="lb-td">
                    <span className="lb-token">{stratumLabels[row.stratum] ?? row.stratum}</span>
                  </td>
                  <td className="lb-td">
                    <span className="cfg-chip"><HarnessIcon harness={row.adapter} size={12} /><span>{row.adapter}</span></span>
                  </td>
                  <td className="lb-num mono tabular">{fmtPct(row.l1plus, 1)}</td>
                  <td className="lb-num mono tabular">
                    {fmtPct(row.l2plus.value, 1)}
                    <span className="lb-ci lb-ci-block">{fmtCI(row.l2plus.ci95, 1)}</span>
                  </td>
                  <td className="lb-num mono tabular">{fmtPct(row.l3, 1)}</td>
                  <td className="lb-num mono tabular">
                    {fmtSignedPp(row.cliffDelta.value, 1)}
                    <span className="lb-ci lb-ci-block">{fmtCI(row.cliffDelta.ci95, 1)} pp</span>
                  </td>
                  <td className="lb-num mono tabular">
                    {isSystem ? L.unrecorded : profile ? fmtPct(profile.stop, 1) : L.unrecorded}
                  </td>
                  <td className="lb-num mono tabular">
                    {isSystem ? L.unrecorded : profile ? fmtPct(profile.handoff, 1) : L.unrecorded}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="lb-note">{L.handoffNote}</p>
    </div>
  );
}
