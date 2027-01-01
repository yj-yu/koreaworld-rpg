"""Project reviewed public venues, never event descriptions or contacts.

python -B scripts/regional-services/import-festival-venues.py --download [--check]
python -B tests/festival-venues-import.py

Review the administrative polygons and game locations before updating
data/places/festival-venues-reviewed.json. Only exact matches are written.
"""
import argparse
from datetime import date
import json
from math import floor
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, Table, get


TABLE = Table(15013104, "전국문화축제표준데이터", "개최장소", 900)
FOLDER = Path(__file__).resolve().parents[2] / "data/places"
FIELDS = ["province", "district", "name", "lat", "lon", "start", "reference", "kind"]
COLUMNS = {
    TABLE.name: "OPAR", "위도": "LATITUDE", "경도": "LONGITUDE",
    "축제시작일자": "FSTVL_START_DATE", "데이터기준일자": "REFERENCE_DATE",
    "소재지도로명주소": "RDNMADR", "소재지지번주소": "LNMADR",
}
PROVINCES = {
    "강원도": "강원", "강원특별자치도": "강원", "경기도": "경기",
    "경상남도": "경남", "경상북도": "경북", "광주광역시": "전남광주",
    "대구광역시": "대구", "대전광역시": "대전", "부산광역시": "부산",
    "울산광역시": "울산", "인천광역시": "인천", "전라남도": "전남광주",
    "전라북도": "전북", "전북특별자치도": "전북", "전남광주통합특별시": "전남광주",
    "제주특별자치도": "제주", "충청남도": "충남", "충청북도": "충북",
    "세종특별자치시": "세종", "충남": "충남",
}
SUFFIXES = (
    "공원", "광장", "박물관", "미술관", "전시관", "운동장", "체육관",
    "생태원", "문화회관", "예술회관", "예술의전당", "기념관", "수목원",
    "야외무대", "문학관", "전통시장", "문화센터", "해수욕장", "관광지", "유원지",
)


def project(item):
    address = item.get("RDNMADR") or item.get("LNMADR")
    raw = item.get("OPAR")
    if not isinstance(address, str) or not isinstance(raw, str) or len(raw.strip()) > 45:
        return None
    parts = address.split()
    if len(parts) < 2 or parts[0] not in PROVINCES:
        return None
    name = "".join(unicodedata.normalize("NFC", raw).split())
    name = re.sub("(일원|일대|주변)$", "", name)
    if (not re.fullmatch("[가-힣0-9]{4,18}", name) or not name.endswith(SUFFIXES)
            or re.search(r"[0-9]{4}|전화|온라인|폐관|폐쇄|휴관|공사중", name)):
        return None
    try:
        start = date.fromisoformat(item.get("FSTVL_START_DATE"))
        reference = date.fromisoformat(item.get("REFERENCE_DATE"))
        lat, lon = float(item.get("LATITUDE")), float(item.get("LONGITUDE"))
    except (TypeError, ValueError, OverflowError):
        return None
    if not (2023 <= start.year <= 2026 and 33 < lat < 39 and 124 < lon < 132):
        return None
    # Same projection and half-up rounding as scripts/lib/korea-cells.mjs.
    x = floor((lon - 126.978) * 88237.38064104556 + 0.5)
    z = floor((37.5665 - lat) * 110950 + 0.5)
    return (name, x, z), parts[:3], (start.isoformat(), reference.isoformat(), lat, lon)


def matches(district, parts):
    province, *county = district.split()
    if not county or province != PROVINCES[parts[0]] or county[0] != parts[1]:
        return False
    return (len(county) == 1 or len(parts) == 2 or not parts[2].endswith("구")
            or county[1] == parts[2])


def download(reviewed, read=get, table=TABLE):
    allowed = {}
    for r in reviewed:
        key = (r["name"], r["x"], r["z"])
        if (key in allowed or type(r["x"]) is not int or type(r["z"]) is not int
                or not re.fullmatch("[가-힣]+ [가-힣]+(?: [가-힣]+)?", r["district"])
                or r["kind"] not in {"park", "sport", "civic"}):
            raise ValueError("Duplicate or invalid venue in review list")
        allowed[key] = (r["district"], r["kind"])
    if not allowed:
        raise ValueError("Empty venue review list")
    if not re.search(r"이용허락범위\s*제한 없음", read(table.terms)):
        raise ValueError("Recheck terms at " + table.terms)
    head = json.loads(read(f"{ROOT}/download/columList.json?pk={table.pk}&ext=JSON"))
    codes = {c["columNm"]: c["columCode"] for c in head["columList"]}
    if head["fileName"] != table.title or not COLUMNS.items() <= codes.items():
        raise ValueError("Unexpected festival table or schema")
    total = int(head["totalCount"])
    if not table.minimum <= total <= 50000:
        raise ValueError("Review festival export size")
    size = 10000
    query = {
        "publicDataPk": table.pk, "colNmList": head["tableVO"]["colNmList"],
        "totalCount": total, "svcTableNm": head["tableVO"]["svcTableNm"], "perPage": size,
    }
    selected = {}
    for offset in range(0, total, size):
        query["page"] = offset // size + 1
        page = json.loads(read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
        if not isinstance(page, list) or len(page) != min(size, total - offset):
            raise ValueError("Incomplete festival export")
        for item in page:
            if not isinstance(item, dict):
                raise ValueError("Unexpected festival record")
            row = project({k.upper(): v for k, v in item.items()})
            if not row:
                continue
            key, parts, fields = row
            if key in allowed and matches(allowed[key][0], parts):
                # Deterministic latest occurrence, independent of page order.
                selected[key] = max(selected.get(key, ()), (*fields, parts[0]))
    missing = allowed.keys() - selected.keys()
    if missing:
        raise ValueError(f"Review {len(missing)} unmatched venues: {sorted(missing)[:3]}")
    rows = []
    for key, (district, kind) in allowed.items():
        start, reference, lat, lon, province = selected[key]
        rows.append([province, district, key[0], lat, lon, start, reference, kind])
    return {
        "version": 1, "title": table.title, "url": table.url, "terms": table.terms,
        "license": LICENSE, "inputRows": total, "fields": FIELDS, "rows": sorted(rows),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    reviewed = FOLDER / "festival-venues-reviewed.json"
    output = FOLDER / "festival-venues.json"
    result = download(json.loads(reviewed.read_text(encoding="utf-8-sig")))
    text = json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        if output.read_text(encoding="utf-8") != text:
            raise SystemExit("Festival venue projection has changed")
    else:
        output.write_text(text, encoding="utf-8", newline="\n")
    print(f"Projected {len(result['rows'])} venue records from {result['inputRows']} source records")


if __name__ == "__main__":
    main()
