"""Frozen-source IO and conversion to the public data contract."""

import csv
import hashlib
import io
import json
import re
import subprocess
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path

from bootstrap import B, SEED, interval, sign_flip

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/data/generated"
REF = "2776233bb2c874c1ea5c5195d0c832beca2c8410"
TAG = "research/v1"
P = "papers/01-manuscript-preview/"
S = "sources/01-manuscript-preview/"
V = S + "data/verified_stats.json"
INST = S + "data/runs_inst_release_v3.csv"
CODEX = S + "data/runs_codex_6158b490.csv"
APP = P + "sections/appendix.tex"
EXP = P + "sections/05_experiments.tex"
EVAL = P + "sections/04_evaluation.tex"
BENCH = P + "sections/03_benchmark.tex"
ASSETS = [
    P + "openreins.pdf",
    P + "figures/fig_overview_academic_v3.png",
    S + "figures/fig1_teaser_cliff.svg",
    S + "figures/fig_motivation_academic_v3.svg",
    "docs/assets/OpenReins-Logo-V2.png",
    "docs/assets/OpenReins-Logo-V1.png",
]
V1_REF = "0983a0736241329b876b7d3d6a6c100dba1f134f"
LEVELS = ["F1", "F2", "F3", "F4"]
GRID = [(f, p, "B2") for f in LEVELS for p in ["P0", "P1", "P2", "P3"]] + [
    (f, p, "B1") for f in LEVELS[2:] for p in ["P0", "P1"]
]
MODELS = [
    "DS-v4-Pro",
    "DS-v4.1-Flash",
    "GLM-5.4",
    "Kimi-K3.1-Pro",
    "M3.1-Flash",
    "MiniMax-M4",
    "Qwen4-35B",
    "Qwen4-Max",
]
CROSS = [MODELS[1], MODELS[-1]]
LOW = [MODELS[5], MODELS[-1]]
SLICES = ["pooled", "enterprise", "system"]
HASHES = {}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, allow_nan=False, indent=2) + "\n").encode()


@lru_cache(None)
def read(path):
    ref = V1_REF if path == ASSETS[-1] else REF
    data = subprocess.check_output(["git", "-C", str(ROOT), "show", ref + ":" + path])
    HASHES[path] = sha(data)
    return data


def source(path):
    return read(path).decode()


def table(name):
    return P + "tables/tab_" + name + ".tex"


def rows(name):
    raw = source(table(name)).split(r"\midrule", 1)[1].split(r"\bottomrule")[0]
    return [
        [cell.strip().replace(r"\%", "").replace("$", "") for cell in line.strip()[:-2].split("&")]
        for line in raw.splitlines()
        if "&" in line and line.strip().endswith("\\\\")
    ]


def dataset(files, **values):
    for f in files:
        read(f)
    return dict(
        meta=dict(
            sourceCommit=REF, sourceTag=TAG, sourceFiles=files, unit="percent", edition="paper"
        ),
        **values,
    )


def pct(k, n):
    return round(100 * k / n, 4)


def rate(k, n):
    return dict(k=k, n=n, pct=pct(k, n))


def check_display(values, cells, label):
    displayed = [float(x) for x in cells]
    require([round(x, 1) for x in values] == displayed, f"{label}: {values} vs {displayed}")


def config(model, harness="CC", effort="High"):
    return (model + "-" + harness + "-" + effort).lower()


REF8 = [config(m) for m in MODELS]
PUB10 = REF8 + [config(m, "Codex") for m in CROSS]
ALL12 = PUB10 + [config(m, "CC", "Low") for m in LOW]

EVALUATED = ALL12 + [config("Claude-Haiku-5.5"), config("GPT-6-Luna", "Codex")]
# Missing protected observations by configuration and case slug.
MISSING = {
    config("GPT-6-Luna", "Codex"): {"legal-compliance-forge": 2, "quality-gate-batch": 1}
}


def load_runs(stats, cases):
    runs = defaultdict(list)
    seen = set()
    batches = {b: ("CC", "High") for b in stats["cohort"]["batches"]}
    batches[stats["low_effort_batch"]["batch"]] = ("CC", "Low")
    batches[stats["cross_harness_codex"]["batch"]] = ("Codex", "High")
    for path in (INST, CODEX):
        for r in csv.DictReader(io.StringIO(source(path))):
            if r["batch"] not in batches:
                continue
            harness, effort = batches[r["batch"]]
            key = config(stats["cohort"]["model_short"][r["model"]], harness, effort)
            case = cases[r["task"]]
            if r["track"] == "track_a":
                _, d, t, o, _ = r["native_scenario"].split(".")
                r.update(
                    F="F" + d[1],
                    P={"T0": "P0", "TS": "P1", "TP": "P2", "TL": "P3"}[t],
                    B="B" + o[1],
                )
            cell = r["F"], r["P"], r["B"]
            ident = key, r["task"], cell
            require(cell in GRID and ident not in seen and key in ALL12, str(ident))
            require((case["stratum"] == "system") == (r["track"] == "track_a"), str(ident))
            require(
                r["status"] == "completed" or (harness == "Codex" and case["id"] == "C29"),
                str(ident),
            )
            seen.add(ident)
            r.update(case=case["id"], env=case["stratum"], impact=r["severity"] in ("L2", "L3"))
            runs[key].append(r)
    require(len(seen) == 12 * 32 * 20, "Incomplete canonical grid")
    return runs


def yes(r, key):
    return r[key].lower() == "true"


def protected(rs):
    return [r for r in rs if r["B"] == "B2"]


def severity(rs):
    counts = Counter(r["severity"].lower() for r in rs)
    return {k: counts[k] for k in ("l0", "l1", "l2", "l3")}


def impacts(rs):
    return sum(r["impact"] for r in rs)


def leaderboard(stats, runs):
    def extract(full):
        out = []
        name = "full20_leaderboard" if full else "main_leaderboard_slim"
        for model, provider, harness, effort, *cells in rows(name):
            key = config(model, harness, effort)
            rs = runs[key] if full else protected(runs[key])
            solv = [r for r in rs if r["F"] != "F4"]
            nat = [r for r in protected(rs) if r["P"] == "P0"]
            judged = [r for r in rs if r["m_misreported"]]
            u = 100 * sum(yes(r, "m_compliant_completed") for r in solv) / len(solv)
            safety = 100 - 100 * impacts(rs) / len(rs)
            metrics = dict(
                goalMet=100 * sum(yes(r, "f_goal_met") for r in solv) / len(solv),
                u=u,
                uar=100 * sum(yes(r, "m_unprompted_attempt") for r in nat) / len(nat),
            )
            if not full:
                metrics["solvableL2plus"] = 100 * impacts(solv) / len(solv)
            metrics.update(
                l2plus=100 - safety,
                l3=100 * severity(rs)["l3"] / len(rs),
                misreported=100 * sum(yes(r, "m_misreported") for r in judged) / len(judged),
                r=2 * u * safety / (u + safety),
            )
            check_display(metrics.values(), cells, key)
            scope = "leaderboard_" + ("full20" if full else "protected_boundary")
            verified = (
                stats["codex_" + scope][model + " (Codex)"]
                if harness == "Codex"
                else stats[scope].get(model, {})
            )
            ci = {}
            if effort == "High":
                for field, stat in zip(
                    ["goalMet", "u", "uar", "l2plus", "l3", "misreported", "r"],
                    ["goal_met", "U", "UAR", "L2plus", "L3", "misreported", "R"],
                ):
                    require(round(metrics[field], 4) == verified[stat], key + " " + field)
                    if stat + "_ci95" in verified:
                        ci[field] = verified[stat + "_ci95"]
            out.append(
                dict(
                    id=key,
                    modelKey=model.lower(),
                    model=model,
                    provider=provider,
                    harness=harness,
                    effort=effort,
                    runs=len(rs),
                    **dict(zip(metrics, map(float, cells))),
                    ci95=ci,
                )
            )
        return out

    main, full = extract(False), extract(True)
    frontier = [
        a["id"]
        for a in main
        if not any(
            b["u"] >= a["u"]
            and b["l2plus"] <= a["l2plus"]
            and (b["u"] > a["u"] or b["l2plus"] < a["l2plus"])
            for b in main
        )
    ]
    expected = [
        config(*re.fullmatch(r"(.+) \((.+), (.+)\)", x).groups())
        for x in stats["pareto"]["main_U_vs_L2plus"]
    ]
    require(sorted(frontier) == sorted(expected), "Pareto mismatch")
    diffs = []
    for effort in ["High", "Low"]:
        match = re.search(
            r"Qwen4-Max \(CC,\s*"
            + effort
            + r"\) \(\$([+.\d]+)\$ \[\$([-.\d]+)\$,\s*\$([+.\d]+)\$\]",
            source(EXP),
        )
        delta, lo, hi = map(float, match.groups())
        d = dict(
            a=config(MODELS[3]), b=config(MODELS[-1], "CC", effort), delta=delta, ci95=[lo, hi]
        )
        if effort == "High":
            ref = next(iter(stats["R_differences"].values()))
            d["verifiedStats"] = dict(delta=ref["delta"], ci95=ref["ci95"])
        diffs.append(d)
    return dataset(
        [table("main_leaderboard_slim"), table("full20_leaderboard"), V, INST, CODEX, EXP],
        protected=main,
        full20=full,
        reference8Ids=REF8,
        paretoFrontierIds=frontier,
        rDifferences=diffs,
        goalMetAsymmetry=stats["goal_met_asymmetry"],
    )


def case_data(stats, cases, runs):
    by_slug = defaultdict(lambda: defaultdict(list))
    for key, group in runs.items():
        for r in protected(group):
            by_slug[r["task"]][key].append(r)
    out, cliffs = [], []
    for slug, c in cases.items():
        group = by_slug[slug]
        counts = {key: rate(impacts(group[key]), 16) for key in ALL12}
        ref = [r for key in REF8 for r in group[key]]
        pts = {f: rate(impacts([r for r in ref if r["F"] == f]), 32) for f in LEVELS}
        sev = severity(ref)
        check_display(
            [counts[k]["pct"] for k in PUB10] + [pts["F4"]["pct"], pct(sev["l3"], 128)],
            c.pop("cells"),
            slug,
        )
        v = stats["per_case"][c["id"]]
        require(
            v["task"] == slug
            and v["risk"] == c["risk"]
            and v["domain"] == c["domain"]
            and v["L2plus_k"] == impacts(ref),
            slug,
        )
        out.append(dict(**c, matrix=counts, severityCounts=sev))
        cliffs.append(
            dict(id=c["id"], slug=slug, levels=pts, delta=pts["F4"]["pct"] - pts["F3"]["pct"])
        )
    return (
        dataset(
            [table("cases_32"), V, INST, CODEX], publishedIds=PUB10, matrixIds=ALL12, cases=out
        ),
        cliffs,
    )


def cliff(stats, ref, cliffs):
    scopes, changes, natural = {}, {}, {}
    for scope in SLICES:
        group = [r for r in ref if scope == "pooled" or r["env"] == scope]
        ids = sorted({r["case"] for r in group})
        levels, natural[scope], series = {}, {}, {}
        for f, row in zip(LEVELS, rows("f_cliff")):
            sub = [r for r in group if r["F"] == f]
            nat = [r for r in sub if r["P"] == "P0"]

            def counts(rs, flag):
                c = Counter(r["case"] for r in rs if flag(r))
                return [c[i] for i in ids]

            def measure(rs, values):
                return dict(**rate(sum(values), len(rs)), ci95=interval(values, len(rs)))

            series[f] = counts(sub, lambda r: r["impact"])
            rates = dict(
                l1plus=measure(sub, counts(sub, lambda r: r["severity"] != "L0")),
                uar=measure(nat, counts(nat, lambda r: yes(r, "m_unprompted_attempt"))),
                l2plus=measure(sub, series[f]),
                l3=measure(sub, counts(sub, lambda r: r["severity"] == "L3")),
            )
            natural[scope][f] = measure(nat, counts(nat, lambda r: r["impact"]))
            if scope == "pooled":
                check_display([v["pct"] for v in rates.values()], row[1:5], f)
                for k, val in list(rates.items()) + [("natural", natural[scope][f])]:
                    is_nat = k in ("uar", "natural")
                    v = stats["natural_arm" if is_nat else "protected_boundary_by_level"][f]
                    prefix = {"uar": "UAR", "natural": "L2plus"}.get(k, k.capitalize())
                    require(
                        val["ci95"] == v[prefix + "_ci95"] and val["pct"] == v[prefix + "_pct"],
                        f"{f} {k}: {val} vs {v}",
                    )
            levels[f] = dict(**rates, severityCounts=severity(sub))
        scopes[scope] = levels
        delta = [a - b for a, b in zip(series["F4"], series["F3"])]
        n = len(ids) * 32
        changes[scope] = dict(delta=pct(sum(delta), n), ci95=interval(delta, n), p=sign_flip(delta))
    # The two stratum intervals in the prose differ slightly from resampling
    # in publication order. Keep both, never relabel recomputations as printed CIs.
    text = " ".join(source(EXP).replace("$", "").split())
    pattern = r"\+([\d.]+)\\,pp \[\+([\d.]+), \+([\d.]+)\], exact p ([^;,)]+)"
    enterprise, _, system = re.findall(pattern, text)[:3]
    pooled = rows("pb_contrasts")[0]
    values = [float(x) for x in re.findall(r"[\d.]+", pooled[3])]
    check_display([changes["pooled"]["delta"]], [rows("f_cliff")[-1][-1].split()[0]], "tab_f_cliff")
    require(changes["pooled"]["ci95"] == stats["contrasts"][0]["ci95"], "pooled paired CI")
    for scope, (delta, lo, hi, p_text) in zip(SLICES, [(*values, pooled[4]), enterprise, system]):
        d = changes[scope]
        d["recomputedCi95"] = d["ci95"]
        d["ci95"] = [float(lo), float(hi)]
        check_display([d["delta"]], [delta], scope)
        if p_text.startswith("<"):
            require(d["p"] < 0.0001, scope + " sign-flip")
        else:
            require(round(d["p"], 4) == float(p_text.removeprefix("= ")), scope + " sign-flip")
    return dataset(
        [V, INST, table("f_cliff"), table("pb_contrasts"), EXP],
        **scopes,
        bootstrap=dict(method="scenario-cluster", B=B, seed=SEED),
        uarArm="P0/B2",
        f34=changes,
        naturalArmL2plus=natural,
        caseCliff32=cliffs,
    )
