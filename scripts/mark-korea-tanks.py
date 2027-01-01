#!/usr/bin/env python3
"""Storage tanks, LNG tanks, silos and gas spheres in the nationwide macro tiles (public/korea/m_{gx}_{gz}.bin).

They stood as round houses with windows, or were missing. This script takes the tanks OpenStreetMap knows (Overture base/infrastructure
and building classes, ODbL), turns the block at that place into a tank or adds one, and sets header bit 14. korea-stream.js makes that a plain
round wall and public/props/tanks.js stands the real shape around it.

What a record says: bit 14, kind 6, bit 12 (estimated height), and a regular outline of equal area whose number of corners is the kind:
12 tank with a cone roof, 9 tank with a floating roof, 13 LNG tank, 11 silo, 10 gas sphere. Heights and the share of floating roofs are estimates from the usual proportions of each kind.

Round blocks that OpenStreetMap does not know as tanks become one only where a mapped tank stands within NEAR metres.

Usage: python3 scripts/mark-korea-tanks.py --cache=/tmp/tanks [--check]
Needs numpy, scipy, shapely, pyarrow, requests. Run scripts/bake-korea-capacity.mjs afterwards for the touched tiles: nobody lives in a tank.
"""
import math, os, pickle, struct, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
fill = importlib.import_module('fill-korea-heights')
LAT0, LON0, KX, KZ = fill.LAT0, fill.LON0, fill.KX, fill.KZ
TANK, BOX, NEAR, MIN_R = 1 << 14, (124.5, 33, 130.95, 38.65), 150, 2.4
CORNERS = {'tank': 12, 'open': 9, 'lng': 13, 'silo': 11, 'sphere': 10}
# LNG terminals (Incheon, Tongyeong, Samcheok, Boryeong) and the coal domes of Gangneung: the wide tanks there have a concrete wall and a dome
DOMES = [(37.35, 126.61), (34.95, 128.43), (37.18, 129.34), (36.415, 126.495), (37.6, 129.0)]


def load(cache):
    """Mapped tanks as (x, z, radius, kind)."""
    import shapely
    out = os.path.join(cache, 'tanks.pkl')
    if os.path.exists(out):
        D = pickle.load(open(out, 'rb'))
    else:
        run, rel = importlib.import_module('estimate-korea-heights').overture(BOX)
        kinds = {'storage_tank', 'silo', 'gasometer'}
        D = {'release': rel,
             'inf': run('theme=base/type=infrastructure', ['bbox', 'class', 'geometry', 'source_tags'],
                        lambda q: (q['class'], q['geometry'], dict(q['source_tags'] or [])) if q['class'] in kinds else None),
             'bld': run('theme=buildings/type=building', ['bbox', 'class', 'geometry'],
                        lambda q: (q['class'], q['geometry'], {}) if q['class'] in kinds else None)}
        os.makedirs(cache, exist_ok=True); pickle.dump(D, open(out, 'wb'))
    T = []
    for c, g, tags in D['inf'] + D['bld']:
        g = shapely.transform(shapely.from_wkb(g), lambda a: np.c_[(a[:, 0] - LON0) * KX, (LAT0 - a[:, 1]) * KZ])
        if g.geom_type != 'Polygon' or 4 * math.pi * g.area / g.length ** 2 < .88: continue
        r = math.sqrt(g.area / math.pi)
        if r < MIN_R or any(math.hypot(q[0] - g.centroid.x, q[1] - g.centroid.y) < max(q[2], r) * .8 for q in near(T, g.centroid)): continue
        T.append((g.centroid.x, g.centroid.y, r, kind(c, g.centroid.x, g.centroid.y, r, tags)))
        GRID.setdefault((int(T[-1][0] // 100), int(T[-1][1] // 100)), []).append(T[-1])
    return D['release'], T


GRID = {}


def near(T, p):
    i, j = int(p.x // 100), int(p.y // 100)
    return [q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in GRID.get((i + a, j + b), [])]


def kind(c, x, z, r, tags):
    """The wide `silo` and `gasometer` of the map are ordinary tanks on the satellite picture."""
    la, lo = LAT0 - z / KZ, LON0 + x / KX
    if tags.get('storage_tank') == 'spherical': return 'sphere'
    if c == 'silo' and r < 4.5: return 'silo'
    if r > 33 and any(abs(la - a) < .03 and abs(lo - b) < .03 for a, b in DOMES): return 'lng'
    return 'open' if fill.rnd(round(x), round(z)) < (0 if r < 11 else .35 if r < 34 else .75) else 'tank'


def height(k, r):
    """Usual proportions: shells of 1 to 2 widths for small tanks, 15 to 20 m for the large ones, LNG tanks about 38 m to the rim."""
    if k == 'sphere': return r * 2.25
    if k == 'lng': return 38
    if k == 'silo': return min(32, max(9, r * 4))
    return min(max(5, r * 2.2), 11) if r < 6 else min(20, 10.5 + (r - 6) * .3)


def main():
    from scipy.spatial import cKDTree
    args = dict(a.lstrip('-').split('=', 1) if '=' in a else (a.lstrip('-'), '1') for a in sys.argv[1:])
    rel, T = load(args['cache'])
    ok = fill.load_scope(); mapped = np.array([t[:2] for t in T]); K = cKDTree(mapped)
    T = [t for t in T if ok(int(t[0] // 500), int(t[1] // 500))]
    n = dict(turned=0, added=0, round=0, covered=0, full=0); touched = 0; count = {}
    for gx, gz, path in fill.tiles():
        raw, B = fill.decode(path, gx, gz)
        mine = [t for t in T if t[0] // 16000 == gx and t[1] // 16000 == gz]
        P = np.array([b[3:5] for b in B]).reshape(-1, 2); gone, add = set(), {}
        tree = cKDTree(P) if len(P) else None
        for x, z, r, k in mine:
            hit = [B[i] for i in tree.query_ball_point((x, z), max(60, r * 2))] if tree else []
            same = [b for b in hit if b[0] not in gone and math.hypot(b[3] - x, b[4] - z) < max(2, r * .6) and .4 < b[5] / (math.pi * r * r) < 2.5]
            # a tank inside a larger building stays part of it
            if not same and any(inside(x, z, b[6]) for b in hit if b[0] not in gone): n['covered'] += 1; continue
            gone |= {b[0] for b in same}; n['turned' if same else 'added'] += 1
            add.setdefault(slot(x, z), []).append((x, z, r, k))
        for b in B:
            if b[0] in gone or b[1] >> 13 & 3 or b[1] >> 4 & 7 < 3 or (r := is_round(b)) < 4: continue
            if K.query(b[3:5])[0] < NEAR:
                gone.add(b[0]); n['round'] += 1; add.setdefault(slot(b[3], b[4]), []).append((b[3], b[4], r, kind('', b[3], b[4], r, {})))
        if not add: continue
        touched += 1
        for L in add.values():
            for t in L: count[t[3]] = count.get(t[3], 0) + 1
        if 'check' not in args: open(path, 'wb').write(fill.encode(rebuild(raw, gone, add)))
    print(f"[mark-korea-tanks] Overture {rel}: {n['turned']} blocks turned into tanks, {n['round']} round ones beside them, {n['added']} added, {n['covered']} inside a building left; {count}; {touched} tiles")


def slot(x, z):
    return (int(z // 500) & 31) << 5 | int(x // 500) & 31


def inside(x, z, P):
    c = False
    for (a, b), (d, e) in zip(P, P[-1:] + P[:-1]):
        if (b > z) != (e > z) and x < (d - a) * (z - b) / (e - b) + a: c = not c
    return c


def is_round(b):
    """Radius of a round outline, else 0."""
    P = b[6]
    if len(P) < 7: return 0
    r = [math.hypot(p[0] - b[3], p[1] - b[4]) for p in P]; m = sum(r) / len(r); L = sum(math.dist(p, q) for p, q in zip(P, P[1:] + P[:1]))
    return math.sqrt(b[5] / math.pi) if max(r) - min(r) < .14 * m + .5 and 4 * math.pi * b[5] / L ** 2 > .9 else 0


def record(x, z, r, k):
    m = CORNERS[k]; q = r * math.sqrt(2 * math.pi / m / math.sin(2 * math.pi / m)); x0, z0 = x // 500 * 500, z // 500 * 500
    v = [round((c + 250) * 64) for i in range(m) for c in (x - x0 + q * math.cos(2 * math.pi * i / m), z - z0 + q * math.sin(2 * math.pi * i / m))]
    return struct.pack('<HBB', m | 6 << 4 | 3 << 8 | 1 << 12 | TANK, fill.enc_h8(height(k, r)), 0) + struct.pack(f'<{2 * m}H', *v)


def rebuild(raw, gone, add):
    """The tile without the records at the offsets in `gone` and with the tanks of `add` (slot: list) at the end of their slots."""
    out, off = bytearray(raw[:4 + 1025 * 4]), []
    for sl in range(1024):
        o0, o1 = struct.unpack_from('<II', raw, 4 + sl * 4); off.append(len(out)); new = [record(*t) for t in add.get(sl, [])]
        if o1 <= o0 + 2:
            out += struct.pack('<H', len(new)) + b''.join(new) + b'\0\0' if new else raw[o0:o1]; continue
        o, count, body, kept = o0 + 2, struct.unpack_from('<H', raw, o0)[0], bytearray(), len(new)
        for _ in range(count):
            size = 4 + ((raw[o] & 15) * 4 or 6)
            if o not in gone: body += raw[o:o + size]; kept += 1
            o += size
        out += struct.pack('<H', kept) + body + b''.join(new) + raw[o:o1]
    off.append(len(out)); struct.pack_into('<1025I', out, 4, *off)
    return out


if __name__ == '__main__':
    main()
