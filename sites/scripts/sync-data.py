"""Apply validated public aggregate edits without access to paper history."""

import copy
import csv
import json
import subprocess
import sys

from paper import OUT, ROOT, SLICES, require
from release import manifest, save
from validation import load, validate

EDIT = ROOT / "data/editable"


def unique(items):
    obj = dict(items)
    require(len(items) == len(obj), "duplicate JSON key")
    return obj


def parse(text):
    return json.loads(text, object_pairs_hook=unique)


def cell(value):
    try:
        return parse(value)
    except json.JSONDecodeError:
        return value


def read_input(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        if path.suffix == ".json":
            return parse(stream.read())
        if path.suffix == ".jsonl":
            return [parse(line) for line in stream if line.strip()]
        require(path.suffix == ".csv", str(path))
        reader = csv.DictReader(stream)
        headers = reader.fieldnames
        require(headers and len(set(headers)) == len(headers) and all(headers), "CSV header")
        rows = []
        for row in reader:
            require(None not in row and None not in row.values(), "CSV row width")
            rows.append({k: cell(v) for k, v in row.items() if v != ""})
        return rows


def merge(old, new, path):
    """Deep partial object edits. Lists retain their shape and order."""
    if isinstance(old, dict):
        require(isinstance(new, dict), path + " expects object")
        for k, v in new.items():
            require(k in old, path + " unknown field " + k)
            old[k] = merge(old[k], v, path + "." + k)
        return old
    if isinstance(old, list):
        require(isinstance(new, list) and len(old) == len(new), path + " array size")
        return [merge(a, b, f"{path}[{i}]") for i, (a, b) in enumerate(zip(old, new))]
    if type(old) in (int, float):
        require(type(new) in (int, float), path + " expects number")
    else:
        require(type(new) == type(old), path + " type mismatch")
    return new


def update(name, target, edits):
    if isinstance(edits, dict):
        require(
            edits.get("meta", target["meta"]) == target["meta"], name + " provenance is read-only"
        )
        merge(target, edits, name)
        return
    require(isinstance(edits, list) and edits, name + " expects nonempty rows")
    seen = set()
    for row in edits:
        require(isinstance(row, dict), name + " invalid row")
        if name == "cliff":
            scope, level = row.pop("scope"), row.pop("level")
            require(scope in SLICES and level in target[scope], "cliff lookup")
            key = scope, level
            record = target[scope][level]
        elif name == "site-config":
            locale = row.pop("locale")
            key = locale
            record = target["locales"][locale]
        else:
            section = {
                "leaderboard": "protected",
                "cases-metrics": "cases",
                "responsibility-cue-system": "cases",
                "cross-harness": "paired",
                "taxonomy": "subcategories",
            }.get(name, "rows")
            section = row.pop("section", section)
            items = target[section]
            require(isinstance(items, list) and isinstance(items[0], dict), name + " row section")
            fields = {
                "stratified-env": ["id", "stratum"],
                "positioning": ["benchmark"],
                "contrasts": ["label", "scope"],
                "cross-harness": ["model", "scope", "test"],
            }.get(name, ["id"])
            if section == "c29Sensitivity":
                fields = ["model", "test"]
            if section == "arms":
                fields = ["id"]
            if name == "cases-metrics" and "slug" in row:
                fields = ["slug"]
            matches = [
                (i, item) for i, item in enumerate(items) if all(row[k] == item[k] for k in fields)
            ]
            require(len(matches) == 1, name + " row key must match once")
            i, record = matches[0]
            key = section, i
        require(key not in seen, name + " duplicate row " + str(key))
        seen.add(key)
        merge(record, row, name + " " + str(key))


def main():
    original = load()
    validate(original)
    data = copy.deepcopy(original)
    seen = set()
    for path in sorted(EDIT.iterdir()):
        if path.name.startswith("."):
            continue
        name = "cases-metrics" if path.stem == "cases_32" else path.stem
        require(
            name in original and name != "manifest" and name not in seen,
            "unexpected or duplicate file " + path.name,
        )
        seen.add(name)
        update(name, data[name], read_input(path))
        if data[name] != original[name]:
            data[name]["meta"]["edition"] = "edited"
    data["manifest"] = manifest(data, original["manifest"]["sourceFiles"])
    validate(data)
    backup = {p: p.read_bytes() for p in OUT.glob("*.json")}
    try:
        save(data)
        subprocess.run(
            [sys.executable, "scripts/verify-data.py", "--self-contained"], cwd=ROOT, check=True
        )
        subprocess.run(["node", "scripts/check-anti-leakage.mjs"], cwd=ROOT, check=True)
    except BaseException:
        for path, content in backup.items():
            path.write_bytes(content)
        raise
    print("Synced", len(seen), "input files. Edited datasets:", data["manifest"]["editedDatasets"])


if __name__ == "__main__":
    try:
        main()
    except (KeyError, TypeError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit("Sync aborted, prior release retained: " + str(exc))
