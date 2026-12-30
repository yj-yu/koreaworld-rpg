"""Refine the original 50 m Yeouido grid and shared HDEM tiles. See yeouido-grid.md."""

import csv
import json
import math
import struct
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import shapely as s
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import nearest_points


def roads(folder):
    keys = ["stops", "signals", "bumps", "crossings", "links", "lanes"]
    out = {k: [] for k in keys}
    for i in [-4, -3, -2]:
        for j in [1, 2]:
            buf = (folder / f"{i}_{j}.bin").read_bytes()
            assert buf[:4] == b"HDR1"
            off = 28
            for k, w, n in zip(keys, [4, 3, 5, 5, 6, 6], struct.unpack_from("<6I", buf, 4)):
                a = np.frombuffer(buf, "<i2", n * w, off).reshape(n, w).astype(float)
                off += 2 * n * w
                for p in [0, 2] if k in ["stops", "links", "lanes"] else [0]:
                    a[:, p : p + 2] = a[:, p : p + 2] / 10 + [2000 * i, 2000 * j]
                if w == 5:
                    a[:, 2] /= 10000
                    a[:, 3:] /= 10
                out[k].extend(a.tolist())
            assert off == len(buf)
    return out


public = Path(__file__).resolve().parents[1] / "public"


def read_js(path):
    return json.loads(path.read_text(encoding="utf8").split("export default ")[1].strip(" ;\n"))


base, source, control, dest = map(Path, sys.argv[1:5])
dest.mkdir(parents=True, exist_ok=True)
if len(sys.argv) == 5 and "NGII 1:1000" in base.read_text(encoding="utf8")[:450]:
    raise ValueError("Supply the unrefined OSM/CHMv2 grid as the baseline.")
cells = {(r[0], r[1]): r for r in read_js(base)}
meta, rows = json.loads(source.read_bytes())
plaza = read_js(public / "hanriver/yeouido-data.js")
zone = s.union_all([box(x * 50, z * 50, x * 50 + 50, z * 50 + 50) for x, z in cells])
s.prepare(zone)
layer = defaultdict(list)
stats = defaultdict(Counter)
sheets = set()


def key(x, z):
    return math.floor(x / 50), math.floor(z / 50)


for code, name, v, wkb in rows:
    g = s.from_wkb(wkb)
    if zone.intersects(g):
        if not g.is_valid:
            g = s.make_valid(g)
        g = g.intersection(zone)
        if g.is_empty:
            continue
        layer[name[:8]].append((g, v))
        sheets.add(code)
        stats[key(*g.representative_point().coords[0])][name[:8]] += 1
ledger = json.loads(Path(__file__).with_name("yeouido-sheets.json").read_bytes())
if ledger != {i: meta[i] for i in sheets}:
    raise ValueError("Sheet coverage or input digest changed. Review the sheet ledger before applying.")
hd = roads(public / "data/hd")
for name, features in hd.items():
    hd[name] = [r for r in features if key(*r[:2]) in cells]
    for x, z, *_ in hd[name]:
        stats[key(x, z)][name] += 1


def pieces(g, kind):
    if g.is_empty:
        return
    if g.geom_type == kind:
        yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from pieces(p, kind)


def merged(*names):
    return s.union_all([p for name in names for p, v in layer[name]])


def shape_at(x, z, u, v, w, h):
    a, b = math.cos(u), math.sin(u)
    return Polygon(
        [(x + i * a - j * b, z + i * b + j * a) for i, j in [(-v, -w), (v, -w), (v, w), (-v, w)]]
    ).buffer(h)


# This legacy pass is retained for reproducing the prior 10 m grid.
# The 1 m pass below replaces its crossing boxes with A004 outlines.
deck = merged("N1A_A007", "N1A_A006", "N1A_A009")
buildings = merged("N1A_B001")
streets = merged("N1A_A001")
walks = merged("N1A_A003")
pool = s.union_all([Polygon([(p[0], p[2]) for p in r]).buffer(0) for r in plaza["floors"]]).buffer(0.2)
crossings = [(shape_at(*r, 0), r) for r in hd["crossings"] if not deck.intersects(Point(r[:2]))]
access = s.union_all([p for p, r in crossings]).buffer(1.6)
links = s.union_all([LineString([r[:2], r[2:4]]) for r in hd["links"]]).buffer(1.45, quad_segs=2)
# Terrain is shared by renderer, physics and placement. Pin the existing
# plaza, athlete routes and fixed footprints. Taper towards water and tile margins.
fixed = [pool, box(-4200, 4060, -4050, 4270)]
for site in plaza["sites"]:
    x, z = site["x0"], site["z0"]
    fixed.append(box(x, z, x + 10 * (len(site["grid"][0]) - 1), z + 10 * (len(site["grid"]) - 1)))
for name in ["trees", "borderTrees", "mats", "bank", "verge"]:
    fixed.extend(Point(p[0], p[2]) for p in plaza[name])
fixed.extend(LineString([(p[0], p[2]) for p in path]) for path in plaza["paths"])
fixed.extend([box(-3610, 4485, -3380, 4660), box(-4510, 3860, -4230, 4030)])
foundation_count = len(fixed)
# Preserve author-placed objects in the standard prop tiles.
for x in range(-7, -2):
    for z in range(3, 6):
        path = public / f"chunks/bake_{x}_{z}.json"
        if not path.exists():
            raise FileNotFoundError(path)
        if path.exists():
            b = json.loads(path.read_bytes())
            if isinstance(b, list):
                fixed.extend(
                    Point(r[1], r[3])
                    for r in b
                    if isinstance(r, list) and len(r) > 3 and isinstance(r[1], (int, float))
                )


def points_of_line(g, d):
    for line in pieces(g, "LineString"):
        yield from s.line_interpolate_point(
            line, np.linspace(0, line.length, math.ceil(line.length / d) + 1)
        )


samples = [(q.x, q.y, v[1]) for g, v in layer["N1L_F001"] for q in points_of_line(g, 3)]
samples.extend((p.x, p.y, v[0]) for p, v in layer["N1P_F002"] if not deck.intersects(p))
checks = [
    (x, z, h)
    for x, z, h in json.loads(control.read_bytes())
    if key(x, z) in cells and not deck.intersects(Point(x, z))
]
# Seoul's older heights only corroborate nearby NGII data, never override it.
a = np.array(samples)
nearest, ii = cKDTree(a[:, :2]).query(np.array(checks)[:, :2])
backups = [q for q, d, i in zip(checks, nearest, ii) if d < 32 and abs(q[2] - a[i, 2]) < 1.6]
if len(sys.argv) == 7:
    from yeouido_meter import refine

    refine(
        cells,
        layer,
        fixed[:foundation_count] + [Point(p[0], p[2]) for k in ["shades", "bays"] for p in plaza[k]],
        zone,
        links,
        merged("N1A_E003"),
        deck,
        hd,
        np.array(samples + backups),
        np.array([q for q in checks if q not in backups]),
        Path(sys.argv[5]),
        Path(sys.argv[6]),
        public,
        dest,
        plaza["bays"],
        plaza["shades"],
    )
    raise SystemExit
samples.extend(backups)
print("sheets", len(sheets), "terrain", len(samples), "checks", len(checks), len(backups))
baseH = {
    (x * 5 + i, z * 5 + j): h[j * 6 + i]
    for (x, z), (_, _, h, *_) in cells.items()
    for j in range(6)
    for i in range(6)
}
coords = np.array(list(baseH))
xy = coords * 10
old = np.array(list(baseH.values())) / 100
a = np.array(samples)
dist, ind = cKDTree(a[:, :2]).query(xy, k=14)
w = 1 / (dist**2 + 6) ** 1.35
target = np.sum(w * a[ind, 2], axis=1) / w.sum(axis=1)


def gap(objs, limit):
    tree = s.STRtree(objs)
    d = np.full(len(xy), float(limit))
    (idx, _), ds = tree.query_nearest(
        s.points(xy), max_distance=limit, return_distance=True, all_matches=False
    )
    d[idx] = ds
    return d


def ramp(v):
    return np.clip(v, 0, 1)


protected = ramp((gap(fixed, 28) - 14.5) / 12) * ramp((gap([zone.boundary], 24) - 6) / 15)
protected *= ramp((gap([g for g, v in layer["N1A_B001"]], 21) - 7) / 14)
protected *= 0.3 + 0.7 * ramp(gap(list(s.get_parts(links)), 18) / 18)
shoreWeight = protected.copy()
protected *= ramp((old - 3.6) / 1.5) * ramp((23 - old) / 4)
rel = ramp((55 - dist[:, 0]) / 40)
change = np.clip(target - old, -3, 3) * rel
u, v = (coords - coords.min(axis=0)).T


def blurred(vals):
    arr = np.zeros((max(u) + 1, max(v) + 1))
    arr[u, v] = vals
    return gaussian_filter(arr, 1.15)[u, v]


delta = np.round(10 * protected * (0.8 * blurred(change) + 0.2 * change)).astype(int)
# Prevent the correction itself creating a sharp lip at pinned vertices.
ids = {tuple(p): i for i, p in enumerate(coords)}
for _ in range(5):
    for (x, z), i in ids.items():
        for dx, dz in [(1, 0), (0, 1)]:
            j = ids.get((x + dx, z + dz))
            if j is None:
                continue
            if abs(delta[i] - delta[j]) > 10:
                m, n = (i, j) if abs(delta[i]) > abs(delta[j]) else (j, i)
                delta[m] = delta[n] + int(np.sign(delta[m] - delta[n])) * 10
# Constrain the game water plane at the mapped water polygon. Keep
# existing navigation and landing clearances. The slope is interpolated.
river = merged("N1A_E003")
s.prepare(river)
distance = gap(list(s.get_parts(river.boundary)), 42)
signed = np.where(s.contains_xy(river, *xy.T), -distance, distance)
bank = ramp((31 - distance) / 18) * shoreWeight * ramp((12 - old) / 4)
shore = np.maximum(3.15, 3.55 + signed * 0.155)
delta = np.rint((1 - bank) * delta + bank * 10 * np.clip(shore - old, -3.0, 2.6)).astype(int)
print("bank", sum(bank > 0.2))
# Expose how well the terrain follows the source isolines. These control
# points were used during fitting and do not constitute independent validation.
for name, controls in [
    ("NGII", samples[: len(samples) - len(backups)]),
    ("Seoul", checks),
    ("Seoul unused", [p for p in checks if p not in backups]),
]:
    errors = []
    for x, z, y in controls:
        i, j = math.floor(x / 10), math.floor(z / 10)
        u1, v1 = x / 10 - i, z / 10 - j
        corners = [(i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1)]
        if not all(p in ids for p in corners):
            continue
        weights = [1 - u1 - v1, u1, v1, 0] if u1 + v1 <= 1 else [0, 1 - v1, 1 - u1, u1 + v1 - 1]
        ids4 = [ids[p] for p in corners]
        errors.append([abs(np.dot(weights, old[ids4] + f * delta[ids4] / 10) - y) for f in [0, 1]])
    print(name, len(errors), np.mean(errors, axis=0), np.median(errors, axis=0))
updates = {k: baseH[k] // 10 + int(delta[i]) for k, i in ids.items() if delta[i]}
pending = {}
for tx in range(-7, -2):
    for tz in range(3, 6):
        path = public / f"chunks/height_{tx}_{tz}.bin"
        buf = bytearray(path.read_bytes())
        assert struct.unpack_from("<4sHhhHHH", buf) == (b"HDEM", 1, tx, tz, 10, 105, 2)
        tile = np.frombuffer(buf, "<i2", 105**2, 16).reshape(105, 105)
        for (x, z), h in updates.items():
            i, j = x - 100 * tx + 2, z - 100 * tz + 2
            if 0 <= i < 105 and 0 <= j < 105:
                tile[j, i] = h
        if buf != path.read_bytes():
            pending[path] = buf
for (x, z), cell in cells.items():
    for j in range(6):
        for i in range(6):
            pos = x * 5 + i, z * 5 + j
            if pos in updates:
                cell[2][j * 6 + i] = updates[pos] * 10
                stats[x, z]["height"] += 1
print("height vertices", len(updates), min(delta), max(delta))


# Refine the visual layer on the same triangulation as the native DEM.
def parts(g):
    x, z, u, v = g.bounds
    for i in range(math.floor(x / 50), math.floor(u / 50) + 1):
        for j in range(math.floor(z / 50), math.floor(v / 50) + 1):
            if (i, j) in cells:
                yield i, j


def stamp(g, k, axis=None):
    if g.is_empty:
        return
    for i, j in parts(g):
        clip = s.clip_by_rect(g, i * 50, j * 50, i * 50 + 50, j * 50 + 50)
        for p in pieces(clip, "Polygon"):
            if p.area < 0.02:
                continue
            loops = []
            for r in [p.exterior, *p.interiors]:
                coords = [
                    n
                    for x, z in list(r.coords)[:-1]
                    for n in (round((x - i * 50) * 100), round((z - j * 50) * 100))
                ]
                if len(coords) >= 6:
                    loops.append(coords)
            if loops:
                cell = cells[i, j]
                if axis is not None:
                    if len(cell) == 7:
                        cell.append({})
                    cell[7][len(cell[3])] = axis
                cell[3].append([k, 0, *loops])


def mark(p, k, *args):
    ij = key(p.x, p.y)
    if ij not in cells:
        return
    i, j = ij
    cells[ij][4].append([k, round((p.x - i * 50) * 100), round((p.y - j * 50) * 100), *args])


def nearest(g, tree, limit):
    return len(tree.query(g, predicate="dwithin", distance=limit)) > 0


def h(p):
    ij = key(p.x, p.y)
    if ij not in cells:
        return 0
    return cells[ij][2][round(p.x % 50 / 10) + 6 * round(p.y % 50 / 10)] / 100


def local_points(types):
    return [
        Point(i * 50 + u / 100, j * 50 + v / 100)
        for (i, j), c in cells.items()
        for k, u, v, *_ in c[4]
        if k in types
    ]


def spread(g, spacing):
    for line in pieces(g, "LineString"):
        if line.length < 0.45:
            continue
        pts = list(points_of_line(line, spacing))
        for a, b in zip(pts, pts[1:]):
            yield a, b


# Retain original shoulders outside surveyed sections. Skip overpasses, railway and tunnel mouths.
stairs = merged("N1A_C039")
restricted = s.union_all([deck, pool, buildings])
bike = []
for g, (width, material, mode, *_) in layer["N1L_A003"]:
    if mode != "자전거전용도로":
        continue
    w = min(5, max(2, width or 3.3))
    bike.append(g.buffer(w / 2, quad_segs=3))
cycle = s.union_all(bike).difference(restricted).difference(links)
reserved = s.union_all([pool, buildings, deck, cycle, stairs, links])


# Offline spatial indices keep clipping local and reproducible at sheet joins.
def subtractor(g):
    polys = list(pieces(g, "Polygon"))
    tree = s.STRtree(polys)

    def cut(p):
        if p.is_empty:
            return p
        x, z, u, v = p.bounds
        for i in tree.query(p, predicate="intersects"):
            p = p.difference(s.clip_by_rect(polys[i], x - 1, z - 1, u + 1, v + 1).buffer(0))
        return p

    return cut


s.prepare(streets)
s.prepare(access)
s.prepare(deck)
kerbs = s.STRtree([g.boundary for g, v in layer["N1A_A001"]])
cut = subtractor(reserved)
for g, v in layer["N1A_A003"]:
    q = cut(g).simplify(0.065)
    stamp(q, 27 if "블록" in v[1] else 28)
    if q.is_empty:
        continue
    # Pale kerb along road edge only, interrupted at surveyed crosswalks.
    edge = q.boundary
    for line in pieces(edge, "LineString"):
        for a, b in spread(line, 2.5):
            if a.distance(b) < 0.25:
                continue
            mid = LineString([a, b]).centroid
            if not access.intersects(mid) and nearest(mid, kerbs, 0.32):
                mark(a, 30, round(math.atan2(b.y - a.y, b.x - a.x), 5), round(a.distance(b), 3))
for p in pieces(cycle, "Polygon"):
    stamp(p.simplify(0.08), 29)
    stamp(p.boundary.buffer(0.065, quad_segs=1).simplify(0.045), 30)
cut = subtractor(s.union_all([restricted, links]))
for g, v in layer["N1A_C043"]:
    stamp(cut(g).simplify(0.12), 33)
# HD crossing markings replace older approximate stripes where the same crossing exists.
s.prepare(access)
for (i, j), cell in cells.items():

    def keep(row):
        k, src, r, *_ = row
        if k in (5, 9, 11, 14) and not src:
            return False
        if k == 5 and 3403232528 <= src <= 3403232531:
            return False
        if k != 9:
            return True
        return not access.intersects(Point(i * 50 + np.mean(r[::2]) / 100, j * 50 + np.mean(r[1::2]) / 100))

    cell[3] = [p for p in cell[3] if keep(p)]
# Centre exit canopies on the footprint recorded by NGII. Retain OSM
# identity and station interaction locations in the game.
for c in cells.values():
    c[4] = [m for m in c[4] if m[0] not in (4, 5, 11, 12, 13, 14)]
    c[5] = [m for m in c[5] if not access.intersects(Point(c[0] * 50 + m[0] / 100, c[1] * 50 + m[1] / 100))]
portals = []
for g, v in layer["N1L_C046"]:
    if "여의나루" not in v[0] or not g.is_ring:
        continue
    n = int(v[0].split("지하철")[1][0])
    p = Polygon(g)
    portals.append(p)
    a, b = max(zip(g.coords, list(g.coords)[1:]), key=lambda t: math.dist(*t))
    angle = math.atan2(b[0] - a[0], b[1] - a[1]) % math.pi
    mark(p.centroid, 10 + n, round(angle, 5))
    stamp(p.buffer(1.05, quad_segs=2), 37)
    for side in [-1, 1]:
        point = Point(
            p.centroid.x + side * 6.5 * math.sin(angle), p.centroid.y + side * 6.5 * math.cos(angle)
        )
        stamp(shape_at(point.x, point.y, math.pi / 2 - angle, 1.36, 0.23, 0), 35)
assert len(portals) == 4
portals = s.union_all(portals).buffer(0.35)
# Fill narrow gaps between the existing carriageway and new survey edges.
# Keep native road triangles, through lanes and paint above this underlay.
roadcut = subtractor(s.union_all([deck, pool, buildings, walks, cycle, stairs]))
for g, v in layer["N1A_A001"]:
    stamp(roadcut(g).simplify(0.11), 36)
# Resurface the station approaches above the older 14 m wide generated lane.
for g, v in layer["N1A_A003"]:
    if g.distance(Point(-4015, 4400)) < 140:
        stamp(g.difference(access).simplify(0.065), 37)
# Tall pole lights at surveyed stop positions. Preserve the traffic system's
# vehicle signal heads, and pair foot signals to nearby crossing endpoints.
stops = s.STRtree(local_points({6}))
for p, v in layer["N1P_A014"]:
    if "버스" not in v[1] or nearest(p, stops, 13) or deck.intersects(p) or links.intersects(p):
        continue
    line = min(layer["N1L_A002"], key=lambda pair: pair[0].distance(p))[0]
    a, b = nearest_points(p, line)
    angle = math.atan2(a.x - b.x, b.y - a.y)
    mark(p, 6, round(angle, 4))

# Wide stands have consistent riser directions across several DEM facets.
# Store one shared normal for the full survey feature before clipping at 50 m.
for g, v in layer["N1A_C039"]:
    q = cut(g)
    if q.is_empty or q.area < 1:
        continue
    axis = None
    if q.area > 120:
        bounds = list(g.minimum_rotated_rectangle.exterior.coords)
        a, b = max(zip(bounds, bounds[1:]), key=lambda t: math.dist(*t))
        length = math.dist(a, b)
        if length > 22:
            dx, dz = (a[1] - b[1]) / length, (b[0] - a[0]) / length
            x, z = g.centroid.coords[0]
            if h(Point(x + 5 * dx, z + 5 * dz)) < h(Point(x - 5 * dx, z - 5 * dz)):
                dx, dz = -dx, -dz
            axis = [round(dx, 7), round(dz, 7)]
    stamp(q.simplify(0.035), 32 if v[1] == "스탠드" else 31, axis)
for poly, (x, z, a, l, w) in crossings:
    if l < 2 or w < 0.75:
        continue
    c, b = math.cos(a), math.sin(a)
    n = max(3, round(2 * l / 0.96))
    for d in np.linspace(-l + 0.35, l - 0.35, n):
        stamp(shape_at(x + c * d, z + b * d, a, 0.224, w, 0), 34)
    for sign in [-1, 1]:
        if math.hypot(x + 4015, z - 4403) < 55:
            for j in [-1, 1]:
                p = Point(
                    x + sign * c * (l + 1.35) - j * b * (w + 0.12),
                    z + sign * b * (l + 1.35) + j * c * (w + 0.12),
                )
                if not portals.intersects(p) and not links.contains(p):
                    mark(p, 4, 0)
        for d in [0.45, 0.8]:
            stamp(shape_at(x + sign * c * (l + d), z + sign * b * (l + d), a, 0.147, min(1.1, w), 0), 35)
# Approach markings from NGII. Game shaders draw through lanes, so only the
# standalone overview needs the fallback lane paint.
preview = []
for r in hd["lanes"] + hd["stops"]:
    l = LineString([r[:2], r[2:4]])
    if l.length < 0.15 or deck.intersects(l.centroid):
        continue
    preview.append(r)
(dest / "lanes15.json").write_text(json.dumps(preview, separators=(",", ":")))
# Reference lights, street trees and railings. All dimensions below are estimates.
for g in [streets, access, walks, cycle, restricted, stairs, links]:
    s.prepare(g)
entrances = s.STRtree(local_points({11, 12, 13, 14, 17, 18, 27}))
bus = s.STRtree(local_points({6, 15, 24}))
existing = s.STRtree(local_points({2, 23}))
lamps = []
for p, v in layer["N1P_C022"]:
    if (
        h(p) < 4
        or portals.intersects(p)
        or access.intersects(p)
        or restricted.intersects(p)
        or links.intersects(p)
        or cycle.contains(p)
        or stairs.contains(p)
    ):
        continue
    if nearest(p, entrances, 2.3) or nearest(p, existing, 6) or nearest(p, bus, 2.2):
        continue
    lamps.append(p)
    mark(p, 29, 1 if v[0] == "가로등" else 0)
fixtures = s.STRtree(lamps + local_points({5, 6, 11, 12, 13, 14, 17, 18, 23, 24}))
treepoints = []
crowns = s.STRtree(local_points({1}))
for p, v in layer["N1P_D003"]:
    if (
        h(p) < 4.5
        or portals.intersects(p)
        or restricted.intersects(p)
        or links.intersects(p)
        or stairs.intersects(p)
        or access.intersects(p)
        or cycle.intersects(p)
    ):
        continue
    if nearest(p, fixtures, 1.75) or nearest(p, crowns, 3):
        continue
    treepoints.append(p)
    mark(p, 1, 6 + int((p.x + p.y) % 4))
# Remove older plant estimates in surveyed exit and crossing clearances.
for (i, j), cell in cells.items():
    cell[4] = [
        m
        for m in cell[4]
        if m[0] not in (1, 2, 3, 28)
        or not (
            access.intersects(Point(i * 50 + m[1] / 100, j * 50 + m[2] / 100))
            or portals.intersects(Point(i * 50 + m[1] / 100, j * 50 + m[2] / 100))
        )
    ]
# Break fence runs at crosswalks and stairs. Keep high-level roads separate.
rails = s.STRtree(local_points({25, 20, 26}))
for g, v in layer["N1L_C053"]:
    if v[0] not in ("가드레일", "가드펜스"):
        continue
    for a, b in spread(g.simplify(0.12), 2.9):
        m = LineString([a, b]).centroid
        if (
            access.intersects(m)
            or portals.intersects(m)
            or links.intersects(m)
            or stairs.intersects(m)
            or deck.intersects(m)
            or cycle.intersects(m)
            or restricted.intersects(m)
        ):
            continue
        if nearest(m, rails, 2.8) or nearest(m, entrances, 2.3) or nearest(m, bus, 3):
            continue
        if min(h(a), h(b)) < 4 or a.distance(b) < 0.28:
            continue
        mark(
            a,
            31 if v[0] == "가드레일" else 32,
            round(math.atan2(b.y - a.y, b.x - a.x), 5),
            round(a.distance(b), 3),
        )
for g, v in layer["N1L_F004"]:
    if v[1] != "상단":
        continue
    for a, b in spread(g.simplify(0.1), 3.6):
        m = LineString([a, b]).centroid
        if (
            min(h(a), h(b)) < 3.8
            or links.intersects(m)
            or access.intersects(m)
            or restricted.intersects(m)
            or stairs.intersects(m)
            or walks.intersects(m)
            or cycle.intersects(m)
        ):
            continue
        if a.distance(b) < 0.25:
            continue
        mark(
            a, 33, round(math.atan2(b.y - a.y, b.x - a.x), 5), round(a.distance(b), 3), int(v[0] == "석축")
        )
signals = s.STRtree([Point(r[:2]) for r in hd["signals"]])
for p, v in layer["N1P_C049"]:
    if "보행" not in v[0] or not nearest(p, signals, 8):
        continue
    if deck.intersects(p) or portals.intersects(p) or nearest(p, fixtures, 0.65):
        continue
    # Orient towards the nearest HD crossing, avoiding unpaired vehicle signals.
    poly, r = min(crossings, key=lambda item: item[0].distance(p))
    if poly.distance(p) < 7:
        mark(p, 5, round(math.atan2(p.x - r[0], r[1] - p.y), 4))
# Separation posts and a double park information panel visible in the
# 2024-04 Naver approach. Keep the pedestrian path beside the cycle track open.
for i, j in cells:
    if (i, j) not in [(-76, 89), (-76, 88)]:
        continue
    for kind, src, r, *rest in cells[i, j][3]:
        if kind != 12:
            continue
        path = Polygon([(i * 50 + u / 100, j * 50 + v / 100) for u, v in zip(r[::2], r[1::2])]).buffer(0)
        if path.area < 48:
            continue
        verts = list(path.minimum_rotated_rectangle.exterior.coords)
        a, b = max(zip(verts, verts[1:]), key=lambda t: math.dist(*t))
        angle = math.atan2(b[1] - a[1], b[0] - a[0]) % math.pi
        c, d = math.cos(angle), math.sin(angle)
        for t in range(-20, 22, 4):
            p = Point(path.centroid.x + t * c - 1.44 * d, path.centroid.y + t * d + 1.44 * c)
            if path.buffer(0.15).contains(p):
                mark(p, 3, angle)
        if j == 89:
            mark(Point(path.centroid.x - 3.35 * d, path.centroid.y + 3.35 * c), 34, angle)
# New NGII trees can be on paths that only appear on the newer OSM map.
# Remove them and any previous inferred plants wherever the trunk obstructs a route.
route = []
for (i, j), cell in cells.items():
    for k, src, *loops in cell[3]:
        if k not in (5, 6, 7, 12, 17, 18, 19, 26, 29, 31, 32, 34, 35):
            continue
        rings = [np.array(r).reshape(-1, 2) / 100 + [i * 50, j * 50] for r in loops]
        route.append(Polygon(rings[0], rings[1:]))
route = s.STRtree(route)


# Inverse of public/nature/mulbit.js at(). The measured canopy contains a
# trunk on the outer tread. Keep both flights walkable up to the handrail.
def on_mulbit_steps(x, z):
    dx, dz = x + 4391.3, z - 4016
    v = 0.6157 * dx + 0.788 * dz
    along = 0.788 * dx - 0.6157 * dz - 0.4 * v
    if -22 <= along <= -12:
        return -20.5 <= v <= 19.5
    side = 12.25 + (-22 - along) / 4
    return -44 <= along < -22 and (12 <= v <= 20 or side <= v <= side + 5)


for (i, j), cell in cells.items():

    def clear(m):
        if m[0] not in (1, 2, 23, 28, 29):
            return True
        p = Point(i * 50 + m[1] / 100, j * 50 + m[2] / 100)
        if on_mulbit_steps(p.x, p.y):
            return False
        return not nearest(p, route, 0.37) and not nearest(p, entrances, 1.1)

    cell[4] = [m for m in cell[4] if clear(m)]
print("light and tree candidates", len(lamps), len(treepoints), "HD", len(crossings), len(preview))
print(
    Counter(p[0] for c in cells.values() for p in c[3] if p[0] >= 27),
    Counter(p[0] for c in cells.values() for p in c[4] if p[0] >= 29),
)
for path, buf in pending.items():
    path.write_bytes(buf)
grid = public / "hanriver/yeouido-grid-data.js"
grid.write_text(
    base.read_text(encoding="utf8").split("export default ")[0]
    + "// NGII 1:1000 and NGII HD Map via VWorld, Seoul OA-22241.\nexport default [\n"
    + ",\n".join(json.dumps(c, separators=(",", ":")) for c in cells.values())
    + "\n];\n",
    encoding="utf8",
)
fields = ["height", *hd.keys(), *sorted(layer)]
with (dest / "survey15.csv").open("w", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(
        [
            "X",
            "Z",
            "높이 보정 꼭짓점",
            "정지선",
            "신호기",
            "방지턱",
            "횡단보도",
            "차로 선분",
            "차선 선분",
            *sorted(layer),
        ]
    )
    for ij in cells:
        writer.writerow([*ij, *[stats[ij][k] for k in fields]])
(dest / "sheets15.json").write_text(json.dumps({i: meta[i] for i in sorted(sheets)}, indent=2) + "\n")
