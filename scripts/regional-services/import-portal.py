"""Refresh offline regional data from the national standard tables.

python scripts/regional-services/import-portal.py --download
python scripts/regional-services/import-portal.py --download --check
"""

import argparse
from collections import defaultdict
from datetime import date
import json
import math
from pathlib import Path
import re
import unicodedata

from portal_source import LICENSE, TABLES, Table, download


TARGET = Path(__file__).resolve().parents[2] / "data/places/portal-regions.json"
# Broad plausibility envelopes, not boundaries. Retain Baengnyeong, Ulleung,
# Marado, and remote islands along the west and south coasts.
ENVELOPES = {
    "강원": (36.9, 38.68, 127.0, 129.5),
    "경기": (36.8, 38.4, 126.2, 128.0),
    "경상남": (34.4, 36.0, 127.4, 129.4),
    "경상북": (35.4, 37.7, 127.6, 131.97),
    "광주": (34.9, 35.4, 126.5, 127.2),
    "대구": (35.5, 36.45, 128.2, 129.0),
    "대전": (36.1, 36.7, 127.1, 127.8),
    "부산": (34.8, 35.5, 128.6, 129.5),
    "세종": (36.3, 36.8, 126.9, 127.6),
    "울산": (35.2, 35.9, 128.9, 129.7),
    "인천": (36.8, 38.1, 124.48, 126.9),
    "전남": (33.9, 35.7, 124.8, 128.0),
    "전북": (35.1, 36.3, 125.8, 128.0),
    "제주": (33.02, 33.99, 126.0, 127.2),
    "충청남": (35.9, 37.3, 125.4, 127.9),
    "충청북": (35.8, 37.4, 127.1, 128.8),
}
REJECT = re.compile(r"폐관|휴관|폐업|휴업|미운영|운영중단|[<>]|(?:\d[\s-]*){9}|https?://", re.I)
PUNCT = str.maketrans({"\u00b7": ",", "\u2014": "-", "\u2013": "-"})


def validate(row):
    province = row["province"].replace("전라", "전")
    area = next((k for k in ENVELOPES if province.startswith(k)), None)
    if not area:
        return None
    name = " ".join(unicodedata.normalize("NFC", row["name"] or "").split()).translate(PUNCT)
    key = name.replace(" ", "")
    if not 2 <= len(name) <= 80 or not name.isprintable() or not re.search("[가-힣]", name) or REJECT.search(key):
        return None
    try:
        lat, lon = round(float(row["lat"]), 6), round(float(row["lon"]), 6)
    except (ValueError, TypeError):
        return None
    south, north, west, east = ENVELOPES[area]
    if not (south <= lat <= north and west <= lon <= east):
        return None
    return date.fromisoformat(row["date"]).isoformat(), name, lat, lon


def clean(rows):
    # Several authorities may report one site. Prefer the newest coordinate
    # rather than averaging points across a road, water or a park boundary.
    candidates = [v for r in rows if (v := validate(r))]
    sites = defaultdict(set)
    for _, name, lat, lon in candidates:
        sites[lat, lon].add(name.replace(" ", ""))
    accepted = defaultdict(list)
    for record in sorted(candidates, reverse=True):
        _, name, lat, lon = record
        if len(sites[lat, lon]) >= 3:
            continue  # unrelated listings sharing a likely administrative default
        key = re.sub(r"\([^)]*\)", "", name.replace(" ", "")) or name
        if any(math.hypot((lat - x[2]) * 110950, (lon - x[3]) * 88237) < 100
               for x in accepted[key]):
            continue
        accepted[key].append(record)
    return sorted(record for group in accepted.values() for record in group)


def snapshot(table, records):
    points = clean(records)
    if len(points) < table.minimum:
        raise ValueError(f"Review coverage of {table.title}")
    return {
        "title": table.title,
        "url": table.url,
        "terms": table.terms,
        "license": LICENSE,
        "dates": [points[0][0], points[-1][0]],
        "inputRows": len(records),
        "rows": sorted([name, lat, lon] for _, name, lat, lon in points),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    subset = parser.add_mutually_exclusive_group()
    subset.add_argument("--venues", action="store_true",
                        help="Use the parent public venue, without room and booking details")
    subset.add_argument("--leisure", action="store_true",
                        help="Refresh only public parks and museums")
    args = parser.parse_args()
    tables, target = TABLES, TARGET
    if args.leisure:
        target = TARGET.with_name("portal-leisure.json")
        tables = {
            "museum": Table(15017323, "전국박물관미술관정보표준데이터", "시설명", 600),
            "park": Table(15012890, "전국도시공원정보표준데이터", "공원명", 12000),
        }
    if args.venues:
        target = TARGET.with_name("portal-venues.json")
        tables = {"venue": Table(15013117, "전국공공시설개방정보표준데이터", "개방장소명", 2500)}
    groups = {}
    for kind, table in tables.items():
        batch = groups[kind] = snapshot(table, download(table))
        print(kind, batch["inputRows"], "read,", len(batch["rows"]), "kept")
    data = {"version": 1, "fields": ["name", "lat", "lon"], "groups": groups}
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if target.read_text(encoding="utf-8") != text:
            raise SystemExit("Public tables changed, review and regenerate the snapshot")
    else:
        target.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main()
