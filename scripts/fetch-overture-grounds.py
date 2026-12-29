#!/usr/bin/env python3
"""Open grounds outside Seoul from Overture Maps (OpenStreetMap contributors, ODbL 1.0): sports pitches, running tracks, playgrounds, golf courses,
walls and fences, building sites, allotments and nurseries, quarries and landfills, masts, driving schools, dog parks and small things that stand in the open,
dams, piers and breakwaters, theme parks with their tracks, benches, boards, lamps and artworks,
orchards and meadows, greenhouses and farmyards, factory yards, and the grounds of schools, hospitals and churches.

Writes data/grounds/<group>.json.gz, one row for each feature, sorted by id:
  [id, class, tags, line]   tags: the few source tags below that are set, line: [x, z, x, z ...] in whole decimetres of the game grid,
  as differences after the first point. A place mapped as a point has that point only. Areas are closed rings without the last point. Holes and the smaller parts of a multipolygon are left out.
Indoor, underground and rooftop places are left out, as is everything in the area of Seoul and north of the border.

Run: python3 scripts/fetch-overture-grounds.py [release [group ...]]     needs pyarrow and shapely; reads the public bucket without a key
"""
import collections
import gzip
import json
import math
import pathlib
import sys

import pyarrow.dataset as ds
import pyarrow.fs as pafs
import shapely
import shapely.wkb

RELEASE = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
OUT = pathlib.Path(__file__).resolve().parent.parent / 'data/grounds'
LAT, LON, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950
HOME = 13000  # metres round Seoul City Hall, as in public/countryside/index.js
WEST, SOUTH, EAST, NORTH = 124.5, 33.0, 131.0, 38.65
# the border as in scripts/lib/korea-cells.mjs
BORDER = [(124, 37.62), (126.1, 37.72), (126.68, 37.95), (127.0, 38.0), (127.2, 38.28), (127.6, 38.32), (128.1, 38.33), (128.32, 38.62), (132, 38.62)]
# rows of these groups need one of the tags as well
ONLY = {'courses': ['attraction', 'roller_coaster'], 'coasters': ['attraction', 'roller_coaster']}
GROUPS = {
    'pitches': ('land_use', ['pitch']),
    'tracks': ('land_use', ['track', 'stadium']),
    'playgrounds': ('land_use', ['playground']),
    'golf': ('land_use', ['tee', 'green', 'fairway', 'bunker', 'rough', 'water_hazard', 'driving_range']),
    'construction': ('land_use', ['construction']),
    'plots': ('land_use', ['allotments', 'garden', 'plant_nursery', 'vineyard', 'flowerbed']),
    'pits': ('land_use', ['quarry', 'landfill', 'brownfield']),
    'yards': ('land_use', ['driving_school', 'dog_park']),
    'masts': ('infrastructure', ['communication_tower', 'mobile_phone_tower', 'communication_pole', 'observation', 'silo', 'water_tower', 'gasometer', 'storage_tank']),
    'standing': ('infrastructure', ['toilets', 'viewpoint', 'gate', 'lift_gate', 'swing_gate', 'cattle_grid', 'drinking_water', 'fountain', 'fire_hydrant', 'recycling', 'waste_disposal', 'height_restrictor', 'bollard']),
    'dams': ('infrastructure', ['dam']),
    'piers': ('infrastructure', ['pier', 'breakwater', 'quay', 'groyne']),
    'marinas': ('land_use', ['marina']),
    'parks': ('land_use', ['theme_park', 'water_park', 'sled', 'sleigh']),
    'courses': ('land_use', ['track']),
    'coasters': ('infrastructure', ['roller_coaster', 'bridge']),
    'points': ('infrastructure', ['bench', 'information', 'artwork', 'street_lamp', 'waste_basket', 'post_box', 'vending_machine', 'picnic_table', 'atm', 'bicycle_parking', 'charging_station']),
    'orchards': ('land_use', ['orchard', 'meadow', 'animal_keeping']),
    'farms': ('land_use', ['greenhouse_horticulture', 'farmyard', 'aquaculture']),
    'factories': ('land_use', ['industrial', 'works', 'depot', 'garages']),
    'campuses': ('land_use', ['school', 'kindergarten', 'hospital', 'religious', 'university', 'college']),
    'barriers': ('infrastructure', ['wall', 'fence', 'hedge', 'retaining_wall', 'guard_rail', 'city_wall']),
}
TAGS = ['sport', 'surface', 'height', 'material', 'fence_type', 'wall', 'wall:type', 'lit', 'hoops', 'covered', 'fenced', 'par', 'ref', 'golf', 'barrier',
        'construction', 'opening_date', 'landuse', 'resource', 'produce', 'crop', 'garden:type', 'garden:style', 'content', 'tower:type', 'tower:construction', 'communication:mobile_phone',
        'operator:type', 'access', 'direction', 'fountain', 'recycling_type', 'maxheight', 'building', 'name', 'attraction', 'roller_coaster', 'man_made', 'floating', 'information', 'board_type', 'artwork_type', 'backrest', 'seats', 'vending',
        'capacity', 'bicycle_parking', 'lamp_mount', 'support', 'waterway', 'historic', 'memorial',
        'trees', 'orchard', 'plant', 'animal', 'meadow', 'industrial', 'product', 'works', 'religion', 'denomination', 'school', 'isced:level', 'emergency', 'beds']
AREAS = {'piers', 'marinas'}  # groups with lines and outlines side by side: an outline gets the tag shape=area
LOOSE = .15  # metres a line may move when needless points go


def korea(lon, lat):
    # Tsushima and Iki, Hirado and Goto
    if lon > 129.05 and lat < 34.9 or lon > 127.6 and lat < 34.05:
        return False
    for (a, u), (b, v) in zip(BORDER, BORDER[1:]):
        if a <= lon <= b:
            return lat < u + (v - u) * (lon - a) / (b - a)
    return True


def grid(lon, lat):
    return (lon - LON) * KX, (LAT - lat) * KZ


def hidden(tags):
    level = tags.get('layer', '0')
    return (tags.get('indoor') == 'yes' or tags.get('location') in ('indoor', 'underground', 'roof', 'rooftop')
            or tags.get('covered') == 'yes' or level not in ('0', '') or tags.get('disused') == 'yes' or tags.get('abandoned') == 'yes')


def parts(shape):
    if shape.geom_type == 'Point':
        return [(shape, None)]
    if shape.geom_type == 'Polygon':
        return [(shape.exterior, True)]
    if shape.geom_type == 'MultiPolygon':
        return [(max(shape.geoms, key=lambda p: p.area).exterior, True)]
    if shape.geom_type == 'LineString':
        return [(shape, False)]
    if shape.geom_type == 'MultiLineString':
        return [(line, False) for line in shape.geoms]
    return []


def packed(line, closed):
    if closed is None:
        return [round(v * 10) for v in grid(line.x, line.y)]
    line = shapely.LineString([grid(*p[:2]) for p in line.coords]).simplify(LOOSE)
    points = [(round(x * 10), round(z * 10)) for x, z in line.coords]
    if closed:
        points.pop()
    points = [p for i, p in enumerate(points) if not i or p != points[i - 1]]
    if len(points) < (3 if closed else 2):
        return None
    out = list(points[0])
    for (a, b), (x, z) in zip(points, points[1:]):
        out += [x - a, z - b]
    return out


def main():
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
    OUT.mkdir(parents=True, exist_ok=True)
    for group, (kind, classes) in GROUPS.items():
        if len(sys.argv) > 2 and group not in sys.argv[2:]:
            continue
        data = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type={kind}/', filesystem=s3, format='parquet')
        box = ((ds.field('bbox', 'xmin') < EAST) & (ds.field('bbox', 'xmax') > WEST) & (ds.field('bbox', 'ymin') < NORTH) & (ds.field('bbox', 'ymax') > SOUTH))
        table = data.to_table(filter=box & ds.field('class').isin(classes), columns=['id', 'class', 'surface', 'source_tags', 'geometry'])
        rows, left = [], collections.Counter()
        for r in table.to_pylist():
            tags = dict(r['source_tags'] or [])
            if r['surface'] and 'surface' not in tags:
                tags['surface'] = r['surface']
            if group in ONLY and not any(tags.get(k) for k in ONLY[group]):
                continue
            shape = shapely.wkb.loads(r['geometry'])
            middle = shape.representative_point()
            x, z = grid(middle.x, middle.y)
            if not korea(middle.x, middle.y):
                left['abroad'] += 1
            elif math.hypot(x, z) <= HOME:
                left['seoul'] += 1
            elif hidden(tags):
                left['covered'] += 1
            else:
                few = {k: tags[k] for k in TAGS if tags.get(k)}
                for i, (line, closed) in enumerate(parts(shape)):
                    line = packed(line, closed)
                    if line:
                        rows.append([r['id'] + (f'/{i}' if i else ''), r['class'], {**few, 'shape': 'area'} if closed and group in AREAS else few, line])
        rows.sort(key=lambda r: r[0])
        text = json.dumps({'source': 'Overture Maps Foundation, OpenStreetMap contributors, ODbL 1.0', 'release': RELEASE, 'rows': rows}, ensure_ascii=False, separators=(',', ':'))
        (OUT / f'{group}.json.gz').write_bytes(gzip.compress(text.encode(), 9, mtime=0))
        print(group, len(rows), 'left out', dict(left), collections.Counter(r[1] for r in rows).most_common(8), flush=True)


if __name__ == '__main__':
    main()
