"""Import two MOF CSV releases offline. See data/sea/fishing-shores.md."""
import argparse
import csv
import json
import math
import re
from pathlib import Path

from pyproj import Transformer

GRID = Transformer.from_crs(5179, 4326, always_xy=True)
OUTPUT = Path(__file__).resolve().parents[1] / "data/sea/fishing-shores.json"
PROVINCES = {
    "강원도": "강원", "제주특별자치도": "제주", "전라남도": "전남", "전라북도": "전북",
    "경상남도": "경남", "경상북도": "경북", "충청남도": "충남", "경기도": "경기",
    "울산광역시": "울산", "인천광역시": "인천", "부산광역시": "부산",
}


def district(address):
    if not address.strip():
        return ""
    province, county, *_ = address.split()
    if not re.fullmatch("[가-힣]+[시군구]", county):
        raise ValueError("Unexpected district")
    return PROVINCES[province] + " " + county


def coastal(lon, lat):
    if not (124 < lon < 132 and 33 < lat < 39):
        raise ValueError("Expected longitude then latitude in Korea")
    return round(lon, 6), round(lat, 6)


def point(wkt, pattern):
    match = re.fullmatch(pattern, wkt.strip())
    if not match:
        raise ValueError("Expected a single point")
    return tuple(map(float, match.groups()))


def local(row):
    if not row["공간정보"].strip():
        return None
    lon, lat = point(row["공간정보"], r"POINT\s*\(([\d.]+)\s+([\d.]+)\)")
    return [*coastal(lon, lat), district(row["항구지번주소"])]


def small(row):
    # In 15148635 the column labels are reversed. Never infer the order from
    # one value alone or silently accept a subsequent release with new labels.
    lon, lat = coastal(float(row["소규모항위도"]), float(row["소규모항경도"]))
    x, y = point(row["공간정보"], r"MULTIPOINT\s*\(\(([\d.]+)\s+([\d.]+)\)\)")
    glon, glat = coastal(*GRID.transform(x, y, errcheck=True))
    if math.hypot((glon - lon) * 90000, (glat - lat) * 111000) > 10:
        raise ValueError("Coordinate columns and projected geometry disagree")
    return [glon, glat, district(row["소규모항주소"])]


def extract(file, parse):
    raw = file.read_bytes()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp949")
    rows = csv.DictReader(text.splitlines())
    points = [p for row in rows if (p := parse(row))]
    if not points:
        raise ValueError("Empty fishing shore release")
    return points


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("local", type=Path)
    args.add_argument("small", type=Path)
    args.add_argument("--check", action="store_true")
    opts = args.parse_args()
    data = {"15147449": extract(opts.local, local), "15148635": extract(opts.small, small)}
    content = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if opts.check:
        if OUTPUT.read_bytes() != content:
            raise ValueError("Fishing shore snapshot differs from source")
    else:
        OUTPUT.write_bytes(content)
    print("Fishing shore anchors", {k: len(v) for k, v in data.items()})


if __name__ == "__main__":
    main()
