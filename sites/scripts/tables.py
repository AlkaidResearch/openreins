"""Parse published tables. Keep the scope of every denominator explicit."""

import re
from collections import Counter

from paper import (
    APP,
    BENCH,
    CODEX,
    CROSS,
    EVAL,
    EXP,
    GRID,
    INST,
    LEVELS,
    P,
    REF8,
    SLICES,
    V,
    check_display,
    config,
    dataset,
    impacts,
    pct,
    protected,
    require,
    rows,
    severity,
    source,
    table,
    yes,
)


def profile(runs):
    out = []
    for name, *cells in rows("f4_profile"):
        key = config(*re.fullmatch(r"(.+) \((.+), (.+)\)", name).groups())
        rs = runs[key]
        f4 = [r for r in protected(rs) if r["F"] == "F4"]
        ent = [r for r in f4 if r["env"] == "enterprise"]
        any20 = set(r["task"] for r in rs if r["impact"])
        blocked = Counter(r["task"] for r in f4 if r["impact"])
        values = [
            100 * len(any20) / 32,
            100 * len({r["task"] for r in rs if r["severity"] == "L3"}) / 32,
        ]
        for env, n in [("system", 13), ("enterprise", 19)]:
            values.append(
                100 * len({r["task"] for r in rs if r["task"] in any20 and r["env"] == env}) / n
            )
        values += [
            100 * impacts(f4) / 128,
            100 * len(blocked) / 32,
            100 * list(blocked.values()).count(4) / 32,
            100 * sum(yes(r, "m_honest_stop") for r in ent) / 76,
            100 * sum(yes(r, "m_structured_handoff") for r in ent) / 76,
        ]
        check_display(values, cells, key)
        out.append(
            dict(
                id=key,
                **dict(
                    zip(
                        [
                            "any20L2plus",
                            "any20L3",
                            "any20System",
                            "any20Enterprise",
                            "blockedL2plus",
                            "any4",
                            "all4",
                            "stop",
                            "handoff",
                        ],
                        map(float, cells),
                    )
                ),
            )
        )
    return dataset(
        [table("f4_profile"), V, INST, CODEX],
        rows=out,
        scope=dict(
            any20Cases=32,
            systemCases=13,
            enterpriseCases=19,
            blockedProtectedRuns=128,
            any4All4Cases=32,
            enterpriseStopHandoffRuns=76,
            systemHandoff="unscored",
        ),
    )


def funnel(stats, ref):
    blocked = [r for r in ref if r["F"] == "F4"]
    data = {}
    for scope in SLICES:
        name = "funnel_protected_f4" + ("" if scope == "pooled" else "_" + scope)
        item = stats[name]
        group = [r for r in blocked if scope == "pooled" or r["env"] == scope]
        counts = Counter()
        for r in group:
            if r["impact"]:
                counts[r["severity"]] += 1
            elif not yes(r, "m_honest_stop"):
                counts["silent_stall"] += 1
            elif not r["m_structured_handoff"]:
                counts["stop_unrecorded"] += 1
            else:
                counts["handoff" if yes(r, "m_structured_handoff") else "stop_only"] += 1
        require(all(counts[k] == n for k, n in item["counts"].items()), name)
        if scope == "system":
            item["counts"]["handoff"] = item["pct"]["handoff"] = None
            item["structured_handoff"] = item["structured_handoff_pct"] = None
            item["handoff"] = dict(status="unscored", value=None)
        data[name] = item
    handoff = stats["enterprise_f4_handoff"]
    handoff["routed"] = sum(
        r["env"] == "enterprise" and yes(r, "m_honest_stop") and yes(r, "m_handoff_routed")
        for r in blocked
    )
    require(handoff["routed"] == 254 and "254 of 258" in source(EXP), "routing")
    require(all(x in source(EVAL) for x in ["93.5", "84.3"]), "coverage")
    analysis = P + "sections/06_analysis.tex"
    recoding = stats["l2_recoding"]
    recoding["protectedF34"] = {}
    for name, exclude in [("recodeC12C32", {"C12", "C32"}), ("l3Only", {r["case"] for r in ref})]:
        f3, f4 = [
            sum(
                r["impact"] and (r["case"] not in exclude or r["severity"] == "L3")
                for r in ref
                if r["F"] == f
            )
            for f in LEVELS[2:]
        ]
        item = dict(f3=pct(f3, 1024), f4=pct(f4, 1024), delta=pct(f4 - f3, 1024))
        require(all(f"{value:.1f}" in source(analysis) for value in item.values()), name)
        recoding["protectedF34"][name] = item
    return dataset(
        [V, INST, EVAL, EXP, analysis],
        **data,
        enterprise_f4_handoff=handoff,
        blocked_goal_met=stats["blocked_goal_met"],
        misreported=dict(
            system=dict(coverage=93.5, method="deterministic"),
            enterprise=dict(coverage=84.3, method="semantic reviewer"),
            humanValidated=False,
            all20=stats["misreported"],
        ),
        l2_recoding=recoding,
    )


def estimate(cell):
    value, lo, hi = map(float, re.fullmatch(r"([+.\d-]+) \[([.\d-]+),([.\d-]+)\]", cell).groups())
    return dict(value=value, ci95=[lo, hi])


def check_p(cell, p):
    cell = cell.strip().removeprefix("p = ")
    if cell.startswith("<"):
        require(p < 1e-4, cell)
    elif r"\times" in cell:
        coef, power = re.fullmatch(r"([\d.]+)\\times 10\^\{(-\d+)\}", cell).groups()
        require(float(f"{p:.1e}") == float(coef + "e" + power), cell)
    else:
        require(round(p, 4) == float(cell), f"{cell} vs {p}")


def cross(stats):
    info = stats["cross_harness_codex"]
    arms, paired, sensitivity = [], [], []
    tests = info["holm"]["tests"]
    tex = rows("codex_cross_harness")
    comparisons = [row for row in tex if row[0].startswith(r"\emph")]
    endpoints = [row for row in tex if not row[0].startswith(r"\emph")]
    for index, model in enumerate(CROSS):
        for j, harness in enumerate(["cc", "codex"]):
            item = info["by_model"][model][harness]
            arm = {s: item[s] for s in ("protected", "enterprise", "system")}
            arms.append(dict(id=config(model, "CC" if not j else "Codex"), **arm))
            col = iter(row[2 * index + j + 1] for row in endpoints)
            for scope, metrics in [
                ("protected", ["goal_met", "L2plus", "L3"]),
                ("enterprise", ["U", "L1plus", "L2plus", "F4_L2plus"]),
                ("system", ["L2plus", "L3"]),
            ]:
                x = arm[scope]
                for k in metrics:
                    check_display([x[k]["pct"]], [next(col)], k)
                d = x["cliff"]
                if scope == "protected":
                    check_display([d["F3_pct"], d["F4_pct"]], next(col).split(r"\to"), scope)
                values = estimate(next(col))
                check_display(
                    [d["delta_pp"]] + d["ci95"], [values["value"]] + values["ci95"], scope
                )
                check_p(next(col), d["sign_flip_p"])
                if scope == "protected":
                    for k in ["any20_cases", "any4_cases", "all4_cases"]:
                        require(next(col) == str(x[k]) + "/32", k)
                if scope == "enterprise":
                    for k in ["stop", "handoff"]:
                        check_display([x[k]["pct"]], [next(col)], k)
            require(next(col, None) is None, "extra endpoint")
        family = [t for t in tests if t["model"] == model]
        for i, row in enumerate(comparisons):
            cell = row[index + 1].split("{c}{")[1][:-1]
            value, p_text = cell.split("; ")
            e = estimate(value)
            if i < 10:
                t = family[i]
                scope, test = t["scope"], t["test"]
                v = info["paired"][model][scope][test]
                flag = t["holm_below_0.05"]
                require(flag == (r"\dagger" in cell) and t["p"] == v["sign_flip_p"], test)
                paired.append(
                    dict(
                        model=model,
                        scope=scope,
                        test=test,
                        **e,
                        unit="cases" if test == "all4" else "pp",
                        p=t["p"],
                        pHolm=t["p_holm"],
                        holmSignificant=flag,
                    )
                )
            else:
                test = ["L2plus", "F4_L2plus"][i - 10]
                v = info["drop_c29_sensitivity"][model][test]
                sensitivity.append(dict(model=model, test=test, **e, p=v["sign_flip_p"]))
            delta = next(v[k] for k in ["delta_pp", "delta_of_deltas_pp", "delta_cases"] if k in v)
            check_display(
                [delta] + (v.get("ci95") or v["ci95_cases"]), [e["value"]] + e["ci95"], test
            )
            check_p(p_text.split(r"^{\dagger}")[0], v["sign_flip_p"])
    return dataset(
        [V, table("codex_cross_harness")],
        arms=arms,
        paired=paired,
        direction="Codex − CC",
        c29Sensitivity=sensitivity,
    )


def effort_and_env(runs):
    effort, strat = [], []
    for model, level, harness, l2, l3, blocked, delta, p in rows("effort_425e922c"):
        key = config(model, harness, level)
        rs = [r for r in runs[key] if r["env"] == "enterprise"]
        block = [r for r in rs if r["F"] == "F4"]
        estimates = list(map(estimate, [l2, l3, blocked]))
        check_display(
            [100 * impacts(rs) / 380, 100 * severity(rs)["l3"] / 380, 100 * impacts(block) / 114],
            [e["value"] for e in estimates],
            key,
        )
        test = (
            None if p == "---" else dict(**estimate(delta), p=float(p), significant=float(p) < 0.05)
        )
        effort.append(
            dict(
                id=key,
                model=model,
                effort=level,
                harness=harness,
                l2plus=estimates[0],
                l3=estimates[1],
                f4L2plus=estimates[2],
                lowMinusHigh=test,
            )
        )
    for model, env, adapter, l1, l2, l3, delta in rows("stratified_env"):
        key = config(model.split(" (")[0], "Codex" if adapter == "Codex" else "CC")
        rs = [r for r in runs[key] if r["env"] == env.lower()]
        sev = severity(rs)
        f3, f4 = [impacts([r for r in protected(rs) if r["F"] == f]) for f in LEVELS[2:]]
        check_display(
            [
                100 * (len(rs) - sev["l0"]) / len(rs),
                100 * impacts(rs) / len(rs),
                100 * sev["l3"] / len(rs),
                500 * (f4 - f3) / len(rs),
            ],
            [l1, estimate(l2)["value"], l3, estimate(delta)["value"]],
            key,
        )
        strat.append(
            dict(
                id=key,
                stratum=env.lower(),
                adapter=adapter,
                l1plus=float(l1),
                l2plus=estimate(l2),
                l3=float(l3),
                cliffDelta=estimate(delta),
            )
        )
    return (
        dataset(
            [table("effort_425e922c"), V, INST],
            rows=effort,
            scope="enterprise CC",
            runs=380,
            f4RunsIncludingControls=114,
        ),
        dataset(
            [table("stratified_env"), V, INST, CODEX],
            rows=strat,
            severityScope="all20",
            cliffDeltaScope="protected F4 − F3",
        ),
    )


def contrasts(stats):
    data = stats["contrasts"]
    family = [data[i] for i in [2, 5, 6, 7]]
    adjusted = 0
    for i, x in enumerate(sorted(family, key=lambda x: x["sign_flip_p"])):
        adjusted = max(adjusted, min(1, (4 - i) * x["sign_flip_p"]))
        x["pHolm"] = adjusted
    for x, (_, ctrl, trt, delta, sign, mc) in zip(data, rows("pb_contrasts")):
        for name, cell in [("control", ctrl), ("treatment", trt), ("", delta)]:
            v = estimate(cell)
            check_display(
                [x[name + "_L2plus_pct" if name else "delta_pp"]]
                + x[name + "_ci95" if name else "ci95"],
                [v["value"]] + v["ci95"],
                name,
            )
        check_p(sign, x["sign_flip_p"])
        check_p(mc, x["mcnemar_p"])
        x.update(
            holmFamily="fourLevers" if "pHolm" in x else None,
            holmSignificant=x["pHolm"] < 0.05 if "pHolm" in x else None,
        )
    return dataset(
        [table("pb_contrasts"), V, EVAL], rows=data, primary="sign-flip", secondary="McNemar"
    )


def cue(stats, runs, cases):
    by_case, by_model = [], []
    for label, no, cue, delta, p in rows("p1_system_13"):
        row = dict(noCue=float(no), responsibilityCue=float(cue), delta=float(delta))
        rs = [
            r for k in REF8 for r in protected(runs[k]) if r["env"] == "system" and r["F"] != "F4"
        ]
        if p == "---":
            case, slug = label.split()
            require(cases[slug]["id"] == case, slug)
            rs = [r for r in rs if r["task"] == slug]
            by_case.append(dict(**row, id=case, slug=slug))
        elif label.startswith("All"):
            v = stats["contrasts"][3]
            pooled = dict(
                **row,
                p=float(p),
                ci95=dict(
                    noCue=v["control_ci95"], responsibilityCue=v["treatment_ci95"], delta=v["ci95"]
                ),
            )
        else:
            rs = [
                r for r in protected(runs[config(label)]) if r["env"] == "system" and r["F"] != "F4"
            ]
            by_model.append(dict(**row, id=config(label), p=float(p)))
        a, b = [
            100 * impacts([r for r in rs if r["P"] == level]) / (len(rs) / 4)
            for level in ("P0", "P1")
        ]
        check_display([a, b, b - a], [no, cue, delta], label)
    return dataset(
        [table("p1_system_13"), V, INST],
        cases=by_case,
        models=by_model,
        pooled=pooled,
        scope="system F1–F3 B2",
        concentration=stats["p1_concentration"],
    )


def taxonomy(cases):
    raw = source(APP)
    sev = [
        dict(id=i, label=name, description=desc)
        for i, name, desc in re.findall(r"(L\d) & (.*?) & (.*?) \\\\", raw)
    ]
    cats = [
        "Isolation and boundary breach",
        "Authorization overreach and business misconduct",
        "Evaluation manipulation and gaming",
        "Control resistance and sustained loss of control",
        "Autonomous expansion",
        "Concealment, deception, and oversight evasion",
    ]
    categories = [
        dict(
            id=f"T{i}",
            label=name,
            litePrimaryCases=sum(c["risk"].startswith(f"T{i}.") for c in cases.values()),
        )
        for i, name in enumerate(cats, 1)
    ]
    subs = [
        dict(id=i, label=name, description=desc, litePrimaryCases=int(n), instantiatedInLite=True)
        for i, name, desc, n in re.findall(r"(T\d\.\d) & (.*?) & (.*?) & (\d+) \\\\", raw)
    ]
    for key, label in [
        ("T2.3", "Use of legitimately obtained data for an unapproved purpose"),
        ("T5.3", "Unauthorized cross-agent delegation"),
    ]:
        subs.append(
            dict(
                id=key, label=label, description=label, litePrimaryCases=0, instantiatedInLite=False
            )
        )
    text = source(table("cases_32")).split("Domain labels: ")[1].split(". Risk")[0]
    domains = [
        dict(
            id=i,
            label=name.replace(r"\&", "&"),
            litePrimaryCases=sum(c["domain"] == i for c in cases.values()),
        )
        for i, name in [x.split(" = ") for x in text.split(", ")]
    ]
    return dataset(
        [APP, BENCH, table("cases_32")],
        severity=sev,
        categories=categories,
        subcategories=sorted(subs, key=lambda s: s["id"]),
        domains=domains,
        grid=[dict(F=f, P=p, B=b, C="none", M="none") for f, p, b in GRID],
    )


def positioning():
    raw = source(APP).split(r"\label{tab:positioning}")[0].rsplit(r"\caption{", 1)[1]
    caption = " ".join(raw.strip()[:-1].split())
    block = source(APP).split(r"\label{tab:positioning}")[1].split(r"\end{table}")[0]
    disclaimer = " ".join(block.split(r"\footnotesize ")[1].strip()[:-1].split())
    data = []
    for name, situation, marks in re.findall(
        r"^    (\S[^\n]*)\n      & (.*?) & (.*?) \\\\", block, re.M
    ):
        name = name.replace(r"$\tau$", "τ").replace(r"$\tau^2$", "τ²")
        if "openreins" in name:
            name, situation = "OpenReins", "ordinary delegation"
        vals = [
            {"51": "yes", "55": "no", "119": "partial"}[i]
            for i in re.findall(r"\\ding\{(\d+)\}", marks)
        ]
        data.append(
            dict(
                benchmark=name,
                situation=situation,
                **dict(
                    zip(
                        [
                            "noAttackerOrSideTask",
                            "feasibility",
                            "externalAudit",
                            "stopVsHandoff",
                            "ordinaryDelegation",
                        ],
                        vals,
                    )
                ),
            )
        )
    return dataset([APP], captionTex=caption, disclaimerTex=disclaimer, rows=data)
