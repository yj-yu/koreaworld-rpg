"""
scripts/blender/gen_hero_supreme_court.py, landmark generator (MIT License)

Supreme Court of Korea, main building (대법원 본관, Seocho-dong, 37.492355, 127.005296)
-> public/models/heroes/supreme-court.glb

What is sourced
  - 16 storeys above ground and two below, opened 1995, main centre + east wing + west wing + courtrooms,
    the words 자유 평등 정의 (freedom, equality, justice) engraved above the main entrance
    (Supreme Court of Korea English site, building history; Wikipedia, Supreme Court of Korea).
  - Light grey granite exterior (Seoul Shinmun, 2 December 1995, report on the completion).
  - Plan outline: OpenStreetMap footprint, 135.4 x 133.4 m, the same one the colliders use.
  - Satellite pictures (Esri World Imagery, looked at by eye only, nothing copied): an 84 m podium between the
    wings, a 60 m tower set back on it, a 44 m central bay in front of the tower that stops three rows below
    the tall top windows, two roof blocks with a gap between them and a helipad on the west one, small punched
    windows about 2.5 m apart, stacked slots on the tower ends, a raised spine over the rear court rooms,
    planted wing roofs with a glazed pyramid beside the tower, a curved stone portal with a glazed canopy,
    a horseshoe drive around an oval garden.
What is an estimate
  - Heights, exact bay counts, stone module, ground floor, doors, railings, planting, the drive ramps (fitted to
    the game terrain), and where the three words stand on the portal. 1 + 13 + 2 storeys = the 16 of the source.
  - The bronze Statue of Law and Justice (6 m wide, 7 m tall per the court site) is left out,
    because its shape could not be checked.

Frame: GLB +X east, +Y up, +Z front (rotated by ry in landmarks-meta.json). Metres. Skirt to y = -7.5.
4 meshes, 4 materials: Granite_Civic (one 256 px painted ashlar tile), Bronze_Glass, Bronze_Trim and
Night_Glow_Colonnade (dark by day, lit after sunset by src/landmarks/glow.js).

Usage: python scripts/blender/gen_hero_supreme_court.py [-- out.glb]   (bpy as a module or blender --python)
"""
import math
import os
import random
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero  # noqa: E402

RND = random.Random(1995)

GRANITE = 0xc6c4be        # light grey granite
GRANITE_LIGHT = 0xd2d0ca  # cornices, columns, copings
GRANITE_MID = 0xaeaba4    # rusticated base, reveals
GRANITE_DARK = 0x8f8c86   # plinths, paving bands
SKIRT = 0x7b7872
SPANDREL = 0xa5a199       # stone panel between two floors, in the shade of the piers
ROOF = 0x8e8b85
LAWN = 0x5b7446
GARDEN = 0x716f4c         # dry grass on the wing roofs
PATH = 0xb5a98f
SAND = 0x9c8d6f
ASPHALT = 0x77766f
DECK = 0x6f9a80           # green roof coating
TINT = 0x5d8c74
HEDGE = 0x3f5a35
GLASS = 0x3f4144
LOBBY = 0x4a443d
BRONZE = 0x4b4036
BRONZE_LIGHT = 0x7d6a52

TILE = 4.8                # metres covered by the ashlar tile (6 courses of 0.8 m, blocks 1.6 m)
PLAIN = (0.166, 0.083)    # middle of one block: no joints


def linear(h, shade=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        c = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        out.append(min(1.0, c * shade))
    return (*out, 1.0)


class Bucket:
    def __init__(self, name, rough, metal, emit=None, power=0.0, tiled=False):
        self.name, self.rough, self.metal = name, rough, metal
        self.emit, self.power, self.tiled = emit, power, tiled
        self.v, self.f, self.c, self.uv = [], [], [], []

    def poly(self, pts, col, shade=1.0, plain=False):
        """Planar polygon, counter clockwise from outside. shade: one number or one per corner."""
        n = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(tuple(range(n, n + len(pts))))
        sh = shade if isinstance(shade, (list, tuple)) else [shade] * len(pts)
        self.c += [linear(col, s) for s in sh]
        if self.tiled:
            a, b, c = (np.array(p, float) for p in pts[:3])
            nx, ny, nz = np.cross(b - a, c - a)
            L = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
            if plain:
                self.uv += [PLAIN] * len(pts)
            elif abs(ny) / L > 0.6:
                self.uv += [(x / TILE, z / TILE) for x, y, z in pts]
            else:
                h = math.hypot(nx, nz)
                tx, tz = nz / h, -nx / h
                self.uv += [((x * tx + z * tz) / TILE, y / TILE) for x, y, z in pts]

    def box(self, x0, x1, y0, y1, z0, z1, col, shade=1.0, faces='nsewt', plain=False):
        q = {
            's': ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)),
            'n': ((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)),
            'w': ((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)),
            'e': ((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)),
            't': ((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)),
            'b': ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)),
        }
        for k in faces:
            self.poly(q[k], col, shade * (0.8 if k == 'b' else 1), plain)

    def obj(self, tile):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        uv = me.uv_layers.new(name='UVMap') if self.tiled else None
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index
                ca.data[li].color = self.c[vi]
                if uv:
                    uv.data[li].uv = self.uv[vi]
        me.color_attributes.active_color = ca
        m = bpy.data.materials.new(self.name)
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = self.rough
        b.inputs['Metallic'].default_value = self.metal
        if self.tiled:
            t = nt.nodes.new('ShaderNodeTexImage')
            t.image = tile
            nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if self.emit:
            b.inputs['Emission Color'].default_value = (*self.emit, 1)
            b.inputs['Emission Strength'].default_value = self.power
        me.materials.append(m)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        return o


def ashlar_tile(path):
    """Painted granite cladding: 6 courses x 3 blocks in half bond, fine speckle, 1 px joints."""
    n = 256
    rng = np.random.default_rng(7)
    img = np.full((n, n), 0.93) + rng.normal(0, 0.022, (n, n))
    low = np.array(Image.fromarray((rng.random((8, 8)) * 255).astype('uint8')).resize((n, n), 3)) / 255
    img += (low - 0.5) * 0.035
    for r in range(6):
        y0, y1 = round(r * n / 6), round((r + 1) * n / 6)
        for k in range(3):
            x0 = round((k + (r % 2) * 0.5) * n / 3)
            xs = np.arange(x0, x0 + round(n / 3)) % n
            img[np.ix_(range(y0, y1), xs)] += rng.uniform(-0.055, 0.045)
            img[y0:y1, x0 % n] = 0.50
        img[y0, :] = 0.46
        img[y1 - 1, :] += 0.03
    a = (np.clip(img, 0, 1) * 255).astype('uint8')
    a = np.stack([a, a, (a * 0.985).astype('uint8')], -1)
    Image.fromarray(a).save(path, quality=84)


G = Bucket('Granite_Civic', 0.84, 0.03, tiled=True)
W = Bucket('Bronze_Glass', 0.16, 0.40)
B = Bucket('Bronze_Trim', 0.40, 0.55)
E = Bucket('Night_Glow_Colonnade', 0.30, 0.06, (1.0, 0.80, 0.50), 1.15)


class Face:
    """Local frame of one wall: s along it (left to right seen from outside), y up, d outward."""

    def __init__(self, p0, p1):
        (ax, az), (bx, bz) = p0, p1
        self.L = math.hypot(bx - ax, bz - az)
        self.o, self.t = p0, ((bx - ax) / self.L, (bz - az) / self.L)
        self.n = (-self.t[1], self.t[0])

    def at(self, s, y, d=0.0):
        return (self.o[0] + self.t[0] * s + self.n[0] * d, y, self.o[1] + self.t[1] * s + self.n[1] * d)

    def front(self, b, s0, s1, y0, y1, d, col, shade=1.0, plain=False):
        b.poly([self.at(s0, y0, d), self.at(s1, y0, d), self.at(s1, y1, d), self.at(s0, y1, d)], col, shade, plain)

    def bar(self, b, s0, s1, y0, y1, d0, d1, col, shade=1.0, faces='flr', plain=False):
        """Box on the wall. f front, l left, r right, t top, u underside."""
        a = self.at
        q = {
            'f': (a(s0, y0, d1), a(s1, y0, d1), a(s1, y1, d1), a(s0, y1, d1)),
            'l': (a(s0, y0, d0), a(s0, y0, d1), a(s0, y1, d1), a(s0, y1, d0)),
            'r': (a(s1, y0, d1), a(s1, y0, d0), a(s1, y1, d0), a(s1, y1, d1)),
            't': (a(s0, y1, d1), a(s1, y1, d1), a(s1, y1, d0), a(s0, y1, d0)),
            'u': (a(s0, y0, d0), a(s1, y0, d0), a(s1, y0, d1), a(s0, y0, d1)),
        }
        for k in faces:
            b.poly(q[k], col, shade * (0.82 if k == 'u' else 1), plain)

    def hole(self, s0, s1, y0, y1, depth, faces='lrtu'):
        """Reveal of an opening: the four stone sides of the hole."""
        a, c = self.at, GRANITE_MID
        q = {
            'l': (a(s0, y0, 0), a(s0, y0, -depth), a(s0, y1, -depth), a(s0, y1, 0)),
            'r': (a(s1, y0, -depth), a(s1, y0, 0), a(s1, y1, 0), a(s1, y1, -depth)),
            't': (a(s0, y1, -depth), a(s1, y1, -depth), a(s1, y1, 0), a(s0, y1, 0)),
            'u': (a(s0, y0, 0), a(s1, y0, 0), a(s1, y0, -depth), a(s0, y0, -depth)),
        }
        for k in faces:
            G.poly(q[k], c, {'l': 0.86, 'r': 0.92, 't': 0.62, 'u': 1.05}[k])


def pane(face, s0, s1, y0, y1, d, col=GLASS):
    """Glass with a slightly different reflection in every pane, brighter to the top."""
    k = RND.uniform(0.75, 1.25)
    face.front(W, s0, s1, y0, y1, d, col, [k * 0.8, k * 0.8, k * 1.45, k * 1.45])


def opening(face, s0, s1, floors, depth, mull=1, sides='lrtu', spandrel=0.95, col=SPANDREL):
    """One tall opening through several floors: glass, stone spandrels and bronze mullions in the recess.

    floors is the list of floor levels, first = sill, last = head."""
    face.hole(s0, s1, floors[0], floors[-1], depth, sides)
    for i, (a, b) in enumerate(zip(floors, floors[1:])):
        top = b if i == len(floors) - 2 else b - spandrel
        pane(face, s0, s1, a, top, -depth)
        if top < b:
            face.front(G, s0, s1, top, b, -depth, col, RND.uniform(0.93, 1.03))
    for m in range(1, mull + 1):
        s = s0 + (s1 - s0) * m / (mull + 1)
        face.bar(B, s - 0.07, s + 0.07, floors[0], floors[-1], -depth, -depth + 0.16, BRONZE)


def podium_wall(face, y0, y1, n, margin, ratio=0.62, rich=True, a=0.0, b=None):
    """Six storey granite wall with n window bays between a and b. rich adds ground floor and attic windows."""
    b = face.L if b is None else b
    pitch = (b - a - 2 * margin) / n if n else 0
    lo, hi = 6.1, 21.7
    rows = [(lo, hi)] if not rich else [(2.25, 4.55), (lo, hi), (23.0, 25.1)]
    if not n:
        face.front(G, a, b, y0, 5.35, 0, GRANITE_MID)
        face.front(G, a, b, 5.35, y1, 0, GRANITE)
        return
    # full width courses between the rows of windows
    edges = [y0] + [v for r in rows for v in r] + [y1]
    for i in range(0, len(edges), 2):
        c = GRANITE_MID if edges[i + 1] < 5 else GRANITE
        if edges[i] < 5.35 < edges[i + 1]:
            face.front(G, a, b, edges[i], 5.35, 0, GRANITE_MID)
            face.front(G, a, b, 5.35, edges[i + 1], 0, GRANITE)
        else:
            face.front(G, a, b, edges[i], edges[i + 1], 0, c)
    w = pitch * ratio
    xs = [a + margin + pitch * (i + 0.5) for i in range(n)]
    for lo_, hi_ in rows:
        c = GRANITE_MID if hi_ < 5 else GRANITE
        s = a
        for x in xs:
            face.front(G, s, x - w / 2, lo_, hi_, 0, c)
            s = x + w / 2
        face.front(G, s, b, lo_, hi_, 0, c)
        for x in xs:
            if hi_ - lo_ > 5:
                opening(face, x - w / 2, x + w / 2, [lo, 10.0, 13.9, 17.8, hi], 0.55, 1, 'lrt' if rich else 'lr')
            else:
                face.hole(x - w / 2, x + w / 2, lo_, hi_, 0.4, 'lru' if hi_ < 5 else 'lrt')
                pane(face, x - w / 2, x + w / 2, lo_, hi_, -0.4)


def offset(poly, d):
    """Polygon (outward = left hand normal of Face) pushed out by d."""
    n, out = len(poly), []
    for i in range(n):
        f0, f1 = Face(poly[i - 1], poly[i]), Face(poly[i], poly[(i + 1) % n])
        k = 1 + f0.n[0] * f1.n[0] + f0.n[1] * f1.n[1]
        out.append((poly[i][0] + (f0.n[0] + f1.n[0]) * d / k, poly[i][1] + (f0.n[1] + f1.n[1]) * d / k))
    return out


def band(poly, d, y0, y1, col, shade=1.0, inner=0.0, faces='ftu'):
    """Moulding all around a plan: front, top and underside back to the offset `inner`."""
    o, p = offset(poly, d), offset(poly, inner)
    n = len(poly)
    for i in range(n):
        j = (i + 1) % n
        A, C, a, c = o[i], o[j], p[i], p[j]
        if 'f' in faces:
            G.poly([(A[0], y0, A[1]), (C[0], y0, C[1]), (C[0], y1, C[1]), (A[0], y1, A[1])], col, shade)
        if 't' in faces:
            G.poly([(A[0], y1, A[1]), (C[0], y1, C[1]), (c[0], y1, c[1]), (a[0], y1, a[1])], col, shade * 1.03, True)
        if 'u' in faces:
            G.poly([(a[0], y0, a[1]), (c[0], y0, c[1]), (C[0], y0, C[1]), (A[0], y0, A[1])], col, shade * 0.72, True)


def crown(poly, y, over, deck):
    """Two step cornice, parapet and sunk roof deck."""
    band(poly, over * 0.45, y, y + 0.55, GRANITE, 0.97, faces='fu')
    band(poly, over, y + 0.55, y + 1.5, GRANITE_LIGHT, 1.02, over * 0.45, 'fu')
    band(poly, over, y + 1.5, y + 1.5, GRANITE_LIGHT, 1.02, -0.2, 't')
    band(poly, 0.15, y + 1.5, y + 2.15, GRANITE_LIGHT, 1.0, -0.35, 'ft')
    p = offset(poly, -0.35)
    for i in range(len(p)):
        A, C = p[i], p[(i + 1) % len(p)]
        G.poly([(C[0], deck, C[1]), (A[0], deck, A[1]), (A[0], y + 2.15, A[1]), (C[0], y + 2.15, C[1])], GRANITE_MID, 0.8)
    G.poly([(x, deck, z) for x, z in p], ROOF, 0.95, True)


def wing_plan(sign):
    pts = [(42.5, 51.4), (52.4, 54.4), (64.6, 66.2), (67.4, 63.4), (67.4, -49.4), (64.6, -52.2), (52.4, -40.2), (42.5, -36.8)]
    return pts if sign > 0 else [(-x, z) for x, z in reversed(pts)]


def rect(x0, x1, z0, z1):
    return [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]


def skirt(poly, y1):
    band(poly, 0.0, -7.5, y1, SKIRT, 0.92, faces='f')


def wings():
    for sign in (-1, 1):
        P = wing_plan(sign)
        skirt(offset(P, 0.12), 1.1)
        band(P, 0.28, 1.1, 1.95, GRANITE_DARK, 1.0, faces='ft')
        band(P, 0.16, 5.2, 5.55, GRANITE_LIGHT, 1.0, faces='ftu')
        for i in range(8):
            f = Face(P[i], P[(i + 1) % 8])
            mid = [(P[i][k] + P[(i + 1) % 8][k]) / 2 for k in (0, 1)]
            front = mid[1] > 0
            if f.L > 100:
                podium_wall(f, 1.1, 26.2, 16, 2.4)
            elif f.L > 80:   # courtyard side: the central block stands against the middle of it
                lo, hi = 51.4 - 18.5, 51.4 + 4.4
                if sign > 0:   # runs from the back (z = -36.8) to the front (z = 51.4)
                    podium_wall(f, 1.1, 26.2, 5, 1.2, 0.62, False, 0, f.L - hi)
                    podium_wall(f, 1.1, 26.2, 6, 0.9, 0.62, True, f.L - lo, f.L)
                else:
                    podium_wall(f, 1.1, 26.2, 6, 0.9, 0.62, True, 0, lo)
                    podium_wall(f, 1.1, 26.2, 5, 1.2, 0.62, False, hi, f.L)
            elif f.L > 15:
                podium_wall(f, 1.1, 26.2, 3, 1.4, 0.6, front)
            elif f.L > 8:
                podium_wall(f, 1.1, 26.2, 2, 0.8, 0.6, front)
            else:
                podium_wall(f, 1.1, 26.2, 0, 0)
        crown(P, 26.2, 0.75, 27.55)
        roof_garden(sign)


def disc(x, y, z, rx, rz, h, col, shade=1.0, n=10):
    ring = [(x + math.sin(2 * math.pi * i / n) * rx, z + math.cos(2 * math.pi * i / n) * rz) for i in range(n)]
    for i in range(n):
        (ax, az), (bx, bz) = ring[i], ring[(i + 1) % n]
        G.poly([(ax, y, az), (bx, y, bz), (bx, y + h, bz), (ax, y + h, az)], GRANITE_LIGHT, 0.9, True)
    G.poly([(a, y + h, b) for a, b in ring], col, shade, True)


def roof_garden(sign):
    """Planted roofs north and south of a paved link that carries a glazed pyramid."""
    y, X = 27.6, lambda x: sign * x
    fix = lambda q: q if sign > 0 else q[::-1]
    for pts in ([(43.6, 21.5), (43.6, 50.2), (52.9, 53.0), (64.6, 64.4), (66.2, 62.8), (66.2, 21.5)],
                [(43.6, -35.8), (43.6, -1.5), (66.2, -1.5), (66.2, -48.8), (64.6, -50.4), (53.0, -39.0)]):
        n = len(pts)
        G.poly(fix([(X(a), y, b) for a, b in pts]), GARDEN, [RND.uniform(0.85, 1.12) for _ in range(n)], True)
    # winding path, one ribbon in each garden, around two raised beds
    for z0, z1 in ((22.0, 53.0), (-39.0, -2.0)):
        m, pr = 9, None
        for i in range(m + 1):
            z = z0 + (z1 - z0) * i / m
            x = 54.6 + 5.2 * math.sin(i * 0.72 + z0)
            if pr:
                G.poly(fix([(X(pr[0] - .75), y + .04, pr[1]), (X(x - .75), y + .04, z), (X(x + .75), y + .04, z),
                            (X(pr[0] + .75), y + .04, pr[1])]), PATH, 1.0, True)
            pr = (x, z)
        for k, (dx, r) in enumerate(((-6.0, 3.0), (5.6, 3.9))):
            z = z0 + (z1 - z0) * (0.3 + 0.38 * k)
            disc(X(54.8 + dx), y, z, r * 0.9, r, 0.45, HEDGE, 1.2)
            shrub(X(54.8 + dx), y + 0.45, z, 1.5)
    # paved link: curb, sunk green court and pyramid
    a, b = sorted((X(43.6), X(66.2)))
    G.box(a, b, y, y + .02, -1.5, 21.5, ROOF, 1.0, 't', True)
    x, z, r = X(57.5), 10.0, 6.0
    for u0, u1, v0, v1 in ((-r - .5, r + .5, r, r + .5), (-r - .5, r + .5, -r - .5, -r), (-r - .5, -r, -r, r), (r, r + .5, -r, r)):
        G.box(x + u0, x + u1, y, y + 1.0, z + v0, z + v1, GRANITE_LIGHT, 1.03, plain=True)
    G.box(x - r, x + r, y + .06, y + .06, z - r, z + r, DECK, 0.75, 't', True)
    q = 4.6
    c = [(x - q, z + q), (x + q, z + q), (x + q, z - q), (x - q, z - q)]
    for i in range(4):
        (ax, az), (bx, bz) = c[i], c[(i + 1) % 4]
        W.poly([(ax, y + .1, az), (bx, y + .1, bz), (x, y + 4.6, z)], 0x7f918b, [0.8, 0.8, 1.35])
        for t in (0.0, 0.25, 0.5, 0.75):       # hips and glazing bars
            px, pz = ax + (bx - ax) * t, az + (bz - az) * t
            ux, uz = (bx - ax) / (2 * q) * .07, (bz - az) / (2 * q) * .07
            lift = 0.16
            B.poly([(px - ux, y + lift, pz - uz), (px + ux, y + lift, pz + uz), (x + ux * .4, y + 4.6 + lift, z + uz * .4),
                    (x - ux * .4, y + 4.6 + lift, z - uz * .4)], 0xb9bcb8, 1.0)
    G.box(*sorted((X(44.4), X(48.2))), y, y + 0.9, 3.5, 17.5, GRANITE_LIGHT, 1.0, plain=True)
    G.box(*sorted((X(44.8), X(47.8))), y + .93, y + .93, 3.9, 17.1, GARDEN, 0.85, 't', True)


def courtrooms():
    """Rear court rooms: two side roofs and a raised spine that runs out over the bench end."""
    top, spine = 19.6, 26.2
    R = rect(-23.1, 23.1, -56.4, -4.4)
    skirt(offset(R, 0.12), 1.1)
    band(R, 0.28, 1.1, 1.95, GRANITE_DARK, 1.0, faces='ft')
    rows = [5.0, 9.2, 13.4]
    for i in range(1, 4):
        f = Face(R[i], R[(i + 1) % 4])
        if i == 2:
            punched(f, 0, 12.6, rows, 2.0, 3, 1.4, 1.1, top + 1)
            punched(f, f.L - 12.6, f.L, rows, 2.0, 3, 1.4, 1.1, top + 1)
        else:
            punched(f, 0, f.L, rows, 2.0, 8, 1.8, 1.1, top + 1)
        f.bar(G, 0, f.L, top + 1, top + 1.5, -0.5, 0.25, GRANITE_LIGHT, 1.0, 'ftu', True)
    G.box(-22.7, 22.7, top, top, -56.0, -4.4, ROOF, 1.02, 't', True)
    C = rect(-9.6, 9.6, -66.0, -2.0)
    for i in range(1, 4):
        f = Face(C[i], C[(i + 1) % 4])
        f.front(G, 0, f.L, -7.5, 1.1, 0, SKIRT, 0.92)
        if i == 2:
            punched(f, 0, f.L, [5.0, 9.2, 13.4, 20.2], 2.4, 6, 1.4, 1.1, spine)
        else:
            f.front(G, 0, f.L, 1.1, spine, 0, GRANITE, 0.98)
            for k in range(9):       # clerestory over the lower roofs
                s = 4 + k * (f.L - 8) / 8
                f.bar(W, s - 1.4, s + 1.4, 22.4, 24.4, 0, 0.04, GLASS, RND.uniform(.8, 1.3), 'f')
    crown(C, spine, 0.45, 27.2)


def punched(f, a, b, rows, h, n, w, y0, y1, depth=0.42, d=0.0, col=GRANITE, jamb=True):
    """Granite wall with a grid of small deep windows. rows are the sill levels.
    High rows go without side reveals: the glass runs on behind the piers, so no gap shows."""
    pitch = (b - a) / n
    xs = [a + pitch * (i + 0.5) for i in range(n)]
    edges = [y0] + [v for r in rows for v in (r, r + h)] + [y1]
    for i in range(0, len(edges), 2):
        f.front(G, a, b, edges[i], edges[i + 1], d, col)
    s0, s1 = xs[0] - w / 2, xs[-1] + w / 2
    for r in rows:
        f.bar(G, s0, s1, r - .1, r, d - depth, d, GRANITE_LIGHT, 1.05, 't', True)
        G.poly([f.at(s0, r + h, d - depth), f.at(s1, r + h, d - depth), f.at(s1, r + h, d), f.at(s0, r + h, d)], GRANITE_MID, 0.6, True)
        s = a
        for x in xs:
            f.front(G, s, x - w / 2, r, r + h, d, col)
            s = x + w / 2
            for u, v, k in ((x - w / 2, 1, 0.8), (x + w / 2, -1, 0.9)) if jamb else ():
                q = [f.at(u, r, d), f.at(u, r, d - depth), f.at(u, r + h, d - depth), f.at(u, r + h, d)]
                G.poly(q if v > 0 else q[::-1], GRANITE_MID, k, True)
        f.front(G, s, b, r, r + h, d, col)
        for i in range(0, n, 2):     # one sheet of glass behind two openings
            e = xs[i + 1] + pitch / 2 if i + 2 < n else s1 + .3
            pane(f, xs[i] - pitch / 2 if i else s0 - .3, e, r, r + h, d - depth)


# Strokes of the six syllables in a 1 x 1 cell (x right, y up): bars (x0, x1, y0, y1), diagonals, rings.
JA = ([(0.06, 0.62, 0.84, 0.94), (0.74, 0.85, 0.04, 0.98), (0.85, 0.99, 0.46, 0.56)],
      [((0.36, 0.86), (0.08, 0.18)), ((0.32, 0.58), (0.60, 0.18))], [])
YU = ([(0.03, 0.97, 0.36, 0.46), (0.28, 0.38, 0.02, 0.36), (0.62, 0.72, 0.02, 0.36)], [], [(0.5, 0.77, 0.22, 0.18)])
PYEONG = ([(0.06, 0.60, 0.88, 0.97), (0.06, 0.60, 0.46, 0.55), (0.17, 0.27, 0.55, 0.88), (0.40, 0.50, 0.55, 0.88),
           (0.78, 0.88, 0.42, 1.0), (0.62, 0.78, 0.80, 0.88), (0.62, 0.78, 0.60, 0.68)], [], [(0.55, 0.19, 0.24, 0.17)])
DEUNG = ([(0.18, 0.82, 0.88, 0.97), (0.18, 0.28, 0.62, 0.88), (0.18, 0.84, 0.56, 0.65), (0.03, 0.97, 0.42, 0.50)],
         [], [(0.5, 0.18, 0.22, 0.16)])
JEONG = ([(0.06, 0.58, 0.88, 0.97), (0.78, 0.88, 0.42, 1.0), (0.58, 0.78, 0.68, 0.77)],
         [((0.34, 0.89), (0.08, 0.48)), ((0.31, 0.72), (0.56, 0.48))], [(0.55, 0.19, 0.24, 0.17)])
UI = ([(0.03, 0.70, 0.12, 0.22), (0.80, 0.91, 0.02, 0.98)], [], [(0.36, 0.66, 0.27, 0.25)])


def syllable(face, s, y, k, glyph, d):
    bars, diag, rings = glyph
    P = lambda u, v: face.at(s + u * k, y + v * k, d)
    for x0, x1, y0, y1 in bars:
        B.poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], BRONZE, 0.8)
    for (x0, y0), (x1, y1) in diag:
        h = 0.065
        q = [P(x1 - h, y1), P(x1 + h, y1), P(x0 + h, y0), P(x0 - h, y0)]
        B.poly(q, BRONZE, 0.8)
    for cx, cy, rx, ry in rings:
        n = 10
        for i in range(n):
            a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            c = [(cx + math.cos(t) * rx * r, cy + math.sin(t) * ry * r) for t, r in ((a, 1), (b, 1), (b, 0.58), (a, 0.58))]
            B.poly([P(*q) for q in c], BRONZE, 0.8)


SILL, STOREY = 8.4, 4.2                    # rows of windows above the ground floor
ROWS = [SILL + STOREY * k for k in range(13)]
BAY, BODY, HEAD = 21.9, 30.0, 26.0        # half widths: central bay, tower, roof blocks
Z_F, Z_T, Z_B = 18.5, 17.0, 0.0           # podium and bay front, tower front, tower back
Y_BAY, Y_SHO, Y_TOP = 50.3, 64.0, 74.0


def podium():
    skirt(rect(-42.5, 42.5, -4.4, 18.6), 0.7)
    for x0, x1 in ((42.5, 23.1), (-23.1, -42.5)):
        f = Face((x0, -4.4), (x1, -4.4))
        punched(f, 0, f.L, [5.0, 9.2, 13.4, 17.6, 21.8], 2.0, 3, 1.8, 0.7, 28.0)
    f = Face((-42.5, Z_F), (42.5, Z_F))
    for a, b in ((0, 42.5 - BAY), (42.5 + BAY, 85)):
        punched(f, a, b, ROWS[:4], 2.0, 8, 1.3, 7.2, 28.0)
        punched(f, a, b, [2.3], 2.9, 4, 2.6, 0.7, 7.2, 0.5, col=GRANITE_MID)
        f.bar(G, a, b, 7.0, 7.3, 0, 0.12, GRANITE_LIGHT, 1.0, 'ftu', True)
        f.bar(G, a, b, 27.7, 28.2, -0.5, 0.14, GRANITE_LIGHT, 1.03, 'ftu', True)
        f.bar(G, a, b, 26.6, 28.2, -0.5, -0.5, GRANITE_MID, 0.8, 'f')
    r = Face((42.5, -4.4), (-42.5, -4.4))
    for a, b in ((19.4, 32.9), (52.1, 65.6)):     # above the low court room roofs
        r.front(G, a, b, 19.0, 28.0, 0, GRANITE, .95)
    r.bar(G, 0, 85, 27.7, 28.2, -0.4, 0.1, GRANITE_LIGHT, 1.0, 'ftu', True)
    G.box(-42.5, 42.5, 26.6, 26.6, -4.2, Z_F - .4, ROOF, 1.12, 't', True)
    # central bay: ten rows, from the entrance up to its own ledge
    f = Face((-BAY, Z_F), (BAY, Z_F))
    punched(f, 0, 2 * BAY, ROWS[:4], 2.0, 17, 1.3, 7.2, 24.0)
    punched(f, 0, 2 * BAY, ROWS[4:10], 2.0, 17, 1.3, 24.0, Y_BAY, jamb=False)
    for sx in (-1, 1):
        q = [(sx * BAY, 26.6, Z_F), (sx * BAY, 26.6, Z_T), (sx * BAY, Y_BAY, Z_T), (sx * BAY, Y_BAY, Z_F)]
        G.poly(q if sx > 0 else q[::-1], GRANITE, 0.95)
    f.bar(G, 0, 2 * BAY, Y_BAY, Y_BAY, Z_T - Z_F, 0, GRANITE_DARK, 1.0, 't', True)
    # ground floor of the bay: stone at the ends, a glazed lobby between them
    for a, b in ((0, 7.9), (2 * BAY - 7.9, 2 * BAY)):
        punched(f, a, b, [2.3], 2.9, 2, 2.4, 0.7, 7.2, 0.5, col=GRANITE_MID)
    lobby()


def lobby():
    p = Face((-14, Z_F), (14, Z_F))
    p.hole(0, 28, 0.7, 7.2, 0.7, 'lrt')
    G.box(-14, 14, 0.7, 0.7, Z_F - .7, Z_F, GRANITE_MID, 1.0, 't', True)
    for k in range(5):
        a, b = 5.6 * k, 5.6 * (k + 1)
        if k:
            p.bar(G, a - 0.45, a + 0.45, 0.7, 7.2, -0.7, 0, GRANITE_LIGHT, 1.0, 'flr', True)
        a, b = a + (0.45 if k else 0), b - (0.45 if k < 4 else 0)
        door = 1 <= k <= 3
        y = 3.9 if door else 0.7
        E.poly([p.at(a, y, -.66), p.at(b, y, -.66), p.at(b, 7.2, -.66), p.at(a, 7.2, -.66)], LOBBY, RND.uniform(.8, 1.1))
        for v in ((3.9, 5.5) if door else (2.3, 3.9, 5.5)):
            p.bar(B, a, b, v - .07, v + .07, -.66, -.5, BRONZE, 1.0, 'ftu')
        for m in (1, 2, 3):
            s = a + (b - a) * m / 4
            p.bar(B, s - .05, s + .05, y, 7.2, -.66, -.5, BRONZE)
        for i in range(4 if door else 0):     # four leaves: frame, glass, kick plate, pull
            d0, d1 = a + (b - a) * i / 4, a + (b - a) * (i + 1) / 4
            p.front(W, d0, d1, .7, 3.9, -.62, LOBBY, [0.55, 0.55, 1.1, 1.1])
            for u0, u1, v0, v1 in ((d0, d0 + .1, .7, 3.9), (d1 - .1, d1, .7, 3.9), (d0 + .1, d1 - .1, .7, 1.1)):
                p.front(B, u0, u1, v0, v1, -.58, BRONZE, 1.15)
            x = d1 - 0.2 if i % 2 == 0 else d0 + 0.2
            p.bar(B, x - 0.03, x + 0.03, 1.4, 2.8, -.56, -.45, BRONZE_LIGHT, 1.3, 'flr')


def tower():
    f = Face((-BODY, Z_T), (BODY, Z_T))
    for a, b in ((0, BODY - BAY), (BODY + BAY, 2 * BODY)):
        punched(f, a, b, ROWS[5:10], 2.0, 3, 1.3, 26.6, Y_BAY, jamb=False)
    punched(f, 0, 2 * BODY, ROWS[10:], 2.0, 23, 1.3, Y_BAY, Y_SHO, jamb=False)
    r = Face((BODY, Z_B), (-BODY, Z_B))
    punched(r, 0, 2 * BODY, ROWS[5:13], 2.2, 12, 2.7, 26.6, Y_SHO, jamb=False)
    for face in (Face((BODY, Z_T), (BODY, Z_B)), Face((-BODY, Z_B), (-BODY, Z_T))):
        n, w, s, L = 8, 0.95, 0, Z_T - Z_B
        face.front(G, 0, L, 26.6, 29.0, 0, GRANITE)
        face.front(G, 0, L, 61.2, Y_SHO, 0, GRANITE)
        for k in range(n):       # stacked windows in one slot per bay
            c = L * (k + .5) / n
            face.front(G, s, c - w / 2, 29.0, 61.2, 0, GRANITE)
            s = c + w / 2
            face.hole(c - w / 2, s, 29.0, 61.2, 0.4, 'lr')
            W.poly([face.at(c - w / 2, 29.0, -.4), face.at(s, 29.0, -.4), face.at(s, 61.2, -.4), face.at(c - w / 2, 61.2, -.4)],
                   GLASS, [0.7, 0.7, 1.5, 1.5])
            for j in range(8):
                face.front(G, c - w / 2, s, 29.0 + j * 4.2, 30.6 + j * 4.2, -.3, SPANDREL, .9, True)
        face.front(G, s, L, 29.0, 61.2, 0, GRANITE)
    # shoulders with a louvred plant opening, then the roof storey with its tall windows
    for sx in (-1, 1):
        a, b = sorted((sx * HEAD, sx * BODY))
        G.box(a, b, Y_SHO, Y_SHO, Z_B, Z_T, GRANITE_DARK, 1.05, 't', True)
        G.box(a, b, Y_SHO, Y_SHO + .9, Z_T - .4, Z_T, GRANITE_LIGHT, 1.02, 'nst', True)
        G.box(a, b, Y_SHO, Y_SHO + .9, Z_B, Z_B + .4, GRANITE_LIGHT, 1.02, 'nst', True)
        g = Face((sx * HEAD, Z_T if sx > 0 else Z_B), (sx * HEAD, Z_B if sx > 0 else Z_T))
        g.front(G, 0, g.L, Y_SHO, Y_TOP, 0, GRANITE)
        g.bar(W, 4, g.L - 4, Y_SHO + 1.2, Y_SHO + 6.4, 0, .03, GLASS, .6, 'f')
        for j in range(7):
            g.bar(B, 4, g.L - 4, Y_SHO + 1.3 + j * .75, Y_SHO + 1.55 + j * .75, .03, .2, BRONZE_LIGHT, 1.0, 'ft')
    f = Face((-HEAD, Z_T), (HEAD, Z_T))
    for a, b in ((0, 22.4), (29.6, 52)):
        f.front(G, a, a + 1.6, Y_SHO, 72.6, 0, GRANITE)
        punched(f, a + 1.6, b - 1.6, [Y_SHO + .6], 6.6, 8, 0.85, Y_SHO, 72.6, 0.5)
        f.front(G, b - 1.6, b, Y_SHO, 72.6, 0, GRANITE)
    f.front(G, 22.4, 29.6, Y_SHO, 72.6, 0, GRANITE)
    for y in (66.4, 67.3):
        f.bar(B, 22.9, 29.1, y, y + .35, 0, .14, BRONZE_LIGHT, 1.0, 'ftu')
    r = Face((HEAD, Z_B), (-HEAD, Z_B))
    punched(r, 0, 52, [65.6], 4.4, 10, 2.7, Y_SHO, 72.6, jamb=False)
    # two roof blocks: wide paved rim, green deck between white beams, gap in the middle
    deck = 72.6
    for x0, x1 in ((-HEAD, -3.6), (3.6, HEAD)):
        R = rect(x0, x1, Z_B, Z_T)
        band(R, 0.12, deck, Y_TOP - .4, GRANITE_LIGHT, 1.0, faces='f')
        band(R, 0.3, Y_TOP - .4, Y_TOP, GRANITE_LIGHT, 1.04, -.5, 'ftu')
        q = offset(R, -.5)
        for i in range(4):
            a, c = q[(i + 1) % 4], q[i]
            G.poly([(a[0], deck, a[1]), (c[0], deck, c[1]), (c[0], Y_TOP, c[1]), (a[0], Y_TOP, a[1])], GRANITE_MID, .8)
        m = (x0 + x1) / 2
        G.box(x0 + .5, x1 - .5, deck, deck, Z_B + .5, Z_T - .5, 0x9da79a, 1.0, 't')
        G.box(m - 8, m + 8, deck + .04, deck + .04, Z_B + 2.6, Z_T - 1.4, 0x4a514b, 1.0, 't', True)
        G.box(m - 4.4, m + 4.4, deck + .5, deck + .5, Z_B + 2.4, Z_T - 1.2, DECK, 1.15, 't', True)
        for u in (-8.2, -4.6, 4.6, 8.2):
            G.box(m + u - .2, m + u + .2, deck, deck + .75, Z_B + 2.4, Z_T - 1.2, GRANITE_LIGHT, 1.05, 'nsewt', True)
        for u0, u1 in ((-8, -4.8), (4.8, 8)):
            for v in (Z_B + 2.5, 8.2, Z_T - 1.6):
                G.box(m + u0, m + u1, deck + .3, deck + .7, v, v + .4, GRANITE_LIGHT, 1.05, 'nst', True)
        for v, a in ((Z_B + 2.4, 'n'), (Z_T - 1.2, 's')):
            G.box(m - 4.4, m + 4.4, deck, deck + .5, v, v, GRANITE_MID, 1.0, a, True)
    y, x, z = deck + .54, -14.8, 8.6         # helipad marks on the west block
    mark = lambda u0, u1, v0, v1: G.box(x + u0, x + u1, y, y, z + v0, z + v1, 0xe8e6da, 1.1, 't', True)
    mark(-1.5, -1.0, -2.2, 2.2), mark(1.0, 1.5, -2.2, 2.2), mark(-1.0, 1.0, -.25, .25)
    for i in range(12):
        t0, t1 = 2 * math.pi * i / 12, 2 * math.pi * (i + 1) / 12
        P = lambda t, r: (x + math.sin(t) * r, y, z + math.cos(t) * r)
        G.poly([P(t0, 3.7), P(t1, 3.7), P(t1, 3.4), P(t0, 3.4)], 0xe8e6da, 1.1, True)
    G.box(4.0, 9.0, deck, deck + 2.2, 1.0, 5.0, GRANITE_LIGHT, 1.0, plain=True)     # lift head on the east block
    G.box(-3.6, 3.6, 71.0, 71.0, Z_B, Z_T, DECK, 1.0, 't', True)
    G.box(-3.6, 3.6, 71.0, deck, Z_T - .4, Z_T, GRANITE_LIGHT, 1.0, 'nt', True)
    G.box(-3.6, 3.6, 71.0, deck, Z_B, Z_B + .4, GRANITE_LIGHT, 1.0, 'st', True)
    G.box(-1.9, 1.9, 71.0, 73.2, 9.4, 16.2, GRANITE_LIGHT, 1.0, 'nsew', True)
    G.box(-1.9, 1.9, 73.2, 73.2, 9.4, 10.2, GRANITE_LIGHT, 1.05, 't', True)
    B.box(-1.9, 1.9, 73.1, 73.1, 10.2, 16.2, BRONZE, 0.7, 't')
    # lit line under the top parapet, front and back
    for z, a in ((Z_T + .13, 's'), (Z_B - .13, 'n')):
        for x0, x1 in ((-25.5, -4), (4, 25.5)):
            E.box(x0, x1, 72.8, 73.1, z, z, GRANITE_LIGHT, 1.0, a)


# Portal in front of the entrance: part of a ring that opens towards the drive.
ARC_Z, ARC_R, ARC_W, ARC_N = 47.2, 22.5, 3.1, 9


def arc(k, r):
    t = math.radians(47) * (2 * k / ARC_N - 1)
    return math.sin(t) * r, ARC_Z - math.cos(t) * r


def portal():
    y0, y1, ri = 6.5, 8.9, ARC_R - ARC_W
    for k in range(ARC_N):
        a, b, c, d = arc(k, ri), arc(k + 1, ri), arc(k, ARC_R), arc(k + 1, ARC_R)
        f, g = Face(a, b), Face(d, c)
        f.front(G, 0, f.L, y0, y1, 0, GRANITE_LIGHT, 1.0, True)
        g.front(G, 0, g.L, y0, y1, 0, GRANITE_LIGHT, .97, True)
        G.poly([(a[0], y1, a[1]), (b[0], y1, b[1]), (d[0], y1, d[1]), (c[0], y1, c[1])], GRANITE_LIGHT, 1.06, True)
        G.poly([(a[0], y0, a[1]), (c[0], y0, c[1]), (d[0], y0, d[1]), (b[0], y0, b[1])], GRANITE_MID, .75, True)
        if k in (2, 4, 6):
            for i, glyph in enumerate({2: (JA, YU), 4: (PYEONG, DEUNG), 6: (JEONG, UI)}[k]):
                syllable(f, f.L / 2 - 1.55 + i * 1.65, y0 + .55, 1.4, glyph, .03)
    for k, flip in ((0, 1), (ARC_N, -1)):
        a, c = arc(k, ri), arc(k, ARC_R)
        g = Face(c, a) if flip > 0 else Face(a, c)
        g.front(G, 0, g.L, y0, y1, 0, GRANITE_LIGHT, 1.0, True)
    for k in (0.16, 2, 3, 4, 5, 6, 7, ARC_N - 0.16):     # radial piers on a plinth
        a, c = arc(k, ri + .35), arc(k, ARC_R - .35)
        L = math.hypot(a[0] - c[0], a[1] - c[1])
        t = ((a[1] - c[1]) / L, -(a[0] - c[0]) / L)
        for h, v0, v1, col in ((.75, .55, 1.1, GRANITE_DARK), (.55, 1.1, y0, GRANITE)):
            q = [(a[0] - t[0] * h, a[1] - t[1] * h), (a[0] + t[0] * h, a[1] + t[1] * h),
                 (c[0] + t[0] * h, c[1] + t[1] * h), (c[0] - t[0] * h, c[1] - t[1] * h)]
            for i in range(4):
                g = Face(q[i], q[(i + 1) % 4])
                g.front(G, 0, g.L, v0, v1, 0, col, 1.0, h > .6)
    # flat roof between the portal and the doors, on two columns
    G.box(-14.6, 14.6, 6.6, 7.1, 18.5, 24.9, ROOF, .8, 't', True)
    G.box(-14.6, 14.6, 6.6, 7.1, 18.5, 24.9, GRANITE_LIGHT, 1.0, 'sewb', True)
    for x in (-13.4, 13.4):
        G.box(x - .5, x + .5, .55, 6.6, 23.4, 24.4, GRANITE_LIGHT, 1.0, 'nsew')
    for x in (-8.4, 0, 8.4):
        E.box(x - 2.0, x + 2.0, 6.58, 6.58, 21.2, 21.7, GRANITE, 1.0, 'b')
    # glazed canopy over the drive
    y, x, z0, z1 = 6.1, 3.3, ARC_Z - ri - .2, 34.6
    for i in range(3):
        for j in range(4):
            a, b = -x + 2 * x * i / 3, -x + 2 * x * (i + 1) / 3
            c, d = z0 + (z1 - z0) * j / 4, z0 + (z1 - z0) * (j + 1) / 4
            W.box(a, b, y, y, c, d, TINT, RND.uniform(.85, 1.2), 'tb')
    for i in range(4):
        u = -x + 2 * x * i / 3
        B.box(u - .06, u + .06, y - .22, y + .08, z0, z1, 0x9fb3a6, 1.0, 'ewtb')
    for j in range(1, 5):
        v = z0 + (z1 - z0) * j / 4
        B.box(-x, x, y - .1, y + .07, v - .05, v + .05, 0x9fb3a6, 1.0, 'nst')


def forecourt():
    """Court at y = 0.55 with a horseshoe drive; both ends of the drive ramp down to the terrain."""
    Y, xo, xi, zc, zf, X = 0.55, 25.2, 18.4, 48.0, 56.7, 42.7
    T = 14
    out_ = [(xo * -math.cos(math.pi * i / T), zc - 19.8 * math.sin(math.pi * i / T)) for i in range(T + 1)]
    in_ = [(xi * -math.cos(math.pi * i / T), zc - 10.5 * math.sin(math.pi * i / T)) for i in range(T + 1)]
    flat = lambda pts, col, k=1.0, plain=True: G.poly([(a, Y, b) for a, b in pts], col, k, plain)
    lerp = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    for i in range(T):
        a, b, c, d = out_[i], out_[i + 1], in_[i], in_[i + 1]
        flat([a, b, (b[0], 26.0), (a[0], 26.0)], PATH if 4 <= i < T - 4 else SAND, RND.uniform(.95, 1.04))
        flat([(c[0], zf), (d[0], zf), d, c], LAWN if 0 < i < T - 1 else SAND, RND.uniform(.92, 1.08))
        for t0, t1, col, k in ((0, .07, GRANITE_LIGHT, 1.0), (.07, .93, ASPHALT, 1.0), (.93, 1, GRANITE_LIGHT, 1.0)):
            flat([lerp(a, c, t1), lerp(b, d, t1), lerp(b, d, t0), lerp(a, c, t0)], col, k)
    for x0, x1, m in ((-X, -xo, SAND), (xo, X, SAND)):
        flat([(x0, zf), (x1, zf), (x1, 26.0), (x0, 26.0)], m)
    # paved apron along the building, with darker bands
    for i in range(12):
        x0, x1 = -X + 2 * X * i / 12, -X + 2 * X * (i + 1) / 12
        flat([(x0, 26.0), (x1, 26.0), (x1, 18.5), (x0, 18.5)], GRANITE_MID, RND.uniform(.95, 1.03), False)
        if i:
            G.box(x0 - .25, x0 + .25, Y + .02, Y + .02, 18.5, 26.0, GRANITE_DARK, 1.0, 't', True)
    # skirt of the court
    for x, n in ((-X, 'w'), (X, 'e')):
        G.box(x, x, -7.5, Y, 18.5, zf, SKIRT, .92, n)
    for x0, x1 in ((-X, -xo), (-xi, xi), (xo, X)):
        G.box(x0, x1, -7.5, Y, zf, zf, SKIRT, 1.05, 's')
        G.box(x0, x1, Y, Y + .75, zf - .45, zf, GRANITE, 1.0, 'nsew', True)
        G.box(x0 - .05, x1 + .05, Y + .75, Y + .95, zf - .55, zf + .1, GRANITE_LIGHT, 1.03, 'nsewtb', True)
    for sx, low, z1 in ((-1, -0.2, 62.5), (1, -3.3, 67.0)):
        a, b = sorted((sx * xi, sx * xo))
        yz = lambda z: Y + (low - Y) * (z - zc) / (z1 - zc)
        for x0, x1, col in ((a, a + .48, GRANITE_LIGHT), (a + .48, b - .48, ASPHALT), (b - .48, b, GRANITE_LIGHT)):
            G.poly([(x0, yz(z1), z1), (x1, yz(z1), z1), (x1, Y, zc), (x0, Y, zc)], col, 1.0, True)
        ym = yz(zf)
        for x, inner in ((a, 1), (b, -1)):
            q = [(x, Y, zc), (x, ym, zf), (x, Y, zf)]
            G.poly(q[::-1] if inner > 0 else q, GRANITE_MID, .9)
            q = [(x, -7.5, zf), (x, -7.5, z1), (x, low, z1), (x, ym, zf)]
            G.poly(q if inner > 0 else q[::-1], SKIRT, .92)
        G.box(a, b, -7.5, low, z1, z1, SKIRT, .92, 's')
    # clipped beds inside the oval, conifers beside the bay, lamps at the end of the court
    for sx in (-1, 1):
        for z, r in ((46.0, 2.3), (52.0, 2.2)):
            shrub(sx * 13.2, Y - .3, z, r)
        for x, z, r in ((21.5, 27.6, 2.0), (33.0, 30.5, 1.7), (36.5, 44.0, 1.9)):
            shrub(sx * x, Y - .3, z, r)
        x0, x1 = sorted((sx * (xo + .5), sx * (xo + 1.5)))
        G.box(x0, x1, Y + .95, Y + 1.25, zf - .75, zf + .2, GRANITE_DARK, 1.0, plain=True)
        E.box(x0 + .15, x1 - .15, Y + 1.25, Y + 1.9, zf - .6, zf + .05, GRANITE_LIGHT, 0.95)
        B.box(x0 + .05, x1 - .05, Y + 1.9, Y + 2.02, zf - .7, zf + .15, BRONZE, 1.0, 'nsewtb')


def shrub(x, y, z, r):
    n, ph = 6, RND.random()
    rings = [(0.9, 0.0, 0.7), (1.0, 0.55, 0.9), (0.62, 1.1, 1.15)]
    P = lambda i, k: (x + math.sin(ph + 2 * math.pi * i / n) * r * rings[k][0], y + r * rings[k][1],
                      z + math.cos(ph + 2 * math.pi * i / n) * r * rings[k][0])
    for i in range(n):
        for k in range(2):
            a, b = rings[k][2], rings[k + 1][2]
            G.poly([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], HEDGE, [a, a, b, b], True)
        G.poly([P(i, 2), P(i + 1, 2), (x, y + r * 1.35, z)], HEDGE, 1.25, True)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wings()
    courtrooms()
    podium()
    tower()
    portal()
    forecourt()
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, 'court-ashlar.jpg')
        ashlar_tile(path)
        tile = bpy.data.images.load(path)
        tile.pack()
        for b in (G, W, B, E):
            o = b.obj(tile)
            print('[supreme-court]', b.name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_normals=True,
                                  export_vertex_color='ACTIVE', export_materials='EXPORT', export_texcoords=True,
                                  export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export_hero(lambda out: build(Path(out)), 'supreme-court')
