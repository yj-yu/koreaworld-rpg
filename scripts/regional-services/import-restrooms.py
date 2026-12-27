"""Build an archival public restroom layer from the MOIS national standard.

python -B scripts/regional-services/import-restrooms.py --download
python -B scripts/regional-services/import-restrooms.py --download --check

Keep only public sites with coordinates. No geocoding, live opening status,
operating hours, access claims, addresses or contact fields are published.
"""

import argparse
from collections import defaultdict
import importlib.util
import json
import math
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, Table, get


TABLE = Table(15012892, "전국공중화장실표준데이터", "화장실명", 12000)
TERMS = f"{ROOT}/catalog/{TABLE.pk}/standard.json"
OUT = Path(__file__).resolve().parents[2] / "data/places/regional-restrooms.json"
MIN_DISTRICT_FIELDS = {"INSTT_NM", "TOILET_NM", "TOILET_TYPE", "LATITUDE",
                       "LONGITUDE", "REFERENCE_DATE", "RDNMADR", "LNMADR"}
# Reuse the province envelopes and Korean label checks applied to libraries.
spec = importlib.util.spec_from_file_location("public_sites", Path(__file__).with_name("import-portal.py"))
public_sites = importlib.util.module_from_spec(spec)
spec.loader.exec_module(public_sites)
PRIVATE = re.compile(r"@|www\.|(?:\d[\s()./-]*){7}|담당자|연락처|[가-힣]{2,4}씨집|개인주택", re.I)
UNAVAILABLE = re.compile(r"철거|폐쇄|폐지|운영종료|사용중지|미개방|사용불가|공사중|이동식|간이화장실")
# Do not ship names of political figures or private homes as destination
# labels. The convention centre has a personal name in this dated release.
OMIT = re.compile(r"대통령|주택건물|개인소유|가정집")
EXCLUDED_SITE = (35.146744, 126.840483)


def download(read=get):
    meta = json.loads(read(TERMS))
    terms = meta.get("license")
    if (meta.get("name") != TABLE.title or not isinstance(terms, dict)
            or terms.get("name") != LICENSE):
        raise ValueError(f"Review public restroom terms at {TERMS}")
    header = json.loads(read(f"{ROOT}/download/columList.json?pk={TABLE.pk}&ext=JSON"))
    codes = {c["columCode"] for c in header["columList"]}
    count = int(header["totalCount"])
    if (header.get("fileName") != TABLE.title or not TABLE.minimum <= count <= 50000
            or not MIN_DISTRICT_FIELDS.issubset(codes)):
        raise ValueError("Review public restroom schema and coordinate availability")
    query = {"publicDataPk": TABLE.pk, "colNmList": header["tableVO"]["colNmList"],
             "totalCount": count, "svcTableNm": header["tableVO"]["svcTableNm"],
             "perPage": 10000}
    for offset in range(0, count, 10000):
        query["page"] = offset // 10000 + 1
        page = json.loads(read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
        if not isinstance(page, list) or len(page) != min(10000, count - offset):
            raise ValueError("Incomplete public restroom page")
        yield from page


def site(row):
    # Exclude mobile and temporary toilets and facilities opened to the
    # public by other establishments. Do not infer categories from names.
    if row.get("TOILET_TYPE") != "공중화장실":
        return None
    parts = [(row.get(k) or "").strip() for k in ("RDNMADR", "LNMADR", "INSTT_NM")]
    if any(p.startswith("서울") for p in parts):
        return None
    name = " ".join((row.get("TOILET_NM") or "").split())
    compact = name.replace(" ", "")
    if (compact in {"기타", "미상", "없음", "해당없음"} or PRIVATE.search(name)
            or UNAVAILABLE.search(compact) or OMIT.search(compact)):
        return None
    region = next((p for p in parts if p.replace("전라", "전").startswith(tuple(public_sites.ENVELOPES))), "")
    point = public_sites.validate({
        "province": region, "name": name, "lat": row.get("LATITUDE"),
        "lon": row.get("LONGITUDE"), "date": row["REFERENCE_DATE"],
    })
    if point and point[2:] != EXCLUDED_SITE:
        return point
    return None


def places(records):
    """Prefer a reported point, never an average inside an adjacent road."""
    pins = defaultdict(set)
    selected = []
    total = 0
    for row in records:
        total += 1
        candidate = site(row)
        if candidate:
            _, name, lat, lon = candidate
            pins[lat, lon].add(name.replace(" ", ""))
            selected.append(candidate)
    seen = defaultdict(list)
    result = []
    for point in sorted(selected, reverse=True):
        _, name, lat, lon = point
        if len(pins[lat, lon]) >= 3:
            continue
        # Adjacent facilities at separate entrances can be legitimate.
        # Merge only matching names within a short distance.
        key = name.replace(" ", "")
        if any(math.hypot((a - lat) * 110950, (b - lon) * 88237) < 20 for a, b in seen[key]):
            continue
        seen[key].append((lat, lon))
        result.append(point)
    return total, result


def snapshot(records):
    total, points = places(records)
    if len(points) < TABLE.minimum:
        raise ValueError("Review public restroom coverage before replacing snapshot")
    return {
        "version": 1, "title": TABLE.title, "license": LICENSE,
        "url": TABLE.url, "terms": TERMS, "inputRows": total,
        "dates": [points[-1][0], points[0][0]],
        "fields": ["name", "lat", "lon"],
        "rows": sorted([name, lat, lon] for _, name, lat, lon in points),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", required=True, action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = snapshot(download())
    payload = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if OUT.read_text(encoding="utf-8") != payload:
            raise SystemExit("Public restroom data changed. Review before replacing snapshot.")
    else:
        OUT.write_text(payload, encoding="utf-8")
    print(result["inputRows"], "read,", len(result["rows"]), "retained,", *result["dates"])
