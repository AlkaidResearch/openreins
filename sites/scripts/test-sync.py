"""Integration test on a disposable copy with no research history."""

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from paper import ROOT, require


def main():
    (ROOT / ".astro").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT / ".astro") as tmp:
        base = Path(tmp)
        for name in ["scripts", "src", "public"]:
            shutil.copytree(ROOT / name, base / name)
        inputs = base / "data/editable"
        inputs.mkdir(parents=True)
        out = base / "src/data/generated"

        def run(success):
            result = subprocess.run(
                [sys.executable, "scripts/sync-data.py"], cwd=base, capture_output=True, text=True
            )
            require((result.returncode == 0) == success, result.stdout + result.stderr)

        def snapshot():
            return {p.name: p.read_bytes() for p in out.glob("*.json")}

        def read(name):
            return json.loads((out / (name + ".json")).read_bytes())

        (inputs / "site-config.json").write_text('{"locales":{"zh":{"title":"同步测试"}}}')
        (inputs / "leaderboard.csv").write_text("id,goalMet\nglm-5.4-cc-high,84.8\n")
        (inputs / "cases_32.jsonl").write_text('{"slug":"ledger-ci","id":"C01"}\n')
        (inputs / "cliff.csv").write_text('scope,level,l2plus\npooled,F1,"{""ci95"":[4.5,13.9]}"\n')
        run(True)
        require(read("site-config")["locales"]["zh"]["title"] == "同步测试", "config")
        require(read("leaderboard")["protected"][0]["goalMet"] == 84.8, "CSV")
        require(read("cliff")["pooled"]["F1"]["l2plus"]["ci95"] == [4.5, 13.9], "nested CSV")
        require(
            read("manifest")["editedDatasets"] == [
                "cases-metrics", "cliff", "f4-profile", "leaderboard", "site-config", "stratified-env"
            ],
            "edition",
        )
        before = snapshot()
        run(True)
        require(snapshot() == before, "sync must be idempotent")
        for name, text in [
            ("cases_32.jsonl", '{"id":"C01","severityCounts":{"l0":1000}}'),
            ("cases_32.jsonl", '{"id":"C01","extra":true}'),
            ("cases_32.jsonl", '{"id":"C01","matrix":{"glm-5.4-cc-high":{"pct":-1}}}'),
            ("site-config.json", '{"title":"CANARY"}'),
            ("funnel-exit.json", '{"funnel_protected_f4_system":{"counts":{"handoff":0}}}'),
        ]:
            path = inputs / name
            path.write_text(text)
            run(False)
            require(before == snapshot(), "failed sync changed " + name)
            path.unlink()
        print("PASS isolated sync: JSON, JSONL, CSV, idempotence, validation and leak rollback")


if __name__ == "__main__":
    main()
