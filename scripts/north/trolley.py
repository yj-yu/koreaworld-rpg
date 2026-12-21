"""Prepare the Pyongyang and Hamhung trolleybus lanes before trolley-profile.mjs.

The two directions share road centre lines, but no lane positions or wire
heights are surveyed. The terminal drives are mapped separately.
"""
import json
import math
from pathlib import Path
import sqlite3

import numpy as np
import osmium
import shapely as geo
from sources import LON, LAT, KX, KZ, project
from streets import road_spec

FILE = 'north-korea.osm.pbf'
PYONGYANG = (11304313, 11375858)
HAMHUNG = (11359870, 12247230)


def members(pair, ref, count):
    paths, nodes, edges = {}, {}, {}
    ways = {}
    for r in osmium.FileProcessor(FILE, osmium.osm.RELATION).with_filter(osmium.filter.IdFilter(pair)):
        assert r.tags['route'] == 'trolleybus' and r.tags['ref'] == ref
        paths[r.id] = [m.ref for m in r.members if m.type == 'w' and not m.role]
        for m in r.members:
            if m.role == 'platform':
                (nodes if m.type == 'n' else ways)[m.ref] = None
    assert set(paths) == set(pair) and len(nodes) == count
    for w in osmium.FileProcessor(FILE, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(list(ways))):
        assert w.tags['public_transport'] == 'platform'
        ways[w.id] = ([n.ref for n in w.nodes], w.tags.get('name'))
    wanted = list(nodes) + [i for ids, _ in ways.values() for i in ids]
    for n in osmium.FileProcessor(FILE, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(wanted)):
        pt = ((n.location.lon-LON)*KX, (LAT-n.location.lat)*KZ)
        edges[n.id] = pt
        if n.id in nodes:
            nodes[n.id] = (geo.Point(pt), n.tags.get('name'))
    # The 31.7 m platform at Sohung-dong is tagged as both a line and a
    # platform node. Require a matching name and position before combining.
    for ids, name in ways.values():
        line = geo.LineString([edges[i] for i in ids])
        assert name and any(n == name and line.distance(p) < 10 for p, n in nodes.values())
    return paths, [p for p, name in nodes.values()]


def centre_lines(db, ways, loops):
    vertices, widths, end = [], [], None
    corner = None
    for fid in ways:
        key = 'w'+str(fid)
        tag, data = db.execute("SELECT tags,shape FROM features WHERE kind='road' AND id=?", (key,)).fetchone()
        tags = json.loads(tag)
        assert tags.get('trolley_wire') == 'yes', key
        c, one, width, _ = road_spec(tags, key)
        assert c < 6 and tags.get('tunnel', 'no') == 'no'
        path = list(project(geo.from_wkb(data)).coords)
        if end is not None and math.dist(end, path[-1]) < math.dist(end, path[0]):
            assert not one, key
            path.reverse()
        assert end is None or math.dist(end, path[0]) < .01, key
        if fid == 832321360:
            corner = len(vertices)
        end = path[-1]
        vertices.extend(path[:-1])
        # Swing wide at Toksong, keeping the inside tyres on the narrow arc.
        setback = -.58 if fid == 831463537 else 0 if one or fid in loops else width*.05-2.1
        widths.extend([setback]*(len(path)-1))
    assert math.dist(end, vertices[0]) < .01
    return np.asarray(vertices), np.asarray(widths), corner


def right_lane(path, widths, corner):
    delta = np.roll(path, -1, 0)-path
    lengths = np.linalg.norm(delta, axis=1)
    cum = np.r_[0, np.cumsum(lengths)]
    dirs = delta / lengths[:, None]
    normals = np.column_stack([-dirs[:, 1], dirs[:, 0]])

    def offset(s):
        # Approach and leave the kerb gradually over a lane transition.
        arcs = abs((cum[:-1]+lengths*.5-s+cum[-1]*.5) % cum[-1]-cum[-1]*.5)
        return np.min(widths+.172*np.maximum(0, arcs-lengths*.5-2))

    lane = []
    for i, (p, v) in enumerate(zip(path, dirs)):
        n = normals[i]+normals[i-1]
        lane.append(p+n*(offset(cum[i])/np.dot(n, normals[i])))
        for t in np.arange(8, lengths[i]-4, 8.):
            lane.append(p+v*t+normals[i]*offset(cum[i]+t))
    if corner is None:
        return np.array(lane)
    # The turn at the east end of the Kaeson loop is 84 degrees. Take it
    # wide and bring the rear wheels in, on the mapped one-way surface.
    lane = np.array(lane)
    a, b = normals[corner-1], normals[corner]
    r = np.linalg.norm(lane-path[corner], axis=1)
    j = np.argmin(r)
    assert r[j] < .01
    for i in range(j-2, j+3):
        if i == j:
            lane[i] += .92*(a+b)/(1+a@b)
        else:
            lane[i] += .92*(b if i > j else a)*max(0, 1-r[i]/23)
    return lane


def tangent_arcs(lane, corner):
    path = np.asarray(geo.LineString(np.vstack([lane, lane[0]])).simplify(.035).coords)[:-1]
    ds = np.roll(path, -1, 0)-path
    length = np.linalg.norm(ds, axis=1)
    dirs = ds/length[:, None]
    k = np.arctan2(dirs[:, 1], dirs[:, 0])
    angles = (k-np.roll(k, 1)+np.pi) % (np.pi*2)-np.pi
    if corner is None:
        # Two tight bends at the Toksong terminus have narrower kerbs.
        target = np.where(np.linalg.norm(path-path[0], axis=1) < 40, 6.55, 9.)
    else:
        target = np.where(np.linalg.norm(path-corner, axis=1) < 3, 6.25, 9.)
    run = target*np.tan(abs(angles)*.5)
    limit = np.minimum(1, length*.99/np.maximum(.1, run+np.roll(run, -1)))
    run *= np.minimum(limit, np.roll(limit, 1))
    out = []
    for i, (p, a, x) in enumerate(zip(path, angles, run)):
        if abs(a) < .05:
            out.append(p)
            continue
        d = dirs[i-1]
        radius = x/math.tan(.5*abs(a))
        start = p-d*x
        v = np.array([d[1], -d[0]])*radius*math.copysign(1, a)
        for t in np.linspace(0, a, max(3, int(abs(a)*20))):
            c, s = math.cos(t), math.sin(t)
            out.append(start+v@(np.array([[c, s], [-s, c]])-np.eye(2)))
    return np.asarray(geo.LineString(out+[out[0]]).simplify(.035).coords)


def route(db, pair, ref, count, city, line, filename):
    paths, platforms = members(pair, ref, count)
    ids = [fid for rid in pair for fid in paths[rid]]
    loops = set()
    if pair == HAMHUNG:
        # Terminal arcs serve a single direction of this route even where
        # a road has two lanes. Merge back into the right-hand lane.
        loops = set(paths[pair[0]]) ^ set(paths[pair[1]])
        assert loops == {901402094, 831463537, 901402098, 901402096}
    path, widths, corner = centre_lines(db, ids, loops)
    assert (corner is not None) == (pair == PYONGYANG)
    lane = right_lane(path, widths, corner)
    points = np.rint(tangent_arcs(lane, None if corner is None else path[corner])*10).astype(int)
    track = geo.LineString(points*.1)
    assert track.is_closed and np.min(np.linalg.norm(np.diff(points, axis=0), axis=1)) > 0
    assert max(track.distance(p) for p in platforms) < 15
    stops = sorted(round(track.project(p)*10) for p in platforms)
    assert min(np.diff(stops+[stops[0]+track.length*10])) > 500
    data = dict(line=line, city=city, relations=pair, path=points.flatten().tolist(), stops=stops)
    Path(filename).write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    print(city, len(ids), 'wired road sections,', len(stops), 'stops,', round(track.length, 2), 'm')


def main():
    with sqlite3.connect('north.sqlite') as db:
        route(db, PYONGYANG, '8', 16, '평양시', 8, 'trolley-lanes.json')
        route(db, HAMHUNG, '함흥시무궤도전차', 14, '함흥시', '덕성-회양', 'hamhung-lanes.json')


if __name__ == '__main__':
    main()
