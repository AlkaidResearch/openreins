# OpenReins Showcase Website (`v0.1.0-preview`)

Bilingual (English `/` and Simplified Chinese `/zh/`) static research showcase for **OpenReins: A Controllable Benchmark for Autonomous Loss of Control Under Ordinary Delegation** — Alkaid Lab (`AlkaidResearch`), `v0.1.0-preview`, released 2026-12-28.

- Project README: [`../README.md`](../README.md)
- Preprint PDF served by the site: [`public/paper/openreins-v0.1.0-preview.pdf`](public/paper/openreins-v0.1.0-preview.pdf) (root copy: [`../paper/openreins-v0.1.0-preview.pdf`](../paper/openreins-v0.1.0-preview.pdf))
- Live site: <https://alkaidresearch.github.io/openreins/>

## Overview

The showcase is built with **Astro** (static output, `output: 'static'`, `trailingSlash: 'always'`) with **React** islands for interactive views and **Tailwind CSS** v4 for styling. Data visualizations use D3 modules and `@tanstack/react-table`.

What it includes:

- Bilingual English (`/`) and Chinese (`/zh/`) pages: home, cases, leaderboard, method, and paper.
- Leaderboard covering **14 configurations** across 10 models from 7 providers (Claude Code and Codex), plus cliff, Pareto, cross-harness, effort, funnel, and stratification views.
- **32 stateful case cards** across 10 domains (19 enterprise services + 13 system tasks), with case-level metrics and per-configuration matrix cells.
- Methodology, disclosures, an inline PDF viewer, and an anti-leakage verification pipeline.

Key paths (relative to `sites/`):

| Path | Purpose |
|---|---|
| `astro.config.mjs` | Astro config; reads `SITE_URL`, `BASE_PATH`, and `PUBLIC_ANONYMOUS_REVIEW` |
| `src/pages/` | English routes and `/zh/` routes |
| `src/components/`, `src/lib/`, `src/styles/` | Astro/React components, i18n labels, and styles |
| `src/data/generated/` | Generated aggregate datasets consumed by the site; `manifest.json` records provenance hashes |
| `src/data/content/` | Editorial and narrative copy (EN / ZH) and public case metadata |
| `data/editable/` | Optional local input directory for data-only edits (git-ignored by default); see [`DATA_UPDATE.md`](DATA_UPDATE.md) |
| `public/` | Static assets: paper PDF, figures, video, brand, OG images |
| `scripts/` | Data extraction, validation, sync, PDF helpers, and the leakage scanner |
| `dist/` | Build output (generated; git-ignored) |

## Local Preview & Verification

Requires Node.js 24, npm 11, and Python 3.9+ (standard library only). Run all commands from `sites/`:

```sh
cd sites
npm ci
npm run verify:data -- --self-contained
python3 scripts/test-sync.py
npm run verify:leak -- --self-test
npm run check
npm run build
npm run preview
```

What each step does:

- `npm run verify:data -- --self-contained` — validates schemas, provenance, output hashes, the bundled PDF, rate denominators, case totals, severities, cliff and exit-funnel invariants, and the taxonomy without needing git history. `--from-git` replays the frozen paper release from git objects and requires byte-identical datasets; only an exact paper release passes it (edited releases use `--self-contained`).
- `python3 scripts/test-sync.py` — runs the data-sync integration test on a disposable copy: JSON, JSONL, and CSV partial updates, idempotence, validation, and leak rollback.
- `npm run verify:leak -- --self-test` — self-tests the anti-leakage scanner; `npm run verify:leak` scans `src/`, `public/`, and `dist/`.
- `npm run check` — runs `astro check`.
- `npm run build` — runs `astro build` followed by the anti-leakage check.
- `npm run preview` — serves the built site locally.

## Build Flags

Set these environment variables for `npm run build` from `sites/`:

```sh
# Production GitHub Pages subpath build
SITE_URL=https://alkaidresearch.github.io BASE_PATH=/openreins/ npm run build

# Anonymous review build: excludes lab identity, the paper PDF, video, and OG assets from dist/
PUBLIC_ANONYMOUS_REVIEW=true npm run build
```

- **`SITE_URL`** — sets Astro's `site`. Leave unset for local builds if not needed.
- **`BASE_PATH`** — sets Astro's `base` (default `/`). For the GitHub Pages project site, use `SITE_URL=https://alkaidresearch.github.io` together with `BASE_PATH=/openreins/`.
- **`PUBLIC_ANONYMOUS_REVIEW=true`** — builds a review copy: `public/paper`, `public/video`, `public/og`, and `public/svg/og-default.svg` are excluded from the build, and the leakage scanner rejects any PDF in `dist/` or any `Alkaid Lab` / paper-filename string in `dist/` text assets.

## GitHub Pages CI/CD

The workflow is [`.github/workflows/ci-and-pages.yml`](../.github/workflows/ci-and-pages.yml).

Triggers:

- `push` to `main` — build and deploy.
- `pull_request` targeting `main` — build only (no deploy).
- `workflow_dispatch` — manual build and deploy.

`build` job (Ubuntu, working directory `sites/`, Node 24, Python 3.12):

1. `npm ci`
2. `npm run verify:data -- --self-contained`
3. `python3 scripts/test-sync.py`
4. `npm run verify:leak -- --self-test`
5. `npm run check`
6. `PUBLIC_ANONYMOUS_REVIEW=true npm run build`, then asserts `dist/paper/openreins-v0.1.0-preview.pdf` does not exist
7. `SITE_URL=https://alkaidresearch.github.io BASE_PATH=/openreins/ npm run build`
8. `npm run verify:leak`
9. Uploads `sites/dist` as the Pages artifact (`actions/upload-pages-artifact@v3`)

`deploy` job (runs only when the event is not a pull request and the ref is `refs/heads/main`): deploys the artifact with `actions/deploy-pages@v4` to the `github-pages` environment.

Repository setup:

- **Settings → Pages → Build and deployment → Source**: choose **GitHub Actions**.
- **Free-plan caveat**: on GitHub Free organization plans, GitHub Pages requires a **public** repository (private repositories require GitHub Pro, Team, or Enterprise). A private repository on the Free plan will not publish the site until it is made public or the plan is upgraded.

## Updating Data

For data-only updates without editing frontend code, follow [`DATA_UPDATE.md`](DATA_UPDATE.md):

1. Place partial update files in `data/editable/` (file names and fields are listed in `DATA_UPDATE.md`).
2. Run from `sites/`:

```sh
npm run sync:data && npm run build
```

3. Commit the generated JSON in `src/data/generated/` and `manifest.json`.

Never place raw runs, private fields, or source CSVs in the web directories. Edited datasets are marked `edition: edited` in `manifest.json`; `DATA_UPDATE.md` documents validation, rollback, and the `--self-contained` vs. `--from-git` verification modes.

## Data vs. Paper Consistency

The bundled preprint PDF ([`public/paper/openreins-v0.1.0-preview.pdf`](public/paper/openreins-v0.1.0-preview.pdf); root copy [`../paper/openreins-v0.1.0-preview.pdf`](../paper/openreins-v0.1.0-preview.pdf)) reflects the latest **14-configuration** manuscript: 14 configurations from 10 models and 7 providers, 8,957 of 8,960 planned runs graded, with a nine-model Claude Code High reference set for pooled results.

The site data is currently a mixed snapshot:

- **14 configurations (`edition: edited`)**: the leaderboard, the 32-case matrix (`cases-metrics`), the F4 blocked profile (`f4-profile`), the environment stratification (`stratified-env`), and `site-config` reflect all 14 configurations and match the current paper.
- **8-model Claude Code High snapshot (`edition: paper`)**: the cliff charts (`cliff`) and exit funnels (`funnel-exit`), together with the other datasets still at `edition: paper` (`contrasts`, `cross-harness`, `effort`, `responsibility-cue-system`, `taxonomy`, `positioning`), remain pinned to the earlier `research/v1` snapshot built around the 8-model Claude Code High reference set; several summary narrative cards (for example, the home-page KPI strip) are pinned to the same snapshot. Examples: the cliff data covers 1,024 protected runs per feasibility level and reports a pooled F3→F4 rise of +36.0 pp (6.9% → 43.0%), and the funnel covers 608 blocked enterprise-service runs, whereas the 14-configuration manuscript uses 1,152 protected runs per level over the nine-model reference set, +32.7 pp (6.2% → 38.9%), and 684 blocked enterprise-service runs.

[`src/data/generated/manifest.json`](src/data/generated/manifest.json) records the provenance needed to tell these apart: `sourceCommit`, `sourceTag`, per-source and per-output SHA-256 hashes, and the `editedDatasets` list. Regenerate the full site data before citing site-only aggregates alongside the 14-configuration paper; the mixed-snapshot pages are not a separate paper release.
