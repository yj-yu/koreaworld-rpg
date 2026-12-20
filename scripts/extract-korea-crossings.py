#!/usr/bin/env python3
"""Extract mapped OSM highway=crossing nodes for the regional crossing bake.

Usage: python3 scripts/extract-korea-crossings.py country.osm.pbf [output.jsonl.gz]
Requires osmium==4.4.0. The input is a dated Geofabrik South Korea extract.
OpenStreetMap contributors, ODbL-1.0.
"""
import argparse
import gzip
import json
from collections import Counter
from pathlib import Path

import osmium

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('pbf', type=Path)
parser.add_argument('output', nargs='?', type=Path)
args = parser.parse_args()
src = args.pbf
out = args.output or src.with_name('korea-crossings.jsonl.gz')
counts = Counter()
stream = osmium.FileProcessor(str(src), osmium.osm.NODE).with_filter(
    osmium.filter.TagFilter(('highway', 'crossing')))
part = out.with_suffix(out.suffix + '.part')
with gzip.open(part, 'wt', encoding='utf8', compresslevel=5) as f:
    for node in stream:
        if not node.location.valid():
            counts['invalid'] += 1
            continue
        tags = dict(node.tags)
        crossing = tags.get('crossing') or ''
        markings = tags.get('crossing:markings') or ''
        # Keep only fields used to avoid knowingly unmarked or explicitly prohibited crossings.
        row = [node.location.lat, node.location.lon, crossing, markings]
        f.write(json.dumps(row, separators=(',', ':')) + '\n')
        counts['mapped'] += 1
part.replace(out)
print(json.dumps({'source': src.name, 'output': str(out), 'counts': counts,
                  'attribution': 'OpenStreetMap contributors (ODbL-1.0)'}, ensure_ascii=False))
