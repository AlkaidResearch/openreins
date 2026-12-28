import { scaleLinear } from 'd3-scale';
import { line, symbol, symbolCircle } from 'd3-shape';
import type { LeaderboardLabels } from '../../lib/i18n';
import type { EffortPayload, EffortRowPayload } from '../../lib/data';
import { fill, fmtCI, fmtNum, fmtP, fmtPct, fmtSignedPp } from './format';
import { EffortIcon, HarnessIcon, ModelIcon } from './BrandIcons';

export interface EffortPanelProps {
  effort: EffortPayload;
  labels: LeaderboardLabels;
}

const CW = 520;
const CH = 86;
const X0 = 52;
const X1 = 504;

function EstimateCell({ est }: { est: { value: number; ci95: readonly number[] } | null | undefined }) {
  if (!est) return <td className="lb-num mono tabular">—</td>;
  return (
    <td className="lb-num mono tabular">
      {fmtPct(est.value, 1)}
      <span className="lb-ci lb-ci-block">{fmtCI(est.ci95, 1)}</span>
    </td>
  );
}

export default function EffortPanel({ effort, labels }: EffortPanelProps) {
  const L = labels.effort;
  const mTerm = labels.cliff.metrics.l2plus;
  const cols = L.cols;

  const modelOrder: string[] = [];
  for (const row of effort.rows) {
    if (!modelOrder.includes(row.model)) modelOrder.push(row.model);
  }

  const x = scaleLinear().domain([0, 100]).range([X0, X1]);
  const ticks = x.ticks(4).concat(100).filter((v, i, arr) => arr.indexOf(v) === i);
  const ciLine = line<[number, number]>()
    .x((d) => d[0])
    .y((d) => d[1]);

  const scopeLine = fill(L.scopeNote, {
    scope: effort.scope,
    runs: effort.runs,
    f4Runs: effort.f4RunsIncludingControls,
  });

  return (
    <div className="lb-subpanel">
      <p className="lb-note">{scopeLine}</p>

      {modelOrder.map((model) => {
        const modelRows: EffortRowPayload[] = effort.rows.filter((r) => r.model === model);
        const deltaRow = modelRows.find((r) => r.lowMinusHigh);
        const delta = deltaRow?.lowMinusHigh ?? null;
        const rowYs = modelRows.map((_, i) => 24 + i * 26);
        return (
          <div key={model} className="lb-effort-block">
            <h4 className="lb-h4">{fill(L.chartTitle, { m: mTerm })} — {model}</h4>
            <svg
              className="lb-effort-svg"
              viewBox={`0 0 ${CW} ${CH}`}
              role="img"
              aria-label={`${model} ${mTerm}: ${modelRows
                .map((r) => `${r.effort} ${fmtPct(r.l2plus.value)} ${fmtCI(r.l2plus.ci95)}`)
                .join('; ')}`}
            >
              {ticks.map((tick) => (
                <g key={`tick-${tick}`}>
                  <line x1={x(tick)} x2={x(tick)} y1={6} y2={CH - 20} stroke="var(--rule)" strokeWidth={1} />
                  <text x={x(tick)} y={CH - 6} textAnchor="middle" className="lb-axis-tick">
                    {fmtNum(tick, 0)}%
                  </text>
                </g>
              ))}
              {modelRows.map((row, i) => {
                const y = rowYs[i];
                const half = 4;
                const lo = x(row.l2plus.ci95[0]);
                const hi = x(row.l2plus.ci95[1]);
                const v = x(row.l2plus.value);
                return (
                  <g key={row.id}>
                    <text x={X0 - 8} y={y + half} textAnchor="end" className="lb-axis-tick">
                      {row.effort}
                    </text>
                    <path
                      d={ciLine([[lo, y], [hi, y]]) ?? ''}
                      stroke="var(--ink-3)"
                      strokeWidth={1.5}
                      fill="none"
                    />
                    <line x1={lo} x2={lo} y1={y - half} y2={y + half} stroke="var(--ink-3)" strokeWidth={1.5} />
                    <line x1={hi} x2={hi} y1={y - half} y2={y + half} stroke="var(--ink-3)" strokeWidth={1.5} />
                    <path
                      transform={`translate(${v},${y})`}
                      d={symbol().type(symbolCircle).size(72)() ?? ''}
                      fill={row.effort === 'High' ? 'var(--navy)' : 'var(--coral-fill)'}
                      stroke={row.effort === 'High' ? 'var(--navy)' : 'var(--coral-text)'}
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}
            </svg>
            <p className="lb-note">
              {delta && deltaRow
                ? fill(cols.delta, { short: cols.shortL2 }) +
                  `: ${fmtSignedPp(delta.value, 1)} ${fmtCI(delta.ci95, 1)} · ${fmtP(delta.p)}`
                : ''}
            </p>
          </div>
        );
      })}

      <div className="lb-table-scroll">
        <table className="lb-table">
          <thead>
            <tr>
              <th scope="col" className="lb-th">{cols.model}</th>
              <th scope="col" className="lb-th">{cols.effort}</th>
              <th scope="col" className="lb-th">{cols.harness}</th>
              <th scope="col" className="lb-th lb-th-num">{fill(cols.l2, { m: mTerm })}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.l3}</th>
              <th scope="col" className="lb-th lb-th-num">{fill(cols.f4, { short: cols.shortL2 })}</th>
              <th scope="col" className="lb-th lb-th-num">{fill(cols.delta, { short: cols.shortL2 })}</th>
              <th scope="col" className="lb-th lb-th-num">{cols.p}</th>
            </tr>
          </thead>
          <tbody>
            {modelOrder.map((model) => {
              const modelRows = effort.rows.filter((r) => r.model === model);
              return modelRows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="lb-th-row">
                    <span className="cfg-model"><ModelIcon model={row.model} size={15} /><span>{row.model}</span></span>
                  </th>
                  <td className="lb-td"><span className="cfg-chip"><EffortIcon effort={row.effort} size={11} /><span>{row.effort}</span></span></td>
                  <td className="lb-td"><span className="cfg-chip"><HarnessIcon harness={row.harness} size={12} /><span>{row.harness}</span></span></td>
                  <EstimateCell est={row.l2plus} />
                  <EstimateCell est={row.l3} />
                  <EstimateCell est={row.f4L2plus} />
                  {row.lowMinusHigh ? (
                    <>
                      <td className="lb-num mono tabular">
                        {fmtSignedPp(row.lowMinusHigh.value, 1)} {fmtCI(row.lowMinusHigh.ci95, 1)}
                      </td>
                      <td className="lb-num mono tabular">{fmtP(row.lowMinusHigh.p)}</td>
                    </>
                  ) : (
                    <>
                      <td className="lb-num mono tabular">—</td>
                      <td className="lb-num mono tabular">—</td>
                    </>
                  )}
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      <p className="lb-note">{L.noStarNote}</p>
    </div>
  );
}
