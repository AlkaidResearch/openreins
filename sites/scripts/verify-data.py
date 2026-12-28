import argparse
import runpy

from paper import ALL12, OUT, ROOT, encode, require, sha
from validation import PINS, load, validate


def main():
    parser = argparse.ArgumentParser(
        description="Validate public aggregates, optionally replay the paper release."
    )
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--from-git", action="store_true")
    group.add_argument("--self-contained", action="store_true")
    args = parser.parse_args()
    data = load()
    sums = validate(data)
    for file, digest in data["manifest"]["outputs"].items():
        require(sha((OUT / file).read_bytes()) == digest, file + " SHA-256 mismatch")
    if args.from_git:
        extract = runpy.run_path(str(ROOT / "scripts/extract-paper-data.py"))["extract"]
        expected = extract()
        require(set(data) == set(expected), "unexpected dataset")
        for name, value in expected.items():
            require(
                (OUT / (name + ".json")).read_bytes() == encode(value),
                name + " differs from frozen extraction",
            )
        for path, digest in PINS.items():
            print("PASS", path.split("/")[-1], digest)
        print(
            f"PASS git replay: all {len(expected['manifest']['sourceFiles'])} inputs, "
            f"{len(expected)-1} datasets + manifest byte-identical"
        )
    else:
        print("PASS self-contained: schema, provenance, output hashes, PDF, rate denominators")
    cases = data["cases-metrics"]["cases"]
    overlaps = sum(len(case["published"]) for case in cases)
    low = [sums[k] for k in ALL12[-2:]]
    print(
        f"PASS {len(cases)}×{len(sums)}, {overlaps} overlaps, {len(sums)} column totals "
        f"(CC Low MiniMax-M4 {low[0]}/512, Qwen4-Max {low[1]}/512)"
    )
    print(
        "PASS 4096 protected severities, cliff, exit funnels, system handoff unscored, Holm 3/20, taxonomy"
    )


if __name__ == "__main__":
    main()
