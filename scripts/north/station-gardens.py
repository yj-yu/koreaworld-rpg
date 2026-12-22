"""Trees in the three station parks and the grass island opposite the clock.

Run from the verified source directory. Pipe to station-gardens.mjs after
building the northern road network. All output coordinates are centimetres.
"""
import json
import math

import osmium
import shapely as geom

from sources import FILES, KX, KZ, LAT, LON, verified

PARKS = (42403178, 42403173, 42403181)
ISLAND = 411125629
FILE = 'north-korea.osm.pbf'


def xy(loc):
    return round((loc.lon-LON)*KX*100), round((LAT-loc.lat)*KZ*100)


def survey():
    verified((FILE, FILES[FILE]))
    shapes, trees, lamps = {}, [], []
    rows = (osmium.FileProcessor(FILE).with_locations('flex_mem')
            .with_filter(osmium.filter.EntityFilter(osmium.osm.NODE | osmium.osm.WAY))
            .with_filter(osmium.filter.KeyFilter('natural', 'leisure', 'landuse', 'highway')))
    for item in rows:
        tags = item.tags
        if item.is_way():
            if item.id in PARKS and tags.get('leisure') == 'park' or (
                    item.id == ISLAND and tags.get('landuse') == 'grass'):
                shapes[item.id] = geom.Polygon([xy(n.location) for n in item.nodes])
        elif tags.get('natural') == 'tree' or tags.get('highway') == 'street_lamp':
            if abs(item.location.lat-39.005) < .004 and abs(item.location.lon-125.738) < .005:
                group = trees if tags.get('natural') == 'tree' else lamps
                group.append(xy(item.location))

    parks = [shapes[key] for key in PARKS]
    island = shapes[ISLAND]
    centre = geom.Point([round(v) for v in island.centroid.coords[0]])
    limit = []
    for j in range(48):
        angle = math.tau*j/48
        x, z = centre.coords[0]
        ray = geom.LineString([centre, (x + 2000*math.cos(angle), z + 2000*math.sin(angle))])
        limit.append(math.floor(island.intersection(ray).length))
    assert min(limit) > 1000 and max(limit) < 1500
    return dict(centre=centre.coords[0], limit=limit,
                parks=[[p for p in sorted(trees) if park.covers(geom.Point(p))] for park in parks],
                lamps=[p for p in sorted(lamps) if centre.distance(geom.Point(p)) < 1500])


if __name__ == '__main__':
    print(json.dumps(survey()))
