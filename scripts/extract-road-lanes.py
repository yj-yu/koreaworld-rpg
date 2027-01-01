"""Extract open road geometry for scripts/match-osm-lanes.mjs, without editing game data.

Usage: python3 scripts/extract-road-lanes.py raw/osm/south-korea-latest.osm.pbf
Requires osmium (tested with 4.4). Output stays next to the source. OSM data
is © OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright
"""
import argparse
import gzip
import hashlib
import json
from collections import Counter
from pathlib import Path

import osmium

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("pbf", type=Path)
src = parser.parse_args().pbf
out = src.with_name('seoul-road-lanes.jsonl.gz')
manifest = Path(__file__).resolve().parents[1] / 'public/chunks/manifest.json'
meta = json.loads(manifest.read_text())
g, o = meta['grid'], meta['origin']
# Keep entire ways whose bounding box intersects the playable Seoul DEM + 100 m.
west, east = [o['lon'] + x/o['kx'] for x in (g['x0']-100, g['x0']+(g['nx']-1)*g['cell']+100)]
north, south = [o['lat'] - z/o['kz'] for z in (g['z0']-100, g['z0']+(g['nz']-1)*g['cell']+100)]
roads = ('motorway','trunk','primary','secondary','tertiary')
categories = roads + tuple(c+'_link' for c in roads) + ('unclassified','residential','living_street','service')
stream = osmium.FileProcessor(str(src)).with_locations('flex_mem').with_filter(
    osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(
    osmium.filter.TagFilter(*[('highway', h) for h in categories]))
counts = Counter()
with gzip.open(out.with_suffix('.part'), 'wt', encoding='utf8', compresslevel=2) as file:
    for way in stream:
        counts['national'] += 1
        if len(way.nodes) < 2 or any(not n.location.valid() for n in way.nodes):
            counts['invalid'] += 1
            continue
        # The OSM object is only valid during this iteration.
        coords = [(n.lon,n.lat) for n in way.nodes]
        if (all(x < west for x,y in coords) or all(x > east for x,y in coords) or
                all(y < south for x,y in coords) or all(y > north for x,y in coords)):
            continue
        tags = dict(way.tags)
        if tags.get('area') == 'yes':
            continue
        hw = tags.pop('highway')
        counts['seoul_grid'] += 1
        if hw in roads:
            counts['major'] += 1
            for key in ('lanes','turn:lanes','width','ele','incline','layer','bridge','tunnel'):
                counts[key] += key in tags
        file.write(json.dumps(dict(id=way.id, hw=hw, coords=coords, tags=tags),
                              ensure_ascii=False, separators=(',', ':'))+'\n')
if not counts['major']:
    raise ValueError('No major roads in the Seoul grid')
out.with_suffix('.part').replace(out)
with src.open('rb') as f:
    digest = hashlib.file_digest(f,'sha256').hexdigest()
report = dict(source=src.name, sha256=digest, bounds=[west,south,east,north],
              major_classes=roads, counts=counts, attribution='OpenStreetMap contributors (ODbL)')
out.with_name('seoul-road-lanes.stats.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps(report))
