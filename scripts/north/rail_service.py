"""Public surface passenger corridors for the optional northern rail fleet.

Read the same OSM data and exact tile records as streets.py. No train
schedule, people, station names or OSM identifiers go in the asset.
"""
from collections import defaultdict
import json
import sqlite3
import zlib

import numpy as np
import shapely as geom
from sources import PUBLIC, OUT, KX, KZ, LON, LAT
from streets import lines, rail_parts


def ordinary(t):
    return (t.get('railway') == 'rail' and '1435' in t.get('gauge', '').split(';')
            and t.get('electrified') in ('contact_line', 'yes')
            and t.get('usage') in (None, 'main', 'branch') and not t.get('service')
            and t.get('access') not in ('no', 'private') and t.get('passenger') != 'no')


def build(db):
    # Key by tile and ordinal. Keep the existing geometry and verify
    # every byte of each record before assigning service to that index.
    records = defaultdict(list)
    active = []
    for _, _, line, t in lines(db, rail_only=True):
        use = ordinary(t)
        for tile, record in rail_parts(line, t):
            records[tile].append((record, use))
            if use:
                p = np.cumsum(np.array(record[1]).reshape((-1, 3)), axis=0)
                if np.any(p[1:, :2] != p[0, :2]):
                    active.append(geom.LineString(p[:, :2] / 10))
    masks = {}
    for (x, z), items in sorted(records.items()):
        key = f'{x}_{z}'
        encoded = (OUT / ('rw_' + key + '.bin')).read_bytes()
        tracks = json.loads(zlib.decompress(encoded, -15))['t']
        if tracks != [q for q, _ in items]:
            raise ValueError('Rebuild streets before rail service ' + key)
        mask = ''.join('1' if ok else '0' for _, ok in items)
        if '1' in mask:
            masks[key] = mask

    tree = geom.STRtree(active)
    stops = set()
    for lon, lat, tags in db.execute("SELECT lon,lat,tags FROM features WHERE kind='point'"):
        t = json.loads(tags)
        if t.get('railway') != 'station' or t.get('station') not in (None, 'train'):
            continue
        if t.get('subway') == 'yes' or t.get('access') in ('no', 'private') or t.get('passenger') == 'no':
            continue
        p = geom.Point((lon-LON)*KX, (LAT-lat)*KZ)
        leg = active[tree.nearest(p)]
        if p.distance(leg) > 72:
            continue
        q = leg.interpolate(leg.project(p))
        stops.add((round(q.x*10), round(q.y*10)))
    return {'masks': masks, 'stops': sorted(stops)}


if __name__ == '__main__':
    with sqlite3.connect('file:north.sqlite?mode=ro', uri=True) as source:
        data = build(source)
    binary = zlib.compress(json.dumps(data, separators=(',', ':')).encode(), 9, wbits=-15)
    (PUBLIC / 'north' / 'rail-lines.bin').write_bytes(binary)
    print(len(data['masks']), sum(m.count('1') for m in data['masks'].values()),
          len(data['stops']), len(binary))
