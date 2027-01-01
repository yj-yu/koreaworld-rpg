"""Offline extraction of two public standard tables. Do not store contact data."""

from argparse import ArgumentParser
from datetime import date
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen


ROOT = "https://www.data.go.kr"
TARGET = Path(__file__).resolve().parents[2] / "data/amenities/regional-bicycles.json"
TABLES = [
    (15017318, "전국자전거보관소표준데이터", "CSTDY_CO", 7000),
    (15017319, "전국자전거대여소표준데이터", "HOLDER_CO", 1000),
]
RIGHTS = "이용허락범위 제한 없음"


def read(url):
    with urlopen(url, timeout=60) as response:
        data = response.read(16_777_217)
    if len(data) > 16_777_216:
        raise ValueError("Unexpected public table size")
    return json.loads(data)


def pages(pk, title):
    schema = read(f"{ROOT}/catalog/{pk}/standard.json")
    terms = read(f"{ROOT}/catalog/{pk}/fileData.json") if pk == 15017319 else schema
    license_info = terms.get("license") if isinstance(terms, dict) else None
    if (not isinstance(schema, dict) or schema.get("name") != title
            or not isinstance(license_info, dict) or license_info.get("name") != RIGHTS):
        raise ValueError(f"Review terms and title for {pk}")
    meta = read(f"{ROOT}/download/columList.json?pk={pk}&ext=JSON")
    total = int(meta["totalCount"])
    if meta["fileName"] != title or not 0 < total <= 50000:
        raise ValueError("Unexpected portal response")
    for i in range(0, total, 10000):
        query = {"publicDataPk": pk, "colNmList": meta["tableVO"]["colNmList"],
                 "totalCount": total, "svcTableNm": meta["tableVO"]["svcTableNm"],
                 "perPage": 10000, "page": i // 10000 + 1}
        rows = read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True))
        if not isinstance(rows, list) or len(rows) != min(10000, total - i):
            raise ValueError("Incomplete bicycle export")
        yield from rows


def extract(input_rows, field):
    points = {}
    for item in input_rows:
        if any((item.get(k) or "").strip().startswith("서울") for k in ("RDNMADR", "LNMADR", "INSTT_NM")):
            continue
        try:
            lat, lon = float(item.get("LATITUDE")), float(item.get("LONGITUDE"))
        except (ValueError, TypeError):
            continue
        if not (33.02 <= lat <= 38.68 and 124.48 <= lon <= 131.97):
            continue
        try:
            day = date.fromisoformat(item.get("REFERENCE_DATE")).isoformat()
        except (TypeError, ValueError):
            raise ValueError("Invalid bicycle reference date") from None
        raw = str(item.get(field) or "").strip().lstrip("0")
        value = int(raw) if len(raw) <= 5 and raw.isdecimal() else 0
        capacity = value if 0 < value <= 65535 else None
        # Two bits per facility: 0 unknown, 1 absent, 2 present.
        flags = 0
        for i, k in enumerate(("AWNINGS_YN", "AIR_INJECTOR_YN", "REPAIR_STAND_YN")):
            answer = str(item.get(k) or "").strip().upper()
            flags |= {"Y": 2, "N": 1}.get(answer, 0) << (i * 2)
        key = (round(lat * 1000000), round(lon * 1000000))
        # Some exports contain repeated pins. Do not sum capacities at one
        # position. Select a complete record from the newest reported date.
        rank = (day, capacity or 0, flags)
        if key not in points or rank > points[key]:
            points[key] = rank
    return points


def snapshot():
    groups = []
    for pk, title, field, minimum in TABLES:
        points = extract(pages(pk, title), field)
        if len(points) < minimum:
            raise ValueError(f"Review coverage for {pk}")
        dates = sorted({x[0] for x in points.values()})
        days = {d: i for i, d in enumerate(dates)}
        rows = [[lat, lon, count or None, flags, days[day]]
                for (lat, lon), (day, count, flags) in sorted(points.items())]
        groups.append({"id": pk, "title": title, "license": RIGHTS,
                       "url": f"{ROOT}/data/{pk}/standard.do", "dates": dates, "rows": rows})
        print(pk, len(rows), dates[0], dates[-1])
    return {"version": 1, "fields": ["latE6", "lonE6", "spaces", "features", "dateIndex"], "groups": groups}


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("--download", required=True, action="store_true")
    p.add_argument("--check", action="store_true")
    args = p.parse_args()
    result = json.dumps(snapshot(), ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if TARGET.read_text(encoding="utf-8") != result:
            raise SystemExit("Bicycle data changed. Review before replacing.")
    else:
        TARGET.write_text(result, encoding="utf-8")
