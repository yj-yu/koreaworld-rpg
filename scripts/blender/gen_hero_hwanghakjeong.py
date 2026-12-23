"""Hwanghakjeong archery pavilion (황학정) and the tiled buildings around it.

Run from the repository root:
  python scripts/blender/gen_hero_hwanghakjeong.py [-- raw.glb]

Facts: built in 1898 for archery practice at Gyeonghuigung, moved here in 1922, four bays wide and two
deep under a hipped and gabled (paljak) roof (Encyclopedia of Korean Culture, encykorea.aks.ac.kr E0065382).
Footprints: OpenStreetMap contributors (ODbL) through the earlier precinct model, whose colliders in
landmarks-meta.json stay valid. The small north building is a hexagon in that footprint.
Estimates: every height, the column grid, the open front with one closed room, the colours, which
footprint is the pavilion (the one that looks down the falling ground), and everything about the other
three buildings. The plaque carries the name in Chinese characters; its lettering style is not a copy.
Ground levels follow the game terrain. Axes: X east, Y up, Z south, metres.
Also holds the small kit of tiled roofs and stone work that gen_hero_sajikdan.py uses.
"""
import json
import math
import os
from pathlib import Path
import subprocess
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_palaces as P  # noqa: E402
from hero_output import export_hero  # noqa: E402

def LINE(h):
    return P.lin(h)


WHITE = 0xffffff
STONE, STONE_D, STONE_T = 0xa9abad, 0x858482, 0x94948f
POST, BEAM = 0x74332a, 0x6a2e22
TILE, TILE_R, TILE_D = 0x858a8f, 0x55595d, 0x3d4144
WOOD, SOFFIT = 0x8e7256, 0x6a4a38
RAFTER, RAFTER_END = 0x4f7565, 0xa9b89c


def ground(lat, lon, pts):
    """Terrain under each (x, z), relative to the landmark origin, from the tiles the game walks on."""
    o = json.loads(Path('public/chunks/manifest.json').read_text())['origin']
    x0, z0 = (lon - o['lon']) * o['kx'], -(lat - o['lat']) * o['kz']
    q = json.dumps([[x0, z0]] + [[x0 + x, z0 + z] for x, z in pts])
    h = json.loads(subprocess.run(['node', 'scripts/palaces/sample-dem.mjs'], input=q, capture_output=True,
                                  text=True, check=True).stdout)
    return [v - h[0] for v in h[1:]]


def quad(F, pts, col, hint, uvs=None, smooth=False, acc=None):
    (acc or P.ATL).poly([F.p(*p) for p in pts], col, uvs, hint, smooth)


def box(F, u0, u1, v0, v1, y0, y1, col, bottom=False, **k):
    P.box(F, min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1), y0, y1, col, bottom=bottom, **k)


def coursed(F, a, b, ya, yb, top, n, col=STONE, course=.42, shift=0.):
    """Ashlar face from a to b (u, v), foot ya to yb, level top. Real courses, laid down from the top."""
    L = math.dist(a, b)
    y1, low, i = top, min(ya, yb), 0
    while y1 > low + 1e-3:
        y0 = max(low, y1 - 2 * course)
        k0 = 1 - (y1 - y0) / (2 * course)
        uv = [P.uvr('ashlar', s, t) for s, t in ((shift, k0), (shift + L / 4, k0), (shift + L / 4, 1), (shift, 1))]
        quad(F, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], col, F.d(*n), uv)
        y1, shift, i = y0, shift + .37, i + 1


def podium(F, w, d, low, top, cap=.16, col=STONE):
    """Stone platform: coursed sides, a projecting edge stone and a paved top."""
    a, b = w / 2, d / 2
    for p, q, n in (((-a, b), (a, b), (0, 1)), ((a, -b), (-a, -b), (0, -1)), ((a, b), (a, -b), (1, 0)), ((-a, -b), (-a, b), (-1, 0))):
        coursed(F, p, q, low, low, top - cap, n, col)
    A, B = a + .05, b + .05
    box(F, -A, A, -B, B, top - cap, top, STONE_T, bottom=True)


def steps(F, u, w, v0, v1, y0, y1, n, foot, cheek=True):
    """Stone flight from the high edge v0 (y0) out to v1 (y1), solid down to foot."""
    sg = 1 if v1 > v0 else -1
    for i in range(n):
        va = v0 + (v1 - v0) * i / n
        y = y0 + (y1 - y0) * (i + 1) / (n + 1)
        box(F, u - w / 2, u + w / 2, va, v0 + (v1 - v0) * (i + 1) / n + .02 * sg, y - .16, y, STONE_T)
        box(F, u - w / 2, u + w / 2, va, v0 + (v1 - v0) * (i + 1) / n - .02 * sg, foot, y - .16, STONE_D, top=False)
    if not cheek:
        return
    for s in (-1, 1):
        a, b = u + s * w / 2, u + s * (w / 2 + .24)
        yb = y1 + .16
        for e, c in ((a, -s), (b, s)):
            quad(F, [(e, foot, v0), (e, foot, v1), (e, yb, v1), (e, y0 + .06, v0)], STONE, F.d(c, 0))
        quad(F, [(a, y0 + .06, v0), (b, y0 + .06, v0), (b, yb, v1), (a, yb, v1)], STONE_T, (0, 1, 0))
        quad(F, [(a, foot, v1), (b, foot, v1), (b, yb, v1), (a, yb, v1)], STONE, F.d(0, sg))


def bar(F, path, hw, h, col=TILE_R, top=TILE_D, drop=.08):
    """Stacked ridge tiles following a path of (u, y, v): two sides, a rounded cap and closed ends."""
    for i, ((u0, y0, v0), (u1, y1, v1)) in enumerate(zip(path, path[1:])):
        L = math.hypot(u1 - u0, v1 - v0) or 1
        nu, nv = -(v1 - v0) / L, (u1 - u0) / L
        for s in (-1, 1):
            a = lambda u, y, v, k, t: (u + s * nu * hw * k, y + t, v + s * nv * hw * k)
            quad(F, [a(u0, y0, v0, 1, -drop), a(u1, y1, v1, 1, -drop), a(u1, y1, v1, .8, h * .7), a(u0, y0, v0, .8, h * .7)], col, F.d(s * nu, s * nv))
            d = F.d(s * nu, s * nv)
            quad(F, [a(u0, y0, v0, .8, h * .7), a(u1, y1, v1, .8, h * .7), (u1, y1 + h, v1), (u0, y0 + h, v0)], top, (d[0], 1, d[2]))
        for (u, y, v), sg, on in (((u0, y0, v0), -1, i == 0), ((u1, y1, v1), 1, i == len(path) - 2)):
            if on:
                e = [(u + s * nu * hw * k, y + t, v + s * nv * hw * k) for s, k, t in ((-1, 1, -drop), (1, 1, -drop), (1, .8, h * .7), (0, 0, h), (-1, .8, h * .7))]
                quad(F, e, col, F.d(sg * nv, -sg * nu))


def cover_tiles(F, line, r=.075, acc=None):
    """One row of convex tiles along line [(u, y, v)], across direction found from the plan."""
    (u0, _, v0), (u1, _, v1) = line[0], line[-1]
    L = math.hypot(u1 - u0, v1 - v0) or 1
    nu, nv = -(v1 - v0) / L * r, (u1 - u0) / L * r
    tone = LINE(TILE)
    run = 0
    for p, q in zip(line, line[1:]):
        d = math.dist(p, q) / 1.35
        for s in (-1, 1):
            g = F.d(s * nu, s * nv)
            P.GIWA.poly([F.p(p[0] + s * nu, p[1] - .01, p[2] + s * nv), F.p(q[0] + s * nu, q[1] - .01, q[2] + s * nv),
                         F.p(q[0], q[1] + r * 1.05, q[2]), F.p(p[0], p[1] + r * 1.05, p[2])], tone,
                        [(.06, run), (.06, run + d), (.125, run + d), (.125, run)], (g[0], .06, g[2]), smooth=True)
        run += d
    p = line[0]
    quad(F, [(p[0] + nu, p[1] - .05, p[2] + nv), (p[0] - nu, p[1] - .05, p[2] - nv), (p[0], p[1] + r * 1.05, p[2])], TILE_R,
         F.d(p[0] - line[1][0], p[2] - line[1][2]))


def tiled_roof(F, W, D, ye, yr, wall, plate, kind='paljak', lift=.42, tg=.5, pitch=.39, painted=True, ridge_h=.36):
    """Curved tile roof W x D at the eaves (height ye), ridge at yr, over a wall ring (w, d) whose plate is at y=plate."""
    hd, H = D / 2, yr - ye
    g = lambda t: .6 * t + .4 * t * t
    if kind == 'matbae':
        tg, lift = 0, lift * .3
    xg = W / 2 - tg * hd

    def y(t, s):
        k = max(0, 1 - t / tg) ** 2 if tg else 1 - t
        return ye + H * g(t) + lift * min(1, abs(s)) ** 2.4 * k

    def long(sg, t, s):                       # s runs -1..1 along this level of the slope
        half = W / 2 - t * hd if t < tg else xg
        return (s * half, y(t, s), sg * hd * (1 - t))

    def side(sg, t, s):
        return (sg * (W / 2 - t * hd), y(t, s), s * hd * (1 - t))
    tone = LINE(TILE_D)

    def skin(f, ts, ns, out, scale):
        for t0, t1 in zip(ts, ts[1:]):
            for i in range(ns):
                a, b = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
                quad(F, [f(t0, a), f(t0, b), f(t1, b), f(t1, a)], tone, (out[0] * .3, 1, out[2] * .3),
                     [(a * scale, t0 * 3), (b * scale, t0 * 3), (b * scale, t1 * 3), (a * scale, t1 * 3)], True, P.GIWA)
    lo = [tg * i / 3 for i in range(4)] if tg else []
    hi = [tg + (1 - tg) * i / 3 for i in range(4)]
    faces = []
    for sg in (1, -1):
        ts = sorted(set(lo + hi))
        skin(lambda t, s, sg=sg: long(sg, t, s), ts, 10, F.d(0, sg), W / 2.7)
        faces.append((lambda t, s, sg=sg: long(sg, t, s), W, 'v', sg))
        n = max(4, round(W / pitch))
        for i in range(n):                    # convex tile rows run straight up the slope
            u = -W / 2 + W * (i + .5) / n
            end = 1 if abs(u) < xg - .1 else (W / 2 - abs(u)) / hd
            if end < .06:
                continue
            m = 3 if end == 1 else 2
            pts = []
            for j in range(m + 1):
                t = (end - .015) * j / m
                half = W / 2 - t * hd if t < tg else xg
                pts.append((u, y(t, u / half) + .012, sg * (hd * (1 - t) + (.03 if j == 0 else 0))))
            cover_tiles(F, pts)
    if tg:
        for sg in (1, -1):
            skin(lambda t, s, sg=sg: side(sg, t, s), lo, 8, F.d(sg, 0), D / 2.7)
            faces.append((lambda t, s, sg=sg: side(sg, t, s), D, 'u', sg))
            n = max(4, round(D / pitch))
            for i in range(n):
                v = -hd + D * (i + .5) / n
                end = min(tg, 1 - abs(v) / hd)
                if end < .06:
                    continue
                pts = []
                for j in range(3):
                    t = end * j / 2
                    pts.append((sg * (W / 2 - t * hd + (.03 if j == 0 else 0)), y(t, v / (hd * (1 - t))) + .012, v))
                cover_tiles(F, pts)
            z = hd * (1 - tg)
            quad(F, [(sg * xg, y(tg, 0) - .01, -z), (sg * xg, y(tg, 0) - .01, z), (sg * (xg - .5), y(tg, 0) - .01, z), (sg * (xg - .5), y(tg, 0) - .01, -z)], TILE_D, (0, 1, 0))
    # eaves: tile ends, soffit boards back to the wall plate, and rafters
    a, b = wall[0] / 2, wall[1] / 2
    for f, length, ax, sg in faces:
        out = F.d(0, sg) if ax == 'v' else F.d(sg, 0)
        half_in = a if ax == 'v' else b
        if kind == 'matbae':
            half_in = W / 2
        inner = (lambda s: (s * half_in, plate, sg * b)) if ax == 'v' else (lambda s: (sg * a, plate, s * half_in))
        ns = 10
        for i in range(ns):
            s0, s1 = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
            p, q = f(0, s0), f(0, s1)
            dn = lambda r, h: (r[0], r[1] - h, r[2])
            k0, k1 = (s0 + 1) * length / 8, (s1 + 1) * length / 8
            quad(F, [dn(p, .17), dn(q, .17), q, p], WHITE, out, [P.uvr('tileend', k0, 0), P.uvr('tileend', k1, 0), P.uvr('tileend', k1, 1), P.uvr('tileend', k0, 1)])
            quad(F, [dn(p, .17), dn(q, .17), inner(s1), inner(s0)], SOFFIT, (0, -1, 0))
        n = max(4, round(length / .44))
        for i in range(n):
            s = -1 + 2 * (i + .5) / n
            p, q = f(0, s), inner(s)
            if kind == 'matbae' and abs(p[0]) > W / 2 - .7:
                continue
            e = (p[0] * .94 + q[0] * .06, p[1] * .94 + q[1] * .06 - .17, p[2] * .94 + q[2] * .06)
            t = (.045, 0) if ax == 'v' else (0, .045)
            l0, r0 = (e[0] - t[0], e[1], e[2] - t[1]), (e[0] + t[0], e[1], e[2] + t[1])
            l1, r1 = (q[0] - t[0], q[1], q[2] - t[1]), (q[0] + t[0], q[1], q[2] + t[1])
            dn = lambda r, h=.1: (r[0], r[1] - h, r[2])
            c = RAFTER if painted else WOOD
            quad(F, [dn(l0), dn(r0), dn(r1), dn(l1)], c, (0, -1, 0))
            quad(F, [l0, dn(l0), dn(l1), l1], c, F.d(-t[0], -t[1]))
            quad(F, [r0, dn(r0), dn(r1), r1], c, F.d(t[0], t[1]))
            quad(F, [l0, r0, dn(r0), dn(l0)], RAFTER_END if painted else WOOD, out)
    # gables
    for sg in (1, -1):
        gu = sg * (xg - (.36 if tg else .62))
        zmax = hd * (1 - tg)
        if not tg:
            zmax = b
        m = 5
        ring = []
        for j in range(m + 1):
            z = zmax * (1 - j / m)
            ring.append((z, y(1 - z / hd, 0) - .05))
        y0 = y(tg, 0) - .06 if tg else plate - .05
        for (z0, h0), (z1, h1) in zip(ring, ring[1:]):
            for s in (1, -1):
                k = lambda z, h: P.uvr('gable' if painted else 'plaster', z / 4 + .5, min(1, max(0, (h - y0) / max(.1, yr - y0))))
                quad(F, [(gu, y0, s * z0), (gu, y0, s * z1), (gu, h1, s * z1), (gu, h0, s * z0)], WHITE if painted else 0xd8cfbb, F.d(sg, 0),
                     [k(s * z0, y0), k(s * z1, y0), k(s * z1, h1), k(s * z0, h0)])
        if not tg:                            # close the wall triangle between the plate and the eave
            for s in (1, -1):
                quad(F, [(gu, plate - .05, s * b), (gu, ye - .14, s * (hd - .12)), (gu, y(.03, 0), s * hd * .97), (gu, ring[0][1], s * b)], SOFFIT, F.d(sg, 0))
        # barge boards under the verge, and the closed underside of the overhang
        vz = [hd * (1 - tg) * (1 - j / m) for j in range(m + 1)]
        ue = sg * (xg - .02)
        for z0, z1 in zip(vz, vz[1:]):
            h0, h1 = y(1 - z0 / hd, 0 if tg else 1), y(1 - z1 / hd, 0 if tg else 1)
            for s in (1, -1):
                quad(F, [(ue, h0 - .3, s * z0), (ue, h1 - .3, s * z1), (ue, h1, s * z1), (ue, h0, s * z0)], BEAM if painted else 0x6b5440, F.d(sg, 0))
                quad(F, [(ue, h0 - .3, s * z0), (ue, h1 - .3, s * z1), (gu, h1 - .12, s * z1), (gu, h0 - .12, s * z0)], SOFFIT, (0, -1, 0))
        for s in (1, -1):                     # ridges down the verge, then out along the hips
            up = [(sg * (xg - .12), y(1 - z / hd, 0 if tg else 1), s * z) for z in reversed(vz[(0 if tg else 1):])]
            bar(F, up, .13, .27)
            if tg:
                hip = [(sg * (W / 2 - t * hd + .02), y(t, 1), s * (hd * (1 - t) + .02)) for t in (tg, tg * .66, tg * .33, .03)]
                bar(F, hip, .14, .29)
                e = hip[-1]
                P.taper(F, e[0], e[2], e[1] + .12, e[1] + .5, .1, .1, .05, .05, TILE_R)
    r = xg + .08
    bar(F, [(-r + 2 * r * i / 8, yr - .02 + .2 * abs(i / 4 - 1) ** 2.5, 0) for i in range(9)], .16, ridge_h)
    for sg in (1, -1):
        P.taper(F, sg * (r - .04), 0, yr + .1, yr + .2 + ridge_h + .28, .1, .22, .06, .12, TILE_R)


def door_bay(F, axis, a, b, at, sg, y0, y1, texture='doors', leaves=1, frame=POST):
    """Lattice or plank leaves set back in a timber frame, on the side of the building facing sg."""
    def bx(p, q, d0, d1, ya, yb, c, **k):
        if axis == 'u':
            box(F, p, q, at + sg * d0, at + sg * d1, ya, yb, c, **k)
        else:
            box(F, at + sg * d0, at + sg * d1, p, q, ya, yb, c, **k)
    n = F.d(0, sg) if axis == 'u' else F.d(sg, 0)
    pt = (lambda p, y, d: (p, y, at + sg * d)) if axis == 'u' else (lambda p, y, d: (at + sg * d, y, p))
    fr = .09
    pts = [pt(a + fr, y0 + .1, -.03), pt(b - fr, y0 + .1, -.03), pt(b - fr, y1 - fr, -.03), pt(a + fr, y1 - fr, -.03)]
    if texture == 'plank':                    # upright boards: the floor board strip turned on end
        for i in range(2):
            k = lambda q, t: tuple(pts[0][j] + (pts[1][j] - pts[0][j]) * q + (pts[3][j] - pts[0][j]) * t for j in range(3))
            quad(F, [k(i / 2, 0), k(i / 2 + .5, 0), k(i / 2 + .5, 1), k(i / 2, 1)], 0x9a8672, n, [P.uvr('floorwood', p, q) for p, q in ((.02, 0), (.02, 1), (.24, 1), (.24, 0))])
    else:
        quad(F, pts, WHITE, n, P.quad_uv(texture, 0, leaves))
    quad(F, [(*p,) for p in (pt(a, y0, -.08), pt(b, y0, -.08), pt(b, y1, -.08), pt(a, y1, -.08))], 0x6d4a38, tuple(-c for c in n))
    bx(a, b, -.08, .06, y0, y0 + .12, frame)
    bx(a, b, -.08, .06, y1 - .1, y1, frame, bottom=True)
    for q in (a, b - fr):
        bx(q, q + fr, -.08, .05, y0 + .1, y1 - .1, frame, top=False)
    if texture != 'doors':
        return
    k = (b - a - 2 * fr) / 4 / leaves         # proud meeting stiles, so the leaves read in raking light
    for i in range(1, 4 * leaves):
        c = a + fr + k * i
        bx(c - .035, c + .035, -.03, .02, y0 + .12, y1 - .1, frame, top=False)


def wall_bay(F, axis, a, b, at, sg, y0, y1, dado=.85, rail=POST):
    """Plaster bay above a low stone and brick dado."""
    def bx(d0, d1, ya, yb, c, **k):
        if axis == 'u':
            box(F, a, b, at + sg * d0, at + sg * d1, ya, yb, c, **k)
        else:
            box(F, at + sg * d0, at + sg * d1, a, b, ya, yb, c, **k)
    n = F.d(0, sg) if axis == 'u' else F.d(sg, 0)
    bx(-.1, .1, y0, y0 + dado, 0xa19a8d, reg='ashlar', tile=3.2)
    bx(-.1, .03, y0 + dado, y1, 0xddd5c3, reg='plaster', top=False)
    m = y0 + dado + (y1 - y0 - dado) * .52
    bx(0, .07, m - .06, m + .06, rail, bottom=True)


def frame_ring(F, us, vs, y0, hc, r, painted=True):
    """Columns on dressed plinths, painted lintels bay by bay, wing brackets, eave purlin. Returns the plate height."""
    a, b = us[-1], vs[-1]
    y1 = y0 + hc
    seen = [(u, v) for u in us for v in vs if abs(u) == a or abs(v) == b]
    for u, v in seen:
        P.taper(F, u, v, y0 - .02, y0 + .2, r * 1.75, r * 1.75, r * 1.35, r * 1.35, STONE_T)
        P.column(F, u, v, y0 + .18, y1 + .3, r, POST if painted else WOOD, n=10)
        ou, ov = (0 if abs(u) < a else math.copysign(1, u)), (0 if abs(v) < b else math.copysign(1, v))
        if painted:
            P._rt_ikgong(F, u, v, y1 + .3, ou, ov)
    reg = 'band' if painted else 'plainband'
    for s in (1, -1):
        for u0, u1 in zip(us, us[1:]):
            box(F, u0, u1, s * b - .1, s * b + .1, y1, y1 + .3, WHITE, reg=reg, bottom=True, top=True, topcol=POST, topreg='white')
        for v0, v1 in zip(vs, vs[1:]):
            box(F, s * a - .1, s * a + .1, v0, v1, y1, y1 + .3, WHITE, reg=reg, bottom=True, top=True, topcol=POST, topreg='white')
    plate = y1 + .76
    for s in (1, -1):                         # purlin over the brackets, with a plaster fill below it
        box(F, -a - .3, a + .3, s * b - .12, s * b + .12, y1 + .54, plate, 0x4c7a68 if painted else WOOD, bottom=True)
        box(F, s * a - .12, s * a + .12, -b, b, y1 + .54, plate, 0x4c7a68 if painted else WOOD, bottom=True)
        box(F, -a, a, s * b - .04, s * b + .04, y1 + .3, y1 + .54, 0xc9bfa9, top=False)
        box(F, s * a - .04, s * a + .04, -b, b, y1 + .3, y1 + .54, 0xc9bfa9, top=False)
    return plate


def ceiling(F, us, vs, y):
    a, b = us[-1], vs[-1]
    quad(F, [(-a, y, -b), (a, y, -b), (a, y, b), (-a, y, b)], 0x7d5c45, (0, -1, 0))
    for u in us[1:-1]:                        # cross beams
        box(F, u - .13, u + .13, -b, b, y - .4, y, 0x5d8472, top=False, bottom=True)


def span(w, n):
    return [-w / 2 + w * i / n for i in range(n + 1)]


def plaque(F, text, w, h, y, v, lean=.16):
    """Black board with raised light characters, framed."""
    a = w / 2
    P.box(F, -a - .07, a + .07, v - .07, v - .02, y - .07, y + h + .07, 0x5a2a20, bottom=True)
    P.box(F, -a, a, v - .02, v, y, y + h, 0x1e1f21, bottom=True)
    font = next((f for f in FONTS if os.path.exists(f)), None)
    if not font:
        raise SystemExit('No Chinese character font found for the plaque')
    cur = bpy.data.curves.new('plaque', 'FONT')
    cur.font = bpy.data.fonts.load(font)
    cur.body, cur.size, cur.resolution_u = text, h * .8, 1
    ob = bpy.data.objects.new('plaque', cur)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co = [q.co.copy() for q in me.vertices]
    x0, x1 = min(c.x for c in co), max(c.x for c in co)
    y0, y1 = min(c.y for c in co), max(c.y for c in co)
    k = min((w - .16) / (x1 - x0), (h - .1) / (y1 - y0))
    me.calc_loop_triangles()
    for t in me.loop_triangles:
        quad(F, [((co[i].x - (x0 + x1) / 2) * k, y + h / 2 + (co[i].y - (y0 + y1) / 2) * k, v + .012) for i in t.vertices], 0xded8c6, F.d(0, 1))
    bpy.data.objects.remove(ob)


FONTS = ('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
         '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
         '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf')


def pavilion():
    """The archery pavilion: open boards on three bays, a closed room in the fourth."""
    F = P.Frame(-30.91, -15.38, -1.2188)
    podium(F, 15.0, 8.5, -.9, 4.02, .2)
    podium(F, 13.4, 6.9, 3.9, 4.55)
    steps(F, 0, 2.6, 4.25, 6.3, 4.02, 1.75, 9, .6)
    steps(F, 0, 2.6, 3.45, 4.2, 4.55, 4.02, 2, 3.95, cheek=False)
    us, vs = span(11.6, 4), span(5.2, 2)
    y, r = 4.55, .16
    plate = frame_ring(F, us, vs, y, 2.75, r)
    fl = y + .42                              # raised board floor on short stone posts
    box(F, -5.95, 5.95, -2.75, 2.75, fl - .1, fl, 0xb09a80, reg='floorwood', tile=4, topreg='floorwood', bottom=True)
    box(F, -5.8, 5.8, -2.6, 2.6, fl - .24, fl - .1, BEAM, top=False)
    for u in span(11.2, 8):
        for v in (-2.6, 2.6):
            box(F, u - .1, u + .1, v - .1, v + .1, y, fl - .24, STONE_D, top=False)
    ceiling(F, us, vs, y + 2.98)
    top = y + 2.75
    for i, (a, b) in enumerate(zip(us, us[1:])):
        door_bay(F, 'u', a + r, b - r, -2.6, -1, fl, top)
        if i == 3:
            door_bay(F, 'u', a + r, b - r, 2.6, 1, fl, top)
        else:                                 # front leaves swung up and hung flat under the lintel
            box(F, a + .25, b - .25, 1.15, 2.4, top - .16, top - .1, 0x9c7f68, bottom=True)
            quad(F, [(a + .3, top - .165, 1.2), (b - .3, top - .165, 1.2), (b - .3, top - .165, 2.35), (a + .3, top - .165, 2.35)], WHITE, (0, -1, 0), P.quad_uv('doors', 0, 1))
            for u in (a + .3, b - .3):
                box(F, u - .015, u + .015, 1.2, 1.23, top - .1, y + 2.98, TILE_D, top=False)
    for v0, v1 in zip(vs, vs[1:]):
        wall_bay(F, 'v', v0 + r, v1 - r, 5.8, 1, y, top)
        box(F, us[3] - .07, us[3] + .07, v0 + r, v1, fl, y + 2.98, 0xd6ccb8, top=False)
        quad(F, [(us[3] - .08, fl + .1, v0 + .4), (us[3] - .08, fl + .1, v1 - .4), (us[3] - .08, top, v1 - .4), (us[3] - .08, top, v0 + .4)], WHITE, F.d(-1, 0), P.quad_uv('doors', 0, 1))
        quad(F, [(us[3] - .07, fl, v1), (us[3] + .07, fl, v1), (us[3] + .07, y + 2.98, v1), (us[3] - .07, y + 2.98, v1)], POST, F.d(0, 1))
        rail(F, (-5.8, v0 + r), (-5.8, v1 - r), fl, (-1, 0))
    tiled_roof(F, 14.9, 8.45, 7.98, 11.1, (11.6, 5.2), plate, lift=.5, tg=.5)
    # the board hangs clear of the lintel and tips forward a little, under the middle of the front eave
    plaque(F, '黃鶴亭'[::-1], 1.7, .56, y + 2.62, 2.86)
    for u in (-.7, .7):
        box(F, u - .03, u + .03, 2.68, 2.8, y + 2.7, y + 3.1, TILE_D, bottom=True)


def rail(F, a, b, y, n, h=.62):
    """Low plank and baluster railing between two columns."""
    du, dv = b[0] - a[0], b[1] - a[1]
    L = math.hypot(du, dv)
    G = P.Frame(*F.p(a[0], 0, a[1])[::2], math.atan2(F.sa, F.ca) + math.atan2(dv, du))
    box(G, 0, L, -.035, .035, y, y + .1, BEAM)
    box(G, 0, L, -.045, .045, y + h - .08, y + h, BEAM, bottom=True)
    box(G, 0, L, -.03, .03, y + .3, y + .36, BEAM, bottom=True)
    k = max(2, round(L / .3))
    for i in range(1, k):
        box(G, L * i / k - .02, L * i / k + .02, -.02, .02, y + .1, y + h - .08, BEAM, top=False)


def rear_hall():
    F = P.Frame(-36.47, -34.56, -1.2373)
    podium(F, 14.9, 9.3, 2.6, 5.75, .2)
    podium(F, 13.3, 7.6, 5.6, 6.3)
    steps(F, 0, 2.4, 3.8, 4.6, 6.3, 5.75, 2, 5.7, cheek=False)
    steps(F, 0, 2.4, 4.65, 5.7, 5.75, 4.5, 5, 3.6)
    us, vs, y, r = span(11.4, 5), span(5.7, 2), 6.3, .15
    plate = frame_ring(F, us, vs, y, 2.75, r)
    for i, (a, b) in enumerate(zip(us, us[1:])):
        door_bay(F, 'u', a + r, b - r, 2.85, 1, y + .02, y + 2.75)
        wall_bay(F, 'u', a + r, b - r, -2.85, -1, y, y + 2.75)
    for v0, v1 in zip(vs, vs[1:]):
        for s in (1, -1):
            wall_bay(F, 'v', v0 + r, v1 - r, s * 5.7, s, y, y + 2.75)
    box(F, -1, 1, 3.15, 3.55, y, y + .2, STONE_T)
    tiled_roof(F, 14.8, 9.1, 9.7, 13.0, (11.4, 5.7), plate, lift=.46, tg=.48)


def long_hall():
    """Long lower building: ten bays, gabled roof, on a terrace wall that takes up the falling ground."""
    F = P.Frame(37.03, 36.58, .5358)
    y = -4.3
    podium(F, 29.1, 9.65, -10.3, y - .3, .22)
    podium(F, 27.6, 8.1, y - .4, y)
    us, vs, r = span(26, 10), span(6.2, 2), .14
    plate = frame_ring(F, us, vs, y, 2.7, r, painted=False)
    for i, (a, b) in enumerate(zip(us, us[1:])):
        for s in (1, -1):
            if i in (1, 4, 5, 8) and s > 0 or i in (2, 7) and s < 0:
                door_bay(F, 'u', a + r, b - r, s * 3.1, s, y + .02, y + 2.7)
            else:                             # window bay: dado, plaster and a framed lattice window
                wall_bay(F, 'u', a + r, b - r, s * 3.1, s, y, y + 2.7, .8, WOOD)
                m = (a + b) / 2
                v = s * 3.1
                box(F, m - .72, m + .72, v + s * .02, v + s * .1, y + .95, y + 2.35, 0x5f4636, bottom=True)
                quad(F, [(m - .64, y + 1.03, v + s * .105), (m + .64, y + 1.03, v + s * .105), (m + .64, y + 2.27, v + s * .105), (m - .64, y + 2.27, v + s * .105)],
                     0xe9e2d4, F.d(0, s), [P.uvr('doors', p, q) for p, q in ((.03, .27), (.47, .27), (.47, .95), (.03, .95))])
    for v0, v1 in zip(vs, vs[1:]):
        for s in (1, -1):
            wall_bay(F, 'v', v0 + r, v1 - r, s * 13, s, y, y + 2.7, rail=WOOD)
    for u in (us[4] + 1.3, us[1] + 1.3, us[8] + 1.3):
        box(F, u - 1, u + 1, 3.35, 3.8, y, y + .18, STONE_T)
    tiled_roof(F, 28.4, 9.2, -.95, 2.75, (26, 6.2), plate, kind='matbae', lift=.4, painted=False, pitch=.45)


def hexagon():
    """Open six sided pavilion on the northern corner."""
    F = P.Frame(-16.14, -39.41, math.radians(13))
    n, R = 6, 3.9
    ring = lambda q: [(q * math.cos(math.pi / 3 * i), q * math.sin(math.pi / 3 * i)) for i in range(n + 1)]
    top, y = 5.7, 5.7
    for q, lo, hi in ((2.75, 2.8, 5.55), (2.82, 5.55, 5.7)):
        c = ring(q)
        for a, b in zip(c, c[1:]):
            m = (a[0] + b[0], a[1] + b[1])
            if hi == top:
                quad(F, [(a[0], lo, a[1]), (b[0], lo, b[1]), (b[0], hi, b[1]), (a[0], hi, a[1])], STONE_T, F.d(*m))
            else:
                coursed(F, a, b, lo, lo, hi, m)
        if hi == top:
            quad(F, [(u, hi, v) for u, v in c[:6]], STONE_T, (0, 1, 0))
    cols = ring(2.25)
    hc, r = 2.6, .12
    quad(F, [(u, y + .02, v) for u, v in ring(2.2)[:6]], 0xb09a80, (0, 1, 0), [P.uvr('floorwood', u / 4, v / 5 + .5) for u, v in ring(2.2)[:6]])
    pl = y + hc + .5
    for i, (a, b) in enumerate(zip(cols, cols[1:])):
        P.taper(F, *a, y, y + .2, .22, .22, .17, .17, STONE_T)
        P.column(F, *a, y + .18, y + hc + .3, r, POST, n=10)
        P._rt_ikgong(F, *a, y + hc + .26, *a)
        L = math.dist(a, b)
        G = P.Frame(*F.p((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)[::2], math.atan2(F.sa, F.ca) + math.atan2(b[1] - a[1], b[0] - a[0]))
        box(G, -L / 2, L / 2, -.08, .08, y + hc, y + hc + .28, WHITE, reg='band', bottom=True, topcol=POST, topreg='white')
        box(G, -L / 2 - .1, L / 2 + .1, -.1, .1, pl - .02, pl + .18, 0x4c7a68, bottom=True)
        if i != 0:
            m = (a[0] + b[0], a[1] + b[1])
            t = r / L
            mix = lambda k: (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            rail(F, mix(t), mix(1 - t), y + .02, m, .7)
        else:
            steps(G, 0, 1.4, -.5, -1.15, y, 5.1, 2, 3, cheek=False)
    # roof: six curved triangles
    ye, yr, lift = y + hc + .42, 11.0, .34
    Ra = R * math.cos(math.pi / 6)
    Re = R / 1.0
    prof = lambda t: .55 * t + .45 * t * t
    for i in range(n):
        th = math.pi / 3 * (i + .5)
        G = P.Frame(*F.p(0, 0, 0)[::2], math.atan2(F.sa, F.ca) + th - math.pi / 2)
        h = Re / 2                            # half an eave
        f = lambda t, s: (s * h * (1 - t), ye + (yr - ye) * prof(t) + lift * abs(s) ** 2.2 * (1 - t) ** 2, Ra * (1 - t))
        for t0, t1 in ((0, .3), (.3, .62), (.62, .96)):
            for k in range(4):
                a, b = -1 + k / 2, -.5 + k / 2
                quad(G, [f(t0, a), f(t0, b), f(t1, b), f(t1, a)], LINE(TILE_D), (G.d(0, 1)[0] * .3, 1, G.d(0, 1)[2] * .3),
                     [(a * 1.4, t0 * 2.6), (b * 1.4, t0 * 2.6), (b * 1.4, t1 * 2.6), (a * 1.4, t1 * 2.6)], True, P.GIWA)
        m = 12
        for k in range(m):
            u = -h + 2 * h * (k + .5) / m
            end = 1 - abs(u) / h - .02
            cover_tiles(G, [(u, f(t, u / (h * (1 - t)))[1] + .012, Ra * (1 - t) + (.03 if t == 0 else 0)) for t in (0, end / 3, end * .67, end)], .07)
        for k in range(4):
            a, b = f(0, -1 + k / 2), f(0, -.5 + k / 2)
            dn = lambda p: (p[0], p[1] - .16, p[2])
            q = [P.uvr('tileend', s, t) for s, t in ((k / 4, 0), (k / 4 + .25, 0), (k / 4 + .25, 1), (k / 4, 1))]
            quad(G, [dn(a), dn(b), b, a], WHITE, G.d(0, 1), q)
            w = 2.25 * math.cos(math.pi / 6)
            ia, ib = ((-1 + k / 2) * 1.125, pl + .16, w), ((-.5 + k / 2) * 1.125, pl + .16, w)
            quad(G, [dn(a), dn(b), ib, ia], SOFFIT, (0, -1, 0))
        for k in range(9):
            s = -1 + 2 * (k + .5) / 9
            e, q = f(0, s), (s * 1.125, pl + .16, 2.25 * math.cos(math.pi / 6))
            e = (e[0], e[1] - .16, e[2] - .1)
            for du in (-.04, .04):
                quad(G, [(e[0] + du, e[1], e[2]), (e[0] + du, e[1] - .09, e[2]), (q[0] + du, q[1] - .09, q[2]), (q[0] + du, q[1], q[2])], RAFTER, G.d(du, 0))
            quad(G, [(e[0] - .04, e[1] - .09, e[2]), (e[0] + .04, e[1] - .09, e[2]), (q[0] + .04, q[1] - .09, q[2]), (q[0] - .04, q[1] - .09, q[2])], RAFTER, (0, -1, 0))
            quad(G, [(e[0] - .04, e[1] - .09, e[2]), (e[0] + .04, e[1] - .09, e[2]), (e[0] + .04, e[1], e[2]), (e[0] - .04, e[1], e[2])], RAFTER_END, G.d(0, 1))
        a = math.pi / 3 * i
        bar(F, [((R * (1 - t) + .02) * math.cos(a), ye + (yr - ye) * prof(t) + lift * (1 - t) ** 2, (R * (1 - t) + .02) * math.sin(a)) for t in (.96, .65, .33, .02)], .11, .22)
    quad(F, [(u, pl, v) for u, v in ring(2.25)[:6]], 0x7d5c45, (0, -1, 0))
    P._lathe(F, 0, 0, [(yr - .22, .34), (yr - .02, .36), (yr + .08, .2), (yr + .3, .27), (yr + .5, .12), (yr + .8, .03)], 8, TILE_R)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    P.set_layout(False)
    P.ATL, P.GIWA, P.GLOW = P.Acc(), P.Acc(), P.Acc()


def write(out):
    """Two draws: the shared painted atlas and the shared roof tile, both kept outside the file."""
    heroes = Path('public/models/heroes').resolve()
    img = lambda n: P.load_canonical_tex(n, None)[0]
    obs = [P.make_obj('palace_atlas', P.ATL, P.material('Palace_Atlas', img('palace-atlas'), .8)),
           P.make_obj('palace_giwa', P.GIWA, P.material('Palace_Giwa', img('palace-giwa'), .78))]
    for ob in obs:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='AUTO',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    # Point at the shared pictures instead of carrying copies.
    import struct
    buf = Path(out).read_bytes()
    n = struct.unpack_from('<I', buf, 12)[0]
    js, data = json.loads(buf[20:20 + n]), bytearray(buf[28 + n:])
    drop = set()
    for im in js['images']:
        name = im['name'].split('.')[0]
        assert (heroes / 'tex' / (name + '.jpg')).exists()
        drop.add(im.pop('bufferView'))
        im['name'], im['uri'], im['mimeType'] = name, 'tex/' + name + '.jpg', 'image/jpeg'
    views, body, at = [], bytearray(), {}
    for i, v in enumerate(js['bufferViews']):
        if i in drop:
            continue
        body += bytes(-len(body) % 4)
        at[i] = len(views)
        o = v.get('byteOffset', 0)
        views.append({**v, 'byteOffset': len(body)})
        body += data[o:o + v['byteLength']]
    body += bytes(-len(body) % 4)
    js['bufferViews'], js['buffers'] = views, [{'byteLength': len(body)}]
    for a in js['accessors']:
        a['bufferView'] = at[a['bufferView']]
    head = json.dumps(js, ensure_ascii=False, separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    tex = Path(out).resolve().parent / 'tex'
    if not tex.exists():                      # the compressor and viewers follow the picture links
        tex.symlink_to(heroes / 'tex')
    Path(out).write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(body)) + struct.pack('<I4s', len(head), b'JSON') + head
                          + struct.pack('<I4s', len(body), b'BIN\0') + bytes(body))


def build(out):
    reset()
    pavilion()
    rear_hall()
    long_hall()
    hexagon()
    write(out)


if __name__ == '__main__':
    export_hero(build, 'palace-hwanghakjeong')
