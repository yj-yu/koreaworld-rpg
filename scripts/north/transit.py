"""Mapped tram runs. Read paired directional routes, not a guessed street grid.

The track and stop data come from the same Geofabrik snapshot as streets.py.
No schedules, operators or passenger counts are inferred from these features.
"""
from collections import Counter
import json
import math
import sqlite3
import zlib

import osmium as osm
import shapely as geom
from sources import PUBLIC, LAT, LON, KX, KZ, project

# (city, display number, outbound OSM relation, return OSM relation)
PAIRS = [
    ('평양시', 1, 5376445, 5376446),
    ('평양시', 2, 5376628, 5376629),
    ('평양시', 3, 5376627, 5376795),
    ('청진시', 0, 11356338, 14562771),
    ('원산시', 0, 12222190, 12222191),
]


def read_routes():
    wanted = {rid for *_, a, b in PAIRS for rid in (a, b)}
    paths, platforms = {}, {}
    file = 'north-korea.osm.pbf'
    for r in osm.FileProcessor(file, osm.osm.RELATION).with_filter(osm.filter.IdFilter(wanted)):
        assert r.tags.get('route') == 'tram', r.id
        paths[r.id] = ([m.ref for m in r.members if m.type == 'w' and not m.role],
                       [m.ref for m in r.members if m.type == 'n' and m.role in ('stop', 'platform')])
    assert set(paths) == wanted
    nodes = {ident for _, stops in paths.values() for ident in stops}
    for n in osm.FileProcessor(file, osm.osm.NODE).with_filter(osm.filter.IdFilter(nodes)):
        platforms[n.id] = geom.Point((n.location.lon-LON)*KX, (LAT-n.location.lat)*KZ)
    assert set(platforms) == nodes
    return paths, platforms


def build(db, city, number, relations, paths, platforms, stats):
    coords = []
    stops = []
    bridge = []
    for r in relations:
        begin = max(0,len(coords)-1)
        ways, stations = paths[r]
        for fid in ways:
            row = db.execute("SELECT tags,shape FROM features WHERE kind='rail' AND id=?", ('w'+str(fid),)).fetchone()
            if not row:
                raise ValueError(f'No tram way {fid}')
            tags, data = row
            tags = json.loads(tags)
            assert tags.get('railway') == 'tram' and tags.get('gauge', '1435') == '1435'
            part = list(project(geom.from_wkb(data)).coords)
            if coords:
                # w361139267 is oriented against both T1 outbound from
                # the station and T3 northbound. Never span a missing link.
                if math.dist(coords[-1], part[-1]) < math.dist(coords[-1], part[0]):
                    part.reverse()
                    stats['reoriented'] += 1
                if math.dist(coords[-1], part[0]) > .1:
                    raise ValueError(f'Disconnected tram way {fid}')
                part.pop(0)
            if tags.get('bridge') == 'yes':
                bridge.append([len(coords)-1, len(coords)+len(part)-1])
            coords.extend(part)
        stops.append((begin,len(coords),stations))
    if math.dist(coords[0], coords[-1]) > .1:
        raise ValueError(f'Open route {relations}')
    coords = [(round(x*10), round(z*10)) for x, z in coords]
    line = geom.LineString(coords)
    assert all(math.dist(a,b) > 0 for a,b in zip(coords, coords[1:]))
    projections = []
    # Opposite platforms can share a node or lie on a central island.
    # Snap to the recorded direction, including at the turning loop.
    base = 0
    for start,end,stations in stops:
        part = geom.LineString(coords[start:end])
        for key in stations:
            point = geom.Point(platforms[key].x*10, platforms[key].y*10)
            if point.distance(part) > 400:
                raise ValueError(f'Platform {key} too far from track')
            projections.append(round(base+part.project(point)))
        base += part.length
    # A pair of platform and stop nodes at the same platform gets one dwell.
    dwell = []
    for offset in sorted(set(projections)):
        if not dwell or offset-dwell[-1] > 280:
            dwell.append(offset)
    if line.length-dwell[-1]+dwell[0] < 280:
        dwell.pop()
    stats['stops'] += len(dwell)
    stats['distance'] += round(line.length/10)
    stats['bridges'] += len(bridge)
    print(city, number, len(coords), round(line.length/10), 'm', len(dwell), 'stops')
    return dict(city=city, line=number, relations=relations,
                path=[v for p in coords for v in p], stops=dwell, bridges=bridge)


def main():
    paths, platforms = read_routes()
    stats = Counter()
    with sqlite3.connect('north.sqlite') as db:
        rows = [build(db, city, num, [a,b], paths, platforms, stats) for city,num,a,b in PAIRS]
    data = json.dumps(rows, separators=(',', ':'), ensure_ascii=False).encode()
    (PUBLIC/'north'/'transit.bin').write_bytes(zlib.compress(data, 9, wbits=-15))
    print(dict(stats))


if __name__ == '__main__':
    main()
