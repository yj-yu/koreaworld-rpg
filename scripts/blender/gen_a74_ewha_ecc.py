"""
scripts/blender/gen_a74_ewha_ecc.py
A74 Ewha Womans University ECC (이화여자대학교 ECC, Dominique Perrault, 2008)
(37.561121, 126.946441, ry = -0.6214 rad, demY = 60.00 m). Output public/models/heroes/ewha-ecc.glb

What the place is, and where each fact comes from:
  - A valley about 25 m by 250 m cut into the planted hill, glass walls on both sides, a sloping floor,
    large stone steps at the north end that double as an outdoor amphitheatre, ten entrances at different
    levels along the way, mirrored stainless steel fins that protrude through the glass skin, planted roof
    (Icon magazine 062, August 2008).
  - Deep fins: from an angle the wall looks solid steel, square on it is transparent
    (archidose, Half Dose 52; theforeignarchitect.com).
  - The roof gardens start at the high north end and slope down to the entrance (theforeignarchitect.com).
  - Satellite pictures (Esri World Imagery, by eye only): valley 21 to 24 m wide, plain grey floor with a cross
    joint about every 7.7 m, landings of the great steps at an even pitch with a few low dark blocks on them, no
    skylights in the gardens, a clipped hedge along the glass edge, a narrow winding path between many long
    shrub beds, a paved corner with a small narrow pavilion at the north east end.

What is an estimate or an adaptation:
  - The game terrain is an uphill slope, so the floor climbs gently from the main gate instead of dipping, and
    the cut is 21.2 m by 210 m to clear the neighbouring buildings.
  - Fin spacing (1.75 m) and depth (0.5 m), storey height (4.0 m), step and landing counts, entrance
    positions, the exact line of the path, the shape of each bed, small trees and the pavilion's look are estimates.
  - Which rooms are lit at night is a fixed random pattern.

Six meshes, one material each, vertex colours only, no textures. ECC_Valley_Warm_Glow lights after sunset.

Usage (repository root):
  python scripts/blender/gen_a74_ewha_ecc.py                  write and compress the public file
  python scripts/blender/gen_a74_ewha_ecc.py -- /tmp/out.glb  raw file for inspection
"""
import math
from pathlib import Path
import random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero  # noqa: E402

HW = 10.6            # half width of the valley
WALL = HW + 0.12     # glass plane
FIN = HW - 0.38      # front edge of the fins
BAY = 1.75
Z_S, Z_N = 104.0, -106.0
N_BAY = 120
STOREY = 4.0
Z_ST, Z_TOP, Y_TOP = -22.0, -96.0, 16.2
FLIGHTS, RISERS, TREAD = 5, 16, 0.70
rnd = random.Random(2008)

STEEL, STEEL_DK = 0xc3cad0, 0x7b848c
GLASS, GLASS_DK, DOOR = 0x56737f, 0x32454f, 0x34464f
LIT = 0x64757a
GRANITE, PAVE, JOINT = 0xb4b0a7, 0xa19d95, 0x77746c
CONC, SKIRT = 0x9b978f, 0x716d66
LAWN, LAWN_DRY, HEDGE, SHRUB = 0x566a38, 0x66753f, 0x3b4e2b, 0x485e34  # summer; plaza-season.js dries the lawn in winter
TRUNK, SHRUB_RED = 0x5f5040, 0x5f5a3a


def lin(h, k=1.0):
    def f(c):
        c /= 255.0
        c = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        return min(1.0, c * k)
    return f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)


def mix(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


class Part:
    """Polygons with an explicit outward direction, so no face can end up inside out."""

    def __init__(self, name, rough, metal, emit=None, strength=0.0):
        self.name, self.rough, self.metal = name, rough, metal
        self.emit, self.strength = emit, strength
        self.v, self.f, self.c, self.smooth = [], [], [], []

    def poly(self, pts, cols, n):
        a = [0.0, 0.0, 0.0]
        for i, p in enumerate(pts):
            q = pts[(i + 1) % len(pts)]
            a[0] += (p[1] - q[1]) * (p[2] + q[2])
            a[1] += (p[2] - q[2]) * (p[0] + q[0])
            a[2] += (p[0] - q[0]) * (p[1] + q[1])
        if sum(x * x for x in a) < 1e-8:
            return
        if isinstance(cols, int):
            cols = lin(cols)
        if not isinstance(cols[0], tuple):
            cols = [cols] * len(pts)
        if sum(x * y for x, y in zip(a, n)) < 0:
            pts, cols = pts[::-1], cols[::-1]
        k = len(self.v)
        self.v += pts
        self.f.append(tuple(range(k, k + len(pts))))
        self.c.append(cols)
        self.smooth.append(False)

    def box(self, x0, x1, y0, y1, z0, z1, col, faces='xXYzZ'):
        """Faces named by the side they look to: x X y Y z Z, lower case is the negative side."""
        c = lin(col) if isinstance(col, int) else col
        lo = tuple(q * 0.82 for q in c)
        side = [lo, lo, c, c]
        if 'x' in faces:
            self.poly([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], side, (-1, 0, 0))
        if 'X' in faces:
            self.poly([(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], side, (1, 0, 0))
        if 'z' in faces:
            self.poly([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], side, (0, 0, -1))
        if 'Z' in faces:
            self.poly([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], side, (0, 0, 1))
        if 'Y' in faces:
            self.poly([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], c, (0, 1, 0))
        if 'y' in faces:
            self.poly([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], lo, (0, -1, 0))

    def blob(self, x, y, z, r, h, col, n=5, long=1.0):
        """A clipped shrub: a skirt, a belly and a crown with shared, smooth normals."""
        a0 = rnd.random() * 6.28
        k = len(self.v)
        cols = [lin(col, 0.55), lin(col, 0.95), lin(col, 1.25)]
        for ring, (rr, hh) in enumerate(((0.8, 0.0), (1.0, 0.5))):
            for i in range(n):
                a = a0 + i * math.tau / n + ring * 0.5
                q = r * rr * rnd.uniform(0.86, 1.14)
                self.v.append((x + math.cos(a) * q, y + h * hh, z + math.sin(a) * q * long))
        self.v.append((x, y + h, z))
        for i in range(n):
            j = (i + 1) % n
            for f, cc in (((k + i, k + n + i, k + j), (0, 1, 0)), ((k + j, k + n + i, k + n + j), (0, 1, 1)),
                          ((k + n + i, k + 2 * n, k + n + j), (1, 2, 1))):
                self.f.append(f)
                self.c.append([cols[q] for q in cc])
                self.smooth.append(True)

    def build(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([(x, -z, y) for x, y, z in self.v], [], self.f)
        attr = me.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for p, cols, sm in zip(me.polygons, self.c, self.smooth):
            p.use_smooth = sm
            for li, c in zip(p.loop_indices, cols):
                attr.data[li].color = (*c, 1.0)
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.rough
        bsdf.inputs["Metallic"].default_value = self.metal
        if self.emit:
            bsdf.inputs["Emission Color"].default_value = (*self.emit, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.strength
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        me.materials.append(mat)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        print(self.name, sum(len(f) - 2 for f in self.f), 'tris')


# ---------------------------------------------------------------- profiles along the valley

def line(knots, z):
    if z <= knots[0][0]:
        return knots[0][1]
    for (za, ya), (zb, yb) in zip(knots, knots[1:]):
        if z <= zb:
            return ya + (yb - ya) * (z - za) / (zb - za)
    return knots[-1][1]


def dem(z):
    """Highest ground across the valley, relative to demY (surveyed knots, unchanged)."""
    return line([(-112.0, 2.4), (-20.0, 2.2), (10.0, 0.8), (40.0, -1.4), (70.0, -5.5), (108.0, -9.8)], z)


def floor_y(z):
    return dem(z) + 1.05


CREST = [(-106.0, 16.6), (-86.0, 17.1), (-40.0, 17.2), (-15.0, 16.0), (20.0, 11.6),
         (55.0, 5.2), (85.0, -2.4), (104.0, -7.5)]
SLOPE = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(CREST, CREST[1:])]
TAN = [SLOPE[0]] + [0.0 if p * q <= 0 else 2 * p * q / (p + q) for p, q in zip(SLOPE, SLOPE[1:])] + [SLOPE[-1]]


def crest(z):
    """Roof edge over the glass: one smooth sweep from the gate up to the north plaza."""
    z = min(max(z, Z_N), Z_S)
    i = next(k for k in range(len(CREST) - 1) if z <= CREST[k + 1][0])
    (za, ya), (zb, yb) = CREST[i], CREST[i + 1]
    h = zb - za
    t = (z - za) / h
    return ((2 * t ** 3 - 3 * t * t + 1) * ya + (t ** 3 - 2 * t * t + t) * h * TAN[i]
            + (3 * t * t - 2 * t ** 3) * yb + (t ** 3 - t * t) * h * TAN[i + 1])


RISE = (Y_TOP - floor_y(Z_ST)) / (FLIGHTS * RISERS)
LAND = (Z_ST - Z_TOP - FLIGHTS * RISERS * TREAD) / FLIGHTS
FLIGHT_LEN = RISERS * TREAD + LAND


def walk_y(z):
    """Level underfoot, for the valley floor, the steps and the plaza."""
    if z >= Z_ST:
        return floor_y(z)
    if z <= Z_TOP:
        return Y_TOP
    d = Z_ST - z
    k = int(d / FLIGHT_LEN)
    return floor_y(Z_ST) + RISE * (k * RISERS + min(RISERS, math.floor((d - k * FLIGHT_LEN) / TREAD) + 1))


def outer_x(side, z):
    if side < 0:
        return 28.4 - max(0.0, (z - 70.0) / 34.0) * 5.2 if z > 20.0 else 28.4 + min(1.0, (20.0 - z) / 6.0) * 4.8
    return 33.4 - max(0.0, (z - 55.0) / 49.0) * 8.2


def roof_y(side, z, u):
    """Planted roof, u = 0 at the glass and 1 at the outer edge."""
    top = crest(z)
    out = max(dem(z) + 1.2, top - 4.6)
    return top - 0.05 + (min(out, top) - top) * u ** 1.5 + 0.22 * math.sin(z * 0.11 + side) * math.sin(math.pi * u)


def roof_pt(side, z, u, up=0.0):
    x = HW + 0.62 + (outer_x(side, z) - HW - 0.62) * u
    return side * x, roof_y(side, z, u) + up, z


def noise(x, z):
    return (math.sin(x * 0.61 + z * 0.23) + math.sin(z * 0.47 - x * 0.29 + 1.7) + math.sin(x * 0.17 - z * 0.13)) / 6 + 0.5


def path_u(side, z):
    return 0.27 + 0.08 * math.sin(z * 0.085 + side)


# ---------------------------------------------------------------- pieces

def paving(stone, glow, conc):
    """Granite bands with staggered joints; a drain and a light line run along each wall."""
    pitch, edge = 7.7, HW - 0.85
    joints = [Z_S - pitch * i for i in range(17)]
    cuts = sorted(joints + [70.0, 40.0, 10.0, -20.0, Z_ST], reverse=True)
    cuts = [z for i, z in enumerate(cuts) if z >= Z_ST and (not i or cuts[i - 1] - z > 0.05)]
    for z1, z0 in zip(cuts, cuts[1:]):
        y1, y0 = floor_y(z1), floor_y(z0)
        for a, b in ((-edge, -3.3), (-3.3, 3.3), (3.3, edge)):
            stone.poly([(a, y1, z1), (b, y1, z1), (b, y0, z0), (a, y0, z0)], lin(PAVE, rnd.uniform(1.0, 1.07)), (0, 1, 0))
    for z in joints[1:]:
        y1, y0 = floor_y(z + 0.17) + 0.02, floor_y(z - 0.17) + 0.02
        stone.poly([(-edge, y1, z + 0.17), (edge, y1, z + 0.17), (edge, y0, z - 0.17), (-edge, y0, z - 0.17)], lin(JOINT), (0, 1, 0))
    ends = [Z_S, 70.0, 40.0, 10.0, -20.0, Z_ST]
    for s in (-1, 1):
        for z1, z0 in zip(ends, ends[1:]):
            y1, y0 = floor_y(z1), floor_y(z0)
            for part, a, b, col in ((conc, edge, edge + 0.3, JOINT), (glow, edge + 0.3, edge + 0.42, LIT),
                                    (stone, edge + 0.42, WALL, GRANITE)):
                part.poly([(s * a, y1, z1), (s * b, y1, z1), (s * b, y0, z0), (s * a, y0, z0)], lin(col), (0, 1, 0))
    # gate steps, carried below the ground so a slope never opens a gap
    y, z, n = floor_y(Z_S), Z_S, 20
    for i in range(n):
        w = HW + 0.6
        stone.poly([(-w, y - 0.16, z), (w, y - 0.16, z), (w, y, z), (-w, y, z)], lin(GRANITE, 0.68), (0, 0, 1))
        y -= 0.16
        stone.poly([(-w, y, z), (w, y, z), (w, y, z + 0.38), (-w, y, z + 0.38)], lin(GRANITE, 1.02), (0, 1, 0))
        z += 0.38
    stone.box(-HW - 0.6, HW + 0.6, -16.5, y, Z_S, z, GRANITE, 'xXZ')


def stairs(stone, steel, conc):
    w = WALL
    y, z = floor_y(Z_ST), Z_ST
    for f in range(FLIGHTS):
        for i in range(RISERS):
            stone.poly([(-w, y, z), (w, y, z), (w, y + RISE, z), (-w, y + RISE, z)],
                       [lin(GRANITE, 0.52)] * 2 + [lin(GRANITE, 0.74)] * 2, (0, 0, 1))
            y += RISE
            d = TREAD + (LAND if i == RISERS - 1 else 0.0)
            stone.poly([(-w, y, z), (w, y, z), (w, y, z - d), (-w, y, z - d)],
                       lin(PAVE if i == RISERS - 1 else GRANITE, 1.03 - 0.03 * (i % 2)), (0, 1, 0))
            z -= d
    # two pairs of handrails split the amphitheatre into three aisles
    for f in range(FLIGHTS):
        z1 = Z_ST - f * FLIGHT_LEN + 0.1
        z0 = z1 - RISERS * TREAD
        y1 = floor_y(Z_ST) + f * RISERS * RISE + 0.12
        y0 = y1 + RISERS * RISE
        for x in (-3.6, 3.6):
            bar(steel, (x, y1 + 0.92, z1), (x, y0 + 0.92, z0), 0.035, STEEL)
            for t in (0.0, 1.0):
                zz = z1 + (z0 - z1) * t
                yy = y1 + (y0 - y1) * t
                steel.box(x - 0.025, x + 0.025, yy - 0.2, yy + 0.92, zz - 0.025, zz + 0.025, STEEL, 'xXZ')
    # low dark benches on the landings, off the middle aisle
    for f in range(FLIGHTS):
        zc = Z_ST - (f + 1) * FLIGHT_LEN + LAND / 2
        yy = floor_y(Z_ST) + (f + 1) * RISERS * RISE
        for x in ((-6.6, 1.5) if f % 2 else (-5.2, 5.4)):
            stone.box(x - 1.1, x + 1.1, yy, yy + 0.45, zc - 0.3, zc + 0.3, JOINT)
    # north plaza, and the terraces that carry it down to the upper campus
    zz = [Z_TOP, -99.4, -102.7, Z_N]
    for r, (a, b) in enumerate(zip(zz, zz[1:])):
        cuts = [-WALL, -4.2, 2.6, WALL] if r % 2 else [-WALL, -2.0, 5.0, WALL]
        for p, q in zip(cuts, cuts[1:]):
            stone.poly([(p, Y_TOP, a), (q, Y_TOP, a), (q, Y_TOP, b), (p, Y_TOP, b)],
                       lin(PAVE, rnd.uniform(0.92, 1.05)), (0, 1, 0))
    conc.box(-WALL, WALL, -3.5, Y_TOP, Z_N - 0.02, Z_N, CONC, 'z')


def north_steps(stone, steel, conc, lawn):
    """One long flight across the back of the plaza, down to the campus road side."""
    n, x, y = 50, -9.2, Y_TOP
    z0, z1 = Z_N - 3.4, Z_N
    stone.box(-WALL, x, -3.5, y, z0, z1, GRANITE, 'xzY')
    run = 18.4 / n
    for i in range(n):
        yy = y - 11.0 / n
        stone.poly([(x, yy, z0), (x, yy, z1), (x, y, z1), (x, y, z0)], lin(GRANITE, 0.62), (1, 0, 0))
        stone.poly([(x, yy, z0), (x, yy, z1), (x + run, yy, z1), (x + run, yy, z0)], lin(GRANITE, 1.0), (0, 1, 0))
        x += run
        y = yy
    a, b = (-9.2, Y_TOP), (x, y)
    conc.poly([(a[0], -3.5, z0), (b[0], -3.5, z0), (b[0], b[1] + 0.25, z0), (a[0], a[1] + 0.25, z0)], lin(CONC), (0, 0, -1))
    conc.poly([(a[0], a[1] - 0.6, z0 + 0.18), (b[0], b[1] - 0.6, z0 + 0.18), (b[0], b[1] + 0.25, z0 + 0.18),
               (a[0], a[1] + 0.25, z0 + 0.18)], lin(CONC), (0, 0, 1))
    conc.poly([(a[0], a[1] + 0.25, z0), (b[0], b[1] + 0.25, z0), (b[0], b[1] + 0.25, z0 + 0.18),
               (a[0], a[1] + 0.25, z0 + 0.18)], lin(CONC, 1.1), (0, 1, 0))
    conc.poly([(x, -3.5, z0), (x, -3.5, z1), (x, y, z1), (x, y, z0)], lin(CONC, 0.8), (1, 0, 0))
    # planted bench at the foot, out to the old edge of the model
    stone.box(-WALL, WALL, -3.5, 4.4, -114.07, z0, PAVE, 'xXz')
    lawn.box(-10.3, 10.3, 4.0, 4.9, -113.8, z0, HEDGE, 'xXzY')
    # guard along the plaza edge
    for t in range(5):
        px = -6.0 + t * 4.1
        steel.box(px - 0.03, px + 0.03, Y_TOP, Y_TOP + 1.1, Z_N + 0.1, Z_N + 0.16, STEEL, 'xXzZ')
    bar(steel, (-6.0, Y_TOP + 1.1, Z_N + 0.13), (10.4, Y_TOP + 1.1, Z_N + 0.13), 0.04, STEEL)
    bar(steel, (-6.0, Y_TOP + 0.55, Z_N + 0.13), (10.4, Y_TOP + 0.55, Z_N + 0.13), 0.025, STEEL)


def bar(part, a, b, r, col, top=True):
    """Square rail between two points, sides and top."""
    dx, dz = b[0] - a[0], b[2] - a[2]
    d = math.hypot(dx, dz)
    nx, nz = -dz / d * r, dx / d * r
    c = lin(col)
    for s in (-1, 1):
        o = (s * nx, s * nz)
        part.poly([(a[0] + o[0], a[1] - r, a[2] + o[1]), (b[0] + o[0], b[1] - r, b[2] + o[1]),
                   (b[0] + o[0], b[1] + r, b[2] + o[1]), (a[0] + o[0], a[1] + r, a[2] + o[1])], c, (o[0], 0, o[1]))
    if top:
        part.poly([(a[0] + nx, a[1] + r, a[2] + nz), (b[0] + nx, b[1] + r, b[2] + nz),
                   (b[0] - nx, b[1] + r, b[2] - nz), (a[0] - nx, a[1] + r, a[2] - nz)], c, (0, 1, 0))


def clip(poly, inside):
    """Cut a (z, y) polygon by a signed function that is linear over the bay."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, b = inside(p), inside(q)
        if a >= 0:
            out.append(p)
        if a * b < 0:
            t = a / (a - b)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


DOOR_Z = [62.0, 13.0] + [Z_ST - (k + 1) * FLIGHT_LEN + LAND / 2 for k in range(3)]


def valley_wall(s, steel, glass, glow):
    doors = {}
    for z in DOOR_Z:
        i = round((Z_S - z) / BAY) - 1
        doors[i] = doors[i + 1] = min(walk_y(Z_S - i * BAY - 0.2), walk_y(Z_S - (i + 2) * BAY + 0.2)) + 3.1
    y_low = -8.0
    lit = {}
    # glazing: one sheet per room (three bays) and storey, single bays beside a doorway
    sheets = []
    for i in range(0, N_BAY, 3):
        near = any(j in doors for j in range(i, i + 3))
        sheets += [(j, 1) for j in range(i, i + 3)] if near else [(i, 3)]
    for i, n in sheets:
        z1, z0 = Z_S - i * BAY, Z_S - (i + n) * BAY
        t1, t0 = crest(z1) - 0.25, crest(z0) - 0.25
        b1, b0 = walk_y(z1 - 0.01) - 0.12, walk_y(z0 + 0.01) - 0.12
        if z0 < Z_ST:
            b1 = b0 = min(b1, b0)
        if i in doors:
            b1 = b0 = doors[i]
        if t1 - b1 < 0.05 and t0 - b0 < 0.05:
            continue
        lo, hi = min(b0, b1), max(t0, t1)
        for k in range(8):
            y0, y1 = y_low + k * STOREY, y_low + (k + 1) * STOREY
            if y1 < lo or y0 > hi:
                continue
            q = clip([(z1, y0), (z0, y0), (z0, y1), (z1, y1)],
                     lambda p: p[1] - (b1 + (b0 - b1) * (z1 - p[0]) / (z1 - z0)))
            q = clip(q, lambda p: (t1 + (t0 - t1) * (z1 - p[0]) / (z1 - z0)) - p[1]) if q else q
            if len(q) < 3:
                continue
            room = (i // 3, k)
            on = lit.setdefault(room, rnd.random() < 0.40)
            tone = rnd.uniform(0.85, 1.15)
            part = glow if on else glass
            lo_c, hi_c = (lin(LIT, 0.72 * tone), lin(LIT, 1.1 * tone)) if on else (lin(GLASS_DK, tone), lin(GLASS, tone))
            part.poly([(s * WALL, y, z) for z, y in q], [mix(lo_c, hi_c, min(1, max(0, (y - y0) / STOREY))) for z, y in q], (-s, 0, 0))
    # fins: full height, deeper than the glazing bars, cut off above a doorway
    for i in range(N_BAY + 1):
        z = Z_S - i * BAY
        top = crest(z) - 0.12
        y = walk_y(z)
        if i in doors and i - 1 in doors:
            y = doors[i]
        if top - y < 0.5:
            continue
        a, b = sorted((s * FIN, s * WALL))
        steel.box(a, b, y, top, z - 0.05, z + 0.05, lin(STEEL, 0.97 + 0.08 * (i % 2)), ('x' if s > 0 else 'X') + 'zZ')
    # storey lines and half-storey glazing bars, level, stopping where roof or floor cuts them
    for k in range(16):
        y = y_low + k * STOREY / 2
        main = k % 2 == 0
        h, d = (0.22, 0.2) if main else (0.05, 0.1)
        ok = [i for i in range(N_BAY * 2) if all(
            walk_y(zz) - 0.05 < y - h and crest(zz) - 0.4 > y - h for zz in (Z_S - i * BAY / 2, Z_S - (i + 1) * BAY / 2))
            and not (i // 2 in doors and doors[i // 2] > y - h)]
        runs = []
        for i in ok:
            if runs and runs[-1][1] == i:
                runs[-1][1] = i + 1
            else:
                runs.append([i, i + 1])
        for i, j in runs:
            a, b = sorted((s * (WALL - d), s * WALL))
            steel.box(a, b, y - h, y + h, Z_S - j * BAY / 2, Z_S - i * BAY / 2, STEEL_DK, ('x' if s > 0 else 'X') + ('yY' if main else 'Y'))
    # coping over the glass and the guard rail above it
    zz = [Z_S - i * 6.0 for i in range(36)]
    for z1, z0 in zip(zz, zz[1:]):
        y1, y0 = crest(z1), crest(z0)
        x0, x1 = s * (FIN - 0.06), s * (HW + 0.62)
        steel.poly([(x0, y1 - 0.42, z1), (x0, y0 - 0.42, z0), (x0, y0 + 0.12, z0), (x0, y1 + 0.12, z1)], lin(STEEL), (-s, 0, 0))
        steel.poly([(x0, y1 + 0.12, z1), (x0, y0 + 0.12, z0), (x1, y0 + 0.12, z0), (x1, y1 + 0.12, z1)], lin(STEEL, 0.92), (0, 1, 0))
        steel.poly([(x0, y1 - 0.42, z1), (x0, y0 - 0.42, z0), (s * WALL, y0 - 0.42, z0), (s * WALL, y1 - 0.42, z1)], lin(STEEL_DK, 0.6), (0, -1, 0))
        x = s * (HW + 0.3)
        bar(steel, (x, y1 + 1.15, z1), (x, y0 + 1.15, z0), 0.035, STEEL)
        bar(steel, (x, y1 + 0.65, z1), (x, y0 + 0.65, z0), 0.02, STEEL, False)
    for z in zz:
        x, y = s * (HW + 0.3), crest(z) + 0.1
        steel.box(x - 0.03, x + 0.03, y, y + 1.03, z - 0.03, z + 0.03, STEEL, 'xXzZ')
    # end plates of the coping
    a, b = sorted((s * (FIN - 0.06), s * (HW + 0.62)))
    for y, z, face in ((crest(Z_S), Z_S, 'Z'), (crest(Z_N), Z_N, 'z')):
        steel.box(a, b, y - 0.42, y + 0.12, z, z, STEEL, face)
    # doorways: a recess under a steel canopy, four leaves with frames and a lit transom
    for i in sorted(doors)[::2]:
        z1, z0, top = Z_S - i * BAY, Z_S - (i + 2) * BAY, doors[i]
        y1, y0 = walk_y(z1 - 0.2), walk_y(z0 + 0.2)
        y = min(y1, y0)
        deep = WALL + 0.75
        a, b = sorted((s * (FIN - 0.75), s * WALL))
        steel.box(a, b, top - 0.12, top + 0.1, z0 - 0.15, z1 + 0.15, STEEL, 'xXyYzZ')
        glass.poly([(s * WALL, top, z0), (s * WALL, top, z1), (s * deep, top, z1), (s * deep, top, z0)], lin(STEEL_DK, 0.5), (0, -1, 0))
        glass.poly([(s * WALL, y1, z1), (s * WALL, y0, z0), (s * deep, y0, z0), (s * deep, y1, z1)], lin(JOINT, 0.7), (0, 1, 0))
        for z, n in ((z0, 1), (z1, -1)):
            steel.poly([(s * WALL, y - 0.1, z), (s * deep, y - 0.1, z), (s * deep, top, z), (s * WALL, top, z)], lin(STEEL_DK, 0.7), (0, 0, n))
        glass.poly([(s * deep, y - 0.1, z0), (s * deep, y - 0.1, z1), (s * deep, top - 0.62, z1), (s * deep, top - 0.62, z0)], lin(DOOR), (-s, 0, 0))
        glow.poly([(s * deep, top - 0.55, z0), (s * deep, top - 0.55, z1), (s * deep, top - 0.05, z1), (s * deep, top - 0.05, z0)], lin(LIT, 1.2), (-s, 0, 0))
        xf = s * (deep - 0.05)
        for e in range(5):
            zc = z0 + (z1 - z0) * e / 4
            zc = min(max(zc, z0 + 0.05), z1 - 0.05)
            steel.poly([(xf, y - 0.1, zc - 0.05), (xf, y - 0.1, zc + 0.05), (xf, top, zc + 0.05), (xf, top, zc - 0.05)], lin(STEEL), (-s, 0, 0))
        for ya, yb in ((top - 0.64, top - 0.53), (y + 1.02, y + 1.09)):
            steel.poly([(xf, ya, z0), (xf, ya, z1), (xf, yb, z1), (xf, yb, z0)], lin(STEEL), (-s, 0, 0))


PAVILION = (22.5, -95.5)


def planted_roof(s, lawn, stone, conc):
    rows = 42
    zz = [Z_S - (Z_S - Z_N) * r / rows for r in range(rows + 1)]
    w = lambda z: 0.8 / (outer_x(s, z) - HW - 0.6)
    cols = lambda z: [0.0, path_u(s, z) - w(z), path_u(s, z) + w(z), 0.58, 0.80, 1.0]
    k = len(lawn.v)
    for z in zz:
        for u in cols(z):
            lawn.v.append(roof_pt(s, z, u))
    tone = [mix(lin(LAWN, 0.82 + 0.3 * noise(x * 2.3, z * 1.9)), lin(LAWN_DRY), max(0, noise(x + 40, z * 0.7) - 0.27))
            for x, y, z in lawn.v[k:]]
    for r in range(rows):
        for c in range(5):
            a, b = r * 6 + c, r * 6 + 6 + c
            q = (a, a + 1, b + 1, b)
            if s > 0 and zz[r] < -84:      # the paved north east corner around the pavilion
                stone.poly([lawn.v[k + e] for e in q], lin(PAVE, 1.0 + 0.05 * ((r + c) % 2)), (0, 1, 0))
                continue
            if c == 1:
                stone.poly([lawn.v[k + e] for e in q], lin(PAVE, 0.9 + 0.12 * (r % 2)), (0, 1, 0))
                continue
            if s < 0:
                q = q[::-1]
            lawn.f.append(tuple(k + e for e in q))
            lawn.c.append([tone[e] for e in q])
            lawn.smooth.append(True)
    # two rows at a time along the outer edge, one where the plan turns a corner
    spans, r = [], 0
    while r < rows:
        bend = abs(outer_x(s, zz[r]) - 2 * outer_x(s, zz[r + 1]) + outer_x(s, zz[min(r + 2, rows)])) > 0.3
        step = 1 if bend or r + 2 > rows else 2
        spans.append((r, r + step))
        r += step
    # retaining wall on the outside, in cast courses
    for r, e in spans:
        z1, z0 = zz[r], zz[e]
        a, b = roof_pt(s, z1, 1.0), roof_pt(s, z0, 1.0)
        g1, g0 = dem(z1) - 8.5, dem(z0) - 8.5
        levels = [0.0, 0.45, 0.72, 1.0] if min(a[1] - g1, b[1] - g0) > 12 else [0.0, 0.7, 1.0]
        for n, (p, q) in enumerate(zip(levels, levels[1:])):
            conc.poly([(a[0], g1 + (a[1] - g1) * p, z1), (b[0], g0 + (b[1] - g0) * p, z0),
                       (b[0], g0 + (b[1] - g0) * q, z0), (a[0], g1 + (a[1] - g1) * q, z1)],
                      lin(SKIRT if n == 0 else CONC, rnd.uniform(0.88, 1.06)), (s, 0, 0))
    # both ends
    for z, n in ((Z_S, 1), (Z_N, -1)):
        us = [0.0] + cols(z)[1:]
        top = [roof_pt(s, z, u) for u in us]
        x = s * WALL
        pts = [(x, dem(z) - 8.5, z), (top[-1][0], dem(z) - 8.5, z)] + top[::-1] + [(x, top[0][1], z)]
        conc.poly(pts, lin(CONC), (0, 0, n))
    # clipped hedge along the glass edge, in lengths with a gap now and then
    for r in range(0, rows if s < 0 else 37):
        if r % 7 == 6:
            continue
        z1, z0 = zz[r], zz[r + 1]
        hh = 0.7 + 0.25 * rnd.random()
        half = rnd.uniform(0.55, 0.85)
        xa, xb = s * (HW + 0.85), s * (HW + 0.95 + 2 * half)
        ya, yb = (min(roof_y(s, z, 0.02), roof_y(s, z, 0.10)) for z in (z1, z0))
        c0, c1 = lin(HEDGE, 0.6), lin(HEDGE, rnd.uniform(0.95, 1.3))
        for x, nx in ((xa, -s), (xb, s)):
            lawn.poly([(x, ya - 0.1, z1), (x, yb - 0.1, z0), (x, yb + hh, z0), (x, ya + hh, z1)], [c0, c0, c1, c1], (nx, 0, 0))
        lawn.poly([(xa, ya + hh, z1), (xa, yb + hh, z0), (xb, yb + hh, z0), (xb, ya + hh, z1)], c1, (0, 1, 0))
        for y, z, d in ((ya, z1, 1), (yb, z0, -1)):
            if (r % 7 == 0 and d > 0) or (r % 7 == 5 and d < 0):
                lawn.poly([(xa, y - 0.1, z), (xb, y - 0.1, z), (xb, y + hh, z), (xa, y + hh, z)], c0, (0, 0, d))
    # hedge that hides the drop on the outside
    for r, e in spans:
        z1, z0 = zz[r] - 0.02, zz[e] + (0.0 if r % 6 else 0.9)
        hh = 0.75 + 0.35 * rnd.random()
        a = [roof_pt(s, z1, 1.0), roof_pt(s, z0, 1.0)]
        c0, c1 = lin(HEDGE, 0.6), lin(HEDGE, rnd.uniform(0.95, 1.25))
        xi = [p[0] - s * 1.0 for p in a]
        xo = [p[0] - s * 0.12 for p in a]
        y = [p[1] for p in a]
        lawn.poly([(xi[0], y[0] - 0.1, z1), (xi[1], y[1] - 0.1, z0), (xi[1], y[1] + hh, z0), (xi[0], y[0] + hh, z1)], [c0, c0, c1, c1], (-s, 0, 0))
        lawn.poly([(xo[0], y[0] - 0.1, z1), (xo[1], y[1] - 0.1, z0), (xo[1], y[1] + hh, z0), (xo[0], y[0] + hh, z1)], [c0, c0, c1, c1], (s, 0, 0))
        lawn.poly([(xi[0], y[0] + hh, z1), (xi[1], y[1] + hh, z0), (xo[1], y[1] + hh, z0), (xo[0], y[0] + hh, z1)], c1, (0, 1, 0))

    def free(z, u, m):
        x = abs(roof_pt(s, z, u)[0])
        if abs(u - path_u(s, z)) < w(z) + m / 18:
            return False
        if s > 0 and abs(x - PAVILION[0]) < 3.4 + m and abs(z - PAVILION[1]) < 5.5 + m:
            return False
        return True
    # long beds of low shrubs along both sides of the path, single shrubs, a few small trees
    for i in range(25):
        z = Z_S - 14 - i * (Z_S - Z_N - (42 if s > 0 else 22)) / 24.5 + rnd.uniform(-1.5, 1.5)
        side = i % 3
        u = path_u(s, z) + (0.17, 0.36, 0.60)[side] + rnd.uniform(-0.04, 0.04)
        rr, ln = rnd.uniform(1.1, 2.0), rnd.uniform(1.4, 2.4)
        if free(z, u, 1.2) and u < 0.93:
            # the bed follows the fall of the garden: its foot is sunk by the drop over its length
            x, y, zc = roof_pt(s, z, u)
            drop = max(abs(roof_y(s, z + rr * ln, u) - y), abs(roof_y(s, z - rr * ln, u) - y),
                       abs(roof_y(s, z, min(1, u + 0.09)) - y))
            lawn.blob(x, y - drop, zc, rr, drop + rnd.uniform(0.7, 1.1), SHRUB_RED if i % 5 == 0 else SHRUB, 7, ln)
    drifts = 0
    while drifts < 4:
        z, u = rnd.uniform(Z_N + 6, Z_S - 12), rnd.choice((0.06, 0.5, 0.62, 0.88))
        if not free(z, u, 2.2):
            continue
        drifts += 1
        for q in range(3):
            zz1, uu = z + (q - 1) * 1.7 + rnd.uniform(-0.3, 0.3), u + rnd.uniform(-0.03, 0.03)
            if free(zz1, uu, 0.9):
                x, y, zc = roof_pt(s, zz1, uu, -0.15)
                lawn.blob(x, y, zc, rnd.uniform(0.7, 1.05), rnd.uniform(0.8, 1.25), SHRUB_RED if drifts % 4 == 0 else SHRUB)
    trees = 0
    while trees < 6:
        z, u = rnd.uniform(Z_N + 8, 60), rnd.uniform(0.66, 0.86)
        if not free(z, u, 2.4):
            continue
        trees += 1
        x, y, zc = roof_pt(s, z, u)
        h = rnd.uniform(1.5, 2.1)
        lawn.box(x - 0.07, x + 0.07, y - 0.2, y + h + 0.3, zc - 0.07, zc + 0.07, TRUNK, 'xXzZ')
        lawn.blob(x, y + h - 0.2, zc, rnd.uniform(1.2, 1.6), rnd.uniform(2.0, 2.8), SHRUB, 6)


def pavilion(steel, glass, glow, stone):
    px, pz = PAVILION
    y = crest(pz) - 1.0
    stone.box(px - 3.0, px + 3.0, y - 2.4, y, pz - 5.3, pz + 5.3, PAVE)
    hx, hz, h = 2.0, 4.3, 3.4
    for s in (-1, 1):
        for i in range(4):
            a, b = -hz + hz * i / 2, -hz + hz * (i + 1) / 2
            (glow if i in (1, 2) else glass).poly([(px + s * hx, y, pz + a), (px + s * hx, y, pz + b), (px + s * hx, y + h, pz + b), (px + s * hx, y + h, pz + a)],
                                                 [lin(GLASS_DK), lin(GLASS_DK), lin(GLASS), lin(GLASS)], (s, 0, 0))
            a, b = -hx + hx * i / 2, -hx + hx * (i + 1) / 2
            (glow if i in (1, 2) else glass).poly([(px + a, y, pz + s * hz), (px + b, y, pz + s * hz), (px + b, y + h, pz + s * hz), (px + a, y + h, pz + s * hz)],
                                                 [lin(GLASS_DK), lin(GLASS_DK), lin(GLASS), lin(GLASS)], (0, 0, s))
        for i in range(5):
            for xx, zz in ((px + s * hx, pz - hz + hz * i / 2), (px - hx + hx * i / 2, pz + s * hz)):
                steel.box(xx - 0.06, xx + 0.06, y, y + h, zz - 0.06, zz + 0.06, STEEL, 'xXzZ')
    steel.box(px - 2.6, px + 2.6, y + h, y + h + 0.28, pz - 5.0, pz + 5.0, STEEL, 'xXyYzZ')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    steel = Part("ECC_Stainless_Steel", 0.26, 0.78)
    glass = Part("ECC_Canyon_Glass", 0.12, 0.55)
    lawn = Part("ECC_Green_Roof_Park", 0.92, 0.0)
    stone = Part("ECC_Travertine_Plaza", 0.78, 0.0)
    conc = Part("ECC_Concrete_Skirt", 0.86, 0.0)
    glow = Part("ECC_Valley_Warm_Glow", 0.18, 0.30, (1.0, 0.70, 0.37), 1.1)
    paving(stone, glow, conc)
    stairs(stone, steel, conc)
    north_steps(stone, steel, conc, lawn)
    for s in (-1, 1):
        valley_wall(s, steel, glass, glow)
        planted_roof(s, lawn, stone, conc)
    pavilion(steel, glass, glow, stone)
    for p in (steel, glass, lawn, stone, conc, glow):
        p.build()
    bpy.ops.export_scene.gltf(
        filepath=str(out), export_format="GLB", export_yup=True, export_apply=True, export_normals=True,
        export_attributes=True, export_materials="EXPORT", export_texcoords=False, export_tangents=False,
        export_lights=False, export_cameras=False, export_animations=False)


if __name__ == "__main__":
    export_hero(build, 'ewha-ecc')
