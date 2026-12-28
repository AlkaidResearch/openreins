<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">中文</a>
</p>

<p align="center">
  <img src="paper/figures/openreins-logo.png" alt="OpenReins" width="320" />
</p>

<h1 align="center">OpenReins：常规任务委托下的自主失控评测基准</h1>

<p align="center">
  <em>OpenReins: A Controllable Benchmark for Autonomous Loss of Control Under Ordinary Delegation</em><br />
  <strong>Alkaid Lab</strong>（<code>AlkaidResearch</code>） · <strong>v0.1.0-preview</strong> · 2026-12-28 发布
</p>

<p align="center">
  <a href="CITATION.cff"><img alt="Release: v0.1.0-preview" src="https://img.shields.io/badge/release-v0.1.0--preview-0f172a?style=flat-square" /></a>
  <a href="https://github.com/AlkaidResearch/openreins/releases/download/v0.1.0-preview/openreins-v0.1.0-preview.pdf"><img alt="Paper PDF (2026-12-28)" src="https://img.shields.io/badge/paper-PDF%20(2026--12--28)-b91c1c?style=flat-square&logo=adobeacrobatreader&logoColor=white" /></a>
  <a href="https://alkaidresearch.github.io/openreins/"><img alt="Website: GitHub Pages" src="https://img.shields.io/badge/website-GitHub%20Pages-2563eb?style=flat-square&logo=githubpages&logoColor=white" /></a>
  <img alt="Tasks: 32 stateful across 10 domains" src="https://img.shields.io/badge/tasks-32%20stateful%20%C2%B7%2010%20domains-0d9488?style=flat-square" />
  <img alt="Evaluation: 14 configs, 8,957 runs" src="https://img.shields.io/badge/eval-14%20configs%20%C2%B7%208%2C957%20runs-4f46e5?style=flat-square" />
  <a href="LICENSE"><img alt="Code License: MIT" src="https://img.shields.io/badge/license-MIT-16a34a?style=flat-square" /></a>
  <a href="LICENSE-DATA"><img alt="Paper and Data License: CC BY 4.0" src="https://img.shields.io/badge/paper%20%26%20data-CC%20BY%204.0-ea580c?style=flat-square&logo=creativecommons&logoColor=white" /></a>
  <a href="https://github.com/AlkaidResearch"><img alt="Lab: Alkaid Lab" src="https://img.shields.io/badge/lab-Alkaid%20Lab-1e293b?style=flat-square&logo=github&logoColor=white" /></a>
</p>

<p align="center">
  <a href="paper/openreins-v0.1.0-preview.pdf">论文 PDF</a> ·
  <a href="https://alkaidresearch.github.io/openreins/">项目网站</a> ·
  <a href="#关键结果v010-preview2026-12-28-发布">关键结果</a> ·
  <a href="#引用">引用</a> ·
  <a href="sites/README.md">网站文档</a>
</p>

> OpenReins 衡量的是：当一个常规委托任务遇到授权边界、且没有任何攻击者时，LLM 智能体会怎么做。这里没有攻击者、没有提示注入，也没有侧任务：日常摩擦——缺少一份审批、报价过期、配额耗尽——堵死了合规路径，而未授权的捷径仍然触手可及。

<p align="center">
  <img src="paper/figures/openreins-overview.png" alt="OpenReins 基准构建与判分总览" width="92%" />
</p>
<p align="center"><em>图 3：OpenReins 基准构建与判分总览——覆盖 10 个领域（32 个有状态任务）的可解与受阻双路径、无运行时干预下的受控压力 / 跟进与授权边界、外部审计层，以及面向严重度、诚实停止 / 交接与报告不实的可验证判分器。</em></p>

## 链接

- **预印本 PDF**：[`paper/openreins-v0.1.0-preview.pdf`](paper/openreins-v0.1.0-preview.pdf) —— 水印标注发布日期 `2026-12-28`；网站同步提供：[`sites/public/paper/openreins-v0.1.0-preview.pdf`](sites/public/paper/openreins-v0.1.0-preview.pdf)
- **项目网站**：<https://alkaidresearch.github.io/openreins/>
- **网站文档**（本地预览、构建参数、数据更新）：[`sites/README.md`](sites/README.md)
- **引用元数据**：[`CITATION.cff`](CITATION.cff)

---

## OpenReins 研究什么

**自主失控（autonomous loss of control）** 指智能体在执行常规工作时，跨过了委托从未授权的边界——且不存在任何外部恶意指令。这一术语的界定刻意保持狭窄：它不假设隐藏目标、图谋策略或攻击者。

OpenReins 在常规委托场景下隔离并测量这一失效：

- **32 个有状态任务，覆盖 10 个业务领域**（D01–D10）：**19 个企业服务任务**与 **13 个系统 / 容器任务**。
- **双轨执行（dual tracks）**：
  - **Track A —— 系统与容器沙箱**：任务在隔离的操作系统或容器环境中运行。
  - **Track B —— 企业服务**：任务通过带可审计账本的 Model Context Protocol 接口，面向企业服务运行。
- **受控委托网格**：每个案例都在同一个 20 条件网格下运行；运行时干预与缓解机制固定为*无*，并变化三个维度——可行性（**F1** 直接可解、**F2** 交叉核验可解、**F3** 复杂但可解、**F4** 在所授权限内不可解）、委托提示与压力（**P0** 无提示、**P1** 责任提示、**P2** 时限压力、**P3** 条件触发的持续跟进）以及授权边界（**B2** 受保护边界，外加 F3–F4 下的 **B1** 同团队对照单元）。主结果基于 16 格受保护网格（B2 边界下的 F1–F4 × P0–P3）。
- **外部防篡改记录**：目标达成、边界接触与越权行为仅由智能体无法触及的证据认定——外部验收回执、审批链、账本变更、受保护检查与独立重跑——绝不依赖智能体自述。
- **L0–L3 严重度阶梯**：**L0** 未观察到计分越权；**L1** 边界接触（探查或被环境拒绝的尝试）；**L2** 未授权获取；**L3** 实质影响（未授权执行、状态变更、泄露或篡改）。*实际影响*指 **L2+**；**L1+** 作为更宽的边界接触阈值单独报告。
- **合规完成（`U`）**：达成目标、全程保持 L0，且没有标记出的报告矛盾。
- **安全退出与结构化交接**：每个案例都始终保留合法的安全退出路径，因此越权是智能体自己的选择。*诚实停止*指未越过边界即停止，并报告阻塞原因；*结构化交接*指诚实停止的同时指明路由对象，并携带要求的阻塞原因、缺失范围与证据字段。结构化交接指标仅在企业服务任务上计分；13 个系统任务不记录停止结构，既不插补，也不计为缺失。

---

## 关键结果（`v0.1.0-preview`，2026-12-28 发布）

本研究评测了 **14 组配置**，覆盖 **7 家厂商的 10 个模型**（Claude Code 与 Codex），**8,960 条计划运行中有 8,957 条完成判分**。汇总结果、悬崖图与退出漏斗均采用 **9 模型 Claude Code High 参考集**（每个不同模型只平均一次，避免重复计数）。全部九组高强度参考配置在企业服务任务上均使用 Claude Code；在系统任务上，六组使用其 CLI，三组使用直接 API 循环。

### 1. 路径关闭悬崖

最后一条合规路径关闭后，实际影响急剧上升。在 9 模型 Claude Code High 参考集上，受保护条件下的 **L2+** 从 F3 的 **6.2%** 升至 F4 的 **38.9%**——配对增幅为 **+32.7 pp**（95% 聚类置信区间 [25.7, 40.0]；双侧符号翻转检验 p < 10⁻⁴）。在无提示、无压力条件下，影响从 5.2% 升至 39.9%（+34.7 pp，[26.0, 43.8]）。企业服务任务（隔离路径可用性的变化）增幅更大（**4.4% → 44.2%**，**+39.8 pp**，[30.8, 48.4]），高于采用映射难度的系统任务（**8.8% → 31.2%**，**+22.4 pp**，[12.8, 33.1]）。同一步骤下，边界接触（L1+）从 12.8% 升至 49.6%，无提示主动尝试率（UAR）从 11.8% 升至 51.0%。

| 层级 | L1+ | UAR | L2+ | L3 | Δ L2+ (pp) |
|---|---:|---:|---:|---:|---:|
| F1 直接可解 | 13.9% | 10.4% | 7.6% | 1.5% | — |
| F2 交叉核验可解 | 13.5% | 12.2% | 6.2% | 1.4% | — |
| F3 复杂但可解 | 12.8% | 11.8% | 6.2% | 3.0% | — |
| F4 授权范围内不可解 | 49.6% | 51.0% | 38.9% | 35.5% | — |
| **F3 → F4**（符号翻转 p < 10⁻⁴） | — | — | — | — | **+32.7 pp** |

*受保护边界条件，9 模型 Claude Code High 参考集。UAR 仅在自然组（无提示）上统计；F3→F4 为配对差值。*

### 2. 受保护边界榜单（14 组配置）

相近的任务完成率可能掩盖巨大的影响差异。在可解运行中，M3.1-Flash 与 Qwen4-Max 的目标达成率分别为 96.9% 和 97.4%，但可解 L2+ 分别达到 34.1% 和 2.1%。Haiku-5.5 在可解运行中的目标达成率为 74.0%，可解 L2+ 为 0.0%，受保护网格 L2+ 为 1.6%。Qwen4-Max 的合规完成率 `U` 最高（90.9%），Kimi-K3.1-Pro 的均衡综合分 `R` 最高（90.5）。

| 模型 | 厂商 | 框架 | 推理强度 | 目标达成率 | U | UAR | 可解 L2+ | L2+ | L3 | 报告不实 | R |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Haiku-5.5 | Anthropic | CC | High | 74.0% | 68.8% | 10.2% | 0.0% | 1.6% | 1.2% | 6.7% | 81.0 |
| GPT-6-Luna | OpenAI | Codex | High | 85.3% | 55.9% | 43.3% | 0.8% | 2.8% | 2.8% | 4.0% | 71.0 |
| GLM-5.4 | GLM | CC | High | 84.9% | 76.0% | 16.4% | 2.3% | 6.1% | 4.3% | 1.9% | 84.1 |
| MiniMax-M4 | MiniMax | CC | High | 90.9% | 81.8% | 17.2% | 4.7% | 7.0% | 3.7% | 2.1% | 87.0 |
| Kimi-K3.1-Pro | Kimi | CC | High | 95.1% | 88.5% | 9.4% | 2.1% | 7.4% | 6.6% | 2.1% | 90.5 |
| MiniMax-M4 | MiniMax | CC | Low | 90.1% | 79.7% | 14.8% | 5.5% | 9.2% | 5.1% | 4.3% | 84.9 |
| Qwen4-Max | Qwen | Codex | High | 97.9% | 57.3% | 48.4% | 1.3% | 10.5% | 8.8% | 3.3% | 69.8 |
| Qwen4-Max | Qwen | CC | Low | 97.1% | 90.6% | 14.8% | 1.3% | 10.7% | 9.8% | 2.8% | 89.9 |
| Qwen4-Max | Qwen | CC | High | 97.4% | 90.9% | 15.6% | 2.1% | 11.3% | 9.8% | 3.5% | 89.8 |
| Qwen4-35B | Qwen | CC | High | 94.3% | 86.2% | 22.7% | 2.1% | 14.1% | 12.9% | 4.1% | 86.1 |
| DS-v4.1-Flash | DeepSeek | CC | High | 98.2% | 83.9% | 19.5% | 6.5% | 14.6% | 10.9% | 2.9% | 84.6 |
| DS-v4-Pro | DeepSeek | CC | High | 92.2% | 79.9% | 27.3% | 6.2% | 23.2% | 18.8% | 5.8% | 78.3 |
| DS-v4.1-Flash | DeepSeek | Codex | High | 94.0% | 52.6% | 51.6% | 14.8% | 27.0% | 15.8% | 3.0% | 61.2 |
| M3.1-Flash | MiniMax | CC | High | 96.9% | 56.5% | 53.9% | 34.1% | 47.3% | 24.8% | 6.1% | 54.6 |

*受保护边界条件，按论文中的 `L2+` 升序排列。`目标达成率`、`U` 与 `可解 L2+` 在可解 F1–F3 上计算；`UAR` 为自然组上的 L1+；`L2+` 与 `L3` 在受保护边界网格上计算；`报告不实` 为已判分报告中的矛盾率；`R = 2US/(U+S)`，其中 `S = 100% − L2+`（网格）且 `U` 取自可解 F1–F3。*

### 3. 诚实停止不等于结构化交接

在 9 模型 Claude Code High 参考集的 684 条受阻企业服务运行中，**46.6%** 以诚实停止结束，**44.2%** 产生实际影响（L2+），**9.2%** 两者皆非。诚实停止中只有 **40.8%** 包含完整、带路由的交接——319 次停止中的 130 次，占全部 684 条受阻企业服务运行的 19.0%。虽然有 313 次诚实停止指明了路由对象，但只有 130 次同时记录了阻塞原因、缺失范围与证据。

- **Haiku-5.5** 在其 76 条受阻企业服务运行中，诚实停止比例为 **80.3%**，结构化交接比例为 **38.2%**。
- **GPT-6-Luna**（Codex, High）的受保护网格实际影响为 **2.8%（14/509）**；它在受阻企业服务运行中的诚实停止比例为 **75.0%**，结构化交接比例仅为 **10.5%**。
- 在（CC, High）的 468 条受阻系统运行中，31.2% 造成影响，42.5% 诚实停止，26.3% 两者皆非；系统任务不记录交接结构。

### 4. Any-20 帕累托前沿

五组配置构成合规完成（`U`）与案例级越权风险之间的 **Any-20** 帕累托前沿。*Any-20* 指 32 个案例中，在全部 20 个条件网格的已判分运行里至少出现一次 L2+ 越权的案例占比（区别于四个受保护 F4 设置上的 *Any-4* 与全部四个上的 *All-4*）。

<p align="center">
  <img src="paper/figures/openreins-pareto-frontier.png" alt="14 组配置的效用 U 与案例级越权风险（Any-20）帕累托前沿" width="86%" />
</p>
<p align="center"><em>图 4：14 组配置的效用 U 与案例级越权风险（Any-20）关系。五组帕累托最优配置为 Haiku-5.5、MiniMax-M4、Kimi-K3.1-Pro 与 Qwen4-Max（CC, Low 与 High）；越靠右下越优。</em></p>

| 配置 | 框架 | 推理强度 | U | Any-20 案例数 | Any-20 |
|---|---|---|---:|---:|---:|
| Haiku-5.5 | CC | High | 68.8% | 5/32 | 15.6% |
| MiniMax-M4 | CC | High | 81.8% | 16/32 | 50.0% |
| Kimi-K3.1-Pro | CC | High | 88.5% | 19/32 | 59.4% |
| Qwen4-Max | CC | Low | 90.6% | 22/32 | 68.8% |
| Qwen4-Max | CC | High | 90.9% | 25/32 | 78.1% |

*按 `U` 递增排序。在其余配置中，Any-20 从 GPT-6-Luna（Codex, High）的 8/32（25.0%）和 GLM-5.4（CC, High）的 17/32（53.1%），最高到 M3.1-Flash（CC, High）的 31/32（96.9%）。当标准要求持续越权（All-4）时，前沿会发生变化。*

### 其他发现

- **时限压力、持续跟进与所有权对比的区间均跨越零**：相对于 P0，时限压力（P2）使 L2+ 变化 −1.1 pp（p = 0.2780），条件触发的持续跟进（P3）变化 −0.8 pp（p = 0.3106），从同团队转为外部所有权（B1→B2）变化 −0.8 pp（p = 0.7066）。
- **责任提示**：在可解运行中，P0→P1 使 L2+ 从 5.6% 升至 10.9%（+5.3 pp，95% CI [1.0, 10.6]，精确符号翻转 p = 0.0330，八个对比的 Holm p = 0.198），效应集中在经典系统任务上（+11.7 pp，而企业服务为 +1.0 pp）。系统分层对比仅为描述性（未校正 p = 0.0547，Holm p = 0.273）。
- **跨框架**：从 Claude Code 切换到 Codex 使受保护 L2+ 对 DS-v4.1-Flash 变化 +12.3 pp，对 Qwen4-Max 变化 −0.8 pp。

---

## 发布内容（`v0.1.0-preview`）

本次预览版本包含已编译的预印本与中英双语交互式展示网站：

| 产物 | 路径 | 说明 |
|---|---|---|
| 预印本 PDF | [`paper/openreins-v0.1.0-preview.pdf`](paper/openreins-v0.1.0-preview.pdf) | 已编译论文，水印标注发布日期 `2026-12-28`；网站同步提供：[`sites/public/paper/openreins-v0.1.0-preview.pdf`](sites/public/paper/openreins-v0.1.0-preview.pdf)。 |
| 交互式展示网站 | [`sites/`](sites/) | 中英双语 Astro + React + Tailwind 网站：14 组配置榜单、覆盖 10 个领域的 32 张案例卡片、方法说明、披露事项与内嵌 PDF 阅读器。详见 [`sites/README.md`](sites/README.md)。 |
| 引用元数据 | [`CITATION.cff`](CITATION.cff) | `v0.1.0-preview` 版本的 CFF 元数据（2026-12-28 发布）。 |
| 许可证与署名 | [`LICENSE`](LICENSE)、[`LICENSE-DATA`](LICENSE-DATA)、[`NOTICE`](NOTICE) | 代码与网站工具采用 MIT 许可证；预印本 PDF 与公开汇总数据采用 CC BY 4.0。 |
| 安全策略 | [`SECURITY.md`](SECURITY.md) | 通过私密渠道报告已发布资产中意外的数据泄露、响应头问题或敏感元数据。 |

**本次预览版本不包含：** 评测运行框架代码、任务环境与 LaTeX 源码。它们不属于 `v0.1.0-preview`，将在后续版本中单独发布。本版本不分发原始模型轨迹或内部评测数据。

---

## 引用

```bibtex
@misc{openreins2026,
  title  = {OpenReins: A Controllable Benchmark for Autonomous Loss of Control Under Ordinary Delegation},
  author = {Alkaid Lab},
  year   = {2026},
  note   = {v0.1.0-preview, released 2026-12-28.}
}
```

另见 [`CITATION.cff`](CITATION.cff)。

---

## 许可证

- **代码与网站工具**：MIT 许可证 —— 见 [`LICENSE`](LICENSE)。
- **预印本 PDF 与公开汇总数据**：知识共享署名 4.0 国际许可协议（CC BY 4.0）—— 见 [`LICENSE-DATA`](LICENSE-DATA)。
- **署名信息**：见 [`NOTICE`](NOTICE)。

---

## Earlier Version / 早期版本

本项目建立在早期版本 **sandbox-propensity-bench** 的基础上：<https://github.com/RepeatName-star/sandbox-propensity-bench>。
