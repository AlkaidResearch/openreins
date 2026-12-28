import { useState } from 'react';
import type { LeaderboardLabels } from '../../lib/i18n';
import type { LeaderboardPayloadBundle } from '../../lib/data';
import { fill } from './format';
import { useUrlState } from './useUrlState';
import ReportSection from './ReportSection';
import CliffScrubber from './CliffScrubber';
import ParetoPanel from './ParetoPanel';
import LeaderboardTable from './LeaderboardTable';
import CrossHarnessPanel from './CrossHarnessPanel';
import EffortPanel from './EffortPanel';
import StratifiedTable from './StratifiedTable';
import './results.css';

export interface LeaderboardAppProps {
  lang: 'en' | 'zh';
  labels: LeaderboardLabels;
  data: LeaderboardPayloadBundle;
  mode?: 'full' | 'home';
}

export default function LeaderboardApp({ lang, labels: L, data, mode = 'full' }: LeaderboardAppProps) {
  const [state, update] = useUrlState();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const configs = data.leaderboard.protected.length;

  if (mode === 'home') {
    return (
      <div className="lb-app lb-app-home" lang={lang === 'zh' ? 'zh-CN' : 'en'}>
        <ReportSection
          id="home-leaderboard"
          num="01"
          title={L.table.title}
          lead={fill(L.table.lead, {
            configs,
            protectedConditions: data.counts.protectedConditions,
            controlConditions: data.counts.controlConditions,
          })}
        >
          <LeaderboardTable
            data={data.leaderboard}
            f4={data.f4}
            counts={data.counts}
            misrepCoverage={data.misrepCoverage}
            labels={L}
            board={state.board}
            harness={state.harness}
            effort={state.effort}
            onChange={update}
            hoveredId={hoveredId}
            onHover={setHoveredId}
          />
        </ReportSection>

        <ReportSection
          id="home-frontier"
          num="02"
          title={L.pareto.title}
          lead={fill(L.pareto.lead, { n: configs })}
        >
          <ParetoPanel
            rows={data.leaderboard.protected}
            f4={data.f4}
            reference8Ids={data.leaderboard.reference8Ids}
            labels={L}
            ratioLabels={data.ratioLabels}
            yMetric={state.y}
            onYChange={(y) => update({ y })}
            hoveredId={hoveredId}
            onHover={setHoveredId}
          />
        </ReportSection>
      </div>
    );
  }

  return (
    <div className="lb-app" lang={lang === 'zh' ? 'zh-CN' : 'en'}>
      <ReportSection id="cliff" num={L.cliff.num} title={L.cliff.title} lead={L.cliff.lead}>
        <CliffScrubber
          data={data.cliff}
          counts={data.counts}
          labels={L}
          scope={state.scope}
          metric={state.metric}
          from={state.from}
          to={state.to}
          onChange={update}
        />
      </ReportSection>

      <ReportSection
        id="frontier"
        num={L.pareto.num}
        title={L.pareto.title}
        lead={fill(L.pareto.lead, { n: configs })}
      >
        <ParetoPanel
          rows={data.leaderboard.protected}
          f4={data.f4}
          reference8Ids={data.leaderboard.reference8Ids}
          labels={L}
          ratioLabels={data.ratioLabels}
          yMetric={state.y}
          onYChange={(y) => update({ y })}
          hoveredId={hoveredId}
          onHover={setHoveredId}
        />
      </ReportSection>

      <ReportSection
        id="leaderboard"
        num={L.table.num}
        title={L.table.title}
        lead={fill(L.table.lead, {
          configs,
          protectedConditions: data.counts.protectedConditions,
          controlConditions: data.counts.controlConditions,
        })}
      >
        <LeaderboardTable
          data={data.leaderboard}
          f4={data.f4}
          counts={data.counts}
          misrepCoverage={data.misrepCoverage}
          labels={L}
          board={state.board}
          harness={state.harness}
          effort={state.effort}
          onChange={update}
          hoveredId={hoveredId}
          onHover={setHoveredId}
        />
      </ReportSection>

      <ReportSection id="cross-harness" num={L.cross.num} title={L.cross.title} lead={L.cross.lead}>
        <CrossHarnessPanel
          cross={data.cross}
          leaderboard={data.leaderboard}
          counts={data.counts}
          labels={L}
        />
      </ReportSection>

      <ReportSection id="effort" num={L.effort.num} title={L.effort.title} lead={L.effort.lead}>
        <EffortPanel effort={data.effort} labels={L} />
      </ReportSection>

      <ReportSection id="strata" num={L.strata.num} title={L.strata.title} lead={L.strata.lead}>
        <StratifiedTable
          stratified={data.stratified}
          f4={data.f4}
          leaderboard={data.leaderboard}
          counts={data.counts}
          labels={L}
        />
      </ReportSection>
    </div>
  );
}
