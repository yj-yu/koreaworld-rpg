"""Join museum facilities to the existing public register, never export full descriptions.

python -B scripts/regional-services/import-museum-facilities.py --download [--check]
"""
import argparse
from collections import defaultdict
from datetime import date, timedelta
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
# Match whole tokens in the portal's plus-separated facility list.
# Use neither generic accessibility mentions nor wheelchair counts as loan offers.
MOBILITY = {
    "accessibleWC": r"장애인(?:용)?화장실|화장실\(장애인용포함\)",
    "reservedParking": r"장애인주차(?:구역|장|시설)",
    "lift": r"승강기|엘리베이터|장애인시설\(승강기\)|장애인엘리베이터|장애인및노약자를위한엘리베이터",
    "wheelchairLift": r"(?:장애인)?휠체어리프트",
    "wheelchairLoan": r"(?:유모차(?:/|및))?휠체어대여",
    "wheelchairService": r"휠체어제공",
}
SKIP = re.compile(r"없|미설|공사|예정|불가|미보|폐[관쇄]|제외|금지|휴관|미운|제한|인근|사설|근처|주변|미비|[Xx×]|임시")
PUNCT = str.maketrans({"\u00b7": ",", "\u2014": "-", "\u2013": "-"})


def labels(value):
    text = "".join((value or "").split())
    if SKIP.search(text):
        return []
    found = [key for key, pattern in KINDS.items() if re.search(pattern, text)]
    if not re.search(r"중단|종료|폐지|고장|점검|미제공|중지|취소|미대여|아님|불능|문의|미설치", text):
        tokens = text.split("+")
        found.extend(key for key, pattern in MOBILITY.items()
                     if any(re.fullmatch(f"(?:{pattern})(?:등)?", token) for token in tokens))
    return found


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
        amenities = [key for key in (*KINDS, *MOBILITY) if key in shared]
        if operator not in ("국립", "공립", "사립", "대학"):
            raise ValueError("Review museum operator classification")
        rows.append([name, lat, lon, stamp.isoformat(), operator, amenities])
    return {"version": 1, "url": SOURCE.url, "license": LICENSE,
            "fields": ["name", "lat", "lon", "date", "operator", "facilities"], "rows": rows}


PROVINCES = {
    "경기도": "경기", "강원특별자치도": "강원", "전북특별자치도": "전북", "전라북도": "전북",
    "전라남도": "전남", "전남광주통합특별시": "전남", "경상북도": "경북", "경상남도": "경남",
    "충청북도": "충북", "충청남도": "충남", "제주특별자치도": "제주",
}


def ward_snapshot(records, pages):
    index = defaultdict(list)
    for row in records:
        if row["lat"] and row["lon"] and row["name"]:
            index[key(row["name"], row["lat"], row["lon"])].append(row)
    result = []
    for page in pages:
        for (city, name, lat, lon), code in zip(page["rows"], page["facts"], strict=True):
            rows = index[key(name, lat, lon)]
            stamp = (date(2019, 1, 1) + timedelta(days=code // 4096)).isoformat()
            owner = ("국립", "공립", "사립", "대학")[code % 4]
            if not rows or max(item["date"] for item in rows) != stamp:
                continue
            if {item["operator"] for item in rows if item["date"] == stamp} != {owner}:
                continue
            areas = {row["area"] for row in rows}
            if len(areas) != 1:
                continue
            area = areas.pop()
            if len(area) != 3 or area[1] != city or PROVINCES.get(area[0]) != page["province"]:
                continue
            if city.endswith("시") and re.fullmatch("[가-힣]{1,5}구", area[2]):
                result.append([name, lat, lon, stamp, page["province"], city, area[2]])
    return {"source": SOURCE.url, "license": LICENSE,
            "fields": ["name", "lat", "lon", "date", "province", "district", "ward"], "rows": result}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--wards", action="store_true", help="Also reconcile wards against published pages")
    args = parser.parse_args()
    source = json.loads((ROOT / "portal-leisure.json").read_text(encoding="utf8"))
    records = download(SOURCE, classify_museums=True)
    snapshot = classify(source["groups"]["museum"], records)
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
    if args.wards:
        folder = ROOT.parents[1] / "public/data/museum-local"
        pages = (json.loads((folder / (code + ".json")).read_text(encoding="utf8"))
                 for code in "gw gg gb gn cb cn jb jn jj".split())
        wards = ward_snapshot(records, pages)
        path = ROOT / "museum-wards.json"
        text = json.dumps(wards, ensure_ascii=False, separators=(",", ":")) + "\n"
        if args.check:
            if text != path.read_text(encoding="utf8"):
                raise ValueError("Review address changes in the museum register")
        elif wards["rows"]:
            path.write_text(text, encoding="utf8", newline="\n")
        else:
            raise ValueError("Missing museum ward coverage")
        print("Museum ward matches", len(wards["rows"]))


if __name__ == "__main__":
    main()
