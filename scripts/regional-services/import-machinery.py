"""Offline import for the estimated machine yards drawn by the town renderer.

Run from the repository root with python scripts/regional-services/import-machinery.py
--as-of YYYY-MM-DD. Only coordinates, district keys and record dates leave this process.
"""
import argparse
from datetime import date, timedelta
import json
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, Table, get


SOURCE = Table(15017325, "전국농기계임대정보표준데이터", "사업소명", 400)
TARGET = Path(__file__).resolve().parents[2] / "data/places/official-machinery.json"
COUNTS = (
    "TRCTOR_HOLD_CO", "CULTVT_HOLD_CO", "MANAGE_HOLD_CO", "HARVEST_HOLD_CO",
    "THRESHER_HOLD_CO", "PLANTER_HOLD_CO", "TRANSPLANT_HOLD_CO", "RCEPNT_HOLD_CO",
)
PROVINCES = {
    "경기도": "경기", "충청남도": "충남", "충청북도": "충북",
    "강원특별자치도": "강원", "전북특별자치도": "전북", "전라남도": "전남",
    "경상북도": "경북", "경상남도": "경남", "제주특별자치도": "제주",
    "인천광역시": "인천", "대구광역시": "대구", "울산광역시": "울산",
    "부산광역시": "부산", "광주광역시": "광주", "대전광역시": "대전",
}


def records(read=get):
    if not re.search(r"이용허락범위\s*제한 없음", read(SOURCE.terms)):
        raise ValueError("Recheck the national machinery register terms")
    header = json.loads(read(f"{ROOT}/download/columList.json?pk={SOURCE.pk}&ext=JSON"))
    fields = {column["columCode"] for column in header["columList"]}
    required = {"LONGITUDE", "LATITUDE", "RDNMADR", "LNMADR", "REFERENCE_DATE", *COUNTS}
    if header["fileName"] != SOURCE.title or not required <= fields:
        raise ValueError("Unexpected machinery register schema")
    total = int(header["totalCount"])
    if not SOURCE.minimum <= total <= 10000:
        raise ValueError("Review register size before changing pagination")
    table = header["tableVO"]
    query = dict(publicDataPk=SOURCE.pk, colNmList=table["colNmList"], totalCount=total,
                 svcTableNm=table["svcTableNm"], perPage=10000, page=1)
    rows = json.loads(read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
    if not isinstance(rows, list) or len(rows) != total:
        raise ValueError("Incomplete machinery register")
    return rows


def project(row, as_of):
    try:
        lat, lon = (float(row[k]) for k in ("LATITUDE", "LONGITUDE"))
        stamp = date.fromisoformat(row["REFERENCE_DATE"])
    except (TypeError, ValueError):
        return None
    if not 33 <= lat <= 38.9 or not 124 <= lon <= 132:
        return None
    if not as_of - timedelta(days=365) <= stamp <= as_of:
        return None
    if not any(str(row.get(k)).isdecimal() and int(row[k]) > 0 for k in COUNTS):
        return None
    # Store no street address or contact details. Use only an explicit county or
    # city, then cross-check it against the game's SGIS layers before placement.
    address = (row.get("RDNMADR") or row.get("LNMADR") or "").split()
    if len(address) < 2 or not re.fullmatch("[가-힣]{1,8}[시군구]", address[1]):
        return None
    province, district = address[:2]
    if province == "전남광주통합특별시":
        label = "광주" if district.endswith("구") else "전남"
    else:
        label = PROVINCES.get(province)
    if not label:
        return None
    return [round(lat, 6), round(lon, 6), stamp.isoformat(), label, district]


def snapshot(rows, as_of):
    sites = [point for row in rows if (point := project(row, as_of))]
    sites.sort(key=lambda r: (r[0], r[1], r[3], r[4], r[2]))
    return dict(version=1, title=SOURCE.title, url=SOURCE.url, terms=SOURCE.terms,
                license=LICENSE, asOf=as_of.isoformat(), inputRows=len(rows),
                fields=["lat", "lon", "referenceDate", "province", "district"], rows=sites)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--as-of", required=True, type=date.fromisoformat)
    args = parser.parse_args()
    data = snapshot(records(), args.as_of)
    if len(data["rows"]) < 250:
        raise ValueError("Review unexpectedly low coverage")
    TARGET.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                      encoding="utf-8", newline="\n")
    print(len(data["rows"]), "recent candidates from", data["inputRows"], "public records")
