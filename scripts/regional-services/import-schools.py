"""Rebuild the compact KOIES school snapshot from a public CSV, without keys.

python scripts/regional-services/import-schools.py raw/schools.csv
Get CSV from https://www.data.go.kr/data/15159184/fileData.do
The 2026-09-20 edition is also available with --download.
"""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import re
import unicodedata
import urllib.request

SOURCE = "https://www.data.go.kr/data/15159184/fileData.do"
ARCHIVE = ("https://www.data.go.kr/cmm/cmm/fileDownload.do?"
           "atchFileId=FILE_000000007703624&fileDetailSn=1&insertDataPrcus=N")
DIGEST = "07a6ebff20a596bb7996b44912b5b77103eff4dcea07a1733f516223ede83183"
DEST = Path(__file__).resolve().parents[2] / "data/places/koies-schools.json"


def school_rows(raw):
    table = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""), strict=True)
    dates, ids, rows = set(), set(), []
    for row in table:
        if None in row or None in row.values():
            raise ValueError(f"Malformed CSV at line {table.line_num}")
        if row["운영상태"] != "운영" or row["시도교육청코드"] == "7010000":
            continue
        if row["학교급구분"] not in ("초등학교", "중학교", "고등학교"):
            continue
        school_id = row["학교ID"]
        name = unicodedata.normalize("NFC", row["학교명"].strip())
        lat, lon = float(row["위도"]), float(row["경도"])
        if not (school_id and school_id not in ids and name and name.isprintable()
                and math.isfinite(lat) and math.isfinite(lon)
                and 33.02 <= lat <= 38.68 and 124.48 <= lon <= 131.97):
            raise ValueError(f"Check school record at line {table.line_num}")
        ids.add(school_id)
        dates.add(row["데이터기준일자"])
        rows.append([name, round(lat, 6), round(lon, 6)])
    if len(dates) != 1 or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", next(iter(dates))):
        raise ValueError("Expected a single dated nationwide release")
    return {
        "source": "한국교육시설안전원_초중등학교위치",
        "url": SOURCE,
        "license": "이용허락범위 제한 없음",
        "date": dates.pop(),
        "sha256": hashlib.sha256(raw).hexdigest(),
        "fields": ["name", "lat", "lon"],
        "rows": sorted(rows),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", nargs="?", type=Path)
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if bool(args.csv) == args.download:
        parser.error("choose a CSV file or --download")
    if args.download:
        with urllib.request.urlopen(ARCHIVE, timeout=60) as response:
            raw = response.read()
        if hashlib.sha256(raw).hexdigest() != DIGEST:
            raise ValueError("Published CSV differs from the pinned release")
    else:
        raw = args.csv.read_bytes()
    snapshot = school_rows(raw)
    if len(snapshot["rows"]) < 10000:
        raise ValueError("Unexpectedly small national extract")
    payload = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")).encode()
    if args.check:
        if payload != DEST.read_bytes():
            raise SystemExit("School data has changed")
    else:
        DEST.write_bytes(payload)
    print(snapshot["date"], len(snapshot["rows"]), "schools outside Seoul")


if __name__ == "__main__":
    main()
