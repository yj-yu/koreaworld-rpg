"""Join museum facilities to the existing public register, never export full descriptions.

python -B scripts/regional-services/import-museum-facilities.py --download [--check]
"""
import argparse
from collections import defaultdict
from datetime import date
import json
from pathlib import Path
import re
import unicodedata

from portal_source import LICENSE, Table, download

ROOT = Path(__file__).resolve().parents[2] / "data/places"
SOURCE = Table(15017323, "전국박물관미술관정보표준데이터", "시설명", 600)
# Restrict to explicit amenities, never infer accessibility or opening times.
KINDS = {
    "parking": "주차장",
    "wc": "화장실",
    "nursing": "수유실",
    "cafe": "카페(?!테리|인)|커피숍|커피샵",
    "rest": "휴게실|휴게공간|쉼터",
    "locker": "물품보관|사물함",
    "shop": "기념품점|문화상품점|아트숍|아트샵",
    "experience": "체험실|체험장|체험관",
    "library": "도서실|(?<!장난감)도서관|자료실",
    "auditorium": "강당|공연장",
}
SKIP = re.compile(r"없|미설|공사|예정|불가|미보|폐[관쇄]|제외|금지|휴관|미운|제한|인근|사설|근처|주변|미비|[Xx×]|임시")
PUNCT = str.maketrans({"\u00b7": ",", "\u2014": "-", "\u2013": "-"})


def labels(value):
    text = "".join((value or "").split())
    if SKIP.search(text):
        return []
    return [key for key, pattern in KINDS.items() if re.search(pattern, text)]


def key(name, lat, lon):
    # Match the register importer, including punctuation and six decimal rounding.
    label = unicodedata.normalize("NFC", name).translate(PUNCT)
    return "".join(label.split()), round(float(lat), 6), round(float(lon), 6)


def classify(pins, records):
    if pins["url"] != SOURCE.url or pins["license"] != LICENSE:
        raise ValueError("Review museum register provenance")
    by_pin = defaultdict(list)
    for record in records:
        if record.get("lat") and record.get("lon") and record.get("name"):
            by_pin[key(record["name"], record["lat"], record["lon"])].append(record)
    rows = []
    for name, lat, lon in pins["rows"]:
        matches = by_pin[key(name, lat, lon)]
        if not matches:
            continue
        # Multiple reporting bodies can describe the same pin. Only use
        # the latest reporting date and omit conflicting classifications.
        stamp = max(date.fromisoformat(r["date"]) for r in matches)
        latest = [r for r in matches if date.fromisoformat(r["date"]) == stamp]
        operators = {r["operator"] for r in latest}
        if len(operators) != 1:
            continue
        operator = operators.pop()
        # If two equally recent rows disagree, retain only shared amenities.
        shared = set.intersection(*(set(labels(r["facilities"])) for r in latest))
        amenities = [key for key in KINDS if key in shared]
        if operator not in ("국립", "공립", "사립", "대학"):
            raise ValueError("Review museum operator classification")
        rows.append([name, lat, lon, stamp.isoformat(), operator, amenities])
    return {"version": 1, "url": SOURCE.url, "license": LICENSE,
            "fields": ["name", "lat", "lon", "date", "operator", "facilities"], "rows": rows}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    source = json.loads((ROOT / "portal-leisure.json").read_text(encoding="utf8"))
    snapshot = classify(source["groups"]["museum"], download(SOURCE, classify_museums=True))
    if len(snapshot["rows"]) < 800:
        raise ValueError("Review coverage before replacing the museum snapshot")
    text = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n"
    path = ROOT / "museum-facilities.json"
    if args.check:
        if text != path.read_text(encoding="utf8"):
            raise ValueError("Review changes in the national museum register")
    else:
        path.write_text(text, encoding="utf8", newline="\n")
    print("Museum register matches", len(snapshot["rows"]))


if __name__ == "__main__":
    main()
