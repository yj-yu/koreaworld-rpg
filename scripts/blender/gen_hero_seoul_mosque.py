"""
scripts/blender/gen_hero_seoul_mosque.py (MIT License)

Seoul Central Mosque (서울중앙성원, Itaewon ridge, Hannam-dong, opened 1976).
Zero-JS hero GLB public/models/heroes/seoul-central-mosque.glb, local frame rotated by ry = 1.9198
(local +Z looks at the approach court, local -Z is the qibla side with the mihrab apse).

Facts and their sources:
  - opened 1976, offices on the first floor, men's hall on the second, women's hall on the third; a dome in the
    middle of the roof, two tall minarets beside the front, small turrets around the dome; minarets modelled on
    those of the Haram mosque in Mecca; "Allahu Akbar" in large Arabic letters on the front; arched windows high
    in the side walls: Seoul Shinmun, 종교건축 이야기 27, 2007-05-02 (seoul.co.kr 20070502026003)
  - Arabic writing by the entrance: mosqpedia.org 22672, bizhankook.com 16172
  - outline: OSM way 353023147 (already used by the colliders in landmarks-meta.json)
Estimates: every height, the sizes of arches, tile bands, railings, turrets and mouldings, the layout of the
court, the exact tile pattern and colours, and the letter style (a plain typeface, not the real calligraphy).

Five meshes, vertex colours only, no textures:
  Stone_Plinth, Limestone_White, Emerald_Gold_Trim, Night_Glow_Arch, Night_Glow_Window (the last two light after sunset).

Usage: python scripts/blender/gen_hero_seoul_mosque.py [-- out.glb]   (bpy as a module or blender --python)
"""
import math
import os
import sys

import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero

SKIRT, STONE, PAVE, PAVE2, CAP = 0x7b7871, 0xaba599, 0xbdb7ab, 0xa29c90, 0xcdc7bb
WHITE, CREAM, SHADE = 0xe9e6dd, 0xdcd5c4, 0xc9c3b5
TEAL, TEAL_D, TEAL_L, BLUE, SAND, TILE_W = 0x3c7266, 0x25524a, 0x7da99e, 0x486f8c, 0xbf9a6a, 0xdfe3da
GOLD, BRONZE, DOOR = 0xc79a45, 0x4b443a, 0x2c4d45
GLASS, COVE, LAMP = 0x67767a, 0xe2dccd, 0xd8cba8
ROOF = 0x9fa79f


def lin(h, g=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        c = c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
        out.append(min(1, c * g))
    return (*out, 1.0)


def rnd(*k):
    s = math.sin(sum(v * w for v, w in zip(k, (12.9898, 78.233, 37.719)))) * 43758.5453
    return s - math.floor(s)


class Bucket:
    def __init__(self, name, rough, metal, glow=None, power=0):
        self.name, self.rough, self.metal, self.glow, self.power = name, rough, metal, glow, power
        self.v, self.f, self.c = [], [], []

    def face(self, pts, col, g=1.0, hint=None):
        """Counter-clockwise from outside, or give hint = a direction the face should look at."""
        if hint is not None:
            nx = ny = nz = 0
            for (x0, y0, z0), (x1, y1, z1) in zip(pts, [*pts[1:], pts[0]]):
                nx += (y0 - y1) * (z0 + z1); ny += (z0 - z1) * (x0 + x1); nz += (x0 - x1) * (y0 + y1)
            if nx * hint[0] + ny * hint[1] + nz * hint[2] < 0: pts = pts[::-1]
        b = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(range(b, b + len(pts)))
        # Rain splash: the plaster darkens a little towards the foot of the walls
        k = .14 if self.name == 'Limestone_White' else 0
        self.c.append([lin(col, g * (1 - k * math.exp(-max(0, y - 1.6) / 1.4))) for _, y, _ in pts])

    def obj(self, angle=34):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        i = 0
        for f, c in zip(self.f, self.c):
            for q in c:
                ca.data[i].color = q; i += 1
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008)
        bmesh.ops.dissolve_degenerate(bm, dist=.0005, edges=bm.edges)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(angle))
        m = bpy.data.materials.new(self.name); m.use_nodes = True; m.use_backface_culling = True
        nt = m.node_tree; bs = nt.nodes['Principled BSDF']
        bs.inputs['Roughness'].default_value = self.rough; bs.inputs['Metallic'].default_value = self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
        nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
        if self.glow:
            bs.inputs['Emission Color'].default_value = (*self.glow, 1); bs.inputs['Emission Strength'].default_value = self.power
        me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me); bpy.context.scene.collection.objects.link(ob)
        return ob


class Wall:
    """A vertical plane: origin (x, z), angle of the outward normal (0 = +z, 90 = +x)."""
    def __init__(self, x, z, deg=0):
        a = math.radians(deg); self.x, self.z = x, z
        self.n = (math.sin(a), math.cos(a)); self.u = (math.cos(a), -math.sin(a))

    def p(self, u, y, d=0):
        return (self.x + u * self.u[0] + d * self.n[0], y, self.z + u * self.u[1] + d * self.n[1])

    def d(self, u=0, y=0, d=0):
        return (u * self.u[0] + d * self.n[0], y, u * self.u[1] + d * self.n[1])


def rect(B, F, u0, u1, y0, y1, col, d=0, g=1.0):
    if u1 - u0 > 1e-4 and y1 - y0 > 1e-4:
        B.face([F.p(u0, y0, d), F.p(u1, y0, d), F.p(u1, y1, d), F.p(u0, y1, d)], col, g)


def bx(B, F, u0, u1, y0, y1, d0, d1, col, g=1.0, top=True, bot=True, back=False, ends=True):
    rect(B, F, u0, u1, y0, y1, col, d1, g)
    if back: B.face([F.p(u0, y0, d0), F.p(u1, y0, d0), F.p(u1, y1, d0), F.p(u0, y1, d0)], col, g, F.d(d=-1))
    if ends:
        for u, s in ((u0, -1), (u1, 1)):
            B.face([F.p(u, y0, d0), F.p(u, y0, d1), F.p(u, y1, d1), F.p(u, y1, d0)], col, g, F.d(u=s))
    if top: B.face([F.p(u0, y1, d0), F.p(u1, y1, d0), F.p(u1, y1, d1), F.p(u0, y1, d1)], col, g, (0, 1, 0))
    if bot: B.face([F.p(u0, y0, d0), F.p(u1, y0, d0), F.p(u1, y0, d1), F.p(u0, y0, d1)], col, g * .8, (0, -1, 0))


def moulding(B, F, u0, u1, prof, col, ends=True):
    """prof: (y, projection) from the bottom up."""
    for (y0, d0), (y1, d1) in zip(prof, prof[1:]):
        B.face([F.p(u0, y0, d0), F.p(u1, y0, d0), F.p(u1, y1, d1), F.p(u0, y1, d1)], col, 1, None if y1 != y0 else (0, d0 - d1, 0))
    if ends:
        for u, s in ((u0, -1), (u1, 1)):
            B.face([F.p(u, y, d) for y, d in prof] + ([F.p(u, prof[-1][0], 0)] if prof[-1][1] > 0 else []) + ([F.p(u, prof[0][0], 0)] if prof[0][1] > 0 else []), col, .95, F.d(u=s))


def arch(w, spring, crown, n=5):
    """Two-centred pointed arch, left springing to right springing."""
    h = crown - spring; R = (w * w + h * h) / (2 * w); top = math.acos(max(-1, min(1, (R - w) / R)))
    L = [(-w + R - R * math.cos(top * i / n), spring + R * math.sin(top * i / n)) for i in range(n + 1)]
    return L + [(-u, y) for u, y in L[-2::-1]]


class Op:
    def __init__(self, c, w, sill, spring, crown, n=5):
        self.c, self.w, self.sill = c, w, sill
        self.arc = [(c + u, y) for u, y in arch(w, spring, crown, n)]
        self.line = [(c - w, sill), *self.arc, (c + w, sill)]

    def grow(self, t):
        out = []
        n = len(self.line)
        for i, (u, y) in enumerate(self.line):
            if i in (0, n - 1): out.append((u + (t if i else -t), y)); continue
            (a, b), (c, d) = self.line[i - 1], self.line[i + 1]
            if i in (1, n - 2): out.append((u + (t if i > 1 else -t), y)); continue
            nx, ny = b - d, c - a; L = math.hypot(nx, ny)
            k = 1.18 if i == n // 2 else 1
            out.append((u + nx / L * t * k, y + ny / L * t * k))
        return out


def wall(B, F, u0, u1, y0, y1, ops, col, depth=.35, g=1.0, rcol=None, sill=True):
    at = u0
    for o in sorted(ops, key=lambda o: o.c):
        rect(B, F, at, o.c - o.w, y0, y1, col, 0, g); at = o.c + o.w
        rect(B, F, o.c - o.w, o.c + o.w, y0, o.sill, col, 0, g)
        for (a, b), (c, d) in zip(o.arc, o.arc[1:]):
            B.face([F.p(a, b), F.p(c, d), F.p(c, y1), F.p(a, y1)], col, g)
        mid = (o.arc[0][1] + o.sill) / 2
        for (a, b), (c, d) in zip(o.line, o.line[1:]) if depth else ():
            B.face([F.p(a, b), F.p(c, d), F.p(c, d, -depth), F.p(a, b, -depth)], rcol or col, g * .9,
                   F.d(u=o.c - (a + c) / 2, y=min(0, mid - (b + d) / 2)))
        if sill: B.face([F.p(o.c - o.w, o.sill), F.p(o.c + o.w, o.sill), F.p(o.c + o.w, o.sill, -depth), F.p(o.c - o.w, o.sill, -depth)], CAP, g, (0, 1, 0))
    rect(B, F, at, u1, y0, y1, col, 0, g)


def surround(B, F, o, t, proj, cols, d=0, start=0, sub=1, flat=False):
    """Raised band around an opening. cols alternate along it; sub cuts the straight jambs into tiles, flat leaves the thin edges out."""
    P, Q = o.line, o.grow(t + start)
    if start: P = o.grow(start)
    seg = []
    for i in range(len(P) - 1):
        k = sub if i in (0, len(P) - 2) else 1
        for j in range(k):
            m = lambda A, B, s: (A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s)
            seg.append((m(P[i], P[i + 1], j / k), m(P[i], P[i + 1], (j + 1) / k), m(Q[i], Q[i + 1], j / k), m(Q[i], Q[i + 1], (j + 1) / k)))
    for i, (a, b, qa, qb) in enumerate(seg):
        col = cols[i % len(cols)]
        B.face([F.p(*a, d + proj), F.p(*b, d + proj), F.p(*qb, d + proj), F.p(*qa, d + proj)], col, 1, F.d(d=1))
        if flat: continue
        mx, my = (qa[0] + qb[0] - a[0] - b[0]), (qa[1] + qb[1] - a[1] - b[1])
        B.face([F.p(*qa, d), F.p(*qb, d), F.p(*qb, d + proj), F.p(*qa, d + proj)], col, .9, F.d(u=mx, y=my))
        B.face([F.p(*a, d), F.p(*b, d), F.p(*b, d + proj), F.p(*a, d + proj)], col, .9, F.d(u=-mx, y=-my))


def tiles(B, F, u0, u1, y0, y1, d, rows=1, a=(TEAL, BLUE), b=(TILE_W, SAND), border=None):
    """Glazed tile band: squares with a diamond set in each."""
    if border:
        t = border; rect(B, F, u0 - t, u1 + t, y0 - t, y1 + t, SAND, d); d += .02
    h = (y1 - y0) / rows; n = max(1, round((u1 - u0) / h / (1.35 if rows == 1 else 1))); w = (u1 - u0) / n
    if rows == 1:
        rect(B, F, u0, u1, y0, y1, a[0], d)
        for i in range(n):
            c = u0 + (i + .5) * w; q = .4 * w
            B.face([F.p(c, y0 + .04, d + .02), F.p(c + q, (y0 + y1) / 2, d + .02), F.p(c, y1 - .04, d + .02), F.p(c - q, (y0 + y1) / 2, d + .02)], b[i % len(b)], .92 + .16 * rnd(i, u0))
        return
    for j in range(rows):
        for i in range(n):
            x, y = u0 + i * w, y0 + j * h
            c = [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
            m = [(x + w / 2, y), (x + w, y + h / 2), (x + w / 2, y + h), (x, y + h / 2)]
            g = .92 + .16 * rnd(i, j, u0)
            for k in range(4): B.face([F.p(*m[k - 1], d), F.p(*c[k], d), F.p(*m[k], d)], a[(i + j) % len(a)], g)
            B.face([F.p(*q, d) for q in m], b[(i + j) % len(b)], g)


def pane(B, T, F, o, depth, bars=2, cross=3, col=GLASS):
    """Glazing at the back of the opening, with a metal grille in front of it."""
    P = [F.p(u, y, -depth) for u, y in o.line]
    c = F.p(o.c, o.sill, -depth)
    for a, b in zip(P, P[1:]): B.face([c, a, b], col, 1, F.d(d=1))
    y1, top, t, d0, d1 = o.arc[0][1], o.arc[len(o.arc) // 2][1], .035, -depth, -depth + .07
    for i in range(1, bars + 1):
        u = o.c - o.w + 2 * o.w * i / (bars + 1); f = abs(u - o.c) / o.w
        bx(T, F, u - t, u + t, o.sill, y1 + (top - y1) * max(0, 1 - f ** 1.5) * .97, d0, d1, BRONZE, top=False, bot=False, ends=False)
    for i in range(cross + 1):
        y = o.sill + (y1 - o.sill) * i / cross
        bx(T, F, o.c - o.w, o.c + o.w, y - t if i else y, y + t, d0, d1, BRONZE, ends=False, top=False, bot=False)


def lathe(B, x, z, prof, n, col, rot=0., cap=True, base=False, wave=None):
    """prof: (radius, y[, colour]). wave(i, k) scales the radius."""
    R = []
    for k, p in enumerate(prof):
        R.append([(x + p[0] * (wave(i, k) if wave else 1) * math.sin(rot + i / n * math.tau), p[1],
                   z + p[0] * (wave(i, k) if wave else 1) * math.cos(rot + i / n * math.tau)) for i in range(n)])
    for k in range(len(R) - 1):
        c = prof[k][2] if len(prof[k]) > 2 else col
        for i in range(n):
            j = (i + 1) % n
            if prof[k + 1][0] < .002: B.face([R[k][i], R[k][j], R[k + 1][i]], c)
            elif prof[k][0] < .002: B.face([R[k][i], R[k + 1][j], R[k + 1][i]], c)
            else: B.face([R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]], c)
    if cap and prof[-1][0] > .01: B.face(R[-1], prof[-1][2] if len(prof[-1]) > 2 else col)
    if base: B.face(R[0][::-1], col, .8)


def coursed(B, F, u0, u1, y0, y1, h, w, col, amp=.13):
    """Stone coursing: blocks as quads of slightly different tone with a dark joint line under each course."""
    n = max(1, round((y1 - y0) / h)); h = (y1 - y0) / n
    for j in range(n):
        y = y0 + j * h; at = u0; k = 0
        rect(B, F, u0, u1, y, y + .03, SKIRT, 0, .62)
        while at < u1 - 1e-3:
            e = min(u1, at + w * (.75 + .5 * rnd(j, k, u0 + F.x)) * (.5 if k == 0 and j % 2 else 1))
            if u1 - e < .4: e = u1
            rect(B, F, at, e, y + .03, y + h, col, 0, 1 - amp / 2 + amp * rnd(k, j, F.z)); at = e; k += 1


def plinth(B, x0, x1, z0, z1, y0, y1, faces, col=SKIRT, h=1.3, w=4.4):
    X, Z = (x0 + x1) / 2, (z0 + z1) / 2; a, b = (x1 - x0) / 2, (z1 - z0) / 2
    for f in faces:
        F, r = {'s': (Wall(X, z1, 0), a), 'n': (Wall(X, z0, 180), a), 'e': (Wall(x1, Z, 90), b), 'w': (Wall(x0, Z, 270), b)}[f]
        coursed(B, F, -r, r, y0, y1, h, w, col)


def flat(B, x0, x1, z0, z1, y, col, g=1.0):
    B.face([(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)], col, g)


def paving(B, x0, x1, z0, z1, y, s, col, col2=None):
    nx, nz = max(1, round((x1 - x0) / s)), max(1, round((z1 - z0) / s)); a, b = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz):
            flat(B, x0 + i * a, x0 + (i + 1) * a, z0 + j * b, z0 + (j + 1) * b, y, col2 if col2 and (i + j) % 2 else col, .93 + .12 * rnd(i, j))


def merlons(B, F, u0, u1, y, d=-.13, pitch=1.6, s=1.25):
    n = max(1, round((u1 - u0) / pitch)); p = (u1 - u0) / n
    out = [(-.38 * s, 0), (.38 * s, 0), (.32 * s, .4 * s), (0, .86 * s), (-.32 * s, .4 * s)]
    for i in range(n):
        c = u0 + (i + .5) * p; t = .11
        B.face([F.p(c + u, y + v, d + t) for u, v in out], WHITE); B.face([F.p(c + u, y + v, d - t) for u, v in out[::-1]], WHITE, .95)
        for (a, b), (e, f) in zip(out[1:], out[2:] + out[:1]):
            B.face([F.p(c + a, y + b, d + t), F.p(c + e, y + f, d + t), F.p(c + e, y + f, d - t), F.p(c + a, y + b, d - t)], CAP, 1, F.d(u=a + e, y=.2 + b + f))


def crescent(T, x, y, z, s):
    lathe(T, x, z, [(.16 * s, y - .25 * s), (.09 * s, y + .3 * s), (.27 * s, y + .55 * s), (.27 * s, y + .75 * s), (.07 * s, y + 1. * s), (.18 * s, y + 1.2 * s), (.05 * s, y + 1.4 * s), (.04 * s, y + 1.6 * s)], 8, GOLD)
    cy = y + 2.15 * s; n = 10; P = []
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi * .8 * (i / n * 2 - 1); w = math.sin(math.pi * i / n) * .25 * s
        P.append((math.cos(a), math.sin(a), .6 * s, .6 * s - w))
    t = .06 * s
    for (c0, s0, o0, i0), (c1, s1, o1, i1) in zip(P, P[1:]):
        A, B, C, D = [(c * r, cy + q * r) for c, q, r in ((c0, s0, o0), (c1, s1, o1), (c1, s1, i1), (c0, s0, i0))]
        for sg in (1, -1): T.face([(x + a, b, z + sg * t) for a, b in (A, B, C, D)], GOLD, 1, (0, 0, sg))
        T.face([(x + A[0], A[1], z - t), (x + B[0], B[1], z - t), (x + B[0], B[1], z + t), (x + A[0], A[1], z + t)], GOLD, 1, (c0, s0, 0))
        T.face([(x + D[0], D[1], z - t), (x + C[0], C[1], z - t), (x + C[0], C[1], z + t), (x + D[0], D[1], z + t)], GOLD, .8, (-c0, -s0, 0))


BULB = [(0, .93), (.08, 1.0), (.2, 1.035), (.34, 1.0), (.48, .91), (.61, .77), (.73, .59), (.83, .41), (.91, .25), (.965, .12), (1, .03)]


def cap_dome(B, T, x, z, r, y, h, ribs, tip=None, skip=1):
    """Ribbed bulb dome: each rib is two raised vertices, the panel between them two low ones."""
    bulb = BULB if skip == 1 else [BULB[i] for i in ((0, 2, 4, 6, 8, 10) if skip == 2 else (0, 2, 5, 8, 10))]
    w = .16 * math.tau / ribs
    ang = [k / ribs * math.tau + q for k in range(ribs) for q in (-w, w, w * 1.6, math.tau / ribs - w * 1.6)]
    up = [1.0, 1.0, .982, .982] * ribs
    R = [[(x + r * f * u * math.sin(a), y + h * t, z + r * f * u * math.cos(a)) for a, u in zip(ang, up)] for t, f in bulb]
    n = len(ang)
    for k in range(len(R) - 1):
        for i in range(n):
            j = (i + 1) % n
            col = WHITE if i % 4 == 0 else CREAM if i % 4 == 2 else SHADE
            if tip and bulb[k][0] > .82: col = tip
            B.face([R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]], col)
    B.face([(x + r * 1.02 * math.sin(a), y, z + r * 1.02 * math.cos(a)) for a in ang[::-1]], SHADE, .8)


def balustrade(B, F, u0, u1, y, d=0, h=.95, pitch=.48, w=.34, ends=True):
    bx(B, F, u0, u1, y, y + .14, d - w / 2, d + w / 2, STONE, back=True, bot=False)
    bx(B, F, u0, u1, y + h - .13, y + h, d - w / 2 - .04, d + w / 2 + .04, CAP, back=True)
    m = max(1, round((u1 - u0) / 2.6))
    for i in range(m + 1):
        c = u0 + (u1 - u0) * i / m; q = w / 2 + .05
        c = min(max(c, u0 + q), u1 - q)
        bx(B, F, c - q, c + q, y, y + h + .1, d - q, d + q, CAP, back=True, bot=False)
    n = round((u1 - u0) / pitch); s = .075
    for i in range(n):
        c = u0 + (i + .5) * (u1 - u0) / n
        if min(abs(c - u0 - (u1 - u0) * k / m) for k in range(m + 1)) < .3: continue
        bx(B, F, c - s, c + s, y + .14, y + h - .13, d - s, d + s, STONE, top=False, bot=False, back=True)


def steps(B, x0, x1, z, y0, y1, n, run, foot):
    """Flight going down towards +z from (z, y1) to y0."""
    F = Wall(0, z, 0)
    for i in range(n):
        yt = y1 - (y1 - y0) * i / n; d = run * i
        if i:
            B.face([F.p(x0, yt, d - run), F.p(x1, yt, d - run), F.p(x1, yt, d), F.p(x0, yt, d)], PAVE if i % 2 else CAP, 1, (0, 1, 0))
        yb = y1 - (y1 - y0) * (i + 1) / n
        rect(B, F, x0, x1, yb, yt - .05, STONE, d, .92); bx(B, F, x0, x1, yt - .05, yt, d, d + .03, CAP, 1, ends=False)
    for x, s in ((x0, -1), (x1, 1)):
        for i in range(1, n):
            z0, z1, y = z + run * (i - 1), z + run * i, y1 - (y1 - y0) * i / n
            B.face([(x, foot, z0), (x, foot, z1), (x, y, z1), (x, y, z0)], STONE, .9, (s, 0, 0))


def court(S, W, T, GA, GW):
    yc, yp = .45, 1.65
    # Hillside retaining walls (footprint and depth of the previous model, they hide the slope)
    plinth(S, -12, 11.6, -3.4, 13, -5.8, yp - .22, 'sewn')
    plinth(S, -9.2, 9.6, -14.4, -3.4, -5.8, yp - .22, 'ewn')
    plinth(S, -1.7, 2.7, -16.05, -14.4, -5.8, yp - .22, 'ewn')
    for x0, x1, z0, z1, fs in ((-12, 11.6, -3.4, 13, 'sewn'), (-9.2, 9.6, -14.4, -3.4, 'ewn'), (-1.7, 2.7, -16.05, -14.4, 'ewn')):
        X, Z, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        for f in fs:
            F, r = {'s': (Wall(X, z1, 0), a), 'n': (Wall(X, z0, 180), a), 'e': (Wall(x1, Z, 90), b), 'w': (Wall(x0, Z, 270), b)}[f]
            moulding(S, F, -r - .07, r + .07, [(yp - .3, 0), (yp - .22, .08), (yp, .08)], CAP)
        flat(S, x0, x1, z0, z1, yp, PAVE)
    paving(S, -8.4, 8.4, 9.3, 13, yp + .012, 1.05, PAVE, CAP)
    for x in (-10.15, 10.15): plinth(S, x - 1.85, x + 1.85, 9.4, 13.1, -5.8, yp + .1, 'sew', STONE)
    # Court in front
    plinth(S, -10.5, 11.1, 13, 24.2, -5.8, yc - .18, 'sew')
    for F, r in ((Wall(.3, 24.2, 0), 10.8), (Wall(11.1, 18.6, 90), 5.6), (Wall(-10.5, 18.6, 270), 5.6)):
        moulding(S, F, -r - .06, r + .06, [(yc - .24, 0), (yc - .18, .08), (yc, .08)], CAP)
    flat(S, -10.5, 11.1, 13, 24.2, yc, PAVE)
    y = yc + .012
    for x0, x1, z0, z1 in ((-10.4, -6, 13, 24.1), (6, 11, 13, 24.1), (-6, 6, 13, 15.6), (-6, 6, 21.6, 24.1)):
        paving(S, x0, x1, z0, z1, y, 1.5, PAVE, 0xb3ada1)
    # Stone inlay: an eight-pointed star field framed by two bands (muted stone, not a green carpet)
    for a, b, c, g in ((6, 3, PAVE2, 1), (5.6, 2.6, CAP, 1), (5.2, 2.2, 0x8d9890, 1)):
        y += .008; flat(S, -a, a, 18.6 - b, 18.6 + b, y, c, g)
    y += .008
    for i in range(-2, 3):
        cx, r = i * 2.0, .92
        for t in (0, 45):
            q = [(cx + r * math.sin(math.radians(t + 90 * k + 45)), y, 18.6 + 1.6 * r * math.cos(math.radians(t + 90 * k + 45))) for k in range(4)]
            S.face(q, SAND if t else CAP, .95); y += .004
        S.face([(cx + .42 * math.sin(math.tau * k / 8), y + .004, 18.6 + .67 * math.cos(math.tau * k / 8)) for k in range(8)], TEAL, .85); y -= .008
    # Steps up to the portico and down to the lane
    steps(S, -6.7, 6.7, 13, yc, yp, 7, .34, yc)
    for sx in (-1, 1):
        x = sx * 6.95
        a, b = [(x - .22, 0), (x + .22, 0)]
        P = lambda x, y, z: (x, y, z)
        q = [(yp + .28, 13), (yp + .28, 13.35), (yc + .45, 15.4), (yc + .45, 15.75)]
        for (y0, z0), (y1, z1) in zip(q, q[1:]):
            S.face([(x - .22, y0, z0), (x + .22, y0, z0), (x + .22, y1, z1), (x - .22, y1, z1)], CAP, 1, (0, 1, 0))
            for s in (-1, 1): S.face([(x + s * .22, y0, z0), (x + s * .22, y1, z1), (x + s * .22, yc, z1), (x + s * .22, yc, z0)], STONE, 1, (s, 0, 0))
        S.face([(x - .22, yc, 15.75), (x + .22, yc, 15.75), (x + .22, yc + .45, 15.75), (x - .22, yc + .45, 15.75)], STONE, 1, (0, 0, 1))
        # stainless handrails on the flight
        hx = sx * 2.2
        for z, y0 in ((13.1, yp), (14.15, yc + .55), (15.2, yc)):
            bx(T, Wall(hx, z, 0), -.025, .025, y0, y0 + .92, -.025, .025, 0x8c8f8e, back=True, bot=False)
        for h in (.92, .5):
            for s, n in ((-.03, (-1, 0, 0)), (.03, (1, 0, 0))):
                T.face([(hx + s, yp + h, 13.0), (hx + s, yc + h, 15.25), (hx + s, yc + h - .05, 15.25), (hx + s, yp + h - .05, 13.0)], 0x9a9d9b, 1, n)
            T.face([(hx - .03, yp + h, 13.0), (hx + .03, yp + h, 13.0), (hx + .03, yc + h, 15.25), (hx - .03, yc + h, 15.25)], 0xa8aba9, 1, (0, 1, 0))
    steps(S, -5.8, 5.8, 24.28, -.35, yc, 4, .36, -.75)
    rect(S, Wall(0, 24.28 + .36 * 3), -5.8, 5.8, -.9, -.35, STONE, 0, .9)
    balustrade(S, Wall(10.78, 18.6, 90), -5.45, 5.55, yc); balustrade(S, Wall(-10.18, 18.6, 270), -5.55, 5.45, yc)
    balustrade(S, Wall(0, 23.95, 0), 6.0, 10.6, yc); balustrade(S, Wall(0, 23.95, 0), -10.0, -6.0, yc)
    for x, z in ((-6.2, 23.1), (6.2, 23.1), (-7.9, 14.6), (7.9, 14.6)):       # lantern posts
        F = Wall(x, z, 0)
        bx(S, F, -.3, .3, yc, yc + .16, -.3, .3, CAP, back=True, bot=False)
        lathe(W, x, z, [(.2, yc + .16), (.16, yc + .3), (.14, yc + 1.15), (.24, yc + 1.25), (.24, yc + 1.32)], 6, CREAM)
        lathe(GW, x, z, [(.17, yc + 1.32), (.17, yc + 1.78)], 6, LAMP, 0, cap=False)
        for k in range(6):
            a = k * math.pi / 3
            bx(T, Wall(x + .19 * math.sin(a), z + .19 * math.cos(a), math.degrees(a)), -.018, .018, yc + 1.32, yc + 1.78, -.02, .02, BRONZE, top=False, bot=False)
        lathe(T, x, z, [(.27, yc + 1.78), (.25, yc + 1.84), (.1, yc + 2.02), (.03, yc + 2.2)], 6, TEAL_D, 0, base=True)


def column(W, x, z, y0, y1, r=.2):
    F = Wall(x, z, 0)
    bx(W, F, -r * 1.5, r * 1.5, y0, y0 + .3, -r * 1.5, r * 1.5, CAP, back=True, bot=False)
    lathe(W, x, z, [(r * 1.35, y0 + .3), (r * 1.35, y0 + .4), (r * 1.05, y0 + .5), (r, y0 + .62), (r * .92, y1 - .75), (r * 1.15, y1 - .7), (r * 1.0, y1 - .62), (r * 1.6, y1 - .2)], 8, WHITE)
    bx(W, F, -r * 1.75, r * 1.75, y1 - .2, y1, -r * 1.75, r * 1.75, CAP, back=True)


def door(W, T, GW, F, o, depth, lintel, leaves):
    """Leaves with sunk panels, lintel, and a fanlight filling the arch."""
    w, y0 = o.w, o.sill; d = -depth
    rect(T, F, o.c - w, o.c + w, y0, lintel, DOOR, d)
    lw = 2 * w / leaves
    for i in range(leaves):
        a, b = o.c - w + i * lw, o.c - w + (i + 1) * lw
        for q0, q1 in ((a, a + .1), (b - .1, b)): bx(T, F, q0, q1, y0, lintel, d, d + .07, TEAL_D, top=False, bot=False)
        for f0, f1 in ((0, .08), (.34, .4), (.94, 1)): bx(T, F, a, b, y0 + (lintel - y0) * f0, y0 + (lintel - y0) * f1, d, d + .07, TEAL_D, ends=False)
        m = (a + b) / 2; h = lintel - y0
        T.face([F.p(m, y0 + h * .44, d + .03), F.p(b - .16, y0 + h * .67, d + .03), F.p(m, y0 + h * .9, d + .03), F.p(a + .16, y0 + h * .67, d + .03)], TEAL, 1, F.d(d=1))
        e = b - .05 if i % 2 == 0 else a + .05
        bx(T, F, e - .02, e + .02, y0 + .95, y0 + 1.5, d + .07, d + .15, GOLD)
    bx(T, F, o.c - w, o.c + w, lintel, lintel + .16, d, d + .16, SAND, ends=False)
    top = Op(o.c, w, lintel + .16, o.arc[0][1], o.arc[len(o.arc) // 2][1], (len(o.arc) - 1) // 2)
    pane(GW, T, F, top, depth, 3, 1)


def letters(T, F, text, u, y, height, d, col):
    """Glazed letters, flat. text is already in visual order with joined presentation forms."""
    font = next((p for p in ('/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if os.path.exists(p)), None)
    assert font, 'needs FreeSerifBold or DejaVuSans-Bold for the Arabic letters'
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.font = bpy.data.fonts.load(font); cu.resolution_u = 1
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    P = [v.co.copy() for v in me.vertices]
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P)
    s = height / (y1 - y0)
    for f in me.polygons:
        if f.normal.z < .5: continue
        T.face([F.p(u + (P[i].x - (x0 + x1) / 2) * s, y + (P[i].y - y0) * s, d) for i in f.vertices], col)
    bpy.data.objects.remove(ob); print('letters', len(me.polygons), 'faces', round((x1 - x0) * s, 2), 'm wide')


def hall(S, W, T, GA, GW):
    y0, y1, yr = 1.65, 5.45, 14.2
    band = [(y1 - .2, 0), (y1 - .04, .16), (y1 + .2, .18), (y1 + .26, 0)]
    corn = [(yr - .62, 0), (yr - .5, .1), (yr - .36, .1), (yr - .1, .34), (yr + .14, .34), (yr + .14, 0)]

    def facade(F, a, b, bays, small=.92, tall=.92, pil=True):
        p = (b - a) / bays; low, high = [], []
        for i in range(bays):
            c = a + (i + .5) * p
            low.append(Op(c, small, 2.75, 3.75, 4.85, 3))
            high.append(Op(c, tall, 6.75, 10.1, 11.75, 4))
        rect(S, F, a, b, y0, y0 + .7, STONE, .06); S.face([F.p(a, y0 + .7, .06), F.p(b, y0 + .7, .06), F.p(b, y0 + .78, 0), F.p(a, y0 + .78, 0)], CAP)
        wall(W, F, a, b, y0 + .7, y1, low, CREAM); wall(W, F, a, b, y1, yr - .5, high, WHITE, .42)
        for o in low:
            pane(GW, T, F, o, .35, 2, 2); bx(W, F, o.c - o.w - .16, o.c + o.w + .16, o.sill - .12, o.sill, 0, .12, CAP)
        for o in high:
            pane(GW, T, F, o, .42, 3, 5); surround(T, F, o, .3, .03, (TEAL, TILE_W, BLUE, TILE_W), sub=9, flat=True)
            bx(W, F, o.c - o.w - .42, o.c + o.w + .42, o.sill - .2, o.sill, 0, .2, CAP)
            tiles(T, F, o.c - o.w - .1, o.c + o.w + .1, 5.95, 6.4, .03, border=.06)
        if pil:
            for i in range(bays + 1):
                c = a + i * p; c = min(max(c, a + .24), b - .24)
                bx(W, F, c - .24, c + .24, y0 + .7, yr - .62, 0, .15, WHITE, top=False, bot=False)
        tiles(T, F, a + .55, b - .55, 12.62, 13.04, .03, border=.06)

    faces = [(Wall(10.8, 3.08, 90), 6.5, 3), (Wall(-11.2, 3.08, 270), 6.5, 3), (Wall(9.0, -8.8, 90), 5.4, 2), (Wall(-8.6, -8.8, 270), 5.4, 2),
             (Wall(9.9, -3.42, 180), .9, 0), (Wall(-9.9, -3.42, 180), 1.3, 0), (Wall(5.8, -14.2, 180), 3.2, 1), (Wall(-5.1, -14.2, 180), 3.5, 1)]
    for F, r, n in faces:
        if n: facade(F, -r, r, n)
        else:
            rect(W, F, -r, r, y0, yr, WHITE); rect(S, F, -r, r, y0, y0 + .7, STONE, .06)
        moulding(W, F, -r, r, band, SAND); moulding(W, F, -r - .3 * (n > 0), r + .3 * (n > 0), corn, CAP)
        m = round(2 * r / 1.05)
        for i in range(m):
            c = -r + (i + .5) * 2 * r / m; bx(W, F, c - .13, c + .13, yr - .36, yr - .2, .1, .24, CREAM, top=False, bot=False)
        bx(W, F, -r, r, yr + .14, yr + .55, -.24, -.02, WHITE, back=True, bot=False); merlons(W, F, -r, r, yr + .55)
    flat(W, -11.2, 10.8, -3.42, 12.7, yr + .02, ROOF); flat(W, -8.6, 9.0, -14.2, -3.42, yr + .02, ROOF)

    # Mihrab apse: half octagon with its own half dome
    ax, r = .5, 2.05
    pts = [(-r, -14.2), (-r, -15.0), (-r * .5, -16.0), (r * .5, -16.0), (r, -15.0), (r, -14.2)]
    for k, ((xa, za), (xb, zb)) in enumerate(zip(pts, pts[1:])):
        L = math.hypot(xb - xa, zb - za) / 2; a = math.degrees(math.atan2(za - zb, xb - xa)) + 180
        F = Wall(ax + (xa + xb) / 2, (za + zb) / 2, a)
        rect(S, F, -L, L, y0, y0 + .7, STONE, .03)
        o = Op(0, .5, 7.2, 9.4, 10.3, 4)
        if k == 2:
            wall(W, F, -L, L, y0 + .7, 11.6, [o], WHITE, .3); pane(GW, T, F, o, .3, 1, 3); surround(T, F, o, .2, .04, (TEAL, TILE_W, BLUE, TILE_W), sub=8, flat=True)
        else: rect(W, F, -L, L, y0 + .7, 11.6, WHITE)
        moulding(W, F, -L, L, band, SAND); moulding(W, F, -L, L, [(11.3, 0), (11.6, .12), (11.8, .12)], CAP)
        if k in (1, 2, 3): tiles(T, F, -L + .1, L - .1, 10.85, 11.2, .03)
    q = [(ax + x * 1.05, z - (.08 if z < -14.5 else 0)) for x, z in pts]
    for (h0, f0), (h1, f1) in zip(((0, 1), (.9, .9), (1.5, .62), (1.85, .3)), ((.9, .9), (1.5, .62), (1.85, .3), (2, .02))):
        g = lambda p, f, h: (ax + (p[0] - ax) * f, 11.8 + h, -14.2 + (p[1] + 14.2) * f)
        for a, b in zip(q, q[1:]): W.face([g(a, f0, h0), g(b, f0, h0), g(b, f1, h1), g(a, f1, h1)], CREAM, 1, ((a[0] + b[0]) / 2 - ax, .6, -1))

    # Front: open portico of three pointed arches, the middle one higher
    zf, zb, H = 12.75, 9.4, 15.3
    F, Bk = Wall(0, zf, 0), Wall(0, zb, 0)
    ops = [Op(0, 2.35, y0, 7.9, 12.1, 8), Op(-5.75, 1.6, y0, 7.6, 10.6, 7), Op(5.75, 1.6, y0, 7.6, 10.6, 7)]
    wall(W, F, -8.48, 8.48, y0, H, ops, WHITE, .8, sill=False)
    Fi = Wall(0, zf - .8, 180)                                  # inside of the arcade wall
    wall(W, Fi, -8.48, 8.48, y0, 12.6, [Op(-o.c, o.w, y0, o.arc[0][1], o.arc[len(o.arc) // 2][1], (len(o.arc) - 1) // 2) for o in ops], CREAM, .0, .9, sill=False)
    W.face([(-8.48, 12.6, zb), (8.48, 12.6, zb), (8.48, 12.6, zf - .8), (-8.48, 12.6, zf - .8)], CREAM, .85, (0, -1, 0))
    for s in (-1, 1): W.face([(s * 8.48, y0, zb), (s * 8.48, y0, zf), (s * 8.48, 12.6, zf), (s * 8.48, 12.6, zb)], CREAM, .92, (-s, 0, 0))
    for o in ops:
        surround(W, F, o, .16, .12, (CREAM,)); surround(T, F, o, .34, .05, (TEAL, TILE_W, BLUE, TILE_W), start=.16, sub=12, flat=True); surround(W, F, o, .1, .1, (SAND,), start=.5, flat=True)
    # back wall of the portico: doors with fanlights, a row of windows above
    dops = [Op(0, 1.55, y0, 4.5, 6.3, 6), Op(-5.75, 1.05, y0, 4.3, 5.6, 5), Op(5.75, 1.05, y0, 4.3, 5.6, 5)]
    wops = [Op(c, .8, 7.7, 9.9, 11.2, 5) for c in (-5.75, -1.05, 1.05, 5.75)]
    wall(W, Bk, -8.48, 8.48, y0, 6.9, dops, WHITE, .4, .97, sill=False); wall(W, Bk, -8.48, 8.48, 6.9, 12.6, wops, WHITE, .4, .97)
    moulding(W, Bk, -8.48, 8.48, [(6.75, 0), (6.85, .14), (7.05, .14), (7.12, 0)], SAND, ends=False)
    for o, n in zip(dops, (4, 2, 2)):
        door(W, T, GW, Bk, o, .4, 4.35 if o.c == 0 else 4.15, n); surround(T, Bk, o, .3, .05, (TEAL, TILE_W, BLUE, TILE_W), sub=10, flat=True)
    for o in wops:
        pane(GW, T, Bk, o, .4, 3, 3); surround(T, Bk, o, .14, .03, (TEAL, TILE_W), sub=6, flat=True); bx(W, Bk, o.c - o.w - .2, o.c + o.w + .2, o.sill - .15, o.sill, 0, .14, CAP)
    rect(S, F, -4.15, -2.35, y0, y0 + .8, STONE, .03); rect(S, F, 2.35, 4.15, y0, y0 + .8, STONE, .03)
    for x in (-3.25, 3.25, -7.95, 7.95): column(W, x, zf + .26, y0, 7.75, .2)
    # String course carried by the columns, tile frieze, lettering, cornice
    for a, b in ((-8.48, -7.75), (-3.75, -2.75), (2.75, 3.75), (7.75, 8.48)): bx(W, F, a, b, 7.75, 7.95, 0, .62, CAP)
    tiles(T, F, -7.95, -3.55, 11.55, 12.75, .04, 2, border=.09); tiles(T, F, 3.55, 7.95, 11.55, 12.75, .04, 2, border=.09)
    rect(T, F, -7.95, 7.95, 13.1, 14.85, TILE_W, .03)
    for y in (13.02, 14.85): bx(W, F, -8.1, 8.1, y, y + .08, 0, .08, SAND)
    for a, b in ((-7.9, -3.15), (3.15, 7.9)): tiles(T, F, a, b, 13.2, 14.75, .05, 3, (TEAL_L, TILE_W), (TEAL, BLUE))
    letters(T, F, '\uFEAE\uFE92\uFEDB\uFE83 \uFDF2', 0, 13.3, 1.32, .055, TEAL_D)
    moulding(W, F, -8.48, 8.48, [(H - .3, 0), (H - .2, .12), (H, .3), (H + .14, .34), (H + .14, -.5)], CAP)
    bx(W, F, -8.48, 8.48, H, H + .14, -.5, -.02, WHITE, back=True, bot=False); merlons(W, F, -8.4, 8.4, H + .14, d=-.1, pitch=1.2, s=1.05)
    bx(W, F, -8.48, 8.48, yr, H, -.5, -.4, WHITE, back=True, bot=False)
    # Night light: coves under the portico soffit and on the cornice, sconces on the piers
    G = Wall(0, zf - .8, 180); bx(GA, G, -8.3, 8.3, 12.42, 12.56, 0, .14, COVE)
    bx(GA, F, -8.0, 8.0, 14.95, 15.02, .05, .13, COVE, ends=False)
    for x in (-3.55, 3.55): bx(GA, F, x - .12, x + .12, 4.6, 5.1, .03, .2, COVE); bx(T, F, x - .15, x + .15, 4.52, 4.6, .0, .24, BRONZE); bx(T, F, x - .15, x + .15, 5.1, 5.18, 0, .24, BRONZE)


def turret(W, T, x, z, y, s=1.):
    lathe(W, x, z, [(.72 * s, y), (.72 * s, y + .5 * s), (.55 * s, y + .62 * s), (.52 * s, y + 2.3 * s), (.72 * s, y + 2.6 * s), (.72 * s, y + 2.75 * s)], 8, WHITE, math.pi / 8)
    for k in range(0, 8, 2):
        a = k * 45; F = Wall(x + .5 * s * math.sin(math.radians(a)), z + .5 * s * math.cos(math.radians(a)), a)
        o = Op(0, .11 * s, y + .95 * s, y + 1.7 * s, y + 1.98 * s, 2); T.face([F.p(u, v, .012) for u, v in o.line], TEAL_D, 1, F.d(d=1))
    lathe(W, x, z, [(.6 * s * f, y + (2.75 + 1.35 * t) * s) for t, f in (BULB[i] for i in (0, 2, 5, 8, 10))], 10, WHITE)
    lathe(T, x, z, [(.05, y + 4.02 * s), (.11, y + 4.2 * s), (.04, y + 4.36 * s), (.01, y + 4.75 * s)], 6, GOLD, base=True)


def dome(S, W, T, GA, GW):
    x, z, y = 0, -.8, 14.2
    lathe(W, x, z, [(8.55, y), (8.55, y + .9), (8.7, y + 1.0), (8.7, y + 1.14), (8.1, y + 1.3), (7.45, y + 1.35)], 8, CREAM, math.pi / 8)
    for k in range(8):                                              # panels sunk in the octagon
        a = k * 45; R = 8.55 * math.cos(math.pi / 8); F = Wall(x + R * math.sin(math.radians(a)), z + R * math.cos(math.radians(a)), a)
        tiles(T, F, -2.7, 2.7, y + .3, y + .72, .03, border=.05)
    d0, d1, R = y + 1.35, y + 4.2, 7.2
    for k in range(16):
        a = k * 22.5; L = R * math.tan(math.pi / 16); F = Wall(x + R * math.sin(math.radians(a)), z + R * math.cos(math.radians(a)), a)
        o = Op(0, .58, d0 + .5, d0 + 1.6, d0 + 2.25, 3)
        wall(W, F, -L, L, d0, d1 - .3, [o], WHITE, .32); pane(GW, T, F, o, .32, 1, 2); surround(T, F, o, .13, .03, (TEAL, TILE_W), sub=3, flat=True)
        for s in (-1, 1): bx(W, F, s * L - .14 if s > 0 else -L, L if s > 0 else -L + .14, d0, d1 - .3, 0, .13, CREAM, top=False, bot=False)
        moulding(W, F, -L - .02, L + .02, [(d1 - .42, 0), (d1 - .34, .14), (d1 - .14, .14), (d1, .32), (d1 + .1, .32), (d1 + .1, -.4)], CAP, ends=False)
    lathe(GA, x, z, [(7.36, d1 - .47), (7.42, d1 - .4)], 16, COVE, cap=False)
    lathe(T, x, z, [(7.0, d1 + .1), (6.96, d1 + .62), (6.75, d1 + .68)], 48, TEAL, cap=False)
    for i in range(48):                                             # diamonds on the glazed ring under the dome
        a = (i + .5) / 48 * 360; F = Wall(x + 6.985 * math.sin(math.radians(a)), z + 6.985 * math.cos(math.radians(a)), a)
        T.face([F.p(0, d1 + .22, .02), F.p(.22, d1 + .4, .01), F.p(0, d1 + .58, -.005), F.p(-.22, d1 + .4, .01)], TILE_W if i % 2 else SAND)
    cap_dome(W, T, x, z, 6.75, d1 + .62, 6.55, 16, tip=TEAL_L)
    crescent(T, x, 25.55, z, .84)
    for sx in (-1, 1):
        for zz in (-9.6, 7.6): turret(W, T, sx * 7.35, zz, y + .02, 1.05)


def minaret(S, W, T, GA, GW, x, z):
    r, y0, yt = 1.68, 1.65, 10.9
    for a in (0, 90 if x > 0 else 270, 180):                      # the fourth side stands against the portico
        F = Wall(x + r * math.sin(math.radians(a)), z + r * math.cos(math.radians(a)), a)
        if a == 180:
            rect(W, F, -r, r, y0, yt, WHITE)
        else:
            rect(S, F, -r, r, y0, y0 + .8, STONE, .05); S.face([F.p(-r, y0 + .8, .05), F.p(r, y0 + .8, .05), F.p(r, y0 + .88, 0), F.p(-r, y0 + .88, 0)], CAP)
            o, q = Op(0, .85, 6.1, 8.6, 10.0, 5), Op(0, .62, 2.85, 3.95, 4.8, 4)
            wall(W, F, -r, r, y0 + .8, 5.45, [q], WHITE, .3); wall(W, F, -r, r, 5.45, yt, [o], WHITE, .22)
            pane(GW, T, F, q, .3, 1, 2); bx(W, F, -.78, .78, 2.73, 2.85, 0, .12, CAP)
            W.face([F.p(u, v, -.22) for u, v in o.line], CREAM, 1, F.d(d=1)); tiles(T, F, -.6, .6, 6.5, 8.6, -.19, 5, (TEAL_L, TILE_W), (TEAL, BLUE), border=.07)
            surround(W, F, o, .14, .07, (CREAM,)); bx(W, F, -1.1, 1.1, 5.94, 6.1, 0, .14, CAP)
            for s in (-1, 1): bx(W, F, s * 1.5 - .18, s * 1.5 + .18, y0 + .8, yt, 0, .1, WHITE, top=False, bot=False)
        moulding(W, F, -r - .1, r + .1, [(5.25, 0), (5.41, .18), (5.65, .2), (5.71, 0)], SAND, ends=False)
        moulding(W, F, -r - .26, r + .26, [(yt - .45, 0), (yt - .3, .12), (yt - .2, .12), (yt, .28), (yt + .16, .28), (yt + .16, -.6)], CAP, ends=False)
    q = math.pi / 8
    # Square to octagon: broached stage, then the shaft with a round fillet on every arris
    lathe(W, x, z, [(2.02, yt + .16), (2.02, yt + .7), (1.72, yt + 1.3), (1.58, yt + 1.7), (1.58, yt + 1.95), (1.42, yt + 2.1)], 8, WHITE, q)
    lathe(GA, x, z, [(1.86, yt + 1.07), (1.79, yt + 1.21)], 8, COVE, q, cap=False)
    fl = lambda i, k: 1.0 if i % 2 else .955
    lathe(W, x, z, [(1.42, yt + 2.1), (1.36, 20.2)], 16, WHITE, 0, cap=False, wave=lambda i, k: 1.0 if i % 2 else .935)
    lathe(W, x, z, [(1.22, 22.0), (1.14, 27.6)], 16, WHITE, 0, cap=False, wave=lambda i, k: 1.0 if i % 2 else .935)
    for y in (14.6, 17.9):
        lathe(T, x, z, [(1.44, y), (1.44, y + .32)], 16, TEAL, 0, cap=False, wave=lambda i, k: 1.0 if i % 2 else .935)
        for h in (y + .32,): lathe(W, x, z, [(1.4, h), (1.5, h + .02), (1.38, h + .1)], 16, CAP, 0, cap=False, wave=lambda i, k: 1.0 if i % 2 else .935)
    for k in range(4):                                              # slit windows lighting the stair
        a = k * 90; R = 1.43 * .935
        for y in (15.9, 23.3):
            rr = R if y < 20 else 1.2 * .935; F = Wall(x + rr * math.sin(math.radians(a)), z + rr * math.cos(math.radians(a)), a)
            o = Op(0, .15, y, y + .85, y + 1.15, 3); GW.face([F.p(u, v, .01) for u, v in o.line], GLASS, .8, F.d(d=1))
    for y, r0, r1 in ((20.9, 1.36, 2.15), (28.1, 1.15, 1.9)):       # balconies on stepped corbels
        s = (r1 - r0) / 3
        lathe(W, x, z, [(r0, y - .95), (r0 + s, y - .72), (r0 + s, y - .6, CREAM), (r0 + 2 * s, y - .4), (r0 + 2 * s, y - .28, CREAM), (r1, y - .08), (r1, y)], 8, WHITE, q, cap=False)
        lathe(GA, x, z, [(r0 + .06, y - 1.0), (r0 + .1, y - .88)], 16, COVE, cap=False)
        lathe(W, x, z, [(r1 + .08, y), (r1 + .08, y + .16)], 8, CAP, q, base=True)
        A = r1 * math.cos(q); L = r1 * math.sin(q)
        for k in range(8):
            F = Wall(x + A * math.sin(k * math.pi / 4), z + A * math.cos(k * math.pi / 4), k * 45)
            bx(W, F, -L, L, y + 1.02, y + 1.14, -.12, .04, CAP, back=True, ends=False)
            bx(T, F, -L, L, y + .16, y + .4, -.08, 0, TEAL, back=True, ends=False)
            m = 3
            for i in range(m):
                c = -L + (i + .5) * 2 * L / m; bx(W, F, c - .045, c + .045, y + .4, y + 1.02, -.08, 0, WHITE, back=True, top=False, bot=False, ends=False)
            a = k * math.pi / 4 + q; P = Wall(x + (r1 - .04) * math.sin(a), z + (r1 - .04) * math.cos(a), math.degrees(a))
            bx(W, P, -.1, .1, y + .16, y + 1.28, -.1, .08, CAP, back=True, bot=False)
    # Door on each balcony, open lantern of eight columns, ribbed bulb cap after the Mecca minarets
    lathe(W, x, z, [(1.36, 21.0), (1.36, 21.6), (1.22, 22.0)], 16, WHITE, 0, cap=False, wave=lambda i, k: 1.0 if i % 2 else .935)
    lathe(W, x, z, [(.62, 28.2), (.62, 31.0)], 6, SHADE, cap=False)
    R = 1.12
    for k in range(8):
        a = k * math.pi / 4; A = R * math.cos(q); L = R * math.sin(q)
        F = Wall(x + A * math.sin(a), z + A * math.cos(a), k * 45); o = Op(0, L - .12, 28.26, 30.0, 30.55, 2)
        wall(W, F, -L, L, 28.26, 31.0, [o], WHITE, .24, sill=False)
        GW.face([F.p(-.13, 28.9, -.42), F.p(.13, 28.9, -.42), F.p(.13, 30.0, -.42), F.p(-.13, 30.0, -.42)], LAMP)
    lathe(W, x, z, [(1.12, 30.9), (1.38, 31.15), (1.42, 31.3), (1.42, 31.42), (1.05, 31.5), (1.02, 32.3), (1.16, 32.42), (1.16, 32.55)], 8, CAP, q)
    lathe(T, x, z, [(1.05, 31.7), (1.05, 32.1)], 16, TEAL, cap=False)
    cap_dome(W, T, x, z, 1.1, 32.55, 4.1, 8, tip=TEAL_L, skip=3)
    crescent(T, x, 36.65, z, .8)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    B = [Bucket('Stone_Plinth', .86, .0), Bucket('Limestone_White', .78, .0), Bucket('Emerald_Gold_Trim', .42, .2),
         Bucket('Night_Glow_Arch', .5, 0, (1, .86, .58), 1.15), Bucket('Night_Glow_Window', .3, .05, (1, .76, .38), 1.65)]
    court(*B); hall(*B); dome(*B)
    for sx in (-1, 1): minaret(*B, sx * 10.15, 11.25)
    obs = [b.obj() for b in B]
    print('[seoul-central-mosque]', {o.name: len(o.data.polygons) for o in obs}, sum(len(o.data.polygons) for o in obs))
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_apply=True, export_normals=True, export_texcoords=False,
                              export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False)


if __name__ == '__main__':
    export_hero(build, 'seoul-central-mosque')
