"""Offline stop inventory from OpenStreetMap contributors, ODbL 1.0.

python scripts/trail-stops/extract.py south-korea.osm.pbf .cache/stop-points.json
Requires osmium 4 and shapely 2. Keep the inventory out of client assets.
"""

from collections import Counter
import argparse
import json
from pathlib import Path

import osmium
import shapely

from stop_tags import TAGS, classify, labels


def position(item, factory):
    if item.is_node():
        return f"n{item.id}", item.location.lon, item.location.lat
    # A mapped building footprint has no guaranteed entrance. A point inside
    # the principal part locates the feature without inventing a door or path.
    shape = shapely.from_wkb(bytes.fromhex(factory.create_multipolygon(item)))
    if shape.is_empty or not shape.is_valid:
        return None
    main = max(shape.geoms, key=lambda geom: geom.area)
    left, bottom, right, top = main.bounds
    if right - left > 0.002 or top - bottom > 0.002:
        return None
    point = main.representative_point()
    prefix = "w" if item.from_way() else "r"
    return f"{prefix}{item.orig_id()}", point.x, point.y


def inventory(path):
    pairs = [(key, value) for key, values in TAGS.items() for value in values]
    stream = (osmium.FileProcessor(str(path))
              .with_locations("flex_mem")
              .with_areas(osmium.filter.TagFilter(*pairs))
              .with_filter(osmium.filter.EntityFilter(osmium.osm.NODE | osmium.osm.AREA))
              .with_filter(osmium.filter.TagFilter(*pairs)))
    factory = osmium.geom.WKBFactory()
    for item in stream:
        kind = classify(item.tags)
        if not kind:
            continue
        try:
            position_data = position(item, factory)
        except (osmium.InvalidLocationError, RuntimeError, shapely.errors.GEOSException):
            continue
        if not position_data:
            continue
        fid, lon, lat = position_data
        if not (124 < lon < 132 and 33 < lat < 39):
            continue
        name, en = labels(item.tags, kind)
        yield dict(id=fid, kind=kind, name=name, en=en,
                   lon=round(lon, 7), lat=round(lat, 7))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    records = sorted(inventory(args.pbf), key=lambda item: item["id"])
    if not records:
        parser.error("Empty stop inventory")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(records, ensure_ascii=False), encoding="utf8")
    print(len(records), Counter(row["kind"] for row in records))
