"""Join the dated national desk register to already reviewed regional pins."""
from collections import defaultdict
import importlib.util
import json
from pathlib import Path
import re
import sys

from portal_source import TABLES, download

SPEC = importlib.util.spec_from_file_location("portal", Path(__file__).with_name("import-portal.py"))
portal = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(portal)
DATA = Path(__file__).resolve().parents[2] / "data/places"
TABLE = TABLES["touristinfo"]


def minutes(text):
    match = re.fullmatch(r"([01]\d|2[0-3]):([0-5]\d)", (text or "").strip())
    if match:
        return int(match[1]) * 60 + int(match[2])


def window(pair):
    start, stop = map(minutes, pair)
    if start is None or stop is None or stop <= start:
        return None
    return [start, stop]


def service(record):
    # Blank and conflicting fields stay unknown. Never infer current staffing.
    languages = "".join({"Y": "Y", "N": "N"}.get((v or "").strip(), "?")
                        for v in record["languages"])
    return [*languages, window(record["summer"]), window(record["winter"]),
            (record["holidays"] or "").strip() == "연중무휴"]


def join(records, pins):
    latest = defaultdict(list)
    for row in records:
        result = portal.validate(row)
        if not result:
            continue
        day, *key = result
        group = latest[tuple(key)]
        if group and day < group[0][0]:
            continue
        if group and day > group[0][0]:
            group.clear()
        group.append((day, service(row)))
    result = []
    for pin in pins:
        group = latest[tuple(pin)]
        if not group:
            raise ValueError("Refresh and review the regional pin register first")
        facts = [record[1] for record in group]
        languages = "".join(value if all(f[i] == value for f in facts) else "?"
                            for i, value in enumerate(facts[0][:3]))
        hours = [facts[0][i] if all(f[i] == facts[0][i] for f in facts) else None
                 for i in (3, 4)]
        result.append([*pin, group[0][0], languages, *hours, all(f[5] for f in facts)])
    return result


def main():
    source = json.loads((DATA / "portal-regions.json").read_bytes())["groups"]["touristinfo"]
    if source["url"] != TABLE.url or source["title"] != TABLE.title:
        raise ValueError("Check desk provenance")
    rows = join(download(TABLE, classify_desks=True), source["rows"])
    snapshot = dict(version=1, source=TABLE.url, terms=TABLE.terms, license=source["license"],
                    fields=["name", "lat", "lon", "date", "enJaZh", "summer", "winter", "daily"],
                    rows=rows)
    body = (json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    target = DATA / "tourism-desks.json"
    if "--check" in sys.argv:
        if body != target.read_bytes():
            raise ValueError("Review updated tourist desk records")
    else:
        target.write_bytes(body)
    print(len(rows), "matched desks", [sum(row[4][i] == "Y" for row in rows) for i in range(3)],
          "hours", sum(bool(row[5] and row[6]) for row in rows), "daily", sum(row[7] for row in rows))


if __name__ == "__main__":
    main()
