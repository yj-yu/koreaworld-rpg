"""Extract road evidence for the offline fit from a Korea OSM PBF.

Usage: python scripts/extract-regional-ways.py country.osm.pbf raw/roads.jsonl.gz
Requires osmium 4. Coordinates follow the same decimetre grid as SKRR.
Source: OpenStreetMap contributors, ODbL 1.0. Retain only road attributes.
"""
import collections
import gzip
import json
import math
from pathlib import Path
import sys
import osmium


def count(s):
    return int(s) if s and s.isdecimal() and 1 <= int(s) <= 12 else 0


def main(source, target):
    world = Path(__file__).resolve().parents[1] / 'public/chunks/manifest.json'
    o = json.loads(world.read_text(encoding='utf8'))['origin']
    kinds = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary',
             'residential', 'unclassified', 'service', 'living_street', 'road')
    values = list(kinds) + [kind + '_link' for kind in kinds[:5]]
    ways = (osmium.FileProcessor(source).with_locations()
            .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
            .with_filter(osmium.filter.TagFilter(*[('highway', v) for v in values])))
    stats = collections.Counter()
    with gzip.open(target, 'wt', compresslevel=4, encoding='ascii') as out:
        for way in ways:
            t = way.tags
            k = t['highway']
            link = k.endswith('_link')
            cls = kinds.index(k.removesuffix('_link'))
            access = t.get('motorcar', t.get('motor_vehicle', t.get('vehicle', t.get('access'))))
            if t.get('area') == 'yes' or access in ('no', 'private', 'agricultural', 'forestry', 'permit'):
                continue
            bridge = t.get('bridge', 'no') != 'no'
            tunnel = t.get('tunnel', 'no') != 'no' or t.get('covered') == 'yes'
            lanes = count(t.get('lanes'))
            if cls >= 5 and t.get('service') in ('driveway', 'emergency_access', 'drive-through'):
                continue
            default = k == 'motorway' or t.get('junction') == 'roundabout'
            direction = t.get('oneway', 'yes' if default else 'no')
            if direction not in ('yes', '1', 'true', '-1', 'no', '0', 'false'):
                continue
            one = direction in ('yes', '1', 'true', '-1')
            points, ids = [], []
            for n in way.nodes:
                if not n.location.valid():
                    points = []
                    break
                x = math.floor((n.lon - o['lon']) * o['kx'] * 10 + .5)
                z = math.floor((o['lat'] - n.lat) * o['kz'] * 10 + .5)
                if points[-2:] != [x,z]:
                    points.extend((x,z))
                    ids.append(n.ref)
            if len(points) < 4:
                continue
            if direction == '-1':
                points = [v for i in range(len(points)-2, -1, -2) for v in points[i:i+2]]
                ids.reverse()
            f = count(t.get('lanes:forward'))
            b = count(t.get('lanes:backward'))
            if one:
                f, b = lanes or (b if direction == '-1' else f), 0
            elif not f and not b and lanes and lanes % 2 == 0:
                f = b = lanes // 2
            row = [way.id, cls, int(link), int(one), int(bridge), int(tunnel), f, b,
                   points, ids, int(t.get('service') == 'parking_aisle')]
            out.write(json.dumps(row, separators=(',', ':')) + '\n')
            stats[k] += 1
            if bridge:
                stats['bridges'] += 1
            if f:
                stats['withLanes'] += 1
    print(json.dumps(stats, sort_keys=True))


if __name__ == '__main__':
    main(*sys.argv[1:])
