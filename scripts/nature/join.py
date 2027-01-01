"""Spatially join point candidates, without assigning offshore points to the nearest city."""
from collections import Counter, defaultdict
import json
from math import hypot
from pathlib import Path
import sys
from unicodedata import normalize

from shapely import Point, STRtree, from_wkb


class Regions:
    def __init__(self, boundaries, level):
        rows = [(name, from_wkb(wkb)) for rank, name, wkb in boundaries if rank == level]
        self.names, polygons = zip(*rows)
        self.tree = STRtree(polygons)

    def at(self, point):
        hits = self.tree.query(point, predicate="covered_by")
        if len(hits) == 1:
            return self.names[hits[0]]
        return None


def clean(value):
    return " ".join(normalize("NFC", value).split())


def join(folder):
    def read(key):
        return json.loads((folder / (key + ".json")).read_text(encoding="utf8"))

    boundaries = read("admin")
    provinces = Regions(boundaries, "4")
    districts = Regions(boundaries, "6")
    seen = defaultdict(list)
    counts = Counter()
    ids = set()
    for source in ("coast", "inland", "upland"):
        for item in sorted(read(source), key=lambda row: row["id"]):
            name = clean(item["name"].replace("\u00b7", " "))
            en = clean(item.get("en") or "")
            lon, lat = item["lon"], item["lat"]
            if not 124 < lon < 132 or not 33 < lat < 39:
                counts["bounds"] += 1
                continue
            point = Point(lon, lat)
            province = provinces.at(point)
            if not province or province == "서울특별시":
                counts[province or "outside"] += 1
                continue
            district = districts.at(point)
            if province == "세종특별자치시":
                district = "세종시"
            if not district:
                counts["unassigned"] += 1
                continue
            if not 2 <= len(name) <= 36 or any(c in name + en for c in "<>&"):
                counts["label"] += 1
                continue
            key = (province, district, name.replace(" ", ""))
            if item["id"] in ids or any(
                hypot((lon - x) * 90000, (lat - y) * 111000) < 400
                for x, y in seen[key]
            ):
                counts["duplicate"] += 1
                continue
            ids.add(item["id"])
            seen[key].append((lon, lat))
            yield [name, en if len(en) <= 64 else "", province, district,
                   item["kind"], round(lat * 100000), round(lon * 100000), item["id"]]
    print(dict(counts))


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    result = list(join(folder))
    print(len(result), Counter(r[4] for r in result), Counter(r[2] for r in result))
    (folder / "nature.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf8")
