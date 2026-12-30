"""Extract named passenger interchange nodes without loading the national road graph."""
import argparse
import json
from collections import defaultdict
from math import hypot
from pathlib import Path

import osmium as osm

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/data/regional-transit"
AMENITIES = {"bus_station": "coach", "ferry_terminal": "port"}


def passenger_hub(tags):
    if tags.get("access") in ("private", "no"):
        return None
    if tags.get("amenity") in AMENITIES:
        return AMENITIES[tags["amenity"]]
    if tags.get("railway") in ("station", "halt"):
        if tags.get("station") in ("subway", "light_rail") or tags.get("subway") == "yes":
            return None
        if tags.get("passenger") == "no" or tags.get("usage") in ("industrial", "military"):
            return None
        return "station"
    return None


def extract(path):
    kept = []
    stream = osm.FileProcessor(str(path), osm.osm.NODE).with_filter(osm.filter.TagFilter(
        ("railway", "station"), ("railway", "halt"),
        ("amenity", "bus_station"), ("amenity", "ferry_terminal")))
    for node in stream:
        kind = passenger_hub(node.tags)
        name = node.tags.get("name:ko") or node.tags.get("name")
        if not kind or not name or not node.location.valid():
            continue
        lat, lon = node.location.lat, node.location.lon
        if not (33 <= lat <= 38.7 and 124.5 <= lon <= 132):
            continue
        if 37.4 <= lat <= 37.72 and 126.75 <= lon <= 127.2:
            continue
        for mark in ("\u00b7", "\u2013", "\u2014"):
            name = name.replace(mark, " ")
        kept.append([kind, " ".join(name.split()), lat, lon, node.id])
    return sorted(kept)


def attach(directory, hubs):
    # A cell spans at least 860 m on each axis. Verify the actual distance
    # in the same planar projection as the player's navigation arrow.
    def cell(lat, lon):
        return int(lat * 100), int(lon * 100)

    grid = defaultdict(list)
    for hub in hubs:
        grid[cell(hub[2], hub[3])].append(hub)
    manifest = json.loads((directory / 'index.json').read_text('utf8'))
    found = set()
    for area in manifest['regions']:
        if not area['id'].startswith('osm-'):
            continue
        filename = directory / (area['id'] + '.json')
        pack = json.loads(filename.read_text('utf8'))
        nearby = {}
        for stop in pack['stops']:
            lat, lon = stop['lat'], stop['lon']
            y, x = cell(lat, lon)
            for j in range(y - 1, y + 2):
                for i in range(x - 1, x + 2):
                    for hub in grid.get((j, i), ()):
                        if hypot((lat - hub[2]) * 110950, (lon - hub[3]) * 88237.38) <= 690:
                            nearby[hub[4]] = hub
        pack['hubs'] = sorted(nearby.values())
        found.update(nearby)
        content = json.dumps(pack, ensure_ascii=False, separators=(',', ':'))
        if len(content.encode('utf8')) > 650000:
            raise ValueError('Pack too large after adding connections')
        filename.write_bytes((content + '\n').encode('utf8'))
    print('Distinct nearby hubs:', len(found))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("extract", type=Path)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    hubs = extract(args.extract)
    if not hubs:
        raise ValueError("No named passenger hubs found")
    print({kind: sum(h[0] == kind for h in hubs) for kind in ("port", "coach", "station")})
    attach(args.output, hubs)


if __name__ == "__main__":
    main()
