"""Keep only calendar dates and municipal joins from the two public registers."""

import argparse
from collections import defaultdict
from datetime import date
import json
from pathlib import Path
import re
from runpy import run_path
from urllib.parse import urlencode

from portal_source import ROOT, Table, get

PROVINCES = run_path(str(Path(__file__).with_name("import-festival-venues.py")))["PROVINCES"]
TABLES = [
    (Table(15013104, "전국문화축제표준데이터", "개최장소", 900), "FSTVL"),
    (Table(15013106, "전국공연행사정보표준데이터", "장소", 9000), "EVENT"),
]
OUTPUT = Path(__file__).resolve().parents[2] / "data/places/culture-dates.json"


def project(row, prefix):
    try:
        start = date.fromisoformat(row[prefix + "_START_DATE"])
        end = date.fromisoformat(row[prefix + "_END_DATE"])
        address = (row["RDNMADR"].strip() or row["LNMADR"].strip()).split()
        lat, lon = float(row["LATITUDE"]), float(row["LONGITUDE"])
    except (AttributeError, TypeError, ValueError):
        return None
    if not (date(2018, 1, 1) <= start <= end < date(2026, 12, 1)
            and 33 < lat < 39 and 124 < lon < 132):
        return None
    if len(address) < 2 or address[0] not in PROVINCES:
        return None
    region = PROVINCES[address[0]]
    parts = [region]
    if region != "세종":
        if not re.fullmatch("[가-힣]{1,8}[시군구]", address[1]):
            return None
        parts.append(address[1])
        if len(address) > 2 and re.fullmatch("[가-힣]{1,8}구", address[2]):
            parts.append(address[2])
    return (" ".join(parts), round(lat * 1e6), round(lon * 1e6)), int(start.strftime("%Y%m%d"))


def download(table, prefix, read=get):
    if not re.search(r"이용허락범위\s*제한 없음", read(table.terms)):
        raise ValueError("Review reuse terms at " + table.terms)
    head = json.loads(read(f"{ROOT}/download/columList.json?pk={table.pk}&ext=JSON"))
    fields = ["LATITUDE", "LONGITUDE", "RDNMADR", "LNMADR", prefix + "_START_DATE", prefix + "_END_DATE"]
    if head["fileName"] != table.title or not set(fields) <= set(head["tableVO"]["colNmList"]):
        raise ValueError("Unexpected public calendar columns")
    size = int(head["totalCount"])
    if not table.minimum <= size <= 50000:
        raise ValueError("Review calendar coverage")
    groups = defaultdict(set)
    for offset in range(0, size, 10000):
        query = {"publicDataPk": table.pk, "colNmList": fields, "totalCount": size,
                 "svcTableNm": head["tableVO"]["svcTableNm"], "perPage": 10000, "page": offset // 10000 + 1}
        rows = json.loads(read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
        if not isinstance(rows, list) or len(rows) != min(10000, size - offset):
            raise ValueError("Incomplete calendar response")
        for row in rows:
            result = project(row, prefix)
            if result:
                pin, start = result
                groups[pin].add(start)
    # Venue and event names, street addresses and all free text are discarded.
    return {"url": table.url, "rows": [[*pin, sorted(days)] for pin, days in sorted(groups.items())]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    report = {"version": 1, "tables": [download(*pair) for pair in TABLES]}
    payload = (json.dumps(report, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if OUTPUT.read_bytes().replace(b"\r\n", b"\n") != payload:
            raise SystemExit("Calendar source changed, review and rebuild")
    else:
        OUTPUT.write_bytes(payload)
