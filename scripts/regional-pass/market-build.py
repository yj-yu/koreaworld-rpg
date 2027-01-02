"""Read a saved SEMAS traditional market table using only Python's standard library.

Source https://www.data.go.kr/data/15012894/standard.do
전국전통시장표준데이터, 소상공인시장진흥공단.
Run python scripts/regional-pass/market-build.py SOURCE.html --check
Use a complete table of dated markets. The order of the rows is immaterial.
The optional --check compares the exact result with the packaged file.
"""

import argparse
import json
import math
import re
import unicodedata
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAIRS = HERE / "market-pairs.txt"
OUTPUT = HERE.parents[1] / "public/data/regional-pass/market-circuits.json"
REFERENCE = "2026-11-09"
PROVINCES = {
    "강원특별자치도": "gangwon",
    "경기도": "gyeonggi",
    "경상남도": "gyeongnam",
    "경상북도": "gyeongbuk",
    "전북특별자치도": "jeonbuk",
    "전남광주통합특별시": "jeonnam",
    "전라남도": "jeonnam",
    "충청북도": "chungbuk",
    "충청남도": "chungnam",
    "제주특별자치도": "jeju",
    "울산광역시": "ulsan",
    "대구광역시": "daegu",
}
# Fictional parcels are drawn from actual categories at the pickup site.
GOODS = ["농산물", "수산물", "가공식품", "의류/신발", "가정용품"]
RESERVED = {
    "녹차골보성향토시장(보성읍5일시장)", "벌교전통시장",
    "이동공설시장", "남해전통시장", "청송시장", "진보시장",
    "금성시장", "의성공설재래시장", "청천전통시장", "괴산전통시장",
    "봉평전통시장", "진부전통시장", "무장전통시장", "고창전통시장",
    "화원5일시장", "해남읍5일시장", "표선오일시장", "서귀포향토오일시장",
}


def normalize(value):
    return " ".join(unicodedata.normalize("NFC", value).split())


class Table(HTMLParser):
    """Ignore page navigation, embedded scripts and unrelated tables."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.row = None
        self.parts = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr" and "contentsTr" in (dict(attrs).get("class") or "").split():
            if self.row is not None:
                raise ValueError("Nested source row")
            self.row = []
        if tag == "td" and self.row is not None:
            if self.parts is not None:
                raise ValueError("Unclosed source cell")
            self.parts = []

    def handle_data(self, text):
        if self.parts is not None:
            self.parts.append(text)

    def handle_endtag(self, tag):
        if tag == "td" and self.parts is not None:
            self.row.append(normalize("".join(self.parts)))
            self.parts = None
        if tag == "tr" and self.row is not None:
            if self.parts is not None or len(self.row) != 16:
                raise ValueError("Unexpected SEMAS table columns")
            self.rows.append(self.row)
            self.row = None

    def finish(self):
        self.close()
        if self.row is not None or not self.rows:
            raise ValueError("Incomplete or missing SEMAS table")
        return self.rows


def first_day(value):
    # A date ending in zero is represented by 10 in the source.
    match = re.fullmatch(r"([1-5])일\s*\+\s*(10|[6-9])일", value)
    if not match or int(match[2]) - int(match[1]) != 5:
        raise ValueError(f"Unresolved market cycle {value}")
    return int(match[1])


@dataclass(frozen=True)
class Site:
    name: str
    english: str
    district: str
    lat: float
    lon: float
    first: int
    goods: tuple

    def tuple(self):
        # Five decimals are sufficient for a navigation checkpoint.
        return [self.name, self.english + " Market", self.lat, self.lon, self.first]


def catalogue(rows):
    out = {}
    for row in rows:
        parts = (row[2] or row[3]).split()
        if len(parts) < 2 or parts[0] not in PROVINCES:
            continue
        key = (PROVINCES[parts[0]], parts[1], row[0])
        out.setdefault(key, []).append(row)
    return out


def resolve(index, province, district, selector, english):
    if "/" in selector:
        district, selector = selector.split("/", 1)
    key = (province, district, selector)
    matches = index.get(key, [])
    if len(matches) != 1:
        raise ValueError(f"Need one matching market for {key}, got {len(matches)}")
    row = matches[0]
    if selector in RESERVED:
        raise ValueError(f"Already in the base delivery list: {selector}")
    if row[15] != REFERENCE:
        raise ValueError(f"Review new reference date for {selector}: {row[15]}")
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9 '-]*", english):
        raise ValueError(f"Check the English label for {selector}")
    if not row[5] or not row[6]:
        raise ValueError(f"No measured coordinates for {selector}")
    lat, lon = (round(float(v), 5) for v in row[5:7])
    if not (33 < lat < 38.7 and 124.5 < lon < 131):
        raise ValueError(f"Out of bounds: {key}")
    if (province == "jeju") != (lat < 33.65):
        raise ValueError(f"Island or mainland mismatch: {key}")
    goods = tuple(i for i, g in enumerate(GOODS) if g in row[8].split("+"))
    return Site(selector, english, district, lat, lon, first_day(row[4]), goods)


def metres(a, b):
    lat = math.radians((a.lat + b.lat) / 2)
    return 111195 * math.hypot(a.lat - b.lat, (a.lon - b.lon) * math.cos(lat))


def directory_site(directory, selector, english, cargo=None):
    area, name = selector.split("/", 1)
    matches = [r for r in directory["rows"] if r[:2] == [name, area]]
    if len(matches) != 1 or name in RESERVED:
        raise ValueError(f"Need a unique, unused market: {selector}")
    _, _, _, lat, lon, first, flags = matches[0]
    # Only these two merchandise categories are recorded in the directory.
    goods = () if cargo is None else (GOODS.index(cargo),)
    if goods and (goods[0] > 1 or not flags & (4 << goods[0])):
        raise ValueError(f"Unverified {cargo} at {selector}")
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9 '-]*", english):
        raise ValueError(f"Check the English label for {selector}")
    return Site(name, english, area, lat, lon, first, goods)


def routes(index, text):
    region = district = area = None
    seen = set()
    sites = []
    directory = None
    for number, line in enumerate(text.splitlines(), 1):
        if not line.strip() or line.startswith("#"):
            continue
        if line.startswith("@"):
            region, district, area = line[1:].split("|")
            if region not in PROVINCES.values() or not re.fullmatch(r"[A-Za-z ]+", area):
                raise ValueError(f"Check the area at line {number}")
            continue
        slug, start, start_en, end, end_en, *cargo = line.split("|")
        if not re.fullmatch(r"[a-z]+(?:-[a-z]+)*", slug) or slug in seen:
            raise ValueError(f"Duplicate or invalid route identifier: {slug}")
        seen.add(slug)
        if cargo:
            if directory is None:
                path = OUTPUT.parents[1] / "market-directory.json"
                directory = json.loads(path.read_text(encoding="utf8"))
                if directory["provider"] != "SEMAS" or directory["date"] != REFERENCE:
                    raise ValueError("Check the directory source and date")
            if len(cargo) != 1 or start.split("/", 1)[0].split()[-1] != district:
                raise ValueError(f"Check the pickup district and goods at line {number}")
            pickup = directory_site(directory, start, start_en, cargo[0])
            delivery = directory_site(directory, end, end_en)
        else:
            pickup = resolve(index, region, district, start, start_en)
            delivery = resolve(index, region, district, end, end_en)
        if not 1200 <= metres(pickup, delivery) <= 35000:
            raise ValueError(f"Check the length of {slug}")
        for s in (pickup, delivery):
            if any(metres(s, old) < 240 for old in sites):
                raise ValueError(f"Repeated or overlapping checkpoint: {s.name}")
            sites.append(s)
        if not pickup.goods:
            raise ValueError(f"No documented merchandise for {pickup.name}")
        # Stable variety, independent of source row order and future routes.
        choice = sum(ord(c) for c in slug) % len(pickup.goods)
        yield [slug, region, district, area, pickup.goods[choice], pickup.tuple(), delivery.tuple()]


def render(rows, pairs):
    records = list(routes(catalogue(rows), pairs))
    if not records:
        raise ValueError("Empty route list")
    meta = {
        "version": 1,
        "dataset": "15012894",
        "url": "https://www.data.go.kr/data/15012894/standard.do",
        "publisher": "SEMAS",
        "reference": REFERENCE,
    }
    def encode(value):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    lines = ",\n".join(encode(row) for row in records)
    return encode(meta)[:-1] + ',"routes":[\n' + lines + ']}\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    table = Table()
    table.feed(args.source.read_text(encoding="utf-8-sig"))
    rows = table.finish()
    result = render(rows, PAIRS.read_text(encoding="utf8"))
    if args.check:
        if args.output.read_text(encoding="utf8") != result:
            raise SystemExit("Generated market data differs, review the source and regenerate")
    else:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_bytes(result.encode("utf8"))
    trips = json.loads(result)["routes"]
    print(len(rows), "source rows,", len(trips), "deliveries,", len({r[1] for r in trips}), "regions")


if __name__ == "__main__":
    main()
