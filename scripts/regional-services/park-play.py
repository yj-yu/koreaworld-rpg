"""Identify explicitly listed play equipment in the urban park register."""

from collections import defaultdict
from pathlib import Path
import argparse
import hashlib
import json
import re
import runpy

from portal_source import LICENSE, Table, download

DATA = Path(__file__).resolve().parents[2] / "data/places"
TABLE = Table(15012890, "전국도시공원정보표준데이터", "공원명", 12000)
KINDS = ("조합놀이대", "그네", "시소", "미끄럼틀", "흔들놀이기구", "놀이터")
# Accept affirmative, delimited entries with optional positive quantities.
# A swing guard, a sand surface or a park classification implies no equipment.
TOKEN = re.compile(r"(조합놀이대|그네|시소|미끄럼틀|흔들놀이기구|어린이놀이터|놀이터)"
                   r"(?:[1-9][0-9]?(?:개소|개|대|조)?|\([1-9][0-9]?\)|등(?:[1-9][0-9]?개)?|외[1-9][0-9]?종)?")
validate = runpy.run_path(str(Path(__file__).with_name("import-portal.py")))["validate"]


def equipment(text):
    if not isinstance(text, str) or re.search("철거|폐쇄|예정|금지|미설치|없음|불가|공사|중단", text):
        return 0
    flags = 0
    for word in re.split(r"[+,;/]", text):
        token = TOKEN.fullmatch("".join(word.split()))
        if token:
            item = token[1]
            flags |= 1 << KINDS.index("놀이터" if item == "어린이놀이터" else item)
    return flags


def project(group, records):
    if group["url"] != TABLE.url or group["license"] != LICENSE:
        raise ValueError("Review urban park source")
    matches = defaultdict(set)
    for row in records:
        point = validate(row)
        if not point:
            continue
        date, name, lat, lon = point
        if not group["dates"][0] <= date <= group["dates"][1]:
            raise ValueError("Refresh reviewed park positions first")
        matches[name, lat, lon].add((date, equipment(row["play"])))
    kept = []
    for i, pin in enumerate(group["rows"]):
        values = matches[tuple(pin)]
        if len(values) == 1:
            date, flags = next(iter(values))
            if flags and date >= "2025-01-01":
                kept.append([i, date, flags])
    raw = json.dumps(group["rows"], ensure_ascii=False, separators=(",", ":")).encode()
    return {"version": 1, "url": TABLE.url, "kinds": KINDS,
            "sha256": hashlib.sha256(raw).hexdigest(), "records": kept}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    group = json.loads((DATA / "portal-leisure.json").read_text(encoding="utf8"))["groups"]["park"]
    result = project(group, download(TABLE, play_equipment=True))
    if len(result["records"]) < 3000:
        raise ValueError("Review park equipment data loss")
    print(len(result["records"]), "reviewed park equipment records")
    target = DATA / "park-play.json"
    payload = json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        if target.read_text(encoding="utf8") != payload:
            raise SystemExit("Park equipment changed")
    else:
        target.write_bytes(payload.encode())
