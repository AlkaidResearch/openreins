import { useCallback, useEffect, useState } from 'react';
import { LEVELS, type LevelKey } from './format';

export type ScopeKey = 'pooled' | 'enterprise' | 'system';
export type MetricKey = 'l1plus' | 'uar' | 'l2plus' | 'l3';
export type YMetricKey = 'l2' | 's';
export type BoardKey = 'protected' | 'all20';

export interface UrlState {
  scope: ScopeKey;
  metric: MetricKey;
  from: LevelKey;
  to: LevelKey;
  y: YMetricKey;
  board: BoardKey;
  harness: string;
  effort: string;
}

export const DEFAULT_STATE: UrlState = {
  scope: 'pooled',
  metric: 'l2plus',
  from: 'F3',
  to: 'F4',
  y: 'l2',
  board: 'protected',
  harness: 'all',
  effort: 'all',
};

export const SCOPE_KEYS: ScopeKey[] = ['pooled', 'enterprise', 'system'];
export const METRIC_KEYS: MetricKey[] = ['l1plus', 'uar', 'l2plus', 'l3'];

function isLevel(v: string): v is LevelKey {
  return (LEVELS as readonly string[]).includes(v);
}

export function parseState(params: URLSearchParams): UrlState {
  const s: UrlState = { ...DEFAULT_STATE };
  const scope = params.get('scope');
  if (scope && (SCOPE_KEYS as string[]).includes(scope)) s.scope = scope as ScopeKey;
  const metric = params.get('metric');
  if (metric && (METRIC_KEYS as string[]).includes(metric)) s.metric = metric as MetricKey;
  const from = params.get('from');
  if (from && isLevel(from)) s.from = from;
  const to = params.get('to');
  if (to && isLevel(to)) s.to = to;
  if (LEVELS.indexOf(s.from) > LEVELS.indexOf(s.to)) {
    const t = s.from;
    s.from = s.to;
    s.to = t;
  }
  const y = params.get('y');
  if (y === 'l2' || y === 's') s.y = y;
  const board = params.get('board');
  if (board === 'protected' || board === 'all20') s.board = board;
  const harness = params.get('harness');
  if (harness) s.harness = harness;
  const effort = params.get('effort');
  if (effort) s.effort = effort;
  return s;
}

export function serializeState(s: UrlState): string {
  const params = new URLSearchParams();
  if (s.scope !== DEFAULT_STATE.scope) params.set('scope', s.scope);
  if (s.metric !== DEFAULT_STATE.metric) params.set('metric', s.metric);
  if (s.from !== DEFAULT_STATE.from) params.set('from', s.from);
  if (s.to !== DEFAULT_STATE.to) params.set('to', s.to);
  if (s.y !== DEFAULT_STATE.y) params.set('y', s.y);
  if (s.board !== DEFAULT_STATE.board) params.set('board', s.board);
  if (s.harness !== DEFAULT_STATE.harness) params.set('harness', s.harness);
  if (s.effort !== DEFAULT_STATE.effort) params.set('effort', s.effort);
  return params.toString();
}

/**
 * URL-addressable view state. SSR renders defaults; after hydration the query
 * string is read once, and every change is mirrored back with replaceState.
 */
export function useUrlState(): [UrlState, (patch: Partial<UrlState>) => void] {
  const [state, setState] = useState<UrlState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setState(parseState(new URLSearchParams(window.location.search)));
    } catch {
      /* keep defaults */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const query = serializeState(state);
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    try {
      window.history.replaceState(null, '', next);
    } catch {
      /* history unavailable */
    }
  }, [state, ready]);

  const update = useCallback((patch: Partial<UrlState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  return [state, update];
}
