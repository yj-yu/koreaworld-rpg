"""Extract named inland water from OpenStreetMap contributors (ODbL 1.0).

Requires Python 3.10+, osmium 4 and shapely 2.
python scripts/inland-source/extract.py south-korea.osm.pbf .cache/inland.json
The downstream district join excludes Seoul. This intermediate covers the extract.
"""

import argparse
from collections import Counter
import json
from pathlib import Path

import osmium
import shapely

from water_anchor import shore_vertex, waterfall_vertex
from water_tags import classify, labels


def locate(item, factory, kind):
    if item.is_node():
        return f"n{item.id}", (item.location.lon, item.location.lat)
    if item.is_area():
        prefix = "w" if item.from_way() else "r"
        shape = shapely.from_wkb(bytes.fromhex(factory.create_multipolygon(item)))
        return f"{prefix}{item.orig_id()}", shore_vertex(shape)
    if item.is_way() and kind == "waterfall" and not item.is_closed():
        line = shapely.from_wkb(bytes.fromhex(factory.create_linestring(item)))
        return f"w{item.id}", waterfall_vertex(line)
    return None, None


def extract(path):
    keys = ("waterway", "natural", "landuse")
    stream = (osmium.FileProcessor(str(path))
              .with_locations("flex_mem")
              .with_areas(osmium.filter.KeyFilter(*keys))
              .with_filter(osmium.filter.KeyFilter(*keys))
              .with_filter(osmium.filter.KeyFilter("name", "name:ko")))
    factory = osmium.geom.WKBFactory()
    records = {}
    for item in stream:
        if item.is_relation():
            continue  # Multipolygons arrive later as assembled areas.
        kind = classify(item.tags)
        if not kind:
            continue
        names = labels(item.tags)
        if not names:
            continue
        try:
            fid, coords = locate(item, factory, kind)
        except (osmium.InvalidLocationError, RuntimeError, shapely.errors.GEOSException):
            continue
        if coords is None:
            continue
        lon, lat = coords
        records[fid] = dict(id=fid, kind=kind, name=names[0], en=names[1],
                            lon=round(lon, 7), lat=round(lat, 7))
    return [records[key] for key in sorted(records)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rows = extract(args.pbf)
    if not rows:
        parser.error("No named inland water features found")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    print(Counter(row["kind"] for row in rows))
