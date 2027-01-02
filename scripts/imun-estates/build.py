#!/usr/bin/env python3
"""Lays out the ground of new estates: a plan + the towers and ways of the map -> public/data/nature/NAME.bin.
Without a name it takes plan.py beside it, the new estates of Imun and Hwigyeong (imun-ground.bin). Another estate brings its own plan:
    python3 scripts/imun-estates/build.py scripts/daejo-estate/ground.py [--check]

The surfaces are cut so that no two overlap and none lies under a tower. Every triangle stays inside one half of a 10 m square of the
terrain, so that it lies flat on the ground of the game. Then come the trees and the edges along which beds are planted.
    python3 scripts/imun-estates/build.py [--check]
The file: length of the JSON (uint32), JSON, padding to 2, corners (uint16 pairs, 2 cm steps from the estate's corner), triangles (uint16 triples), sides of kerbs (uint16 pairs of corners). Deflated.
"""
import importlib.util, json, math, random, struct, subprocess, sys, zlib
from collections import defaultdict
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely import affinity
sys.path.insert(0, str(Path(__file__).parent))
OWN = next((a for a in sys.argv[1:] if not a.startswith('--')), str(Path(__file__).parent / 'plan.py'))
spec = importlib.util.spec_from_file_location('layout', OWN); P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/data/nature' / P.FILE
NAMES = P.NAMES
CELL, STEP, KERB = 10, .02, .16
pairs = lambda f: list(zip(f[::2], f[1::2]))
MAP = json.loads(subprocess.run(['node', str(Path(__file__).parent / 'ways.mjs'), *map(str, P.TILES)], capture_output=True, check=True, text=True).stdout)
ESTATES = {e['n']: e['areas'] for e in json.loads((ROOT / 'data/new-estate-walls.json').read_text())['estates']}
HOUSES = [q for q in (Polygon(pairs(b)) for b in MAP['b']) if q.area > 3]
HOUSES = [q if q.is_valid else q.buffer(0) for q in HOUSES]
TREE = shapely.STRtree(HOUSES)


def smooth(line, closed=False):
    """round the corners of a way: every bend is cut twice"""
    for _ in range(2):
        out = [line[0]]
        for a, b in zip(line, line[1:]):
            d = math.dist(a, b); t = min(.25, 2.4 / d) if d else 0
            out += [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), (b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t)]
        line = out + [line[-1]]
    return line


def halves(g):
    """the halves of the terrain squares that a shape touches"""
    x0, z0, x1, z1 = g.bounds
    out = []
    for i in range(math.floor(x0 / CELL), math.ceil(x1 / CELL)):
        for j in range(math.floor(z0 / CELL), math.ceil(z1 / CELL)):
            x, z, c = i * CELL, j * CELL, CELL
            pair = [Polygon([(x, z), (x + c, z), (x, z + c)]), Polygon([(x + c, z), (x + c, z + c), (x, z + c)])]
            out += P.split(pair) if hasattr(P, 'split') else pair  # a plan on ground with walls and banks cuts them finer
    return np.array(out)


def flat(g):  # polygons of a geometry
    return [p for p in shapely.get_parts(g) if p.geom_type == 'Polygon' and p.area > .004] if not g.is_empty else []


def clean(g, r=.05):  # drop slivers thinner than 2r
    return g.buffer(-r, join_style='mitre').buffer(r, join_style='mitre')


def estate(e):
    if e in NAMES:
        ground = unary_union([Polygon(pairs(a)) for a in ESTATES[NAMES[e]]] + [Polygon(pairs(a)).buffer(0) for a in P.EXTRA[e]])
    else:
        ground = Polygon(pairs(P.OUT[e]))
    ground = ground.buffer(0)
    near = [HOUSES[i] for i in TREE.query(ground)]
    houses = unary_union([h.buffer(.02, join_style='mitre') for h in near])
    streets = []
    for r in MAP['r']:
        if r['c'] <= 4:
            l = LineString(pairs(r['p']))
            if l.distance(ground) < 20: streets.append(l.buffer(r['w'] / 2 + (3.4 if r['c'] < 4 else 1.6 if r['w'] > 4.5 else .4), quad_segs=3))
    if e == 4:  # the first estate keeps its own ground
        streets.append(unary_union([Polygon(pairs(a)) for a in ESTATES[NAMES[1]]]))
    ground = ground.difference(unary_union(streets)).buffer(0)
    top = []  # (surface, shape), later ones cover earlier ones
    doors = []
    if e in P.FOOT:
        m, wide, small = P.FOOT[e]
        for r in MAP['r']:
            if r['c'] == 7 or r['c'] == 5 and r['w'] < 6:
                l = LineString(pairs(r['p']))
                if l.distance(ground) < 5: (doors if r['w'] < 2.45 else top).append((m, l.buffer((small if r['w'] < 2.45 else wide if r['c'] == 7 else 5.6) / 2, quad_segs=2, cap_style='square')))
    else:
        for r in MAP['r']:
            if r['c'] == 7 and r['w'] < 2.45:
                l = LineString(pairs(r['p']))
                if l.distance(ground) < 5: doors.append((P.BEIGE, l.buffer(1.2, quad_segs=2, cap_style='square')))
    order = []
    for a in P.A:
        if a[0] != e: continue
        if a[-1] == 'disc':
            x, z, rx, rz = a[2]; n = 12 if rx < 3 else 20 if rx < 7 else 28
            order.append((a[1], Polygon([(x + rx * math.cos(k / n * math.tau), z + rz * math.sin(k / n * math.tau)) for k in range(n)])))
        else:
            q = Polygon(pairs(a[2])).buffer(0); m = a[1]
            if m in (P.GREEN, P.SAND, P.TEAL, P.BLUE, P.WATER, P.LAWN, P.CREAM) and q.area < 1400:  # play areas and pools have round outlines
                q = Polygon(smooth(list(q.exterior.coords)))
            order.append((m, q))
    ways = [(m, LineString(smooth(pairs(l))).buffer(w / 2, quad_segs=3)) for q, m, w, l in P.W if q == e]
    paving = {P.PALE, P.GREY, P.DARK, P.SLAB, P.BEIGE, P.BROWN}
    # plazas and walks first, the drives over them, then what lies within them
    top = doors + top + [o for o in order if o[0] in paving - {P.SLAB}] + ways + [o for o in order if o[0] not in paving - {P.SLAB}]
    left, layers = ground.difference(houses), defaultdict(list)
    for m, q in reversed(top):
        got = clean(left.intersection(q))
        if got.is_empty: continue
        layers[m].append(got); left = left.difference(got.buffer(.001))
    rest = clean(left, .12)
    hard = unary_union([g for m, L in layers.items() if m not in (P.LAWN, P.SOIL) for g in L])
    lawn = unary_union(layers.pop(P.LAWN, [])) if P.LAWN in layers else Polygon()
    # groves on bare soil with litter, clearings of lawn between them
    soft = unary_union([rest, lawn])
    kerb = clean(soft.intersection(hard.buffer(KERB, quad_segs=2)), .02)
    layers[P.KERB] = [kerb]
    rest, lawn = rest.difference(kerb), lawn.difference(kerb)
    rng = random.Random(e * 97)
    x0, z0, x1, z1 = ground.bounds
    glades = []
    for _ in range(int(ground.area / 700)):
        c = Point(rng.uniform(x0, x1), rng.uniform(z0, z1)); r = rng.uniform(4, 9)
        glades.append(Polygon([(c.x + r * (1 + .3 * math.sin(3 * t + r)) * math.cos(t), c.y + r * .75 * (1 + .25 * math.cos(2 * t + r)) * math.sin(t)) for t in [k / 24 * math.tau for k in range(24)]]).buffer(0))
    glades = clean(rest.intersection(unary_union(glades)), .3)
    layers[P.LAWN] = [unary_union([lawn, glades])]; layers[P.SOIL] = [clean(rest.difference(glades), .02)]
    # ---- triangles
    ox, oz = math.floor(x0), math.floor(z0)
    corners, index, tris, groups = [], {}, [], []
    def corner(x, z):
        nonlocal index
        k = (round((x - ox) / STEP), round((z - oz) / STEP))
        if k not in index: index[k] = len(corners); corners.append(k)
        return index[k]
    faces = []  # sides of the kerbs towards the paving
    grid = halves(ground); half = shapely.STRtree(grid)
    for m in sorted(layers):
        start, index = len(tris), {}  # every surface has corners of its own
        first = len(corners)
        for g in flat(unary_union(layers[m]).simplify(.04)):
            for i in half.query(g):
                piece = grid[i].intersection(g)
                if piece.is_empty: continue
                for p in flat(piece):
                    for t in shapely.get_parts(shapely.constrained_delaunay_triangles(p)):
                        a = [corner(*v) for v in list(t.exterior.coords)[:3]]
                        if len(set(a)) < 3: continue
                        (ax, az), (bx, bz), (cx, cz) = (corners[k] for k in a); s = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
                        if s: tris.append(a if s < 0 else [a[0], a[2], a[1]])  # counter clockwise seen from above
        if m == P.KERB:
            used = defaultdict(int)
            for a in tris[start:]:
                for i in range(3): used[a[i], a[(i + 1) % 3]] += 1
            for (i, j), _ in used.items():
                if (j, i) in used: continue
                p, q = corners[i], corners[j]; x, z = (p[0] + q[0]) / 2 * STEP + ox, (p[1] + q[1]) / 2 * STEP + oz
                if math.dist(p, q) * STEP > .2 and hard.distance(Point(x, z)) < .06: faces.append((i, j))
        if len(tris) > start: groups.append([m, len(tris) - start, len(corners) - first])
    # ---- edges for beds: planted ground behind a kerb, on the left of the line
    edges = []
    planted = unary_union([rest, kerb]).simplify(.15)
    for g in flat(planted):
        g = shapely.geometry.polygon.orient(g, 1)
        for ring in [g.exterior, *g.interiors]:
            run, c = [], list(ring.coords)
            for a, b in zip(c, c[1:]):
                mid = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                if hard.distance(mid) < .3 or run and math.dist(a, b) < .5: run = run + [b] if run else [a, b]
                else:
                    if run: edges.append(run)
                    run = []
            if run: edges.append(run)
    edges = [[round(v, 1) for p in L for v in p] for L in edges if LineString(L).length > 7]
    # ---- lamps every 20 m or so and benches beside the walks, half a metre into the planted ground
    small, lit, seats = [], [], []
    soft_in = unary_union([rest, kerb, lawn])
    for line, w, bench in [(LineString(smooth(pairs(l))), w, m not in (P.GREY,)) for q, m, w, l in P.W if q == e and m not in (P.PALE, P.WATER)] + [(LineString(pairs(r['p'])), 5, True) for r in MAP['r'] if e in P.FOOT and r['c'] == 7 and r['w'] > 2.45]:
        s = 5.0
        while s < line.length - 2:
            p, q = line.interpolate(s), line.interpolate(s + .5); d = p.distance(q)
            nx, nz = -(q.y - p.y) / d, (q.x - p.x) / d; s += 10
            side = 1 if int(s / 20) % 2 else -1
            for k in (side, -side):
                spot = lambda o: (p.x + nx * k * (w / 2 + o), p.y + nz * k * (w / 2 + o))
                lamp = int(s / 10) % 2; at = Point(spot(.55 if lamp else .8))
                if not soft_in.contains(at.buffer(.3 if lamp else .7)) or any(at.distance(o) < (17 if lamp else 24) for o in (lit if lamp else seats)): continue
                (lit if lamp else seats).append(at)
                small.append(['lamp' if lamp else 'bench', round(at.x, 1), round(at.y, 1), round(math.degrees(math.atan2(-nx * k, -nz * k)))])
                break
    # ---- trees: not in the way of doors and things
    keep = [Point(t[2], t[3]).buffer({'tea': 0, 'gate': 4, 'hut': 2.4, 'frame': 8, 'ring': 6, 'glass': 9, 'cloud': 6, 'pergola': 3, 'cascade': 6, 'crystal': 2, 'hall': 15, 'canopy': 5, **getattr(P, 'KEEP', {})}.get(t[1], 0)) for t in P.T if t[0] == e] + [Point(t[1], t[2]).buffer(1.2) for t in small]
    for t in P.T:
        if t[0] == e and t[1] in ('gate', 'canopy', 'pergola', 'glass'):
            keep.append(affinity.translate(affinity.rotate(box(-t[5] / 2, -3, t[5] / 2, 3), -t[4], origin=(0, 0)), t[2], t[3]))
        if t[0] == e and t[1] in ('wall', 'stones'): keep.append(LineString(pairs(t[5:])).buffer(1.1))
    room = unary_union([rest, glades]).buffer(-.9).difference(houses.buffer(2.6)).difference(unary_union(keep))
    trees, seen = [], defaultdict(list)
    shapely.prepare(room)
    for _ in range(int(ground.area / 3)):
        x, z = rng.uniform(x0, x1), rng.uniform(z0, z1)
        if not shapely.contains_xy(room, x, z): continue
        gap = 5.2 + 1.8 * rng.random(); i, j = int(x // 8), int(z // 8)
        if any(math.dist((x, z), q) < gap for a in (-1, 0, 1) for b in (-1, 0, 1) for q in seen[i + a, j + b]): continue
        seen[i, j].append((x, z))
        s = math.sin(x / 19 + e) + math.sin(z / 23 - e) + rng.uniform(-.9, .9)
        kind = 1 if s > .15 else 2 if s < -1.15 else 0  # pine, ginkgo, broad crown
        trees.append([round(x * 10), round(z * 10), kind, round((6.2 + 4.6 * rng.random() if kind == 1 else 5 + 3.6 * rng.random()) * 10)])
    trees.sort()
    share = {m: round(sum(g.area for g in L)) for m, L in layers.items()}
    print(e, 'ground', round(ground.area), 'm2,', len(tris), 'triangles,', len(corners), 'corners,', len(trees), 'trees,', len(edges), 'edges,', len(lit), 'lamps,', len(seats), 'benches,', len(faces), 'kerb sides,', 'planted', round((share.get(0, 0) + share.get(1, 0)) / ground.area * 100), '%')
    return dict(id=e, o=[ox, oz], box=[round(v, 1) for v in ground.bounds], n=[len(corners), len(tris), len(faces)], g=groups, trees=[v for t in trees for v in t], edges=edges, things=[list(t[1:]) for t in P.T if t[0] == e] + small), corners, tris, faces


def main():
    done = [estate(e) for e in P.ORDER]
    head = {'note': P.NOTE, 'step': STEP, 'estates': [d[0] for d in done]}
    text = json.dumps(head, ensure_ascii=False, separators=(',', ':')).encode(); text += b' ' * (len(text) % 2)
    raw = struct.pack('<I', len(text)) + text
    for _, c, t, f in done:
        assert len(c) < 65536
        raw += np.array(c, '<u2').tobytes() + np.array(t, '<u2').tobytes() + np.array(f, '<u2').tobytes()
    data = zlib.compress(raw, 9)
    print(len(raw), 'bytes,', len(data), 'packed')
    if '--check' in sys.argv: sys.exit(0 if OUT.exists() and zlib.decompress(OUT.read_bytes()) == raw else P.FILE + ' is out of date')
    OUT.write_bytes(data)


main()
