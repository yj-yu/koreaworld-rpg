"""
scripts/blender/gen_a46_magic_castle.py, landmark generator (MIT License)

A46 fairy tale castle on the lake island park in Jamsil (송파구 잠실, 37.5088896, 127.1000098)
-> public/models/heroes/magic-castle.glb

What is sourced
  - A castle about 41 m tall with medieval style towers, blue tiles on the towers and white brick
    walls (case study of the 2020 projection show, published by the projector maker).
  - Site: OpenStreetMap way 714737958 on the island in the west part of Seokchon Lake, gate towards the bridge.
What is an estimate
  - Everything else: number, place and size of the towers, windows, gate, battlements and lake terrace.
    The plan and the heights of the earlier model are kept, so the far shape and the colliders still fit.
  - It is a generic castle on purpose: no logo, no mascot, no copy of any other castle. The shield over
    the gate is blank.

Frame: GLB +X east, +Y up, gate on -Z (rotated by ry in landmarks-meta.json). Metres. Skirt to y = -6.2.
5 meshes, 5 materials: Castle_Stone_Masonry and Royal_Blue_Spire_Roofs (a 256 px painted tile each),
Gold_Trim_Ironwork, Night_Glow_Warm and Night_Glow_Royal (lit after sunset by src/landmarks/glow.js).

Usage: python scripts/blender/gen_a46_magic_castle.py [-- out.glb]   (bpy as a module or blender --python)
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

RND = random.Random(46)

SEAWALL = 0x77736b
PLINTH = 0xc2baab
PAVING = 0xb9b2a4
WALL = 0xeae5da           # white brick, weathered
TRIM = 0xefebe1           # dressed stone
SHADOW = 0xb3aa9a         # reveals and undersides
WOOD = 0x5a4230
LEAD = 0x6f7479           # flat roofs and gutters
BLUE_LOW = 0x34557f
BLUE = 0x406894
BLUE_HIGH = 0x587faa
GOLD = 0xc9a348
GOLD_DEEP = 0x9c7b34
IRON = 0x2b323b
GLASS = 0x2c3a4c
RING = 0x86a4c6           # eave ring, blue light at night
LAMP = 0xd8cba8

STONE_TILE, ROOF_TILE = 3.2, 2.4      # metres covered by one tile
PLAIN = (0.125, 0.0625)
SKIRT_Y, DECK = -6.2, 2.1
Y1 = DECK + 7.2           # top of the curtain wall
Y2 = Y1 + 9.2             # eaves of the hall
TAU = 2 * math.pi


def linear(h, shade=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        c = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        out.append(min(1.0, c * shade))
    return (*out, 1.0)


class Bucket:
    def __init__(self, name, rough, metal, emit=None, power=0.0, tile=0):
        self.name, self.rough, self.metal, self.emit, self.power, self.tile = name, rough, metal, emit, power, tile
        self.v, self.f, self.c, self.uv, self.n = [], [], [], [], []

    def poly(self, pts, col, shade=1.0, plain=False, uv=None, normals=None):
        """Planar polygon, counter clockwise from outside. shade: one number or one per corner."""
        k = len(self.v)
        a, b, c = (np.array(p, float) for p in pts[:3])
        nx, ny, nz = np.cross(b - a, c - a)
        L = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
        nx, ny, nz = nx / L, ny / L, nz / L
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(tuple(range(k, k + len(pts))))
        self.n += [(x, -z, y) for x, y, z in (normals or [(nx, ny, nz)] * len(pts))]
        cols = col if isinstance(col, (list, tuple)) else [col] * len(pts)
        sh = shade if isinstance(shade, (list, tuple)) else [shade] * len(pts)
        self.c += [linear(h, s) for h, s in zip(cols, sh)]
        if self.tile:
            if uv:
                self.uv += uv
            elif plain:
                self.uv += [PLAIN] * len(pts)
            elif abs(ny) > 0.95:
                self.uv += [(x / self.tile, z / self.tile) for x, y, z in pts]
            else:
                h = math.hypot(nx, nz)
                tx, tz = nz / h, -nx / h
                self.uv += [((x * tx + z * tz) / self.tile, y / self.tile / max(h, 0.3)) for x, y, z in pts]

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
            self.poly(q[k], col, shade * (0.75 if k == 'b' else 1), plain)

    def lathe(self, cx, cz, prof, col, n, shade=1.0, plain=False, reps=None, phase=0.0, smooth=True):
        """Turned body. prof: (radius, y) from the bottom up. col and shade: one, or one per profile point."""
        m = len(prof)
        cols = col if isinstance(col, (list, tuple)) else [col] * m
        sh = shade if isinstance(shade, (list, tuple)) else [shade] * m
        slant = 0.0
        for i in range(m - 1):
            (r0, y0), (r1, y1) = prof[i], prof[i + 1]
            d = math.hypot(r1 - r0, y1 - y0) or 1
            nr, ny = (y1 - y0) / d, (r0 - r1) / d
            rep = max(1, round(TAU * (r0 + r1) / 2 / self.tile)) if self.tile else 1
            v0, v1 = slant, slant + d / (self.tile or 1)
            slant = v1
            for k in range(n):
                a, b = phase + TAU * k / n, phase + TAU * (k + 1) / n
                P = lambda t, r, y: (cx + math.sin(t) * r, y, cz + math.cos(t) * r)
                N = lambda t: (math.sin(t) * nr, ny, math.cos(t) * nr)
                pts = [P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1)]
                ns = [N(a), N(b), N(b), N(a)] if smooth else [N((a + b) / 2)] * 4
                ua, ub = k / n * rep, (k + 1) / n * rep
                uv = [(ua, v0), (ub, v0), (ub, v1), (ua, v1)]
                cc, ss = [cols[i], cols[i], cols[i + 1], cols[i + 1]], [sh[i], sh[i], sh[i + 1], sh[i + 1]]
                if r1 < 0.01:
                    pts, uv, cc, ss = pts[:3], [uv[0], uv[1], ((ua + ub) / 2, v1)], cc[:3], ss[:3]
                    ns = [ns[0], ns[1], N((a + b) / 2)]
                elif r0 < 0.01:
                    pts, uv, cc, ss, ns = pts[1:], uv[1:], cc[1:], ss[1:], ns[1:]
                self.poly(pts, cc, ss, plain, uv if self.tile and not plain else None, ns)

    def obj(self, image):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        uv = me.uv_layers.new(name='UVMap') if self.tile else None
        order = []
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index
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
        if self.tile:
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


def blotches(rng, n, cells, amount):
    a = np.array(Image.fromarray((rng.random((cells, cells)) * 255).astype('uint8')).resize((n, n), 3)) / 255
    return (a - 0.5) * amount


def paint(img, tint, path):
    a = np.clip(img, 0, 1)[..., None] * np.array(tint)
    Image.fromarray((a * 255).astype('uint8')).save(path, quality=84)


def brick_tile(path):
    """Painted white brickwork: 8 courses of 0.4 m, blocks of 0.8 m in half bond, soft joints."""
    n, rng = 256, np.random.default_rng(3)
    img = np.full((n, n), 0.93) + rng.normal(0, 0.015, (n, n)) + blotches(rng, n, 9, 0.06)
    for r in range(8):
        for k in range(4):
            x0 = k * 64 + (r % 2) * 32
            xs = np.arange(x0, x0 + 64) % n
            img[np.ix_(range(r * 32, r * 32 + 32), xs)] += rng.uniform(-0.07, 0.045)
            img[r * 32:r * 32 + 32, x0 % n] = 0.74
            img[r * 32:r * 32 + 32, (x0 + 1) % n] = 0.80
        img[r * 32, :] = 0.70
        img[r * 32 + 1, :] = 0.84
    paint(img, (1.0, 0.985, 0.955), path)


def slate_tile(path):
    """Painted fish scale tiles: 8 rows of 0.3 m, scales 0.3 m wide, each row shading the one below."""
    n, rng = 256, np.random.default_rng(5)
    img = np.zeros((n, n))
    tone = rng.uniform(-0.09, 0.05, (8, 8))
    for y in range(n):               # y runs down the roof in the picture
        for x in range(n):
            row, fy = divmod(y, 32)
            best = None
            for up in (0, 1):        # the scale of the row above hangs over this one
                rr = row - up
                sx = (x + (rr % 2) * 16) % n
                col, fx = divmod(sx, 32)
                u, v = (fx - 15.5) / 16, (fy + 32 * up) / 32
                tip = 1.0 + 0.42 * math.sqrt(max(0, 1 - u * u))
                if v < tip:
                    best = (rr % 8, col, tip - v, u)
                    if up:
                        break
            rr, col, edge, u = best if best else (row, 0, 1, 0)
            s = 0.88 + tone[rr, col]
            s += 0.10 * max(0, 1 - edge * 5) - (0.30 if edge > 1.0 - 0.04 or abs(u) > 0.95 else 0)
            img[y, x] = s
    img += rng.normal(0, 0.012, (n, n)) + blotches(rng, n, 6, 0.08)
    paint(img, (0.99, 1.0, 1.0), path)


S = Bucket('Castle_Stone_Masonry', 0.82, 0.02, tile=STONE_TILE)
R = Bucket('Royal_Blue_Spire_Roofs', 0.52, 0.06, tile=ROOF_TILE)
M = Bucket('Gold_Trim_Ironwork', 0.36, 0.7)
E = Bucket('Night_Glow_Warm', 0.24, 0.06, (1.0, 0.72, 0.34), 1.6)
F = Bucket('Night_Glow_Royal', 0.30, 0.06, (0.36, 0.70, 1.0), 2.05)


class Face:
    """Local frame of one wall: s along it (left to right seen from outside), y up, d outward."""

    def __init__(self, p0, p1):
        (ax, az), (bx, bz) = p0, p1
        self.L = math.hypot(bx - ax, bz - az)
        self.o, self.t = p0, ((bx - ax) / self.L, (bz - az) / self.L)
        self.n = (-self.t[1], self.t[0])

    def at(self, s, y, d=0.0):
        return (self.o[0] + self.t[0] * s + self.n[0] * d, y, self.o[1] + self.t[1] * s + self.n[1] * d)

    def bar(self, b, s0, s1, y0, y1, d0, d1, col, shade=1.0, faces='flr', plain=False):
        a = self.at
        q = {
            'f': (a(s0, y0, d1), a(s1, y0, d1), a(s1, y1, d1), a(s0, y1, d1)),
            'l': (a(s0, y0, d0), a(s0, y0, d1), a(s0, y1, d1), a(s0, y1, d0)),
            'r': (a(s1, y0, d1), a(s1, y0, d0), a(s1, y1, d0), a(s1, y1, d1)),
            't': (a(s0, y1, d1), a(s1, y1, d1), a(s1, y1, d0), a(s0, y1, d0)),
            'u': (a(s0, y0, d0), a(s1, y0, d0), a(s1, y0, d1), a(s0, y0, d1)),
            'k': (a(s1, y0, d0), a(s0, y0, d0), a(s0, y1, d0), a(s1, y1, d0)),
        }
        for k in faces:
            b.poly(q[k], col, shade * (0.75 if k == 'u' else 1), plain)


def round_face(cx, cz, ang, r):
    """Plane touching a round tower. s = 0 is the middle of it."""
    nx, nz = math.sin(ang), math.cos(ang)
    f = Face((cx + nx * r, cz + nz * r), (cx + nx * r + nz, cz + nz * r - nx))
    return f


def arch(c, w, y0, spring, k=3, grow=0.0):
    """Pointed arch (two centres, radius = width) from the left foot over the apex to the right foot."""
    h, rad = w / 2, w + grow
    top = math.acos(h / rad) if grow else math.radians(60)
    left = [(c + h - rad * math.cos(top * i / k), spring + rad * math.sin(top * i / k)) for i in range(k + 1)]
    right = [(2 * c - s, y) for s, y in reversed(left[:-1])]
    return [(left[0][0], y0), *left, *right, (right[-1][0], y0)]


def lancet(f, c, y0, w, spring, k=3, frame=0.22, proud=0.24, glass=0.06, outer=True, sill=True, bars=2):
    """Pointed window: glass, stone surround with a real reveal, sill and leading. Apex is 0.87 w over the spring."""
    a, o = arch(c, w, y0, spring, k), arch(c, w, y0, spring, k, frame)
    g = RND.uniform(0.85, 1.15)
    top = max(y for s, y in a)
    E.poly([f.at(s, y, glass) for s, y in reversed(a)], GLASS, [g * (0.8 + 0.6 * (y - y0) / (top - y0)) for s, y in reversed(a)])
    for i in range(len(a) - 1):
        A, B, C, D = a[i], a[i + 1], o[i + 1], o[i]
        S.poly([f.at(*A, proud), f.at(*B, proud), f.at(*C, proud), f.at(*D, proud)], TRIM, 1.0, True)
        S.poly([f.at(*A, 0), f.at(*B, 0), f.at(*B, proud), f.at(*A, proud)], SHADOW, 0.9, True)
        if outer:
            S.poly([f.at(*D, proud), f.at(*C, proud), f.at(*C, -0.05), f.at(*D, -0.05)], TRIM, 0.94, True)
    if sill:
        f.bar(S, c - w / 2 - frame - 0.12, c + w / 2 + frame + 0.12, y0 - 0.24, y0, -0.05, proud + 0.14, TRIM, 1.0, 'flrtu', True)
    f.bar(M, c - 0.04, c + 0.04, y0, top - 0.1, 0, glass + 0.05, IRON, 1.0, 'f')
    for i in range(1, bars + 1):
        y = y0 + (spring - y0) * i / bars
        f.bar(M, c - w / 2, c + w / 2, y - 0.035, y + 0.035, 0, glass + 0.05, IRON, 1.0, 'f')


def rect(x0, x1, z0, z1):
    return [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]


def faces(P):
    return [Face(P[i], P[(i + 1) % len(P)]) for i in range(len(P))]


def ring(x0, x1, z0, z1, d, y0, y1, col, shade=1.0, under=True, plain=True):
    """String course around a rectangular block."""
    for f in faces(rect(x0, x1, z0, z1)):
        a = f.at
        S.poly([a(-d, y0, d), a(f.L + d, y0, d), a(f.L + d, y1, d), a(-d, y1, d)], col, shade, plain)
        S.poly([a(-d, y1, d), a(f.L + d, y1, d), a(f.L, y1, 0), a(0, y1, 0)], col, shade * 1.03, plain)
        if under:
            S.poly([a(0, y0, 0), a(f.L, y0, 0), a(f.L + d, y0, d), a(-d, y0, d)], col, shade * 0.7, plain)


def battlement(f, s0, s1, y, thick=0.55, pitch=2.05, corbels=True):
    """Corbel table, parapet and merlons with sloping copings along a wall face."""
    out = 0.42
    n = max(1, round((s1 - s0) / pitch))
    p = (s1 - s0) / n
    f.bar(S, s0, s1, y - 0.1, y + 0.62, 0, out, WALL, 1.0, 'futlr')
    f.bar(S, s0, s1, y, y + 0.62, out - thick, out, SHADOW, 1.0, 'k')
    f.bar(S, s0, s1, y + 0.62, y + 0.62, out - thick, out, TRIM, 1.0, 't', True)
    for i in range(n):
        c = s0 + p * (i + 0.5)
        a, b, y0, y1 = c - p * 0.29, c + p * 0.29, y + 0.62, y + 1.45
        f.bar(S, a, b, y0, y1, out - thick, out, WALL, 1.02, 'flrk')
        A, m = f.at, out - thick / 2
        S.poly([A(a - .06, y1, out + .06), A(b + .06, y1, out + .06), A(b, y1 + .25, m), A(a, y1 + .25, m)], TRIM, 1.05, True)
        S.poly([A(b + .06, y1, out - thick - .06), A(a - .06, y1, out - thick - .06), A(a, y1 + .25, m), A(b, y1 + .25, m)], TRIM, 0.95, True)
        if corbels:
            for q in (c - p * 0.25, c + p * 0.25):
                w, B = 0.17, f.at
                S.poly([B(q - w, y - 0.95, 0), B(q + w, y - 0.95, 0), B(q + w, y - 0.1, out - .04), B(q - w, y - 0.1, out - .04)], TRIM, 0.95, True)
                S.poly([B(q - w, y - 0.95, 0), B(q - w, y - 0.1, out - .04), B(q - w, y - 0.1, 0)], TRIM, 0.85, True)
                S.poly([B(q + w, y - 0.95, 0), B(q + w, y - 0.1, 0), B(q + w, y - 0.1, out - .04)], TRIM, 0.9, True)


def tower(cx, cz, y0, h, r, spire, finial, n=12, wins=3, turn=0.0, main=False, hang=False):
    """Round tower: battered foot, shaft, string course, corbelled gallery, concave tiled spire, finial."""
    top = y0 + h
    rc, re = r * 1.17, r * 1.30
    foot = [(r * 1.14, y0), (r * 1.02, y0 + 1.5)] if not hang else [(0.12, y0 - 2.6), (r * 0.55, y0 - 1.7), (r * 1.02, y0)]
    mid = y0 + h * 0.5
    if main:        # its foot is inside the roof
        foot = [(r, y0)]
    S.lathe(cx, cz, foot + [(r, mid)], [PLINTH if not hang else SHADOW] * (len(foot) - 1) + [WALL, WALL], n,
            [0.9] * len(foot) + [1.0], phase=turn)
    S.lathe(cx, cz, [(r * 1.07, mid), (r * 1.07, mid + 0.28), (r, mid + 0.36)], TRIM, n, 1.0, True, phase=turn)
    S.lathe(cx, cz, [(r, mid + 0.36), (r * 0.98, top)], WALL, n, [1.0, 0.86], phase=turn)
    # gallery on corbels
    S.lathe(cx, cz, [(r * 0.98, top), (rc, top)], SHADOW, n, 0.75, True, phase=turn)
    k = 16 if main else 10
    for i in range(k):
        f = round_face(cx, cz, turn + TAU * i / k, r * 0.96)
        w, d = r * 0.085, rc - r * 0.96 - 0.03
        A = f.at
        S.poly([A(-w, top - 0.95, 0), A(w, top - 0.95, 0), A(w, top, d), A(-w, top, d)], TRIM, [0.85, 0.85, 1, 1], True)
        S.poly([A(-w, top - 0.95, 0), A(-w, top, d), A(-w, top, 0)], TRIM, 0.85, True)
        S.poly([A(w, top - 0.95, 0), A(w, top, 0), A(w, top, d)], TRIM, 0.9, True)
    S.lathe(cx, cz, [(rc, top), (rc, top + 0.98)], WALL, n, [1.0, 0.8], phase=turn)
    F.lathe(cx, cz, [(rc * 1.02, top + 0.52), (rc * 1.045, top + 0.74)], RING, n, 1.0, phase=turn)
    # spire: flared eave, then a long needle
    e = top + 0.78
    tip = e + spire
    R.lathe(cx, cz, [(rc * 0.98, e + 0.12), (re, e)], BLUE_LOW, n, 0.55, True, phase=turn)
    prof = [(re, e), (re * 0.80, e + spire * 0.13), (re * 0.52, e + spire * 0.38), (0.0, tip)]
    R.lathe(cx, cz, prof, [BLUE_LOW, BLUE, BLUE, BLUE_HIGH], n, [0.95, 1.0, 1.0, 1.1], phase=turn)
    # finial: collar, ball, spike
    q = 0.24 if not main else 0.36
    M.lathe(cx, cz, [(q * 0.45, tip - q * 2), (q, tip + q * 0.6), (q * 0.4, tip + q * 1.5), (0.0, tip + finial)],
            GOLD, 5, [0.85, 1.0, 1.15, 1.1])
    # lancets around the shaft
    for ang in [turn + TAU * i / wins for i in range(wins)] if isinstance(wins, int) else wins:
        f = round_face(cx, cz, ang, r * 0.99)
        w = min(0.95, r * 0.36)
        yb = max(y0 + h * 0.64, Y2 + 0.35 if y0 == Y1 else 0)
        lancet(f, 0, yb, w, yb + min(1.9, h * 0.15), 2, 0.17, 0.2, 0.07, False, True, 1)
    if not main:
        return
    for i in range(8):               # small openings in the gallery of the keep
        f = round_face(cx, cz, turn + TAU * (i + 0.5) / 8, rc * 0.985)
        f.bar(E, -0.3, 0.3, top + 0.12, top + 0.46, 0, 0.05, GLASS, 1.0, 'f')
    for i in range(4):               # gabled dormers on the spire
        f = round_face(cx, cz, turn + TAU * i / 4, re * 0.80)
        A, w, a, b, c = f.at, 0.62, e + 0.75, e + 2.35, e + 3.35
        S.poly([A(-w, a, 0.1), A(w, a, 0.1), A(w, b, 0.1), A(0, c, 0.1), A(-w, b, 0.1)], TRIM, 1.0, True)
        S.poly([A(-w, a, -1.4), A(-w, a, 0.1), A(-w, b, 0.1), A(-w, b, -1.4)], WALL, 0.9, True)
        S.poly([A(w, a, 0.1), A(w, a, -1.4), A(w, b, -1.4), A(w, b, 0.1)], WALL, 0.95, True)
        R.poly([A(-w - .16, b - .22, 0.28), A(0, c + .1, 0.28), A(0, c + .1, -2.4), A(-w - .16, b - .22, -1.5)], BLUE, 0.9)
        R.poly([A(0, c + .1, 0.28), A(w + .16, b - .22, 0.28), A(w + .16, b - .22, -1.5), A(0, c + .1, -2.4)], BLUE, 1.0)
        E.poly([A(-.32, a + .35, 0.16), A(.32, a + .35, 0.16), A(.32, b - .05, 0.16), A(0, b + .5, 0.16), A(-.32, b - .05, 0.16)], GLASS, 1.0)


def gable_roof(f, depth, s0, s1, y, h, window=True):
    """Pitched roof running back from the wall face f, with a stone gable standing proud of the tiles."""
    A, m = f.at, (s0 + s1) / 2
    S.poly([A(s0, y, 0.0), A(s1, y, 0.0), A(m, y + h, 0.0)], WALL, [0.98, 0.98, 1.0])
    for a, b, lit in ((s0, m, 0.9), (m, s1, 1.0)):
        ya, yb = (y, y + h) if a == s0 else (y + h, y)
        k = 0.42
        q = [A(a, ya + k, .16), A(b, yb + k, .16), A(b, yb + k, -.42), A(a, ya + k, -.42)]
        S.poly(q, TRIM, 1.05, True)                        # coping: top, front, back
        S.poly([A(a, ya - .1, .16), A(b, yb - .1, .16), q[1], q[0]], TRIM, 1.0, True)
        S.poly([A(b, yb - .1, -.42), A(a, ya - .1, -.42), q[3], q[2]], TRIM, 0.85, True)
        S.poly([A(b, yb - .1, .16), A(a, ya - .1, .16), A(a, ya - .1, 0), A(b, yb - .1, 0)], SHADOW, 0.75, True)
        e = 0.45 if a == s0 else 0.0
        g = 0.45 - e
        sl = h / (m - s0)
        pts = [A(a - e, ya - e * sl, -.3), A(b + g, yb - g * sl, -.3), A(b + g, yb - g * sl, -depth), A(a - e, ya - e * sl, -depth)]
        R.poly(pts, [BLUE_LOW if p[1] < y + h / 2 else BLUE_HIGH for p in pts], lit)
        s = a if a == s0 else b                            # kneeler stones
        f.bar(S, s - .32, s + .32, y - .55, y + .42, -.42, .24, TRIM, 1.0, 'flrt', True)
    M.lathe(A(m, 0, -.13)[0], A(m, 0, -.13)[2], [(.16, y + h + .3), (.09, y + h + .7), (.22, y + h + 1.0), (0, y + h + 1.9)], GOLD, 6)
    if window:                                             # round window
        n, c, r = 10, y + h * 0.36, 0.85
        for i in range(n):
            t0, t1 = TAU * i / n, TAU * (i + 1) / n
            P = lambda t, q, d: A(m + math.sin(t) * q, c + math.cos(t) * q, d)
            S.poly([P(t0, r, .2), P(t0, r + .24, .2), P(t1, r + .24, .2), P(t1, r, .2)], TRIM, 1.0, True)
            S.poly([P(t1, r, .2), P(t1, r, 0), P(t0, r, 0), P(t0, r, .2)], SHADOW, 0.9, True)
            E.poly([P(t1, 0, .06), P(t1, r, .06), P(t0, r, .06)], GLASS, 0.85 + 0.35 * (i % 2))
        for t in (0, TAU / 4):
            u, v = math.sin(t), math.cos(t)
            M.poly([A(m + u * r - v * .04, c + v * r + u * .04, .11), A(m - u * r - v * .04, c - v * r + u * .04, .11),
                    A(m - u * r + v * .04, c - v * r - u * .04, .11), A(m + u * r + v * .04, c + v * r - u * .04, .11)], IRON)


def buttress(f, s, y0, y1, w=0.8, d=0.75):
    A, ym = f.at, y0 + (y1 - y0) * 0.55
    for a, b, k in ((y0, ym, d), (ym + 0.45, y1, d * 0.55)):
        f.bar(S, s - w / 2, s + w / 2, a, b, 0, k, WALL, 1.0, 'flr')
        up = d * 0.55 if k == d else 0
        S.poly([A(s - w / 2 - .05, b, k + .05), A(s + w / 2 + .05, b, k + .05), A(s + w / 2 + .05, b + .5, up), A(s - w / 2 - .05, b + .5, up)], TRIM, 1.05, True)
        for q in (-1, 1):
            t = [A(s + q * w / 2, b, 0), A(s + q * w / 2, b, k), A(s + q * w / 2, b + .45, up), A(s + q * w / 2, b + .45, 0)]
            S.poly(t if q < 0 else t[::-1], TRIM, 0.9, True)


def island_base():
    # battered sea wall, darker towards the water
    for f in faces(rect(-17.8, 17.8, -11.9, 16.3)):
        A = f.at
        S.poly([A(0, SKIRT_Y, 0), A(f.L, SKIRT_Y, 0), A(f.L, DECK - .3, 0), A(0, DECK - .3, 0)], SEAWALL, [0.7, 0.7, 1.1, 1.1])
    S.box(-18.1, 18.1, DECK - .3, DECK, -12.2, 16.6, PLINTH, 1.05, 'nsewb', True)
    S.box(-18.1, 18.1, DECK, DECK, -12.2, 16.6, PAVING, 1.0, 't')
    # lake terrace: half octagon with a stone balustrade
    c, q0, q1 = 10.6, 13.8, 13.2
    pt = lambda r, k: (math.sin(math.pi / 8 + math.pi / 4 * k) * r, c + math.cos(math.pi / 8 + math.pi / 4 * k) * r)
    lo, hi = [pt(q0, k) for k in (-2, -1, 0, 1)], [pt(q1, k) for k in (-2, -1, 0, 1)]
    for i in range(3):
        S.poly([(lo[i][0], SKIRT_Y, lo[i][1]), (lo[i + 1][0], SKIRT_Y, lo[i + 1][1]), (hi[i + 1][0], DECK, hi[i + 1][1]), (hi[i][0], DECK, hi[i][1])],
               SEAWALL, [0.7, 0.7, 1.1, 1.1])
    S.poly([(x, DECK, z) for x, z in [(hi[0][0], 16.6), hi[1], hi[2], (hi[3][0], 16.6)]], PAVING, 1.0)
    hi = [pt(q1 - .3, k) for k in (-2, -1, 0, 1)]
    for i in range(3):
        f = Face(hi[i], hi[i + 1])
        lo_ = 1.3 if i == 0 else 0
        L = f.L - (1.3 if i == 2 else 0)
        f.bar(S, lo_, L, DECK, DECK + .18, -.2, .2, TRIM, .95, 'fkt', True)
        f.bar(S, lo_, L, DECK + .92, DECK + 1.12, -.2, .2, TRIM, 1.0, 'fktu', True)
        n = round((L - lo_) / 0.8)
        for k in range(n):
            s = lo_ + (L - lo_) * (k + .5) / n
            f.bar(S, s - .1, s + .1, DECK + .18, DECK + .92, -.1, .1, TRIM, .97, 'flrk', True)
        for s in ((lo_, L) if i == 1 else (lo_,) if i == 0 else (L,)):
            x, _, z = f.at(s, 0, 0)
            S.lathe(x, z, [(.42, DECK), (.42, DECK + 1.25), (.52, DECK + 1.27), (.52, DECK + 1.42), (0, DECK + 1.75)], TRIM, 8, 1.0, True, smooth=False)
    # stair to the gate: 13 risers between two cheek walls
    n, h, d = 13, 2.47 / 13, 3.1 / 13
    for k in range(n):
        y, z = DECK - k * h, -12.2 - k * d
        S.box(-5, 5, y - h, y, z, z, TRIM, 0.93, 'n', True)
        S.box(-5, 5, y - h, y - h, z - d, z, TRIM, 1.0, 't', True)
    S.box(-5, 5, SKIRT_Y, DECK - 2.47, -15.3, -12.2, SEAWALL, 0.8, 'n')
    for s in (-1, 1):
        a, b = sorted((s * 5, s * 6.2))
        S.box(a, b, SKIRT_Y, DECK + .45, -15.3, -12.2, WALL, 0.97, 'nsew')
        S.box(a - .1, b + .1, DECK + .45, DECK + .65, -15.31, -12.1, TRIM, 1.03, 'nsewtb', True)
        for z in (-14.6, -12.8):      # lamp posts
            x = s * 5.6
            S.box(x - .38, x + .38, DECK + .65, DECK + 1.5, z - .38, z + .38, TRIM, 1.0, plain=True)
            E.lathe(x, z, [(.2, DECK + 1.5), (.3, DECK + 2.15)], LAMP, 6, 1.0, smooth=False)
            M.lathe(x, z, [(.4, DECK + 2.15), (.12, DECK + 2.5), (0, DECK + 2.8)], IRON, 6, 1.0, smooth=False)


def curtain_wall():
    P = rect(-14.4, 14.4, -9.0, 12.6)
    for i, f in enumerate(faces(P)):
        A = f.at
        S.poly([A(0, DECK, .3), A(f.L, DECK, .3), A(f.L, DECK + 1.6, .3), A(0, DECK + 1.6, .3)], PLINTH, 0.95)
        S.poly([A(0, DECK + 1.6, .3), A(f.L, DECK + 1.6, .3), A(f.L, DECK + 1.9, 0), A(0, DECK + 1.9, 0)], TRIM, 1.0, True)
        S.poly([A(0, DECK + 1.9, 0), A(f.L, DECK + 1.9, 0), A(f.L, Y1, 0), A(0, Y1, 0)], WALL, [0.94, 0.94, 1.0, 1.0])
        if i == 2:       # gate side: only left and right of the gatehouse
            battlement(f, 2.0, 8.2, Y1)
            battlement(f, f.L - 8.2, f.L - 2.0, Y1)
            for s in (4.8, 24.0):
                lancet(f, s, DECK + 2.7, 1.35, DECK + 4.7)
        else:
            battlement(f, 2.0, f.L - 2.0, Y1)
            ss = (5.0, 11.2, 17.6, 23.8) if i == 0 else (4.8, 10.8, 16.8)
            for s in ss:
                lancet(f, s, DECK + 2.7, 1.35, DECK + 4.7)
            for a, b in zip(ss, ss[1:]):
                buttress(f, (a + b) / 2, DECK, DECK + 5.4)
    S.box(-14.4, 14.4, Y1, Y1, -9.0, 12.6, PAVING, 0.97, 't')


def gatehouse():
    x, z0, top = 5.3, -11.4, DECK + 11.4
    f = Face((x, z0), (-x, z0))
    A, c = f.at, x
    w, spring = 4.4, DECK + 3.2
    a = arch(c, w, DECK, spring, 5)
    # wall around the arch
    S.poly([A(0, DECK), A(c - w / 2, DECK), A(c - w / 2, top), A(0, top)], WALL)
    S.poly([A(c + w / 2, DECK), A(f.L, DECK), A(f.L, top), A(c + w / 2, top)], WALL)
    for p, q in zip(a[1:-1], a[2:-1]):
        S.poly([A(*p), A(*q), A(q[0], top), A(p[0], top)], WALL)
    # passage, doors and lit tympanum
    dep = 1.95
    for p, q in zip(a, a[1:]):
        S.poly([A(*p, 0), A(*p, -dep), A(*q, -dep), A(*q, 0)], SHADOW, [0.95, 0.6, 0.6, 0.95])
    E.poly([A(s, y, -dep) for s, y in reversed(a[1:-1])], GLASS, 1.0)
    f.bar(S, c - w / 2, c + w / 2, spring - .22, spring + .12, -dep, -dep + .3, TRIM, 0.9, 'ftu', True)
    for s0, s1 in ((c - w / 2, c), (c, c + w / 2)):
        for k in range(5):           # planks
            u0, u1 = s0 + (s1 - s0) * k / 5, s0 + (s1 - s0) * (k + 1) / 5
            f.bar(S, u0, u1, DECK, spring - .22, 0, -dep + .06, WOOD, (0.9, 1.12, 0.98, 1.2, 0.88)[k], 'f', True)
        for y in (DECK + .55, DECK + 2.2):
            f.bar(M, s0 + .08, s1 - .08, y, y + .16, 0, -dep + .12, IRON, 1.0, 'f')
    for q in (-.18, .18):
        f.bar(M, c + q - .04, c + q + .04, DECK + 1.15, DECK + 1.6, -dep, -dep + .18, GOLD, 1.0)
    for k in range(-2, 3):           # fan light bars, and the raised portcullis in front
        f.bar(M, c + k * .8 - .04, c + k * .8 + .04, spring, spring + 3.7 - abs(k) * .95, 0, -dep + .06, IRON, 1.0, 'f')
        s, y = c + k * .8, spring + 1.5
        t = arch(c, w, DECK, spring, 5)
        hi = spring + math.sqrt(max(0, w * w - (w / 2 + abs(k * .8)) ** 2))
        f.bar(M, s - .07, s + .07, y, hi, -.62, -.5, IRON, 1.0, 'fr')
        M.poly([A(s - .07, y, -.5), A(s, y - .3, -.56), A(s + .07, y, -.5)], IRON)
    for y in (spring + 1.75, spring + 2.6):
        r = math.sqrt(w * w - (y - spring) ** 2) - w / 2
        f.bar(M, c - r, c + r, y, y + .12, -.6, -.48, IRON, 1.0, 'fuk')
    # two orders of moulding around the arch
    for g0, g1, d in ((0.0, .32, .38), (.32, .62, .2)):
        i0, i1 = arch(c, w, DECK, spring, 5, g0), arch(c, w, DECK, spring, 5, g1)
        for k in range(len(i0) - 1):
            p, q, r, s = i0[k], i0[k + 1], i1[k + 1], i1[k]
            S.poly([A(*p, d), A(*q, d), A(*r, d), A(*s, d)], TRIM, 1.0 if d > .3 else 0.93, True)
            S.poly([A(*s, d), A(*r, d), A(*r, 0), A(*s, 0)], TRIM, 0.85, True)
            if not g0:
                S.poly([A(*p, 0), A(*q, 0), A(*q, d), A(*p, d)], SHADOW, 0.95, True)
    # blank shield, window, sides, corbelled battlements and a steep roof behind them
    q = [(-.62, 1.5), (-.62, .72), (0, 0), (.62, .72), (.62, 1.5)]
    y = DECK + 7.35
    M.poly([A(c + u, y + v, .16) for u, v in q], GOLD, [1.1, 1.0, .85, 1.0, 1.1])
    R.poly([A(c + u * .74, y + .2 + v * .78, .2) for u, v in q], BLUE, 1.0, True)
    f.bar(S, 1.9, f.L - 1.9, DECK + 9.05, DECK + 9.2, 0, .14, TRIM, 1.0, 'ftu', True)
    for s in (c - 1.55, c, c + 1.55):
        lancet(f, s, DECK + 9.45 - .1, .62, DECK + 10.0, 2, .13, .18, .06, False, False, 1)
    S.box(-x, x, Y1, top, z0, -7.0, WALL, 0.97, 'ew')
    S.box(-x, x, top, top, z0, -7.0, LEAD, 1.0, 't', True)
    battlement(f, 2.2, f.L - 2.2, top, pitch=1.24)
    for e, s in ((Face((-4.4, -7.2), (-4.4, -10.7)), -1), (Face((4.4, -10.7), (4.4, -7.2)), 1)):
        S.poly([e.at(0, top), e.at(e.L, top), e.at(e.L / 2, top + 3.9)], WALL, 0.97)
    for za, zb, k in ((-10.95, -8.95, 0.95), (-6.95, -8.95, 1.0)):
        p = [(4.65, top - .1, za), (-4.65, top - .1, za), (-4.65, top + 4.1, zb), (4.65, top + 4.1, zb)]
        R.poly(p if za < zb else [p[1], p[0], p[3], p[2]], [BLUE_LOW, BLUE_LOW, BLUE_HIGH, BLUE_HIGH], k)
    M.poly([(4.7, top + 4.05, -9.03), (-4.7, top + 4.05, -9.03), (-4.7, top + 4.3, -8.95), (4.7, top + 4.3, -8.95)], GOLD_DEEP)
    M.poly([(-4.7, top + 4.05, -8.87), (4.7, top + 4.05, -8.87), (4.7, top + 4.3, -8.95), (-4.7, top + 4.3, -8.95)], GOLD_DEEP)
    # wall lamps beside the arch
    for s in (c - 2.95 + .0, c + 2.95):
        f.bar(E, s - .13, s + .13, DECK + 3.1, DECK + 3.65, .12, .38, LAMP, 1.0, 'flr')
        f.bar(M, s - .18, s + .18, DECK + 3.65, DECK + 3.8, 0, .44, IRON, 1.0, 'flrtu')
        f.bar(M, s - .15, s + .15, DECK + 2.98, DECK + 3.1, 0, .4, IRON, 1.0, 'flrtu')


def hall():
    x, z0, z1 = 9.2, -5.6, 8.4
    for i, f in enumerate(faces(rect(-x, x, z0, z1))):
        A = f.at
        S.poly([A(0, Y1), A(f.L, Y1), A(f.L, Y2), A(0, Y2)], WALL, [0.92, 0.92, 1.0, 1.0])
        m = f.L / 2
        # south, east, north, west: only where no tower stands in front
        for s in ((m - 4.3, m, m + 4.3), (5.1, 8.2), (5.8, 13.5), (6.45,))[i]:
            lancet(f, s, Y1 + 1.7, 1.5, Y1 + 5.2, 3, .26, .28, .07, True, True, 3)
        for s in (m - 2.15, m + 2.15) if i == 0 else ():
            buttress(f, s, Y1, Y2 - 2.0)
        half = 5.6 if i % 2 == 0 else 6.3
        gable_roof(f, 7.0 if i % 2 == 0 else 9.2, m - half, m + half, Y2, 5.6 if i % 2 else 5.4)
    ring(-x, x, z0, z1, 0.3, Y2 - .75, Y2 - .4, TRIM)
    ring(-x, x, z0, z1, 0.18, Y1 + .9, Y1 + 1.15, TRIM)
    S.box(-x, x, Y2, Y2, z0, z1, LEAD, 0.9, 't', True)


def towers():
    gate = math.pi
    tower(0.0, 0.8, Y2 - 0.5, 9.6, 3.35, 12.7, 1.85, 16, 6, gate, main=True)
    tower(7.2, -3.6, Y1, 14.4, 2.45, 10.6, 1.45, 12, (gate, TAU / 4), gate)
    tower(-7.6, 5.2, Y1, 12.4, 2.55, 9.8, 1.35, 12, (0, -TAU / 4), gate)
    for sx in (-1, 1):
        tower(sx * 5.2, -10.2, DECK, 14.8, 1.95, 7.8, 1.15, 12, 3, gate)
    for cx, cz, h, r, sp in ((-14.6, -8.6, 12.6, 2.25, 8.2), (14.6, -8.6, 13.4, 2.25, 8.6), (-14.4, 12.2, 13.8, 2.35, 8.8), (14.4, 12.2, 12.8, 2.35, 8.4)):
        tower(cx, cz, DECK, h, r, sp, 1.1, 12, 3, math.atan2(cx, cz))
    for cx, cz in ((-9.8, -2.6), (9.6, 6.2)):
        tower(cx, cz, Y1 + 2.8, 7.6, 1.6, 6.8, 1.0, 10, (math.atan2(cx, 0) - 0.7, math.atan2(cx, 0) + 0.7), math.atan2(cx, 0), hang=True)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    island_base()
    curtain_wall()
    gatehouse()
    hall()
    towers()
    with tempfile.TemporaryDirectory() as tmp:
        img = {}
        for b, paint_tile, name in ((S, brick_tile, 'castle-brick'), (R, slate_tile, 'castle-tiles')):
            path = os.path.join(tmp, name + '.jpg')
            paint_tile(path)
            img[b] = bpy.data.images.load(path)
            img[b].pack()
        for b in (S, R, M, E, F):
            o = b.obj(img.get(b))
            print('[magic-castle]', b.name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_normals=True,
                                  export_vertex_color='ACTIVE', export_materials='EXPORT', export_texcoords=True,
                                  export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export_hero(lambda out: build(Path(out)), 'magic-castle')
