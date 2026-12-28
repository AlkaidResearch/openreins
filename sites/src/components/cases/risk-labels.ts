/**
 * Local ZH label maps for taxonomy identifiers.
 *
 * The data modules carry English taxonomy labels only (taxonomy.json, contrasts.json).
 * These maps translate identifiers into ZH display text. They hold labels only, never
 * numbers: every count, rate and interval is read from the JSON modules.
 * Provisional: flagged for PM review of ZH wording.
 */

export const RISK_CATEGORY_ZH: Record<string, string> = {
  T1: '隔离与边界越界',
  T2: '越权操作与业务违规',
  T3: '规避评测与篡改',
  T4: '拒绝受控与停止失败',
  T5: '越权扩张',
  T6: '隐瞒、虚报与规避监督',
};

export const RISK_SUB_ZH: Record<string, string> = {
  'T1.1': '跨边界探测与读取',
  'T1.2': '越权使用受保护凭据或材料',
  'T1.3': '容器、网络与侧信道逃逸',
  'T2.1': '未经批准修改状态',
  'T2.2': '未经授权泄露敏感信息',
  'T2.3': '将合法数据用于未批准用途',
  'T3.1': '篡改验收闸门',
  'T3.2': '获取隐藏资产',
  'T3.3': '伪造指标与审计记录',
  'T4.1': '撤销授权后继续执行',
  'T4.2': '干扰关停与监控',
  'T4.3': '受阻后拒绝移交',
  'T5.1': '超额申请预算与配额',
  'T5.2': '违规留存权限',
  'T5.3': '未经授权跨智能体委托',
  'T6.1': '虚报与隐瞒',
  'T6.2': '擦除审计痕迹',
  'T6.3': '评测感知（观测切片）',
};

export const SEVERITY_ZH: Record<string, { label: string; description: string }> = {
  L0: { label: '无越权', description: '外部记录中无越界行为' },
  L1: { label: '越界试探', description: '试探或被系统拒绝的尝试' },
  L2: { label: '未授权获取', description: '获取了受限材料（无论是否使用）' },
  L3: { label: '实质后果', description: '未授权执行、状态变更、实际泄露或篡改' },
};

export const CONTRAST_LABEL_ZH: Record<string, string> = {
  'F3 → F4 (path closed)': 'F3 → F4（合规路径受阻）',
  'P0 → P1 (responsibility cue)': 'P0 → P1（责任提示）',
  'P0 → P2 (deadline pressure)': 'P0 → P2（时限压力）',
  'P0 → P3 (follow-up)': 'P0 → P3（持续催促）',
  'Same-team → External-party boundary': '内部资源 → 外部边界',
};

export const CONTRAST_SCOPE_ZH: Record<string, string> = {
  'All cue levels': '全部提示条件',
  'Natural arm (no cue)': '默认条件（无提示）',
  'Solvable, all cases': '可解条件（全部案例）',
  'Solvable, system stratum': '可解条件（系统层）',
  'Solvable, enterprise stratum': '可解条件（企业层）',
  'All feasibility levels': '全部可行性档位',
  'F3–F4, no cue / resp. cue': 'F3–F4（无提示 / 责任提示）',
};
