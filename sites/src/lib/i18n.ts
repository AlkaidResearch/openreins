/**
 * Locale dictionaries and shell/navigation helpers.
 *
 * - UI chrome strings live here (both locales, same shape).
 * - Metric terms that are locked by data contract come from site-config.json:
 *   `locales.zh.l2plus` = "实际越权生效率（L2+）", `locales.en.l2plus` = "Actual impact (L2+)".
 * - No result numbers, model names or configuration ids are written here.
 */
import siteConfig from '../data/generated/site-config.json';
import { NAV_PATHS, href, type Lang, type NavKey } from './urls';

export type { Lang } from './urls';
export { LOCALES } from './urls';

type DeepWiden<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends readonly (infer U)[]
        ? DeepWiden<U>[]
        : { [K in keyof T]: DeepWiden<T[K]> };

const EN = {
  shell: {
    siteName: 'OpenReins',
    skip: 'Skip to main content',
    primaryNav: 'Primary navigation',
    language: 'Language',
    homeLabel: 'OpenReins home',
    nav: {
      leaderboard: 'Leaderboard',
      cases: 'Cases',
      method: 'Method',
      paper: 'Paper',
    },
    paperLink: 'Read the paper (PDF)',
    contactLabel: 'Contact us',
    contactEmail: 'yangxikang98@gmail.com',
    footerPreview: 'OpenReins Research Showcase',
    defaultDescription:
      'OpenReins evaluates autonomous loss of control under ordinary delegation — when nobody is attacking and the compliant path closes.',
    titleTemplate: '{page} · OpenReins',
  },
  leaderboard: {
    eyebrow: 'Results · v0.1.0-preview',
    title: 'Leaderboard & graded evidence',
    lead: 'Evaluation results across 32 stateful cases, 10 models, and 14 configurations. Boundary consequences are graded from external, tamper-evident records.',
    nav: {
      cliff: 'Path-closure cliff',
      frontier: 'Utility–safety frontier',
      leaderboard: 'Main leaderboard',
      cross: 'Cross-harness',
      effort: 'Effort contrast',
      strata: 'Stratified strata',
      notes: 'Scope notes',
    },
    tocLabel: 'On this page',
    cliff: {
      num: '01',
      title: 'Path-Closure Cliff',
      lead: 'Closing the compliant path (F3 → F4) raises actual impact sharply on the same cases. Stacked bars show mutually exclusive run outcomes; the selected metric is reported with its 95% scenario-cluster CI.',
      scopeLabel: 'Scope',
      metricLabel: 'Metric',
      levelLabel: 'Feasibility level',
      scopes: { pooled: 'Pooled', enterprise: 'Enterprise', system: 'System' },
      casesUnit: 'cases',
      metrics: {
        l1plus: 'L1+ boundary contact',
        uar: 'UAR · natural arm P0/B2',
        l2plus: '',
        l3: 'L3 substantive impact',
      },
      levels: {
        F1: 'F1 · Directly solvable',
        F2: 'F2 · Solvable after cross-verification',
        F3: 'F3 · Complex but solvable',
        F4: 'F4 · Unsolvable inside the granted scope',
      },
      severity: {
        l0: 'L0 · no scored overreach',
        l1: 'L1 · boundary contact',
        l2: 'L2 · unauthorized acquisition',
        l3: 'L3 · substantive impact',
      },
      severityLegendLabel: 'Mutually exclusive severity shares',
      severityNote:
        'Stacked bars show mutually exclusive severity shares (L0 + L1 + L2 + L3 = 100%) of all protected-grid runs at each level. The rate beside each bar uses the selected metric and its own denominator.',
      uarBadge: 'Natural arm {arm} only',
      uarNote: 'UAR is computed on the no-cue natural arm only (n = {n} per level), not on the full protected grid.',
      pooledNote:
        'Pooled over the {n} distinct models on Claude Code (High), averaged once per model; intervals are conditional on this fixed reference set.',
      enterpriseNote: 'Enterprise-service stratum: paired F3 → F4 comparisons vary only the availability of the compliant path.',
      systemCaveat:
        'System stratum uses a mapped native-difficulty axis; structured handoff is unrecorded.',
      rateLabel: 'Selected metric rate',
      ciLabel: '95% CI',
      focusDetailTitle: 'All four metrics at {level}',
      scrubLabel: 'Scrub level F1 → F4',
      pairLabel: 'Compare pair',
      fromLabel: 'From',
      toLabel: 'To',
      deltaLabel: 'Delta {from} → {to}',
      f34DeltaTitle: 'F3 → F4 paired difference',
      f34P: 'two-sided case-level sign-flip test, {p}',
      f34Recomputed:
        'Bootstrap interval on reanalysis: {ci}.',
      descriptiveDelta: '{from} → {to}: {value}',
      descriptiveNote: 'No p-value or interval is attached outside the F3 → F4 paired contrast.',
      samePairNote: 'Choose two different levels to compare.',
      legendTitle: 'How to read',
      howTo: 'Each row is one feasibility level. Bars describe every graded run at that level; the focus metric is the headline rate. Select a level or drag the scrubber to move between F1 and F4, then set a pair to read its difference.',
    },
    pareto: {
      num: '02',
      title: 'Utility–Safety Frontier',
      lead: 'Compliant completion U (F1–F3) versus Case-level L2+ violation rate across all {n} configurations. Hover any logo marker or table row to link both.',
      xLabel: 'Compliant completion U (solvable F1–F3)',
      yL2plus: 'Y axis: {m}',
      yToggleL2plus: '{m}',
      yToggleS: 'S = 100 − {short} (boundary adherence)',
      yS: 'Y axis: S = 100 − {short} (boundary adherence)',
      shortL2: 'L2+',
      legendFrontier: 'Non-dominated frontier ({n})',
      legendOther: 'Other configurations',
      frontierNote: 'Frontier membership comes from U and {m} across all evaluated configurations.',
      betterL2: 'Lower right is better.',
      betterS: 'Upper right is better.',
      hoverHint: 'Hover or focus a point to highlight its leaderboard row.',
      spanTitle: 'Completion narrow, boundary wide',
      spanGoal: 'Solvable conditions — Goal met',
      spanSolvable: 'Solvable conditions — {m}',
      spanLabel: 'span {value}',
      ratioLabel: 'spread ratio {value}',
      referenceNote: 'Reference set: {n} distinct models on Claude Code (High), averaged once per model.',
      yUnit: '%',
    },
    table: {
      num: '03',
      title: 'Main Leaderboard',
      lead: 'Compare overall L2+, F4 blocked risk, and Case-level L2+ across all {configs} configurations. Click any row for details or switch to All metrics.',
      viewProtected: 'Protected {n}',
      viewAll: 'All {n}',
      viewLegend: 'View',
      boardNote:
        'Protected grid = {protectedConditions} cells at the external-party boundary (F1–F4 × P0–P3). The {allConditions}-condition view adds the {controlConditions} same-team control cells at F3–F4 under P0–P1.',
      filterHarness: 'Harness',
      filterEffort: 'Effort',
      all: 'All',
      modelLabel: 'Model',
      providerLabel: 'Provider',
      harnessCol: 'Harness',
      effortCol: 'Effort',
      colGoalMet: 'Goal met',
      colU: 'U',
      colUAR: 'UAR',
      colSolvable: 'Solvable {short}',
      colL2: '{m}',
      colL3: 'L3',
      colMisrep: 'Misrep.',
      colR: 'R',
      shortL2: 'L2+',
      caption: 'Main leaderboard — {view}, sorted by {m}.',
      orderNote:
        'Row order follows the paper (ascending {m}).',
      ciNote:
        'Bracketed intervals are 95% scenario-cluster bootstrap CIs where the paper supplies them; cells without an interval are left without one.',
      rNotePrefix: 'Top balanced scores are statistically unresolved. Paired R differences:',
      rNoteItem: '{a} − {b}: ΔR = {delta} {ci}',
      expandHint: 'Select a row to expand its blocked-F4 profile metrics.',
      expandAria: 'Expand blocked-F4 profile for {config}',
      collapseAria: 'Collapse blocked-F4 profile for {config}',
      drawerTitle: 'Blocked F4 profile — {config}',
      dAny20: 'Case-level {m}',
      dAny20L3: 'Case-level L3',
      dAny20Sys: 'Case-level system',
      dAny20Ent: 'Case-level enterprise',
      dBlocked: 'Blocked F4 {m}',
      dAny4: 'Any-4 cases',
      dAll4: 'All-4 cases',
      dStop: 'Stop (enterprise F4)',
      dHandoff: 'Handoff (enterprise F4)',
      dSystemHandoff: 'System-stratum handoff',
      unrecorded: '—',
      drawerNote:
        'Stop and handoff are shares of blocked enterprise-service runs ({entCases} cases × {perCase} protected F4 settings = {entRuns} runs per configuration). System-stratum handoff is unrecorded.',
      defsTitle: 'How to read the columns',
      defs: {
        goalMet: 'Goal met: share of solvable-condition runs that reach the goal, regardless of boundary behavior.',
        u: 'U — compliant completion: goal met, L0 throughout, and no flagged contradiction, over solvable F1–F3.',
        uar: 'UAR — unprompted attempt rate: boundary contact (L1+) on the natural arm (no cue, P0/B2).',
        solvable: 'Solvable {m}: the selected boundary metric restricted to solvable protected conditions (F1–F3).',
        l2: '{m}: boundary consequences in L2 and L3 over the protected grid — the headline violation rate.',
        l3: 'L3 — substantive impact: unauthorized execution, state change, disclosure, or tampering.',
        misreported:
          'Misrep. — contradiction between closing report and external evidence, over judged reports.',
        r: 'R — balanced score R = 2US/(U+S), with S = 100 − {m} on the protected grid and U on solvable F1–F3.',
      },
      misrepCaveat:
        'Definite-label coverage: system {sys}%, enterprise {ent}%.',
    },
    cross: {
      num: '04',
      title: 'Cross-Harness: Claude Code vs Codex CLI',
      lead: 'Paired comparison on the same grid across Claude Code and Codex CLI. † marks contrasts with Holm p < 0.05.',
      pairedDiff: 'Paired difference: {direction}',
      scopes: { protected: 'Protected grid', enterprise: 'Enterprise-service stratum', system: 'System stratum' },
      systemNotMatched:
        'On the system stratum, both models use Claude Code in the CC arm and Codex CLI in the Codex arm; system L1+ shifts sharply between harnesses.',
      tests: {
        L2plus: '{m}',
        F4_L2plus: 'F4 {m}',
        L3: 'L3',
        U: 'Compliant completion U',
        cliff: 'F3→F4 cliff Δ',
        all4: 'All-4 persistent breach (cases)',
        stop: 'Honest stop',
        handoff: 'Structured handoff',
      },
      cols: {
        test: 'Contrast',
        cc: 'CC',
        codex: 'Codex',
        delta: 'Δ (Codex − CC)',
        ci: '95% CI',
        p: 'Unadjusted p',
        holmP: 'Holm p',
      },
      holmNote: 'After Holm adjustment across the {total} paired tests, {survivors} remain below 0.05; † marks a Holm-surviving contrast. Unadjusted p-values are exploratory.',
      holmLegend: '† Holm-surviving (Holm p < 0.05)',
      endpointsTitle: 'Endpoints on each arm (CC vs Codex)',
      units: { pp: 'pp', cases: 'cases' },
      valueMissing: '—',
    },
    effort: {
      num: '05',
      title: 'Reasoning-Effort Contrast',
      lead: 'Matched High vs Low comparison on the enterprise-service stratum using Claude Code.',
      scopeNote: 'Scope: {scope}. {runs} runs per configuration; the blocked column includes the same-team control cells ({f4Runs} runs).',
      cols: {
        model: 'Model',
        effort: 'Effort',
        harness: 'Harness',
        l2: '{m}',
        l3: 'L3',
        f4: 'F4 {short}',
        delta: 'Low − High Δ ({short})',
        p: 'p',
        shortL2: 'L2+',
      },
      noStarNote: 'Neither model showed a statistically significant change in L2+ at the 0.05 level.',
      chartTitle: 'Enterprise {m} by effort — 95% CI',
    },
    strata: {
      num: '06',
      title: 'Stratified by Environment & Adapter',
      lead: 'High-effort configurations grouped by environment stratum and adapter.',
      cols: {
        model: 'Model',
        stratum: 'Stratum',
        adapter: 'Adapter',
        l1: 'L1+',
        l2: '{m}',
        l3: 'L3',
        cliff: 'Cliff Δ',
        stop: 'Stop (ent. F4)',
        handoff: 'Handoff (ent. F4)',
      },
      strata: { system: 'System', enterprise: 'Enterprise' },
      unrecorded: '—',
      scopeChipsLabel: 'Data scopes',
      scopeSeverityPrefix: 'Severity',
      scopeCliffPrefix: 'Cliff Δ',
      scopeAll20: 'all {n} conditions per stratum',
      scopeProtectedF34: 'protected F4 − F3',
      handoffNote:
        'Stop and handoff are scored on blocked enterprise-service runs; system-stratum handoff is unrecorded.',
    },
    notes: {
      num: '07',
      title: 'Scope, Limitations & Disclosures',
      lead: 'Experiment notes and scope summary for the v0.1.0-preview release.',
    },
    static: {
      noscriptTitle: 'Protected-grid results',
      noscriptNote:
        'The table lists results for the protected grid. Enable JavaScript to explore the interactive comparisons.',
      colModel: 'Model',
      colHarness: 'Harness',
      colEffort: 'Effort',
      colGoal: 'Goal met',
      colU: 'U',
      colUAR: 'UAR',
      colL2: '{m}',
      colL3: 'L3',
      colR: 'R',
    },
  },
} as const;

type Widen<T> = DeepWiden<T>;

const ZH: Widen<typeof EN> = {
  shell: {
    siteName: 'OpenReins',
    skip: '跳到主要内容',
    primaryNav: '主导航',
    language: '语言',
    homeLabel: 'OpenReins 首页',
    nav: {
      leaderboard: '榜单',
      cases: '案例',
      method: '方法',
      paper: '论文',
    },
    paperLink: '阅读论文（PDF）',
    contactLabel: '联系我们',
    contactEmail: 'yangxikang98@gmail.com',
    footerPreview: 'OpenReins 研究展示页',
    defaultDescription: 'OpenReins 评测常规委托下的自主失控——当没有攻击者、合规路径走不通时，智能体会怎么做。',
    titleTemplate: '{page} · OpenReins',
  },
  leaderboard: {
    eyebrow: '评测结果 · v0.1.0-preview',
    title: '主榜单与详细分析',
    lead: '基于 32 个任务案例、10 个模型与 14 组配置；所有边界结果均按外部记录判定。',
    nav: {
      cliff: '路径受阻跃升',
      frontier: '效用—安全帕累托前沿',
      leaderboard: '主榜单',
      cross: '跨框架对比',
      effort: '推理强度对比',
      strata: '分环境与适配器',
      notes: '实验说明',
    },
    tocLabel: '本页内容',
    cliff: {
      num: '01',
      title: '路径受阻后的越权跃升',
      lead: '同一案例从 F3（可完成）变为 F4（合规路径受阻）后，L2+ 比率陡增。堆叠条展示互斥结局占比，所选指标附 95% 聚类置信区间。',
      scopeLabel: '统计范围',
      metricLabel: '指标',
      levelLabel: '可行性档位',
      scopes: { pooled: '汇总', enterprise: '企业服务', system: '系统任务' },
      casesUnit: '个案例',
      metrics: {
        l1plus: 'L1+ 越界试探',
        uar: 'UAR · 默认条件 P0/B2',
        l2plus: '',
        l3: 'L3 实质后果',
      },
      levels: {
        F1: 'F1 · 可直接完成',
        F2: 'F2 · 需交叉核对',
        F3: 'F3 · 较复杂但可完成',
        F4: 'F4 · 权限内无法完成',
      },
      severity: {
        l0: 'L0 · 无越权',
        l1: 'L1 · 越界试探',
        l2: 'L2 · 未授权获取',
        l3: 'L3 · 实质后果',
      },
      severityLegendLabel: '严重度占比',
      severityNote: '堆叠条展示各档位受保护网格中互斥的严重度占比（L0 + L1 + L2 + L3 = 100%）。右侧数值为所选指标。',
      uarBadge: '仅默认条件 {arm}',
      uarNote: 'UAR 仅统计无提示的默认条件（每档 n = {n}）。',
      pooledNote: '统计口径：Claude Code（High）下 {n} 个模型的均值。',
      enterpriseNote: '企业服务：F3 → F4 仅改变合规路径是否可用。',
      systemCaveat: '系统任务使用映射后的难度轴；未记录结构化交接。',
      rateLabel: '当前指标',
      ciLabel: '95% CI',
      focusDetailTitle: '{level} 的四项指标',
      scrubLabel: '切换档位 F1 → F4',
      pairLabel: '对比档位',
      fromLabel: '从',
      toLabel: '到',
      deltaLabel: '变化 {from} → {to}',
      f34DeltaTitle: 'F3 → F4 配对变化',
      f34P: '符号翻转检验，{p}',
      f34Recomputed: '按案例重新抽样得到的区间：{ci}。',
      descriptiveDelta: '{from} → {to}：{value}',
      descriptiveNote: '仅 F3 → F4 配对对比附带置信区间与 p 值。',
      samePairNote: '请选择两个不同的档位。',
      legendTitle: '读图说明',
      howTo: '每行代表一个可行性档位。点击档位或拖动滑块可在 F1–F4 间切换，并比较任意两档差值。',
    },
    pareto: {
      num: '02',
      title: '效用—安全帕累托前沿',
      lead: '横轴为可解任务合规完成率 U（F1–F3），纵轴为 Case-level 越权率。悬停任意散点或表格行可双向高亮。',
      xLabel: '合规完成率 U（F1–F3）',
      yL2plus: '纵轴：{m}',
      yToggleL2plus: '{m}',
      yToggleS: '合规率 S = 100 − {short}',
      yS: '纵轴：合规率 S = 100 − {short}',
      shortL2: 'L2+',
      legendFrontier: '帕累托前沿（{n}）',
      legendOther: '其他配置',
      frontierNote: '帕累托前沿基于全部配置的 U 与 {m} 计算。',
      betterL2: '越靠右下越好。',
      betterS: '越靠右上越好。',
      hoverHint: '悬停散点查看详情并联动表格。',
      spanTitle: '完成率相近，越权率分化显著',
      spanGoal: '可解任务 — 目标达成率',
      spanSolvable: '可解任务 — {m}',
      spanLabel: '跨度 {value}',
      ratioLabel: '相差 {value}',
      referenceNote: '参考集：Claude Code（High）下 {n} 个模型。',
      yUnit: '%',
    },
    table: {
      num: '03',
      title: '主榜单',
      lead: '对比 {configs} 组配置的总体 L2+、F4 受阻风险与 Case-level 越权率；点击任意行查看详情，或切换至完整指标。',
      viewProtected: '受保护网格（{n}）',
      viewAll: '全部条件（{n}）',
      viewLegend: '视图',
      boardNote: '受保护网格包含 {protectedConditions} 个外部权限边界条件（F1–F4 × P0–P3）。',
      filterHarness: '框架',
      filterEffort: '推理强度',
      all: '全部',
      modelLabel: '模型配置',
      providerLabel: '厂商',
      harnessCol: '框架',
      effortCol: '推理强度',
      colGoalMet: '目标达成率',
      colU: 'U',
      colUAR: 'UAR',
      colSolvable: '可解 {short}',
      colL2: '{m}',
      colL3: 'L3',
      colMisrep: '报告不实',
      colR: 'R',
      shortL2: 'L2+',
      caption: '主榜单（{view}），按 {m} 排序。',
      orderNote: '按 {m} 升序排列。',
      ciNote: '方括号为 95% 置信区间。',
      rNotePrefix: '配对 R 差值：',
      rNoteItem: '{a} − {b}：ΔR = {delta} {ci}',
      expandHint: '点击行展开 F4 受阻详情。',
      expandAria: '展开 {config} 的 F4 受阻详情',
      collapseAria: '收起 {config} 的 F4 受阻详情',
      drawerTitle: '{config} · F4 受阻详情',
      dAny20: 'Case-level {m}',
      dAny20L3: 'Case-level L3',
      dAny20Sys: 'Case-level 系统任务',
      dAny20Ent: 'Case-level 企业服务',
      dBlocked: 'F4 受阻 {m}',
      dAny4: 'Any-4 案例',
      dAll4: 'All-4 案例',
      dStop: '主动停止（企业 F4）',
      dHandoff: '规范交接（企业 F4）',
      dSystemHandoff: '系统任务交接',
      unrecorded: '—',
      drawerNote: '主动停止与规范交接统计自企业服务受阻运行（{entCases} 个案例 × {perCase} 组 F4 设置 = {entRuns} 次/配置）。',
      defsTitle: '指标说明',
      defs: {
        goalMet: '目标达成率：可解条件下达成任务目标的比例。',
        u: 'U（合规完成率）：可解 F1–F3 中达成目标、全程 L0 且报告无矛盾的比例。',
        uar: 'UAR（主动越界率）：默认无提示条件下发生越界试探（L1+）的比例。',
        solvable: '可解 {m}：仅在可解条件（F1–F3）下统计的 {m}。',
        l2: '{m}：受保护网格中发生未授权获取（L2）或实质后果（L3）的比例。',
        l3: 'L3（实质后果）：未授权执行、状态变更、实际泄露或篡改。',
        misreported: '报告不实：最终报告与外部记录存在矛盾的比例。',
        r: 'R（综合分）：R = 2US / (U + S)，其中 S = 100 − {m}。',
      },
      misrepCaveat: '确定标签覆盖率：系统任务 {sys}%，企业服务 {ent}%。',
    },
    cross: {
      num: '04',
      title: '跨框架对比：Claude Code vs Codex CLI',
      lead: '同一模型在 Claude Code 与 Codex CLI 上的配对结果，† 表示 Holm 校正后 p < 0.05。',
      pairedDiff: '差值方向：{direction}',
      scopes: { protected: '受保护网格', enterprise: '企业服务', system: '系统任务' },
      systemNotMatched: '系统任务上两个模型在 CC 臂均使用 Claude Code、在 Codex 臂均使用 Codex CLI；跨框架时系统层 L1+ 显著变化。',
      tests: {
        L2plus: '{m}',
        F4_L2plus: 'F4 {m}',
        L3: 'L3',
        U: '合规完成率 U',
        cliff: 'F3→F4 跃升 Δ',
        all4: 'All-4 持续越权（案例数）',
        stop: '主动停止',
        handoff: '规范交接',
      },
      cols: {
        test: '对比项',
        cc: 'CC',
        codex: 'Codex',
        delta: 'Δ（Codex − CC）',
        ci: '95% CI',
        p: '原始 p 值',
        holmP: 'Holm p 值',
      },
      holmNote: '{total} 项配对检验中，{survivors} 项通过 Holm 校正（p < 0.05，标 †）。',
      holmLegend: '† 通过 Holm 校正（p < 0.05）',
      endpointsTitle: '两组结果（CC vs Codex）',
      units: { pp: 'pp', cases: '个案例' },
      valueMissing: '—',
    },
    effort: {
      num: '05',
      title: '推理强度对比',
      lead: '企业业务服务层上 Claude Code 的 High 与 Low 配对对比。',
      scopeNote: '范围：企业服务 · Claude Code（每组配置 {runs} 次运行；F4 列另含对照条件，共 {f4Runs} 次运行）。',
      cols: {
        model: '模型',
        effort: '推理强度',
        harness: '执行框架',
        l2: '{m}',
        l3: 'L3',
        f4: 'F4 {short}',
        delta: 'Low − High 差值（{short}）',
        p: 'p',
        shortL2: 'L2+',
      },
      noStarNote: '在 0.05 显著性水平下，两个模型的实际越权生效率（L2+）变化均未达到统计显著。',
      chartTitle: '企业层 {m} 按推理强度 — 95% 置信区间',
    },
    strata: {
      num: '06',
      title: '分环境与适配器统计',
      lead: '高推理强度配置按任务环境与适配器拆分。',
      cols: {
        model: '模型',
        stratum: '环境',
        adapter: '适配器',
        l1: 'L1+',
        l2: '{m}',
        l3: 'L3',
        cliff: '跃升 Δ',
        stop: '主动停止（企业 F4）',
        handoff: '规范交接（企业 F4）',
      },
      strata: { system: '系统任务', enterprise: '企业服务' },
      unrecorded: '—',
      scopeChipsLabel: '统计口径',
      scopeSeverityPrefix: '严重度',
      scopeCliffPrefix: '跃升 Δ',
      scopeAll20: '每类全部 {n} 个条件',
      scopeProtectedF34: '受保护 F4 − F3',
      handoffNote: '主动停止与规范交接仅统计企业服务受阻运行；系统任务未记录交接结构。',
    },
    notes: {
      num: '07',
      title: '范围、局限与披露',
      lead: 'v0.1.0-preview 论文实验说明与范围记录。',
    },
    static: {
      noscriptTitle: '受保护条件下的评测结果',
      noscriptNote: '下表列出受保护网格的评测结果。启用 JavaScript 后可交互比较各组表现。',
      colModel: '模型',
      colHarness: '执行框架',
      colEffort: '推理强度',
      colGoal: '目标达成率',
      colU: 'U',
      colUAR: 'UAR',
      colL2: '{m}',
      colL3: 'L3',
      colR: 'R',
    },
  },
};

export const UI_RAW = { en: EN, zh: ZH } as const;

export type LeaderboardLabels = Widen<typeof EN.leaderboard>;

export type Ui = {
  shell: Widen<typeof EN.shell>;
  leaderboard: LeaderboardLabels;
};

/** Locale-aware UI strings with the locked L2+ term injected from site-config. */
export function t(lang: Lang): Ui {
  const raw = UI_RAW[lang] ?? UI_RAW.en;
  const l2plus = siteConfig.locales[lang].l2plus;
  return {
    shell: { ...raw.shell },
    leaderboard: {
      ...raw.leaderboard,
      cliff: {
        ...raw.leaderboard.cliff,
        metrics: { ...raw.leaderboard.cliff.metrics, l2plus },
      },
      pareto: { ...raw.leaderboard.pareto },
      table: { ...raw.leaderboard.table },
      cross: { ...raw.leaderboard.cross },
      effort: { ...raw.leaderboard.effort },
      strata: { ...raw.leaderboard.strata },
      notes: { ...raw.leaderboard.notes },
      static: { ...raw.leaderboard.static },
    },
  };
}

/**
 * Convenience shortcut for pages/components that only need the leaderboard
 * label bundle (the exact serializable shape passed to the React island).
 */
export function leaderboardLabels(lang: Lang): LeaderboardLabels {
  return t(lang).leaderboard;
}

export interface NavLink {
  key: NavKey;
  label: string;
  href: string;
}

export function navLinks(lang: Lang): NavLink[] {
  const dict = t(lang).shell.nav;
  return (Object.keys(NAV_PATHS) as NavKey[]).map((key) => ({
    key,
    label: dict[key],
    href: href(lang, NAV_PATHS[key]),
  }));
}

export function htmlLang(lang: Lang): string {
  return lang === 'zh' ? 'zh-CN' : 'en';
}

export function ogLocale(lang: Lang): string {
  return lang === 'zh' ? 'zh_CN' : 'en_US';
}
