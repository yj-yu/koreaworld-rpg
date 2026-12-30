"""Officially designated open restrooms, separate from the municipal toilet layer.
python -B scripts/regional-access/import-designated.py --download [--check]
"""
import argparse
from collections import defaultdict
from datetime import date
from importlib.util import spec_from_file_location, module_from_spec
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
IMPORTERS = ROOT / "scripts/regional-services"
sys.path.insert(0, str(IMPORTERS))
spec = spec_from_file_location("registry", IMPORTERS / "import-restrooms.py")
registry = module_from_spec(spec)
spec.loader.exec_module(registry)
OUT = ROOT / "data/places/relay-designated.json"
WINDOW = ["2017-01-01", "2020-06-02"]
PROVINCES = {"경기": "gg", "강원": "gw", "충청북": "cb", "충청남": "cn",
             "전북": "jb", "전남": "jn", "경상북": "gb", "경상남": "gn", "제주": "jj"}
RESTRICTED = re.compile(
    r"거주자|회원|고객|직원|입주민|방문객|전용|관계자|학생|비공개|승인|요청|허가|문의|"
    r"임시|군부대|군사|사택|주택|아파트|기숙사|원룸|빌라|개인|초등학교|중학교|고등학교|"
    r"어린이집|유치원|병동|요양|휴관|휴업|미운영")
HOURS = re.compile(r"([01]?\d|2[0-3])(?::([0-5]\d))?[~-]([01]?\d|2[0-4])(?::([0-5]\d))?")


def listed_interval(value):
    # Input quality check only. Do not publish an operating time.
    value = "".join((value or "").split())
    if value in {"24시간", "상시", "연중무휴", "24시간개방"}:
        return True
    match = HOURS.fullmatch(value)
    if not match:
        return False
    h, m, end_h, end_m = [int(part or 0) for part in match.groups()]
    return h * 60 + m < end_h * 60 + end_m <= 1440


def candidate(row):
    if row.get("TOILET_TYPE") != "개방화장실" or not listed_interval(row.get("OPEN_TIME")):
        return
    issued = date.fromisoformat(row["REFERENCE_DATE"]).isoformat()
    if not WINDOW[0] <= issued <= WINDOW[1]:
        return
    raw = " ".join((row.get("TOILET_NM") or "").split())
    compact = raw.replace(" ", "")
    if (not raw or registry.PRIVATE.search(raw) or registry.OMIT.search(compact)
            or registry.UNAVAILABLE.search(compact) or RESTRICTED.search(compact)
            or compact in {"개방화장실", "화장실", "미상", "없음", "해당없음"}):
        return
    for field in ("RDNMADR", "LNMADR"):
        parts = (row.get(field) or "").strip().split()
        if len(parts) < 2 or not re.fullmatch("[가-힣]{2,6}[시군]", parts[1]):
            continue
        province = parts[0].replace("전라", "전")
        code = next((v for k, v in PROVINCES.items() if province.startswith(k)), None)
        if not code:
            continue
        point = registry.public_sites.validate({
            "province": province, "name": raw, "lat": row.get("LATITUDE"),
            "lon": row.get("LONGITUDE"), "date": issued,
        })
        if point and point[2:] != registry.EXCLUDED_SITE:
            return (code, parts[1], *point)


def reduce_rows(records):
    # Omit unrelated facilities sharing a district-office coordinate.
    pins = defaultdict(set)
    eligible = set()
    for row in records:
        item = candidate(row)
        if item:
            _, _, _, name, lat, lon = item
            pins[lat, lon].add(name.replace(" ", ""))
            eligible.add(item)
    groups = defaultdict(list)
    seen = set()
    for region, district, issued, name, lat, lon in sorted(eligible, reverse=True):
        if len(pins[lat, lon]) != 1 or (lat, lon) in seen:
            continue
        seen.add((lat, lon))
        groups[region].append([district, name, lat, lon, issued])
    return {k: sorted(v) for k, v in sorted(groups.items())}


def encode(groups):
    meta = {"title": registry.TABLE.title, "url": registry.TABLE.url, "terms": registry.TERMS,
            "license": registry.LICENSE, "type": "개방화장실", "window": WINDOW,
            "fields": ["district", "name", "lat", "lon", "date"]}
    def dump(value):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    return dump(meta)[:-1] + ',"groups":{\n' + ",\n".join(
        dump(k) + ":" + dump(rows) for k, rows in groups.items()) + "\n}}\n"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    # Shared downloader verifies licence, schema and page sizes. No raw
    # records, addresses, contact details or opening hours reach disk.
    groups = reduce_rows(registry.download())
    data = encode(groups)
    print({k: len(v) for k, v in groups.items()})
    if len(groups) < 6:
        raise ValueError("Review incomplete coverage")
    if args.check:
        if OUT.read_text(encoding="utf8") != data:
            raise ValueError("Snapshot differs")
    else:
        OUT.write_bytes(data.encode("utf8"))


if __name__ == "__main__":
    main()
