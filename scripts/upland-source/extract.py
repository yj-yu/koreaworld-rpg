"""Extract named point features from the Geofabrik South Korea OSM PBF.

OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright
Rebuild with osmium 4 and Python 3.10 or later:
python scripts/upland-source/extract.py south-korea-261210.osm.pbf .cache/upland.json

Only tagged nodes are used. A viewpoint polygon's centroid need not be a
viewpoint. Saddle nodes describe landforms, not necessarily walkable routes.
The regional packer handles administrative filtering and nearby duplicates.
"""

import argparse
from collections import Counter
import json
from pathlib import Path

import osmium

from upland import TAG_PAIRS, place


def extract(source):
    nodes = osmium.FileProcessor(str(source), osmium.osm.NODE)
    for node in nodes.with_filter(osmium.filter.TagFilter(*TAG_PAIRS)):
        row = place(node)
        if row:
            yield row


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    if args.target.suffix != ".json":
        parser.error("choose a .json output file")
    rows = sorted(extract(args.source), key=lambda row: int(row["id"][1:]))
    if not rows:
        parser.error("no named upland nodes found")
    args.target.parent.mkdir(parents=True, exist_ok=True)
    args.target.write_text(
        json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )
    print(dict(Counter(row["kind"] for row in rows)))


if __name__ == "__main__":
    main()
