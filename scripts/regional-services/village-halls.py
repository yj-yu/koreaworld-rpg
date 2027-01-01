"""Review the capped national village hall file export. Never persist raw records."""

from collections import Counter
from datetime import date
import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import get, header_codes, LICENSE, region, ROOT, Table

TABLE = Table(15114136, "전국마을회관및경로당표준데이터", "시설명", 45000)
META = f"{ROOT}/catalog/{TABLE.pk}/fileData.json"
OUT = Path(__file__).resolve().parents[2] / "data/places/village-halls.json"
KINDS = ("마을회관", "마을회관및경로당")
LABEL = re.compile(r"[가-힣0-9 ]{2,30}(?:마을회관|리회관|동회관)")
# Only the province token leaves the source reader.
PROVINCES = {
    "경기도": "경기", "강원특별자치도": "강원", "충청남도": "충남", "충청북도": "충북",
    "경상남도": "경남", "경상북도": "경북", "전북특별자치도": "전북", "전라남도": "전남",
    "부산광역시": "부산", "제주특별자치도": "제주", "전남광주통합특별시": "전남광주",
}


def select(item, fields):
    def column(name):
        return str(item.get(fields[name]) or "").strip()

    kind = column("시설유형")
    if kind not in KINDS:
        return "kind"
    if column("영업상태명") != "영업":
        return "inactive"
    name = column("시설명")
    if not LABEL.fullmatch(name) or re.search(r"\d{5}|경로당", name):
        return "label"
    province = PROVINCES.get(region(item, fields))
    if not province:
        return "region"
    try:
        lat, lon = float(column("위도")), float(column("경도"))
        if not (33 < lat < 39 and 124 < lon < 132):
            return "position"
    except ValueError:
        return "position"
    stamp = column("데이터기준일자")
    try:
        reported = date.fromisoformat(stamp)
    except ValueError:
        return "date"
    if not (2024 <= reported.year <= 2026) or reported.isoformat() != stamp:
        return "date"
    # Ignore placeholder years and dates after the register's reporting date.
    try:
        built = date.fromisoformat(column("건립일자"))
        year = built.year if 1950 <= built.year and built <= reported else 0
    except ValueError:
        year = 0
    return [name, province, round(lat * 1e6), round(lon * 1e6), KINDS.index(kind), year, stamp]


def scan(visit, read=get):
    meta = json.loads(read(META))
    if (meta.get("name") != TABLE.title or meta.get("url") != TABLE.terms or
            meta.get("license", {}).get("name") != LICENSE):
        raise ValueError("Review village hall file licence")
    h = json.loads(read(f"{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON"))
    fields = header_codes(h, TABLE)
    total = h["totalCount"]
    if total != 50000:
        raise ValueError("Review export limit before changing the sample")
    params = {"publicDataPk": TABLE.pk, "colNmList": h["tableVO"]["colNmList"],
              "totalCount": total, "svcTableNm": h["tableVO"]["svcTableNm"], "perPage": 10000}
    for page in range(1, 6):
        params["page"] = page
        records = json.loads(read(ROOT + "/download/standard.json?" + urlencode(params, doseq=True)))
        if not isinstance(records, list) or len(records) != params["perPage"]:
            raise ValueError("Incomplete village hall export")
        for record in records:
            visit(record, fields)
    return meta["dateModified"], total


def snapshot(read=get):
    rows, skipped = [], Counter()

    def visit(record, fields):
        row = select(record, fields)
        if isinstance(row, str):
            skipped[row] += 1
        else:
            rows.append(row)

    modified, total = scan(visit, read)
    if len(rows) < 3000:
        raise ValueError("Review village hall coverage")
    return {"version": 1, "source": TABLE.url, "terms": META, "licence": LICENSE,
            "modified": modified, "limit": total, "excluded": dict(sorted(skipped.items())),
            "rows": sorted(rows)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = snapshot()
    print(len(data["rows"]), data["excluded"])
    blob = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if OUT.read_bytes() != blob:
            raise ValueError("Review the register before rebuilding")
    else:
        OUT.write_bytes(blob)
