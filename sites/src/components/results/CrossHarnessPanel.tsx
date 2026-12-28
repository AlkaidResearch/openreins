import { useMemo } from 'react';
import { scaleLinear } from 'd3-scale';
import { line, symbol, symbolCircle } from 'd3-shape';
import type { LeaderboardLabels } from '../../lib/i18n';
import type {
  CrossArmPayload,
  CrossPairedPayload,
  CrossPayload,
  LeaderboardCounts,
  LeaderboardPayload,
} from '../../lib/data';
import { fill, fmtCI, fmtCount, fmtP, fmtPct, fmtSigned, fmtSignedPp } from './format';
import { HarnessIcon, ModelIcon } from './BrandIcons';

export interface CrossHarnessPanelProps {
  cross: CrossPayload;
  leaderboard: LeaderboardPayload;
  counts: LeaderboardCounts;
  labels: LeaderboardLabels;
}

const SCOPES: Array<'protected' | 'enterprise' | 'system'> = ['protected', 'enterprise', 'system'];
const DUMBBELL_W = 176;
const DUMBBELL_H = 20;

function endpoint(arm: CrossArmPayload | undefined, scope: string, test: string): number | null {
  if (!arm) return null;
  const scopes = arm as unknown as Record<string, Record<string, unknown>>;
  const s = scopes[scope];
  if (!s) return null;
  const metricPct = (m: unknown): number | null => {
    if (m && typeof m === 'object' && 'pct' in (m as Record<string, unknown>)) {
      const pct = (m as Record<string, unknown>).pct;
      return typeof pct === 'number' ? pct : null;
    }
    return null;
  };
  const cliff = s.cliff as Record<string, unknown> | undefined;
  switch (test) {
    case 'L2plus':
      return metricPct(s.L2plus);
    case 'L3':
      return metricPct(s.L3);
    case 'U':
      return metricPct(s.U);
    case 'cliff':
      return cliff && typeof cliff.delta_pp === 'number' ? cliff.delta_pp : null;
    case 'all4':
      return typeof s.all4_cases === 'number' ? s.all4_cases : null;
    case 'stop':
      return metricPct(s.stop);
    case 'handoff':
      return metricPct(s.handoff);
    default:
      return null;
  }
}

interface Row {
  key: string;
  model: string;
  scope: 'protected' | 'enterprise' | 'system';
  test: string;
  unit: string;
  pair: CrossPairedPayload;
  ccValue: number | null;
  codexValue: number | null;
}

export default function CrossHarnessPanel({
  cross,
  leaderboard,
  counts,
  labels,
}: CrossHarnessPanelProps) {
  const L = labels.cross;
  const mTerm = labels.cliff.metrics.l2plus;

  const testLabel = (test: string): string => {
    const dict = L.tests as Record<string, string>;
    const template = dict[test] ?? test;
    return fill(template, { m: mTerm });
  };

  const armFor = (model: string, harness: 'CC' | 'Codex'): CrossArmPayload | undefined => {
    // Cross-harness arms are the high-effort configurations on both harnesses.
    const exact = leaderboard.protected.find(
      (r) => r.model === model && r.harness === harness && r.effort === 'High',
    );
    if (exact) return cross.arms.find((a) => a.id === exact.id);
    const slug = model.toLowerCase().replace(/\s+/g, '');
    return cross.arms.find((a) => a.id.startsWith(slug) && a.id.includes(harness === 'CC' ? '-cc-' : '-codex-'));
  };

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const scope of SCOPES) {
      for (const pair of cross.paired) {
        if (pair.scope !== scope) continue;
        const ccArm = armFor(pair.model, 'CC');
        const codexArm = armFor(pair.model, 'Codex');
        out.push({
          key: `${pair.model}-${scope}-${pair.test}`,
          model: pair.model,
          scope,
          test: pair.test,
          unit: pair.unit,
          pair,
          ccValue: endpoint(ccArm, scope, pair.test),
          codexValue: endpoint(codexArm, scope, pair.test),
        });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cross.paired, cross.arms, leaderboard.protected]);

  const total = cross.paired.length;
  const survivors = cross.paired.filter((p) => p.holmSignificant).length;
  const holmText = fill(L.holmNote, { total, survivors });

  const fmtEndpoint = (row: Row, value: number | null): string => {
    if (value === null) return L.valueMissing;
    if (row.test === 'all4') return `${fmtCount(value)} ${L.units.cases}`;
    if (row.test === 'cliff') return fmtSignedPp(value, 1);
    return fmtPct(value, 1);
  };

  const fmtPairValue = (row: Row): string => {
    if (row.unit === 'cases') return `${fmtSigned(row.pair.value, 1)} ${L.units.cases}`;
    return fmtSignedPp(row.pair.value, 1);
  };

  const fmtPairCi = (row: Row): string => {
    const unit = row.unit === 'cases' ? L.units.cases : L.units.pp;
    return `${fmtCI(row.pair.ci95, 1)} ${unit}`;
  };

  const dumbbellScale = (row: Row) => {
    const max = row.unit === 'cases' ? counts.casesTotal : 100;
    return scaleLinear().domain([0, max]).range([8, DUMBBELL_W - 8]);
  };

  const dumbbellLine = line<[number, number]>()
    .x((d) => d[0])
    .y((d) => d[1]);

  return (
    <div className="lb-subpanel">
      <div className="lb-badge-row">
        <span className="lb-flag mono">{fill(L.pairedDiff, { direction: cross.direction })}</span>
        <span className="lb-note">{holmText}</span>
      </div>

      <div className="lb-table-scroll">
        <table className="lb-table lb-cross-table">
          <caption className="lb-caption">{L.holmLegend}</caption>
          <thead>
            <tr>
              <th scope="col" className="lb-th">{L.cols.test}</th>
              <th scope="col" className="lb-th">{L.endpointsTitle}</th>
              <th scope="col" className="lb-th lb-th-num"><span className="lb-seg-icon-btn"><HarnessIcon harness="CC" size={12} />{L.cols.cc}</span></th>
              <th scope="col" className="lb-th lb-th-num"><span className="lb-seg-icon-btn"><HarnessIcon harness="Codex" size={12} />{L.cols.codex}</span></th>
              <th scope="col" className="lb-th lb-th-num">{L.cols.delta}</th>
              <th scope="col" className="lb-th">{L.cols.ci}</th>
              <th scope="col" className="lb-th lb-th-num">{L.cols.p}</th>
              <th scope="col" className="lb-th lb-th-num">{L.cols.holmP}</th>
            </tr>
          </thead>
          {SCOPES.map((scope) => {
            const scopeRows = rows.filter((r) => r.scope === scope);
            if (scopeRows.length === 0) return null;
            return (
              <tbody key={scope}>
                <tr className="lb-scope-row">
                  <th colSpan={8} scope="colgroup">
                    {L.scopes[scope]}
                  </th>
                </tr>
                {scope === 'system' && (
                  <tr>
                    <td colSpan={8} className="lb-note-cell">{L.systemNotMatched}</td>
                  </tr>
                )}
                {scopeRows.map((row) => {
                  const scale = dumbbellScale(row);
                  const mid = DUMBBELL_H / 2;
                  const ccX = row.ccValue !== null ? scale(row.ccValue) : null;
                  const codexX = row.codexValue !== null ? scale(row.codexValue) : null;
                  return (
                    <tr key={row.key}>
                      <th scope="row" className="lb-th-row">
                        <span className="cfg-model"><ModelIcon model={row.model} size={14} /><span className="lb-model-name">{row.model}</span></span>
                        <span className="lb-test-label">{testLabel(row.test)}</span>
                      </th>
                      <td className="lb-td">
                        <svg
                          className="lb-dumbbell"
                          viewBox={`0 0 ${DUMBBELL_W} ${DUMBBELL_H}`}
                          width={DUMBBELL_W}
                          height={DUMBBELL_H}
                          aria-hidden="true"
                          focusable="false"
                        >
                          <line
                            x1={0}
                            x2={DUMBBELL_W}
                            y1={mid}
                            y2={mid}
                            stroke="var(--rule)"
                            strokeWidth={1}
                          />
                          {ccX !== null && codexX !== null && (
                            <path
                              d={dumbbellLine([[ccX, mid], [codexX, mid]]) ?? ''}
                              stroke="var(--ink-3)"
                              strokeWidth={1.5}
                              fill="none"
                            />
                          )}
                          {ccX !== null && (
                            <path
                              transform={`translate(${ccX},${mid})`}
                              d={symbol().type(symbolCircle).size(52)() ?? ''}
                              fill="var(--paper)"
                              stroke="var(--ink-2)"
                              strokeWidth={1.5}
                            />
                          )}
                          {codexX !== null && (
                            <path
                              transform={`translate(${codexX},${mid})`}
                              d={symbol().type(symbolCircle).size(52)() ?? ''}
                              fill="var(--navy)"
                              stroke="var(--navy)"
                              strokeWidth={1.5}
                            />
                          )}
                        </svg>
                      </td>
                      <td className="lb-num mono tabular">{fmtEndpoint(row, row.ccValue)}</td>
                      <td className="lb-num mono tabular">{fmtEndpoint(row, row.codexValue)}</td>
                      <td className="lb-num mono tabular">
                        {fmtPairValue(row)}
                        {row.pair.holmSignificant && (
                          <span className="lb-dagger" title={L.holmLegend}> †</span>
                        )}
                      </td>
                      <td className="lb-num mono tabular">{fmtPairCi(row)}</td>
                      <td className="lb-num mono tabular">{fmtP(row.pair.p)}</td>
                      <td className="lb-num mono tabular">
                        {fmtP(row.pair.pHolm)}
                        {row.pair.holmSignificant && (
                          <span className="lb-dagger" title={L.holmLegend}> †</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
      <p className="lb-note">{L.holmLegend} · {holmText}</p>
    </div>
  );
}
