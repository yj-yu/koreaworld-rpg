"""Identify lane edges inside mapped farmyards. Read from the northern source cache."""
from pathlib import Path
import json
import math

import numpy as np
import osmium
import shapely as geom

from sources import FILES, country, project, verified
from streets import road_spec


def edges():
    src = 'north-korea.osm.pbf'
    verified((src, FILES[src]))
    north = country()
    geom.prepare(north)
    farms = []
    lines = []
    for way in (osmium.FileProcessor(src).with_locations('flex_mem')
                .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
                .with_filter(osmium.filter.TagFilter(('landuse', 'farmyard')))):
        if any(k in way.tags for k in ('name', 'fixme', 'amenity', 'animal_breeding', 'operator')):
            continue
        ring = [(pt.lon, pt.lat) for pt in way.nodes if pt.location.valid()]
        if len(ring) < 4 or ring[-1] != ring[0]:
            continue
        x, y = ring[0]
        if ((x - 125.755) * 86) ** 2 + ((y - 39.03) * 111) ** 2 < 24 ** 2:
            continue
        if not all(geom.contains_xy(north, u, v) for u, v in ring):
            continue
        poly = project(geom.Polygon(ring))
        if not poly.is_valid or not 360 <= poly.area <= 28000:
            continue
        farms.append((way.id, poly))
    idx = geom.STRtree([p for _, p in farms])
    lanes, exclusions = {}, {}
    rules = [(k, v) for k, values in (
        ('highway', ('service', 'track', 'residential', 'unclassified', 'living_street')),
        ('railway', ('tram', 'rail')), ('power', ('line', 'minor_line')),
        ('waterway', ('river', 'stream', 'canal', 'ditch', 'drain')),
        ('natural', ('tree_row', 'water')), ('barrier', ('fence', 'wall', 'hedge')))
             for v in values]
    for way in (osmium.FileProcessor(src).with_locations('flex_mem')
                .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
                .with_filter(osmium.filter.TagFilter(*rules))):
        coords = [(pt.lon, pt.lat) for pt in way.nodes if pt.location.valid()]
        if len(coords) < 2:
            continue
        line = project(geom.LineString(coords))
        found = idx.query(line, predicate='dwithin', distance=18)
        if not len(found):
            continue
        if 'highway' not in way.tags:
            for j in found:
                exclusions.setdefault(int(j), []).append(line)
            continue
        if any(k in way.tags for k in ('bridge', 'tunnel', 'railway', 'ford', 'covered', 'area')):
            continue
        if way.tags.get('access') in ('private', 'no', 'military'):
            continue
        spec = road_spec(dict(way.tags), f'w{way.id}')
        if not spec or spec[0] not in (4, 5) or spec[2] > 85:
            continue
        for j in found:
            lanes.setdefault(int(j), []).append((way.id, line, spec[2]))
    for j in sorted(lanes):
        key, poly = farms[j]
        # There must be room for the whole spread. Stay clear of mapped water,
        # rails, fences and tree rows even where the near page omits them.
        space = poly.buffer(-2.7, quad_segs=1)
        holes = exclusions.get(j)
        if holes:
            space = space.difference(geom.union_all([a.buffer(6, quad_segs=1) for a in holes]))
        if space.is_empty:
            continue
        geom.prepare(space)
        samples = []
        for path, line, width in lanes[j]:
            # Sample both sides of each nearby section before checking the apron.
            around = line.intersection(poly.buffer(18, quad_segs=1))
            for piece in geom.get_parts(around):
                if piece.length < 2:
                    continue
                count = math.ceil(piece.length / 4.5)
                d = (np.arange(count) + .5) * (piece.length / count)
                pts = geom.line_interpolate_point(piece, d)
                a = geom.get_coordinates(geom.line_interpolate_point(piece, np.maximum(0, d - 2)))
                b = geom.get_coordinates(geom.line_interpolate_point(piece, np.minimum(piece.length, d + 2)))
                diff = b - a
                unit = diff / np.maximum(np.linalg.norm(diff, axis=1)[:, None], .001)
                for gap in (2.8, 4.5, 7, 10.5, 14, 18):
                    for sign in (1, -1):
                        v = unit * sign
                        pos = np.round(geom.get_coordinates(pts) + (width * .05 + gap) * v[:, ::-1] * [-1, 1], 1)
                        for n in np.flatnonzero(geom.contains_xy(space, pos[:, 0], pos[:, 1])):
                            if v[n].dot(v[n]) < .99:
                                continue
                            x, z = pos[n]
                            samples.append([x, z, round(math.atan2(v[n, 1], v[n, 0]), 4), gap, path])
        if samples:
            lines.append([key, samples])
    print(len(farms), len(lanes), len(lines), sum(len(v) for _, v in lines))
    return lines


if __name__ == '__main__':
    Path('farmyard-edges.json').write_text(json.dumps(edges(), separators=(',', ':')))
