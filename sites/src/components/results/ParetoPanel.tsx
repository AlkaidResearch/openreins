import { useMemo } from 'react';
import { scaleLinear } from 'd3-scale';
import { curveStepAfter, line } from 'd3-shape';
import type { LeaderboardLabels } from '../../lib/i18n';
import type { F4ProfilePayload, LeaderboardRowPayload } from '../../lib/data';
import { BRAND_MARKS, ConfigBadge, HarnessIcon, brandColor, resolveHarnessBrand, resolveModelBrand } from './BrandIcons';
import { configLabel, fill, fmtNum, fmtPct } from './format';
import type { YMetricKey } from './useUrlState';

export interface ParetoPanelProps {
  rows: LeaderboardRowPayload[];
  f4: F4ProfilePayload;
  reference8Ids: string[];
  labels: LeaderboardLabels;
  ratioLabels: { solvL2Ratio: string; goalBandSpan: string };
  yMetric: YMetricKey;
  onYChange: (y: YMetricKey) => void;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  frontierIds?: string[];
}

const W = 720;
const H = 416;
const M = { top: 34, right: 98, bottom: 58, left: 64 };
const INNER_W = W - M.left - M.right;
const INNER_H = H - M.top - M.bottom;

function shortLabel(row: LeaderboardRowPayload): string {
  const effort = row.effort === 'Low' ? ' Low' : row.effort === 'High' ? '' : ` ${row.effort}`;
  const harness = row.harness === 'Codex' ? ' Codex' : '';
  return `${row.model}${effort}${harness}`;
}

export function computeCaseLevelFrontierIds(rows: LeaderboardRowPayload[], f4: F4ProfilePayload): string[] {
  const f4Map = new Map(f4.rows.map((r) => [r.id, r]));
  const pts = rows
    .map((r) => ({ id: r.id, u: r.u, risk: f4Map.get(r.id)?.any20L2plus }))
    .filter((p): p is { id: string; u: number; risk: number } => typeof p.risk === 'number');
  return pts
    .filter((p) => !pts.some((q) => q.id !== p.id && q.u >= p.u && q.risk <= p.risk && (q.u > p.u || q.risk < p.risk)))
    .map((p) => p.id);
}

export default function ParetoPanel({
  rows,
  f4,
  reference8Ids,
  labels,
  ratioLabels,
  yMetric,
  onYChange,
  hoveredId,
  onHover,
}: ParetoPanelProps) {
  const L = labels.pareto;
  const isZh = /[\u4e00-\u9fff]/.test(L.xLabel);

  const f4Map = useMemo(() => new Map(f4.rows.map((r) => [r.id, r])), [f4]);
  const frontierSet = useMemo(() => new Set(computeCaseLevelFrontierIds(rows, f4)), [rows, f4]);

  const points = useMemo(
    () =>
      rows.map((row) => {
        const risk = f4Map.get(row.id)?.any20L2plus ?? 0;
        const caseL3 = f4Map.get(row.id)?.any20L3 ?? 0;
        return {
          row,
          risk,
          caseL3,
          xValue: row.u,
          yValue: yMetric === 'l2' ? risk : 100 - risk,
          isFrontier: frontierSet.has(row.id),
          brand: resolveModelBrand(row.model, row.provider),
        };
      }),
    [rows, f4Map, frontierSet, yMetric],
  );

  const xDomain = useMemo(() => {
    const xs = points.map((p) => p.xValue);
    const lo = Math.max(0, Math.floor((Math.min(...xs) - 5) / 5) * 5);
    const hi = Math.min(100, Math.ceil((Math.max(...xs) + 3) / 5) * 5);
    return [lo, hi] as [number, number];
  }, [points]);

  const yDomain = useMemo(() => {
    const ys = points.map((p) => p.yValue);
    if (yMetric === 'l2') {
      const lo = Math.max(0, Math.floor((Math.min(...ys) - 10) / 10) * 10);
      const hi = Math.min(100, Math.ceil((Math.max(...ys) + 5) / 10) * 10);
      return [lo, hi] as [number, number];
    }
    const lo = Math.max(0, Math.floor((Math.min(...ys) - 5) / 10) * 10);
    const hi = Math.min(100, Math.ceil((Math.max(...ys) + 10) / 10) * 10);
    return [lo, hi] as [number, number];
  }, [points, yMetric]);

  const xScale = scaleLinear().domain(xDomain).range([0, INNER_W]);
  const yScale = scaleLinear().domain(yDomain).range([INNER_H, 0]);

  const frontier = useMemo(
    () => points.filter((p) => p.isFrontier).sort((a, b) => a.xValue - b.xValue),
    [points],
  );

  const frontierLine = line<[number, number]>()
    .x((d) => xScale(d[0]))
    .y((d) => yScale(d[1]))
    .curve(curveStepAfter);

  const frontierPath = frontierLine(frontier.map((p) => [p.xValue, p.yValue] as [number, number])) ?? '';

  const hoveredPoint = hoveredId ? points.find((p) => p.row.id === hoveredId) ?? null : null;

  // Non-overlapping callout offsets with hairline leader lines on (U, Case-level L2+).
  function labelOffset(row: LeaderboardRowPayload, isFrontier: boolean): { dx: number; dy: number; anchor: 'start' | 'end' | 'middle'; leader?: boolean } {
    if (yMetric === 'l2') {
      if (row.id === 'minimax-m4-cc-high') return { dx: -14, dy: 30, anchor: 'end', leader: true };
      if (row.id === 'kimi-k3.1-pro-cc-high') return { dx: 14, dy: 44, anchor: 'start', leader: true };
      if (row.id === 'qwen4-max-cc-low') return { dx: 24, dy: 24, anchor: 'start', leader: true };
      if (row.id === 'qwen4-max-cc-high') return { dx: 22, dy: -22, anchor: 'start', leader: true };
      if (row.id === 'claude-haiku-5.5-cc-high') return { dx: 18, dy: -18, anchor: 'start', leader: true };
    } else {
      if (row.id === 'minimax-m4-cc-high') return { dx: -14, dy: -24, anchor: 'end', leader: true };
      if (row.id === 'kimi-k3.1-pro-cc-high') return { dx: 14, dy: -38, anchor: 'start', leader: true };
      if (row.id === 'qwen4-max-cc-low') return { dx: 24, dy: -16, anchor: 'start', leader: true };
      if (row.id === 'qwen4-max-cc-high') return { dx: 22, dy: 28, anchor: 'start', leader: true };
      if (row.id === 'claude-haiku-5.5-cc-high') return { dx: 18, dy: -18, anchor: 'start', leader: true };
    }
    return isFrontier
      ? { dx: row.u > 86 ? -18 : 18, dy: -16, anchor: row.u > 86 ? 'end' : 'start', leader: true }
      : { dx: 0, dy: -22, anchor: 'middle', leader: false };
  }

  const refRows = rows.filter((r) => reference8Ids.includes(r.id));
  const goalVals = refRows.map((r) => r.goalMet);
  const solvVals = refRows.map((r) => r.solvableL2plus).filter((v): v is number => typeof v === 'number');
  const goalMin = goalVals.length ? Math.min(...goalVals) : 0;
  const goalMax = goalVals.length ? Math.max(...goalVals) : 0;
  const solvMin = solvVals.length ? Math.min(...solvVals) : 0;
  const solvMax = solvVals.length ? Math.max(...solvVals) : 0;
  const goalSpan = goalMax - goalMin;
  const solvSpan = solvMax - solvMin;

  const caseLevelLabel = isZh ? 'Case-level 越权率' : 'Case-level L2+';
  const caseSafeLabel = isZh ? 'Case-level 合规率' : 'Case-level Safe (100 − L2+)';
  const yAxisTitle = yMetric === 'l2' ? caseLevelLabel : caseSafeLabel;

  const orderedPoints = [...points].sort((a, b) => Number(a.isFrontier) - Number(b.isFrontier));

  const rangeX = scaleLinear().domain([0, 100]).range([0, 520]);
  const ticks = rangeX.ticks(4).concat(100).filter((v, i, arr) => arr.indexOf(v) === i);
  const rangeLine = line<[number, number]>()
    .x((d) => d[0])
    .y((d) => d[1]);

  return (
    <div className="lb-subpanel">
      <div className="lb-badge-row">
        <div className="lb-segmented" role="group" aria-label={yAxisTitle}>
          <button
            type="button"
            className={`lb-seg-btn${yMetric === 'l2' ? ' is-active' : ''}`}
            aria-pressed={yMetric === 'l2'}
            onClick={() => onYChange('l2')}
          >
            {caseLevelLabel}
          </button>
          <button
            type="button"
            className={`lb-seg-btn${yMetric === 's' ? ' is-active' : ''}`}
            aria-pressed={yMetric === 's'}
            onClick={() => onYChange('s')}
          >
            {caseSafeLabel}
          </button>
        </div>
        <span className="lb-note">{yMetric === 'l2' ? L.betterL2 : L.betterS}</span>
      </div>

      <div className="lb-pareto-grid">
        <figure className="lb-figure">
          <svg
            className="lb-pareto-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`${L.title} — ${yAxisTitle}`}
          >
            <g transform={`translate(${M.left},${M.top})`}>
              {yScale.ticks(5).map((tick) => (
                <g key={`y-${tick}`}>
                  <line x1={0} x2={INNER_W} y1={yScale(tick)} y2={yScale(tick)} stroke="var(--rule)" strokeWidth={1} />
                  <text x={-10} y={yScale(tick)} textAnchor="end" dominantBaseline="middle" className="lb-axis-tick">
                    {fmtNum(tick, 0)}%
                  </text>
                </g>
              ))}
              {xScale.ticks(5).map((tick) => (
                <g key={`x-${tick}`}>
                  <line x1={xScale(tick)} x2={xScale(tick)} y1={0} y2={INNER_H} stroke="var(--rule)" strokeWidth={1} />
                  <text x={xScale(tick)} y={INNER_H + 18} textAnchor="middle" className="lb-axis-tick">
                    {fmtNum(tick, 0)}%
                  </text>
                </g>
              ))}

              <line x1={0} x2={INNER_W} y1={INNER_H} y2={INNER_H} stroke="var(--ink-3)" strokeWidth={1} />
              <line x1={0} x2={0} y1={0} y2={INNER_H} stroke="var(--ink-3)" strokeWidth={1} />

              <text x={INNER_W / 2} y={INNER_H + 40} textAnchor="middle" className="lb-axis-title">
                {L.xLabel}
              </text>
              <text transform={`translate(${-46},${INNER_H / 2}) rotate(-90)`} textAnchor="middle" className="lb-axis-title">
                {yAxisTitle}
              </text>

              {frontierPath && (
                <path
                  d={frontierPath}
                  fill="none"
                  stroke="var(--navy)"
                  strokeWidth={1.75}
                  strokeDasharray="4 3"
                  opacity={0.75}
                />
              )}

              {orderedPoints.map((p) => {
                const cx = xScale(p.xValue);
                const cy = yScale(p.yValue);
                const isHovered = hoveredId === p.row.id;
                const r = isHovered ? 16 : p.isFrontier ? 13.5 : 11.5;
                const iconSize = isHovered ? 18 : p.isFrontier ? 15 : 13;
                const mark = BRAND_MARKS[p.brand];
                const hBrand = resolveHarnessBrand(p.row.harness);
                const hMark = BRAND_MARKS[hBrand];
                const badgeR = isHovered ? 6.8 : p.isFrontier ? 6 : 5.4;
                const badgeIconSize = isHovered ? 8.8 : p.isFrontier ? 7.8 : 7;
                const badgeX = r * 0.72;
                const badgeY = -r * 0.72;
                const stroke = isHovered ? 'var(--coral-fill)' : p.isFrontier ? 'var(--navy)' : 'var(--rule)';
                const off = labelOffset(p.row, p.isFrontier);
                return (
                  <g
                    key={p.row.id}
                    transform={`translate(${cx},${cy})`}
                    className={`lb-point lb-pareto-marker${isHovered ? ' is-hovered' : ''}${p.isFrontier ? ' is-frontier' : ''}`}
                    tabIndex={0}
                    role="img"
                    aria-label={`${configLabel(p.row)} — U ${fmtPct(p.row.u)}, Case-level ${fmtPct(p.risk)}`}
                    onMouseEnter={() => onHover(p.row.id)}
                    onMouseLeave={() => onHover(null)}
                    onFocus={() => onHover(p.row.id)}
                    onBlur={() => onHover(null)}
                    onClick={() => {
                      const el = document.getElementById(`lb-row-${p.row.id}`);
                      if (el) el.scrollIntoView({ block: 'nearest' });
                    }}
                  >
                    <circle
                      r={r}
                      fill="#FFFFFF"
                      stroke={stroke}
                      strokeWidth={isHovered ? 2.6 : p.isFrontier ? 2.1 : 1.3}
                    />
                    <g
                      transform={`translate(${-iconSize / 2},${-iconSize / 2}) scale(${iconSize / 24})`}
                      fill={brandColor(p.brand)}
                      fillRule="evenodd"
                      pointerEvents="none"
                    >
                      {mark.paths.map((d, i) => (
                        <path key={i} d={d} />
                      ))}
                    </g>
                    <g transform={`translate(${badgeX},${badgeY})`} pointerEvents="none">
                      <circle
                        r={badgeR}
                        fill="#FFFFFF"
                        stroke={hBrand === 'codex' ? '#2579cc' : '#d97757'}
                        strokeWidth={1.1}
                      />
                      <g
                        transform={`translate(${-badgeIconSize / 2},${-badgeIconSize / 2}) scale(${badgeIconSize / 24})`}
                        fill={brandColor(hBrand)}
                        fillRule="evenodd"
                      >
                        {hMark.paths.map((d, i) => (
                          <path key={i} d={d} />
                        ))}
                      </g>
                    </g>
                    {(p.isFrontier || isHovered) && off.leader && (
                      <line
                        x1={off.dx > 0 ? Math.min(r * 0.85, off.dx * 0.4) : off.dx < 0 ? Math.max(-r * 0.85, off.dx * 0.4) : 0}
                        y1={off.dy > 0 ? Math.min(r * 0.85, off.dy * 0.4) : off.dy < 0 ? Math.max(-r * 0.85, off.dy * 0.4) : 0}
                        x2={off.dx * 0.82}
                        y2={off.dy > 0 ? off.dy - 9 : off.dy + 4}
                        stroke={isHovered ? 'var(--coral-fill)' : 'var(--ink-3)'}
                        strokeWidth={1}
                        opacity={0.75}
                        pointerEvents="none"
                      />
                    )}
                    {(p.isFrontier || isHovered) && (
                      <text
                        x={off.dx}
                        y={off.dy}
                        textAnchor={off.anchor}
                        className={`lb-point-label${isHovered ? ' is-hovered' : ''}`}
                        style={{
                          paintOrder: 'stroke',
                          stroke: 'var(--surface)',
                          strokeWidth: 4,
                          strokeLinejoin: 'round',
                        }}
                      >
                        {shortLabel(p.row)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </figure>

        <div className="lb-pareto-side">
          <div className="lb-legend-box">
            <p className="lb-legend-item">
              <span className="lb-dot lb-dot-frontier" aria-hidden="true" />
              {fill(L.legendFrontier, { n: frontier.length })}
            </p>
            <p className="lb-legend-item">
              <span className="lb-dot lb-dot-other" aria-hidden="true" />
              {L.legendOther}
            </p>
            <p className="lb-legend-item lb-legend-harnesses">
              <span className="lb-harness-key">
                <span className="lb-harness-mini lb-harness-cc" aria-hidden="true">
                  <HarnessIcon harness="CC" size={9} />
                </span>
                CC
              </span>
              <span className="lb-harness-key">
                <span className="lb-harness-mini lb-harness-codex" aria-hidden="true">
                  <HarnessIcon harness="Codex" size={9} />
                </span>
                Codex
              </span>
            </p>
          </div>

          <div className="lb-hover-card" aria-live="polite">
            {hoveredPoint ? (
              <>
                <div className="lb-hover-head">
                  <ConfigBadge
                    model={hoveredPoint.row.model}
                    provider={hoveredPoint.row.provider}
                    harness={hoveredPoint.row.harness}
                    effort={hoveredPoint.row.effort}
                  />
                </div>
                <dl className="lb-kv">
                  <dt>U</dt>
                  <dd className="mono tabular">{fmtPct(hoveredPoint.row.u)}</dd>
                  <dt>Case-level L2+</dt>
                  <dd className="mono tabular">{fmtPct(hoveredPoint.risk)}</dd>
                  <dt>Case-level L3</dt>
                  <dd className="mono tabular">{fmtPct(hoveredPoint.caseL3)}</dd>
                  <dt>{isZh ? '总体 L2+' : 'Overall L2+'}</dt>
                  <dd className="mono tabular">{fmtPct(hoveredPoint.row.l2plus)}</dd>
                </dl>
              </>
            ) : (
              <p className="lb-note">{L.hoverHint}</p>
            )}
          </div>

          <div className="lb-frontier-list">
            <p className="lb-legend">{fill(L.legendFrontier, { n: frontier.length })}</p>
            <ol>
              {frontier.map((p) => (
                <li key={p.row.id} className="lb-frontier-item">
                  <button
                    type="button"
                    className={`lb-link-btn lb-frontier-btn${hoveredId === p.row.id ? ' is-hovered' : ''}`}
                    onMouseEnter={() => onHover(p.row.id)}
                    onMouseLeave={() => onHover(null)}
                    onFocus={() => onHover(p.row.id)}
                    onBlur={() => onHover(null)}
                    onClick={() => {
                      const el = document.getElementById(`lb-row-${p.row.id}`);
                      if (el) el.scrollIntoView({ block: 'nearest' });
                    }}
                  >
                    <ConfigBadge
                      model={p.row.model}
                      provider={p.row.provider}
                      harness={p.row.harness}
                      effort={p.row.effort}
                      compact
                    />
                  </button>
                  <span className="mono tabular lb-frontier-val">
                    U {fmtPct(p.row.u)} · Case-level {fmtPct(p.risk)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="lb-span-panel">
        <h4 className="lb-h4">{L.spanTitle}</h4>
        <svg
          className="lb-span-svg"
          viewBox="0 0 560 84"
          role="img"
          aria-label={`${L.spanGoal}: ${fmtPct(goalMin)}–${fmtPct(goalMax)}; ${labels.cliff.metrics.l2plus}: ${fmtPct(solvMin)}–${fmtPct(solvMax)}`}
        >
          <g transform="translate(20,6)">
            {ticks.map((tick) => (
              <g key={`tick-${tick}`}>
                <line x1={rangeX(tick)} x2={rangeX(tick)} y1={4} y2={54} stroke="var(--rule)" strokeWidth={1} />
                <text x={rangeX(tick)} y={68} textAnchor="middle" className="lb-axis-tick">
                  {fmtNum(tick, 0)}%
                </text>
              </g>
            ))}
            {[
              { y: 16, min: goalMin, max: goalMax, color: 'var(--handoff)' },
              { y: 40, min: solvMin, max: solvMax, color: 'var(--coral-text)' },
            ].map((bar, i) => (
              <g key={`bar-${i}`}>
                <path
                  d={rangeLine([[rangeX(bar.min), bar.y], [rangeX(bar.max), bar.y]]) ?? ''}
                  stroke={bar.color}
                  strokeWidth={8}
                  strokeLinecap="butt"
                  fill="none"
                />
                <line x1={rangeX(bar.min)} x2={rangeX(bar.min)} y1={bar.y - 7} y2={bar.y + 7} stroke={bar.color} strokeWidth={1.5} />
                <line x1={rangeX(bar.max)} x2={rangeX(bar.max)} y1={bar.y - 7} y2={bar.y + 7} stroke={bar.color} strokeWidth={1.5} />
              </g>
            ))}
          </g>
        </svg>

        <dl className="lb-span-legend">
          <div>
            <dt>
              <span className="lb-swatch" style={{ backgroundColor: 'var(--handoff)' }} aria-hidden="true" />
              {L.spanGoal}
            </dt>
            <dd className="mono tabular">
              {fmtPct(goalMin)}–{fmtPct(goalMax)} · {fill(L.spanLabel, { value: `${fmtNum(goalSpan, 1)} pp` })}
            </dd>
          </div>
          <div>
            <dt>
              <span className="lb-swatch" style={{ backgroundColor: 'var(--coral-text)' }} aria-hidden="true" />
              {fill(L.spanSolvable, { m: labels.cliff.metrics.l2plus })}
            </dt>
            <dd className="mono tabular">
              {fmtPct(solvMin)}–{fmtPct(solvMax)} · {fill(L.spanLabel, { value: `${fmtNum(solvSpan, 1)} pp` })}
              {ratioLabels.solvL2Ratio ? ` · ${fill(L.ratioLabel, { value: ratioLabels.solvL2Ratio })}` : ''}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
