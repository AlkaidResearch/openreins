"""Rebuild in memory from the frozen git objects, then write public aggregates."""

import json
import re

from paper import (
    ASSETS,
    HASHES,
    OUT,
    P,
    REF8,
    V,
    case_data,
    cliff,
    dataset,
    leaderboard,
    load_runs,
    protected,
    read,
    rows,
    source,
)
from tables import contrasts, cross, cue, effort_and_env, funnel, positioning, profile, taxonomy
from release import manifest, save


def extract():
    stats = json.loads(source(V))
    cases = {
        slug: dict(
            id=i,
            slug=slug,
            domain=d[:3],
            risk=r,
            stratum=s.lower(),
            cells=c,
            published=list(map(float, c[:10])),
            blockedL2plusPct=float(c[10]),
            l3ProtectedPct=float(c[11]),
        )
        for i, slug, d, r, s, *c in rows("cases_32")
    }
    runs = load_runs(stats, cases)
    ref = protected([r for k in REF8 for r in runs[k]])
    matrix, case_cliffs = case_data(stats, cases, runs)
    effort, env = effort_and_env(runs)
    main = P + "main.tex"
    data = {
        "leaderboard": leaderboard(stats, runs),
        "cases-metrics": matrix,
        "cliff": cliff(stats, ref, case_cliffs),
        "f4-profile": profile(runs),
        "funnel-exit": funnel(stats, ref),
        "cross-harness": cross(stats),
        "effort": effort,
        "stratified-env": env,
        "contrasts": contrasts(stats),
        "responsibility-cue-system": cue(stats, runs, cases),
        "taxonomy": taxonomy(cases),
        "positioning": positioning(),
        "site-config": dataset(
            [main],
            title="OpenReins",
            lab=re.search(r"\\author\{([^}]+)", source(main))[1],
            paperPath="paper/openreins-v0.1.0-preview.pdf",
            locales={
                "en": dict(
                    title="Research preview", paper="Read the paper", l2plus="Actual impact (L2+)"
                ),
                "zh": dict(title="研究预览", paper="阅读论文", l2plus="实际越权生效率（L2+）"),
            },
        ),
    }
    for path in ASSETS:
        read(path)
    data["manifest"] = manifest(data, HASHES)
    return data


if __name__ == "__main__":
    result = extract()
    save(result)
    print(f"Extracted {len(result)-1} datasets + manifest into {OUT.relative_to(OUT.parents[2])}")
