"""Refresh the small, reviewable set of fixed heritage sites for city discovery.

Use Python 3.10+, python scripts/journey/heritage.py CACHE_DIR
Source: Korea Heritage Service, national heritage list Open API (facts only).
Keep catalogue identifiers for revalidation. Never ship API responses to clients.
"""
import json
import re
import struct
import sys
import zlib
from collections import defaultdict
from math import floor, hypot
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
API = "https://www.khs.go.kr/cha/SearchKindOpenapiList.do"
# Scenic sites and historic sites first. For other classes require a fixed structure.
KINDS = (15, 13, 11, 12, 23, 79, 31)
FIXED = re.compile("지석묘군|고택|선사유적|석탑|산성|읍성|향교|서원|석교|고인돌|성곽|사지|고분군|정자|누각|대웅전|극락전|봉수대|석등|마애불|당간지주|객사|동헌|탑비|석불|삼층탑|성지$|역사$")
EXCLUDE = re.compile("해역|해저|수중|보호구역|출입금지|군사|비무장|개인소장|소장품|[<>]|[\\u00b7\\u2013\\u2014]")
# A temple name can also appear in the title of a portable work.
MOVABLE = re.compile("초조본|십왕도|시왕상|석조보살좌상$")


def on_land(row, origin):
    """Use the same 40 m WorldCover samples as the game's offline terrain."""
    lat, lon = row[-2:]
    x = (lon - origin["lon"]) * origin["kx"]
    z = (origin["lat"] - lat) * origin["kz"]
    tile_x, i = divmod(floor(x / 40), 400)
    tile_z, j = divmod(floor(z / 40), 400)
    path = ROOT / "public/korea" / f"lc_{tile_x}_{tile_z}.bin"
    cells = zlib.decompress(path.read_bytes(), -15)
    if struct.unpack_from("<IHH", cells) != (0x434C4B53, 400, 40):
        raise ValueError("Unexpected land-cover format: " + path.name)
    return cells[8 + j * 400 + i] != 13


def records(cache, kind):
    path = cache / f"{kind}.xml"
    if not path.exists():
        url = f"{API}?pageUnit=5000&pageIndex=1&ccbaKdcd={kind}"
        with urlopen(url, timeout=60) as response:
            path.write_bytes(response.read())
    doc = ElementTree.parse(path)
    items = doc.findall("item")
    if not items or len(items) != int(doc.findtext("totalCnt")):
        raise ValueError(f"Incomplete list: {kind}")
    for item in items:
        row = {field.tag: (field.text or "").strip() for field in item}
        if row["ccbaKdcd"] != str(kind):
            raise ValueError("Unexpected heritage class")
        if row["ccbaCncl"] != "N":
            continue
        title = " ".join(row["ccbaMnm1"].split())
        if not title or EXCLUDE.search(title) or MOVABLE.search(title) or len(title) > 31:
            continue
        if kind not in (13, 15) and not FIXED.search(title):
            continue
        lat = round(float(row["latitude"] or 0), 5)
        lon = round(float(row["longitude"] or 0), 5)
        if 33 < lat < 38.7 and 124.5 < lon < 132:
            yield (row["ccbaCtcdNm"], row["ccsiName"]), [row["ccbaCpno"], title, lat, lon]


def distance(a, b):
    return hypot(111 * (a[-2] - b[-2]), 89 * (a[-1] - b[-1]))


def select(cache):
    origin = json.loads((ROOT / "public/chunks/manifest.json").read_text("utf8"))["origin"]
    sites = defaultdict(list)
    for priority, kind in enumerate(KINDS):
        for area, row in records(cache, kind):
            sites[area].append((priority, row))
    units = json.loads((ROOT / "public/data/gov/korea-gov.json").read_text("utf8"))["units"]
    result = {}
    for unit in units:
        province, county = unit["short"], unit["name"]
        if province not in "경기 강원 경남 경북 충남 충북 전북 전남광주".split() or not county.endswith(("시", "군")):
            continue
        centre = [unit["lat"], unit["lon"]]
        area = (province, county)
        key = f"{province[:2]} {county}"
        chosen = []
        # A short first leg, then prefer nationally designated sites. Never infer
        # jurisdiction by nearest centre, even for homonyms in different provinces.
        def score(entry):
            priority, row = entry
            d = distance(centre, row)
            return (d > 6, priority, d, row[0])
        for _, row in sorted(sites[area], key=score):
            if not 0.5 < distance(centre, row) < 35:
                continue
            if any(distance(row, prev) < 1 or row[1] == prev[1] for prev in chosen):
                continue
            if not on_land(row, origin):
                continue
            chosen.append(row)
            if len(chosen) == 3:
                break
        if chosen:
            result[key] = chosen
        else:
            print("No candidate", key)
    return result


if __name__ == "__main__":
    cache = Path(sys.argv[1])
    cache.mkdir(exist_ok=True, parents=True)
    data = select(cache)
    print(len(data), "districts")
    out = ROOT / "data/journey/heritage.json"
    rows = [json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v, ensure_ascii=False)
            for k, v in sorted(data.items())]
    out.write_text("{\n  " + ",\n  ".join(rows) + "\n}\n", encoding="utf8", newline="\n")
