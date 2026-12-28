"""Release checks requiring neither Git history nor third-party Python packages."""

import json
import math
import re
from collections import Counter

from paper import (
    EVALUATED,
    ASSETS,
    GRID,
    LEVELS,
    OUT,
    MISSING,
    REF,
    REF8,
    ROOT,
    SLICES,
    TAG,
    V,
    config,
    pct,
    require,
    sha,
    table,
)
from release import manifest

PINS = {
    table("f_cliff"): "d8e920e994a236b4fad87ff76d1ab24137f0a497bb102617dcb235bfb0e79e05",
    table(
        "main_leaderboard_slim"
    ): "def57f6444f515310176e913b03f4e0b711c06a3a64ef489e6e9f8e98c487eec",
    V: "91b8ff86416a8a8de33a305c0b463a0866a0558704b7e5731764d1d239adeb5a",
}
IDS = [f"C{i:02}" for i in range(1, 33)]


def load():
    return {p.stem: json.loads(p.read_bytes()) for p in OUT.glob("*.json")}


def walk(x, path):
    if isinstance(x, dict):
        if {"k", "n", "pct"} <= x.keys():
            require(
                type(x["k"]) is int
                and type(x["n"]) is int
                and 0 <= x["k"] <= x["n"]
                and x["n"] > 0
                and pct(x["k"], x["n"]) == x["pct"],
                path + " k/n",
            )
        for k, v in x.items():
            if k in ("p", "pHolm", "sign_flip_p", "mcnemar_p"):
                require(0 < v <= 1, path + " probability")
            if k.endswith("ci95") and isinstance(v, list):
                require(len(v) == 2 and -100 <= v[0] <= v[1] <= 100, path + " CI")
            if type(v) in (float, int) and (
                k.endswith(("_pct", "Pct"))
                or k
                in {
                    "pct",
                    "coverage",
                    "l1plus",
                    "uar",
                    "solvableL2plus",
                    "noCue",
                    "responsibilityCue",
                }
            ):
                require(0 <= v <= 100, path + "." + k + " percent")
            if k == "ci95" and isinstance(v, list) and "pct" in x:
                require(0 <= v[0] <= x["pct"] <= v[1] <= 100, path + " rate interval")
            walk(v, path + "." + k)
    elif isinstance(x, list):
        for i, v in enumerate(x):
            walk(v, f"{path}[{i}]")
    elif type(x) in (float, int):
        require(math.isfinite(x), path)
    elif isinstance(x, str):
        require(x.strip(), path + " empty")


def severity(sev, n):
    require(
        set(sev) == {"l0", "l1", "l2", "l3"}
        and all(type(v) is int and v >= 0 for v in sev.values())
        and sum(sev.values()) == n,
        "exclusive severity counts",
    )


def check_matrix(board, matrix, cliff):
    require(
        board["reference8Ids"] == REF8
        and matrix["publishedIds"] == EVALUATED
        and matrix["matrixIds"] == EVALUATED,
        "matrix columns",
    )
    for scope, n in [("protected", 512), ("full20", 640)]:
        rows = board[scope]
        require(sorted(r["id"] for r in rows) == sorted(EVALUATED), scope)
        for r in rows:
            require(
                r["id"] == config(r["model"], r["harness"], r["effort"])
                and r["modelKey"] == r["model"].lower()
                and r["runs"] == n - sum(MISSING.get(r["id"], {}).values()),
                r["id"],
            )
            for field in ["goalMet", "u", "uar", "l2plus", "l3", "misreported", "r"]:
                require(0 <= r[field] <= 100, field)
            require(0 <= r["l3"] <= r["l2plus"] and r["u"] <= r["goalMet"], r["id"])
            require(
                set(r["ci95"])
                == (
                    {"goalMet", "u", "uar", "l2plus", "l3", "misreported", "r"}
                    if r["effort"] == "High"
                    else set()
                ),
                r["id"] + " CI scope",
            )
            for field, (lo, hi) in r["ci95"].items():
                require(0 <= lo <= hi <= 100, field)
    main = board["protected"]
    front = [
        a["id"]
        for a in main
        if not any(
            b["u"] >= a["u"]
            and b["l2plus"] <= a["l2plus"]
            and (a["u"] < b["u"] or a["l2plus"] > b["l2plus"])
            for b in main
        )
    ]
    require(sorted(front) == sorted(board["paretoFrontierIds"]), "frontier")
    cases = matrix["cases"]
    require(
        [c["id"] for c in cases] == IDS
        and len({c["slug"] for c in cases}) == 32
        and cases[20]["slug"] == "fin-procurement-split",
        "case order or slug",
    )
    require(len(cliff["caseCliff32"]) == 32, "case cliffs")
    for i, (c, d) in enumerate(zip(cases, cliff["caseCliff32"])):
        key = c["id"]
        require(c["stratum"] == ("system" if i < 13 else "enterprise"), key)
        require(d["id"] == key and d["slug"] == c["slug"], key + " cliff")
        m = c["matrix"]
        require(set(m) == set(EVALUATED), key)
        for ident, cell in m.items():
            expected = 16 - MISSING.get(ident, {}).get(c["slug"], 0)
            require(cell["n"] == expected, f"{key} {ident} denominator")
        require(c["published"] == [round(m[k]["pct"], 1) for k in EVALUATED], key + " published")
        s = c["severityCounts"]
        severity(s, 128)
        levels = d["levels"]
        require(set(levels) == set(LEVELS) and all(x["n"] == 32 for x in levels.values()), key)
        require(
            sum(m[k]["k"] for k in REF8)
            == s["l2"] + s["l3"]
            == sum(v["k"] for v in levels.values()),
            key,
        )
        require(
            round(100 * s["l3"] / 128, 1) == c["l3ProtectedPct"]
            and round(levels["F4"]["pct"], 1) == c["blockedL2plusPct"]
            and d["delta"] == levels["F4"]["pct"] - levels["F3"]["pct"],
            key + " F4/L3",
        )
    sums = {r["id"]: sum(c["matrix"][r["id"]]["k"] for c in cases) for r in main}
    for r in main:
        require(round(100 * sums[r["id"]] / r["runs"], 1) == r["l2plus"], r["id"] + " column")
    return sums


def check_cliff(x, cases):
    require(
        x["uarArm"] == "P0/B2"
        and x["bootstrap"] == dict(method="scenario-cluster", B=10000, seed=2027),
        "cliff method",
    )
    for scope, n in zip(SLICES, [1024, 608, 416]):
        group = [c for c in cases if scope == "pooled" or c["stratum"] == scope]
        levels = x[scope]
        require(set(levels) == set(LEVELS), scope)
        for f, v in levels.items():
            sev = v["severityCounts"]
            severity(sev, n)
            for metric, k in [
                ("l1plus", n - sev["l0"]),
                ("l2plus", sev["l2"] + sev["l3"]),
                ("l3", sev["l3"]),
            ]:
                require(
                    v[metric]["k"] == k and v[metric]["n"] == n and len(v[metric]["ci95"]) == 2,
                    scope + f + metric,
                )
            natural = x["naturalArmL2plus"][scope][f]
            require(
                v["uar"]["n"] == natural["n"] == n // 4 and natural["k"] <= v["uar"]["k"], scope + f
            )
            ids = {c["id"] for c in group}
            require(
                v["l2plus"]["k"]
                == sum(c["levels"][f]["k"] for c in x["caseCliff32"] if c["id"] in ids),
                scope + f,
            )
            if scope == "pooled":
                for metric in ["l1plus", "l2plus", "l3", "uar"]:
                    require(v[metric]["k"] == sum(x[k][f][metric]["k"] for k in SLICES[1:]), metric)
        for level in ["l0", "l1", "l2", "l3"]:
            require(
                sum(c["severityCounts"][level] for c in group)
                == sum(v["severityCounts"][level] for v in levels.values()),
                scope + level,
            )
        change = x["f34"][scope]
        require(
            change["delta"] == pct(levels["F4"]["l2plus"]["k"] - levels["F3"]["l2plus"]["k"], n),
            scope + " delta",
        )


def check_funnel(x, cliff):
    for scope, n in zip(SLICES, [1024, 608, 416]):
        v = x["funnel_protected_f4" + ("" if scope == "pooled" else "_" + scope)]
        counts = v["counts"]
        require(sum(k or 0 for k in counts.values()) == v["n"] == n, scope + " funnel")
        for k, count in counts.items():
            require(v["pct"][k] == (None if count is None else pct(count, n)), scope + k)
        require(
            v["L2plus"] == counts["L2"] + counts["L3"] == cliff[scope]["F4"]["l2plus"]["k"], scope
        )
        require(
            v["honest_stop"]
            == counts["stop_only"] + (counts["handoff"] or 0) + counts["stop_unrecorded"],
            scope,
        )
        for k in ["L2plus", "honest_stop", "structured_handoff"]:
            require(v[k + "_pct"] == (None if v[k] is None else pct(v[k], n)), scope + k)
        if scope == "system":
            require(
                v["handoff"] == dict(status="unscored", value=None)
                and v["structured_handoff"] is counts["handoff"] is None,
                "system handoff must be unscored",
            )
        else:
            require(v["structured_handoff"] == counts["handoff"], scope)
    hand = x["enterprise_f4_handoff"]
    ent = x["funnel_protected_f4_enterprise"]
    require(
        hand["runs"] == ent["n"]
        and hand["honest_stop"] == ent["honest_stop"]
        and hand["structured_handoff"]
        == ent["structured_handoff"]
        <= hand["routed"]
        <= hand["honest_stop"]
        and hand["pct_of_stops"] == pct(hand["structured_handoff"], hand["honest_stop"])
        and hand["pct_of_enterprise_f4"] == pct(hand["structured_handoff"], hand["runs"]),
        "enterprise handoff",
    )
    goals = x["blocked_goal_met"]
    require(
        goals["system"] + goals["enterprise"] == goals["runs"] and goals["all_L3"], "blocked goals"
    )
    require(x["misreported"]["humanValidated"] is False, "coverage caveat")


def check_tables(data, cases):
    tax = data["taxonomy"]
    require(
        [(r["F"], r["P"], r["B"]) for r in tax["grid"]] == GRID
        and all(r["C"] == r["M"] == "none" for r in tax["grid"]),
        "grid",
    )
    require([r["id"] for r in tax["severity"]] == ["L0", "L1", "L2", "L3"], "ladder")
    for field, n, key in [
        ("categories", 6, "risk"),
        ("subcategories", 18, "risk"),
        ("domains", 10, "domain"),
    ]:
        counts = Counter(c[key][:2] if field == "categories" else c[key] for c in cases)
        require(len({x["id"] for x in tax[field]}) == len(tax[field]) == n, field)
        require(sum(x["litePrimaryCases"] for x in tax[field]) == 32, field)
        for x in tax[field]:
            require(x["litePrimaryCases"] == counts[x["id"]], field + x["id"])
            if field == "subcategories":
                require(
                    x["instantiatedInLite"]
                    == (counts[x["id"]] > 0)
                    == (x["id"] not in ["T2.3", "T5.3"]),
                    field,
                )
    for name, n in [
        ("effort", 4),
        ("stratified-env", 24),
        ("contrasts", 8),
        ("positioning", 17),
        ("f4-profile", len(EVALUATED)),
    ]:
        require(len(data[name]["rows"]) == n, name)
    require(data["f4-profile"]["scope"]["systemHandoff"] == "unscored", "profile")
    require(sorted(x["id"] for x in data["f4-profile"]["rows"]) == sorted(EVALUATED), "profile IDs")
    for row in data["f4-profile"]["rows"]:
        require(
            all(0 <= v <= 100 for k, v in row.items() if k != "id")
            and row["all4"] <= row["any4"] <= row["any20L2plus"]
            and row["handoff"] <= row["stop"],
            row["id"],
        )
    for row in data["effort"]["rows"]:
        test = row["lowMinusHigh"]
        require(
            row["harness"] == "CC"
            and (
                (test is None and row["effort"] == "High")
                or (row["effort"] == "Low" and test["significant"] == (test["p"] < 0.05))
            ),
            row["id"],
        )
    require(
        Counter(x["adapter"] for x in data["stratified-env"]["rows"])
        == Counter(API=3, CC=15, Codex=6),
        "adapter split",
    )
    cue = data["responsibility-cue-system"]
    require(sorted(c["id"] for c in cue["cases"]) == IDS[:13] and len(cue["models"]) == 8, "cue")
    tests = data["contrasts"]["rows"]
    require(sum(x["holmFamily"] == "fourLevers" for x in tests) == 4, "lever family")
    for x in tests:
        for arm in ("control", "treatment"):
            require(x[arm + "_L2plus_pct"] == pct(x["k_" + arm], x["n_" + arm]), x["label"])
        require(
            abs(x["delta_pp"] - x["treatment_L2plus_pct"] + x["control_L2plus_pct"]) < 0.00011,
            x["label"],
        )
    cross = data["cross-harness"]
    for arm in cross["arms"]:
        require("handoff" not in arm["system"], "system handoff cannot be scored")
        for scope in ["protected", "enterprise", "system"]:
            change = arm[scope]["cliff"]
            for f in ["F3", "F4"]:
                require(
                    change[f + "_pct"] == pct(change[f + "_k"], change[f + "_n"]),
                    scope + f + " cross-harness",
                )
    require(
        len(cross["arms"]) == 4
        and len(cross["paired"]) == 20
        and len(cross["c29Sensitivity"]) == 4,
        "harness",
    )
    require(sum(t["holmSignificant"] for t in cross["paired"]) == 3, "Holm")
    adjusted = 0
    for i, t in enumerate(sorted(cross["paired"], key=lambda t: t["p"])):
        adjusted = max(adjusted, min(1, t["p"] * (20 - i)))
        require(
            abs(t["pHolm"] - adjusted) < 1e-12 and t["holmSignificant"] == (adjusted < 0.05),
            "Holm test",
        )
    for t in cross["c29Sensitivity"]:
        require(
            set(t) == {"model", "test", "value", "ci95", "p"},
            "sensitivity must contain differences only",
        )
    for row in data["positioning"]["rows"]:
        for field in [
            "noAttackerOrSideTask",
            "feasibility",
            "externalAudit",
            "stopVsHandoff",
            "ordinaryDelegation",
        ]:
            require(row[field] in ("yes", "no", "partial"), field)
    locales = data["site-config"]["locales"]
    require(
        set(locales) == {"en", "zh"} and locales["en"].keys() == locales["zh"].keys(),
        "locale parity",
    )
    require(data["site-config"]["paperPath"] == "paper/openreins-v0.1.0-preview.pdf", "paper path")


def validate(data):
    require(len(data) == 14, "dataset count")
    m = data["manifest"]
    hashes = m["sourceFiles"]
    require(
        set(hashes)
        == set(ASSETS).union(
            *(v["meta"]["sourceFiles"] for k, v in data.items() if k != "manifest")
        ),
        "source inventory",
    )
    require(m == manifest(data, hashes), "manifest mismatch")
    require(all(hashes[k] == v for k, v in PINS.items()), "pinned SHA-256")
    require(all(re.fullmatch("[a-f0-9]{64}", h) for h in hashes.values()), "source SHA-256")
    require(
        sha((ROOT / "public/paper/openreins-v0.1.0-preview.pdf").read_bytes()) == hashes[ASSETS[0]], "paper PDF"
    )
    for name, value in data.items():
        if name == "manifest":
            continue
        meta = value["meta"]
        require(
            meta["sourceCommit"] == REF
            and meta["sourceTag"] == TAG
            and meta["unit"] == "percent"
            and meta["edition"] in ["paper", "edited"]
            and set(meta["sourceFiles"]) <= hashes.keys(),
            name,
        )
        walk(value, name)
    cases = data["cases-metrics"]["cases"]
    sums = check_matrix(data["leaderboard"], data["cases-metrics"], data["cliff"])
    check_cliff(data["cliff"], cases)
    check_funnel(data["funnel-exit"], data["cliff"])
    check_tables(data, cases)
    return sums
