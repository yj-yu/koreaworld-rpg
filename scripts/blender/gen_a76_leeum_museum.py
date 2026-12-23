"""Leeum Museum of Art (리움미술관), Hannam-dong, Yongsan-gu, 2004.

37.538480, 126.999080, ry -0.36, ground datum 62.95 m. Two of the three
buildings on the south slope of Namsan, in the game's axes: x east, y up,
z south, metres.

  M1  Mario Botta, in the west: a terracotta box on the high side that runs
      into an inverted cone, both clad in dry fixed terracotta 50 cm tall. The
      box alternates flat panels with strips of cusped tiles, carries a row of
      small volumes along its top edges and has beams across a sunken roof. The
      cone is cusped all round and leans out about 15 degrees; a broad flat
      terracotta rim runs round a sunken grey roof with a skylight in the middle.
  M2  Jean Nouvel, in the middle and east: a glass body on a many sided plan
      with a projecting eave, hung with corroded stainless steel boxes of many
      sizes, over a sunken garden held by gabions. A flat grey roof with a
      second, higher roof slab on it.
  The third building (Rem Koolhaas) is the broad flat one across the way to the
      south, z 22 to 72. The game draws it from its map footprint, so it is not
      in this file. An earlier version put a black box in the west by mistake.

Sources: Esri World Imagery satellite picture, looked at only (plan, roofs,
colours; which building is which follows from it: the terracotta one is plain,
and the two grey ones were told apart by plate size, 13,254 and 5,167 m2 of
floor, news.samsungcnt.com); modulo.net "Leeum, Samsung Museum of Art" (box high,
cone low, flat and trapezoidal terracotta); slideshare 30187933 (50 cm tall
elements, 15 cm wide on the cone, volumes along the top edge, skylight);
brunch.co.kr/@architect-y/1360 (cone, eave, gabions); leeumhoam.org and
koreajoongangdaily.com (materials).

Estimates: every height, the number and place of windows, the layout of the
steel boxes, stairs, railings and trees. The box is about 8 m shorter than in the
picture and turned about 18 degrees toward the x axis, and M2 stops 8 m short in the
north, to stay inside the colliders in landmarks-meta.json. The cusps are
about 30 cm wide, not 15 cm, to save triangles. The terraces keep the levels
that were fitted to the terrain.

Six meshes, one material each. The glow mesh is lit only at night by
src/landmarks/glow.js; its daytime colour is a dark window.

Usage: python scripts/blender/gen_a76_leeum_museum.py [-- out.glb]
"""
import math
import os
import random
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from hero_output import export_hero  # noqa: E402
from hero_pbr import noise  # noqa: E402

TILE = 4.0  # metres covered by one repeat of every surface texture
R = random.Random(76)


def linear(code, k=1.0):
    out = []
    for i in (16, 8, 0):
        c = ((code >> i) & 255) / 255
        c = c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
        out.append(min(1., c * k))
    return tuple(out)


TERRA, TERRA_DK = 0xb5896f, 0x94694f
RUST, RUST_WARM, RUST_DK, STEEL = 0x7f7067, 0x816f63, 0x5c5450, 0x3e3c3b
CONC, CONC_LT, METAL = 0x4a4b4e, 0x5b5c5f, 0x7c8085
PAVE, WALL, COPE, RUBBLE, SOIL = 0xc9c3b7, 0x9d978c, 0xd6d1c6, 0x8f8a80, 0x57503f
PANE = 0x6f8290
LEAF = 0x56663f
TERRA_LT, ROOF_GREEN, ROOF_GREY = 0xb98474, 0x66706a, 0x8a8e88


class Mesh:
    """Separate polygons with a colour, a texture position and optional normals."""

    def __init__(self, name, rough, metal):
        self.name, self.rough, self.metal = name, rough, metal
        self.v, self.f, self.c, self.uv, self.n = [], [], [], [], []

    def poly(self, pts, col, uv=None, k=1., normals=None):
        """pts run counter clockwise seen from outside. k is one shade or one for each corner."""
        a, b, c = (np.array(pts[i], float) for i in (0, 1, 2))
        n = np.cross(b - a, c - b)
        n /= np.linalg.norm(n) or 1
        if uv is None:
            if abs(n[1]) > .7:
                uv = [(p[0] / TILE, -p[2] / TILE) for p in pts]
            else:
                h = math.hypot(n[0], n[2])
                uv = [((p[0] * n[2] - p[2] * n[0]) / h / TILE, p[1] / TILE) for p in pts]
        base = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(base, base + len(pts))))
        self.uv += uv
        self.n += normals or [tuple(n)] * len(pts)
        rgb = linear(col)
        ks = k if isinstance(k, (list, tuple)) else [k] * len(pts)
        self.c += [tuple(min(1., q * s) for q in rgb) + (1.,) for s in ks]

    def box(self, x0, x1, y0, y1, z0, z1, col, sides='nsewt', k=1., low=.86):
        """sides: compass sides, t top, b bottom. low shades the foot of the walls."""
        p = lambda x, y, z: (x, y, z)
        wall = [k * low, k * low, k, k]
        if 's' in sides:
            self.poly([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], col, k=wall)
        if 'n' in sides:
            self.poly([p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0)], col, k=wall)
        if 'e' in sides:
            self.poly([p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1)], col, k=wall)
        if 'w' in sides:
            self.poly([p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0)], col, k=wall)
        if 't' in sides:
            self.poly([p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0)], col, k=k)
        if 'b' in sides:
            self.poly([p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], col, k=k * .55)

    def build(self, color=None, light=None):
        me = bpy.data.meshes.new(self.name)
        # Game axes to Blender axes: the exporter turns them back.
        me.from_pydata([(x, -z, y) for x, y, z in self.v], [], self.f)
        loops = [i for f in self.f for i in f]
        uv = me.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv', [q for i in loops for q in self.uv[i]])
        att = me.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for li, i in enumerate(loops):
            att.data[li].color = self.c[i]
        for p in me.polygons:
            p.use_smooth = True
        me.normals_split_custom_set([(self.n[i][0], -self.n[i][2], self.n[i][1]) for i in loops])

        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        sh = nt.nodes.new('ShaderNodeBsdfPrincipled')
        sh.inputs['Roughness'].default_value = self.rough
        sh.inputs['Metallic'].default_value = self.metal
        nt.links.new(sh.outputs[0], out.inputs[0])
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'
        src = vc.outputs[0]
        if color:
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(color)
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.
            nt.links.new(tex.outputs[0], mix.inputs[6])
            nt.links.new(vc.outputs[0], mix.inputs[7])
            src = mix.outputs[2]
        nt.links.new(src, sh.inputs['Base Color'])
        if light:
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(light)
            nt.links.new(tex.outputs[0], sh.inputs['Emission Color'])
            sh.inputs['Emission Strength'].default_value = 1.5
        me.materials.append(mat)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        return ob


class Face:
    """A vertical wall frame: a runs to the right seen from outside, d outward."""

    def __init__(self, x, z, ux, uz):
        h = math.hypot(ux, uz)
        self.x, self.z, self.ux, self.uz = x, z, ux / h, uz / h

    def p(self, a, y, d=0.):
        return (self.x + self.ux * a - self.uz * d, y, self.z + self.uz * a + self.ux * d)

    def rect(self, m, a0, a1, y0, y1, d, col, k=1., uv=None):
        m.poly([self.p(a0, y0, d), self.p(a1, y0, d), self.p(a1, y1, d), self.p(a0, y1, d)], col, uv, k)

    def bar(self, m, a0, a1, y0, y1, d0, d1, col, sides='lr', k=1.):
        """A box on the wall, front always drawn. l r t b pick the other sides."""
        P = self.p
        self.rect(m, a0, a1, y0, y1, d1, col, k)
        if 'l' in sides:
            m.poly([P(a0, y0, d0), P(a0, y0, d1), P(a0, y1, d1), P(a0, y1, d0)], col, k=k * .92)
        if 'r' in sides:
            m.poly([P(a1, y0, d1), P(a1, y0, d0), P(a1, y1, d0), P(a1, y1, d1)], col, k=k * .92)
        if 't' in sides:
            m.poly([P(a0, y1, d1), P(a1, y1, d1), P(a1, y1, d0), P(a0, y1, d0)], col, k=k)
        if 'b' in sides:
            m.poly([P(a0, y0, d0), P(a1, y0, d0), P(a1, y0, d1), P(a0, y0, d1)], col, k=k * .55)

    def holes(self, m, a0, a1, y0, y1, openings, depth, col, k=1., d=0.):
        """A wall with rectangular openings and their reveals."""
        xs = sorted({a0, a1, *(q for o in openings for q in o[:2])})
        for x0, x1 in zip(xs, xs[1:]):
            y = y0
            for o in sorted((o for o in openings if o[0] <= x0 and o[1] >= x1), key=lambda o: o[2]):
                if o[2] > y:
                    self.rect(m, x0, x1, y, o[2], d, col, k)
                y = o[3]
            if y < y1:
                self.rect(m, x0, x1, y, y1, d, col, k)
        P = self.p
        for b0, b1, h0, h1 in openings:
            i = d - depth
            m.poly([P(b0, h0, d), P(b0, h0, i), P(b0, h1, i), P(b0, h1, d)], col, k=k * .72)
            m.poly([P(b1, h0, d), P(b1, h0, i), P(b1, h1, i), P(b1, h1, d)][::-1], col, k=k * .72)
            m.poly([P(b0, h0, d), P(b1, h0, d), P(b1, h0, i), P(b0, h0, i)], col, k=k * .95)
            m.poly([P(b0, h1, i), P(b1, h1, i), P(b1, h1, d), P(b0, h1, d)], col, k=k * .5)

    def pane(self, m, a0, a1, y0, y1, d, col=0xffffff):
        """One window picture is 4 m wide and one storey high."""
        s = R.random()
        self.rect(m, a0, a1, y0, y1, d, col, 1.,
                  [(s, 0), (s + (a1 - a0) / 4, 0), (s + (a1 - a0) / 4, 1), (s, 1)])

    def curtain(self, m, fm, a0, a1, y0, y1, d, step, col, transoms=(), wide=.07, deep=.14, ends=True):
        self.pane(m, a0, a1, y0, y1, d)
        n = max(1, round((a1 - a0) / step))
        for i in range(n + 1):
            if not ends and i in (0, n):
                continue
            a = a0 + (a1 - a0) * i / n
            self.bar(fm, a - wide / 2, a + wide / 2, y0, y1, d, d + deep, col)
        for y in transoms:
            self.bar(fm, a0, a1, y - .04, y + .04, d, d + deep * .7, col, 't')


def rail(m, pts, y, col=METAL, h=1.05, step=2.4):
    """Flat posts and three bars along a line of plan points."""
    for (xa, za), (xb, zb) in zip(pts, pts[1:]):
        L = math.hypot(xb - xa, zb - za)
        f = Face(xa, za, xb - xa, zb - za)
        for side in (f, Face(xb, zb, xa - xb, za - zb)):
            for t in (.3, .62):
                side.rect(m, 0, L, y + t, y + t + .035, .012, col)
        f.bar(m, 0, L, y + h - .06, y + h, -.03, .03, col, 't')
        Face(xb, zb, xa - xb, za - zb).rect(m, 0, L, y + h - .06, y + h, .03, col)
        n = max(1, round(L / step))
        for i in range(n + 1):
            a = L * i / n
            m.box(*sorted((f.p(a - .025, 0)[0] - .025, f.p(a + .025, 0)[0] + .025)), y, y + h - .05,
                  f.p(a, 0)[2] - .035, f.p(a, 0)[2] + .035, col, 'nsew')


def blob(m, x, y, z, r, tall, col):
    """A leafy lump. Normals point from its centre, so it shades as one mass."""
    t = (1 + 5 ** .5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
         (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6),
         (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7),
         (9, 8, 1)]
    turn = R.random() * 3
    P, N = [], []
    for a, b, c in V:
        q = np.array((a * math.cos(turn) - c * math.sin(turn), b, a * math.sin(turn) + c * math.cos(turn)))
        q /= np.linalg.norm(q)
        s = R.uniform(.62, 1.25)
        P.append((x + q[0] * r * s, y + q[1] * tall * s, z + q[2] * r * s))
        N.append(tuple(q))
    for f in F:
        j = R.uniform(.72, 1.15)
        m.poly([P[i] for i in f], col, [(.02, .02)] * 3, [j * (.6 + .5 * (N[i][1] + 1) / 2) for i in f], [N[i] for i in f])


def tree(m, x, y, z, h, col=LEAF, full=False):
    for i in range(3):
        a, b = i * 2.094, (i + 1) * 2.094
        q = lambda t, r, v: (x + math.cos(t) * r, v, z + math.sin(t) * r)
        m.poly([q(b, .07, y), q(a, .07, y), q(a, .04, y + h * .55), q(b, .04, y + h * .55)], SOIL, [(.02, .02)] * 4)
    lumps = ((.12, .56, .05, .19, .15), (-.13, .68, .1, .18, .16), (.03, .74, -.13, .17, .15), (.02, .88, .03, .13, .12))
    for dx, dy, dz, r, t in lumps if full else ((.03, .6, 0, .24, .24), (-.04, .83, .03, .17, .19)):
        blob(m, x + dx * h, y + h * dy, z + dz * h, h * r, h * t, col)


def steps(m, x0, x1, y0, y1, n, z0, z1, col=PAVE):
    """A straight flight climbing from z0 (or x0 when z is constant) to z1."""
    for i in range(n):
        ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        za, zb = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
        m.poly([(x0, ya, za), (x1, ya, za), (x1, yb, za), (x0, yb, za)], col, k=.72)
        m.poly([(x0, yb, za), (x1, yb, za), (x1, yb, zb), (x0, yb, zb)], col, k=1.02)


# ---------------------------------------------------------------- site


def terrace(stone, x0, x1, z0, z1, foot, top, walls='nsew'):
    stone.box(x0, x1, foot, top - .22, z0, z1, WALL, walls, low=.8)
    stone.box(x0 - .12, x1 + .12, top - .22, top, z0 - .12, z1 + .12, COPE, 'nsewt', low=1.)


def gabion(stone, steel, f, length, y0, y1):
    """Wire cages of broken stone: a crumpled skin, one tone for each stone group."""
    nu, nv = round(length / .85), round((y1 - y0) / .8)
    P = [[f.p(length * i / nu + (R.uniform(-.2, .2) if 0 < i < nu else 0),
              y0 + (y1 - y0) * j / nv + (R.uniform(-.16, .16) if 0 < j < nv else 0),
              .06 + (R.uniform(0, .16) if 0 < i < nu else 0)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            stone.poly([P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], RUBBLE, k=R.uniform(.6, 1.12))
    for a in np.linspace(0, length, round(length / 2.1) + 1):
        f.rect(steel, a - .03, a + .03, y0, y1, .24, STEEL)
    for y in np.linspace(y0, y1, max(2, round((y1 - y0) / 1.6) + 1))[1:]:
        f.rect(steel, 0, length, y - .05, y, .24, STEEL)


def top_of(y):
    return y + {6.2: 2.43, 2.2: 2.43, -.95: 3.88}[y]


def site(M):
    stone, conc, steel, glow = M['stone'], M['conc'], M['steel'], M['glow']
    # Upper and middle terraces, west to east. Levels fitted to the slope.
    terrace(stone, -47.58, -26.42, -14.33, 12.33, .5, 8.85)
    terrace(stone, -26.42, -7.92, -12.58, 13.58, -3.5, 4.85, 'nse')
    terrace(stone, -2.58, 20.58, -25.58, 13.58, -7.5, 3.15)
    stone.box(19.42, 38.58, -10, -2.2, -21.08, 13.08, WALL, 'nw')
    stone.box(19.3, 38.7, -2.2, -1.98, -21.2, 13.2, COPE, 'nsewt', low=1.)
    gabion(stone, steel, Face(20.6, 13.08, 1, 0), 17.98, -7.9, -2.2)
    gabion(stone, steel, Face(38.4, 13.08, 0, -1), 34.1, -7.9, -2.2)
    # A battered foot and a string course break the tall walls on the road side.
    for x0, x1, z, y in ((-47.58, -26.42, 12.33, 6.2), (-26.42, -7.92, 13.58, 2.2), (-2.58, 20.58, 13.58, -.95)):
        f = Face(x0, z, 1, 0)
        f.bar(stone, 0, x1 - x0, y, y + .16, 0, .09, COPE, 'tb')
        for i in range(1, 4):
            a = (x1 - x0) * i / 4
            f.rect(conc, a - .025, a + .025, y - 4, top_of(y), .008, CONC, .6)
    # The way up from the road, between M3 and M1.
    steps(stone, -7.95, -2.55, -2.2, 3.15, 32, 14.4, 4.8)
    stone.poly([(-7.95, 3.15, 4.8), (-2.55, 3.15, 4.8), (-2.55, 3.15, -12.5), (-7.95, 3.15, -12.5)], PAVE)
    stone.box(-7.95, -2.55, -3.5, 3.15, -12.6, -12.5, WALL, 'n')
    for x0, x1 in ((-7.95, -7.55), (-2.95, -2.55)):
        P = lambda x, y, z: (x, y, z)
        a, b = -2.2 + .75, 3.15 + .55
        stone.poly([P(x0, a, 14.46), P(x1, a, 14.46), P(x1, b, 4.8), P(x0, b, 4.8)], COPE)
        stone.poly([P(x0, -7, 14.46), P(x1, -7, 14.46), P(x1, a, 14.46), P(x0, a, 14.46)], WALL)
        stone.poly([P(x1, -2.4, 14.46), P(x1, 2.9, 4.8), P(x1, b, 4.8), P(x1, a, 14.46)], WALL, k=.95)
        stone.poly([P(x0, 2.9, 4.8), P(x0, -2.4, 14.46), P(x0, a, 14.46), P(x0, b, 4.8)], WALL, k=.95)
    stone.poly([(-7.95, -7, 14.4), (-2.55, -7, 14.4), (-2.55, -2.2, 14.4), (-7.95, -2.2, 14.4)], WALL, k=.8)
    # From the court to the middle terrace, and on to the upper one.
    for i in range(10):
        x1 = -4.95 - i * .3
        y1 = 3.15 + 1.7 * (i + 1) / 10
        stone.poly([(x1, y1 - .17, 3.4), (x1, y1 - .17, -1.2), (x1, y1, -1.2), (x1, y1, 3.4)], PAVE, k=.72)
        stone.poly([(x1 - .3, y1, 3.4), (x1, y1, 3.4), (x1, y1, -1.2), (x1 - .3, y1, -1.2)], PAVE, k=1.02)
        for z, n in ((3.4, 's'), (-1.2, 'n')):
            stone.box(x1 - .3, x1, 3.15, y1, z, z, WALL, n)
    for i in range(24):
        x1, y1 = -19.2 - i * .3, 4.85 + 4 * (i + 1) / 24
        stone.poly([(x1, y1 - .1667, 12), (x1, y1 - .1667, 8.6), (x1, y1, 8.6), (x1, y1, 12)], PAVE, k=.72)
        stone.poly([(x1 - .3, y1, 12), (x1, y1, 12), (x1, y1, 8.6), (x1 - .3, y1, 8.6)], PAVE, k=1.02)
    stone.poly([(-26.4, 4.85, 12), (-19.2, 4.85, 12), (-19.2, 5.02, 12), (-26.4, 8.85, 12)], WALL)
    stone.poly([(-19.2, 4.85, 8.6), (-26.4, 4.85, 8.6), (-26.4, 8.85, 8.6), (-19.2, 5.02, 8.6)], WALL)
    # Railings where the drop faces the road.
    rail(conc, [(-47.3, -14), (-47.3, 12.1), (-26.6, 12.1)], 8.85)
    rail(conc, [(-26.2, 13.35), (-8.1, 13.35), (-8.1, 3.6)], 4.85)
    rail(conc, [(-2.35, 4.6), (-2.35, 13.35), (20.35, 13.35)], 3.15)
    rail(conc, [(20.4, 13), (38.45, 13), (38.45, -20.9)], -1.98)
    # Benches, clipped planting and small lights in the terrace walls.
    for x in (3.4, 15.2):
        stone.box(x - 1.1, x + 1.1, 3.15, 3.6, 12.3, 12.85, COPE)
    for x, y, z, h in ((-44.6, 8.85, -8.6, 4.8), (-11.0, 4.85, 11.7, 4.2), (-1.0, 3.15, 11.6, 4.4), (-5.2, 3.15, -9.8, 4.8)):
        stone.box(x - .75, x + .75, y, y + .42, z - .75, z + .75, COPE, 'nsew')
        stone.poly([(x - .75, y + .42, z + .75), (x + .75, y + .42, z + .75), (x + .75, y + .42, z - .75),
                    (x - .75, y + .42, z - .75)], SOIL)
        tree(stone, x, y + .42, z, h, full=True)
    for f, L, y in ((Face(-47.5, 12.33, 1, 0), 21, 7.3), (Face(-26, 13.58, 1, 0), 18, 3.3),
                    (Face(-2.2, 13.58, 1, 0), 22.6, -.6)):
        for i in range(4):
            a = L * (i + .5) / 4
            f.pane(glow, a - .3, a + .3, y, y + .16, .02)


# ---------------------------------------------------------------- M1, Botta


def museum1(M):
    t, stone, glow, conc, glass = (M[k] for k in ('terra', 'stone', 'glow', 'conc', 'glass'))
    cx, cz, y0, y1, r0, r1, ri = -21.9, -1.2, 4.85, 20.2, 7.4, 11.45, 7.7
    # The box runs from its far end E toward the middle of the cone.
    base, eave, half, deep, LB = 8.85, 20.2, 4.8, 2.3, 18.0
    ex, ez = -45.6, 6.6
    L0 = math.hypot(cx - ex, cz - ez)
    dx, dz = (cx - ex) / L0, (cz - ez) / L0
    at2 = lambda a, b: (ex + dx * a - dz * b, ez + dz * a + dx * b)   # a along the box, b to its south side
    south = Face(*at2(0, half), dx, dz)
    north = Face(*at2(LB, -half), -dx, -dz)
    west = Face(*at2(0, -half), -dz, dx)
    tall = [(11.4, 14.4), (15.8, 18.8)]
    for f, L, n, plan in ((south, LB, 5, {0: tall, 2: tall[1:], 3: tall}), (north, LB, 5, {1: tall, 3: tall[1:], 4: tall}),
                          (west, 2 * half, 3, {0: tall, 2: tall})):
        w = L / n
        strip = w * .44
        for i in range(n):
            a = i * w
            m0, m1 = a + strip / 2, a + w - strip / 2
            mid = (m0 + m1) / 2
            cut = [(mid - .32, mid + .32, h0, h1) for h0, h1 in plan.get(i, [])]
            f.holes(t, m0, m1, base, eave, cut, .55, TERRA, R.uniform(.96, 1.04))
            for b0, b1, h0, h1 in cut:
                f.pane(glow, b0, b1, h0, h1, -.52)
                for y in (h0 + 1.0, h0 + 2.0):
                    f.bar(conc, b0, b1, y - .03, y + .03, -.52, -.46, METAL, 't')
        for i in range(n + 1):
            c, h = i * w, strip / 2
            a0, a1 = max(0, c - h), min(L, c + h)
            k = 6 if 0 < i < n else 3
            for j in range(k):
                p0, p1 = a0 + (a1 - a0) * j / k, a0 + (a1 - a0) * (j + 1) / k
                q = (p0 + p1) / 2
                u = (R.randrange(4) + .3) / 4
                for (aa, da), (ab, db), s in (((p0, 0), (q, .13), .94), ((q, .13), (p1, 0), 1.04)):
                    t.poly([f.p(aa, base, da), f.p(ab, base, db), f.p(ab, eave, db), f.p(aa, eave, da)], TERRA,
                           [(u, base / TILE), (u + .03, base / TILE), (u + .03, eave / TILE), (u, eave / TILE)], s)
            # Volumes on the top edge, not where the cone takes over.
            if f is not west and (a1 if f is south else L - a0) > 12.6:
                continue
            f.bar(t, a0, a1, eave, eave + 1.35, -.95, .13, TERRA, 'lrt')
            Face(*f.p(a1, 0, -.95)[::2], -f.ux, -f.uz).rect(t, 0, a1 - a0, eave, eave + 1.35, 0, TERRA, .9)
            f.bar(t, a0, a1, base, base + .3, 0, .16, TERRA_DK, 't', .8)
        f.bar(stone, 0, L, eave - .14, eave, 0, .16, COPE, 'tb')
        t.poly([f.p(0, eave, 0), f.p(L, eave, 0), f.p(L, eave, -.7), f.p(0, eave, -.7)], TERRA)
    # Sunken roof between the walls, beams across it.
    e = half - .7
    P = lambda a, b, y: (at2(a, b)[0], y, at2(a, b)[1])
    fl = eave - deep
    stone.poly([P(.7, e, fl), P(LB, e, fl), P(LB, -e, fl), P(.7, -e, fl)], 0x6e5344)
    t.poly([P(LB, e, fl), P(.7, e, fl), P(.7, e, eave), P(LB, e, eave)], TERRA, k=.75)
    t.poly([P(.7, -e, fl), P(LB, -e, fl), P(LB, -e, eave), P(.7, -e, eave)], TERRA, k=.8)
    t.poly([P(.7, e, fl), P(.7, -e, fl), P(.7, -e, eave), P(.7, e, eave)], TERRA, k=.8)
    for i in range(1, 5):
        a = LB * i / 5
        if a > 14.6:
            break
        for s, k in ((1, .95), (-1, .8)):
            q = [P(a + .22 * s, e * s, eave - .75), P(a + .22 * s, -e * s, eave - .75), P(a + .22 * s, -e * s, eave - .05), P(a + .22 * s, e * s, eave - .05)]
            stone.poly(q, COPE, k=k)
        stone.poly([P(a - .22, e, eave - .05), P(a + .22, e, eave - .05), P(a + .22, -e, eave - .05), P(a - .22, -e, eave - .05)], COPE)

    # The inverted cone, cusped all round.
    n = 190
    at = lambda i, r, y: (cx + r * math.cos(i), y, cz + r * math.sin(i))
    for i in range(n):
        a, b = 2 * math.pi * (i + 1) / n, 2 * math.pi * i / n
        q = (a + b) / 2
        g = math.atan2(math.sin(q) * dx - math.cos(q) * dz, -math.cos(q) * dx - math.sin(q) * dz)
        if abs(g) < .32:                                            # inside the box
            continue
        u = (R.randrange(4) + .3) / 4
        k = R.uniform(.95, 1.05)
        for (p, dp), (s, ds) in (((a, 0), (q, 1)), ((q, 1), (b, 0))):
            t.poly([at(p, r0 + dp * .10, y0), at(s, r0 + ds * .10, y0), at(s, r1 + ds * .15, y1),
                    at(p, r1 + dp * .15, y1)], TERRA,
                   [(u, y0 / TILE), (u + .03, y0 / TILE), (u + .03, y1 / TILE), (u, y1 / TILE)],
                   [k * .8, k * .8, k, k])
    seg = 56

    def ring(m, ra, ya, rb, yb, col, k=1., inward=False, uv=None):
        for i in range(seg):
            a, b = 2 * math.pi * (i + 1) / seg, 2 * math.pi * i / seg
            if inward:
                a, b = b, a
            s = -1 if inward else 1
            slope = np.array((yb - ya, rb - ra), float)
            slope /= np.linalg.norm(slope)
            nr = lambda v: (s * slope[0] * math.cos(v), -s * slope[1], s * slope[0] * math.sin(v))
            m.poly([at(a, ra, ya), at(b, ra, ya), at(b, rb, yb), at(a, rb, yb)], col,
                   uv or [(-a * 11 / TILE, ya / TILE), (-b * 11 / TILE, ya / TILE),
                          (-b * 11 / TILE, yb / TILE), (-a * 11 / TILE, yb / TILE)], k,
                   [nr(a), nr(b), nr(b), nr(a)])

    top = y1 + .7
    ring(t, r1 + .15, y1, r1 + .28, y1 + .02, TERRA_DK, .6)
    ring(t, r1 + .28, y1 + .02, r1 + .4, top, TERRA)
    ring(t, r1 + .4, top, ri, top + .03, TERRA_LT, uv=[(.02, .06), (.22, .06), (.22, .98), (.02, .98)])
    ring(t, ri, top - 1.3, ri, top + .03, TERRA, .8, True)
    stone.poly([at(-2 * math.pi * i / seg, ri, top - 1.3) for i in range(seg)], ROOF_GREEN)
    ring(stone, r0 + .3, y0, r0 + .3, y0 + .2, WALL, .7)
    ring(stone, r0 + .3, y0 + .2, r0, y0 + .2, WALL, .7)
    # Skylight over the rotunda stair.
    yk = top - 1.3
    ring16 = [2 * math.pi * i / 16 for i in range(17)]
    for b, a in zip(ring16, ring16[1:]):
        stone.poly([at(a, 2.2, yk), at(b, 2.2, yk), at(b, 2.2, yk + .5), at(a, 2.2, yk + .5)], COPE)
        glow.poly([at(a, 2.2, yk + .5), at(b, 2.2, yk + .5), at(b, .35, yk + 1.25), at(a, .35, yk + 1.25)], 0xffffff,
                  [(.3, .62), (.4, .62), (.4, .9), (.3, .9)])
        conc.poly([at(a + .025, 2.22, yk + .53), at(a - .025, 2.22, yk + .53), at(a - .1, .35, yk + 1.29),
                   at(a + .1, .35, yk + 1.29)], METAL)
    conc.poly([at(-b, .4, yk + 1.28) for b in ring16[:-1]], METAL)

    # Glazed porch at the foot of the cone, toward the court.
    f = Face(-12.5, 1.6, 0, -1)
    f.curtain(glow, conc, 0, 5.6, y0 + .1, y0 + 3.6, 0, 1.12, STEEL, (y0 + 2.5,))
    f.bar(conc, -.4, 6.0, y0 + 3.6, y0 + 4.0, -1.4, .7, CONC_LT, 'lrtb')
    f.bar(conc, 0, 5.6, y0, y0 + .12, 0, .16, CONC, 't')
    for a in (2.6, 3.0):
        f.bar(conc, a - .02, a + .02, y0 + .9, y0 + 1.7, .15, .2, METAL, 'lr')
    for z, n in ((1.6, 's'), (-4.0, 'n')):
        stone.box(-15.2, -12.5, y0, y0 + 3.6, z, z, WALL, n)


# ---------------------------------------------------------------- M2, Nouvel


def offset(P, d):
    """Move every edge of a plan outward by d (inward when negative)."""
    out = []
    for i, p in enumerate(P):
        a, b = P[i - 1], P[(i + 1) % len(P)]
        u, v = (p[0] - a[0], p[1] - a[1]), (b[0] - p[0], b[1] - p[1])
        lu, lv = math.hypot(*u), math.hypot(*v)
        n0, n1 = (-u[1] / lu, u[0] / lu), (-v[1] / lv, v[0] / lv)
        k = 1 + n0[0] * n1[0] + n0[1] * n1[1]
        out.append((p[0] + d * (n0[0] + n1[0]) / k, p[1] + d * (n0[1] + n1[1]) / k))
    return out


def museum2(M):
    s, stone, glow, glass = M['steel'], M['stone'], M['glow'], M['glass']
    y0, y1, y2 = -1.98, 3.5, 14.3
    edge = lambda P: [(Face(*a, b[0] - a[0], b[1] - a[1]), math.dist(a, b)) for a, b in zip(P, P[1:] + P[:1])]
    # Lower storey in the sunken garden.
    X0, X1, Z0, Z1, C = 20.7, 35.4, -16.4, 10.0, 1.6
    low = [(X0, Z1), (X1 - C, Z1), (X1, Z1 - C), (X1, Z0 + C), (X1 - C, Z0), (X0, Z0)]
    for f, L in edge(low)[:5]:
        f.curtain(glow, s, 0, L, y0 + .15, y1, 0, 1.5, STEEL, (y0 + 2.5,), .06, .12)
        f.bar(s, 0, L, y0, y0 + .16, 0, .12, RUST_DK, 't')
    for z in (-15, -8.5, -2, 4.5):
        s.box(36.9, 37.2, y0, y1, z - .15, z + .15, STEEL, 'nsew')
    # The body: a many sided plan under a thin eave.
    eaves = [(4.6, 9.8), (34.2, 12.5), (38.4, 5.4), (38.4, -12.6), (31.4, -19.8), (18.8, -23.9), (11.0, -23.9), (11.0, -12.0), (-.9, -8.8)]
    body = offset(eaves, -1.5)
    tones = [RUST, RUST_WARM, RUST_DK, 0x6f665f]
    for i, (f, L) in enumerate(edge(body)):
        back = i in (6, 7)
        f.bar(s, 0, L, 3.0, y1, -.1, .22, RUST_DK, 'tb')
        if back:
            f.pane(glow, 0, L, y1, y2, 0)
        else:
            f.curtain(glow, s, 0, L, y1, y2, 0, 1.55, STEEL, (y1 + 2.7, y1 + 6.8), .06, .12)
        if L < 6:
            continue
        # Steel boxes: no two alike, glass between them. The ground floor stays open on the court.
        a = -.35
        while a < L - 1.8:
            w = min(R.uniform(2.4, 4.8), L + .35 - a)
            open_low = i in (0, 8) and f.p(a, 0)[0] < 19
            lo = R.uniform(6.6, 7.4) if open_low else R.uniform(3.8, 5.0)
            hi = R.uniform(12.6, 13.9)
            cut = R.uniform(8.2, 10.4) if w > 2.8 and not (open_low and R.random() < .6) else None
            for h0, h1 in ([(lo, cut), (cut + R.uniform(.4, 1.0), hi)] if cut else [(lo, hi)]):
                d, tone, k = R.uniform(.55, 1.38), R.choice(tones), R.uniform(.92, 1.08)
                b0, b1 = a, a + w - (R.uniform(0, .9) if cut else 0)
                if b1 - b0 > 3.3 and h1 - h0 > 2.8 and not back:    # a deep slot window in the larger boxes
                    c = b0 + (b1 - b0) * R.choice((.3, .68))
                    f.holes(s, b0, b1, h0, h1, [(c - .28, c + .28, h0 + .5, h1 - .5)], .5, tone, k, d)
                    f.pane(glow, c - .28, c + .28, h0 + .5, h1 - .5, d - .48)
                    q = f.p
                    s.poly([q(b0, h0, 0), q(b0, h0, d), q(b0, h1, d), q(b0, h1, 0)], tone, k=.9 * k)
                    s.poly([q(b1, h0, d), q(b1, h0, 0), q(b1, h1, 0), q(b1, h1, d)], tone, k=.9 * k)
                    s.poly([q(b0, h1, d), q(b1, h1, d), q(b1, h1, 0), q(b0, h1, 0)], tone, k=k)
                    s.poly([q(b0, h0, 0), q(b1, h0, 0), q(b1, h0, d), q(b0, h0, d)], tone, k=.5)
                else:
                    f.bar(s, b0, b1, h0, h1, 0, d, tone, 'lrtb', k)
            a += w + R.uniform(.35, 1.1)
    s.poly([(x, 3.0, z) for x, z in body][::-1], RUST_DK, k=.6)
    # Doors from the court under a steel canopy.
    f, L = edge(body)[0]
    f.bar(s, 3.2, 8.4, 6.1, 6.3, 0, 1.45, STEEL, 'lrtb')
    for a in (4.6, 6.1, 7.6):
        f.bar(s, a - .06, a + .06, 3.15, 6.1, 0, .22, STEEL)
    # Eave and the flat roof with a higher slab on it.
    for f, L in edge(eaves):
        f.rect(s, 0, L, y2, y2 + .55, 0, RUST_DK)
    s.poly([(x, y2, z) for x, z in body][::-1], RUST_DK, k=.5)
    inner = offset(eaves, -.45)
    for i in range(len(eaves)):
        j = (i + 1) % len(eaves)
        p, q, u, v = eaves[i], eaves[j], inner[j], inner[i]
        s.poly([(p[0], y2 + .55, p[1]), (q[0], y2 + .55, q[1]), (u[0], y2 + .55, u[1]), (v[0], y2 + .55, v[1])], RUST_DK, k=1.3)
        p, q, u, v = eaves[i], eaves[j], body[j], body[i]
        s.poly([(v[0], y2, v[1]), (u[0], y2, u[1]), (q[0], y2, q[1]), (p[0], y2, p[1])], RUST_DK, k=.6)
    stone.poly([(x, y2 + .54, z) for x, z in inner], ROOF_GREY)
    ya, yb = y2 + .54, y2 + 2.3
    slab = [(12.2, 5.2), (25.4, 5.2), (25.4, -20.2), (13.2, -20.2), (13.2, -7.6), (7.6, -7.6), (7.6, -.6), (12.2, -.6)]
    for f, L in edge(slab):
        f.rect(stone, 0, L, ya, yb, 0, ROOF_GREY, .8)
        f.bar(stone, 0, L, yb, yb + .18, -.3, .08, ROOF_GREY, 'tb', 1.15)
    stone.poly([(x, yb + .02, z) for x, z in slab], ROOF_GREY, k=.92)
    glass.box(8.3, 12.6, yb, yb + .22, -6.9, -1.3, 0x5c6b70)
    glass.box(21.6, 23.4, yb, yb + .22, -19.4, -12.0, 0x5c6b70)
    for a, b in ((9.7, 0), (11.2, 0)):
        s.box(a - .05, a + .05, yb, yb + .26, -6.9, -1.3, STEEL)
    for x, z, w, d, h in ((16.2, -15.4, 3.0, 2.2, 1.3), (20.6, 1.6, 2.4, 2.4, 1.6)):
        s.box(x - w / 2, x + w / 2, yb, yb + h, z - d / 2, z + d / 2, METAL)
    # Low shrubs along the gabion edge.
    for x in (22.3, 24.2, 26.0, 33.8, 35.6):
        blob(stone, x, -1.75, 12.3, .75, .75, 0x5d6c42)


# ---------------------------------------------------------------- textures


def pictures(folder):
    """Five small seamless pictures. All are near white: vertex colours carry the hue."""
    rng = np.random.default_rng(76)
    N = 256
    px = N / TILE

    def wrap(cell, octaves=4, stretch=(1, 1)):
        n = noise(rng, N * 2, N * 2, cell, octaves, stretch)
        w = np.clip(np.linspace(0, 1, N), 0, 1)
        a = n[:N, :N] * (1 - w) + n[:N, N:] * w
        b = n[N:, :N] * (1 - w) + n[N:, N:] * w
        a = a * w[:, None] + b * (1 - w[:, None])
        return (a - a.mean()) / (a.std() + 1e-6)

    def save(name, img):
        path = os.path.join(folder, name + '.jpg')
        pic = Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8))
        if name == 'conc':  # near black, 128 px is enough
            pic = pic.resize((128, 128), Image.LANCZOS)
        pic.save(path, quality=88)
        return path

    col = lambda v, tint=(1, 1, 1): np.repeat(v[..., None], 3, 2) * np.array(tint)
    out = {}
    # Terracotta, 50 cm courses, 1 m panels, tone changes from piece to piece.
    v = .86 + .02 * wrap(5, 2)
    tint = np.zeros((N, N, 3))
    for j in range(8):
        for i in range(4):
            cut = (slice(j * 32, j * 32 + 32), slice(i * 64, i * 64 + 64))
            k = rng.uniform(-.09, .09)
            v[cut] += k
            tint[cut] = (0, -k * .12, -k * .25)
        v[j * 32] *= .52
        v[j * 32 + 1] *= .8
        v[j * 32 + 31] *= 1.05
    for i in range(4):
        v[:, i * 64] *= .62
    out['terra'] = save('terra', col(v) + tint)
    # Corroded stainless steel: sheets 2 m by 1 m, blooms and faint runs.
    b, run = wrap(34, 5), wrap(26, 3, (5, .35))
    v = .78 + .028 * b + .022 * run + .02 * wrap(3, 1)
    img = col(v)
    img[..., 0] += .03 * np.clip(b, 0, 2)
    img[..., 2] -= .025 * np.clip(b, 0, 2)
    for j in range(4):
        for i in range(2):
            img[j * 64:j * 64 + 64, i * 128:i * 128 + 128] *= rng.uniform(.88, 1.08)
        img[j * 64] *= .5
        img[j * 64 + 1] *= 1.12
    img[:, ::128] *= .5
    out['steel'] = save('steel', img)
    # Fair faced concrete: 2 m by 1 m formwork with tie holes.
    v = 0.8 + .02 * wrap(40, 5) + .018 * wrap(20, 3, (6, .4)) + .015 * wrap(3, 1)
    yy, xx = np.mgrid[:N, :N]
    for j in range(4):
        for i in range(2):
            v[j * 64:j * 64 + 64, i * 128:i * 128 + 128] *= rng.uniform(.92, 1.07)
            for a in (.5, 1.5):
                for h in (.25, .75):
                    d = np.hypot(xx - (i * 128 + a * px), yy - (j * 64 + h * px))
                    v[d < 1.9] *= .5
        v[j * 64] *= .62
    v[:, ::128] *= .62
    out['conc'] = save('conc', col(v))
    # Granite: 50 cm courses, 1 m blocks in running bond.
    v = .84 + .03 * wrap(30, 4) + .035 * wrap(2.2, 1)
    for j in range(8):
        for i in range(4):
            a = (i * 64 + (j % 2) * 32) % N
            x = np.arange(a, a + 64) % N
            v[j * 32:j * 32 + 32, x] *= rng.uniform(.9, 1.07)
            v[j * 32:j * 32 + 32, a] *= .66
        v[j * 32] *= .6
    # A plain white corner for leaves and soil.
    v[-9:, :9] = 1
    out['stone'] = save('stone', col(v, (1, .99, .97)))
    # A gallery behind glass, 4 m by one storey: by day dark, at night lit from above.
    n = 128
    Y = np.linspace(1, 0, n)[:, None] * np.ones((1, n))
    x = np.linspace(0, 1, n, endpoint=False)[None] * np.ones((n, 1))
    lit = .3 + .42 * Y ** 1.5
    for c0 in (.18, .52, .86):
        lit += .34 * np.exp(-((x - c0) / .1) ** 2) * np.clip(Y, .2, 1) ** 2
    room = np.ones_like(lit)
    room[Y < .1] = .55
    for a, b, h0, h1, k in ((.08, .27, .3, .68, .5), (.42, .62, .22, .72, .62), (.74, .8, .1, 1, .55), (.9, .97, .32, .6, .5)):
        room[(x > a) & (x < b) & (Y > h0) & (Y < h1)] = k
    room[Y > .95] = 1.5
    night = lit * room
    out['night'] = save('night', night[..., None] * np.array((1., .86, .66)))
    sky = .13 + .13 * Y
    day = sky + .07 * room * (1 - Y)
    out['day'] = save('day', day[..., None] * np.array((.82, .98, 1.12)) * 1.15)
    return out


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M = {'terra': Mesh('LEEUM_Botta_Terracotta', .82, 0), 'steel': Mesh('LEEUM_Nouvel_Rusted_Steel', .55, .35),
         'conc': Mesh('LEEUM_Koolhaas_Black_Conc', .7, .05), 'stone': Mesh('LEEUM_Stone_Terrace', .85, 0),
         'glass': Mesh('LEEUM_Museum_Glass', .12, .4), 'glow': Mesh('LEEUM_Gallery_Glow', .12, .1)}
    site(M)
    museum1(M)
    museum2(M)
    with TemporaryDirectory() as tmp:
        pic = pictures(tmp)
        total = 0
        for key, m in M.items():
            m.build(pic['day'] if key == 'glow' else pic.get(key), pic['night'] if key == 'glow' else None)
            tris = sum(len(f) - 2 for f in m.f)
            total += tris
            print(f'  {m.name}: {tris} triangles')
        print(f'[leeum-museum] {total} triangles')
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True, export_apply=True,
                                  export_normals=True, export_texcoords=True, export_tangents=False,
                                  export_vertex_color='MATERIAL', export_materials='EXPORT', export_image_format='AUTO',
                                  export_lights=False, export_cameras=False, export_animations=False)


if __name__ == '__main__':
    export_hero(build, 'leeum-museum')
