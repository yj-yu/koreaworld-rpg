"""Match only explicit sport categories to previously reviewed portal coordinates."""

import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import runpy

from portal_source import LICENSE, Table, download

validate = runpy.run_path(str(Path(__file__).with_name("import-portal.py")))["validate"]
DATA = Path(__file__).resolve().parents[2] / "data/places"
SOURCES = {
    "park": ("leisure", Table(15012890, "전국도시공원정보표준데이터", "공원명", 12000)),
    "venue": ("venues", Table(15013117, "전국공공시설개방정보표준데이터", "개방장소명", 2500)),
}
TAGS = ("농구", "배드민턴", "축구", "풋살", "족구", "테니스", "야구", "배구", "게이트볼",
        "파크골프", "탁구", "인라인", "운동기구")
UNAVAILABLE = re.compile("철거|예정|폐쇄|미설치|사용금지|사용중지|공사중|운영중단|설치계획")


def mask(value):
    text = "".join((value or "").split()).replace("배드맨턴", "배드민턴")
    if UNAVAILABLE.search(text):
        return 0
    text = re.sub("체력단련|헬스", "운동기구", text)
    # Do not match tennis inside the loanword for table tennis.
    text = text.replace("테이블테니스", "탁구")
    return sum(1 << i for i, tag in enumerate(TAGS) if tag in text)


def extract(group, table, rows):
    if group["license"] != LICENSE or group["url"] != table.url:
        raise ValueError("Recheck snapshot origin or terms")
    indices = {tuple(r): i for i, r in enumerate(group["rows"])}
    found = defaultdict(lambda: [0, 0])
    dates = set()
    for row in rows:
        bits = mask(row["sports"])
        point = validate(row)
        if not bits or not point or point[0] < "2025-01-01":
            continue
        date, *key = point
        i = indices.get(tuple(key))
        if i is None:
            continue
        if not (group["dates"][0] <= date <= group["dates"][1]):
            raise ValueError("Refresh portal snapshots first")
        dates.add(date)
        found[i][0] |= bits
        # One paid, unknown or contradictory row vetoes a free claim for
        # that category. A different sport at the same park is independent.
        if not row["free"]:
            found[i][1] |= bits
    raw = json.dumps(group["rows"], ensure_ascii=False, separators=(",", ":"))
    result = [[i, bits, bits & ~other] for i, (bits, other) in sorted(found.items())]
    return {"url": table.url, "dates": [min(dates), max(dates)],
            "sha256": hashlib.sha256(raw.encode()).hexdigest(), "rows": result}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    out = {"version": 1, "tags": TAGS}
    for kind, (name, table) in SOURCES.items():
        group = json.loads((DATA / f"portal-{name}.json").read_bytes())["groups"][kind]
        result = extract(group, table, download(table, classify_sports=True))
        print(kind, result["dates"], len(result["rows"]))
        if len(result["rows"]) < (2800 if kind == "park" else 750):
            raise ValueError("Review sport coverage before refresh")
        out[kind] = result
    path = DATA / "regional-sports.json"
    payload = (json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if payload != path.read_bytes():
            raise ValueError("Sports source has changed")
    else:
        path.write_bytes(payload)


if __name__ == "__main__":
    main()
