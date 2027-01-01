"""Lotte department store Jamsil and Lotte Hotel World (Songpa-gu, Olympic-ro 240), hero GLB.

Run from the repository root:
  python scripts/blender/gen_a57_lotte_hotel_jamsil.py                       write public/models/heroes
  python scripts/blender/gen_a57_lotte_hotel_jamsil.py -- out.glb            raw file for inspection
  python scripts/blender/gen_a57_lotte_hotel_jamsil.py -- out.glb --surveyed tower on its real spot (see below)

Placed at 37.511836, 127.099660 with ry = 0.312. +X east, -Z north in the file, metres. y = 0 is DEM 16.15 m.

Read by eye from Esri World Imagery (reference only, nothing traced or stored):
  - the hotel is a thin slab, its long sides facing east and west, about 16 x 58 m. Long sides are pale precast
    with about 14 columns of narrow upright windows, wide dark glazing on the top floor above a row of tall
    slots, and blank end walls. Green roof deck with a ringed H, plant at both ends.
  - on the podium: an oval glass roof beside the tower, a big white hall roof with shallow ribs, green decks,
    planting along the east parapet. The east wall is plain cladding with an upright joint every 9 m or so.
  - the store is mostly solid pale cladding: a curved front to the junction, a flat east wall with shallow
    framed fields, a ribbed frame around the roof edge, green decks, cooling drums and a dark skylight.
Footprints: OpenStreetMap by way of the game's building tiles. Street levels: the game's terrain grid.
Estimates: every height, floor pitch, window size, doors, canopies, shopfront bays, joints and all colours,
the west side of the tower (hidden in the picture, drawn like the east side).

The tower collider (landmarks-meta coll) covers x 15.5..53.5, z 38..85, but the real slab stands at the west edge
of the podium, about x -0.5..15.5, z 29..87. By default the slab is kept inside the collider: 16 m too far east,
11 m too short, with the oval roof on its other side. --surveyed builds the true position, for use together
with a corrected collider.

Six meshes with vertex colours, no pictures. The glow mesh shows only after sunset, by day it is dark glass.
"""
import math
import random
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero  # noqa: E402

SURVEYED = '--surveyed' in sys.argv
if SURVEYED:
    sys.argv.remove('--surveyed')

SKIRT = -4.0
STORE_TOP, POD_TOP = 48.6, 34.0
CLAD, CLAD_B, CLAD_COOL, JOINT, CAP = 0xd3cdc0, 0xcac3b5, 0xc4c5bd, 0xa29c90, 0xdfdacf
PRECAST, PRECAST_B, PRECAST_END = 0xd8d3c9, 0xcfc9bd, 0xe0dcd3
STONE, STONE_D, DECK, GREEN, PAVE, LEAF = 0x6b665f, 0x45423e, 0x8f8b83, 0x5f7f5a, 0xa09a8d, 0x47603a
GLASS = (0x37444a, 0x424f55, 0x2f393e, 0x4b585d)
BLIND, LIT = (0x8d8a81, 0x77746c), (0x4a5153, 0x55524a, 0x42494c)
METAL, METAL_L, WHITE = 0x3a3733, 0x8c8a86, 0xe6e4de


def lin(h, k=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        out.append(min(1.0, (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * k))
    return (*out, 1.0)


class Bucket:
    def __init__(self, name, rough, metal, glow=None):
        self.name, self.rough, self.metal, self.glow = name, rough, metal, glow
        self.v, self.f, self.c = [], [], []

    def poly(self, pts, col, k=1.0):
        """Counter-clockwise seen from outside."""
        i = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.c.append(lin(col, k))

    def flat(self, ring, y, col, k=1.0):
        """Horizontal polygon facing up."""
        a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:] + ring[:1]))
        self.poly([(x, y, z) for x, z in (ring if a < 0 else ring[::-1])], col, k)

    def box(self, x0, x1, y0, y1, z0, z1, col, k=1.0, faces='nsewt'):
        for s, pts in {
            's': [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
            'n': [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)],
            'e': [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)],
            'w': [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
            't': [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)],
            'b': [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]}.items():
            if s in faces:
                self.poly(pts, col, k)

    def drum(self, x, z, r, y0, y1, col, n=10, top=None):
        ring = [(x + r * math.cos(2 * math.pi * i / n), z - r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
            self.poly([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], col)
        self.flat(ring, y1, top or col)

    def bush(self, x, y, z, r, h, k=1.0):
        t = random.random() * 1.5
        ring = [(x + r * math.cos(t + i * math.pi / 2), z - r * math.sin(t + i * math.pi / 2)) for i in range(4)]
        for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
            self.poly([(ax, y + h * .35, az), (bx, y + h * .35, bz), (x, y + h, z)], LEAF, k)
            self.poly([(x, y, z), (bx, y + h * .35, bz), (ax, y + h * .35, az)], LEAF, k * .7)

    def build(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for p, c in zip(me.polygons, self.c):
            for li in p.loop_indices:
                ca.data[li].color = c
        m = bpy.data.materials.new(self.name)
        m.use_nodes = True
        m.use_backface_culling = True
        nt = m.node_tree
        nt.nodes.clear()
        out, bs, vc = (nt.nodes.new(t) for t in ('ShaderNodeOutputMaterial', 'ShaderNodeBsdfPrincipled', 'ShaderNodeVertexColor'))
        vc.layer_name = 'Color'
        bs.inputs['Roughness'].default_value, bs.inputs['Metallic'].default_value = self.rough, self.metal
        if self.glow:
            bs.inputs['Emission Color'].default_value = (*self.glow[:3], 1)
            bs.inputs['Emission Strength'].default_value = self.glow[3]
        nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
        nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
        me.materials.append(m)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, me))


class Wall:
    """A wall from p to q (outside on the right hand when walking p to q with north up). a runs along, d outwards."""

    def __init__(self, p, q, g0=0.0, g1=0.0):
        self.p, self.w = p, math.hypot(q[0] - p[0], q[1] - p[1])
        self.u = ((q[0] - p[0]) / self.w, (q[1] - p[1]) / self.w)
        self.n = (-self.u[1], self.u[0])
        self.g0, self.g1 = g0, g1

    def ground(self, a):
        return self.g0 + (self.g1 - self.g0) * a / self.w

    def pt(self, a, y, d):
        return (self.p[0] + self.u[0] * a + self.n[0] * d, y, self.p[1] + self.u[1] * a + self.n[1] * d)

    def q(self, b, a0, a1, y0, y1, d, col, k=1.0, y0b=None):
        """Upright panel. y0b: lower edge at a1, for sloping ground."""
        b.poly([self.pt(a0, y0, d), self.pt(a1, y0 if y0b is None else y0b, d), self.pt(a1, y1, d), self.pt(a0, y1, d)], col, k)

    def bar(self, b, a0, a1, y0, y1, d0, d1, col, faces='flrtb', k=1.0):
        P = self.pt
        if 'f' in faces:
            self.q(b, a0, a1, y0, y1, d1, col, k)
        if 'l' in faces:
            b.poly([P(a0, y0, d0), P(a0, y0, d1), P(a0, y1, d1), P(a0, y1, d0)], col, k * .95)
        if 'r' in faces:
            b.poly([P(a1, y0, d1), P(a1, y0, d0), P(a1, y1, d0), P(a1, y1, d1)], col, k * .95)
        if 't' in faces:
            b.poly([P(a0, y1, d1), P(a1, y1, d1), P(a1, y1, d0), P(a0, y1, d0)], col, k)
        if 'b' in faces:
            b.poly([P(a0, y0, d0), P(a1, y0, d0), P(a1, y0, d1), P(a0, y0, d1)], col, k * .8)


def ring_walls(ring, ground):
    return [Wall(p, q, g, h) for p, q, g, h in zip(ring, ring[1:] + ring[:1], ground, ground[1:] + ground[:1])]


def plinth(B, ring, w, hidden=False):
    """Skirt into the slope and the pavement strip that runs in under the piers, mitred at the corners."""
    i, out = ring.index(w.p), ring if hidden else inset(ring, -.3)
    (ax, az), (bx, bz) = out[i], out[(i + 1) % len(ring)]
    B['dark'].poly([(ax, SKIRT, az), (bx, SKIRT, bz), (bx, w.g1 + .06, bz), (ax, w.g0 + .06, az)], STONE_D)
    if not hidden:
        B['dark'].poly([(ax, w.g0 + .06, az), (bx, w.g1 + .06, bz), w.pt(w.w, w.g1 + .06, -1), w.pt(0, w.g0 + .06, -1)], PAVE)


def orient(ring, *more):
    """Order the ring so that Wall.n points outwards."""
    a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:] + ring[:1]))
    return (ring, *more) if a < 0 else (ring[::-1], *(m[::-1] for m in more))


def inset(ring, d):
    out = []
    n = len(ring)
    for i in range(n):
        a, b = Wall(ring[i - 1], ring[i]).n, Wall(ring[i], ring[(i + 1) % n]).n
        k = d / max(.4, 1 + a[0] * b[0] + a[1] * b[1])
        out.append((ring[i][0] - (a[0] + b[0]) * k, ring[i][1] - (a[1] + b[1]) * k))
    return out


def smooth(pts, steps):
    """Catmull-Rom through the surveyed points of the curved front."""
    e = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(e) - 2):
        for s in range(steps):
            t = s / steps
            out.append(tuple(.5 * (2 * e[i][k] + (e[i + 1][k] - e[i - 1][k]) * t
                                   + (2 * e[i - 1][k] - 5 * e[i][k] + 4 * e[i + 1][k] - e[i + 2][k]) * t * t
                                   + (3 * e[i][k] - e[i - 1][k] - 3 * e[i + 1][k] + e[i + 2][k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]


def shopfront(B, w, top, bay, door_bays=(), depth=1.0, col=CLAD, lit=.5):
    """Street floor: piers, set back glass with mullions and a transom, sill that follows the ground, doors."""
    n = max(1, round(w.w / bay))
    bw, pw = w.w / n, .55
    low = min(w.g0, w.g1) - .3
    for i in range(n + 1):
        a = i * bw
        w.bar(B['wall'], max(0, a - pw), min(w.w, a + pw), low, top, -depth, 0, col, 'flr', .97)
    for i in range(n):
        a0, a1 = i * bw + pw, (i + 1) * bw - pw
        g = w.ground((a0 + a1) / 2)
        tr = g + 3.3
        door = i in door_bays
        w.q(B['glass'], a0, a1, low, tr, -depth, GLASS[i % 4], 1.1)
        w.q(B['glow'] if random.random() < lit or door else B['glass'], a0, a1, tr, top, -depth, LIT[i % 3])
        w.bar(B['trim'], a0, a1, tr - .12, tr + .12, -depth, -depth + .14, METAL, 'ft')
        m = 4 if door else 3
        for j in range(1, m):
            a = a0 + (a1 - a0) * j / m
            w.q(B['trim'], a - .05, a + .05, low, top, -depth + .06, METAL)
        if door:
            # leaves in frames, kick plate and pull bars
            for j in range(4):
                c0, c1 = a0 + (a1 - a0) * j / 4 + .05, a0 + (a1 - a0) * (j + 1) / 4 - .05
                w.q(B['trim'], c0, c1, g + .02, g + .28, -depth + .05, METAL_L)
                w.q(B['trim'], c0, c1, g + 2.35, g + 2.47, -depth + .05, METAL_L)
                h = c1 - .16 if j % 2 == 0 else c0 + .1
                w.q(B['trim'], h, h + .06, g + .75, g + 1.65, -depth + .12, WHITE)
        else:
            w.q(B['dark'], a0, a1, low, w.ground(a0) + .45, -depth + .1, STONE, 1, None)
            w.q(B['glow'], a0 + .2, a1 - .2, tr - .55, tr - .2, -depth + .05, LIT[1])
    w.bar(B['wall'], 0, w.w, top - .9, top, -depth, .12, CAP, 'fb')


def cladding(B, w, y0, y1, bay, col, courses, flush=False):
    """Solid panels: a tone per course, shallow upright joints and string courses."""
    ch = (y1 - y0) / courses
    for c in range(courses):
        w.q(B['wall'], 0, w.w, y0 + c * ch, y0 + (c + 1) * ch, 0, col, (1.0, .955, .985, .94)[c % 4])
        if c:
            w.q(B['wall'], 0, w.w, y0 + c * ch - .09, y0 + c * ch + .09, .04, JOINT)
    if not flush:
        n = max(1, round(w.w / bay))
        for i in range(1, n):
            a = i * w.w / n
            w.q(B['wall'], a - .08, a + .08, y0, y1, .05, JOINT)


def parapet(B, ring, y, h, col):
    """Coping with thickness and an inner face."""
    zero, inner = [0] * len(ring), inset(ring, .7)
    for w, v, o in zip(ring_walls(ring, zero), ring_walls(inner, zero), ring_walls(inset(ring, -.18), zero)):
        o.q(B['wall'], 0, o.w, y - .7, y + h, 0, col, 1.03)
        B['wall'].poly([w.pt(0, y - .7, 0), w.pt(w.w, y - .7, 0), o.pt(o.w, y - .7, 0), o.pt(0, y - .7, 0)], col, .8)
        B['wall'].poly([o.pt(0, y + h, 0), o.pt(o.w, y + h, 0), v.pt(v.w, y + h, 0), v.pt(0, y + h, 0)], col, 1.05)
        B['wall'].poly([v.pt(v.w, y, 0), v.pt(0, y, 0), v.pt(0, y + h, 0), v.pt(v.w, y + h, 0)], col, .9)
    return inner


# Outline and street level (metres over y = 0) at each corner, clockwise from the north-west.
STORE = [(-58.6, -90.8), (-33.5, -90.8), (-16.0, -86.0), (1.0, -76.0), (15.5, -63.0), (27.0, -45.5), (34.2, -25.0), (34.2, 3.2), (-29.5, 3.0), (-58.4, -26.4)]
STORE_G = [3.0, 3.1, 3.3, 3.0, 2.7, 2.2, 1.6, .6, 0, 1]
HOTEL = [(-28.4, 3.6), (25.2, 3.6), (55.8, 36.4), (55.8, 91.6), (37.5, 110.2), (7.2, 79.6), (3.2, 88.2), (-7.2, 82.8), (-9.2, 46.0), (-7.6, 24.5)]
HOTEL_G = [0, .1, -.9, -1.9, -2.0, -1.0, -.8, -.6, -.5, 0]


def store(B):
    curve = smooth(STORE[1:7], 2)
    cg = []
    for i in range(5):
        cg += [STORE_G[1 + i], (STORE_G[1 + i] + STORE_G[2 + i]) / 2]
    ring = [STORE[0]] + curve + STORE[7:]
    ground = [STORE_G[0]] + cg + [STORE_G[6]] + STORE_G[7:]
    ring, ground = orient(ring, ground)
    base, outer = 12.0, [(max(x, -58.6), z) for x, z in inset(ring, -2.4)]
    for w in ring_walls(ring, ground):
        nx, nz = w.n
        mx = w.pt(w.w / 2, 0, 0)[0]
        if nz > .7:                       # party wall with the hotel podium, only the top shows
            cladding(B, w, POD_TOP - 1, STORE_TOP, 9, PRECAST_END, 3)
            continue
        if nx < -.5:                      # against the west wing
            cladding(B, w, SKIRT, STORE_TOP, 12, CLAD_B, 5)
            continue
        east = nx > .95 and w.w > 25
        front = not east and nz > -.999
        plinth(B, ring, w)
        n = max(1, round(w.w / 4.8))
        shopfront(B, w, base, 4.8, {n // 2} if east or not front else ({0, 1} if -8 < mx < 24 else set()))
        if east:
            cladding(B, w, base, STORE_TOP, 7, CLAD, 8, flush=True)
            # two shallow framed fields over a lower band, as in the picture
            for a0, a1, y0, y1 in ((2, 13.2, 22, 45), (15, 26.2, 22, 45), (2, 26.2, 14, 20.4)):
                for r in ((a0, a1, y1 - .3, y1), (a0, a1, y0, y0 + .3), (a0, a0 + .3, y0 + .3, y1 - .3), (a1 - .3, a1, y0 + .3, y1 - .3)):
                    w.bar(B['wall'], *r, 0, .16, CAP, 'flrtb')
        else:
            cladding(B, w, base, STORE_TOP, 5, CLAD_COOL if front else CLAD, 8, flush=front)
            if front:
                w.bar(B['wall'], -.12, .12, base, STORE_TOP - .7, 0, .22, CAP, 'flr')
        # one level canopy round the front, mitred, with a lit soffit
        g, (ax, az), (bx, bz) = 7.0, outer[ring.index(w.p)], outer[(ring.index(w.p) + 1) % len(ring)]
        B['trim'].poly([(ax, g, az), (bx, g, bz), (bx, g + .45, bz), (ax, g + .45, az)], METAL_L)
        B['trim'].poly([(ax, g + .45, az), (bx, g + .45, bz), w.pt(w.w, g + .45, 0), w.pt(0, g + .45, 0)], METAL)
        B['glow'].poly([w.pt(0, g, 0), w.pt(w.w, g, 0), (bx, g, bz), (ax, g, az)], LIT[1])
        w.q(B['glow'], 0, w.w, STORE_TOP - .95, STORE_TOP - .75, .1, LIT[1])
    # roof
    inner = parapet(B, ring, STORE_TOP, 1.7, CAP)
    y = STORE_TOP
    B['dark'].flat(inner, y, DECK)
    # ribbed frame that follows the curved edge
    for w in ring_walls(inset(ring, 1.4), [0] * len(ring)):
        if w.n[1] > .3 or w.n[0] < -.5:
            continue
        n = max(1, round(w.w / 3.0))
        for i in range(n):
            a = (i + .5) * w.w / n
            w.bar(B['tower'], a - .14, a + .14, y + 2.6, y + 2.9, -4, 0, CAP, 'lrt')
        for d in (-3.9, -.3):
            w.bar(B['tower'], 0, w.w, y + 2.35, y + 2.6, d, d + .22, CAP, 'ft')
            w.bar(B['tower'], -.1, .1, y, y + 2.4, d, d + .2, CAP, 'flr')
    r = B['dark']
    r.box(17, 28, y, y + .25, -20, 1, GREEN)
    r.box(-4, 15, y, y + .15, -46, -26, PAVE)
    r.box(-40, -20, y, y + .2, -78, -62, PAVE)
    # dark skylight in a kerb
    B['tower'].box(14, 25, y, y + .9, -34, -22, CAP)
    ridge = y + 2.4
    B['glass'].poly([(14.4, y + .9, -22.4), (19.5, ridge, -22.4), (19.5, ridge, -33.6), (14.4, y + .9, -33.6)][::-1], GLASS[1])
    B['glass'].poly([(24.6, y + .9, -22.4), (24.6, y + .9, -33.6), (19.5, ridge, -33.6), (19.5, ridge, -22.4)], GLASS[0])
    for z, s in ((-22.4, 1), (-33.6, -1)):
        t = [(14.4, y + .9, z), (24.6, y + .9, z), (19.5, ridge, z)]
        B['glass'].poly(t if s > 0 else t[::-1], GLASS[2])
    for z in (-30.8, -28, -25.2):
        B['trim'].poly([(14.4, y + .95, z + .08), (19.5, ridge + .05, z + .08), (19.5, ridge + .05, z - .08), (14.4, y + .95, z - .08)][::-1], METAL_L)
        B['trim'].poly([(24.6, y + .95, z + .08), (24.6, y + .95, z - .08), (19.5, ridge + .05, z - .08), (19.5, ridge + .05, z + .08)], METAL_L)
    # cooling drums, plant block, lift head, low houses
    B['tower'].box(-10, 8, y, y + 2.6, -17, -8, PRECAST_B)
    for x in (-6, 1.5):
        B['tower'].drum(x, -12.5, 3.1, y + 2.6, y + 5.2, WHITE, 12, METAL)
    r.box(-34, -12, y, y + 3.2, -15, -6, DECK, .85)
    for i in range(4):
        B['trim'].box(-33 + i * 5.4, -29 + i * 5.4, y + 3.2, y + 4.2, -13, -8, METAL_L)
    B['tower'].box(-50, -38, y, y + 5, -58, -44, PRECAST_B)
    B['trim'].box(-49, -39, y + 5, y + 6.2, -56, -52, METAL_L)
    B['tower'].box(-16, -9, y, y + 3.4, -66, -58, CLAD)
    for i in range(12):
        r.bush(-37 + random.random() * 34, y, -56 + random.random() * 26, 1.3 + random.random(), 2.6 + random.random() * 1.6, .85 + random.random() * .3)


def tower(B):
    x0, x1, z0, z1 = (-.5, 15.5, 29, 87) if SURVEYED else (15.6, 31.6, 38.2, 84.8)
    y0, top = POD_TOP, 126.0
    corners = orient([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])[0]
    rows, floor = 20, 3.7
    first = y0 + 1.6
    slots = first + rows * floor                       # tall slots, then the wide top windows
    for w in ring_walls(corners, [0] * 4):
        if abs(w.n[1]) > .5:                           # blank end wall between rounded edges
            a, b = 1.2, w.w - 1.2
            for c in range(8):
                h = (top - y0) / 8
                w.q(B['tower'], a, b, y0 + c * h, y0 + (c + 1) * h, 0, PRECAST_END, (1, .965)[c % 2])
                if c:
                    w.q(B['wall'], a, b, y0 + c * h - .08, y0 + c * h + .08, .04, JOINT)
            for s in (w.w / 2 - .7, w.w / 2 + .56):
                w.q(B['wall'], s, s + .14, y0, top, .05, JOINT)
            continue
        end = 3.2                                      # blank strip at both ends of the long side
        n = round((w.w - 2 * end) / 3.75)
        pitch = (w.w - 2 * end) / n
        ww, rv = 1.42, -.42
        T = B['tower']
        for a, b in ((1.2, end + (pitch - ww) / 2), (w.w - end - (pitch - ww) / 2, w.w - 1.2)):
            w.q(T, a, b, y0, top, .1, PRECAST)
        P = w.pt
        for a, s in ((end + (pitch - ww) / 2, 'r'), (w.w - end - (pitch - ww) / 2, 'l')):
            w.bar(T, a, a, y0, top, rv, .1, PRECAST_B, s)
        for i in range(1, n):                          # piers
            c = end + i * pitch
            h = (pitch - ww) / 2
            w.bar(T, c - h, c + h, y0, slots + (5.0 if i % 2 == 0 else 0), rv, .1, PRECAST, 'flr')
        a0, a1 = end + (pitch - ww) / 2, w.w - end - (pitch - ww) / 2
        ys = [y0] + [first + r * floor + s for r in range(rows) for s in (.45, 2.75)] + [slots + .3]
        for k in range(0, len(ys), 2):                 # spandrels with sill and head
            w.bar(T, a0, a1, ys[k], ys[k + 1], rv, 0, (PRECAST, PRECAST_B)[k // 2 % 2], 'ftb' if k else 'ft')
        for r in range(rows):
            for i in range(n):
                a, g = end + i * pitch + (pitch - ww) / 2, first + r * floor
                h = random.random()
                b, col = (B['glow'], random.choice(LIT)) if h < .3 else (B['glass'], random.choice(BLIND)) if h < .42 else (B['glass'], random.choice(GLASS))
                w.q(b, a, a + ww, g + .45, g + 2.75, rv + .02, col)
        # tall slots, one for every second room, and the wide glazing of the top floor
        m = n // 2
        for i in range(m):
            c = end + (2 * i + 1) * pitch
            w.q(T, c - pitch + (pitch - ww) / 2, c - .75, slots + .3, slots + 5, 0, PRECAST)
            w.q(T, c + .75, c + pitch - (pitch - ww) / 2, slots + .3, slots + 5, 0, PRECAST)
            w.q(B['glass'], c - .75, c + .75, slots + .3, slots + 5, rv, GLASS[2])
        y2 = slots + 5
        w.bar(T, a0, a1, y2, y2 + 1.1, rv, .1, PRECAST_END, 'ftb')
        for i in range(m):
            c0, c1 = end + 2 * i * pitch + .7, end + (2 * i + 2) * pitch - .7
            w.q(B['glow'], c0, c1, y2 + 1.1, y2 + 5.4, rv - .3, LIT[i % 3])
            for j in (1, 2):
                a = c0 + (c1 - c0) * j / 3
                w.q(B['trim'], a - .06, a + .06, y2 + 1.1, y2 + 5.4, rv - .2, METAL)
        for i in range(m + 1):
            c = end + 2 * i * pitch
            w.bar(T, max(a0, c - .7), min(a1, c + .7), y2 + 1.1, y2 + 5.4, rv - .3, .1, PRECAST_END, 'flr')
        if 2 * m < n:
            w.q(T, end + 2 * m * pitch + .7, a1, slots + .3, y2 + 5.4, .08, PRECAST)
        w.q(T, a0, a1, y2 + 5.4, top, .1, PRECAST_END)
        T.poly([P(a0, y2 + 5.4, rv - .3), P(a1, y2 + 5.4, rv - .3), P(a1, y2 + 5.4, .1), P(a0, y2 + 5.4, .1)], PRECAST_B, .8)
    # rounded edges, three faces each
    rim = []
    for cx, cz, t0 in ((x1 - 1.2, z0 + 1.2, 0), (x0 + 1.2, z0 + 1.2, 90), (x0 + 1.2, z1 - 1.2, 180), (x1 - 1.2, z1 - 1.2, 270)):
        pts = [(cx + 1.25 * math.cos(math.radians(t0 + 30 * i)), cz - 1.25 * math.sin(math.radians(t0 + 30 * i))) for i in range(4)]
        for (ax, az), (bx, bz) in zip(pts, pts[1:]):
            B['tower'].poly([(ax, y0, az), (bx, y0, bz), (bx, top, bz), (ax, top, az)], PRECAST_END)
        rim += pts
    if SURVEYED:                                       # soffit over the notch at the south end of the podium
        B['tower'].box(x0, x1, y0, top, z1 - 9, z1 - 1, PRECAST_B, .8, faces='b')
    # roof: parapet, green deck, ringed H, plant at both ends
    inner = inset(rim, .8)
    for i in range(len(rim)):
        (ax, az), (bx, bz), (cx, cz), (dx, dz) = rim[i], rim[(i + 1) % 16], inner[(i + 1) % 16], inner[i]
        T = B['tower']
        T.poly([(ax, top, az), (bx, top, bz), (bx, top + 1.2, bz), (ax, top + 1.2, az)], WHITE)
        T.poly([(ax, top + 1.2, az), (bx, top + 1.2, bz), (cx, top + 1.2, cz), (dx, top + 1.2, dz)], WHITE)
        T.poly([(cx, top, cz), (dx, top, dz), (dx, top + 1.2, dz), (cx, top + 1.2, cz)], WHITE, .85)
    mx, mz, r = (x0 + x1) / 2, (z0 + z1) / 2 + 3, B['dark']
    r.flat(inner, top, DECK)
    r.box(x0 + 2.6, x1 - 2.6, top, top + 1.5, mz - 17, mz + 9, GREEN)
    y = top + 1.54
    n = 20
    for i in range(n):
        t, u = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        B['tower'].poly([(mx + f * math.cos(v), y, mz - f * math.sin(v)) for f, v in ((5.1, t), (5.1, u), (4.6, u), (4.6, t))], WHITE)
    for c in ((-1.7, -1.1, -2.6, 2.6), (1.1, 1.7, -2.6, 2.6), (-1.1, 1.1, -.35, .35)):
        B['tower'].flat([(mx + c[0], mz + c[2]), (mx + c[1], mz + c[2]), (mx + c[1], mz + c[3]), (mx + c[0], mz + c[3])], y, WHITE)
    for s in (-1, 1):                                  # low rail lights round the pad
        for z in (mz - 6, mz + 6):
            B['glow'].box(mx + s * 5.2 - .15, mx + s * 5.2 + .15, y, y + .3, z - .15, z + .15, LIT[1])
    B['tower'].box(x0 + 3, x1 - 3, top, 129, z1 - 7.5, z1 - 2, PRECAST_B)
    B['tower'].box(x0 + 3, x1 - 3, top, 128.7, z0 + 2, mz - 18.5, PRECAST_B)
    for z in (z1 - 6, z1 - 4):
        B['trim'].box(x0 + 2.9, x1 - 2.9, top + .9, top + 2.2, z - .5, z + .5, METAL, faces='ew')
    return x0, x1, z0, z1


def oval(B, cx, cz, rx, rz, y):
    """Glass roof in a white kerb: a low vault on an ellipse with cross ribs and a spine."""
    n = 20
    P = lambda f, i, yy: (cx + rx * f * math.sin(2 * math.pi * i / n), yy, cz + rz * f * math.cos(2 * math.pi * i / n))
    for i in range(n):
        for f, g, h0, h1, b, col in ((1.08, 1.08, 0, 1.3, 'tower', WHITE), (1.08, .98, 1.3, 1.3, 'tower', WHITE)):
            B[b].poly([P(f, i, y + h0), P(f, i + 1, y + h0), P(g, i + 1, y + h1), P(g, i, y + h1)], col)
        B['glass'].poly([P(.98, i, y + 1.3), P(.98, i + 1, y + 1.3), P(.55, i + 1, y + 2.9), P(.55, i, y + 2.9)], GLASS[i % 2])
        B['glass'].poly([P(.55, i, y + 2.9), P(.55, i + 1, y + 2.9), (cx, y + 3.4, cz)], GLASS[1])
        a, b, w = P(.98, i, y + 1.36), P(.55, i, y + 2.98), .09
        B['trim'].poly([(a[0], a[1], a[2] + w), (a[0], a[1], a[2] - w), (b[0], b[1], b[2] - w), (b[0], b[1], b[2] + w)][::1 if a[0] > cx else -1], WHITE)
    B['trim'].flat([(cx - .3, cz - rz * .55), (cx + .3, cz - rz * .55), (cx + .3, cz + rz * .55), (cx - .3, cz + rz * .55)], y + 3.5, WHITE)


def hall(B, x0, x1, z0, z1, y):
    """The big white roof: low walls and four shallow ribs over a gentle vault."""
    n = 6
    H = lambda t: y + 3.2 + 2.0 * math.sin(math.pi * t)
    T = B['tower']
    T.box(x0, x1, y, y + 3.2, z0, z1, PRECAST_B, faces='nsew')
    for i in range(n):
        s, t = i / n, (i + 1) / n
        a, b = x0 + (x1 - x0) * s, x0 + (x1 - x0) * t
        T.poly([(a, H(s), z1), (b, H(t), z1), (b, H(t), z0), (a, H(s), z0)], WHITE)
        T.poly([(a, y + 3.2, z1), (b, y + 3.2, z1), (b, H(t), z1), (a, H(s), z1)], PRECAST_B)
        T.poly([(b, y + 3.2, z0), (a, y + 3.2, z0), (a, H(s), z0), (b, H(t), z0)], PRECAST_B)
        for k in range(1, 5):
            z = z0 + (z1 - z0) * k / 5
            T.poly([(a, H(s) + .1, z + .2), (b, H(t) + .1, z + .2), (b, H(t) + .1, z - .2), (a, H(s) + .1, z - .2)], CLAD_B)


def podium(B):
    ring, ground = orient(HOTEL, HOTEL_G)
    base = 9.0
    for w in ring_walls(ring, ground):
        nx, nz = w.n
        hidden = nz < -.95 or nx < -.95
        plinth(B, ring, w, hidden)
        if hidden:
            cladding(B, w, 0, POD_TOP, 12, CLAD_B, 4)
            continue
        east = nx > .95
        n = max(1, round(w.w / 5.0))
        doors = {n // 2} if w.w > 20 else set()
        if east:
            doors = {i for i in range(n) if 47 < w.pt((i + .5) * w.w / n, 0, 0)[2] < 58}
        shopfront(B, w, base, 5.0, doors, col=CLAD_B, lit=.6)
        # a ribbon of windows over the entrance floor, then plain cladding
        w.q(B['glass'], 0, w.w, base, base + 2.5, -.3, GLASS[1])
        for i in range(n):
            a = i * w.w / n
            if random.random() < .5:
                w.q(B['glow'], a + .1, a + w.w / n - .1, base + .1, base + 2.4, -.26, LIT[i % 3])
            w.q(B['trim'], a - .06, a + .06, base, base + 2.5, -.2, METAL)
        w.bar(B['wall'], 0, w.w, base + 2.5, base + 3.2, -.3, .1, CAP, 'ftb')
        B['wall'].poly([w.pt(0, base, .12), w.pt(w.w, base, .12), w.pt(w.w, base, -.3), w.pt(0, base, -.3)], CAP)
        cladding(B, w, base + 3.2, POD_TOP, 9.2, CLAD, 5)
        k = round(w.w / 9.2)
        for i in range(k + 1 if east else 0):          # upright fins on the long east wall
            a = min(max(i * w.w / k, .3), w.w - .3)
            w.bar(B['wall'], a - .22, a + .22, base + 3.2, POD_TOP - .7, 0, .45, CAP, 'flr')
        if w.w > 20:
            w.bar(B['trim'], w.w * .2, w.w * .8, max(w.g0, w.g1) + 4.3, max(w.g0, w.g1) + 4.7, 0, 2.4, METAL, 'ftlr')
            g = max(w.g0, w.g1) + 4.3
            B['glow'].poly([w.pt(w.w * .2, g, 0), w.pt(w.w * .8, g, 0), w.pt(w.w * .8, g, 2.4), w.pt(w.w * .2, g, 2.4)], LIT[1])
    inner = parapet(B, ring, POD_TOP, 1.4, CAP)
    y, r = POD_TOP, B['dark']
    r.flat(inner, y, DECK)
    x0, x1, z0, z1 = tower(B)
    if SURVEYED:
        r.box(x1 + .4, 33.6, y, y + .15, 32, 86, GREEN)
        oval(B, 24.4, 57, 6.6, 20, y + .15)
        hall(B, 35, 52.5, 42, 82, y)
        r.box(35, 52.5, y, y + 1.4, 82, 88, DECK, .9)
    else:
        r.box(-6.6, x0 - .5, y, y + .15, 28, 78, GREEN)
        oval(B, 4.2, 53, 6.6, 20, y + .15)
        hall(B, 35, 52.5, 42, 82, y)
        r.box(35, 52.5, y, y + 1.4, 82, 88, DECK, .9)
    # north decks and the angled white screen
    r.flat([(18, 8), (27, 8.5), (40, 23), (40, 33), (24, 33), (18, 26)], y + .18, GREEN)
    r.flat([(2, 7), (14, 7), (14, 24), (2, 24)], y + .16, GREEN)
    B['tower'].box(14.6, 16.8, y, y + 3.2, 7, 24, WHITE)
    B['tower'].box(-20, -6, y, y + 4, 6, 17, PRECAST_B)
    B['trim'].box(-18, -8, y + 4, y + 5.2, 8, 12, METAL_L)
    # south corner garden with a white slab roof
    s = Wall((40, 104.5), (52.5, 92))
    s.bar(B['tower'], 0, s.w, y + 2.8, y + 3.4, -6, .3, WHITE, 'flrtb')
    s.bar(B['tower'], 1, s.w - 1, y, y + 2.8, -5.5, -.4, PRECAST_B, 'flr')
    r.flat([(22, 90), (33, 90), (39, 97), (36, 104)], y + .16, GREEN)
    for x, z in ((26, 92), (29.5, 94), (32, 97), (35, 99.5), (29, 91.5), (35.5, 95.5)):
        r.bush(x, y, z, 1.8, 3.4, .9)
    for i in range(11):
        r.bush(54.0, y, 40 + i * 4.6 + random.random(), .75, 1.7 + random.random() * .8, .85 + random.random() * .3)


def build(out):
    random.seed(57)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    B = {
        'wall': Bucket('Cream_Granite_Facade', .74, .02),
        'tower': Bucket('Champagne_Stone_Tower', .7, .02),
        'glass': Bucket('Bronze_Curtainwall_Glass', .14, .45),
        'dark': Bucket('Dark_Granite_Plinth_Roof', .84, .02),
        'trim': Bucket('Trim_Bronze_Metal', .4, .55),
        'glow': Bucket('Night_Glow_Hotel_Arcade', .16, .3, (1.0, .82, .54, 1.7)),
    }
    store(B)
    podium(B)
    for b in B.values():
        b.build()
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_normals=True,
                              export_attributes=True, export_texcoords=False, export_animations=False)


if __name__ == '__main__':
    export_hero(build, 'lotte-hotel-jamsil')
