"""
Sarang Church, Seocho (서초 사랑의교회), Banpo-daero 121, completed 2013.

  /tmp/bv/bin/python scripts/blender/gen_a58_sarang_church.py -- out.glb   (raw file to inspect)
  /tmp/bv/bin/python scripts/blender/gen_a58_sarang_church.py              (compressed, in place)

Facts and where they come from
  - North mission centre with 8 storeys, south building with 14 storeys, sanctuary underground:
    opening reports of Nov 2013 (nocutnews.co.kr 1138369, newsnnet.com 1368).
  - The building above ground wraps a central plaza; a separate slender bell and clock tower in red
    clay brick and travertine carries the cross, with aluminium gates at its foot: SEGD project text
    (segd.org, SaRang Global Mission Center Clock Tower).
  - Seen in a satellite picture (Esri World Imagery, looked at, not stored): straight service spine
    on the west side of both buildings, round court bitten out of the facing ends, white roof plate
    with an oval opening on the north building, deck terrace, crescent glass penthouse, chillers and
    stepped rim bands on the south building, rounded south east corner with cream horizontal bands,
    teal glass in the court, a low curved link on the west side, the tower at the court mouth.
Estimates: every height (75 m and 48.5 m kept from the map data, storey heights divided from them,
  tower about 62 m from its lean in the picture), glass module, colours, entrances, planting, clock.
Plan: outlines measured from the same picture. Roof points were shifted back to the ground by the
  lean of the walls (0.4 m a metre of height, checked with the bell tower, whose foot is visible).
  The two buildings stand 60 m apart around a long court, 150 m from end to end. The south
  building came out 5 m further west than the lane behind it in the map data, so its west side is
  held at the lane. The low link on the west side is mostly in shadow there: its height is a guess.
Ground: the game terrain falls about 7 m from north west to south, relative to the model origin.
  The court lies at 0.8, rises to 2.35 along the link, and a lower forecourt at -1.6 serves the
  south building. Broad steps join them and the pavement (estimates). PLAT holds the walking
  surfaces and COLL the walls for landmarks-meta.json (run with --meta to print them).
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, str(Path(__file__).parent))
from hero_output import export_hero

CREAM, WHITE, STONE = 0xcfc6b2, 0xe3e4e2, 0xa9a59b
TEAL, SLATE, DARK = 0x527371, 0x4a6068, 0x1c2a30
SKIRT, PAVE, PAVE2 = 0x3b3d40, 0x98958d, 0x7d7b75
BRICK, TRAV = 0x86594a, 0xc9bda5
STEEL, ALU, PLANT = 0x6d757c, 0xaab0b4, 0x565b5e
DECK, GREEN, ROOF = 0x7a6455, 0x46573a, 0x8b8b86


def lin(h, s=1.0):
    out = []
    for k in (16, 8, 0):
        c = ((h >> k) & 255) / 255
        out.append(min(1, (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * s))
    return (*out, 1)


class Bucket:
    """One material, one primitive. Points are (x east, y up, z south) in metres."""

    def __init__(self, name, rough, metal, glow=None, power=0):
        self.name, self.rough, self.metal, self.glow, self.power = name, rough, metal, glow, power
        self.v, self.f, self.c = [], [], []

    def poly(self, pts, col, s=1.0):
        i = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.c.append(lin(col, s))

    def box(self, x0, x1, y0, y1, z0, z1, col, s=1.0, skip=''):
        """skip: any of n s e w t b, faces nobody sees."""
        F = {'s': ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)),
             'n': ((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)),
             'e': ((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)),
             'w': ((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)),
             't': ((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)),
             'b': ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1))}
        for k, q in F.items():
            if k not in skip:
                self.poly(q, col, s)

    def cap(self, loops, y, col, s=1.0, up=True):
        """Flat polygon with holes at height y."""
        flat = [p for l in loops for p in l]
        for t in tessellate_polygon([[Vector((x, z, 0)) for x, z in l] for l in loops]):
            a, b, c = (flat[i] for i in t)
            cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if abs(cr) < 1e-6:
                continue
            if (cr > 0) == up:
                b, c = c, b
            self.poly([(p[0], y, p[1]) for p in (a, b, c)], col, s)

    def object(self):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.v, [], self.f)
        a = m.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for p, c in zip(m.polygons, self.c):
            for l in p.loop_indices:
                a.data[l].color = c
        t = bpy.data.materials.new(self.name)
        t.use_nodes = True
        t.use_backface_culling = True
        n = t.node_tree
        b = n.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = self.rough
        b.inputs['Metallic'].default_value = self.metal
        if self.glow:
            b.inputs['Emission Color'].default_value = (*self.glow, 1)
            b.inputs['Emission Strength'].default_value = self.power
        k = n.nodes.new('ShaderNodeVertexColor')
        k.layer_name = 'Color'
        n.links.new(k.outputs['Color'], b.inputs['Base Color'])
        m.materials.append(t)
        o = bpy.data.objects.new(self.name, m)
        bpy.context.collection.objects.link(o)
        return o


def export(buckets, out):
    n = sum(len(b.object().data.loop_triangles) or sum(len(f) - 2 for f in b.f) for b in buckets)
    print(out, n, 'triangles', {b.name: sum(len(f) - 2 for f in b.f) for b in buckets})
    bpy.ops.export_scene.gltf(
        filepath=str(out), export_format='GLB', export_yup=True, export_normals=True,
        export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_texcoords=False, export_tangents=False, export_animations=False)


def bez(a, c, b, n):
    """Quadratic curve without its first point."""
    return [tuple((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i] for i in (0, 1))
            for t in (k / n for k in range(1, n + 1))]


def offset(P, d, closed=True):
    """Move a line outwards by d (inwards if negative). Outlines run west side first, southwards."""
    n, out = len(P), []
    for i, p in enumerate(P):
        N = []
        for a, b in ((i - 1, i), (i, i + 1)):
            if not closed and (a < 0 or b >= n):
                continue
            q, r = P[a % n], P[b % n]
            L = math.dist(q, r)
            N.append(((q[1] - r[1]) / L, (r[0] - q[0]) / L))
        x, z = sum(k[0] for k in N), sum(k[1] for k in N)
        L = math.hypot(x, z)
        k = d / max(.45, (x * N[0][0] + z * N[0][1]) / L) / L
        out.append((p[0] + x * k, p[1] + z * k))
    return out


def wall(B, P, y0, y1, col, s=1.0, closed=True, inside=False):
    n = len(P)
    for i in range(n if closed else n - 1):
        a, b = P[i], P[(i + 1) % n]
        q = [(a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]), (b[0], y0, b[1])]
        B.poly(q[::-1] if not inside else q, col, s)


def ledge(B, P, Q, y, col, up, s=1.0, closed=True):
    """Flat strip between the line P and the line Q outside it."""
    n = len(P)
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        q = [(P[i][0], y, P[i][1]), (Q[i][0], y, Q[i][1]), (Q[j][0], y, Q[j][1]), (P[j][0], y, P[j][1])]
        B.poly(q if up else q[::-1], col, s)


def rim(B, P, y0, y1, thick, col, s=1.0, closed=True):
    """Parapet with real thickness, standing on the line."""
    Q = offset(P, -thick, closed)
    wall(B, P, y0, y1, col, s, closed)
    wall(B, Q, y0, y1, col, s * .9, closed, inside=True)
    ledge(B, Q, P, y1, col, True, s * 1.04, closed)


def along(P, step, closed=True):
    """Points with outward normals every step metres, corners left free."""
    n = len(P)
    for i in range(n if closed else n - 1):
        a, b = P[i], P[(i + 1) % n]
        L = math.dist(a, b)
        k = max(1, round(L / step))
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        for j in range(k):
            yield i, a[0] + ux * L * j / k, a[1] + uz * L * j / k, ux, uz, L / k


def fin(B, x, z, ux, uz, y0, y1, w, d, col, s=1.0):
    """Upright mullion: a face and two cheeks."""
    nx, nz = -uz, ux
    p = lambda a, o, y: (x + ux * a + nx * o, y, z + uz * a + nz * o)
    h = w / 2
    B.poly([p(h, d, y0), p(-h, d, y0), p(-h, d, y1), p(h, d, y1)][::-1], col, s)
    B.poly([p(-h, 0, y0), p(-h, d, y0), p(-h, d, y1), p(-h, 0, y1)][::1], col, s * .8)
    B.poly([p(h, d, y0), p(h, 0, y0), p(h, 0, y1), p(h, d, y1)][::1], col, s * .8)


def tower(M, P, y0, floors, h, glass, band, shades, solid, rnd, base=5.6):
    """Glass skin with a projecting band at every floor, mullions and lit rooms.
    shades: sides with an extra sun blade. solid: sides with stone spandrels."""
    skin, metal, glow = M['glass'], M['white'], M['glow']
    n = len(P)
    out, thin = offset(P, .55), offset(P, .4)
    top = y0 + floors * h
    for f in range(floors):
        a = y0 + f * h
        b = a + h
        for i in range(n):
            j = (i + 1) % n
            if f % 2 == 0:
                wall(skin, [P[i], P[j]], a, min(a + 2 * h, top), glass, .85 + .3 * rnd.random(), False)
            e = [P[i], P[j]]
            if i in solid:
                wall(M['stone'], offset(e, .12, False), b - 2.3, b + .6 if f < floors - 1 else b, STONE, 1, False)
                continue
            o = [out[i], out[j]]
            hi, lo = b + .25, b - .6
            wall(metal, o, lo, hi, band, 1, False)
            ledge(metal, e, o, lo, band, False, .72, False)
            ledge(metal, e, o, hi, band, True, 1, False)
            if i in shades and f:
                t = [thin[i], thin[j]]
                m = a + h * .53
                wall(metal, t, m, m + .16, band, .94, False)
    for i, x, z, ux, uz, step in along(P, 2.25):
        if i in solid:
            continue
        fin(M['steel'], x, z, ux, uz, y0, top, .09, .2, STEEL)
        for f in range(1, floors):
            if rnd.random() < .17:
                a = y0 + f * h
                q = [(x + ux * .1, z + uz * .1), (x + ux * (step - .1), z + uz * (step - .1))]
                wall(glow, offset(q, .04, False), a + .3, a + h - .65, glass, 1.05, False)
    return top


def doors(M, x, z, ux, uz, pairs, y, h=2.6):
    """Row of double glass doors in a steel frame standing in front of the skin, with a canopy."""
    w = 2.1 * pairs
    st, gl = M['steel'], M['glow']
    nx, nz = -uz, ux
    P = lambda a, o: (x + ux * a + nx * o, z + uz * a + nz * o)
    L = [P(-w / 2, .5), P(w / 2, .5)]
    wall(gl, L, y, y + h, 0x4d6468, 1, False)
    wall(st, [P(-w / 2, .56), P(w / 2, .56)], y + h, y + h + .35, DARK, 1, False)
    for k in range(pairs * 2 + 1):
        a = -w / 2 + k * 1.05
        q = P(a, .5)
        fin(st, q[0], q[1], ux, uz, y, y + h, .12 if k % 2 == 0 else .06, .1, DARK)
        if k % 2:
            for s in (-.13, .13):
                q = P(a + s, .52)
                fin(st, q[0], q[1], ux, uz, y + .75, y + 1.65, .04, .08, ALU, 1.2)
    c = [P(-w / 2 - .9, .3), P(w / 2 + .9, .3), P(w / 2 + .9, 3.2), P(-w / 2 - .9, 3.2)]
    y1 = y + h + .75
    wall(M['white'], c[::-1], y1, y1 + .32, WHITE, .95)
    M['white'].cap([c], y1 + .32, WHITE)
    M['white'].cap([c], y1, WHITE, .7, up=False)
    e = [P(-w / 2 - .4, 1.9), P(w / 2 + .4, 1.9), P(w / 2 + .4, 2.15), P(-w / 2 - .4, 2.15)]
    gl.cap([e], y1 - .02, 0xb9b2a2, 1, up=False)
    for a in (-w / 2 - .6, w / 2 + .6):
        q = P(a, 2.9)
        st.box(q[0] - .09, q[0] + .09, y, y1, q[1] - .09, q[1] + .09, STEEL, 1, 'tb')


def bell_tower(M, cx, cz, y0):
    """Brick and travertine clock tower with the cross. Height and clock are estimates."""
    st, sl, lt = M['stone'], M['steel'], M['glow']
    r, p, top = 1.75, .62, 55.0
    st.box(cx - 2.3, cx + 2.3, y0, y0 + .5, cz - 2.3, cz + 2.3, TRAV, .8, 'b')
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = cx + sx * (r - p / 2), cz + sz * (r - p / 2)
            for k in range(5):
                a = y0 + .5 + k * 10.8
                st.box(x - p / 2, x + p / 2, a, a + 10.8, z - p / 2, z + p / 2, BRICK, .9 + .12 * ((k * 7 + sx + 2 * sz) % 3) / 2, 'tb')
    i = r - .3
    st.box(cx - i, cx + i, y0 + .5, 49, cz - i, cz + i, TRAV, .95, 'b')
    for k in range(1, 10):
        a = y0 + .5 + k * 5.4 - .2
        st.box(cx - r - .06, cx + r + .06, a, a + .4, cz - r - .06, cz + r + .06, TRAV, 1.08)
    # slots, clock faces and gate panels on four sides
    for q in range(4):
        c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[q]
        def pt(a, o, y):
            return (cx + c * o - s * a, y, cz + s * o + c * a)
        def face(B, a0, a1, b0, b1, o, col, sh=1.0):
            B.poly([pt(a1, o, b0), pt(a0, o, b0), pt(a0, o, b1), pt(a1, o, b1)], col, sh)
        for k in range(1, 8):
            face(M['glass'], -.28, .28, y0 + 1.3 + k * 5.4, y0 + 4.9 + k * 5.4, i + .02, DARK)
        face(sl, -1.0, 1.0, y0 + .5, y0 + 4.6, i + .06, ALU, .8)
        for k in range(5):
            face(sl, -.88, .88, y0 + .8 + k * .75, y0 + 1.3 + k * .75, i + .09, ALU, 1.15 if k % 2 else .95)
        face(sl, -.03, .03, y0 + .5, y0 + 4.6, i + .12, DARK)
        yc, R = 46.3, 1.35
        ring = [(R * math.sin(t * math.pi / 8), R * math.cos(t * math.pi / 8)) for t in range(16)]
        lt.poly([pt(-a, r + .1, yc + b) for a, b in ring][::-1], 0xd6d1c4)
        st.poly([pt(-a * 1.13, r + .08, yc + b * 1.13) for a, b in ring][::-1], DARK)
        for t in range(12):
            a, b = math.sin(t * math.pi / 6), math.cos(t * math.pi / 6)
            u, v = b * .05, -a * .05
            st.poly([pt(-(a * f + g * u), r + .12, yc + b * f + g * v) for f, g in ((1.0, 1), (1.0, -1), (1.25, -1), (1.25, 1))][::-1], DARK)
        for a, b, L in ((-.87, .5, .75), (.5, .87, 1.0)):
            u, v = b * .06, -a * .06
            st.poly([pt(-(a * f + g * u), r + .14, yc + b * f + g * v) for f, g in ((-.15, 1), (-.15, -1), (L, -1), (L, 1))][::-1], DARK)
    # open belfry, cap, cross
    st.box(cx - .75, cx + .75, 49.8, 51.0, cz - .75, cz + .75, 0x7a6233, .9)
    st.box(cx - r - .15, cx + r + .15, top, top + .5, cz - r - .15, cz + r + .15, TRAV, 1.05)
    sl.box(cx - .16, cx + .16, top + .5, top + 6.6, cz - .16, cz + .16, ALU, 1.1, 'b')
    sl.box(cx - .14, cx + .14, top + 4.0, top + 4.32, cz - 1.5, cz + 1.5, ALU, 1.1)
    for s in (-1, 1):
        x = cx + s * .19
        for z0, z1, a, b in ((-.1, .1, .6, 6.5), (-1.42, 1.42, 4.06, 4.26)):
            q = [(x, top + a, cz + z1), (x, top + a, cz + z0), (x, top + b, cz + z0), (x, top + b, cz + z1)]
            M['cross'].poly(q if s > 0 else q[::-1], 0xdadcda)


def door(M, P, near, pairs, y):
    """Doors on the side of the outline P that passes closest to a point."""
    a, b = min(zip(P, P[1:]), key=lambda e: math.dist(((e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2), near))
    L = math.dist(a, b)
    doors(M, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / L, (b[1] - a[1]) / L, pairs, y)


def tree_ring(S, x, z, y):
    """Stone ring for a street tree. The game plants its own trees there (treePts)."""
    S.box(x - .9, x + .9, y, y + .35, z - .9, z + .9, TRAV, .85, 'bt')
    S.cap([[(x - .9, z - .9), (x - .9, z + .9), (x + .9, z + .9), (x + .9, z - .9)]], y + .35, 0x54493c)


Y0, YW, YS = .8, 2.35, -1.6         # court, court along the link, forecourt of the south building
SITE = [(-22.3, -48), (-22.3, 50.4), (5, 50.4), (5, 40), (19.5, 40), (19.5, -39), (8, -52)]
APRON = [(2, 44), (2, 99.4), (13, 99.4), (21.8, 93), (21.8, 44)]
# outlines, west side first and southwards
NO = [(-22.2, -47.3), (-22.2, -17.6), (-13.4, -16.8)] + bez((-13.4, -16.8), (-8.5, -27.5), (1, -22.2), 5)
NO += bez((1, -22.2), (8.6, -29), (6.2, -39), 4) + bez((6.2, -39), (1.5, -51.6), (-11, -51.6), 4)
SO = [(-22.8, 42.2), (-22.8, 84.6), (-2.7, 96.8)] + bez((-2.7, 96.8), (19.5, 100), (18.4, 82), 6)
SO += bez((18.4, 82), (16.8, 63), (6.3, 40.2), 4) + bez((6.3, 40.2), (-8.5, 57.5), (-19.5, 42.2), 6)
LINK = [(-21.4, -17.2), (-21.4, 42.2), (-14.6, 45)] + bez((-14.6, 45), (-11, 14), (-13.4, -16.8), 6)
RY = .379
TREES = [(16.2, 14.5), (16.2, 21), (16.2, 27.5), (16.2, 34), (19.8, 54), (20.3, 62), (20.6, 88), (13, -30), (14.5, -23)]

HEIGHTS = (8.2, 8.8, 8.4, 9.2, 6.8, 7.4, 7.2, 7.6, 7.2)     # they stand on the terrain, up to 2 m below the paving


def level(z):
    return YS if z > 44 else Y0


def collisions():
    tidy = lambda P: [[round(x, 2), round(z, 2)] for x, z in P]
    out = [{'pts': tidy(NO), 'h': 48.5}, {'pts': tidy(SO), 'h': 75}, {'pts': tidy(LINK), 'h': 20}]
    out += [[13.1, 17.7, -8.6, -4, 62]]
    out += [[16.7, 18.1, a, b, 1.8] for a, b in PLANTERS]
    out += [[19.5, 19.9, 39.6, 45, 1.3], [19.3, 22.6, -20.4, -20, 1.25], [19.3, 22.6, -10, -9.6, 1.25]]
    out += [[x - .3, x + .3, z - .3, z + .3, round(level(z) + 4, 2)] for x, z in TREES]
    return out


def world(P):
    c, s = math.cos(RY), math.sin(RY)
    return [[round(x * c + z * s, 2), round(-x * s + z * c, 2)] for x, z in P]


def surfaces():
    """Walking surfaces: polygons turned to world axes, height as a plane where they slope."""
    flat = lambda P, y: {'pts': world(P), 'h': y, 'slope': [y, 0, 0]}

    def ramp(P, p0, y, gx, gz):
        """y at p0, gx and gz the rise a metre along the local axes."""
        c, s = math.cos(RY), math.sin(RY)
        x0, z0 = world([p0])[0]
        return {'pts': world(P), 'slope': [y, round(gz * c - gx * s, 5), -z0, round(gx * c + gz * s, 5), -x0]}
    r = lambda a, b, c, d: [(a, c), (b, c), (b, d), (a, d)]
    return [flat(SITE, Y0), flat(r(-16, -9, -24, 48), YW), flat(APRON, YS),
            ramp(r(-9, 0, -24, 48), (0, 0), Y0, (Y0 - YW) / 9, 0),
            ramp(r(6, 19.5, 39.9, 44.8), (0, 40), Y0, 0, (YS - Y0) / 4.8),
            ramp(r(19.4, 22.45, -20, -10), (19.5, 0), Y0, -.2 / .42, 0)]


PLANTERS = ((-2.6, 2.4), (4.6, 9.6), (13, 22.5), (26, 35.5))


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rnd = random.Random(58)
    warm = (1, .84, .54)
    M = {'white': Bucket('White_Steel_Louvers_Sail', .5, .12),
         'glass': Bucket('Blue_Silver_Curtainwall', .14, .45),
         'stone': Bucket('Dark_Granite_Plaza_Skirt', .85, .02),
         'steel': Bucket('Silver_Structural_Steel', .42, .55),
         'glow': Bucket('Warm_Atrium_Glow', .16, .4, warm, 2.2),
         'cross': Bucket('Night_Cross_Crown_Glow', .3, .1, (1, .96, .86), 3)}
    W, G, S, T, L = (M[k] for k in ('white', 'glass', 'stone', 'steel', 'glow'))

    # ground: paving with joints on deep skirts, because the site slopes
    wall(S, SITE, -4, Y0, SKIRT)
    S.cap([SITE], Y0, PAVE)
    y0 = Y0
    for z in range(-20, 48, 4):
        S.box(.1, 19.5, y0, y0 + .015, z - .12, z + .12, PAVE2, .8, 'nsewb')
    # the court rises towards the link
    for i, z in enumerate(range(-24, 48, 4)):
        s = 1 if i % 2 else .95
        S.poly([(-16, YW, z), (-16, YW, z + 4), (-9, YW, z + 4), (-9, YW, z)], PAVE, s)
        S.poly([(-9, YW, z), (-9, YW, z + 4), (0, y0, z + 4), (0, y0, z)], PAVE, s)
    # lower forecourt of the south building, with steps up to the court
    wall(S, APRON, -6, YS, SKIRT)
    S.cap([APRON], YS, PAVE, .97)
    for z in range(50, 98, 4):
        S.box(16, 21.8, YS, YS + .015, z - .12, z + .12, PAVE2, .8, 'nsewb')
    n = 14
    for k in range(n):
        z, y = 40 + 4.8 * k / n, y0 - (y0 - YS) * (k + 1) / n
        S.box(6, 19.5, YS - .2 if k == n - 1 else y - .2, y, z, z + 4.8 / n, TRAV, .9 + .06 * (k % 2), 'nwb')
    S.box(19.5, 19.9, YS - .5, y0 + .5, 39.6, 45, TRAV, .9, 'b')
    for k in range(7):
        y = y0 - .2 * (k + 1)
        S.box(19.5, 19.5 + .42 * (k + 1), y - .2, y, -20, -10, TRAV, .9 + .06 * (k % 2), 'wb')
    for z in (-20.4, -10):
        S.box(19.3, 22.6, -2.5, y0 + .45, z, z + .4, TRAV, .9, 'b')

    no, so = NO, SO
    no_top = tower(M, no, y0, 8, 5.25, TEAL, WHITE, (), (0, 1), rnd)
    so_top = tower(M, so, y0, 14, 4.5, SLATE, CREAM, range(1, 11), (0,), rnd)

    # stone foot below the court level
    wall(S, offset(so, .06), -7.5, y0, STONE, .8)
    wall(S, offset(no, .06), -2, y0, STONE, .8)

    # low curved link on the west side of the court
    lk = LINK
    lt = 19.0
    Lk = lk[2:]
    wall(G, lk, y0, lt, TEAL, .9)
    for y in (5.6, 10.1, 14.6, lt):
        o = offset(Lk, .5, False)
        wall(W, o, y - .5, y + .3, WHITE, .97, False)
        ledge(W, Lk, o, y - .5, WHITE, False, .7, False)
        ledge(W, Lk, o, y + .3, WHITE, True, 1, False)
    for i, x, z, ux, uz, step in along(Lk, 1.9, False):
        fin(T, x, z, ux, uz, y0, lt, .09, .2, STEEL)
        for a in (5.9, 10.4):
            if rnd.random() < .3:
                q = [(x + ux * .1, z + uz * .1), (x + ux * (step - .1), z + uz * (step - .1))]
                wall(L, offset(q, .04, False), a, a + 3.6, TEAL, 1.05, False)
    wall(S, offset(lk[:2], .06, False), 5, lt + .9, STONE, 1, False)
    for z in (-13, -7.5, -2, 3.5, 9, 14.5, 20, 25.5, 31, 36.5):
        for a in (6.2, 10.7, 15.2):
            G.box(-21.5, -21.4, a, a + 2.4, z, z + 2.4, DARK, 1.2, 'nsetb')
    S.box(-21.46, -21.1, lt, lt + .9, -17.2, 42.2, STONE, 1, 'nswb')
    S.cap([lk], lt, DECK)
    for x, za, zb in ((-22.8, 42.2, 84.6), (-22.2, -47.3, -17.6)):
        for k in range(1, 5):
            z = za + (zb - za) * k / 5
            fin(S, x - .12, z, 0, 1, y0, so_top if x < -22.5 else no_top, .7, .3, STONE, .95)
    rim(T, offset(Lk, .4, False), lt + .3, lt + 1.1, .06, 0x7f9a98, 1, False)

    # north roof: white plate with an oval opening above a planted terrace
    S.cap([no], no_top, ROOF)
    pent = offset(no, -2.6)
    wall(G, pent, no_top, 46.9, TEAL, .8)
    for i, x, z, ux, uz, step in along(pent, 4):
        fin(T, x, z, ux, uz, no_top, 46.9, .14, .2, ALU)
    oval = [(-1 + 5.6 * math.cos(t * math.pi / 8) + .6 * math.sin(t * math.pi / 8),
             -37.4 + 8.2 * math.sin(t * math.pi / 8)) for t in range(16)]
    pl = offset(no, .5)
    slot = [(-21.4, -45.6), (-21.4, -20), (-16.2, -20), (-16.2, -45.6)]
    W.cap([pl, oval, slot], 48.2, WHITE, 1.02)
    W.cap([pl, oval], 46.9, WHITE, .7, up=False)
    wall(W, pl, 46.9, 48.2, WHITE)
    a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(oval, oval[1:] + oval[:1]))
    b = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pl, pl[1:] + pl[:1]))
    ov = oval if a * b > 0 else oval[::-1]
    wall(W, ov, 44.8, 48.2, WHITE, .9, inside=True)
    W.cap([oval], 44.8, GREEN, 1.0)
    wall(S, slot, 47.4, 48.2, PLANT, .8, inside=True)
    S.cap([slot], 47.4, PLANT, .75)
    for k in range(4):
        z = -42.4 + k * 6.4
        T.box(-20.6, -17, 47.4, 48.1, z - 2.4, z + 2.4, PLANT, 1.25, 'b')
    for z in (-41.5, -33, -25):
        W.box(-16.2, -8.2, 48.2, 48.5, z - .2, z + .2, WHITE, .9, 'b')

    # south roof: deck terrace, crescent glass penthouse, rim bands, chillers
    S.cap([so], so_top, DECK, .95)
    edge = so[2:12 + 1]
    for y in (so_top + .9, so_top + 2.9, so_top + 4.9):
        o = offset(edge, .45, False)
        wall(W, o, y, y + .7, CREAM, 1, False)
        ledge(W, edge, o, y + .7, CREAM, True, 1, False)
        wall(W, edge, y, y + .7, CREAM, .85, False, inside=True)
    for i, x, z, ux, uz, step in along(edge, 3.5, False):
        fin(T, x, z, ux, uz, so_top, so_top + 5.55, .16, .12, STEEL)
    rim(T, so[12:] + [so[0]], so_top, so_top + 1.15, .08, 0x7f9a98, 1, False)
    rim(S, so[0:3], so_top, so_top + 1.3, .35, STONE, 1, False)
    cres = [(-8.2, 89)] + bez((-8.2, 89), (14.4, 95.5), (13.4, 77), 6) + bez((13.4, 77), (12, 66), (8, 58.6), 3)
    cres += bez((8, 58.6), (-9.5, 70), (-8.2, 89), 6)[:-1]
    wall(G, cres, so_top, 71.6, TEAL, 1.05)
    for i, x, z, ux, uz, step in along(cres, 2.4):
        fin(T, x, z, ux, uz, so_top, 71.6, .1, .18, ALU)
    rim(W, offset(cres, .35), 71.4, 75, .5, WHITE)
    W.cap([offset(cres, .35)], 71.4, WHITE, .6, up=False)
    S.cap([cres], 72.0, ROOF)
    W.box(-3.4, 6.4, 72, 74.8, 77.5, 87, 0x9d9f9c, 1, 'b')
    for k in range(4):
        T.box(-2.7 + k * 2.2, -1 + k * 2.2, 74.8, 74.95, 78.3, 82, PLANT, .8, 'b')
    for k in range(7):
        t = .12 + k * .125
        x, z = (-1 * (1 - t) ** 2 + 2 * t * (1 - t) * 17 + t * t * 16.2, 94.2 * (1 - t) ** 2 + 2 * t * (1 - t) * 96.6 + t * t * 80)
        T.box(x - .75, x + .75, so_top + .3, so_top + 2.6, z - .7, z + .7, 0xd5d7d5, 1, 'b')
    T.box(-22, -14.4, so_top, so_top + 3.2, 59.6, 82.6, PLANT, 1, 'b')
    for k in range(3):
        T.box(-21.4, -15, so_top + 3.2, so_top + 3.35, 60.4 + k * 7.4, 67 + k * 7.4, 0x30363a, 1, 'b')
    S.box(-22, -15.4, so_top, so_top + 4.4, 46, 53, STONE, 1, 'b')

    # court: rooflight over the sanctuary below, planters and rail toward Banpo-daero, entrances
    ell = lambda r1, r2: [(3.4 + r1 * math.cos(-t * math.pi / 10), 1.2 + r2 * math.sin(-t * math.pi / 10)) for t in range(20)]
    rim(S, ell(6.2, 4.4), y0, y0 + .55, .55, TRAV)
    L.cap([ell(5.65, 3.86)], y0 + .4, 0x4d6468)
    for k in range(-2, 3):
        d = 3.86 * math.sqrt(1 - (k * 1.9 / 5.65) ** 2)
        T.box(3.4 + k * 1.9 - .06, 3.4 + k * 1.9 + .06, y0 + .4, y0 + .5, 1.2 - d, 1.2 + d, ALU, 1, 'nsb')
    for z0, z1 in PLANTERS:
        S.box(16.7, 18.1, y0, y0 + .6, z0, z1, TRAV, .95, 'b')
        x = z0 + .3
        while x < z1 - .4:
            h = .55 + .35 * rnd.random()
            S.box(16.9, 17.9, y0 + .6, y0 + .6 + h, x, x + .92, GREEN, .8 + .4 * rnd.random(), 'b')
            x += .92
    # glass rail along the street, open at the steps
    for za, zb in ((-9.6, 39.6), (-38.6, -20.4)):
        wall(G, [(19.4, zb), (19.4, za)], y0, y0 + 1.1, 0x6f8c8b, 1, False)
        wall(G, [(19.3, za), (19.3, zb)], y0, y0 + 1.1, 0x6f8c8b, 1, False)
        T.box(19.27, 19.43, y0 + 1.1, y0 + 1.18, za, zb, ALU, 1.1, 'ns')
    for x, z in TREES:
        tree_ring(S, x, z, level(z))
    for z in (15, 24, 33):
        S.box(5, 5.6, y0, y0 + .45, z, z + 4, TRAV, .95, 'b')
    bell_tower(M, 15.4, -6.3, y0)
    door(M, no, (1, -23), 1, y0)
    door(M, no, (8, -33), 1, y0)
    door(M, LINK[2:], (-12, 14), 2, YW)
    door(M, so, (2, 45), 1, y0)
    door(M, so, (15, 62), 2, YS)
    door(M, so, (17.6, 86), 1, YS)
    export(M.values(), out)


if __name__ == '__main__':
    if '--meta' in sys.argv:
        print(json.dumps({'coll': collisions(), 'plat': surfaces(), 'trees': 'zelk',
                          'treePts': [[*world([p])[0], h] for p, h in zip(TREES, HEIGHTS)]}))
        sys.exit()
    export_hero(build, 'sarang-church')
