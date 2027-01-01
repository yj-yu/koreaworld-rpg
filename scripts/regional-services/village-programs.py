"""Keep official categories aligned with the reviewed village coordinates.

The position in the source list is meaningful only for the recorded checksum.
Discard program names, personal details and contact fields.
"""
import argparse
from collections import defaultdict
from dataclasses import replace
import hashlib
import json
from pathlib import Path
import runpy

from portal_source import TABLES, download

PORTAL = runpy.run_path(str(Path(__file__).with_name("import-portal.py")))
ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data/places/portal-regions.json"
OUT = SOURCE.with_name("village-programs.json")

# Bit positions must match the guide's program choices. The source uses
# compound categories, including nested parentheses and plus separators.
TAGS = {
    "farming": ("영농체험", "농작물경작체험"),
    "craft": ("만들기",),
    "food": ("먹거리", "음식"),
    "rural": ("농촌생활",),
    "nature": ("자연생태",),
    "rest": ("건강\u00b7휴양체험",),
    "games": ("놀이체험",),
    "heritage": ("전통문화",),
    "festival": ("축제\u00b7테마체험",),
    "fishing": ("어촌생활",),
    "sports": ("레포츠",),
}


def categories(text):
    compact = "".join((text or "").split())
    return sum(1 << bit for bit, labels in enumerate(TAGS.values())
               if any(label in compact for label in labels))


def extract(group, records):
    if PORTAL["snapshot"](TABLES["village"], records) != group:
        raise ValueError("Review the new portal village coordinates before updating categories")
    masks = defaultdict(set)
    for record in records:
        point = PORTAL["validate"](record)
        if point:
            masks[point[1:]].add(categories(record["programs"]))
    values = []
    for row in group["rows"]:
        matches = masks[tuple(row)]
        if len(matches) != 1:
            raise ValueError("Ambiguous program categories")
        values.append(next(iter(matches)))
    raw = json.dumps(group["rows"], separators=(",", ":"), ensure_ascii=False)
    return {"version": 1, "source": group["url"], "dates": group["dates"],
            "rowsSha256": hashlib.sha256(raw.encode()).hexdigest(),
            "tags": list(TAGS), "values": values}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    group = json.loads(SOURCE.read_bytes())["groups"]["village"]
    table = replace(TABLES["village"], village_programs=True)
    data = extract(group, download(table))
    payload = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if payload != OUT.read_bytes():
            raise ValueError("Program categories changed")
    else:
        OUT.write_bytes(payload)
    print(sum(bool(value) for value in data["values"]), "villages with known categories")


if __name__ == "__main__":
    main()
