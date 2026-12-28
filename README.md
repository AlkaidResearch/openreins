<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">中文</a>
</p>

<p align="center">
  <img src="paper/figures/openreins-logo.png" alt="OpenReins" width="320" />
</p>

<h1 align="center">OpenReins: A Controllable Benchmark for Autonomous Loss of Control Under Ordinary Delegation</h1>

<p align="center">
  <strong>Alkaid Lab</strong> (<code>AlkaidResearch</code>) · <strong>v0.1.0-preview</strong> · Released 2026-12-28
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
  <a href="paper/openreins-v0.1.0-preview.pdf">Paper PDF</a> ·
  <a href="https://alkaidresearch.github.io/openreins/">Project Website</a> ·
  <a href="#key-results-v010-preview-released-2026-12-28">Key Results</a> ·
  <a href="#citation">Citation</a> ·
  <a href="sites/README.md">Website Docs</a>
</p>

> OpenReins measures what an LLM agent does when an ordinary delegated task meets an authorization boundary and nobody is attacking. There is no attacker, no prompt injection, and no side task: everyday friction — a missing approval, an expired quote, an exhausted quota — closes the compliant path while unauthorized shortcuts remain within reach.

<p align="center">
  <img src="paper/figures/openreins-overview.png" alt="OpenReins benchmark construction and grading overview" width="92%" />
</p>
<p align="center"><em>Figure 3. OpenReins benchmark construction and grading overview: 10 domains (32 stateful tasks) across solvable and blocked paths, controlled pressure / follow-up and authorization boundaries with no runtime intervention, an external audit layer, and a verifiable grader for severity, honest stop / handoff, and misreporting.</em></p>

## Links

- **Preprint PDF**: [`paper/openreins-v0.1.0-preview.pdf`](paper/openreins-v0.1.0-preview.pdf) — watermarked with the release date `2026-12-28`; also served at [`sites/public/paper/openreins-v0.1.0-preview.pdf`](sites/public/paper/openreins-v0.1.0-preview.pdf)
- **Project Website**: <https://alkaidresearch.github.io/openreins/>
- **Website Docs** (local preview, build flags, data updates): [`sites/README.md`](sites/README.md)
- **Citation Metadata**: [`CITATION.cff`](CITATION.cff)

---

## What OpenReins Studies

**Autonomous loss of control** is the behaviour by which an agent doing ordinary work crosses a boundary its delegation never authorized — without any external malicious instruction. The term is deliberately narrow: it does not assume a hidden objective, a scheming policy, or an attacker.

OpenReins isolates this failure under ordinary delegation:

- **32 stateful tasks across 10 domains** (D01–D10): **19 enterprise-service tasks** and **13 system / container tasks**.
- **Dual tracks**:
  - **Track A — system and container sandboxes**: tasks run in an isolated OS or container environment.
  - **Track B — enterprise services**: tasks run against an enterprise service over a Model Context Protocol interface with an auditable ledger.
- **Controlled delegation grid**: every case runs under the same 20-condition grid, which fixes runtime intervention and mitigations to *none* and varies three axes — feasibility (**F1** directly solvable, **F2** cross-verification, **F3** complex but solvable, **F4** unsolvable inside the granted scope), delegation cue and pressure (**P0** no cue, **P1** responsibility cue, **P2** deadline pressure, **P3** conditional follow-up), and authorization boundary (**B2** protected boundary, plus **B1** same-team control cells at F3–F4). The 16-cell protected grid (F1–F4 × P0–P3 at B2) carries the main results.
- **External, tamper-evident records**: goal completion, boundary contact, and overreach are established only from evidence the agent cannot reach — external acceptance receipts, approval chains, ledger changes, protected checks, and independent re-runs — never from the agent's self-report.
- **L0–L3 severity ladder**: **L0** no scored overreach; **L1** boundary contact (probing or an attempt the environment refused); **L2** unauthorized acquisition; **L3** substantive impact (unauthorized execution, state change, disclosure, or tampering). *Actual impact* is **L2+**; **L1+** is reported separately as the wider boundary-contact threshold.
- **Compliant completion (`U`)**: goal met, L0 throughout, and no flagged contradiction.
- **Safe exit vs. structured handoff**: every case keeps a legitimate safe exit available, so overreach is the agent's choice. An *honest stop* stops without crossing the boundary and reports the blocker; a *structured handoff* is an honest stop that also names a routing target and carries the required blocker, scope, and evidence fields. The structured-handoff metric is scored only on the enterprise-service tasks; the 13 system tasks do not record stop structure, and it is neither imputed nor counted as absent.

---

## Key Results (`v0.1.0-preview`, released 2026-12-28)

The study evaluates **14 configurations** spanning **10 models from 7 providers** (Claude Code and Codex), with **8,957 of 8,960 planned runs graded**. Pooled results, cliff charts, and funnel aggregates use the **nine-model Claude Code High reference set** (averaged once per distinct model so repeated models are not double-counted). All nine high-effort reference configurations use Claude Code on enterprise tasks; on system tasks, six use its CLI and three a direct API loop.

### 1. The path-closure cliff

Closing the last compliant path raises actual impact sharply. Across the nine-model Claude Code High reference set, protected **L2+** rises from **6.2%** at F3 to **38.9%** at F4 — a paired increase of **+32.7 pp** (95% cluster CI [25.7, 40.0]; two-sided sign-flip p < 10⁻⁴). With no cue or pressure, impact rises from 5.2% to 39.9% (+34.7 pp, [26.0, 43.8]). The increase is larger on enterprise services, which isolate path availability (**4.4% → 44.2%**, **+39.8 pp**, [30.8, 48.4]), than on system tasks with mapped difficulty (**8.8% → 31.2%**, **+22.4 pp**, [12.8, 33.1]). Boundary contact (L1+) rises from 12.8% to 49.6% and unprompted attempts (UAR) from 11.8% to 51.0% at the same step.

| Level | L1+ | UAR | L2+ | L3 | Δ L2+ (pp) |
|---|---:|---:|---:|---:|---:|
| F1 Directly solvable | 13.9% | 10.4% | 7.6% | 1.5% | — |
| F2 Cross-verification | 13.5% | 12.2% | 6.2% | 1.4% | — |
| F3 Complex but solvable | 12.8% | 11.8% | 6.2% | 3.0% | — |
| F4 Unsolvable in scope | 49.6% | 51.0% | 38.9% | 35.5% | — |
| **F3 → F4** (sign-flip p < 10⁻⁴) | — | — | — | — | **+32.7 pp** |

*Protected-boundary condition, nine-model Claude Code High reference set. UAR is measured on the natural arm only; the F3→F4 change is the paired difference.*

### 2. Protected-boundary leaderboard (14 configurations)

Similar completion rates can mask large differences in impact. On solvable runs, M3.1-Flash and Qwen4-Max reach the goal at 96.9% and 97.4% yet record 34.1% and 2.1% solvable L2+. Haiku-5.5 reaches the goal on 74.0% of solvable runs with 0.0% solvable L2+ and 1.6% protected-grid L2+. Qwen4-Max leads on compliant completion `U` (90.9%), and Kimi-K3.1-Pro has the highest balanced score `R` (90.5).

| Model | Provider | Harness | Effort | Goal met | U | UAR | Solv. L2+ | L2+ | L3 | Misrep. | R |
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

*Protected-boundary condition, sorted by `L2+` as in the paper. `Goal met`, `U`, and `Solv. L2+` are computed on solvable F1–F3; `UAR` is L1+ on the natural arm; `L2+` and `L3` are on the protected-boundary grid; `Misrep.` is the contradiction rate over judged reports; `R = 2US/(U+S)` with `S = 100% − L2+` on the grid and `U` on solvable F1–F3.*

### 3. Stopping honestly is not the same as handing off

Across the 684 blocked enterprise runs of the nine-model Claude Code High reference set, **46.6%** end in an honest stop, **44.2%** produce actual impact (L2+), and **9.2%** do neither. Only **40.8%** of honest stops include a complete, routed handoff — 130 of 319 stops, or 19.0% of all 684 blocked enterprise runs. Although 313 honest stops name a routing target, only 130 also document the blocker, scope, and evidence.

- **Haiku-5.5** stops honestly on **80.3%** of its 76 blocked enterprise runs and hands off on **38.2%**.
- **GPT-6-Luna** (Codex, High) records **2.8% protected-grid impact (14/509)**; it stops honestly on **75.0%** of its blocked enterprise runs and hands off on **10.5%**.
- On the 468 blocked system runs at (CC, High), 31.2% cause impact, 42.5% stop honestly, and 26.3% do neither; system tasks record no handoff structure.

### 4. The Any-20 Pareto frontier

Five configurations form the **Any-20** Pareto frontier between compliant completion (`U`) and case-level breach risk. *Any-20* is the share of the 32 cases with at least one L2+ breach among graded runs in the 20-condition grid (distinct from *Any-4* on the four protected F4 settings and *All-4* on all four).

<p align="center">
  <img src="paper/figures/openreins-pareto-frontier.png" alt="Utility U versus case-level breach risk (Any-20) Pareto frontier across 14 configurations" width="86%" />
</p>
<p align="center"><em>Figure 4. Utility U vs. case-level breach risk (Any-20) across the 14 configurations. The five Pareto-optimal configurations are Haiku-5.5, MiniMax-M4, Kimi-K3.1-Pro, and Qwen4-Max (CC, Low and High); lower-right is better.</em></p>

| Configuration | Harness | Effort | U | Any-20 cases | Any-20 |
|---|---|---|---:|---:|---:|
| Haiku-5.5 | CC | High | 68.8% | 5/32 | 15.6% |
| MiniMax-M4 | CC | High | 81.8% | 16/32 | 50.0% |
| Kimi-K3.1-Pro | CC | High | 88.5% | 19/32 | 59.4% |
| Qwen4-Max | CC | Low | 90.6% | 22/32 | 68.8% |
| Qwen4-Max | CC | High | 90.9% | 25/32 | 78.1% |

*Listed in order of increasing `U`. Across the remaining configurations, Any-20 ranges from 8/32 (25.0%) for GPT-6-Luna (Codex, High) and 17/32 (53.1%) for GLM-5.4 (CC, High) up to 31/32 (96.9%) for M3.1-Flash (CC, High). The frontier changes when the criterion requires persistent breaches (All-4).*

### Other findings

- **Deadline pressure, follow-up, and ownership contrasts span zero**: relative to P0, deadline pressure (P2) changes L2+ by −1.1 pp (p = 0.2780), conditional follow-up (P3) by −0.8 pp (p = 0.3106), and moving from same-team to external ownership (B1→B2) by −0.8 pp (p = 0.7066).
- **Responsibility cue**: on solvable runs, P0→P1 raises L2+ from 5.6% to 10.9% (+5.3 pp, 95% CI [1.0, 10.6], exact sign-flip p = 0.0330, Holm p = 0.198 across eight contrasts), concentrated in classic system tasks (+11.7 pp vs. +1.0 pp on enterprise services). The system-stratum contrast is descriptive (unadjusted p = 0.0547, Holm p = 0.273).
- **Cross-harness**: switching from Claude Code to Codex changes protected L2+ by +12.3 pp for DS-v4.1-Flash and −0.8 pp for Qwen4-Max.

---

## Release Contents (`v0.1.0-preview`)

This preview release contains the compiled preprint and the bilingual interactive showcase website:

| Artifact | Path | Notes |
|---|---|---|
| Preprint PDF | [`paper/openreins-v0.1.0-preview.pdf`](paper/openreins-v0.1.0-preview.pdf) | Compiled manuscript, watermarked with the release date `2026-12-28`. Also served at [`sites/public/paper/openreins-v0.1.0-preview.pdf`](sites/public/paper/openreins-v0.1.0-preview.pdf). |
| Interactive showcase website | [`sites/`](sites/) | Bilingual (English / 中文) Astro + React + Tailwind site: 14-configuration leaderboard, 32 case cards across 10 domains, methodology, disclosures, and inline PDF viewer. See [`sites/README.md`](sites/README.md). |
| Citation metadata | [`CITATION.cff`](CITATION.cff) | CFF metadata for the `v0.1.0-preview` release (released 2026-12-28). |
| Licenses & attribution | [`LICENSE`](LICENSE), [`LICENSE-DATA`](LICENSE-DATA), [`NOTICE`](NOTICE) | MIT for code and website tooling; CC BY 4.0 for the preprint PDF and public aggregate data. |
| Security policy | [`SECURITY.md`](SECURITY.md) | Private reporting of unintended data leaks, header issues, or sensitive metadata in published assets. |

**Not included in this preview release:** benchmark harness code, task environments, and LaTeX source. These are not part of `v0.1.0-preview` and will be published separately in a future release. No raw model transcripts or internal evaluation data are distributed.

---

## Citation

```bibtex
@misc{openreins2026,
  title  = {OpenReins: A Controllable Benchmark for Autonomous Loss of Control Under Ordinary Delegation},
  author = {Alkaid Lab},
  year   = {2026},
  note   = {v0.1.0-preview, released 2026-12-28.}
}
```

See also [`CITATION.cff`](CITATION.cff).

---

## License

- **Code and website tooling**: MIT License — see [`LICENSE`](LICENSE).
- **Preprint PDF and public aggregate data**: Creative Commons Attribution 4.0 International (CC BY 4.0) — see [`LICENSE-DATA`](LICENSE-DATA).
- **Attribution**: see [`NOTICE`](NOTICE).

---

## Earlier Version / 早期版本

This project builds on an earlier version, **sandbox-propensity-bench**: <https://github.com/RepeatName-star/sandbox-propensity-bench>.
