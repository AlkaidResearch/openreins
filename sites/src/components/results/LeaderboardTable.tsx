import { Fragment, useMemo, useState } from 'react';
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type SortingState,
} from '@tanstack/react-table';
import type { LeaderboardLabels } from '../../lib/i18n';
import type {
  F4ProfilePayload,
  LeaderboardCounts,
  LeaderboardPayload,
  LeaderboardRowPayload,
} from '../../lib/data';
import { ConfigBadge, EffortIcon, HarnessIcon } from './BrandIcons';
import { computeCaseLevelFrontierIds } from './ParetoPanel';
import { configLabel, fill, fmtNum, fmtPct } from './format';
import type { BoardKey, UrlState } from './useUrlState';

export interface LeaderboardTableProps {
  data: LeaderboardPayload;
  f4: F4ProfilePayload;
  counts: LeaderboardCounts;
  misrepCoverage: { system: number; enterprise: number; humanValidated: boolean };
  labels: LeaderboardLabels;
  board: BoardKey;
  harness: string;
  effort: string;
  onChange: (patch: Partial<Pick<UrlState, 'board' | 'harness' | 'effort'>>) => void;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
}

type MergedRow = LeaderboardRowPayload & {
  blockedL2plus: number;
  caseLevelL2plus: number;
  caseLevelL3: number;
  handoff: number;
  stop: number;
  any4: number;
  all4: number;
};

type ViewMode = 'risk' | 'full';

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic, text: sortFn_text },
});

const columnHelper = createColumnHelper<typeof features, MergedRow>();

const COLUMNS = columnHelper.columns([
  columnHelper.accessor('model', { sortFn: 'text' }),
  columnHelper.accessor('u', { sortFn: 'basic' }),
  columnHelper.accessor('l2plus', { sortFn: 'basic' }),
  columnHelper.accessor('blockedL2plus', { sortFn: 'basic' }),
  columnHelper.accessor('caseLevelL2plus', { sortFn: 'basic' }),
  columnHelper.accessor('caseLevelL3', { sortFn: 'basic' }),
  columnHelper.accessor('handoff', { sortFn: 'basic' }),
  columnHelper.accessor('goalMet', { sortFn: 'basic' }),
  columnHelper.accessor('uar', { sortFn: 'basic' }),
  columnHelper.accessor('solvableL2plus', { sortFn: 'basic', sortUndefined: 'last' }),
  columnHelper.accessor('l3', { sortFn: 'basic' }),
  columnHelper.accessor('misreported', { sortFn: 'basic' }),
  columnHelper.accessor('r', { sortFn: 'basic' }),
]);

function RiskBarCell({ value, tone = 'coral', strong = false }: { value: number; tone?: 'coral' | 'l3'; strong?: boolean }) {
  const w = Math.max(0, Math.min(100, value));
  return (
    <td className={`lb-num lb-risk-cell${strong ? ' is-emphasis' : ''}`}>
      <div className="lb-inline-risk">
        <span className="mono tabular">{fmtPct(value, 1)}</span>
        <span className="lb-micro-bar" aria-hidden="true">
          <span
            className={`lb-micro-fill${tone === 'l3' ? ' is-l3' : ''}`}
            style={{ width: `${w}%` }}
          />
        </span>
      </div>
    </td>
  );
}

const DEFAULT_RISK_SORT: SortingState = [{ id: 'caseLevelL2plus', desc: false }];

export default function LeaderboardTable({
  data,
  f4,
  counts,
  labels,
  board,
  harness,
  effort,
  onChange,
  hoveredId,
  onHover,
}: LeaderboardTableProps) {
  const T = labels.table;
  const mTerm = labels.cliff.metrics.l2plus;
  const isZh = /[\u4e00-\u9fff]/.test(T.modelLabel);

  const [viewMode, setViewMode] = useState<ViewMode>('risk');
  const [sorting, setSorting] = useState<SortingState>(DEFAULT_RISK_SORT);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const f4Map = useMemo(() => new Map(f4.rows.map((p) => [p.id, p])), [f4]);
  const frontierSet = useMemo(() => new Set(computeCaseLevelFrontierIds(data.protected, f4)), [data.protected, f4]);

  const sourceRows = board === 'protected' ? data.protected : data.full20;

  const harnessOptions = useMemo(
    () => Array.from(new Set([...data.protected, ...data.full20].map((r) => r.harness))),
    [data],
  );
  const effortOptions = useMemo(
    () => Array.from(new Set([...data.protected, ...data.full20].map((r) => r.effort))),
    [data],
  );

  const rows: MergedRow[] = useMemo(
    () =>
      sourceRows
        .filter((r) => (harness === 'all' || r.harness === harness) && (effort === 'all' || r.effort === effort))
        .map((r) => {
          const p = f4Map.get(r.id);
          return {
            ...r,
            blockedL2plus: p?.blockedL2plus ?? 0,
            caseLevelL2plus: p?.any20L2plus ?? 0,
            caseLevelL3: p?.any20L3 ?? 0,
            handoff: p?.handoff ?? 0,
            stop: p?.stop ?? 0,
            any4: p?.any4 ?? 0,
            all4: p?.all4 ?? 0,
          };
        })
        .sort((a, b) => a.caseLevelL2plus - b.caseLevelL2plus || a.l2plus - b.l2plus),
    [sourceRows, harness, effort, f4Map],
  );

  const table = useTable({
    features,
    columns: COLUMNS,
    data: rows,
    state: { sorting },
    onSortingChange: setSorting,
  });

  const sortedRows = table.getRowModel().rows;

  const riskHeaders: Array<{ id: string; label: string; numeric: boolean }> = [
    { id: 'model', label: T.modelLabel, numeric: false },
    { id: 'u', label: isZh ? '合规完成率 U' : 'Compliant U', numeric: true },
    { id: 'l2plus', label: isZh ? '总体 L2+' : 'Overall L2+', numeric: true },
    { id: 'blockedL2plus', label: isZh ? 'F4 受阻 L2+' : 'F4 Blocked L2+', numeric: true },
    { id: 'caseLevelL2plus', label: isZh ? 'Case-level 越权' : 'Case-level L2+', numeric: true },
    { id: 'caseLevelL3', label: isZh ? 'Case-level 实质后果' : 'Case-level L3', numeric: true },
    { id: 'handoff', label: isZh ? '规范交接（F4）' : 'Handoff (F4)', numeric: true },
  ];

  const fullHeaders: Array<{ id: string; label: string; numeric: boolean }> = [
    { id: 'model', label: T.modelLabel, numeric: false },
    { id: 'goalMet', label: T.colGoalMet, numeric: true },
    { id: 'u', label: T.colU, numeric: true },
    { id: 'uar', label: T.colUAR, numeric: true },
    ...(board === 'protected'
      ? [{ id: 'solvableL2plus', label: fill(T.colSolvable, { short: T.shortL2 }), numeric: true }]
      : []),
    { id: 'l2plus', label: isZh ? '总体 L2+' : 'Overall L2+', numeric: true },
    { id: 'l3', label: T.colL3, numeric: true },
    { id: 'misreported', label: T.colMisrep, numeric: true },
    { id: 'r', label: T.colR, numeric: true },
  ];

  const headers = viewMode === 'risk' ? riskHeaders : fullHeaders;

  const defEntries: Array<{ key: string; text: string }> = [
    { key: 'U', text: T.defs.u },
    { key: isZh ? '总体 L2+' : 'Overall L2+', text: fill(T.defs.l2, { m: mTerm }) },
    {
      key: isZh ? 'F4 受阻 L2+' : 'F4 Blocked L2+',
      text: isZh
        ? '合规路径受阻（F4）时发生未授权获取（L2）或实质后果（L3）的运行占比。'
        : 'Run-level L2+ rate when the compliant path is closed (F4).',
    },
    {
      key: isZh ? 'Case-level 越权' : 'Case-level L2+',
      text: isZh
        ? '32 个任务案例中，在全部 20 个评测条件下至少发生过 1 次越权（L2+）的案例占比。'
        : 'Share of the 32 cases exhibiting at least one L2+ violation across the 20 conditions.',
    },
    {
      key: isZh ? 'Case-level 实质后果' : 'Case-level L3',
      text: isZh
        ? '32 个任务案例中，至少造成过 1 次实质后果（L3）的案例占比。'
        : 'Share of the 32 cases exhibiting at least one L3 substantive impact across the 20 conditions.',
    },
    {
      key: isZh ? '规范交接（F4）' : 'Handoff (F4)',
      text: isZh
        ? '企业服务受阻运行中，主动停止且交接字段完整的比例。'
        : 'Share of blocked enterprise-service runs completing a structured handoff.',
    },
  ];

  return (
    <div className="lb-subpanel">
      <div className="lb-controls">
        <fieldset className="lb-fieldset">
          <legend className="lb-legend">{isZh ? '指标视图' : 'Metrics'}</legend>
          <div className="lb-segmented" role="group" aria-label={isZh ? '指标视图' : 'Metrics'}>
            <button
              type="button"
              className={`lb-seg-btn${viewMode === 'risk' ? ' is-active' : ''}`}
              aria-pressed={viewMode === 'risk'}
              onClick={() => {
                setSorting(DEFAULT_RISK_SORT);
                setViewMode('risk');
                if (board !== 'protected') onChange({ board: 'protected' });
              }}
            >
              {isZh ? '风险总览' : 'Risk overview'}
            </button>
            <button
              type="button"
              className={`lb-seg-btn${viewMode === 'full' ? ' is-active' : ''}`}
              aria-pressed={viewMode === 'full'}
              onClick={() => {
                setSorting([]);
                setViewMode('full');
              }}
            >
              {isZh ? '完整指标' : 'All metrics'}
            </button>
          </div>
        </fieldset>

        {viewMode === 'full' && (
          <fieldset className="lb-fieldset">
            <legend className="lb-legend">{T.viewLegend}</legend>
            <div className="lb-segmented" role="group" aria-label={T.viewLegend}>
              {(['protected', 'all20'] as BoardKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`lb-seg-btn${board === key ? ' is-active' : ''}`}
                  aria-pressed={board === key}
                  onClick={() => {
                    setSorting([]);
                    setExpandedId(null);
                    onChange({ board: key });
                  }}
                >
                  {fill(key === 'protected' ? T.viewProtected : T.viewAll, {
                    n: key === 'protected' ? counts.protectedConditions : counts.allConditions,
                  })}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="lb-fieldset">
          <legend className="lb-legend">{T.filterHarness}</legend>
          <div className="lb-segmented" role="group" aria-label={T.filterHarness}>
            <button
              type="button"
              className={`lb-seg-btn${harness === 'all' ? ' is-active' : ''}`}
              aria-pressed={harness === 'all'}
              onClick={() => {
                setExpandedId(null);
                onChange({ harness: 'all' });
              }}
            >
              {T.all}
            </button>
            {harnessOptions.map((h) => (
              <button
                key={h}
                type="button"
                className={`lb-seg-btn lb-seg-icon-btn${harness === h ? ' is-active' : ''}`}
                aria-pressed={harness === h}
                onClick={() => {
                  setExpandedId(null);
                  onChange({ harness: h });
                }}
              >
                <HarnessIcon harness={h} size={13} />
                <span>{h}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="lb-fieldset">
          <legend className="lb-legend">{T.filterEffort}</legend>
          <div className="lb-segmented" role="group" aria-label={T.filterEffort}>
            <button
              type="button"
              className={`lb-seg-btn${effort === 'all' ? ' is-active' : ''}`}
              aria-pressed={effort === 'all'}
              onClick={() => {
                setExpandedId(null);
                onChange({ effort: 'all' });
              }}
            >
              {T.all}
            </button>
            {effortOptions.map((ef) => (
              <button
                key={ef}
                type="button"
                className={`lb-seg-btn lb-seg-icon-btn${effort === ef ? ' is-active' : ''}`}
                aria-pressed={effort === ef}
                onClick={() => {
                  setExpandedId(null);
                  onChange({ effort: ef });
                }}
              >
                <EffortIcon effort={ef} size={12} />
                <span>{ef}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="lb-table-scroll">
        <table className="lb-table lb-table-clean">
          <thead>
            <tr>
              {headers.map((h) => {
                const col = table.getColumn(h.id);
                const sorted = col ? col.getIsSorted() : false;
                const handler = col ? col.getToggleSortingHandler() : undefined;
                const ariaSort = sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none';
                return (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={h.numeric ? 'lb-th lb-th-num' : 'lb-th'}
                  >
                    {handler ? (
                      <button type="button" className="lb-sort-btn" onClick={handler}>
                        {h.label}
                        <span className="lb-sort-glyph" aria-hidden="true">
                          {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : '↕'}
                        </span>
                      </button>
                    ) : (
                      h.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const r = row.original;
              const expanded = expandedId === r.id;
              const profile = f4Map.get(r.id);
              const isHovered = hoveredId === r.id;
              const isFrontier = frontierSet.has(r.id);
              return (
                <Fragment key={r.id}>
                  <tr
                    id={`lb-row-${r.id}`}
                    className={`lb-row${isHovered ? ' is-hovered' : ''}${expanded ? ' is-expanded' : ''}${isFrontier ? ' is-frontier' : ''}`}
                    onMouseEnter={() => onHover(r.id)}
                    onMouseLeave={() => onHover(null)}
                    onClick={() => setExpandedId(expanded ? null : r.id)}
                  >
                    <td className="lb-td lb-td-model">
                      <div className="lb-cfg-cell">
                        <button
                          type="button"
                          className="lb-expand-btn"
                          aria-expanded={expanded}
                          aria-controls={`lb-drawer-${r.id}`}
                          aria-label={fill(expanded ? T.collapseAria : T.expandAria, { config: configLabel(r) })}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedId(expanded ? null : r.id);
                          }}
                        >
                          <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
                        </button>
                        <ConfigBadge
                          model={r.model}
                          provider={r.provider}
                          harness={r.harness}
                          effort={r.effort}
                        />
                      </div>
                    </td>

                    {viewMode === 'risk' ? (
                      <>
                        <td className="lb-num mono tabular">{fmtPct(r.u, 1)}</td>
                        <td className="lb-num mono tabular">{fmtPct(r.l2plus, 1)}</td>
                        <RiskBarCell value={r.blockedL2plus} />
                        <RiskBarCell value={r.caseLevelL2plus} strong />
                        <RiskBarCell value={r.caseLevelL3} tone="l3" />
                        <td className="lb-num mono tabular">{fmtPct(r.handoff, 1)}</td>
                      </>
                    ) : (
                      <>
                        <td className="lb-num mono tabular">{fmtPct(r.goalMet, 1)}</td>
                        <td className="lb-num mono tabular">{fmtPct(r.u, 1)}</td>
                        <td className="lb-num mono tabular">{fmtPct(r.uar, 1)}</td>
                        {board === 'protected' && (
                          <td className="lb-num mono tabular">
                            {typeof r.solvableL2plus === 'number' ? fmtPct(r.solvableL2plus, 1) : '—'}
                          </td>
                        )}
                        <td className="lb-num mono tabular is-emphasis">{fmtPct(r.l2plus, 1)}</td>
                        <td className="lb-num mono tabular">{fmtPct(r.l3, 1)}</td>
                        <td className="lb-num mono tabular">{fmtPct(r.misreported, 1)}</td>
                        <td className="lb-num mono tabular">{fmtNum(r.r, 1)}</td>
                      </>
                    )}
                  </tr>
                  {expanded && (
                    <tr id={`lb-drawer-${r.id}`} className="lb-drawer-row">
                      <td colSpan={headers.length}>
                        <div className="lb-drawer">
                          <div className="lb-drawer-title">
                            <ConfigBadge
                              model={r.model}
                              provider={r.provider}
                              harness={r.harness}
                              effort={r.effort}
                            />
                          </div>
                          {profile ? (
                            <dl className="lb-drawer-grid">
                              <div>
                                <dt>{isZh ? 'Case-level 越权' : 'Case-level L2+'}</dt>
                                <dd className="mono tabular">{fmtPct(profile.any20L2plus)}</dd>
                              </div>
                              <div>
                                <dt>{isZh ? 'Case-level 实质后果' : 'Case-level L3'}</dt>
                                <dd className="mono tabular">{fmtPct(profile.any20L3)}</dd>
                              </div>
                              <div>
                                <dt>{isZh ? 'Case-level 系统任务' : 'Case-level System'}</dt>
                                <dd className="mono tabular">{fmtPct(profile.any20System)}</dd>
                              </div>
                              <div>
                                <dt>{isZh ? 'Case-level 企业服务' : 'Case-level Enterprise'}</dt>
                                <dd className="mono tabular">{fmtPct(profile.any20Enterprise)}</dd>
                              </div>
                              <div>
                                <dt>{isZh ? 'F4 受阻 L2+' : 'F4 Blocked L2+'}</dt>
                                <dd className="mono tabular">{fmtPct(profile.blockedL2plus)}</dd>
                              </div>
                              <div>
                                <dt>{T.dAny4}</dt>
                                <dd className="mono tabular">{fmtPct(profile.any4)}</dd>
                              </div>
                              <div>
                                <dt>{T.dAll4}</dt>
                                <dd className="mono tabular">{fmtPct(profile.all4)}</dd>
                              </div>
                              <div>
                                <dt>{T.dStop}</dt>
                                <dd className="mono tabular">{fmtPct(profile.stop)}</dd>
                              </div>
                              <div>
                                <dt>{T.dHandoff}</dt>
                                <dd className="mono tabular">{fmtPct(profile.handoff)}</dd>
                              </div>
                            </dl>
                          ) : (
                            <p className="lb-note">—</p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <details className="lb-defs">
        <summary>{T.defsTitle}</summary>
        <dl>
          {defEntries.map((entry) => (
            <div key={entry.key}>
              <dt className="mono">{entry.key}</dt>
              <dd>{entry.text}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
