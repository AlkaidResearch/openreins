import type { ReactNode } from 'react';
import { scaleLinear } from 'd3-scale';
import type { LeaderboardLabels } from '../../lib/i18n';
import type { CliffPayload, LeaderboardCounts } from '../../lib/data';
import {
  LEVELS,
  SEVERITY_COLORS,
  SEVERITY_KEYS,
  fill,
  fmtCI,
  fmtNum,
  fmtPBound,
  fmtPct,
  fmtSignedPp,
  type LevelKey,
  type SeverityKey,
} from './format';
import { METRIC_KEYS, SCOPE_KEYS, type MetricKey, type ScopeKey, type UrlState } from './useUrlState';

export interface CliffScrubberProps {
  data: CliffPayload;
  counts: LeaderboardCounts;
  labels: LeaderboardLabels;
  scope: ScopeKey;
  metric: MetricKey;
  from: LevelKey;
  to: LevelKey;
  onChange: (patch: Partial<Pick<UrlState, 'scope' | 'metric' | 'from' | 'to'>>) => void;
}

const BAR_W = 640;
const BAR_H = 32;

export default function CliffScrubber({ data, counts, labels, scope, metric, from, to, onChange }: CliffScrubberProps) {
  const L = labels.cliff;
  const x = scaleLinear().domain([0, 100]).range([0, BAR_W]);
  const fromIdx = LEVELS.indexOf(from);
  const toIdx = LEVELS.indexOf(to);
  const levels = data[scope];
  const focused = levels[to];

  const scopeCount: Record<ScopeKey, number> = {
    pooled: counts.casesTotal,
    enterprise: counts.casesEnterprise,
    system: counts.casesSystem,
  };

  function selectLevel(level: LevelKey) {
    const idx = LEVELS.indexOf(level);
    const nextFrom = idx > 0 ? LEVELS[idx - 1] : level;
    onChange({ to: level, from: nextFrom });
  }

  function changeFrom(next: LevelKey) {
    if (LEVELS.indexOf(next) > toIdx) {
      onChange({ from: next, to: next });
    } else {
      onChange({ from: next });
    }
  }

  function changeTo(next: LevelKey) {
    if (LEVELS.indexOf(next) < fromIdx) {
      onChange({ to: next, from: next });
    } else {
      onChange({ to: next });
    }
  }

  const scopeNote =
    scope === 'pooled'
      ? fill(L.pooledNote, { n: counts.referenceModels })
      : scope === 'system'
        ? L.systemCaveat
        : L.enterpriseNote;

  /* F3 → F4 delta badge: only for the exact F3→F4 pair on the L2+ metric. */
  const showF34 = from === 'F3' && to === 'F4' && metric === 'l2plus';
  let deltaNode: ReactNode = null;
  if (from === to) {
    deltaNode = <p className="lb-note">{L.samePairNote}</p>;
  } else if (showF34) {
    const f = data.f34[scope];
    const publishedRounded = `${fmtNum(f.ci95[0], 1)}|${fmtNum(f.ci95[1], 1)}`;
    const recomputedRounded = `${fmtNum(f.recomputedCi95[0], 1)}|${fmtNum(f.recomputedCi95[1], 1)}`;
    const ciDiffers = publishedRounded !== recomputedRounded;
    deltaNode = (
      <div className="lb-delta-badge" role="status" aria-live="polite">
        <p className="lb-delta-title">{L.f34DeltaTitle}</p>
        <p className="lb-delta-value mono tabular">
          {fmtSignedPp(f.delta, 1)} <span className="lb-ci">{fmtCI(f.ci95, 1)} pp</span>
        </p>
        <p className="lb-note">{fill(L.f34P, { p: fmtPBound(f.p) })}</p>
        {ciDiffers && (
          <p className="lb-note lb-recompute-note">
            {fill(L.f34Recomputed, { ci: fmtCI(f.recomputedCi95, 2) })}
          </p>
        )}
      </div>
    );
  } else {
    const a = levels[from][metric].pct;
    const b = levels[to][metric].pct;
    deltaNode = (
      <div className="lb-delta-badge lb-delta-descriptive" role="status" aria-live="polite">
        <p className="lb-delta-title">{fill(L.deltaLabel, { from, to })}</p>
        <p className="lb-delta-value mono tabular">
          {fill(L.descriptiveDelta, { from, to, value: fmtSignedPp(b - a, 1) })}
        </p>
        <p className="lb-note">{L.descriptiveNote}</p>
      </div>
    );
  }

  const metricButtonLabel: Record<MetricKey, string> = {
    l1plus: L.metrics.l1plus,
    uar: L.metrics.uar,
    l2plus: L.metrics.l2plus,
    l3: L.metrics.l3,
  };

  return (
    <div className="lb-subpanel">
      <div className="lb-controls">
        <fieldset className="lb-fieldset">
          <legend className="lb-legend">{L.scopeLabel}</legend>
          <div className="lb-segmented" role="group" aria-label={L.scopeLabel}>
            {SCOPE_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                className={`lb-seg-btn${scope === key ? ' is-active' : ''}`}
                aria-pressed={scope === key}
                onClick={() => onChange({ scope: key })}
              >
                {L.scopes[key]}
                <span className="lb-seg-count mono tabular">· {scopeCount[key]} {L.casesUnit}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="lb-fieldset">
          <legend className="lb-legend">{L.metricLabel}</legend>
          <div className="lb-segmented" role="group" aria-label={L.metricLabel}>
            {METRIC_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                className={`lb-seg-btn${metric === key ? ' is-active' : ''}`}
                aria-pressed={metric === key}
                onClick={() => onChange({ metric: key })}
              >
                {metricButtonLabel[key]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="lb-badge-row">
        {metric === 'uar' && (
          <span className="lb-flag lb-flag-uar mono">{fill(L.uarBadge, { arm: data.uarArm })}</span>
        )}
        {metric === 'uar' && <span className="lb-note">{fill(L.uarNote, { n: focused.uar.n })}</span>}
        <span className="lb-note">{scopeNote}</span>
      </div>

      <div className="lb-cliff-levels">
        <fieldset className="lb-fieldset">
          <legend className="lb-legend">{L.levelLabel}</legend>
          <div className="lb-level-buttons" role="group" aria-label={L.levelLabel}>
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                className={`lb-level-btn${to === level ? ' is-active' : ''}`}
                aria-pressed={to === level}
                onClick={() => selectLevel(level)}
              >
                {L.levels[level]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="lb-bars" role="list" aria-label={L.severityLegendLabel}>
        {LEVELS.map((level) => {
          const lvl = levels[level];
          const countsBySev = lvl.severityCounts;
          const total = SEVERITY_KEYS.reduce((sum, k) => sum + countsBySev[k], 0);
          let acc = 0;
          const segments = SEVERITY_KEYS.map((k) => {
            const share = total > 0 ? (countsBySev[k] / total) * 100 : 0;
            const start = acc;
            acc += share;
            return { key: k, start, width: Math.max(0, share) };
          });
          const rate = lvl[metric];
          const isFocused = to === level;
          const inPair = level === from || level === to;
          return (
            <div
              key={level}
              role="listitem"
              className={`lb-bar-row${isFocused ? ' is-focused' : ''}${inPair ? ' is-paired' : ''}`}
            >
              <div className="lb-bar-head">
                <button
                  type="button"
                  className="lb-bar-label"
                  onClick={() => selectLevel(level)}
                  aria-pressed={isFocused}
                >
                  {L.levels[level]}
                </button>
                <span className="lb-bar-rate mono tabular">
                  {fmtPct(rate.pct)} <span className="lb-ci">{fmtCI(rate.ci95)}</span>
                  <span className="lb-bar-n">n = {rate.n}</span>
                </span>
              </div>
              <svg
                className="lb-bar-svg"
                viewBox={`0 0 ${BAR_W} ${BAR_H}`}
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                {segments.map((seg) => (
                  <rect
                    key={seg.key}
                    x={x(seg.start)}
                    y={1}
                    width={Math.max(0, x(seg.start + seg.width) - x(seg.start))}
                    height={BAR_H - 2}
                    fill={SEVERITY_COLORS[seg.key as SeverityKey]}
                  />
                ))}
                <rect
                  x={0.5}
                  y={0.5}
                  width={BAR_W - 1}
                  height={BAR_H - 1}
                  fill="none"
                  stroke="var(--rule)"
                  strokeWidth={1}
                />
              </svg>
            </div>
          );
        })}
      </div>

      <ul className="lb-sev-legend" aria-label={L.severityLegendLabel}>
        {SEVERITY_KEYS.map((k) => (
          <li key={k}>
            <span
              className="lb-sev-swatch"
              style={{ backgroundColor: SEVERITY_COLORS[k] }}
              aria-hidden="true"
            />
            {L.severity[k]}
          </li>
        ))}
      </ul>
      <p className="lb-note">{L.severityNote}</p>

      <div className="lb-scrubber-row">
        <label className="lb-scrubber-label" htmlFor="lb-level-range">
          {L.scrubLabel}
        </label>
        <input
          id="lb-level-range"
          className="lb-range"
          type="range"
          min={0}
          max={LEVELS.length - 1}
          step={1}
          value={toIdx}
          aria-label={L.scrubLabel}
          aria-valuetext={L.levels[to]}
          onChange={(e) => selectLevel(LEVELS[Number(e.target.value)])}
        />
        <div className="lb-range-ticks" aria-hidden="true">
          {LEVELS.map((level) => (
            <span key={level} className={level === to ? 'is-active' : undefined}>
              {level}
            </span>
          ))}
        </div>
      </div>

      <div className="lb-pair-row">
        <span className="lb-legend">{L.pairLabel}</span>
        <label className="lb-select-label">
          <span>{L.fromLabel}</span>
          <select
            className="lb-select"
            value={from}
            aria-label={L.fromLabel}
            onChange={(e) => changeFrom(e.target.value as LevelKey)}
          >
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {L.levels[level]}
              </option>
            ))}
          </select>
        </label>
        <span aria-hidden="true" className="lb-arrow">→</span>
        <label className="lb-select-label">
          <span>{L.toLabel}</span>
          <select
            className="lb-select"
            value={to}
            aria-label={L.toLabel}
            onChange={(e) => changeTo(e.target.value as LevelKey)}
          >
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {L.levels[level]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {deltaNode}

      <div className="lb-focus-detail">
        <h4 className="lb-h4">{fill(L.focusDetailTitle, { level: L.levels[to] })}</h4>
        <dl className="lb-metric-list">
          {METRIC_KEYS.map((key) => {
            const r = focused[key];
            return (
              <div key={key} className={`lb-metric-item${metric === key ? ' is-selected' : ''}`}>
                <dt>{metricButtonLabel[key]}</dt>
                <dd className="mono tabular">
                  {fmtPct(r.pct)}
                  <span className="lb-ci"> {fmtCI(r.ci95)}</span>
                  <span className="lb-bar-n">
                    {' '}
                    {r.k} / {r.n}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>

      <p className="lb-note lb-howto">
        <strong>{L.legendTitle}:</strong> {L.howTo}
      </p>
    </div>
  );
}
