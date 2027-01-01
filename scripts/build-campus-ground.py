#!/usr/bin/env python3
"""Lawns, planting beds, woods, car parks, courts and trees of a campus, cut to the 10 m triangles of the terrain (data step).

Why: ground cover is stored every 10 m, so a lawn between two footpaths became a brown blur. Here the mapped outlines are cut to
  the triangles the terrain is drawn with, and public/app-ext/campus-ground.js puts the pieces into the terrain tile itself:
  sharp edges, the same material, no draw call of its own.
Sources: outlines OpenStreetMap contributors (ODbL 1.0). Where trees stand: Copernicus Sentinel-2 L2A, bucket sentinel-cogs, no
  key. Only the result is stored, no picture.
  A summer scene shows all green. Late April shows leafed trees while lawns (zoysia) are still straw coloured. January and
  December leave only the evergreens.
Estimates: single trees. The satellite gives the share of canopy per 10 m, the places inside it come from a hash, kinds are pine
  where it stays green in winter and zelkova or ginkgo elsewhere, heights are typical ones. OSM has nine single trees here.
Output: public/data/campus-ground-<id>.bin (deflate-raw, little endian)
  'KCG1', u16 tiles, u16 0; per 1 km tile: i16 tx, i16 tz, u16 points, u16 triangles, u16 trees, u16 lots
    points: u16 q (j * 101 + i), u8 class                                  cover of a terrain grid point
    triangles: u16 t (2 * (j * 100 + i), + 1 for the south-east half), u8 class of the whole triangle, u8 pieces, then per piece
      u8 class, u8 corners, u8 faces, corners * (u8 u, u8 v) in 1/255 of a cell, faces * 3 u8
    trees: u16 x, u16 z in cm / 2 from the corner of the tile, u8 height dm, u8 kind (0 zelkova, 1 pine, 2 ginkgo)
    lots: u8 cell (8 a row, 125 m), u8 direction of the walls (0 to 90 degrees), u8 paving (0 stone, 2 blocks), as in src/lot-grid.js
Usage: python3 scripts/build-campus-ground.py <OSM elements .json> [id]
  The JSON is what api.openstreetmap.org/api/0.6/map.json returns for the bounds (join the parts of a large area).
Needs: numpy, shapely, mapbox_earcut, rasterio
"""
import json, math, os, struct, sys, zlib
from collections import Counter

import mapbox_earcut as earcut
import numpy as np
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import Affine
from shapely import STRtree, box
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import polygonize, unary_union
from shapely.prepared import prep

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
SITES = {'kaist': {'ways': [73679850], 'utm': '52/S/CF',
                   'summer': ['S2B_52SCF_20260531_0_L2A', 'S2C_52SCF_20260615_0_L2A'], 'april': ['S2B_52SCF_20250426_0_L2A'],
                   'winter': ['S2B_52SCF_20260131_0_L2A', 'S2B_52SCF_20251212_0_L2A']}}
# classes = cover numbers of src/chunk-format.js, 16 to 31 are car parks with stall lines in one of 16 directions
WOOD, TURF, BED, PAVED, CLAY, TARTAN, ASPHALT, STALLS, LAWN = 1, 2, 5, 6, 4, 13, 14, 16, 32
CELL, SIDE = 10, 100

elements = json.load(open(sys.argv[1]))
elements = elements.get('elements', elements) if isinstance(elements, dict) else elements
ID = sys.argv[2] if len(sys.argv) > 2 else 'kaist'
SITE = SITES[ID]
node = {e['id']: ((e['lon'] - O['lon']) * O['kx'], (O['lat'] - e['lat']) * O['kz']) for e in elements if e['type'] == 'node'}
way = {e['id']: e for e in elements if e['type'] == 'way'}
line = lambda w: [node[n] for n in w['nodes'] if n in node]


def shape(e):
    if e['type'] == 'way':
        p = line(e)
        g = Polygon(p) if len(p) > 3 and p[0] == p[-1] else None
    else:
        ring = lambda role: unary_union(list(polygonize([line(way[m['ref']]) for m in e['members']
                                                         if m['type'] == 'way' and (m['role'] or 'outer') == role and m['ref'] in way and len(line(way[m['ref']])) > 1])))
        g = ring('outer').difference(ring('inner'))
    return g and g.buffer(0)


def find(test):
    return [(e['tags'], g) for e in elements if e['type'] != 'node' and test(e.get('tags', {})) for g in [shape(e)] if g and not g.is_empty]


campus = unary_union([shape(way[i]) for i in SITE['ways']])
near = campus.buffer(30)
area = lambda test: [(t, g.intersection(campus)) for t, g in find(test) if g.intersects(campus)]
join = lambda items: unary_union([g for _, g in items])
built = join(find(lambda t: 'building' in t and t.get('leisure') != 'pitch')).intersection(near)
water = join(find(lambda t: t.get('natural') == 'water')).intersection(near)
grass = join(area(lambda t: t.get('landuse') in ('grass', 'meadow', 'village_green') or t.get('leisure') == 'garden'))
beds = join(area(lambda t: t.get('natural') in ('shrubbery', 'scrub')))
wood = join(area(lambda t: t.get('natural') == 'wood' or t.get('landuse') == 'forest'))
WIDE = {'primary': 18, 'secondary': 14, 'tertiary': 10, 'residential': 7, 'unclassified': 7, 'living_street': 6, 'service': 5, 'pedestrian': 5, 'footway': 2, 'path': 1.6, 'steps': 2, 'cycleway': 2.4}
ways = [(t, LineString(line(e)).buffer(WIDE[t['highway'].replace('_link', '')] / 2, cap_style='flat')) for e in way.values() for t in [e.get('tags', {})]
        if t.get('highway', '').replace('_link', '') in WIDE and t.get('area') != 'yes' and len(line(e)) > 1]
ways = [(t, g) for t, g in ways if g.intersects(near)]
squares = join(area(lambda t: t.get('highway') == 'pedestrian' and t.get('area') == 'yes'))
# A path drawn across a lawn or a wood is a gap in it. Bare earth between trees stays part of the wood.
paths = unary_union([g for t, g in ways if t.get('surface') not in ('dirt', 'grass', 'ground', 'unpaved')])


def court(t):
    s, kind = t.get('surface'), t.get('sport', '')
    if s in ('sand', 'clay', 'dirt', 'ground'): return CLAY
    if t.get('leisure') == 'track': return TARTAN
    if 'soccer' in kind or 'futsal' in kind or 'baseball' in kind or s in ('grass', 'artificial_turf'): return TURF
    return TARTAN if 'basketball' in kind or 'badminton' in kind or 'volleyball' in kind or 'tennis' in kind else None


def stalls(g):  # direction of the long side of the lot, in sixteenths of a right angle, as in build-korea-school-grounds.py
    r = list(g.minimum_rotated_rectangle.exterior.coords)
    e = max(((r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]) for i in range(4)), key=lambda q: q[0] ** 2 + q[1] ** 2)
    return STALLS + int(round((math.atan2(e[1], e[0]) % (math.pi / 2)) / (math.pi / 2) * 16)) % 16


layers = {}
def lay(cls, g):
    if g and not g.is_empty: layers.setdefault(cls, []).append(g)

for t, g in area(lambda t: t.get('amenity') == 'parking' and t.get('parking', 'surface') in ('surface', 'street_side', 'lane')):
    for p in getattr(g, 'geoms', [g]): lay(stalls(p) if p.area >= 250 else ASPHALT, p)
courts = area(lambda t: t.get('leisure') in ('pitch', 'track') and 'building' not in t)
for t, g in courts:
    if court(t): lay(court(t), g)
pitch = join(courts)
solid = unary_union([built, pitch, water])
lay(WOOD, wood.difference(unary_union([solid, paths, grass, beds])))
lay(BED, beds.difference(solid))
lay(LAWN, grass.difference(unary_union([solid, paths, beds, squares])))
# Corners closer than .4 m to the straight line and scraps under 12 m2 cost triangles and are not seen.
def plain(g):
    g = g.buffer(-.2).buffer(.2, join_style='mitre').simplify(.4).buffer(0)
    return unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 6]) for p in getattr(g, 'geoms', [g]) if p.area > 12])

layers = {c: plain(unary_union(gs)) for c, gs in layers.items()}
if WOOD in layers: layers[WOOD] = layers[WOOD].simplify(2.5).buffer(0).intersection(campus)  # a wood has no sharp corners
layers = {c: g for c, g in layers.items() if not g.is_empty}
print({c: f'{g.area / 1e4:.1f} ha' for c, g in layers.items()})

# ---- canopy share per place from the satellite ----
x0, z0, x1, z1 = [int(math.floor(v / CELL)) * CELL for v in campus.bounds]
x0 -= 50; z0 -= 50; NX, NZ = (x1 - x0) // CELL + 12, (z1 - z0) // CELL + 12
T = Affine(CELL / O['kx'], 0, O['lon'] + (x0 - CELL / 2) / O['kx'], 0, -CELL / O['kz'], O['lat'] - (z0 - CELL / 2) / O['kz'])


def ndvi(scenes):
    out = []
    for s in scenes:
        band = []
        for b in ('B04', 'B08'):
            url = f"https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/{SITE['utm']}/{s[10:14]}/{int(s[14:16])}/{s}/{b}.tif"
            with rasterio.open(url) as src, WarpedVRT(src, crs='EPSG:4326', transform=T, width=NX, height=NZ, resampling=rasterio.enums.Resampling.bilinear) as v:
                band.append(v.read(1).astype(np.float32))
        out.append((band[1] - band[0]) / np.maximum(band[1] + band[0], 1))
    return np.mean(out, 0)


def reader(a):
    def at(x, z):
        u, v = (x - x0) / CELL, (z - z0) / CELL
        i, j = int(u), int(v); u -= i; v -= j
        return float((a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v)
    return at


summer, april, winter = (reader(ndvi(SITE[k])) for k in ('summer', 'april', 'winter'))
clear = prep(unary_union([built.buffer(3), pitch.buffer(1.5), water.buffer(1), wood] + [g.buffer(1.6 if t['highway'] in ('footway', 'path', 'steps', 'pedestrian', 'cycleway') else 2.5) for t, g in ways]))
lots = prep(join(area(lambda t: t.get('amenity') == 'parking')))
green = prep(unary_union([layers[LAWN], layers.get(BED, Point())]).buffer(.5))
inside = prep(campus.buffer(-3))


def rnd(i, j, s):
    h = (i * 374761393 + j * 668265263 + s * 2147483647) & 0xffffffff
    h = ((h ^ h >> 13) * 1274126177) & 0xffffffff
    return ((h ^ h >> 16) & 0xffffff) / 0x1000000


STEP, trees = 6.5, []
for j in range(int((z0) / STEP), int((z0 + NZ * CELL) / STEP)):
    for i in range(int(x0 / STEP), int((x0 + NX * CELL) / STEP)):
        x, z = (i + .15 + .7 * rnd(i, j, 1)) * STEP, (j + .15 + .7 * rnd(i, j, 2)) * STEP
        p = Point(x, z)
        if not inside.contains(p) or clear.intersects(p): continue
        # Zoysia lawns read .25 to .4 in late April, closed canopy .7 and more. The evergreen share shows in winter.
        leaf, ever = (april(x, z) - .36) / .34, (winter(x, z) - .24) / .3
        share = max(0, min(1, leaf)) * (1 if summer(x, z) > .45 else 0)
        if not green.contains(p): share *= .25 if lots.contains(p) else .5  # paved ground: a tree pit now and then
        if rnd(i, j, 3) >= share * .9: continue
        kind = 1 if rnd(i, j, 4) < ever * 1.4 else 2 if rnd(int(x // 90), int(z // 90), 5) < .22 else 0
        trees.append((x, z, 7.5 + 4.5 * rnd(i, j, 6) + (1.5 if kind == 1 else 0), kind))
print(len(trees), 'trees', Counter(t[3] for t in trees))

# ---- cutting ----
def faces(g):
    """Corners and triangles of a shape inside one cell, corners in 1/255 of the cell."""
    out = []
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type != 'Polygon' or p.area < .06: continue
        rings = [list(p.exterior.coords)[:-1]] + [list(r.coords)[:-1] for r in p.interiors]
        v = np.array([q for r in rings for q in r], dtype=np.float64)
        f = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3)
        out.append((v, f))
    return out


keys = sorted(layers)
tree = {c: STRtree(list(getattr(layers[c], 'geoms', [layers[c]]))) for c in keys}
parts = {c: list(getattr(layers[c], 'geoms', [layers[c]])) for c in keys}
pond, whole = prep(water.buffer(2)) if not water.is_empty else None, prep(campus)
tiles, pieces, count = {}, 0, Counter()
get = lambda tx, tz: tiles.setdefault((tx, tz), {'points': [], 'tris': [], 'trees': [], 'lots': []})
for cz in range(z0 // CELL, z0 // CELL + NZ):
    for cx in range(x0 // CELL, x0 // CELL + NX):
        x, z = cx * CELL, cz * CELL
        tx, tz, i, j = cx // SIDE, cz // SIDE, cx % SIDE, cz % SIDE
        if whole.contains(Point(x, z)) and not (pond and pond.contains(Point(x, z))):
            here = next((c for c in (LAWN, BED, WOOD, *[k for k in keys if k not in (LAWN, BED, WOOD)]) for k in tree[c].query(Point(x, z), 'intersects')), PAVED)
            for a, b, u, v in ((tx, tz, i, j), (tx - 1, tz, i + SIDE, j), (tx, tz - 1, i, j + SIDE), (tx - 1, tz - 1, i + SIDE, j + SIDE)):
                if u <= SIDE and v <= SIDE and here != WOOD: get(a, b)['points'].append((v * 101 + u, here))
        for half in (0, 1):
            t = Polygon([(x, z), (x, z + CELL), (x + CELL, z)] if not half else [(x + CELL, z + CELL), (x + CELL, z), (x, z + CELL)])
            if not whole.contains(t) or pond and pond.intersects(t): continue
            cut = []
            for c in keys:
                g = [parts[c][k].intersection(t) for k in tree[c].query(t, 'intersects')]
                g = [q for q in g if q.area > .06]
                if g: cut.append((c, unary_union(g)))
            full = [c for c, g in cut if g.area > 49]
            if full:
                get(tx, tz)['tris'].append((2 * (j * SIDE + i) + half, full[-1], [])); count['whole'] += 1; continue
            get(tx, tz)['tris'].append((2 * (j * SIDE + i) + half, PAVED, [(c, v, f) for c, g in cut for v, f in faces(g)]))
            count['cut' if cut else 'paved'] += 1; pieces += sum(len(f) for c, g in cut for v, f in faces(g))
# Paving follows the walls around it. Mapped surfaces on this campus are nearly all paving_stones, squares get the larger stone.
walls = STRtree(list(getattr(built, 'geoms', [built])))
for lz in range(z0 // 125, z1 // 125 + 1):
    for lx in range(x0 // 125, x1 // 125 + 1):
        cell = box(lx * 125, lz * 125, lx * 125 + 125, lz * 125 + 125)
        if cell.intersection(campus).area < .3 * 125 * 125: continue
        c = s = 0
        for k in walls.query(cell.buffer(30), 'intersects'):
            ring = list(walls.geometries[k].exterior.coords)
            for (ax, az), (bx, bz) in zip(ring, ring[1:]):
                a, n = 4 * math.atan2(bz - az, bx - ax), math.hypot(bx - ax, bz - az)
                c += n * math.cos(a); s += n * math.sin(a)
        turn = round(math.atan2(s, c) / (2 * math.pi) % 1 * 255)
        get(lx // 8, lz // 8)['lots'].append((lz % 8 * 8 + lx % 8, turn, 0 if squares.intersection(cell).area > 900 else 2))
for x, z, h, kind in trees: get(int(x // 1000), int(z // 1000))['trees'].append((x, z, h, kind))

out = bytearray(b'KCG1' + struct.pack('<HH', len(tiles), 0))
for (tx, tz), q in sorted(tiles.items()):
    out += struct.pack('<hhHHHH', tx, tz, len(q['points']), len(q['tris']), len(q['trees']), len(q['lots']))
    for a, c in q['points']: out += struct.pack('<HB', a, c)
    for t, base, cut in q['tris']:
        cell = t >> 1; ox, oz = tx * 1000 + cell % SIDE * CELL, tz * 1000 + cell // SIDE * CELL
        out += struct.pack('<HBB', t, base, len(cut))
        for c, v, f in cut:
            assert len(v) < 256 and len(f) < 256
            uv = np.clip(np.rint((v - [ox, oz]) / CELL * 255), 0, 255).astype(np.uint8)
            out += bytes((c, len(v), len(f))) + uv.tobytes() + f.astype(np.uint8).tobytes()
    for x, z, h, kind in q['trees']: out += struct.pack('<HHBB', round((x - tx * 1000) * 50), round((z - tz * 1000) * 50), round(h * 10), kind)
    for q3 in q['lots']: out += bytes(q3)
pack = zlib.compressobj(9, zlib.DEFLATED, -15)
out = pack.compress(bytes(out)) + pack.flush()
open(os.path.join(ROOT, f'public/data/campus-ground-{ID}.bin'), 'wb').write(out)
print(dict(count), pieces, 'cut triangles', len(out), 'bytes', sorted(tiles))
