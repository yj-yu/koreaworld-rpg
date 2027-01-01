"""
scripts/blender/gen_a79_magic_island.py -- Blender hero generator (MIT License)

A79 Lotte World Magic Island on Seokchon Lake (송파구 잠실, 롯데월드 매직아일랜드)
-> public/models/heroes/magic-island.glb and scripts/blender/data/a79-magic-island-site.json

What is sourced
  - Outlines of the island, moat, castle island, pond, buildings, bridges and monorail: OpenStreetMap
    (scripts/blender/data/a79-magic-island-osm.json, ODbL).
  - Which building has which walls, roof colour and tower: looked at in open aerial photographs
    (contributions/assets/magic-island.json). No photograph is part of the model.
What is an estimate
  - Every height, except the 78 m of the drop tower. Windows, shop fronts, lamps, rockwork, track heights.
The castle itself is a hero of its own (gen_a46_magic_castle.py) and stands on the castle island.

Frame: local metres, x east, z south, y up. y = 0 is 11.6 m above sea level, the lake lies near y = -1.4.
Three materials: Park_Atlas (512 px sheet of walls, tiles and rock), Park_Paving (256 px repeating) and
Night_Glow_Warm (windows and lamps, lit after sunset).

Usage: python scripts/blender/gen_a79_magic_island.py [-- out.glb]   (bpy as a module or blender --python)
"""
import json
import math
import os
import random
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from hero_output import export_hero  # noqa: E402
import atlantis_way  # noqa: E402

DATA = json.load(open(os.path.join(HERE, 'data', 'a79-magic-island-osm.json'), encoding='utf-8'))
SITE = os.path.join(HERE, 'data', 'a79-magic-island-site.json')
OSM = {b['osm']: b['pts'] for b in DATA['buildings']}
RIDES = {r['osm']: r['pos'] for r in DATA['rides']}
RND = random.Random(79)
TAU = 2 * math.pi

G = 1.0                   # promenade
LAKE = -1.4
BED = -3.6                # foot of banks and piers, under water

CREAM, WHITE, PINKSTONE, SAND = 0xd9ceb8, 0xd3cfc4, 0xcba79b, 0xcbbca4
SKY, SKY_HI, TEAL = 0x63acd0, 0x86c4de, 0x5f9f9c
PINK, PURPLE, TERRA, GREEN = 0xc793b0, 0xa88cc4, 0xb0664c, 0x3f8a67
SLATE, GREY, LEAD, IRON = 0x565b5f, 0x8f9290, 0x85888a, 0x22262b
GOLD, YELLOW, STEEL, STEEL_DARK = 0xc99a35, 0xd9a425, 0xc9ced2, 0x59636e
STONE, STONE_LIGHT, ROCK = 0xb3aa9b, 0xc9c1b1, 0xa79c8e
RAIL, RAIL_HI, TRACK, TRACK_HI = 0x6fb3c6, 0xa9d3dc, 0x2f7fc0, 0x8cc3e2
GLASS, LAMP = 0x53677a, 0xe6dcc0
BULB = 0xfff0c8          # on a moving part this colour is a bulb, which the game lights after dark

# rows of the sheet: top px, height px, metres covered by the full width, metres covered by the height
ROWS = {
    'timber': (0, 96, 21.36, 4.0), 'shop': (100, 84, 21.36, 3.5), 'tile': (188, 80, 16.0, 3.2),
    'ashlar': (272, 64, 12.8, 1.6), 'rail': (340, 24, 10.0, 1.05), 'rock': (368, 72, 18.0, 2.6),
    'plain': (444, 16, 8.0, 8.0), 'giwa': (464, 44, 12.0, 2.4),
}
BAY = 21.36 / 8


def linear(h, shade=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        c = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        out.append(min(1.0, c * shade))
    return (*out, 1.0)


class Bucket:
    def __init__(self, name, rough, metal, emit=None, power=0.0):
        self.name, self.rough, self.metal, self.emit, self.power = name, rough, metal, emit, power
        self.v, self.f, self.c, self.uv, self.n = [], [], [], [], []

    def poly(self, pts, col, uv, shade=1.0, normals=None):
        """Planar polygon, counter clockwise from outside."""
        k = len(self.v)
        if not normals:
            a, b, c = (np.array(p, float) for p in pts[:3])
            n = np.cross(b - a, c - a)
            normals = [n / (np.linalg.norm(n) or 1)] * len(pts)
        cols = col if isinstance(col, (list, tuple)) else [col] * len(pts)
        sh = shade if isinstance(shade, (list, tuple)) else [shade] * len(pts)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.n += [(x, -z, y) for x, y, z in normals]
        self.f.append(tuple(range(k, k + len(pts))))
        self.c += [linear(h, s) for h, s in zip(cols, sh)]
        self.uv += uv or [(0, 0)] * len(pts)

    def pierce(self, planes, first=0):
        """Cut a convex hole through the faces from number `first` on. planes: (point, normal pointing out of the hole)."""
        old, self.f, k0 = self.f, self.f[:first], len(self.v)
        planes = [(np.array((p[0], -p[2], p[1]), float), np.array((n[0], -n[2], n[1]), float)) for p, n in planes]
        for f in old[first:]:
            row = [np.array((*self.v[i], *self.n[i], *self.c[i], *self.uv[i]), float) for i in f]
            if any(all((q[:3] - p) @ n >= 0 for q in row) for p, n in planes):
                self.f.append(f)
                continue
            nc, rest = len(self.c[f[0]]), row
            for p, n in planes:
                out, inn = [], []
                for a, b in zip(rest, rest[1:] + rest[:1]):
                    da, db = (a[:3] - p) @ n, (b[:3] - p) @ n
                    (out if da > 0 else inn).append(a)
                    if (da > 0) != (db > 0):
                        m = a + (b - a) * (da / (da - db))
                        out.append(m)
                        inn.append(m)
                if len(out) > 2:
                    k = len(self.v)
                    for q in out:
                        self.v.append(tuple(q[:3]))
                        self.n.append(tuple(q[3:6]))
                        self.c.append(tuple(q[6:6 + nc]))
                        self.uv.append(tuple(q[6 + nc:]))
                    self.f.append(tuple(range(k, k + len(out))))
                rest = inn
                if len(rest) < 3:
                    break

    def obj(self, image):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        uv = me.uv_layers.new(name='UVMap') if image else None
        order = []
        for li, loop in enumerate(me.loops):
            vi = loop.vertex_index
            order.append(self.n[vi])
            ca.data[li].color = self.c[vi]
            if uv:
                uv.data[li].uv = self.uv[vi]
        me.normals_split_custom_set(order)
        me.color_attributes.active_color = ca
        m = bpy.data.materials.new(self.name)
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = self.rough
        b.inputs['Metallic'].default_value = self.metal
        if image:
            t = nt.nodes.new('ShaderNodeTexImage')
            t.image = image
            nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if self.emit:
            b.inputs['Emission Color'].default_value = (*self.emit, 1)
            b.inputs['Emission Strength'].default_value = self.power
        me.materials.append(m)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        return o


P = Bucket('Park_Atlas', 0.84, 0.0)
D = Bucket('Park_Paving', 0.9, 0.0)
E = Bucket('Night_Glow_Warm', 0.3, 0.05, (1.0, 0.74, 0.40), 1.6)


# ---------------------------------------------------------------- the sheet
def v_of(row, t):
    """t = 0 foot, 1 top of the row. Half a pixel of margin on both sides."""
    top, h = ROWS[row][:2]
    return 1 - (top + h - 0.6 - t * (h - 1.2)) / 512


def paint_sheet(path):
    rng = np.random.default_rng(79)
    im = Image.new('RGB', (512, 512), (225, 225, 225))
    d = ImageDraw.Draw(im)
    wood, wood2, plaster = (78, 56, 44), (96, 70, 55), (236, 233, 226)
    # half timber: 8 bays of 64 px, windows in the odd ones
    d.rectangle((0, 0, 511, 95), fill=plaster)
    for k in range(8):
        x = k * 64
        if k % 2 == 0:
            d.line((x + 6, 90, x + 32, 50), fill=wood2, width=5)
            d.line((x + 58, 90, x + 32, 50), fill=wood2, width=5)
            d.line((x + 32, 6, x + 32, 50), fill=wood, width=5)
            d.rectangle((x, 46, x + 63, 51), fill=wood)
        else:
            d.rectangle((x + 12, 18, x + 52, 64), fill=wood)
            d.rectangle((x + 16, 22, x + 48, 60), fill=(60, 70, 82))
            d.rectangle((x + 10, 64, x + 54, 68), fill=(208, 200, 188))
            d.rectangle((x, 74, x + 63, 78), fill=wood2)
        d.rectangle((x, 0, x + 4, 95), fill=wood)
    d.rectangle((0, 0, 511, 6), fill=wood)
    d.rectangle((0, 89, 511, 95), fill=wood)
    # shop floor: piers, sign band, glass and a door in every fourth bay
    d.rectangle((0, 100, 511, 183), fill=(214, 206, 192))
    for k in range(8):
        x = k * 64
        d.rectangle((x + 8, 124, x + 56, 176), fill=(98, 62, 50))
        d.rectangle((x + 11, 127, x + 53, 172 if k % 4 != 1 else 176), fill=(58, 68, 80))
        # goods on two shelves in a lit room, seen through the pane
        if k % 4 != 1:
            d.rectangle((x + 11, 127, x + 53, 172), fill=(124, 108, 88))
            d.rectangle((x + 11, 127, x + 53, 131), fill=(164, 146, 112))
            for y in (155, 172):
                for q in range(6):
                    w, h = int(rng.integers(3, 6)), int(rng.integers(5, 12))
                    tone = ((176, 92, 84), (92, 128, 152), (196, 164, 92), (108, 140, 102), (188, 174, 160), (140, 100, 140))[int(rng.integers(0, 6))]
                    d.rectangle((x + 13 + q * 7, y - h, x + 13 + q * 7 + w, y - 1), fill=tone)
                d.line((x + 11, y, x + 53, y), fill=(86, 66, 52), width=1)
        else:
            d.rectangle((x + 11, 127, x + 53, 176), fill=(84, 92, 100))
        d.line((x + 32, 127, x + 32, 172), fill=(98, 62, 50), width=2)
        d.line((x + 11, 140, x + 53, 140), fill=(98, 62, 50), width=2)
        d.rectangle((x, 100, x + 5, 183), fill=(188, 178, 164))
        d.rectangle((x + 8, 107, x + 56, 119), fill=((150, 66, 60), (66, 104, 120), (84, 112, 82), (150, 122, 70))[k % 4])
    d.rectangle((0, 178, 511, 183), fill=(150, 142, 132))
    d.rectangle((0, 100, 511, 104), fill=(120, 86, 68))
    a = np.asarray(im).astype(float)
    # roof tiles: 5 courses of 16 px, 16 px wide, offset, each with its own tone and a dark foot
    for r in range(5):
        for k in range(32):
            xs = (np.arange(k * 16, k * 16 + 16) + (r % 2) * 8) % 512
            y0 = 188 + r * 16
            tone = 222 + rng.uniform(-26, 20)
            g = np.linspace(1.02, 0.94, 16)[:, None] * np.ones((1, 16))
            g[13:, :] *= 0.72
            g[:, 0] *= 0.8
            g[12, (0, 1, 14, 15)] *= 0.8
            a[y0:y0 + 16, xs] = (tone * g)[..., None] * np.array((1, 1, 0.99))
    # ashlar: 4 courses
    for r in range(4):
        x, y0 = 0, 272 + r * 16
        while x < 512:
            w = min(512 - x, int(rng.integers(22, 44)))
            if 512 - x - w < 14:
                w = 512 - x
            a[y0:y0 + 16, x:x + w] = 214 + rng.uniform(-20, 16)
            a[y0:y0 + 16, x] *= 0.80
            x += w
        a[y0] *= 0.78
        a[y0 + 1] *= 1.05
    # balustrade: posts with dark gaps between base and hand rail
    a[340:364] = 218
    for k in range(64):
        x = k * 8
        a[346:359, x:x + 4] = (64, 68, 66)
        a[346:359, x + 4] *= 0.86
    a[345] = 170
    a[359] = 190
    # rock: layered noise with darker joints
    n = np.zeros((72, 512))
    for cells, amp in ((4, 30), (9, 26), (20, 20), (48, 14)):
        g = rng.random((max(2, cells // 3), cells))
        g[:, -1] = g[:, 0]
        n += (np.asarray(Image.fromarray((g * 255).astype('uint8')).resize((512, 72), 3)) / 255 - .5) * amp
    a[368:440] = (196 + n)[..., None] * np.array((1, .985, .96))
    for _ in range(46):
        x, y = rng.integers(0, 512), rng.integers(368, 432)
        for s in range(int(rng.integers(6, 26))):
            yy = min(439, y + s // (1 + s % 3))
            a[yy, (x + s) % 512] *= 0.66
    a[440:464] = 222 + rng.normal(0, 3, (24, 512, 1))
    # Korean roof tiles seen from above: ribs that run down the slope
    x = np.arange(512)
    rib = 0.74 + 0.30 * np.abs(np.sin(np.pi * x / 10.24))
    a[464:508] = (206 * rib)[None, :, None]
    for y in range(464, 508, 6):
        a[y] *= 0.88
    a[508:] = 210
    # gutters repeat the edge of the row above
    for name, (top, h, *_r) in ROWS.items():
        end = top + h
        for y in range(end, min(end + 2, 512)):
            a[y] = a[end - 1]
        for y in range(end + 2, min(end + 4, 512)):
            a[y] = a[min(511, end + 4)]
    a += rng.normal(0, 2.4, a.shape[:2])[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(path, quality=88)


def paint_paving(path):
    """Granite setts, 4 m square: 16 by 32 stones laid in half bond."""
    rng, n = np.random.default_rng(5), 256
    a = np.zeros((n, n))
    for r in range(16):
        for k in range(8):
            xs = (np.arange(k * 32, k * 32 + 32) + (r % 2) * 16) % n
            a[r * 16:r * 16 + 16, xs] = 214 + rng.uniform(-17, 14)
            a[r * 16:r * 16 + 16, xs[0]] = 168
        a[r * 16] = 166
    a += rng.normal(0, 4, a.shape)
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGB').save(path, quality=88)


# ---------------------------------------------------------------- shapes
def turn(pts):
    """Same outline, ordered so that walls face outwards and caps face up."""
    s = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
    return [tuple(p) for p in (pts if s < 0 else pts[::-1])]


def inset(pts, d):
    """Mitred offset of a turned outline. Positive d goes inwards."""
    out, n = [], len(pts)
    for i in range(n):
        (ax, az), (bx, bz), (cx, cz) = pts[i - 1], pts[i], pts[(i + 1) % n]
        u, w = math.hypot(bx - ax, bz - az), math.hypot(cx - bx, cz - bz)
        n0, n1 = (-(bz - az) / u, (bx - ax) / u), (-(cz - bz) / w, (cx - bx) / w)
        k = max(0.45, 1 + n0[0] * n1[0] + n0[1] * n1[1])
        out.append((bx - d * (n0[0] + n1[0]) / k, bz - d * (n0[1] + n1[1]) / k))
    return out


class Moving:
    """Parts of a ride that move. They are drawn round the origin and go to a file of their own (public/rides)."""
    parts = []

    def __init__(self, name, x, y, z, **more):
        self.bucket = Bucket(name, .7, 0)
        self.info = {'name': name, 'at': [round(v, 3) for v in (x, y, z)], **more}

    def __enter__(self):
        global P
        self.still, P = P, self.bucket
        self.parts.append(self)

    def __exit__(self, *a):
        global P
        P = self.still


class Face:
    """Wall frame: s along it (left to right seen from outside), y up, d outward."""

    def __init__(self, p0, p1):
        (ax, az), (bx, bz) = p0, p1
        self.L = math.hypot(bx - ax, bz - az)
        self.o, self.t = p0, ((bx - ax) / self.L, (bz - az) / self.L)
        self.n = (-self.t[1], self.t[0])

    def at(self, s, y, d=0.0):
        return (self.o[0] + self.t[0] * s + self.n[0] * d, y, self.o[1] + self.t[1] * s + self.n[1] * d)


def faces(pts):
    return [Face(a, b) for a, b in zip(pts, pts[1:] + pts[:1])]


def rect(cx, cz, ang, L, W):
    """Oriented rectangle, long side along ang (radians from east towards south)."""
    c, s = math.cos(ang), math.sin(ang)
    return turn([(cx + c * u - s * v, cz + s * u + c * v) for u, v in ((-L / 2, W / 2), (L / 2, W / 2), (L / 2, -W / 2), (-L / 2, -W / 2))])


def sheet_uv(row, corners):
    """corners: (metres along, 0..1 up the row)."""
    return [(s / ROWS[row][2], v_of(row, t)) for s, t in corners]


def quad(row, p0, p1, p2, p3, col, width, shade=1.0, normals=None, s0=0.0, v0=0.0, v1=1.0):
    P.poly((p0, p1, p2, p3), col, sheet_uv(row, ((s0, v0), (s0 + width, v0), (s0 + width, v1), (s0, v1))), shade, normals)


def cap(pts, y, col, b=None, shade=1.0, down=False):
    q = [(x, y, z) for x, z in pts]
    ns = [(0, -1 if down else 1, 0)] * len(q)
    if down:
        q = q[::-1]
    if b is D:
        D.poly(q, col, [(x / 4, z / 4) for x, _, z in q], shade, ns)
    else:
        P.poly(q, col, [(0, v_of('plain', .5))] * len(q), shade, ns)


def wall(f, s0, s1, y0, y1, row, col, d=0.0, shade=1.0, stretch=True):
    """One storey of a wall. Bays of the timber and shop rows are fitted to the length."""
    L = s1 - s0
    w = L
    if row in ('timber', 'shop'):
        w = max(1, round(L / BAY)) * BAY
    a = f.at
    if row == 'ashlar' and stretch:      # repeat the row in courses of up to 3.2 m
        n = max(1, round((y1 - y0) / 3.0))
        for i in range(n):
            u, v = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
            quad(row, a(s0, u, d), a(s1, u, d), a(s1, v, d), a(s0, v, d), col, w, [shade * (.93 if i == 0 else 1)] * 2 + [shade] * 2, s0=i * 3.7)
        return
    quad(row, a(s0, y0, d), a(s1, y0, d), a(s1, y1, d), a(s0, y1, d), col, w, shade)
    if row not in ('timber', 'shop'):
        return
    n, h = round(w / BAY), y1 - y0
    if row == 'shop':
        m = max(1, round(L / 5.5))
        shops.extend([round(v, 2) for v in (*f.at(s0 + L * (k + .5) / m, y0)[::2], y0, *f.n)] for k in range(m))
    for k in range(n):
        if row == 'timber' and k % 2 == 0:
            continue
        x = s0 + L * (k + .5) / n
        hw = L / n * (.23 if row == 'timber' else .32)
        lo, hi = (.375, .765) if row == 'timber' else (.53, .67)  # over a shop only the band above the goods glows
        g = RND.uniform(.75, 1.2)
        E.poly((a(x - hw, y0 + h * lo, d + .05), a(x + hw, y0 + h * lo, d + .05), a(x + hw, y0 + h * hi, d + .05), a(x - hw, y0 + h * hi, d + .05)), GLASS, None, g)


def body(pts, y, floors):
    """Walls of a house. floors: (row, height, colour)."""
    for row, h, col in floors:
        for f in faces(pts):
            wall(f, 0, f.L, y, y + h, row, col)
        y += h
    return y


def box(cx, cz, ang, L, W, y0, y1, col, row='plain', top=True, shade=1.0, bottom=False):
    r = rect(cx, cz, ang, L, W)
    for f in faces(r):
        if row == 'plain':
            quad(row, f.at(0, y0), f.at(f.L, y0), f.at(f.L, y1), f.at(0, y1), col, .4, [shade * .9] * 2 + [shade] * 2, v0=.4, v1=.6)
        else:
            wall(f, 0, f.L, y0, y1, row, col, 0, shade)
    if top:
        cap(r, y1, col, shade=shade * 1.04)
    if bottom:
        cap(r, y0, col, shade=shade * .6, down=True)


def lathe(cx, cz, prof, col, n, row='plain', shade=1.0, phase=0.0, smooth=True, b=None):
    """Turned body. prof: (radius, y) from the foot up. col: one, or one per profile point."""
    m = len(prof)
    cols = col if isinstance(col, (list, tuple)) else [col] * m
    for i in range(m - 1):
        (r0, y0), (r1, y1) = prof[i], prof[i + 1]
        d = math.hypot(r1 - r0, y1 - y0) or 1
        nr, ny = (y1 - y0) / d, (r0 - r1) / d
        rep = TAU * max(r0, r1) / ROWS[row][2]
        rep = max(1, round(rep * 16)) / 16 if row != 'plain' else .05
        for k in range(n):
            a0, a1 = phase + TAU * k / n, phase + TAU * (k + 1) / n
            pt = lambda t, r, y: (cx + math.sin(t) * r, y, cz + math.cos(t) * r)
            nm = lambda t: (math.sin(t) * nr, ny, math.cos(t) * nr)
            ns = [nm(a0), nm(a1), nm(a1), nm(a0)] if smooth else [nm((a0 + a1) / 2)] * 4
            pts = [pt(a0, r0, y0), pt(a1, r0, y0), pt(a1, r1, y1), pt(a0, r1, y1)]
            u0, u1 = k / n * rep, (k + 1) / n * rep
            lo, hi = (.5, .5) if row == 'plain' else (0, 1)
            uv = [(u0, v_of(row, lo)), (u1, v_of(row, lo)), (u1, v_of(row, hi)), (u0, v_of(row, hi))]
            cc = [cols[i], cols[i], cols[i + 1], cols[i + 1]]
            if r1 < .01:
                pts, uv, cc, ns = pts[:3], [uv[0], uv[1], ((u0 + u1) / 2, uv[2][1])], cc[:3], [ns[0], ns[1], nm((a0 + a1) / 2)]
            elif r0 < .01:
                pts, uv, cc, ns = pts[1:], uv[1:], cc[1:], ns[1:]
            (b or P).poly(pts, cc, uv if not b else None, shade, ns)


def beam(p0, p1, w, h, col, shade=1.0, ends=False):
    """Square bar between two points."""
    a, b = np.array(p0, float), np.array(p1, float)
    t = (b - a) / (np.linalg.norm(b - a) or 1)
    side = np.cross((0, 1, 0), t)
    side = np.array((1, 0, 0)) if np.linalg.norm(side) < .02 else side / np.linalg.norm(side)
    up = np.cross(t, side)
    c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ring = [[p + side * u * w / 2 + up * v * h / 2 for u, v in c] for p in (a, b)]
    uv = [(0, v_of('plain', .5))] * 4
    for i in range(4):
        j = (i + 1) % 4
        k = (.7, .92, 1.06, .92)[i]
        P.poly([ring[0][j], ring[0][i], ring[1][i], ring[1][j]], col, uv, shade * k)
    if ends:
        P.poly([ring[0][i] for i in (0, 1, 2, 3)], col, uv, shade)
        P.poly([ring[1][i] for i in (3, 2, 1, 0)], col, uv, shade)


def finial(x, z, y, h, col=GOLD):
    lathe(x, z, [(.10, y - .2), (.20, y + h * .25), (.05, y + h * .5), (0, y + h)], col, 4)


def spire(x, z, r, y, h, col, n=8, phase=0.0, tip=1.1, flare=True):
    """Pointed roof with a slight bell at the foot, closed underneath."""
    prof = [(r * 1.14, y), (r * .72, y + h * .27), (0, y + h)] if flare else [(r * 1.1, y), (0, y + h)]
    lathe(x, z, prof, [col, col, col], n, 'tile', phase=phase, smooth=n > 6)
    lathe(x, z, [(r * .9, y - .02), (r * 1.14, y)], STONE, n, phase=phase, shade=.6)
    if tip:
        finial(x, z, y + h - .1, tip)


def turret(x, z, r, y0, y1, h, wallc, roofc, n=10, row='ashlar', windows=3):
    """Round tower with a corbelled crown and a pointed roof."""
    k = max(1, round((y1 - y0) / 3.6))
    lathe(x, z, [(r, y0 + (y1 - y0) * i / k) for i in range(k + 1)], wallc, n, row)
    lathe(x, z, [(r, y1 - .7), (r * 1.16, y1 - .25), (r * 1.16, y1)], STONE_LIGHT, n)
    spire(x, z, r * 1.08, y1, h, roofc, n)
    for i in range(windows):
        a = TAU * i / max(1, windows) + .4
        pane(x, z, r, a, y1 - 2.4, .5, 1.1)


def pane(x, z, r, a, y, w, h):
    n, t = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))
    p = lambda s, v: (x + n[0] * (r + .06) + t[0] * s, y + v, z + n[1] * (r + .06) + t[1] * s)
    E.poly((p(-w / 2, 0), p(w / 2, 0), p(w / 2, h * .7), p(0, h), p(-w / 2, h * .7)), GLASS, None)


def gable(cx, cz, ang, L, W, y, h, col, over=.45, hip=0.0, wallc=None, row='tile', shade=1.0):
    """Pitched roof over an oriented rectangle, ridge along ang. hip > 0 slopes the ends too."""
    c, s = math.cos(ang), math.sin(ang)
    q = lambda u, v, yy: (cx + c * u - s * v, yy, cz + s * u + c * v)
    l, w, drop = L / 2 + (over if not hip else over), W / 2 + over, over * h / (W / 2)
    rl = max(.05, l - hip)
    slant = math.hypot(w, h + drop)
    e, r = y - drop, y + h
    for sg in (1, -1):
        a, b = q(-l * sg, w * sg, e), q(l * sg, w * sg, e)
        c1, d1 = q(rl * sg, 0, r), q(-rl * sg, 0, r)
        n = 2 if slant > 5.2 and row == 'tile' else 1
        lerp = lambda p0, p1, t: tuple(i + (j - i) * t for i, j in zip(p0, p1))
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            quad(row, lerp(a, d1, t0), lerp(b, c1, t0), lerp(b, c1, t1), lerp(a, d1, t1), col, 2 * l, [shade * (.94 + .06 * t0)] * 2 + [shade * (.94 + .1 * t1)] * 2, s0=i * 3)
        if hip:
            p = [q(l * sg, w * sg, e), q(l * sg, -w * sg, e), q(rl * sg, 0, r)]
            P.poly(p, col, sheet_uv(row, ((0, 0), (2 * w, 0), (w, 1))), shade * .97)
        elif wallc is not None:
            g = [q(L / 2 * sg, W / 2 * sg, y - .02), q(L / 2 * sg, -W / 2 * sg, y - .02), q(L / 2 * sg, 0, y + h - .05)]
            P.poly(g, wallc, sheet_uv('timber', ((21.36 * .25, .45), (21.36 * .25, .45), (21.36 * .25, .46))), 1.0)
            for v in (.5, -.5):         # barge boards
                beam(q((L / 2 + .1) * sg, W * v * 1.02, y - .02), q((L / 2 + .1) * sg, 0, y + h + .02), .12, .26, 0x5c4638)
    # soffit
    P.poly([q(-l, -w, e), q(l, -w, e), q(l, w, e), q(-l, w, e)], STONE, [(0, v_of('plain', .5))] * 4, .55, [(0, -1, 0)] * 4)


def mansard(pts, y, d, h, col, over=.45, flat=LEAD):
    out, inn = inset(pts, -over), inset(pts, d)
    for f, (a, b) in zip(faces(out), zip(inn, inn[1:] + inn[:1])):
        A, B = f.at(0, y - .25), f.at(f.L, y - .25)
        C, Dd = (b[0], y + h, b[1]), (a[0], y + h, a[1])
        skew = [f.t[0] * (p[0] - f.o[0]) + f.t[1] * (p[2] - f.o[1]) for p in (A, B, C, Dd)]
        M, N = [tuple((i + j) / 2 for i, j in zip(u, v)) for u, v in ((B, C), (A, Dd))]
        ms = [(skew[1] + skew[2]) / 2, (skew[0] + skew[3]) / 2]
        P.poly((A, B, M, N), col, sheet_uv('tile', ((skew[0], 0), (skew[1], 0), (ms[0], 1), (ms[1], 1))), .97)
        P.poly((N, M, C, Dd), col, sheet_uv('tile', ((ms[1], 0), (ms[0], 0), (skew[2], 1), (skew[3], 1))), 1.03)
    cap(inn, y + h, flat)
    cap(out, y - .25, STONE, shade=.5, down=True)


def wing(f, s, w, proud, deep, y, floors, h, roofc, wallc=CREAM):
    """Gabled bay that stands in front of a long wall and runs its roof back into the main one."""
    cx, _, cz = f.at(s, 0, (proud - deep) / 2)
    ang = math.atan2(f.n[1], f.n[0])
    r = rect(cx, cz, ang, proud + deep, w)
    top = body(r, y, floors)
    gable(cx, cz, ang, proud + deep, w, top, h, roofc, wallc=wallc)
    x, _, z = f.at(s, 0, proud)
    n = (f.n[0], 0, f.n[1])
    a = f.at
    E.poly((a(s - .5, top + .5, proud + .05), a(s + .5, top + .5, proud + .05), a(s + .5, top + 1.5, proud + .05), a(s, top + 1.9, proud + .05), a(s - .5, top + 1.5, proud + .05)), GLASS, None)


def dormer(f, s, y, back, col, wallc=WHITE, w=1.7):
    """Small window house on a roof slope. back: how far its foot lies behind the wall."""
    a = lambda u, v, d: f.at(s + u, y + v, -back + d)
    hw = w / 2
    P.poly((a(-hw, 0, 0), a(hw, 0, 0), a(hw, 1.3, 0), a(0, 2.2, 0), a(-hw, 1.3, 0)), wallc, [(0, v_of('plain', .5))] * 5)
    E.poly((a(-.45, .3, .05), a(.45, .3, .05), a(.45, 1.35, .05), a(-.45, 1.35, .05)), GLASS, None)
    for sg in (1, -1):
        side = [a(hw * sg, 0, 0), a(hw * sg, 1.3, -1.9), a(hw * sg, 1.3, 0)]
        roof = [a((hw + .2) * sg, 1.15, .25), a((hw + .2) * sg, 1.15, -2.4), a(0, 2.35, -2.4), a(0, 2.35, .25)]
        P.poly(side if sg > 0 else side[::-1], wallc, [(0, v_of('plain', .5))] * 3, .9)
        uv = sheet_uv('tile', ((0, 0), (2.6, 0), (2.6, .6), (0, .6)))
        P.poly(roof if sg > 0 else roof[::-1], col, uv if sg > 0 else uv[::-1])


def chimney(x, z, y0, y1, ang=0.0, col=PINKSTONE):
    box(x, z, ang, 1.1, .8, y0, y1, col, 'ashlar')
    for k in (-.25, .25):
        lathe(x + k * math.cos(ang), z + k * math.sin(ang), [(.16, y1), (.12, y1 + .6)], TERRA, 5)


def awning(f, s0, s1, y, col, d=.05):
    a = f.at
    quad('plain', a(s0, y - .7, d + 1.3), a(s1, y - .7, d + 1.3), a(s1, y, d), a(s0, y, d), col, .3, 1.05)


def merlons(pts, y, col, pitch=1.7, h=.9):
    for f in faces(pts):
        n = max(1, round(f.L / pitch))
        for k in range(n):
            x, _, z = f.at(f.L * (k + .5) / n, 0, -.25)
            box(x, z, math.atan2(f.t[1], f.t[0]), f.L / n * .55, .5, y, y + h, col)


def smooth_path(pts, step, closed=False):
    """Catmull-Rom through the points, resampled at about step metres."""
    out, n = [], len(pts)
    for i in range(n if closed else n - 1):
        p = [np.array(pts[(i + k) % n] if closed else pts[min(n - 1, max(0, i + k))], float) for k in (-1, 0, 1, 2)]
        m = max(1, round(np.linalg.norm(p[2] - p[1]) / step))
        for j in range(m):
            t = j / m
            out.append(.5 * (2 * p[1] + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3))
    if not closed:
        out.append(np.array(pts[-1], float))
    return out


# ---------------------------------------------------------------- ground
RING = [tuple(p) for p in DATA['shore']]           # promenade edge: the first MOAT points face the inner water
MOAT = 35
TAIL = [(101, -6), (90, -16), (80, -28), (76, -43), (66, -58)]
CASTLE = [tuple(p) for p in DATA['castleIsland']]
POND = [tuple(p) for p in DATA['pond']]
plat, coll, trees = [], [], []
lamps, shops = [], []     # for the light on the ground after dark: x, z and foot of lamp posts, and of shop windows with the way they face


def flat(pts, h):
    plat.append({'pts': [[round(x, 2), round(z, 2)] for x, z in pts], 'h': round(h, 2)})


def ramp(pts, p, q):
    """Walkable plane through height p[2] at (p[0], p[1]) and q[2] at q, level across."""
    dx, dz, dh = q[0] - p[0], q[1] - p[1], q[2] - p[2]
    k = dh / (dx * dx + dz * dz)
    plat.append({'pts': [[round(x, 2), round(z, 2)] for x, z in pts],
                 'slope': [round(p[2], 3), round(k * dz, 5), round(-p[1], 2), round(k * dx, 5), round(-p[0], 2)]})


def solid(pts, h, low=None):
    c = {'pts': [[round(x, 2), round(z, 2)] for x, z in pts], 'h': round(h, 2)}
    if low is not None:
        c['low'] = round(low, 2)
    coll.append(c)


def parapet(a, b, y0, y1, col=STONE_LIGHT, post=True):
    """Stone balustrade between two points, both sides and the coping."""
    f = Face(a, b)
    if f.L < .4:
        return
    p = lambda s, h, d: f.at(s, (y0 if s == 0 else y1) + h, d)
    for sg in (1, -1):
        q = [p(0, 0, .14 * sg), p(f.L, 0, .14 * sg), p(f.L, 1.05, .14 * sg), p(0, 1.05, .14 * sg)]
        uv = sheet_uv('rail', ((0, 0), (f.L, 0), (f.L, 1), (0, 1)))
        P.poly(q if sg > 0 else q[::-1], col, uv if sg > 0 else uv[::-1])
    P.poly([p(0, 1.05, .16), p(f.L, 1.05, .16), p(f.L, 1.05, -.16), p(0, 1.05, -.16)], col, [(0, v_of('plain', .5))] * 4, 1.05)
    if post:
        box(a[0], a[1], math.atan2(f.t[1], f.t[0]), .42, .42, y0, y0 + 1.3, col)


def ground():
    land = turn(RING + TAIL)
    edge = {}
    for i, p in enumerate(RING + TAIL):
        edge[tuple(p)] = i
    cap(land, G, 0xaca49a, D)
    flat(land, G)
    out = inset(land, -5.0)
    n = len(land)
    for i, f in enumerate(faces(land)):
        a, b = land[i], land[(i + 1) % n]
        ia, ib = edge[a], edge[b]
        lo = min(ia, ib)
        inner = lo < MOAT and max(ia, ib) <= MOAT
        quay = lo >= len(RING) - 1 or {ia, ib} == {0, n - 1}
        if inner or quay:
            wall(f, 0, f.L, BED, G - .12, 'ashlar', STONE)
        else:
            c, d = out[i], out[(i + 1) % n]
            q = [(c[0], BED + 1.0, c[1]), (d[0], BED + 1.0, d[1]), (b[0], G - .1, b[1]), (a[0], G - .1, a[1])]
            quad('rock', *q, 0x77704c, f.L, [.75, .75, 1.0, 1.0])
            m = f.at(0, 0, 0)
            ramp([c, d, b, a], (m[0], m[2], G - .1), (*[v for k, v in enumerate(f.at(0, 0, 5.0)) if k != 1], BED + 1.0))
        # kerb and balustrade, open where a bridge lands
        quad('plain', f.at(0, G - .12, .12), f.at(f.L, G - .12, .12), f.at(f.L, G + .1, .12), f.at(0, G + .1, .12), STONE_LIGHT, .3)
        if not any(math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z) < 3.4 for x, z in GATES):
            m = max(1, round(f.L / 5.5))
            for k in range(m):
                u, w = [f.at(f.L * t / m, 0, -.2) for t in (k, k + 1)]
                parapet((u[0], u[2]), (w[0], w[2]), G, G)
    isle = turn(CASTLE)
    cap(isle, G, 0xa7a09a, D)
    flat(isle, G)
    for f in faces(isle):
        wall(f, 0, f.L, BED, G - .12, 'ashlar', 0x9aa0a4)
        mid = f.at(f.L / 2, 0)
        if any(math.hypot(mid[0] - x, mid[2] - z) < 3.4 for x, z in GATES):
            continue
        u, w = f.at(0, 0, -.2), f.at(f.L, 0, -.2)
        parapet((u[0], u[2]), (w[0], w[2]), G, G)
    # painted floors: teal court around the swing, brick court by the drop tower, dark lane in the west
    disc = lambda x, z, r, n=20: turn([(x + r * math.cos(TAU * k / n), z + r * math.sin(TAU * k / n)) for k in range(n)])
    cap(turn([(31, -27), (52, -27), (57, -14), (50, -4), (52, 14), (34, 13), (24, -2), (28, -18)]), G + .02, 0x5f9d92, D)
    cap(disc(43.7, -14.9, 9.2), G + .04, 0x9c7a68, D)
    cap(turn([(50, 16), (71, 18), (70, 30), (60, 30), (57, 44), (50, 44), (52, 30)]), G + .02, 0xa67c6c, D)
    cap(turn([(-20, 58), (-8, 62), (14, 69), (12, 92), (-4, 92), (-15, 92), (-20, 80), (-12, 72)]), G + .02, 0x77797a, D)
    cap(disc(57.55, 51.2, 8.4), G + .04, 0x7a5f56, D)
    cap(disc(-13.7, 100.1, 9), G + .04, 0x3e7a68, D)


# where bridges meet the promenade: no balustrade there
GATES = [(22.7, -36.9), (-57.7, 12.7), (17.3, 9.0), (17.4, 4.4), (30.2, 19.6), (35.9, 17.6), (18.1, 51.6), (21.9, 57.0),
         (-16.9, 47.0), (-11.6, 43.0), (-1.8, 13.8), (2.4, 11.5), (-5.9, 16.0), (101, -6)]


def small_bridges():
    for (ax, az), (bx, bz), w in (((17.25, 9.6), (17.4, 3.4), 4), ((29.4, 19.9), (36.8, 17.3), 4), ((17.6, 50.8), (22.4, 57.7), 4), ((-10.9, 42.5), (-17.7, 47.6), 4)):
        f = Face((ax, az), (bx, bz))
        r = turn([f.at(0, 0, w / 2)[::2], f.at(f.L, 0, w / 2)[::2], f.at(f.L, 0, -w / 2)[::2], f.at(0, 0, -w / 2)[::2]])
        cap(r, G + .06, 0xa39a90, D)
        flat(r, G + .06)
        for sg in (1, -1):
            p = [f.at(f.L * k / 6, 0, sg * w / 2) for k in range(7)]
            for k in range(6):          # arched side
                lo = [G - .3 - 1.5 * abs(2 * t / 6 - 1) ** 2.5 for t in (k, k + 1)]
                q = [(p[k][0], lo[0], p[k][2]), (p[k + 1][0], lo[1], p[k + 1][2]), (p[k + 1][0], G + .06, p[k + 1][2]), (p[k][0], G + .06, p[k][2])]
                P.poly(q if sg > 0 else q[::-1], STONE_LIGHT, [(0, v_of('plain', .5))] * 4)
            u, v = p[0], p[-1]
            parapet((u[0], u[2]), (v[0], v[2]), G + .06, G + .06, 0xb9c6cc)
    # the two park bridges from the lake promenade
    for (ax, az, ah), (bx, bz) in (((*DATA['parkBridges'][0][0], DATA['bankLevels'][0]), (23.3, -35.7)), ((*DATA['parkBridges'][1][0], DATA['bankLevels'][1]), (-57.0, 13.8))):
        f, w, m = Face((ax, az), (bx, bz)), 4.0, 8
        hs = [ah + (G - ah) * k / m + 1.5 * (1 - (2 * k / m - 1) ** 2) for k in range(m + 1)]
        for k in range(m):
            s0, s1 = f.L * k / m, f.L * (k + 1) / m
            q = [f.at(s0, hs[k], w / 2), f.at(s1, hs[k + 1], w / 2), f.at(s1, hs[k + 1], -w / 2), f.at(s0, hs[k], -w / 2)]
            D.poly(q, 0xb98a5e, [(x / 4, z / 4) for x, _, z in q])
            a, b = f.at(s0, 0), f.at(s1, 0)
            ramp([(p[0], p[2]) for p in q], (a[0], a[2], hs[k]), (b[0], b[2], hs[k + 1]))
            for sg in (1, -1):
                lo = [min(h - .5, G - .6 - 2.4 * abs(2 * t / m - 1) ** 2.2) for h, t in ((hs[k], k), (hs[k + 1], k + 1))]
                e = [f.at(s0, lo[0], sg * w / 2), f.at(s1, lo[1], sg * w / 2), f.at(s1, hs[k + 1], sg * w / 2), f.at(s0, hs[k], sg * w / 2)]
                P.poly(e if sg > 0 else e[::-1], 0xc8b292, [(0, v_of('plain', .5))] * 4)
                parapet((e[0][0], e[0][2]), (e[1][0], e[1][2]), hs[k], hs[k + 1], 0xcdb898)
            under = [f.at(s0, lo[0], -w / 2), f.at(s1, lo[1], -w / 2), f.at(s1, lo[1], w / 2), f.at(s0, lo[0], w / 2)]
            P.poly(under, STONE, [(0, v_of('plain', .5))] * 4, .5)
    # boat landing in the east
    f = Face((100, -5), (124, -20))
    r = turn([f.at(-1.5, 0, 2)[::2], f.at(f.L, 0, 2)[::2], f.at(f.L, 0, -2)[::2], f.at(-1.5, 0, -2)[::2]])
    cap(r, G - .6, 0x5d5a55, D)
    flat(r, G - .6)
    for g in faces(r):
        quad('plain', g.at(0, BED), g.at(g.L, BED), g.at(g.L, G - .6), g.at(0, G - .6), 0x6d6a66, .3)
    for s, d in ((12, 4.0), (21, 4.0)):
        x, _, z = f.at(s, 0, d)
        a = math.atan2(f.t[1], f.t[0])
        box(x, z, a, 7.2, 2.4, LAKE - .3, LAKE + .75, 0xd4d3cd)
        box(x - .4 * f.t[0], z - .4 * f.t[1], a, 4.4, 2.0, LAKE + .75, LAKE + 1.5, GLASS, top=False)
        box(x - .4 * f.t[0], z - .4 * f.t[1], a, 5.0, 2.3, LAKE + 1.5, LAKE + 1.65, TRACK_HI, bottom=True)


# deck of the main bridge: even fall from the indoor park to the castle island
Z0, H0, Z1 = -131.0, 9.4, 13.6
deck_y = lambda z: H0 + (G - H0) * min(1, max(0, (z - Z0) / (Z1 - Z0)))


def main_bridge():
    deck = turn([tuple(p) for p in DATA['bridgeDeck']])
    D.poly([(x, deck_y(z), z) for x, z in deck], 0xa8b3a8, [(x / 4, z / 4) for x, z in deck], 1.0, [(0, 1, 0)] * len(deck))
    P.poly([(x, deck_y(z) - .9, z) for x, z in deck[::-1]], STONE, [(0, v_of('plain', .5))] * len(deck), .5, [(0, -1, 0)] * len(deck))
    k = (G - H0) / (Z1 - Z0)
    # the floor runs half a metre in under the promenade, so that no gap is left at the seam
    plat.append({'pts': [[round(x + (.25 if z > 11 else 0), 2), round(z + (.45 if z > 11 else 0), 2)] for x, z in deck],
                 'slope': [H0, round(k, 6), -Z0, 0, 0]})
    line = DATA['bridgeLine']
    for f in faces(deck):
        a, b = f.at(0, 0), f.at(f.L, 0)
        y0, y1 = deck_y(a[2]), deck_y(b[2])
        end = (a[2] < -129 and b[2] < -129) or (a[2] > 11 and b[2] > 11)
        quad('plain', (a[0], y0 - .9, a[2]), (b[0], y1 - .9, b[2]), (b[0], y1 + .08, b[2]), (a[0], y0 + .08, a[2]), STONE_LIGHT, .3, [.8, .8, 1, 1])
        if end:
            continue
        m = max(1, round(f.L / 7))
        for i in range(m):
            u, w = f.at(f.L * i / m, 0, -.2), f.at(f.L * (i + 1) / m, 0, -.2)
            parapet((u[0], u[2]), (w[0], w[2]), deck_y(u[2]), deck_y(w[2]), WHITE)
    # piers with shallow arches over the inner water and the promenade
    for t in (.40, .56, .70, .86):
        z = Z0 + (Z1 - Z0) * t
        for p, q in zip(line, line[1:]):
            if p[1] <= z <= q[1]:
                x = p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])
                a = math.atan2(q[1] - p[1], q[0] - p[0])
        top = deck_y(z) - .9
        box(x, z, a, 1.6, 7.4, BED - 1, top, STONE_LIGHT, 'ashlar', top=False)
        for sg in (1, -1):
            c, s = math.cos(a), math.sin(a)
            n = (-s, c)
            for e in (3.6, -3.6):
                pr = [(.8, top - 2.2), (1.6, top - 1.1), (3.4, top - .35), (6.5, top)]
                for (d0, h0), (d1, h1) in zip(pr, pr[1:]):
                    A = [(x + c * d * sg + n[0] * e, h, z + s * d * sg + n[1] * e) for d, h in ((d0, h0), (d1, h1), (d1, top), (d0, top))]
                    flip = (sg > 0) == (e > 0)
                    P.poly(A if flip else A[::-1], STONE_LIGHT, [(0, v_of('plain', .5))] * 4, .95)
    # four gate towers on the widened part
    for x, z in DATA['bridgeTowers']:
        y = deck_y(z)
        lathe(x, z, [(1.3, BED - 1), (1.35, y - 1.2), (2.05, y + .1), (2.05, y + 1.1), (1.9, y + 1.1)], STONE_LIGHT, 12)
        turret(x, z, 1.35, y, y + 5.6, 4.6, CREAM, SKY, 10, windows=4)
        solid([(x - 1.4, z - 1.4), (x + 1.4, z - 1.4), (x + 1.4, z + 1.4), (x - 1.4, z + 1.4)], y + 5.6, y)
    # upper gallery between the northern pair
    (ax, az), (bx, bz) = DATA['bridgeTowers'][0], DATA['bridgeTowers'][1]
    y = deck_y(az) + 4.0
    f = Face((ax, az), (bx, bz))
    a = math.atan2(f.t[1], f.t[0])
    box((ax + bx) / 2, (az + bz) / 2, a, f.L - 2.2, 2.4, y, y + .5, STONE_LIGHT, bottom=True)
    for d in (1.1, -1.1):
        u, w = f.at(1.2, 0, d), f.at(f.L - 1.2, 0, d)
        parapet((u[0], u[2]), (w[0], w[2]), y + .5, y + .5, WHITE, False)
    # the glass tunnel over the road belongs to the indoor park (scripts/gen-lotte-adventure.mjs)
    # a strip just under the pavement, too low to touch anyone: no street lamp is set where its pole would come up through the deck
    c = Face((-74.0, -107.0), (-57.4, -113.8))
    solid([(p[0], p[2]) for p in (c.at(0, 0, .5), c.at(c.L, 0, .5), c.at(c.L, 0, -.5), c.at(0, 0, -.5))], 2.9)
    # banners on lamp posts along the deck
    for i in range(3, 11):
        z = Z0 + (Z1 - Z0) * (.36 + .058 * i)
        for u, w in zip(line, line[1:]):
            if u[1] <= z <= w[1]:
                c = Face(tuple(u), tuple(w))
                s = (z - u[1]) / c.t[1]
                for d in (3.2, -3.2):
                    x, _, zz = c.at(s, 0, d)
                    if math.hypot(x + 35.6, zz + 31.8) < 15:
                        continue
                    lamp(x, zz, deck_y(zz), banner=c)


def lamp(x, z, y=G, banner=None):
    """Black lamp post with a ring of round lights."""
    lamps.append([round(x, 1), round(z, 1), round(y, 1)])
    lathe(x, z, [(.13, y), (.05, y + 3.5)], IRON, 3)
    a = x * .7 + z * .3
    u, v = math.sin(a) * .45, math.cos(a) * .45
    beam((x - u, y + 3.1, z - v), (x + u, y + 3.1, z + v), .06, .06, IRON)
    for i, j, h in ((x - u, z - v, 3.12), (x + u, z + v, 3.12), (x, z, 3.5)):
        lathe(i, j, [(0, y + h), (.19, y + h + .2), (0, y + h + .4)], LAMP, 4, b=E)
    if banner:
        b = banner.n
        q = [(x + b[0] * .1, y + 2.7, z + b[1] * .1), (x + b[0] * .85, y + 2.7, z + b[1] * .85), (x + b[0] * .48, y + 1.3, z + b[1] * .48)]
        P.poly(q, 0x3f86c4, [(0, v_of('plain', .5))] * 3)


def monorail():
    pts, path = DATA['monorail'], []
    # both ends run on into the indoor park, above the glass tunnel over the road
    into = lambda a, b: (a[0] + (a[0] - b[0]) * 6 / math.dist(a, b), a[1] + (a[1] - b[1]) * 6 / math.dist(a, b))
    pts = [into(pts[0], pts[1]), *pts, into(pts[-1], pts[-2])]
    for x, z in pts:
        t = min(1, max(0, (z + 106) / 88))
        path.append((x, 16.6 + (9.6 - 16.6) * t, z))
    path = smooth_path(path, 4.0)
    boats = atlantis_way.way()['p']
    for i, (a, b) in enumerate(zip(path, path[1:])):
        beam(a, b, .8, .8, RAIL)
        beam(a + (0, .45, 0), b + (0, .45, 0), 1.35, .16, RAIL_HI)
        # the posts keep clear of the water ride
        a = next((q for q in (a + (b - a) * k for k in (0, .5, 1, -.5, -1, 1.5)) if np.hypot(boats[:, 0] - q[0], boats[:, 2] - q[2]).min() > 2.2), None) if i % 4 == 3 else None
        if a is not None and a[2] > -72 and not any(pip((a[0], a[2]), q) for q in SOLIDS):
            lathe(a[0], a[2], [(.42, BED), (.36, a[1] - .35)], STEEL, 7)
            beam((a[0] - .8, a[1] - .5, a[2]), (a[0] + .8, a[1] - .5, a[2]), .5, .4, STEEL)
    Path('public/rides/rail-way.js').write_text(
        '// Written by scripts/blender/gen_a79_magic_island.py: the top of the monorail beam from end to end, x, y, z in metres of the island (outline: OpenStreetMap, heights: estimate).\n'
        'export const RAIL = ' + json.dumps([[round(float(v), 2) for v in (q[0], q[1] + .53, q[2])] for q in path], separators=(',', ':')) + ';\n')
    # openings in the wall of the indoor park (outline in gen-lotte-adventure.mjs). They stand still, but belong to the moving mesh: it shows
    # one side only, so whoever waits in the train looks out through them
    f = Face((-77.2, -129.7), (-46.7, -139.2))
    with Moving('gates', 0, 0, 0):
        for a, b in ((path[0], path[2]), (path[-1], path[-3])):
            d0, d1 = (sum((q[k] - o) * m for k, o, m in ((0, f.o[0], f.n[0]), (2, f.o[1], f.n[1]))) for q in (a, b))
            c = a + (b - a) * (d0 / (d0 - d1))
            s = min(f.L - 1.5, max(1.25, (c[0] - f.o[0]) * f.t[0] + (c[2] - f.o[1]) * f.t[1]))
            P.poly([f.at(s + u, c[1] + v, .16) for u, v in ((-1.25, -.9), (1.25, -.9), (1.25, 3.3), (-1.25, 3.3))], 0x0b0c0f, [(0, v_of('plain', .5))] * 4)
            for u in (-1.25, 1.25):
                beam(f.at(s + u, c[1] - .9, .3), f.at(s + u, c[1] + 3.3, .3), .22, .4, STEEL_DARK, ends=True)
            beam(f.at(s - 1.36, c[1] + 3.4, .45), f.at(s + 1.36, c[1] + 3.4, .45), .8, .24, STEEL_DARK, ends=True)
            print('[magic-island] monorail gate at', round(s, 1), 'of', round(f.L, 1), 'm, nearest approach', round(float(d0), 1), round(float(d1), 1))
    # two trains of three open cars, 18 seats in all. Every car is drawn round the place where it stands on the beam, front towards z
    for t, body_col in (('rail', 0x3f7fb8), ('rail2', 0xb94a44)):
        for k in range(3):
            with Moving(f'{t}-{k}', 0, 0, 0, rows=[[x, .86, z] for z in (1.25, 0, -1.25) for x in (.42, -.42)]):
                a90 = math.pi / 2
                box(0, 0, a90, 4.3, 1.72, .28, .42, STEEL_DARK, bottom=True)
                for g in (1, -1):
                    box(g * .82, 0, a90, 4.3, .09, .42, 1.12, body_col)
                    box(g * .82, 0, a90, 4.3, .12, 1.12, 1.19, WHITE)
                    box(g * .72, 0, a90, 3.2, .12, -.62, .3, STEEL_DARK)            # skirts that hold the guide wheels to the beam
                    for z in (-2.05, -.62, .62, 2.05):
                        beam((g * .82, 1.19, z), (g * .74, 2.28, z), .07, .07, WHITE)
                    box(0, g * 2.12, a90, .08, 1.72, .42, 1.12, body_col)
                box(0, 0, a90, 4.6, 1.95, 2.28, 2.36, WHITE, bottom=True)
                box(0, 0, a90, 4.2, 1.5, 2.36, 2.46, body_col)
                for z in (1.25, 0, -1.25):
                    box(0, z, a90, .44, 1.5, .42, .8, 0xd9cdb4)
                    box(0, z - .28, a90, .1, 1.5, .8, 1.32, 0xd9cdb4)
                if k == 0:                      # rounded nose with a lamp each side
                    P.poly([(-.84, .3, 2.16), (.84, .3, 2.16), (.6, .36, 2.75), (-.6, .36, 2.75)], STEEL_DARK, [(0, v_of('plain', .5))] * 4)
                    P.poly([(-.6, .36, 2.75), (.6, .36, 2.75), (.6, .8, 2.7), (-.6, .8, 2.7)], body_col, [(0, v_of('plain', .5))] * 4)
                    P.poly([(-.6, .8, 2.7), (.6, .8, 2.7), (.84, 1.19, 2.16), (-.84, 1.19, 2.16)], body_col, [(0, v_of('plain', .5))] * 4, 1.05)
                    for g in (1, -1):
                        q = [(g * .6, .36, 2.75), (g * .84, .3, 2.16), (g * .84, 1.19, 2.16), (g * .6, .8, 2.7)]
                        P.poly(q if g > 0 else q[::-1], body_col, [(0, v_of('plain', .5))] * 4, .95)
                        P.poly([(g * .42 + u, .58 + v, 2.76) for u, v in ((-.1, -.07), (.1, -.07), (.1, .07), (-.1, .07))], BULB, [(0, v_of('plain', .5))] * 4)


def pip(p, r):
    c = False
    for (ax, az), (bx, bz) in zip(r, r[1:] + r[:1]):
        if (az > p[1]) != (bz > p[1]) and p[0] < (bx - ax) * (p[1] - az) / (bz - az) + ax:
            c = not c
    return c


SOLIDS = []
BLOCKS = []                 # things without a collider that people walk round: (x, z, radius)


def lot(pts, h, low=None):
    SOLIDS.append([tuple(p) for p in pts])
    solid(pts, h, low)


# ---------------------------------------------------------------- houses
def cottage(cx, cz, ang, L, W, roofc, floors=None, h=3.4, hip=0.0, wallc=CREAM, wings=(), dormers=(), stacks=()):
    r = rect(cx, cz, ang, L, W)
    floors = floors or [('shop', 3.4, wallc), ('timber', 3.0, wallc)]
    top = body(r, G, floors)
    gable(cx, cz, ang, L, W, top, h, roofc, hip=hip, wallc=wallc)
    fs = faces(r)
    for side, s, w, wh in wings:
        wing(fs[side], fs[side].L * s, w, 1.1, W * .5, G, floors, wh, roofc, wallc)
    for side, s in dormers:
        dormer(fs[side], fs[side].L * s, top + h * .22, W * .13, roofc)
    for u, v in stacks:
        c, s = math.cos(ang), math.sin(ang)
        chimney(cx + c * u - s * v, cz + s * u + c * v, top, top + h + 1.3, ang)
    lot(r, top)
    return r, top


def village():
    shop = lambda c, d=None: [('shop', 3.5, c), ('timber', 3.7, d or c)]
    # the long block on the south shore: tiled roofs around a flat roof with plant
    main = turn([(15.2, 81.2), (25.0, 94.6), (38.3, 94.8), (54.6, 84.2), (60.8, 70.0), (55.9, 60.0), (45.8, 57.4), (18.1, 72.7)])
    top = body(main, G, shop(CREAM))
    mansard(main, top, 4.6, 4.2, SKY)
    lot(main, top + 4.0)
    for f in faces(main):
        n = int(f.L // 8.5)
        for k in range(n):
            s = f.L * (k + .5) / n
            col = RND.choice([CREAM, WHITE, PINKSTONE])
            if k % 2 == 0 and f.L > 9:
                wing(f, s, RND.uniform(5.0, 6.0), 1.2, 5.0, G, shop(col, WHITE), 3.6, RND.choice([SKY, SKY, TEAL]), WHITE)
                awning(f, s - 2.2, s + 2.2, G + 3.0, RND.choice([0xb03b3a, 0x3b7f9c, 0xc08a3a]), 1.25)
            else:
                dormer(f, s, top + .7, .9, SKY)
    for x, z, w, d in ((33, 82, 5, 2.4), (41, 77, 4, 3), (30, 76, 3, 2), (46, 69, 3, 3), (38, 84.5, 6, 1.6), (49, 74, 2.4, 2.4)):
        box(x, z, -.5, w, d, top + 4.2, top + 5.6, GREY)
    for x, z in ((20, 83.5), (29, 91), (52, 82), (57.6, 68), (50, 61.6), (24, 71.6)):
        chimney(x, z, top - .5, top + 5.6, -.5)
    # towers of the block: square with a steep teal roof
    for x, z, w, h, sp in ((36.0, 89.5, 4.6, 12.6, 6.2), (56.6, 63.6, 4.2, 10.4, 4.4), (57.4, 77.6, 3.8, 9.8, 4.0)):
        r = rect(x, z, -.5, w, w)
        y = body(r, G, [('ashlar', h, PINKSTONE)])
        spire(x, z, w * .72, y, sp, TEAL, 4, .5 + math.pi / 4)
        for f in faces(r):
            E.poly((f.at(w / 2 - .45, y - 2.6, .05), f.at(w / 2 + .45, y - 2.6, .05), f.at(w / 2 + .45, y - 1.3, .05), f.at(w / 2, y - .9, .05), f.at(w / 2 - .45, y - 1.3, .05)), GLASS, None)
        lot(r, y)
    # the twin gabled towers at the west end
    for x, z, h in ((2.7, 77.2, 13.2), (7.2, 75.0, 11.4), (4.4, 82.0, 12.0)):
        r = rect(x, z, -.49, 4.8, 4.8)
        y = body(r, G, [('ashlar', h, PINKSTONE)])
        gable(x, z, -.49 + (math.pi / 2 if z > 80 else 0), 4.8, 4.8, y, 5.0, TEAL, wallc=PINKSTONE)
        for f in faces(r):
            for q in (.32, .62, .86):
                E.poly((f.at(1.9, y - h * q, .05), f.at(2.9, y - h * q, .05), f.at(2.9, y - h * q + 1.3, .05), f.at(1.9, y - h * q + 1.3, .05)), GLASS, None)
        lot(r, y)
        chimney(x + 1.6, z + 1.2, y, y + 4.6, -.49)
    # cottages around it
    cottage(-8.2, 85.5, .33, 9.4, 5.6, SKY, shop(WHITE), 3.6, wings=[(0, .3, 4.2, 3.2)], stacks=[(3, 1)])
    cottage(1.1, 99.7, -.455, 9.2, 5.6, PINK, shop(WHITE), 3.0, dormers=[(0, .3), (0, .7), (2, .3), (2, .7)])
    cottage(-1.4, 61.3, .28, 6.4, 5.2, TERRA, [('shop', 3.2, WHITE), ('timber', 2.6, WHITE)], 2.6)
    # north court: blue roofs beside the swing
    cottage(38.6, 4.8, -.52, 12.5, 7.4, SKY, [('shop', 3.4, WHITE), ('timber', 2.6, WHITE)], 3.8, wings=[(2, .3, 4.6, 3.4)], stacks=[(-4, 1)])
    cottage(17.6, -10.4, 1.02, 13.5, 5.6, SKY, [('shop', 3.4, CREAM), ('timber', 2.6, CREAM)], 3.6, hip=2.0, wings=[(2, .7, 4.4, 3.2)])
    # purple house with its steeple
    cottage(43.4, 31.8, 1.9, 15.0, 7.4, PURPLE, [('shop', 3.4, WHITE), ('timber', 2.6, WHITE)], 3.6, wings=[(0, .3, 4.6, 3.6), (2, .7, 4.6, 3.6)], stacks=[(5, -1)])
    r = rect(41.0, 36.6, 1.9, 3.6, 3.6)
    spire(41.0, 36.6, 2.7, body(r, G, [('shop', 3.4, WHITE), ('timber', 3.4, WHITE), ('timber', 2.6, WHITE)]), 6.4, PURPLE, 4, -1.9 + math.pi / 4)
    # long pink cottage of the round ride hall
    cottage(67.6, 39.6, 1.05, 17.5, 7.6, PINK, [('shop', 3.4, WHITE), ('timber', 2.2, WHITE)], 3.4, wings=[(2, .25, 4.4, 3.2), (2, .75, 4.4, 3.2)])
    spire(63.2, 32.4, 1.7, body(rect(63.2, 32.4, 1.05, 2.6, 2.6), G, [('shop', 3.4, WHITE), ('timber', 3.6, WHITE)]), 6.0, PURPLE, 4, -1.05 + math.pi / 4)
    # grey shingled entrance of the indoor coaster and the stone house next to it
    cottage(69.2, 7.9, .22, 15.8, 9.0, 0x8d8f98, [('ashlar', 4.6, WHITE)], 3.6, wings=[(0, .3, 5.4, 3.4)], stacks=[(5, 1.5)])
    q = turn([(50.4, -3.4), (53.5, 2.6), (64.8, -1.9), (61.2, -8.9)])
    body(q, G, [('ashlar', 4.4, SAND)])
    cap(q, G + 4.4, STONE)
    merlons(q, G + 4.4, SAND, 2.2, .7)
    lot(q, G + 4.4)
    # the eastern village: white walls, blue roofs and two sandy spires around a yard
    cottage(88.0, 14.2, -.54, 17.5, 9.4, SKY, [('shop', 3.4, WHITE), ('timber', 3.0, CREAM)], 4.0, dormers=[(2, .2), (2, .5), (2, .8), (0, .35), (0, .7)], stacks=[(6, -1.5)])
    cottage(80.4, 27.4, 1.72, 14.5, 7.4, 0xa39c82, [('ashlar', 3.6, WHITE), ('timber', 3.0, CREAM)], 3.8, wings=[(0, .55, 5, 3.6)], stacks=[(-3, 1)])
    cottage(81.6, 43.0, 1.03, 16.2, 10.0, SKY, [('shop', 3.4, WHITE), ('timber', 3.2, WHITE)], 4.4, wings=[(0, .3, 5, 3.6), (2, .6, 5, 3.6)], stacks=[(5, 2), (-5, -2)])
    turret(75.2, 36.0, 2.0, G, G + 9.6, 5.6, CREAM, SKY)
    lot(rect(75.2, 36.0, 0, 3.4, 3.4), G + 9.6)
    for x, z, c in ((79.6, 20.6, 0xa8a075), (84.6, 34.4, 0xa8a075)):
        r = rect(x, z, .2, 3.8, 3.8)
        spire(x, z, 2.8, body(r, G, [('ashlar', 4.0, WHITE), ('timber', 3.6, CREAM), ('timber', 2.6, CREAM)]), 5.4, c, 4, -.2 + math.pi / 4)
    # castle ruin on the north-east quay with a round keep and a green terrace
    ruin = turn([(53.4, -49.5), (55.5, -45.3), (61.7, -48.4), (70.2, -31.5), (61.7, -27.2), (59.4, -31.8), (53.9, -29.0), (50.3, -36.2), (45.7, -39.7), (45.0, -43.0), (46.8, -46.2)])
    body(ruin, G, [('ashlar', 5.2, CREAM)])
    cap(ruin, G + 5.2, 0x4c8a5c)
    merlons(ruin, G + 5.2, CREAM, 2.0)
    lot(ruin, G + 5.2)
    x, z = 43.2, -36.0
    lathe(x, z, [(3.9, G), (3.5, G + 3.4), (3.4, G + 6.8), (3.4, G + 10.2)], CREAM, 14, 'ashlar')
    lathe(x, z, [(3.4, G + 9.4), (3.9, G + 10.1), (3.9, G + 11.0), (3.4, G + 11.0), (3.4, G + 10.3), (0, G + 10.3)], STONE_LIGHT, 14)
    for k in range(10):
        a = TAU * k / 10
        box(x + 3.65 * math.sin(a), z + 3.65 * math.cos(a), -a, 1.1, .5, G + 11.0, G + 11.9, CREAM)
    for k in range(4):
        pane(x, z, 3.42, k * TAU / 4 + .6, G + 7.4, .7, 1.5)
    lot([(x + 3.8 * math.cos(TAU * k / 8), z + 3.8 * math.sin(TAU * k / 8)) for k in range(8)], G + 11)


def hanok():
    """Korean restaurant on the north-west shore: plinth, red posts, dark tiled roof with lifted corners."""
    cx, cz, ang, L, W = -37.0, 18.6, 1.134, 22.0, 9.6
    c, s = math.cos(ang), math.sin(ang)
    q = lambda u, v, y: (cx + c * u - s * v, y, cz + s * u + c * v)
    box(cx, cz, ang, L + 2.4, W + 2.4, G, G + .6, STONE, 'ashlar')
    r = rect(cx, cz, ang, L - 1, W - 1)
    for f in faces(r):
        quad('plain', f.at(0, G + .6), f.at(f.L, G + .6), f.at(f.L, G + 3.6), f.at(0, G + 3.6), 0xc9bfa9, .3)
        n = round(f.L / 2.6)
        for k in range(n + 1):
            x, _, z = f.at(f.L * k / n, 0, .1)
            box(x, z, ang, .3, .3, G + .6, G + 3.7, 0x7d3a2c, top=False)
            if k < n:
                a, b = f.L * (k + .16) / n, f.L * (k + .84) / n
                E.poly((f.at(a, G + 1.1, .05), f.at(b, G + 1.1, .05), f.at(b, G + 3.1, .05), f.at(a, G + 3.1, .05)), 0x8a7a5e, None)
        quad('plain', f.at(0, G + 3.3, .16), f.at(f.L, G + 3.3, .16), f.at(f.L, G + 3.75, .16), f.at(0, G + 3.75, .16), 0x3f6f62, .3)
    l, w, e, m, top = L / 2 + 1.3, W / 2 + 1.5, G + 3.7, G + 5.5, G + 7.6
    lift = lambda t: .75 * abs(t) ** 3
    for sg in (1, -1):
        for i in range(6):               # long eaves rise towards the corners
            t0, t1 = -1 + i / 3, -1 + (i + 1) / 3
            A, B = q(l * t0 * sg, w * sg, e + lift(t0)), q(l * t1 * sg, w * sg, e + lift(t1))
            C, Dd = q((l - 2.6) * t1 * sg, (w - 3.0) * sg, m), q((l - 2.6) * t0 * sg, (w - 3.0) * sg, m)
            quad('giwa', A, B, C, Dd, SLATE, 2 * l / 6)
            U = q((l - 2.6) * t0 * sg, 0, top + .5 * lift(t0)), q((l - 2.6) * t1 * sg, 0, top + .5 * lift(t1))
            quad('giwa', Dd, C, U[1], U[0], SLATE, 2 * l / 6, 1.05)
            quad('plain', B, A, q(l * t0 * sg, (w - 1.6) * sg, e - .1), q(l * t1 * sg, (w - 1.6) * sg, e - .1), 0x6a4234, .3, .7)
            beam(U[0], U[1], .5, .5, 0x45494c)
        for i in range(2):
            t0, t1 = -1 + i, i
            A, B = q(l * sg, -w * t0 * sg, e + lift(t0)), q(l * sg, -w * t1 * sg, e + lift(t1))
            C, Dd = q((l - 2.6) * sg, -(w - 3.0) * t1 * sg, m), q((l - 2.6) * sg, -(w - 3.0) * t0 * sg, m)
            quad('giwa', A, B, C, Dd, SLATE, w, .97)
        P.poly([q((l - 2.7) * sg, (w - 3) * sg, m), q((l - 2.7) * sg, -(w - 3) * sg, m), q((l - 2.7) * sg, 0, top + .3)], 0x8d6a55, [(0, v_of('plain', .5))] * 3)
    lot(rect(cx, cz, ang, L, W), G + 3.7)


def atlantis():
    """Sandstone temple on a cliff, its towers, the low dome beside the pond and the blue water track."""
    first = len(P.f), len(E.f)
    base = turn([(-80.6, 28.0), (-82.6, 39.0), (-77.0, 49.4), (-64.0, 55.4), (-51.5, 55.4), (-45.2, 50.6), (-44.2, 39.0), (-53.6, 30.2), (-63.6, 27.4), (-70.0, 24.6), (-75.4, 22.8)])
    ring = []
    for f in faces(base):
        n = max(2, round(f.L / 3.2))
        ring += [f.at(f.L * k / n, 0)[::2] for k in range(n)]
    n = len(ring)
    levels = [(BED, 1.4), (G + .6, .9), (G + 3.0, 0), (G + 5.6, .4), (G + 8.6, -1.3), (G + 11.4, -2.2)]
    rows, ds = [], [[RND.uniform(-.7, .9) for _ in range(n)] for _ in levels]
    for (y, o), jit in zip(levels, ds):
        q = inset(ring, -o)
        cxz = (-63.5, 40)
        rows.append([(x + (x - cxz[0]) * .04 * j, y + (.7 * jit[(k * 7) % n] if G < y < G + 10 else 0), z + (z - cxz[1]) * .04 * j) for k, ((x, z), j) in enumerate(zip(q, jit))])
    for i in range(len(rows) - 1):
        for k in range(n):
            j = (k + 1) % n
            sh = RND.uniform(.84, 1.08) * (.8 + .05 * i)
            quad('rock', rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k], ROCK, 3.2, sh, s0=k * 3.2 + i * 5)
    cap([p[::2] for p in rows[-1]], G + 11.4, SAND)
    solid(base, G + 11.4)
    SOLIDS.append(base)
    Y = G + 11.4
    # temple walls with bastions
    t = inset(base, 3.4)
    body(t, Y - .2, [('ashlar', 7.0, SAND)])
    cap(t, Y + 6.8, 0xb7a88f)
    for f in faces(t):
        quad('plain', f.at(0, Y + 6.3, .3), f.at(f.L, Y + 6.3, .3), f.at(f.L, Y + 7.2, .3), f.at(0, Y + 7.2, .3), STONE_LIGHT, .3)
        quad('plain', f.at(f.L, Y + 6.8, .0), f.at(0, Y + 6.8, .0), f.at(0, Y + 7.2, .3), f.at(f.L, Y + 7.2, .3), STONE_LIGHT, .3, .9)
        for k in range(int(f.L // 4)):
            s = f.L * (k + .5) / int(f.L // 4)
            arc = [(-.8, .6), (.8, .6), (.8, 3.2), (.45, 4.1), (0, 4.6), (-.45, 4.1), (-.8, 3.2)]
            E.poly([f.at(s + u, Y + v, .06) for u, v in arc], 0x39465a, None, RND.uniform(.7, 1.1))
    dx, dz = -66.5, 40.5
    for a in (.3, 1.5, 2.8, 4.0, 5.2):
        x, z = dx + 9.2 * math.sin(a), dz + 9.2 * math.cos(a)
        lathe(x, z, [(3.0, Y), (3.0, Y + 4), (3.0, Y + 8), (3.3, Y + 8.2), (3.3, Y + 8.9), (0, Y + 8.9)], SAND, 12, 'ashlar')
    # ribbed dome with its lantern
    lathe(dx, dz, [(8.6, Y + 6.6), (8.6, Y + 10.2)], SAND, 24, 'ashlar')
    lathe(dx, dz, [(8.6, Y + 9.9), (9.1, Y + 10.2), (9.1, Y + 10.7), (8.4, Y + 10.8)], STONE_LIGHT, 24)
    prof = [(8.4 * math.cos(q), Y + 10.8 + 8.0 * math.sin(q)) for q in (0, .35, .7, 1.05, 1.4)]
    lathe(dx, dz, prof, 0x7d8c86, 24)
    for k in range(12):
        a = TAU * k / 12
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            beam((dx + (r0 + .05) * math.sin(a), y0, dz + (r0 + .05) * math.cos(a)), (dx + (r1 + .05) * math.sin(a), y1, dz + (r1 + .05) * math.cos(a)), .3, .22, 0xb9b08f)
        pane(dx, dz, 8.6, a + TAU / 24, Y + 7.6, 1.1, 1.9)
    y = prof[-1][1]
    lathe(dx, dz, [(1.8, y - .3), (1.8, y + 1.6), (2.2, y + 1.7), (1.9, y + 2.6), (1.0, y + 3.5), (.3, y + 4.0)], WHITE, 12)
    finial(dx, dz, y + 3.9, 2.4)
    # towers in front, white with gilded onion caps
    for x, z, r, h, k in ((-52.4, 43.6, 1.9, 19.5, 1), (-56.0, 46.6, 1.3, 14.5, 1), (-49.8, 47.6, 1.2, 12.5, 1), (-55.0, 38.6, 1.2, 13.5, 1), (-50.0, 39.6, 1.0, 10.5, 0), (-62.6, 51.8, 1.0, 11.0, 0), (-75.6, 47.0, 1.0, 11.0, 0), (-77.6, 31.6, 1.0, 11.0, 0)):
        t0, y = Y - .7, Y + h
        lathe(x, z, [(r * 1.15, t0), (r, Y + h * .5), (r, y - 1.0), (r * 1.4, y - .5), (r * 1.4, y)], WHITE, 10, shade=.98)
        capc = WHITE if k else 0x7fa7ad
        lathe(x, z, [(r * 1.1, y), (r * 1.3, y + r * .8), (r * .9, y + r * 1.7), (r * .25, y + r * 2.5)], capc, 10)
        lathe(x, z, [(r * .42, y + r * 2.3), (0, y + r * 2.3 + 2.2)], GOLD, 6)
        for q in range(3):
            pane(x, z, r, q * TAU / 3 + .9, y - 3.2, r * .6, 1.5)
    # open pavilion on the corner towards the castle
    x, z = -47.4, 36.4
    lathe(x, z, [(1.9, G), (1.7, G + 6), (1.7, G + 12), (2.1, G + 12.3), (0, G + 12.4)], SAND, 10, 'ashlar')
    for k in range(6):
        a = TAU * k / 6
        lathe(x + 1.5 * math.sin(a), z + 1.5 * math.cos(a), [(.17, G + 12.3), (.15, G + 15)], WHITE, 5)
    lathe(x, z, [(1.7, G + 15), (2.0, G + 15), (2.0, G + 15.4), (1.6, G + 16.3), (.8, G + 17.0), (0, G + 17.2)], 0x7fa7ad, 10)
    finial(x, z, G + 17.1, 1.4)
    # low white dome at the end of the lift hall, trestle in between
    x, z = -38.6, 83.4
    lathe(x, z, [(7.2, G), (7.0, G + 4.2), (7.5, G + 4.4), (7.3, G + 5.0), (6.0, G + 6.6), (4.0, G + 7.9), (1.7, G + 8.5)], WHITE, 20)
    lathe(x, z, [(1.7, G + 8.5), (1.7, G + 9.4), (2.0, G + 9.5), (0, G + 10.2)], 0x9db3a6, 10)
    for k in range(8):
        pane(x, z, 7.1, TAU * k / 8, G + 1.0, 1.6, 2.6)
    lot([(x + 7.2 * math.cos(TAU * k / 10), z + 7.2 * math.sin(TAU * k / 10)) for k in range(10)], G + 6)
    a, b = np.array((-62, G + 7.5, 54.5)), np.array((-46, G + 3.0, 78.0))
    n2 = np.array((.83, 0, -.56))
    for o in (-3.4, -1.2, 1.2, 3.4):
        beam(a + n2 * o, b + n2 * o, .5, .6, 0x8d8a80)
    for k in range(9):
        c = a + (b - a) * k / 8
        beam(c - n2 * 3.6, c + n2 * 3.6, .4, .35, 0x6f7468)
        for o in (-3.4, 3.4):
            e = c + n2 * o
            if k % 2:
                beam((e[0], BED, e[2]), e, .35, .35, 0x8d8a80)
    # pond with its rim
    pond = turn(POND)
    pond = inset(pond, .5)
    cap(pond, G + .14, 0x46a7a4)
    for f in faces(pond):
        for d, sg in ((.5, 1), (0, -1)):
            e = [f.at(0, G, d), f.at(f.L, G, d), f.at(f.L, G + .6, d), f.at(0, G + .6, d)]
            quad('plain', *(e if sg > 0 else [e[1], e[0], e[3], e[2]]), 0x6fb0ad, .3)
        quad('plain', f.at(0, G + .6, .5), f.at(f.L, G + .6, .5), f.at(f.L, G + .6, 0), f.at(0, G + .6, 0), STONE_LIGHT, .3)
    solid(pond, G + .7)
    # block that carries the turn of the track
    r = rect(-26.6, 67.6, .9, 5.2, 4.0)
    body(r, G, [('ashlar', 13.0, SAND)])
    cap(r, G + 13.0, STONE)
    solid(r, G + 13)
    SOLIDS.append(r)
    flume(base, r, first)


def flume(base, block, first_face):
    """The trough of the water ride. It is one closed way (atlantis_way.py): the boats go up inside the rock, out round the block, back in, and out again through the pond."""
    own, glow = len(P.f), len(E.f)      # up to here rock and temple, which the way goes through
    w = atlantis_way.way()
    p, lean, n = w['p'][:-1], w['lean'][:-1], len(w['p']) - 1
    (first, last), rock, hall = w['wet'], turn(base), inset(turn(base), 3.4)
    at = lambda i: p[i % n]
    ahead = [(at(i + 1) - at(i - 1)) / np.linalg.norm(at(i + 1) - at(i - 1)) for i in range(n)]
    left = []
    for i in range(n):
        a = np.array((ahead[i][2], 0, -ahead[i][0])) / math.hypot(ahead[i][0], ahead[i][2])
        left.append(a * math.cos(lean[i]) - np.cross(ahead[i], a) * math.sin(lean[i]))
    up = [np.cross(ahead[i], left[i]) for i in range(n)]
    out = [not pip((q[0], q[2]), hall if q[1] > 12 else rock) for q in p]
    flat_uv = [(0, v_of('plain', .5))] * 4
    W, H = atlantis_way.WIDE, atlantis_way.WALL
    station = lambda i: i % n < 5 or i % n > n - 6
    # the bed is blue paint, and pale where the water is churned up
    def foam(i):
        k = min(1, max(0, min(i - first + 5, last + 18 - i) / 6))
        return sum(round((TRACK >> b & 255) * (1 - k) + (0x86bccd >> b & 255) * k) << b for b in (16, 8, 0))
    near = lambda i: 1.15 if station(i) else 1.3 - .3 * abs((i % n - .5 + 2.5) % 5 - 2.5)        # walls are lighter by a lamp, one every 6 m
    for i in range(n):
        k = (i + 1) % n
        a, b, s, t = p[i], p[k], left[i] * W, left[k] * W
        # normals run on from one length to the next, so the bends look smooth
        P.poly((a + s, a - s, b - t, b + t), [foam(i), foam(i), foam(i + 1), foam(i + 1)], flat_uv, 1, [up[i], up[i], up[k], up[k]])
        for g in (1, -1):
            if station(i) and g > 0:
                continue
            if out[i] or out[k]:                    # outer face and rim: the sides are 7 cm thick, or they would shade themselves
                e, f = left[i] * g * .07, left[k] * g * .07
                o = (a + s * g + e - up[i] * .2, b + t * g + f - up[k] * .2, b + t * g + f + up[k] * H, a + s * g + e + up[i] * H)
                side = [left[i] * g, left[k] * g, left[k] * g, left[i] * g]
                P.poly(o if g > 0 else o[::-1], TRACK_HI, flat_uv, 1, side)
                o = (a + s * g + up[i] * H, a + s * g + e + up[i] * H, b + t * g + f + up[k] * H, b + t * g + up[k] * H)
                P.poly(o[::-1] if g > 0 else o, TRACK_HI, flat_uv, 1, [up[i]] * 4)
                if i % 2:                           # a small lamp on the outer face, lit after dark
                    c, d, w2 = (a + b) / 2 + (s + t) / 2 * g + left[i] * g * .085 + up[i] * .35, ahead[i] * .16, up[i] * .08
                    o = (c - d - w2, c + d - w2, c + d + w2, c - d + w2)
                    E.poly(o if g > 0 else o[::-1], LAMP, None)
            m = (a + s * g, a + s * g + up[i] * H, b + t * g + up[k] * H, b + t * g)
            P.poly(m if g > 0 else m[::-1], TRACK_HI, flat_uv, .8, [v * -1 for v in (left[i], left[i], left[k], left[k])])
        if out[i] or out[k]:
            P.poly((a + s - up[i] * .2, b + t - up[k] * .2, b - t - up[k] * .2, a - s - up[i] * .2), STEEL_DARK, flat_uv)
        else:                                       # the tunnel in the rock, seen from the boat. In the station it is wider, with a platform on the left
            box_at = lambda q, j: [p[q] + np.array((ahead[q][2], 0, -ahead[q][0])) / math.hypot(ahead[q][0], ahead[q][2]) * u + (0, v, 0) for u, v in ((3.8 if station(j) else 1.75, -.5), (3.8 if station(j) else 1.75, 3.1), (-1.75, 3.1), (-1.75, -.5))]
            c, d = box_at(i, i), box_at(k, i + 1)
            for q in range(4):
                e = (q + 1) % 4
                P.poly((c[q], c[e], d[e], d[q])[::-1], (0x6b625a, 0x4a4540, 0x6b625a, 0x35322f)[q], flat_uv, [near(j) * h for j, h in zip((i, i, i + 1, i + 1), ((.6, 1.15, 1.15, .6), (1.15,) * 4, (1.15, .6, .6, 1.15), (.6,) * 4)[q])][::-1])
            if station(i) and station(i + 1):
                f = lambda q, u, v: p[q] + left[q] * u + (0, v, 0)
                P.poly((f(i, 3.8, .55), f(i, W, .55), f(k, W, .55), f(k, 3.8, .55)), 0x8d8478, flat_uv)
                P.poly((f(i, W, .55), f(i, W, -.2), f(k, W, -.2), f(k, W, .55)), YELLOW, flat_uv, .9)
                E.poly((f(i, 2.6, 3.0), f(k, 2.6, 3.0), f(k, 2.2, 3.0), f(i, 2.2, 3.0))[::-1], LAMP, None)
            elif i % 5 == 0:
                f = lambda q, u, v: p[q] + left[q] * u + (0, v, 0)
                E.poly((f(i, .15, 3.0), f(k, .15, 3.0), f(k, -.15, 3.0), f(i, -.15, 3.0))[::-1], LAMP, None)
        a0 = (a[0], a[2])
        if i % 3 == 1 and out[i] and out[(i + 2) % n] and out[i - 2] and not pip(a0, block):
            for g in (.8, -.8):
                foot = a + s * g
                under = min((math.hypot(q[0] - foot[0], q[2] - foot[2]) for q in p if q[1] < a[1] - 2), default=9)
                if under > 2 and not pip((foot[0], foot[2]), block):
                    beam((foot[0], G, foot[2]), foot - up[i] * .22, .22, .22, STEEL)
                    BLOCKS.append((foot[0], foot[2], .3))
    # mouths of the tunnels: a hole through rock and wall, with a stone frame round the dark, wherever the way goes through the wall
    for i in range(n):
        k = (i + 1) % n
        if out[i] == out[k]:
            continue
        c, f = (p[i] + p[k]) / 2, ahead[i] if out[k] else -ahead[i]
        ang, u = math.atan2(f[2], f[0]), np.array((f[0], 0, f[2])) / math.hypot(f[0], f[2])
        v, e = np.array((u[2], 0, -u[0])), c + u * 1.1
        hole = [(c + v * g * 1.75, v * g) for g in (1, -1)] + [(c + (0, 3.25, 0), np.array((0, 1, 0))), (c - (0, .85, 0), np.array((0, -1, 0))), (c + u * 3.2, u), (c - u * 3.2, -u)]
        for bucket, k0, k1 in ((P, first_face[0], own), (E, first_face[1], glow)):
            tail, bucket.f = bucket.f[k1:], bucket.f[:k1]
            bucket.pierce(hole, k0)
            k1 = len(bucket.f)
            bucket.f += tail
            if bucket is P:
                own = k1
            else:
                glow = k1
        for g in (1, -1):
            q = e + v * g * 2.15
            box(q[0], q[2], ang, 2.6, .8, c[1] - 1.6, c[1] + 3.3, SAND, 'ashlar')
        box(e[0], e[2], ang, 2.8, 5.5, c[1] + 3.3, c[1] + 4.1, STONE_LIGHT, bottom=True)
        box(e[0], e[2], ang, 2.6, 5.1, c[1] - 2.0, c[1] - .85, SAND, 'ashlar', bottom=True)
    # way in for people: a stone porch on the side of the bridge
    f = min(faces(rock), key=lambda f: math.dist(f.at(f.L / 2, 0)[::2], (-58.6, 28.8)))
    m, ang = f.L / 2, math.atan2(f.t[1], f.t[0])
    for g in (-1, 1):
        q = f.at(m + g * 1.9, 0, 1.2)
        box(q[0], q[2], ang, .9, 3.0, G, G + 3.6, SAND, 'ashlar')
        lathe(*f.at(m + g * 1.9, 0, 2.3)[::2], [(.5, G + 3.6), (.62, G + 4.3), (.4, G + 4.9), (0, G + 5.6)], [WHITE, WHITE, GOLD, GOLD], 8)
    q = f.at(m, 0, 1.2)
    box(q[0], q[2], ang, 4.9, 3.2, G + 3.6, G + 4.3, STONE_LIGHT, bottom=True)
    q = f.at(m, 0, 2.95)
    box(q[0], q[2], ang, 3.4, .16, G + 3.0, G + 3.6, TRACK, bottom=True)
    quad('plain', f.at(m - 1.5, G, 2.0), f.at(m + 1.5, G, 2.0), f.at(m + 1.5, G + 3.6, 2.0), f.at(m - 1.5, G + 3.6, 2.0), 0x14161a, .3)
    lot([f.at(m + a, 0, d)[::2] for a, d in ((-2.4, 0), (-2.4, 2.7), (2.4, 2.7), (2.4, 0))], G + 4)
    print('[magic-island] way into the water ride', [round(v, 2) for v in f.at(m, G, 4.2)])

    # two boats, bow towards z, and the drops they throw up
    for name in ('boat', 'boat2'):
        with Moving(name, 0, 0, 0, rows=[[x, .66, z] for z in (.6, -.28, -1.16) for x in (.29, -.29)]):
            hull = [(-.62, -1.62), (.62, -1.62), (.62, 1.0), (.36, 1.55), (-.36, 1.55), (-.62, 1.0)]
            for (x0, z0), (x1, z1) in zip(hull, hull[1:] + hull[:1]):
                lift = lambda z: .16 * max(0, z - .6)
                o = [(x0 * .93, .1 + lift(z0), z0 * .98), (x1 * .93, .1 + lift(z1), z1 * .98), (x1, .62 + lift(z1), z1), (x0, .62 + lift(z0), z0)]
                P.poly(o[::-1], YELLOW, flat_uv)
                P.poly([(a * .93, y, c * .95) for a, y, c in o], 0x6b5a2c, flat_uv, .8)
                q = [(x0, .62 + lift(z0), z0), (x1, .62 + lift(z1), z1), (x1 * 1.05, .74 + lift(z1), z1 * 1.02), (x0 * 1.05, .74 + lift(z0), z0 * 1.02)]
                P.poly(q[::-1], TRACK, flat_uv)
                P.poly([(a * .93, y, c * .95) for a, y, c in q], TRACK, flat_uv, .8)
            P.poly([(x * .84, .24, z * .94) for x, z in hull][::-1], 0x3a3d42, [(0, v_of('plain', .5))] * 6)
            P.poly([(.36, .8, 1.55), (-.36, .8, 1.55), (-.62, .72, 1.04), (.62, .72, 1.04)][::-1], YELLOW, flat_uv)
            for z in (.6, -.28, -1.16):
                box(0, z, math.pi / 2, .42, 1.06, .24, .62, 0x2c3a4c)
                box(0, z - .27, math.pi / 2, .1, 1.06, .62, 1.14, 0x2c3a4c)
                beam((-.5, .92, z + .42), (.5, .92, z + .42), .05, .05, STEEL)
    for q in range(6):
        with Moving('spray%d' % q, 0, 0, 0):        # a place in metres here is a speed in metres a second (see spray() in ride-motion.js)
            for k in range(150):                    # thin streaks along their flight: many low and wide, some high
                g, e = 1 if k % 2 else -1, RND.random()
                c = np.array((g * RND.uniform(1.0, 3.6), RND.uniform(1.2, 2.6) + 3.2 * e ** 3, RND.uniform(-.8, 4.2)))
                f, r = c / np.linalg.norm(c), RND.uniform(.02, .045)
                q = np.cross(f, (0, 0, 1))
                t = (c - f * r * 8, c + q * r, c - q * r)
                P.poly(t, 0xf4f8f9, flat_uv[:3], 1, [(0, 1, 0)] * 3)
                P.poly(t[::-1], 0xf4f8f9, flat_uv[:3], 1, [(0, 1, 0)] * 3)
    # The wave at the bow stands still beside the boat: strands of water that leave the hull and fall in a curve, with foam where they land and behind the stern.
    # The part keeps the shape of a boat at full speed, the game makes it smaller as the boat slows down.
    with Moving('wave', 0, 0, 0):
        spot = [(0, v_of('plain', .5))]
        for k in range(46):
            g, e = 1 if k % 2 else -1, RND.random()
            c, u = np.array((g * RND.uniform(.5, .66), .22, 1.35 - 1.9 * e)), np.array((g * RND.uniform(1.0, 2.6), RND.uniform(2.0, 3.6) * (1 - .5 * e), -RND.uniform(1.5, 5.0)))
            T, wide = 2 * u[1] / 9.81 + .05, RND.uniform(.03, .1)
            at = [c + u * t + np.array((0, -4.905 * t * t, 0)) for t in (0, T * .3, T * .65, T)]
            half = [np.array((0, .25, 1)) * wide * f for f in (.6, 1, .8, .15)]
            for a, b, ha, hb in zip(at, at[1:], half, half[1:]):
                q, col = (a - ha, b - hb, b + hb, a + ha), 0xf4f8f9 if RND.random() < .7 else 0xcfe3ea
                P.poly(q, col, spot * 4, 1, [(0, 1, 0)] * 4)
                P.poly(q[::-1], col, spot * 4, 1, [(0, 1, 0)] * 4)
        for k in range(46):                     # foam on the bed, thinning out behind
            z, turn_by, r = 1.2 - 5.2 * RND.random() ** 1.3, RND.uniform(0, TAU), RND.uniform(.06, .22)
            c = (RND.uniform(-.98, .98), .05 + .0004 * k, z)
            P.poly([(c[0] + r * RND.uniform(.6, 1) * math.sin(turn_by + TAU * j / 6), c[1], c[2] + 1.7 * r * RND.uniform(.6, 1) * math.cos(turn_by + TAU * j / 6)) for j in range(6)], 0xeef5f6, spot * 6, 1, [(0, 1, 0)] * 6)
    row = lambda i: [round(float(v), 3) for v in (*w['p'][i], w['lean'][i], w['t'][i])]
    first_out = next(i for i in range(n) if out[i])
    spans = [i for i in range(n) if out[i] != out[i - 1]]
    assert len(spans) == 4 and spans[0] == first_out
    text = lambda v: json.dumps(v, separators=(',', ':'))
    Path('public/rides/boat-way.js').write_text(
        '// Written by scripts/blender/gen_a79_magic_island.py from atlantis_way.py: the way of the boats of the water ride, in metres of the island.\n'
        '// A row is x, y, z, lean in radians (left turns lean left), seconds since the start. OPEN: when a boat is out of the rock. WET: when it splashes.\n'
        'export const WAY = ' + text([row(i) for i in range(n + 1)]) + ';\n'
        'export const OPEN = ' + text([[row(spans[0])[4], row(spans[1])[4]], [row(spans[2])[4], row(spans[3])[4]]]) + ', WET = ' + text([row(first)[4], row(last)[4]]) + ';\n')


# ---------------------------------------------------------------- rides
def seats(x, z, y, radius, count, back=0x2c3a4c, seat=0xd28b32):
    """Ring of seats that face outwards: cushion and high back with a head rest."""
    for k in range(count):
        a = TAU * k / count
        u, v = math.sin(a), math.cos(a)
        at = lambda out, side: (x + u * (radius + out) + v * side, z + v * (radius + out) - u * side)
        box(*at(.02, 0), -a, .56, .5, y - .02, y + .14, seat)
        box(*at(-.3, 0), -a, .56, .12, y + .1, y + .86, back)
        box(*at(-.29, 0), -a, .3, .14, y + .86, y + 1.1, back)


def shoulder_bars(y, radius, count):
    """The bars of a ring of seats, closed: over both shoulders and down in front of the chest. The game lifts them to let people on."""
    for k in range(count):
        a = TAU * k / count
        u, v = math.sin(a), math.cos(a)
        at = lambda out, side, h: (u * (radius + out) + v * side, y + h, v * (radius + out) - u * side)
        for e in (.2, -.2):
            beam(at(-.26, e, .94), at(.24, e, .92), .05, .05, YELLOW)
            beam(at(.24, e, .94), at(.34, e, .44), .05, .05, YELLOW)
        beam(at(.34, .2, .46), at(.34, -.2, .46), .05, .05, YELLOW)


def bulbs(radius, y, count, size=.11):
    for k in range(count):
        a = TAU * (k + .5) / count
        lathe(radius * math.sin(a), radius * math.cos(a), [(0, y - size), (size, y), (0, y + size)], BULB, 4)


def rides():
    # drop tower: white shaft, checkered foot, yellow crown of buffers, machine house and mast
    x, z = RIDES['n2676374361']
    lathe(x, z, [(5.6, G), (5.6, G + 1.4), (4.6, G + 1.5), (0, G + 1.5)], 0x6f6a66, 20)
    for k in range(12):
        a = TAU * k / 12
        c = [(x + r * math.sin(a), z + r * math.cos(a)) for r in (3.9, 1.8)]
        beam((c[0][0], G + 1.6, c[0][1]), (c[1][0], G + 1.75, c[1][1]), .28, .28, YELLOW)
    r = 1.62
    for j in range(20):                  # checkered lower part, one square every 30 degrees
        for k in range(12):
            a, b = TAU * k / 12, TAU * (k + 1) / 12
            y0, y1 = G + 1.4 + j * .85, G + 1.4 + (j + 1) * .85
            p = lambda t, y: (x + r * math.sin(t), y, z + r * math.cos(t))
            nm = lambda t: (math.sin(t), 0, math.cos(t))
            P.poly((p(a, y0), p(b, y0), p(b, y1), p(a, y1)), 0x4a78b4 if (j + k) % 2 else WHITE, [(0, v_of('plain', .5))] * 4, 1.0, (nm(a), nm(b), nm(b), nm(a)))
    lathe(x, z, [(1.62, G + 18.4), (1.5, 45), (1.42, 68.4)], WHITE, 12)
    for k in range(4):
        a = TAU * k / 4 + .4
        u, v = math.sin(a), math.cos(a)
        beam((x + 1.75 * u, G + 2, z + 1.75 * v), (x + 1.55 * u, 68.4, z + 1.55 * v), .24, .22, STEEL_DARK)
    with Moving('drop', x, G + 2.3, z, seats=[5.0, .15, 28]):
        lathe(0, 0, [(1.8, -.42), (4.3, -.3), (5.1, .2), (5.1, .6), (1.8, 1.3)], [YELLOW, YELLOW, STEEL, STEEL, WHITE], 24)
        seats(0, 0, 0, 5.0, 28)
        bulbs(3.6, 1.0, 14)
    with Moving('drop-bars', x, G + 2.3, z):
        shoulder_bars(0, 5.0, 28)
    lathe(x, z, [(1.5, 67.4), (3.6, 68.0), (3.7, 68.3), (3.7, 73.2), (0, 73.3)], WHITE, 14)
    lathe(x, z, [(3.74, 68.4), (3.74, 69.0)], 0xb44a4a, 14)
    lathe(x, z, [(3.74, 72.4), (3.74, 73.0)], 0xb44a4a, 14)
    lathe(x, z, [(3.5, 73.3), (3.5, 74.2)], STEEL, 14, 'rail')
    for k in range(4):
        beam((x, 73.2 + k * 1.15, z), (x, 74.35 + k * 1.15, z), .22 - .03 * k, .22 - .03 * k, 0xb8423c if k % 2 else WHITE)
    lathe(x, z, [(0, 77.7), (.18, 77.85), (0, 78.0)], 0xb8423c, 5, b=E)
    for k in range(8):
        pane(x, z, 3.72, TAU * k / 8, 70.0, .5, .9)
    lot([(x + 5.6 * math.cos(TAU * k / 8), z + 5.6 * math.sin(TAU * k / 8)) for k in range(8)], G + 1.5)
    solid(rect(x, z, 0, 3.0, 3.0), 73)

    # great swing: four splayed legs, two motor boxes, the arm and its disc of seats
    x, z = RIDES['n6002107497']
    x, z = x - 1.27, z + .8              # a step away from the houses, so that the disc passes them with room to spare
    a = -.56                             # the axle lies across the arms of the mapped platform
    c, s = math.cos(a), math.sin(a)
    q = lambda u, v, y: (x + c * u - s * v, y, z + s * u + c * v)
    cap(turn([q(u, v, 0)[::2] for u, v in ((-9.4, -8.2), (9.4, -8.2), (9.4, 8.2), (-9.4, 8.2))]), G + .5, 0x2f6e5a)
    box(x, z, a, 18.8, 16.4, G, G + .5, 0xc9b26a, top=False)
    flat([q(u, v, 0)[::2] for u, v in ((-9.4, -8.2), (9.4, -8.2), (9.4, 8.2), (-9.4, 8.2))], G + .5)
    for u in (1, -1):
        for v in (1, -1):
            m = q(u * 6.1, v * 4.0, 13)
            beam(q(u * 8.6, v * 7.6, G), m, .95, .95, 0xbf8f86)
            beam(m, q(u * 3.6, v * .5, 25), .95, .95, WHITE)
        r = q(u * 3.2, 0, 0)
        box(r[0], r[2], a, 3.4, 3.4, 23.6, 27.6, WHITE, bottom=True)
        o = q(u * 3.2, 1.76, 25.6)
        lathe(*q(u * 5.0, 0, 0)[::2], [(0, 24.6), (.9, 25.6), (0, 26.6)], GOLD, 8)
    beam(q(-2, 0, 25.6), q(2, 0, 25.6), 1.5, 1.5, STEEL_DARK)
    h = G - 25.6                         # the arm hangs from the axle
    with Moving('swing', x, 25.6, z, axis=[round(c, 4), round(s, 4)]):
        lathe(0, 0, [(.62, h + 4.6), (.7, 14 - 25.6), (.8, -.2)], [0xbf8f86, WHITE, WHITE], 10)
    with Moving('disc', x, 25.6, z, seats=[5.3, round(h + 2.05, 3), 24]):
        lathe(0, 0, [(0, h + 1.5), (2.4, h + 1.6), (4.9, h + 2.0), (5.0, h + 2.4), (4.4, h + 3.2), (1.6, h + 4.4), (.6, h + 5.2)], [STEEL_DARK, STEEL_DARK, STEEL, WHITE, WHITE, 0xbf8f86, 0xbf8f86], 24)
        for k in range(20):
            t = TAU * k / 20
            beam((4.5 * math.sin(t), h + 3.25, 4.5 * math.cos(t)), (1.7 * math.sin(t), h + 4.45, 1.7 * math.cos(t)), .14, .16, STEEL)
        seats(0, 0, h + 1.9, 5.3, 24)
        bulbs(3.1, h + 3.95, 20)
    with Moving('disc-bars', x, 25.6, z):
        shoulder_bars(h + 1.9, 5.3, 24)
    solid(rect(x, z, 0, 9.6, 9.6), G + 4)

    # smaller drop tower: white lattice shaft
    x, z = RIDES['n11266772128']
    box(x, z, 1.02, 9.6, 5.2, G, G + .8, 0xc3b18f, 'ashlar')
    for u in (-.75, .75):
        for v in (-.75, .75):
            beam((x + u, G, z + v), (x + u, 34.4, z + v), .3, .3, WHITE)
    for k in range(12):
        y = G + 1 + k * 2.75
        for u, v in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            w = (-v, u)
            sg = 1 if k % 2 else -1
            beam((x + .75 * (u + sg * w[0]), y, z + .75 * (v + sg * w[1])), (x + .75 * (u - sg * w[0]), y + 2.75, z + .75 * (v - sg * w[1])), .12, .12, STEEL)
    box(x, z, 0, 1.0, 1.0, G, 34.4, 0xc6c8c6)
    box(x, z, 0, 2.6, 2.6, 34.4, 36.4, WHITE, bottom=True)
    finial(x, z, 36.4, 3.0, STEEL)
    with Moving('bungee', x, G + 1.4, z, seats=[2.9, .15, 12]):
        lathe(0, 0, [(1.4, -.4), (2.6, -.2), (2.6, .4), (1.4, .8)], 0x8f4f38, 12)
        seats(0, 0, 0, 2.9, 12)
    with Moving('bungee-bars', x, G + 1.4, z):
        shoulder_bars(0, 2.9, 12)
    lot(rect(x, z, 1.02, 9.6, 5.2), G + .8)
    solid(rect(x, z, 0, 2.2, 2.2), 36)

    # flying chairs under a green tent
    x, z = RIDES['n11266772108']
    lathe(x, z, [(1.5, G), (1.2, G + .8), (.7, G + 1.4), (.6, G + 6.2)], 0x8f6a4c, 10)
    with Moving('tent', x, G, z):
        lathe(0, 0, [(5.9, 5.7), (6.0, 6.3), (5.0, 7.4), (3.0, 8.6), (.5, 9.3)], [0x2f6e50, GREEN, GREEN, 0x5a9f7c, 0x5a9f7c], 20)
        lathe(0, 0, [(.6, 6.2), (5.9, 5.7)], 0xb09a78, 20)
        lathe(0, 0, [(.12, 9.2), (.2, 9.9), (0, 10.7)], GOLD, 5)
        for k in range(20):
            a = TAU * k / 20
            lathe(5.95 * math.sin(a), 5.95 * math.cos(a), [(0, 5.75), (.14, 5.9), (0, 6.05)], BULB, 4)
    # the chains hang from the tent and end at the chairs, which swing out by themselves
    with Moving('chairs', x, G, z, seats=[5.2, 1.0, 20], hang=5.7):
        for k in range(20):
            a = TAU * k / 20
            u, v = math.sin(a), math.cos(a)
            for e in (.24, -.24):
                beam((5.2 * u + v * e, 1.0, 5.2 * v - u * e), (5.2 * u + v * e, 5.7, 5.2 * v - u * e), .035, .035, STEEL)
            box(5.2 * u, 5.2 * v, -a, .5, .45, .9, 1.0, (0xb0413c, 0x3d78b0, YELLOW)[k % 3], bottom=True)
            box(4.98 * u, 4.98 * v, -a, .5, .06, 1.0, 1.55, (0xb0413c, 0x3d78b0, YELLOW)[k % 3])
    solid(rect(x, z, 0, 2.4, 2.4), G + 6)

    # spinning disc on a yellow half pipe
    a, m, b = np.array((55.6, 0, -23.4)), np.array((71.2, 0, -12.2)), np.array((75.4, 0, 2.2))
    path = []
    for k in range(19):
        t = k / 18
        p = a * (1 - t) ** 2 + 2 * m * t * (1 - t) + b * t * t
        path.append(np.array((p[0], G + 1.4 + 8.2 * abs(2 * t - 1) ** 2.4, p[2])))
    for i in range(18):
        p, q = path[i], path[i + 1]
        d = q - p
        n = np.array((-d[2], 0, d[0])) / math.hypot(d[0], d[2]) * 1.5
        for sg in (1, -1):
            beam(p + n * sg, q + n * sg, .5, .7, YELLOW)
        beam(p - n, p + n, .22, .3, GOLD)
        for sg in (1, -1):
            e = p + n * sg
            if i % 2 == 0 and e[1] > G + 1.8:
                beam((e[0], G, e[2]), e, .3, .3, YELLOW, .9)
                f = path[min(17, i + 2) if i < 9 else max(0, i - 2)] + n * sg
                beam((f[0], G, f[2]), e, .2, .2, GOLD)
    p = path[9]
    with Moving('spin', *p, seats=[4.2, 1.45, 16], path=[[round(float(v), 3) for v in q] for q in path]):
        lathe(0, 0, [(0, 0.3), (4.4, 0.6), (4.6, 1.1), (3.6, 1.5), (1.6, 1.6), (1.2, 2.6), (0, 2.9)], [0xa8543c, 0xa8543c, YELLOW, YELLOW, 0xb8543c, YELLOW, YELLOW], 24)
        seats(0, 0, 1.3, 4.2, 16, 0x8a3a30, YELLOW)
        bulbs(1.25, 2.3, 8)
    with Moving('spin-bars', *p):
        shoulder_bars(1.3, 4.2, 16)
    solid(rect(p[0], p[2], .6, 9, 9), G + 3)


def in_ride(x, z):
    """Ground that a moving ride sweeps over: under the flying chairs and in the path of the great swing."""
    if math.hypot(x - 43.74, z + 14.91) < 9:
        return True
    u, v = x + 14.96, z - 100.91
    c, s = math.cos(-.56), math.sin(-.56)
    return abs(c * u + s * v) < 9 and abs(-s * u + c * v) < 20


def furniture():
    """Lamps, parasols, benches, carts and flower beds of the squares."""
    spots = [(-26, 100), (-31, 104), (-22, 92), (-14, 80), (6, 92), (12, 100), (22, 101), (36, 101), (50, 92), (64, 82), (70, 68), (78, 58), (92, 53), (99, 40), (106, 22), (66, 24), (52, 20), (56, 12), (46, 13), (35, 14), (26, -8), (30, -24), (36, -31), (54, -20), (80, -2), (88, 0), (-20, 34), (-22, 44), (-28, 34), (-44, 28), (-56, 20), (-66, 20), (-8, 66), (8, 65), (24, 62), (42, 49), (49, 47), (-8, 24), (28, 26), (22, 16), (-10, 40), (12, 52)]
    for x, z in spots:
        if not any(pip((x, z), q) for q in SOLIDS) and not in_ride(x, z):
            lamp(x, z)
            BLOCKS.append((x, z, .3))
    for cx, cz, n, sp in ((56, 22, 7, 3.4), (33, -8, 6, 3.2), (52, -11, 5, 3.0), (30, 60, 5, 2.8), (12, 63.4, 5, 2.7), (94, 30, 7, 3.6), (-8, 78, 4, 3.0)):
        for k in range(n):
            a = TAU * k / n + cx
            x, z = cx + sp * math.sin(a) * (1 + .25 * (k % 2)), cz + sp * math.cos(a) * (1 + .25 * (k % 2))
            if any(pip((x, z), q) for q in SOLIDS) or in_ride(x, z):
                continue
            col = (0xc65a5a, 0x3f7fb8, 0xd9b13c, 0x4c9a78, 0xd38a9c)[(k + n) % 5]
            BLOCKS.append((x, z, .8))
            lathe(x, z, [(1.45, G + 2.15), (0, G + 2.85)], col, 7, smooth=False)
            lathe(x, z, [(.04, G), (.04, G + 2.7)], STEEL, 3)
            lathe(x, z, [(.5, G + .75), (0, G + .78)], WHITE, 7)
    for x, z, a, col in ((48, 46.5, .6, 0xb8503f), (14, 60, .1, 0x3f7f9c), (-20, 63, .9, 0xc08a3a), (35, 58, -.5, 0x7a5a9c), (53, 14.6, .1, 0x3d8a6a), (-26, 36, .7, 0xb8503f)):
        box(x, z, a, 3.0, 1.8, G + .4, G + 1.3, col)
        for u in (-1.35, 1.35):
            c, s = math.cos(a), math.sin(a)
            beam((x + c * u, G + 1.3, z + s * u), (x + c * u, G + 2.4, z + s * u), .1, .1, WHITE)
        gable(x, z, a, 3.2, 2.0, G + 2.4, .7, col, .25, hip=1.0)
        solid(rect(x, z, a, 3.0, 1.8), G + 2.4)
    beds = [(24, 27.0, 1.2), (-12, 30, 1.2), (24, 40, 1.6), (14, 53, 1.3), (30, 6, 1.6), (47, 3, 1.4), (56, 36, 1.3), (-24, 40, 1.2), (12, 95, 1.6), (62, 26.5, 1.4), (-3, 71, 1.2), (87, 26, 1.5), (45, 18.6, 1.6)]
    for x, z, r in beds:
        if any(pip((x, z), q) for q in SOLIDS) or in_ride(x, z):
            continue
        BLOCKS.append((x, z, r))
        lathe(x, z, [(r, G), (r, G + .5), (r - .25, G + .5), (r - .25, G + .45)], STONE_LIGHT, 10)
        lathe(x, z, [(r - .25, G + .45), (r * .6, G + .85), (0, G + .95)], [0x5c7a42, 0xb85c78 if r < 1.4 else 0xc9a83c, 0x6b8a4a], 10)
        trees.append([x, z, 5.2, 'zelk'])


def planting():
    """Trees of the shore and the squares (estimated places, read off the aerial photographs)."""
    land = turn(RING + TAIL)
    out = inset(land, -1.9)
    walk = 0.0
    for f in faces(out):
        s = 5.5 - walk % 5.5
        while s < f.L:
            x, _, z = f.at(s, 0, RND.uniform(-.5, .9))
            i = min(range(len(RING)), key=lambda k: math.hypot(RING[k][0] - x, RING[k][1] - z))
            free = i > MOAT + 1 and math.hypot(x - 101, z + 6) > 9 and all(math.hypot(x - u, z - v) > 7 for u, v in GATES) and z < 118
            if free and z > 20 and not pip((x, z), land):
                far = z > 60 and x > 60
                trees.append([x, z, RND.uniform(10, 13) if far else RND.uniform(6.5, 9.5), 'gink' if far and RND.random() < .6 else 'zelk', -.55])
            s += RND.uniform(5.0, 7.5)
        walk += f.L
    for x, z, h, kind in ((-22, 26, 7.5, 'pine'), (-25, 30.5, 6.5, 'pine'), (-52, 22, 7, 'pine'), (-60, 20, 6.5, 'pine'), (30, -29, 8, 'zelk'), (27, -33, 7, 'zelk'), (44, -46, 7.5, 'zelk'), (64, -53, 8, 'zelk'), (72, -40, 7.5, 'zelk'), (74, -26, 7, 'zelk'), (27, 33, 7, 'zelk'), (-9, 47.4, 6.5, 'zelk'), (47, 20, 7, 'zelk'), (94, 0, 8, 'zelk'), (102, 6, 9, 'zelk'), (105, 14, 9, 'zelk'), (66, 28, 5.5, 'zelk')):
        trees.append([x, z, h, kind])


WALK = 2.0                  # metres between the places of the visitors' map


def visitors_map():
    """Where visitors can stand: rows of '.' and '#', and for every ride the seats that can be reached on foot."""
    land = inset(turn(RING + TAIL), 1.6)
    walls = [c for c in coll if c['h'] > G + .3 and c.get('low', 0) < G + 2.2]
    blocks = BLOCKS + [(t[0], t[1], .5) for t in trees]
    track = next(m.info for m in Moving.parts if m.info['name'] == 'spin')['path']

    def free(x, z, wide=.7):
        ring = [(x, z)] + [(x + wide * math.sin(TAU * k / 8), z + wide * math.cos(TAU * k / 8)) for k in range(8)]
        return (all(pip(q, land) for q in ring) and not any(pip(q, c['pts']) for c in walls for q in ring)
                and all(math.hypot(x - a, z - b) > r + .45 for a, b, r in blocks)
                and not in_ride(x, z) and all(math.hypot(x - q[0], z - q[2]) > 5.4 for q in track))

    xs, zs = [p[0] for p in land], [p[1] for p in land]
    x0, z0 = math.floor(min(xs)), math.floor(min(zs))
    nx, nz = int((max(xs) - x0) / WALK) + 1, int((max(zs) - z0) / WALK) + 1
    open_ = {(i, j) for i in range(nx) for j in range(nz) if free(x0 + i * WALK, z0 + j * WALK)}
    best = set()
    while open_:                                # only the largest connected part
        todo, seen = [open_.pop()], set()
        while todo:
            i, j = todo.pop()
            seen.add((i, j))
            for q in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if q in open_:
                    open_.discard(q)
                    todo.append(q)
        best = max(best, seen, key=len)
    ways = {}
    for m in Moving.parts:
        if 'seats' not in m.info:
            continue
        (cx, _, cz), (r, _, n) = m.info['at'], m.info['seats']
        out = []
        for k in range(n):
            a = TAU * k / n
            u, v = math.sin(a), math.cos(a)
            e = next((e / 2 for e in range(int(r * 2) + 2, int(r * 2) + 22) if free(cx + u * e / 2, cz + v * e / 2)), None)
            if e is None:
                continue
            line = [(cx + u * t / 4, cz + v * t / 4) for t in range(int(r * 4) + 3, int(e * 4))]
            if any(pip(q, c['pts']) for c in walls if not pip((cx, cz), c['pts']) for q in line):
                continue
            i, j = round((cx + u * e - x0) / WALK), round((cz + v * e - z0) / WALK)
            if any((i + a, j + b) in best for a in (-1, 0, 1) for b in (-1, 0, 1)):
                out.append([k, round(e, 1)])
        ways[m.info['name']] = out
        print('[magic-island] seats reached', m.info['name'], len(out), 'of', n)
    print('[magic-island] visitors map', len(best), 'places')
    return {'x': x0, 'z': z0, 'step': WALK, 'y': G, 'rows': [''.join('.' if (i, j) in best else '#' for i in range(nx)) for j in range(nz)], 'ways': ways}


def save_moving():
    """public/rides/magic-island.bin: a JSON line with the parts, then positions (cm), normals, colours (alpha 0: a bulb) and corners."""
    info, pos, nor, col, idx, bulb = [], [], [], [], [], linear(BULB)
    for m in Moving.parts:
        b, seen, first, start = m.bucket, {}, len(pos), len(idx)
        for f in b.f:
            ids = []
            for i in f:
                (x, y, z), (a, c, d) = b.v[i], b.n[i]   # Blender axes back to x east, y up, z south
                n = math.sqrt(a * a + c * c + d * d) or 1
                key = (round(x * 100), round(z * 100), round(-y * 100), round(a / n * 127), round(d / n * 127), round(-c / n * 127),
                       *(round(255 * min(1, v)) for v in b.c[i][:3]), 0 if b.c[i] == bulb else 255)
                if key not in seen:
                    seen[key] = len(pos)
                    pos.append(key[:3]); nor.append((*key[3:6], 0)); col.append(key[6:])
                ids.append(seen[key])
            for k in range(1, len(ids) - 1):
                idx += [ids[0], ids[k], ids[k + 1]]
        info.append({**m.info, 'verts': [first, len(pos)], 'corners': [start, len(idx)]})
    head = json.dumps({'origin': DATA['origin'], 'level': 11.6, 'n': len(pos), 'i': len(idx), 'parts': info, 'walk': visitors_map(), 'lamps': lamps, 'shops': shops}, separators=(',', ':')).encode()
    head += b' ' * (-(len(head) + 1) % 4) + b'\n'
    pad = np.zeros((len(pos), 1), '<i2')
    blob = head + np.hstack((np.array(pos, '<i2'), pad)).tobytes() + np.array(nor, 'i1').tobytes() + np.array(col, 'u1').tobytes() + np.array(idx, '<u2').tobytes()
    Path('public/rides').mkdir(exist_ok=True)
    Path('public/rides/magic-island.bin').write_bytes(blob)
    print('[magic-island] moving parts', len(idx) // 3, 'triangles,', len(blob), 'bytes')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ground()
    small_bridges()
    atlantis()
    village()
    hanok()
    rides()
    main_bridge()
    monorail()
    furniture()
    planting()
    with tempfile.TemporaryDirectory() as tmp:
        img = {}
        for b, paint, name in ((P, paint_sheet, 'park-sheet'), (D, paint_paving, 'park-paving')):
            path = os.path.join(tmp, name + '.jpg')
            paint(path)
            img[b] = bpy.data.images.load(path)
            img[b].pack()
        total = 0
        for b in (P, D, E):
            b.obj(img.get(b))
            n = sum(len(f) - 2 for f in b.f)
            total += n
            print('[magic-island]', b.name, n, 'triangles')
        print('[magic-island] total', total, 'plat', len(plat), 'coll', len(coll), 'trees', len(trees))
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_normals=True,
                                  export_vertex_color='ACTIVE', export_materials='EXPORT', export_texcoords=True,
                                  export_animations=False, export_cameras=False, export_lights=False)
    save_moving()
    tidy = [[round(t[0], 2), round(t[1], 2), round(t[2], 1), t[3], round(11.6 + (t[4] if len(t) > 4 else G), 2)] for t in trees]
    with open(SITE, 'w', encoding='utf-8') as f:
        shore = [[round(x, 2), round(z, 2)] for x, z in inset(turn(RING + TAIL), -6)]
        json.dump({'shore': shore, 'plat': plat, 'coll': coll, 'treePts': tidy}, f, separators=(',', ':'))
        f.write('\n')


if __name__ == '__main__':
    export_hero(lambda out: build(Path(out)), 'magic-island', 'scripts/quantize-hero.mjs')
