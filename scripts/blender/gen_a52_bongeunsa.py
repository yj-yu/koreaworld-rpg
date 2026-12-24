"""
scripts/blender/gen_a52_bongeunsa.py (MIT License)

Bongeunsa landmark set (봉은사, Samseong-dong): Daeungjeon with the court pagoda, and the 23 m Mireuk Daebul.
Zero-JS hero GLB public/models/heroes/bongeunsa.glb, local frame rotated by ry = 0.458 (+Z looks SSE to COEX).
The other halls of the temple are palace-bongeunsa.glb (gen_palaces.py) and are not touched here.

Sources: the standing Maitreya is about 23 m tall and overlooks the precinct (bizhankook.com 21924); most halls
burned in 1939 and were rebuilt later, only Panjeon survived (en.wikipedia.org Bongeunsa); the main hall is
Daeungjeon, so its board reads 大雄殿. Positions, footprints and heights follow the previous model and
the colliders in landmarks-meta.json.
Estimates, not measured: bay count (5 x 3), member sizes, bracket sets, roof curve, the pagoda's proportions, the
statue's modelling (robe folds, hands, square canopy hat), the pedestal, and the walled court with two short
galleries around the statue, which stands in for the real surroundings.

Five meshes: Granite_Terrace_Buddha (vertex colours), Palace_Atlas and Palace_Giwa (shared pictures tex/palace-*.jpg,
referenced by uri), Gilt_Bronze_Accents, Night_Glow_Temple_Lanterns.

Afterwards node scripts/move-bongeunsa-maitreya.mjs in.glb out.glb puts the Maitreya court at its true place, 95 m west of the hall.

Usage: python scripts/blender/gen_a52_bongeunsa.py [-- out.glb]   (bpy as a module or blender --python)
"""
import json
import math
import os
import struct
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_palaces as P
from gen_hero_seoul_mosque import Bucket, Wall, bx, coursed, flat, lathe, moulding, paving, rect, rnd
from hero_output import export_hero

G_SKIRT, G_MID, G_LIGHT, G_DARK = 0x7c786f, 0xa39e93, 0xb9b3a8, 0x8f8a81
BUDDHA, BUDDHA_D = 0xc0bcb1, 0xa19d93
TIMBER, TIMBER_D, JADE = 0x84392a, 0x532a20, 0x4d7a66
RIDGE, GOLD, BRASS, PAPER = 0x565b60, 0xb8924a, 0x7d6338, 0xe4d9bd
SKIRT_Y = -4.0


def stairs(S, x0, x1, z, y0, y1, n, run, foot, cheek=.36):
    """Granite flight towards +z with sloping cheek stones (somaetdol)."""
    F, h = Wall(0, z), (y1 - y0) / n
    for i in range(1, n + 1):
        y = y1 - h * i; d = run * (i - 1)
        rect(S, F, x0, x1, y, y + h, G_MID, d, .9 + .1 * rnd(i, x0))
        if i < n: S.face([F.p(x0, y, d), F.p(x1, y, d), F.p(x1, y, d + run), F.p(x0, y, d + run)], G_LIGHT, .95 + .08 * rnd(i, x1), (0, 1, 0))
    d = run * (n - 1)
    for a, b in ((x0 - cheek, x0), (x1, x1 + cheek)):
        q = [(0, y1 + .04), (d * .92, y0 + .5), (d + .12, y0 + .32), (d + .12, foot)]
        for (e, u), (f, v) in zip(q, q[1:]):
            S.face([F.p(a, u, e), F.p(b, u, e), F.p(b, v, f), F.p(a, v, f)], G_LIGHT, 1, (0, 1, .4))
        for x, s in ((a, -1), (b, 1)): S.face([F.p(x, foot, 0), *[F.p(x, v, e) for e, v in q]], G_DARK, 1, (s, 0, 0))


def terrace(S, x0, x1, z0, z1, top, h=.62, w=1.9, slab=1.5):
    X, Z, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    for F, r in ((Wall(X, z1), a), (Wall(X, z0, 180), a), (Wall(x1, Z, 90), b), (Wall(x0, Z, 270), b)):
        coursed(S, F, -r, r, SKIRT_Y, -.35, 1.2, 4.2, G_SKIRT); coursed(S, F, -r, r, -.35, top - .24, h, w, G_MID)
        moulding(S, F, -r - .12, r + .12, [(top - .24, 0), (top - .24, .12), (top - .03, .12), (top, .09), (top, 0)], G_LIGHT, ends=False)
    paving(S, x0 - .1, x1 + .1, z0 - .1, z1 + .1, top, slab, G_LIGHT)


def lantern(S, E, x, z, y, s=1.):
    """Octagonal stone lantern: lotus base, shaft, lotus support, open fire chamber, roof stone, jewel."""
    L = lambda B, p, c, n=8, rot=math.pi / 8, **k: lathe(B, x, z, [(r * s, y + h * s) for r, h in p], n, c, rot, **k)
    F = Wall(x, z); bx(S, F, -.62 * s, .62 * s, y, y + .22 * s, -.62 * s, .62 * s, G_DARK, back=True, bot=False)
    L(S, [(.56, .22), (.5, .36), (.27, .5), (.22, .56), (.2, 1.0), (.25, 1.06), (.25, 1.12), (.2, 1.18), (.21, 1.68), (.3, 1.76), (.52, 1.94), (.54, 2.06)], G_LIGHT)
    L(E, [(.27, 2.06), (.27, 2.6)], PAPER, cap=False)
    for k in range(8):
        a = k * 45 + 22.5; r = .36 * s; W = Wall(x + r * math.sin(math.radians(a)), z + r * math.cos(math.radians(a)), a)
        bx(S, W, -.07 * s, .07 * s, y + 2.06 * s, y + 2.6 * s, -.08 * s, .02 * s, G_LIGHT, top=False, bot=False)
    L(S, [(.44, 2.58), (.78, 2.62), (.8, 2.72), (.5, 2.86), (.2, 3.0), (.12, 3.02), (.2, 3.12), (.17, 3.24), (.02, 3.38)], G_MID, base=True)


# ── Daeungjeon ───────────────────────────────────────────────────────────────

GLYPHS = {  # stroke skeletons in a unit square
    '大': [[(.08, .62), (.92, .66)], [(.5, .97), (.49, .62), (.1, .05)], [(.52, .62), (.92, .05)]],
    '雄': [[(.04, .75), (.46, .78)], [(.26, .97), (.2, .6), (.03, .25)], [(.27, .5), (.16, .15), (.42, .2)], [(.36, .36), (.46, .08)],
          [(.62, .97), (.5, .62)], [(.58, .8), (.58, .03)], [(.74, .97), (.79, .84)], [(.58, .8), (.96, .8)], [(.58, .56), (.93, .56)],
          [(.58, .32), (.93, .32)], [(.58, .07), (.98, .07)], [(.77, .8), (.77, .07)]],
    '殿': [[(.1, .93), (.5, .93), (.5, .76), (.1, .76)], [(.1, .93), (.1, .5), (.02, .05)], [(.16, .58), (.54, .58)], [(.26, .68), (.26, .3)],
          [(.43, .68), (.43, .3)], [(.12, .3), (.56, .3)], [(.26, .22), (.14, .05)], [(.42, .22), (.54, .07)],
          [(.66, .93), (.65, .7), (.58, .58)], [(.66, .93), (.88, .93), (.88, .66), (.97, .66)], [(.6, .46), (.92, .46), (.78, .22), (.56, .03)],
          [(.66, .38), (.78, .2), (.98, .03)]],
}


def board(A, F, text, w, y0, y1, v, lean):
    """Name board leaning out under the eave, old right-to-left reading, brush strokes as thin quads."""
    q = lambda u, t, o=0: F.p(u, y0 + (y1 - y0) * t, v + lean * t + o)
    a = w / 2
    A.poly([q(-a, 0), q(a, 0), q(a, 1), q(-a, 1)], 0x26221f, None, (0, 0, 1))
    b = .13; e = b / (y1 - y0)
    for u0, u1, t0, t1 in ((-a - b, a + b, -e, 0), (-a - b, a + b, 1, 1 + e), (-a - b, -a, 0, 1), (a, a + b, 0, 1)):
        A.poly([q(u0, t0, .07), q(u1, t0, .07), q(u1, t1, .07), q(u0, t1, .07)], JADE, None, (0, 0, 1))
    A.poly([q(-a - b, -e, .07), q(a + b, -e, .07), q(a + b, -e, -.1), q(-a - b, -e, -.1)], JADE, None, (0, -1, 0))
    A.poly([q(-a - b, 1 + e, .07), q(a + b, 1 + e, .07), q(a + b, 1 + e, -.1), q(-a - b, 1 + e, -.1)], JADE, None, (0, 1, 0))
    for u, n in ((-a - b, -1), (a + b, 1)): A.poly([q(u, -e, .07), q(u, 1 + e, .07), q(u, 1 + e, -.1), q(u, -e, -.1)], JADE, None, (n, 0, 0))
    size = (y1 - y0) * .78; step = w / len(text); t = .042
    for i, ch in enumerate(reversed(text)):
        ox = -a + step * (i + .5) - size / 2
        for st in GLYPHS[ch]:
            for (x0, z0), (x1, z1) in zip(st, st[1:]):
                L = math.hypot(x1 - x0, z1 - z0); dx, dz = (x1 - x0) / L, (z1 - z0) / L
                nx, nz = -dz * t, dx * t; x0, z0, x1, z1 = x0 - dx * t * .7, z0 - dz * t * .7, x1 + dx * t * .7, z1 + dz * t * .7
                A.poly([q(ox + size * x, .11 + .78 * z, .015) for x, z in ((x0 + nx, z0 + nz), (x0 - nx, z0 - nz), (x1 - nx * .7, z1 - nz * .7), (x1 + nx * .7, z1 + nz * .7))],
                       0xd8cfb6, None, (0, 0, 1))


def bar(A, F, path, w, h, col, top=None):
    """Tile ridge along (u, y, v) points: a box section with a rounded cap line."""
    for (u0, y0, v0), (u1, y1, v1) in zip(path, path[1:]):
        L = math.hypot(u1 - u0, v1 - v0) or 1; nu, nv = -(v1 - v0) / L * w, (u1 - u0) / L * w
        for s in (1, -1):
            A.poly([F.p(u0 + s * nu, y0, v0 + s * nv), F.p(u1 + s * nu, y1, v1 + s * nv), F.p(u1 + s * nu, y1 + h, v1 + s * nv), F.p(u0 + s * nu, y0 + h, v0 + s * nv)], col, None, F.d(s * nu, s * nv))
            A.poly([F.p(u0 + s * nu, y0 + h, v0 + s * nv), F.p(u1 + s * nu, y1 + h, v1 + s * nv), F.p(u1, y1 + h + w * .7, v1), F.p(u0, y0 + h + w * .7, v0)], top or col, None, (s * nu, 1, s * nv))
    for (u, y, v), (a, b, c) in ((path[0], path[1]), (path[-1], path[-2])):
        L = math.hypot(u - a, v - c) or 1; nu, nv = -(v - c) / L * w, (u - a) / L * w
        A.poly([F.p(u - nu, y, v - nv), F.p(u + nu, y, v + nv), F.p(u + nu, y + h, v + nv), F.p(u, y + h + w * .7, v), F.p(u - nu, y + h, v - nv)], col, None, F.d(u - a, v - c))


def leaves(A, F, u0, u1, v, y0, y1, n, out=1):
    """One bay of lattice doors: the painted leaves, their stiles and rails standing proud, a threshold."""
    A.poly([F.p(u0, y0, v), F.p(u1, y0, v), F.p(u1, y1, v), F.p(u0, y1, v)], P.C_WHITE, P.quad_uv('doors', 0, n / 4), F.d(0, out))
    s = (1, 0, 1, 1) if out > 0 else (0, 1, 1, 1); d = lambda t: (v, v + t) if out > 0 else (v - t, v)
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n; w = .055 if i % 2 else .075
        P.box(F, max(u0, u - w), min(u1, u + w), *d(.08), y0, y1, TIMBER, top=False, sides=s)
    for a, b, t in ((0, .18, .14), (y1 - y0 - .16, y1 - y0, .12)):
        P.box(F, u0, u1, *d(t), y0 + a, y0 + b, TIMBER_D, sides=(out > 0, out < 0, 0, 0), bottom=a > 0)


def daeungjeon(S, T, E):
    cx, cz, deck = -4.4, 12.6, 1.55
    terrace(S, cx - 12.2, cx + 12.2, cz - 9.8, cz + 9.8, deck)
    for dx, w in ((-6.2, 1.3), (0, 2.3), (6.2, 1.3)): stairs(S, cx + dx - w, cx + dx + w, cz + 9.86, -.65, deck, 9, .33, -1.2)
    F = P.Frame(cx, cz, 0)
    us, vs = [-9, -5.5, -1.95, 1.95, 5.5, 9], [-6, -2, 2, 6]
    fl = deck + .42
    for f, r in ((Wall(cx, cz + 7.0), 10), (Wall(cx, cz - 7.0, 180), 10), (Wall(cx + 10, cz, 90), 7), (Wall(cx - 10, cz, 270), 7)):   # stylobate
        coursed(S, f, -r, r, deck, fl - .12, .3, 2.2, G_MID); moulding(S, f, -r - .06, r + .06, [(fl - .12, 0), (fl - .12, .06), (fl, .06), (fl, 0)], G_LIGHT, ends=False)
    flat(S, cx - 10, cx + 10, cz - 7, cz + 7, fl, G_LIGHT)
    bx(S, Wall(cx, cz + 7.0), -1.7, 1.7, deck, deck + .21, 0, .42, G_LIGHT, bot=False)
    yb, yl, yt = fl + 3.95, fl + 4.55, fl + 5.62                       # column head, lintel top, bracket top
    for u in us:
        for v in vs:
            if u not in (us[0], us[-1]) and v not in (vs[0], vs[-1]): continue
            lathe(S, cx + u, cz + v, [(.5, fl), (.5, fl + .08), (.4, fl + .24)], 10, G_LIGHT)
            P.column(F, u, v, fl + .24, yb, .31, P.C_COLUMN, 10)
    for i, (a, b) in enumerate(zip(us, us[1:])):
        leaves(P.ATL, F, a + .28, b - .28, vs[-1] - .1, fl + .02, yb - .02, 4)
        P.ATL.poly([F.p(a, fl, vs[0] + .1), F.p(b, fl, vs[0] + .1), F.p(b, yb, vs[0] + .1), F.p(a, yb, vs[0] + .1)], P.C_WHITE, P.quad_uv('wall', 0, 1), F.d(0, -1))
        if i in (1, 3): leaves(P.ATL, F, a + 1.0, b - 1.0, vs[0] + .06, fl + .02, fl + 2.7, 2, -1)
    for sg in (-1, 1):
        for i, (a, b) in enumerate(zip(vs, vs[1:])):
            u = sg * (us[-1] - .1)
            P.ATL.poly([F.p(u, fl, a), F.p(u, fl, b), F.p(u, yb, b), F.p(u, yb, a)], P.C_WHITE, P.quad_uv('wall', 0, 1), F.d(sg, 0))
        G = P.Frame(cx + sg * 8.94, cz + 4, -sg * math.pi / 2)         # side door of the front bay
        leaves(P.ATL, G, -.85, .85, 0, fl + .02, fl + 2.7, 2)
    P.band(F, us, vs, yb, yl, 'band', .24)
    P.box(F, us[0] - .5, us[-1] + .5, vs[0] - .5, vs[-1] + .5, yl, yl + .14, 0x3f5f52, bottom=True)   # pyeongbang
    P.brackets(F, 18, 12, yl + .14, yt, 1.55, 5, 3, relief=True)
    W, D, eave, ridge = 24.4, 18.3, 7.1, 12.75
    P.ridge_strip = lambda *a: None                                 # temple hips are drawn below, curved and unplastered
    lift = 1.05
    xg, tg = P.roof(F, W, D, eave, ridge, 'paljak', ridge=False, thick=.34, soffit_to=.34, lift=lift, fascia=yt, gable_inset=.5)
    P.box(F, -10.5, 10.5, -7.4, 7.4, yt + .0, yt + .02, 0x2f463d, top=False, bottom=True, sides=(0, 0, 0, 0))
    # Main ridge: two courses, the ends sweeping up into owl-tail tiles
    R = [(xg * s, ridge - .1 + .42 * abs(s) ** 2.4, 0) for s in (-1, -.75, -.4, 0, .4, .75, 1)]
    bar(P.ATL, F, R, .3, .5, RIDGE); bar(P.ATL, F, [(u, y + .5, v) for u, y, v in R], .21, .2, 0x6a6f74)
    for s in (-1, 1):
        u = s * xg; y = ridge + .3
        prof = [(-.1, 0), (.42, 0), (.5, .5), (.34, 1.02), (.5, 1.2), (.14, 1.18), (-.02, .82), (-.2, .62)]
        for v in (-.17, .17): P.ATL.poly([F.p(u + s * a, y + b * .62, v) for a, b in prof], RIDGE, None, (0, 0, v))
        for (a, b), (c, d) in zip(prof, prof[1:] + prof[:1]):
            P.ATL.poly([F.p(u + s * a, y + b * .62, -.17), F.p(u + s * c, y + d * .62, -.17), F.p(u + s * c, y + d * .62, .17), F.p(u + s * a, y + b * .62, .17)], 0x6a6f74, None, (s * ((a + c) / 2 - .15), (b + d) / 2 - .6, 0))
    # Raised tile rolls running straight down the slopes on the ribs of the tile picture, hip and gable
    # ridges on the curve of the roof, square flying rafters under the eaves
    zg = D / 2 * (1 - tg); pitch = 1.35 / 3
    Y = lambda s, t: eave + (ridge - eave) * P.g_prof(t) + lift * abs(s) ** 2.6 * max(0, 1 - t / tg) ** 2
    for i, poly in enumerate(P.GIWA.f):                              # planar u, so ribs do not fan out
        c = [P.GIWA.v[k] for k in poly]; m = np.cross(np.subtract(c[1], c[0]), np.subtract(c[2], c[0])) + np.cross(np.subtract(c[2], c[0]), np.subtract(c[3], c[0]))
        for k in poly:
            x, _, z = P.GIWA.v[k]; P.GIWA.uv[k] = ((x - cx if abs(m[2]) > abs(m[0]) else z - cz) / (4 * pitch) + .136, P.GIWA.uv[k][1])

    def slope(q, half, inner, bow, out, put, over):
        """Tile line at distance q along the eave: out, inner = depth of eave and of the upper line."""
        end = 1 if abs(q) <= inner else (half - abs(q)) / (half - inner)
        if end < .06: return
        pts = []
        for k in ([0, end * .5, end] if end > .3 else [0, end]):
            s = q / (half + (inner - half) * k); e = out - bow * (1 - s * s); pts.append(put(q, Y(s, tg * k) + .015, e + (over - e) * k))
        roll(F, pts + ([put(q, Y(0, (tg + 1) / 2) + .015, over / 2), put(q, ridge, 0)] if end == 1 and half > 10 else []))
    for sg in (1, -1):
        for i in range(-26, 27): slope(i * pitch, W / 2, xg, .02 * D, D / 2, lambda q, y, d: (q, y, sg * d), zg)
        for i in range(-19, 20): slope(i * pitch, D / 2, zg, .02 * D, W / 2, lambda q, y, d: (sg * d, y, q), xg)
        for sv in (1, -1):
            bar(P.ATL, F, [(sg * (W / 2 + (xg - W / 2) * k) * (1 if k else .985), Y(1, tg * k) + .02, sv * (D / 2 + (zg - D / 2) * k) * (1 if k else .985)) for k in (0, .16, .36, .66, 1)], .15, .26, RIDGE)
            bar(P.ATL, F, [(sg * xg, Y(0, tg + (1 - tg) * k) - .08, sv * zg * (1 - k)) for k in (0, .25, .5, .75, 1)], .16, .4, RIDGE)
            verge(F, sg, sg * xg, sg * (xg - .52), [(Y(0, tg + (1 - tg) * j / 4), sv * zg * (1 - j / 4)) for j in range(5)], .42)
        P.ATL.poly([F.p(sg * xg, Y(0, tg) - .02, -zg), F.p(sg * xg, Y(0, tg) - .02, zg), F.p(sg * (xg - .55), Y(0, tg) - .02, zg), F.p(sg * (xg - .55), Y(0, tg) - .02, -zg)], RIDGE, None, (0, 1, 0))
        for i in range(24):
            s = -1 + 2 * (i + .5) / 24; e = D / 2 - .02 * D * (1 - s * s); y = Y(s, 0) - .36; u = s * W / 2
            rafter(F, (u, y, sg * (e - .12)), (u * .93, y + .34, sg * (e - 1.9)), .075)
        for i in range(18):
            s = -1 + 2 * (i + .5) / 18; e = W / 2 - .02 * D * (1 - s * s); y = Y(s, 0) - .36; v = s * D / 2
            rafter(F, (sg * (e - .12), y, v), (sg * (e - 1.9), y + .34, v * .92), .075)
    board(P.ATL, P.Frame(cx, cz, 0), '大雄殿', 3.0, 5.98, 6.86, 7.0, .42)
    P.box(F, us[0] + .6, us[-1] - .6, 6.42, 6.5, yb - .14, yb - .06, TIMBER_D, bottom=True)
    f = Wall(cx, cz + 6.5); bx(E, f, -8.4, 8.4, yb - .13, yb - .07, 0, .03, TIMBER_D)
    # Paper lotus lanterns on a cord under the front eave
    y = 5.9; z = cz + 8.1
    for a, b in ((-9.6, -2.2), (2.2, 9.6)): bx(T, Wall(cx, z), a, b, y + .42, y + .44, -.01, .01, 0x3a332a, back=True)
    for u in (-9.6, -5.9, -2.2, 2.2, 5.9, 9.6): bx(T, Wall(cx + u, z), -.012, .012, y + .43, 7.0, -.012, .012, 0x3a332a, back=True)
    for i in range(10):                                             # the board over the middle bay stays clear
        x = cx + (-1 if i < 5 else 1) * (2.9 + 1.5 * (i % 5))
        lathe(E, x, z, [(.1, y - .24), (.27, y - .1), (.3, y + .06), (.2, y + .24), (.09, y + .3)], 8, (0xe8c7a0, 0xe3b9b0, 0xdfe0b8)[i % 3], base=True)
        bx(T, Wall(x, z), -.01, .01, y + .3, y + .43, -.01, .01, 0x3a332a, back=True)


def verge(F, sg, u, wall, line, h):
    """Barge board along a gable edge and the soffit back to the gable wall. line: (y, v) points."""
    i = u - sg * .05
    for (y0, v0), (y1, v1) in zip(line, line[1:]):
        for w, col, n in ((u, TIMBER, sg), (i, TIMBER_D, -sg)):
            P.ATL.poly([F.p(w, y0, v0), F.p(w, y1, v1), F.p(w, y1 - h, v1), F.p(w, y0 - h, v0)], col, None, F.d(n, 0))
        P.ATL.poly([F.p(u, y0 - h, v0), F.p(u, y1 - h, v1), F.p(i, y1 - h, v1), F.p(i, y0 - h, v0)], TIMBER_D, None, (0, -1, 0))
        P.ATL.poly([F.p(u, y0 - .1, v0), F.p(u, y1 - .1, v1), F.p(wall, y1 - .19, v1), F.p(wall, y0 - .19, v0)], JADE, None, (0, -1, 0))


def roll(F, pts):
    """One line of convex tiles down the slope."""
    w, h = .085, .085; u = P.ATL
    for a, b in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[2] - a[2]) or 1; nu, nv = -(b[2] - a[2]) / L * w, (b[0] - a[0]) / L * w
        for s in (1, -1):
            u.poly([F.p(a[0] + s * nu, a[1], a[2] + s * nv), F.p(b[0] + s * nu, b[1], b[2] + s * nv), F.p(b[0], b[1] + h, b[2]), F.p(a[0], a[1] + h, a[2])],
                   0x4a4f54, None, (s * nu * 8, .5, s * nv * 8), smooth=True)


def rafter(F, a, b, r):
    """Square-cut rafter from the eave end a to the wall end b: end face, two sides, underside."""
    L = math.hypot(b[0] - a[0], b[2] - a[2]); nu, nv = -(b[2] - a[2]) / L * r, (b[0] - a[0]) / L * r
    p = lambda q, s, h: F.p(q[0] + s * nu, q[1] + h, q[2] + s * nv)
    P.ATL.poly([p(a, -1, -r), p(a, 1, -r), p(a, 1, r), p(a, -1, r)], 0x9fb5a0, None, F.d(a[0] - b[0], a[2] - b[2]))
    P.ATL.poly([p(a, -1, -r), p(a, 1, -r), p(b, 1, -r), p(b, -1, -r)], 0x3f6d58, None, (0, -1, 0))
    for s in (1, -1): P.ATL.poly([p(a, s, -r), p(a, s, r), p(b, s, r), p(b, s, -r)], 0x4c7c66, None, F.d(s * nu, s * nv))


def pagoda(S, T, x, z):
    f = Wall(x, z); y = .2
    terrace(S, x - 2.6, x + 2.6, z - 2.6, z + 2.6, y, slab=1.3)

    def block(w, y0, y1, col, post=0):
        bx(S, f, -w, w, y0, y1, -w, w, col, back=True, bot=False)
        if post:
            for a in range(4):
                g = Wall(x + w * math.sin(a * math.pi / 2), z + w * math.cos(a * math.pi / 2), a * 90)
                for c in ((-w + post / 2, w - post / 2) + ((0,) if w > 1.2 else ())): bx(S, g, c - post / 2, c + post / 2, y0, y1, 0, .035, G_LIGHT, top=False, bot=False)
    block(1.95, y, y + .2, G_MID); block(1.7, y + .2, y + .72, G_MID, .2); block(1.9, y + .72, y + .86, G_LIGHT)
    block(1.4, y + .86, y + 1.82, G_MID, .2); block(1.62, y + 1.82, y + 1.98, G_LIGHT); y += 1.98
    for w, e, h in ((1.02, 1.62, 1.02), (.84, 1.36, .5), (.7, 1.12, .42)):
        block(w, y, y + h, G_MID, .17); y += h
        for i in range(4):                                         # stepped underside of the roof stone
            q = w + .06 + (e - w - .16) * (i + .3) / 4; bx(S, f, -q, q, y + .05 * i, y + .05 * i + .05, -q, q, G_LIGHT, back=True, top=False)
        y += .2; N = 6
        for a in range(4):
            c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
            g = lambda u, v, yy: (x + u * c + v * s, yy, z - u * s + v * c)
            up = lambda t: .12 * abs(t) ** 3
            for i in range(N):
                t0, t1 = -1 + 2 * i / N, -1 + 2 * (i + 1) / N
                S.face([g(e * t0, e, y), g(e * t1, e, y), g(e * t1, e, y + .13 + up(t1)), g(e * t0, e, y + .13 + up(t0))], G_LIGHT)
                m = (w + e) / 2 * .92
                S.face([g(e * t0, e, y + .13 + up(t0)), g(e * t1, e, y + .13 + up(t1)), g(m * t1, m, y + .27), g(m * t0, m, y + .27)], G_MID)
                k = w * .82; S.face([g(m * t0, m, y + .27), g(m * t1, m, y + .27), g(k * t1, k, y + .46), g(k * t0, k, y + .46)], G_MID)
            S.face([g(-e, e, y), g(e, e, y), g(0, 0, y)], G_DARK, 1, (0, -1, 0))
        flat(S, x - w * .82, x + w * .82, z - w * .82, z + w * .82, y + .46, G_LIGHT); y += .46
    bx(S, f, -.3, .3, y, y + .2, -.3, .3, G_LIGHT, back=True, bot=False)
    lathe(S, x, z, [(.27, y + .2), (.3, y + .34), (.12, y + .42), (.3, y + .56), (.12, y + .62), (.05, y + .68)], 8, G_LIGHT)
    lathe(T, x, z, [(.035, y + .66), (.035, y + 1.35), (.09, y + 1.42), (.01, y + 1.6)], 6, BRASS)


# ── Mireuk Daebul ─────────────────────────────────────────────────────────────

def lerp(tab, y):
    for a, b in zip(tab, tab[1:]):
        if y <= b[0]:
            k = max(0, (y - a[0]) / (b[0] - a[0])); k = k * k * (3 - 2 * k) if len(a) > 4 else k
            return [p + (q - p) * k for p, q in zip(a[1:], b[1:])]
    return list(tab[-1][1:])


def skin(S, rows, col, caps=(False, False), shade=None):
    """Closed rings of equal length, bottom to top (counter-clockwise seen from above)."""
    n = len(rows[0])
    for k, (A, B) in enumerate(zip(rows, rows[1:])):
        for i in range(n):
            j = (i + 1) % n; S.face([A[i], A[j], B[j], B[i]], col, shade(k, i) if shade else 1)
    if caps[0]: S.face(rows[0][::-1], col, .85)
    if caps[1]: S.face(rows[-1], col)


def smooth(path, sub):
    """Catmull-Rom through the points."""
    out = []; q = [path[0], *path, path[-1]]
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(sub):
            t = i / sub; out.append(tuple(.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3) for A, B, C, D in zip(a, b, c, d)))
    return out + [tuple(path[-1])]


def limb(S, path, n, col):
    """Tube through (x, y, z, r across, r along) points, flat caps."""
    rows = []
    for i, p in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        t = [b[k] - a[k] for k in range(3)]; L = math.sqrt(sum(q * q for q in t)); t = [q / L for q in t]
        h = (0, 0, 1) if abs(t[2]) < .8 else (0, 1, 0)
        u = (h[1] * t[2] - h[2] * t[1], h[2] * t[0] - h[0] * t[2], h[0] * t[1] - h[1] * t[0]); L = math.sqrt(sum(q * q for q in u)); u = [q / L for q in u]
        v = (t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0])
        rows.append([tuple(p[k] + u[k] * p[3] * math.cos(q) + v[k] * p[4] * math.sin(q) for k in range(3)) for q in (math.tau * j / n for j in range(n))])
    skin(S, rows, col, (True, True))


def petals(S, x, z, n, r0, r1, r2, y0, y1, y2, col, off=0.):
    """Ring of lotus petals: foot radius r0 at y0, belly r1 at y1, tip r2 at y2, each petal cupped."""
    for i in range(n):
        a = math.tau * (i + off) / n; w = math.pi / n * .97
        p = lambda r, y, t: (x + r * math.sin(a + t), y, z + r * math.cos(a + t))
        c = [p(r0, y0, 0), p(r1 * 1.045, y1, 0), p(r2, y2, 0)]
        for s in (-1, 1):
            e = [p(r0 * .97, y0, s * w), p(r1 * .97, y1, s * w), p((r1 + r2) / 2 * .985, (y1 + y2) / 2 + (y2 - y1) * .18, s * w * .74)]
            out = (math.sin(a + s * w / 2), .2 if y2 > y0 else -.1, math.cos(a + s * w / 2))
            S.face([c[0], e[0], e[1], c[1]], col, .93, out); S.face([c[1], e[1], e[2]], col, 1, out); S.face([c[1], e[2], c[2]], col, 1.04, out)


def buddha(S, T, cx, cz):
    N = 32
    prof = [(5.9, 2.5, 1.85, 0.), (6.6, 2.28, 1.72, 0.), (9.5, 2.2, 1.62, .02), (12.4, 2.12, 1.6, .05), (14.6, 2.3, 1.62, .05), (16.4, 2.62, 1.62, 0.),
            (17.5, 2.72, 1.42, -.05), (18.1, 2.42, 1.2, -.08), (18.5, 1.75, 1.02, -.06), (18.8, 1.16, .92, 0.), (19.05, .98, .88, .04), (19.7, .95, .88, .08)]

    def ring(y, sag=0., d=0., pleat=0.):
        rx, rz, zo = lerp(prof, y); out = []
        for i in range(N):
            a = math.tau * i / N; s, c = math.sin(a), math.cos(a); f = max(0, c) ** 1.5
            e = .86; X, Z = rx * math.copysign(abs(s) ** e, s), rz * math.copysign(abs(c) ** e, c)
            k = 1 + pleat * math.cos(10 * a + .4) * .045 + d * (.07 + .93 * f) / 1.9
            out.append((cx + X * k, y - sag * f, cz + zo + Z * k))
        return out
    rows, tone = [], []
    for y, p in ((5.9, 1.4), (6.25, 1.2), (6.9, 1.), (7.7, .8)): rows.append(ring(y, 0, 0, p)); tone.append(.92)
    folds = 10
    for i in range(folds):                                          # robe falling in U-shaped folds from the forearms
        y = 8.6 + i * .82; g = 1.15 * math.sin(math.pi * min(1, (i + 1.2) / 8)) ** .8 if i < 8 else .75
        q = .5 if i > 7 else 1
        for dy, d, t in ((0, -.09, .84), (.16, .13, 1.0), (.5, .05, 1.02)): rows.append(ring(y + dy, g, d * q, .5 if i < 3 else 0)); tone.append(t)
    for y in (17.0, 17.5, 17.9, 18.2, 18.5, 18.8, 19.05, 19.7): rows.append(ring(y)); tone.append(1)
    skin(S, rows, BUDDHA, (True, False), lambda k, i: tone[k])
    # Neckline: the robe over both shoulders opens in a deep U with a rolled edge; undergarment band across the chest
    def front(x, y):
        rx, rz, zo = lerp(prof, y); s = min(1, abs(x) / rx) ** (1 / .86); return cz + zo + rz * max(0, 1 - s * s) ** .43
    edge = [(1.15, 18.72), (1.3, 17.9), (1.22, 17.0), (.95, 16.1), (.5, 15.4), (0, 15.15)]
    edge = edge + [(-x, y) for x, y in edge[-2::-1]]
    limb(S, [(cx + x, y, front(x, y) + .02, .13, .12) for x, y in edge], 6, BUDDHA)
    for k in (.42, .84):                                            # folds of the upper robe following the neckline
        limb(S, [(cx + x * (1 + k * .75), y - k * (.2 + .9 * (1 - abs(x) / 1.3)), front(x * (1 + k * .75), y - k * (.2 + .9 * (1 - abs(x) / 1.3))) + .0, .08, .07) for x, y in edge[2:-2]], 4, BUDDHA)
    limb(S, [(cx + x, 16.0 - .1 * (1 - (x / .9) ** 2), front(x, 16) + .0, .1, .09) for x in (-.9, -.45, 0, .45, .9)], 4, BUDDHA)
    for y in (19.0, 19.22): limb(S, [(cx + .97 * math.sin(a), y, cz + .06 + .9 * math.cos(a), .05, .05) for a in (-1.4, -.7, 0, .7, 1.4)], 4, BUDDHA_D)
    # Arms, long sleeves and hands: right hand raised at the chest, left hand held before the belly
    for s, el, wr in ((-1, (-3.0, 14.3, .5), (-1.72, 15.35, 2.15)), (1, (3.05, 14.1, .5), (1.25, 13.35, 2.3))):
        limb(S, smooth([(cx + s * 1.45, 18.05, cz - .08, .3, .3), (cx + s * 2.15, 17.72, cz - .08, .8, .8), (cx + s * 2.68, 16.85, cz - .02, .98, .92), (cx + (s * 2.75 + el[0]) / 2, 15.6, cz + .15, .98, .92),
                 (cx + el[0], el[1], cz + el[2], .98, .95), (cx + (el[0] + wr[0]) / 2, (el[1] + wr[1]) / 2 - .05, cz + (el[2] + wr[2]) / 2 + .1, .82, .82),
                 (cx + wr[0], wr[1], cz + wr[2], .55, .58)], 2), 14, BUDDHA)
        # hanging sleeve: a flat drape with three vertical folds
        R = []
        for y, x, z, a, b in ((8.7, 2.72, .62, .42, .62), (9.3, 2.78, .68, .56, .86), (11.0, 2.8, .82, .62, 1.0), (13.0, 2.72, 1.0, .72, 1.12), (14.5, 2.75, .8, .8, 1.05)):
            R.append([(cx + s * x + a * math.sin(t) * (1 + .14 * math.cos(6 * t)), y + (.55 * math.sin(t * 1) * s * -1 if y < 9 else 0), cz + z + b * math.cos(t) * (1 + .1 * math.cos(6 * t))) for t in (math.tau * i / 18 for i in range(18))])
        skin(S, R, BUDDHA, (True, True), lambda k, i: .9 if i % 3 == 0 else 1)
    hx, hy, hz = cx - 1.62, 15.75, cz + 2.42                       # raised hand, palm to the front
    limb(S, [(hx - .05, hy - .5, hz - .22, .36, .26), (hx, hy, hz, .5, .24), (hx, hy + .5, hz + .02, .52, .2), (hx, hy + .68, hz + .02, .46, .17)], 8, BUDDHA)
    for i, (dx, l) in enumerate(((-.36, .78), (-.12, .95), (.12, .9), (.36, .68))):
        limb(S, [(hx + dx, hy + .6, hz + .02, .115, .115), (hx + dx * 1.05, hy + .6 + l * .6, hz + .06, .11, .11), (hx + dx * 1.05, hy + .6 + l, hz + .1, .06, .06)], 6, BUDDHA)
    limb(S, [(hx + .4, hy - .15, hz + .06, .14, .14), (hx + .68, hy + .3, hz + .16, .12, .12), (hx + .66, hy + .62, hz + .2, .06, .06)], 6, BUDDHA)
    hx, hy, hz = cx + .72, 13.3, cz + 2.62                         # lower hand, palm up before the belly
    limb(S, [(hx + .5, hy, hz - .22, .3, .34), (hx + .1, hy, hz, .24, .46), (hx - .42, hy, hz + .1, .17, .46)], 8, BUDDHA)
    for i, dz in enumerate((-.3, -.1, .1, .3)):
        limb(S, [(hx - .4, hy, hz + .1 + dz, .1, .1), (hx - .95, hy + .03, hz + .12 + dz, .1, .1), (hx - 1.18, hy + .12, hz + .1 + dz, .05, .05)], 5, BUDDHA)
    limb(S, [(hx + .15, hy + .15, hz + .3, .12, .12), (hx - .2, hy + .38, hz + .34, .11, .11), (hx - .5, hy + .42, hz + .3, .05, .05)], 5, BUDDHA)
    # Head: full cheeks, long ears, downcast eyes
    hd = [(19.25, .55, .5, .3), (19.42, .92, .92, .28), (19.75, 1.2, 1.22, .22), (20.2, 1.36, 1.36, .16), (20.8, 1.43, 1.42, .1), (21.4, 1.42, 1.4, .06), (22.0, 1.36, 1.34, .04), (22.4, 1.3, 1.28, .04)]
    R = []
    for y, rx, rz, zo in hd:
        ring_ = []
        for i in range(24):
            a = math.tau * i / 24; s, c = math.sin(a), math.cos(a); d = 0
            if c > .5 and 20.7 < y < 20.9: d = -.07 if abs(s) > .15 else 0     # eye hollows
            ring_.append((cx + rx * s, y, cz + zo + (rz + d) * c))
        R.append(ring_)
    skin(S, R, BUDDHA, (True, False))
    fz = lambda x, y: cz + lerp(hd, y)[2] + lerp(hd, y)[1] * math.sqrt(max(0, 1 - (x / lerp(hd, y)[0]) ** 2))
    q = [(cx, 21.18, fz(0, 21.18) - .02), (cx, 20.42, fz(0, 20.42) + .3), (cx, 20.28, fz(0, 20.28) + .02)]      # nose
    for s in (-1, 1):
        w = [(cx + s * .1, 21.18, fz(.1, 21.18) - .05), (cx + s * .27, 20.38, fz(.27, 20.38) - .03)]
        S.face([q[0], q[1], w[1], w[0]], BUDDHA, 1, (s, .1, .6)); S.face([q[1], q[2], w[1]], BUDDHA, .85, (s * .2, -1, .3))
        limb(S, [(cx + s * x, y, fz(x, y) - .03, .05, .07) for x, y in ((.12, 21.12), (.45, 21.32), (.82, 21.26), (1.05, 21.02))], 4, BUDDHA)   # brow
        limb(S, [(cx + s * x, y, fz(x, y) - .05, r, .1) for x, y, r in ((.22, 20.86, .03), (.4, 20.9, .1), (.64, 20.9, .1), (.88, 20.84, .03))], 6, BUDDHA)   # lid
        limb(S, [(cx + s * x, y, fz(x, y) + .035, .014, .014) for x, y in ((.2, 20.82), (.42, 20.79), (.64, 20.79), (.9, 20.82))], 3, 0x6d6a62)        # eye line
        limb(S, [(cx + s * 1.42, 21.35, cz + .1, .16, .3), (cx + s * 1.52, 21.0, cz + .12, .15, .34), (cx + s * 1.46, 20.4, cz + .12, .12, .2), (cx + s * 1.42, 19.6, cz + .14, .15, .22), (cx + s * 1.38, 19.35, cz + .14, .06, .1)], 8, BUDDHA)
    for y, w, r in ((20.03, .36, .075), (19.9, .3, .085)):
        limb(S, [(cx + x * w, y + .035 * abs(x), fz(x * w, y) + .0, r * (1 - .7 * abs(x)), .07) for x in (-1, -.5, 0, .5, 1)], 5, BUDDHA_D if y > 20 else BUDDHA)
    lathe(T, cx, fz(0, 21.5) - .02, [(.02, 21.42), (.1, 21.46), (.1, 21.56), (.02, 21.6)], 8, GOLD)
    # Jewelled crown and the flat square canopy stone (gat) with a second small tier
    lathe(S, cx, cz + .05, [(1.42, 22.1), (1.5, 22.18), (1.5, 22.36), (1.42, 22.42), (1.46, 23.12), (1.54, 23.2), (1.54, 23.32)], 24, BUDDHA)
    for k in range(-3, 4):
        a = k * 24; f = Wall(cx + 1.43 * math.sin(math.radians(a)), cz + .05 + 1.43 * math.cos(math.radians(a)), a); h = .62 - .05 * abs(k)
        S.face([f.p(-.24, 22.42, .05), f.p(.24, 22.42, .05), f.p(.26, 22.42 + h * .6, .1), f.p(0, 22.42 + h, .06), f.p(-.26, 22.42 + h * .6, .1)], BUDDHA_D if k % 2 else G_LIGHT)
    lathe(T, cx, cz + 1.56, [(.02, 22.55), (.15, 22.66), (.15, 22.8), (.02, 22.92)], 8, GOLD)

    def slab(a, y0, y1, up, col, up0=0):
        n = 6; K = []
        for q in range(4):
            for i in range(n):
                t = -1 + 2 * i / n; c, s = math.cos(q * math.pi / 2), math.sin(q * math.pi / 2); r = 1 - .035 * (1 - t * t)
                u, v = a * t, a * r; K.append((cx + u * c + v * s, abs(t) ** 3, cz + .05 - u * s + v * c))
        lo = [(x, y0 + up * k, z) for x, k, z in K]; hi = [(x, y1 + up * k, z) for x, k, z in K]
        m = [(cx + (x - cx) * .55, y1 + .2, cz + .05 + (z - cz - .05) * .55) for x, k, z in K]
        skin(S, [lo, hi, m], col, (False, True)); c = (cx, y0, cz + .05)
        for i in range(len(lo)): S.face([lo[i], lo[(i + 1) % len(lo)], c], BUDDHA_D, .95, (0, -1, 0))
    slab(2.2, 23.32, 23.6, .14, BUDDHA); slab(1.25, 23.8, 24.0, .08, BUDDHA)
    lathe(S, cx, cz + .05, [(.5, 24.18), (.34, 24.24), (.44, 24.4), (.34, 24.58), (.02, 24.75)], 12, BUDDHA)
    # Feet under the hem
    for s in (-1, 1): limb(S, [(cx + s * .8, 6.1, cz + 1.2, .5, .28), (cx + s * .85, 6.07, cz + 2.0, .5, .2), (cx + s * .88, 6.0, cz + 2.35, .4, .1)], 8, BUDDHA)


def mireuk(S, T, E):
    cx, cz, y = 9.2, -15.8, 1.65
    x0, x1, z0, z1 = cx - 8, cx + 8, cz - 5, cz + 11
    terrace(S, x0, x1, z0, z1, y, slab=1.6)
    stairs(S, cx - 3.2, cx + 3.2, z1 + .06, -.03, y, 8, .33, -.8)
    buddha(S, T, cx, cz)
    f = Wall(cx, cz)
    # Pedestal: two stepped plinths, an octagonal waist with sunk panels between rings of lotus petals
    for a, b, h0, h1, c in ((4.5, 4.05, 0, .5, G_MID), (4.2, 3.75, .5, .95, G_LIGHT)):
        for g, r in ((Wall(cx, cz + b), a), (Wall(cx, cz - b, 180), a), (Wall(cx + a, cz, 90), b), (Wall(cx - a, cz, 270), b)):
            coursed(S, g, -r, r, y + h0, y + h1 - .1, .5, 1.6, c); moulding(S, g, -r - .05, r + .05, [(y + h1 - .1, 0), (y + h1 - .1, .05), (y + h1, .05), (y + h1, 0)], G_LIGHT, ends=False)
        flat(S, cx - a, cx + a, cz - b, cz + b, y + h1, G_LIGHT)
    q = math.pi / 8
    lathe(S, cx, cz, [(3.7, y + .95), (3.7, y + 1.2), (3.55, y + 1.26)], 8, G_MID, q)
    petals(S, cx, cz, 16, 2.75, 3.3, 3.5, y + 1.95, y + 1.75, y + 1.28, G_LIGHT)
    lathe(S, cx, cz, [(2.95, y + 1.2), (2.7, y + 1.98), (2.62, y + 2.06), (2.42, y + 2.12), (2.42, y + 2.85), (2.62, y + 2.92), (2.7, y + 3.02), (2.8, y + 3.05), (3.3, y + 4.1), (3.0, y + 4.25)], 8, G_MID, q)
    for k in range(8):
        r = 2.42 * math.cos(q); g = Wall(cx + r * math.sin(k * math.pi / 4), cz + r * math.cos(k * math.pi / 4), k * 45)
        bx(S, g, -.62, .62, y + 2.24, y + 2.74, 0, .05, G_LIGHT); lathe_flower(S, g, 0, y + 2.49, .2)
    petals(S, cx, cz, 16, 2.75, 3.35, 3.72, y + 2.98, y + 3.5, y + 4.12, G_LIGHT, .5); petals(S, cx, cz, 16, 2.7, 3.2, 3.6, y + 3.05, y + 3.65, y + 4.24, G_LIGHT)
    lathe(E, cx, cz, [(3.62, y + .97), (3.62, y + 1.02)], 8, PAPER, q, cap=False); bx(E, Wall(cx, cz + 4.12), -3.6, 3.6, y + .5, y + .56, .0, .1, PAPER)
    # Offering table, incense burner with three legs and lugs, two lanterns, stone kerbs
    g = Wall(cx, cz + 5.3); bx(S, g, -1.7, 1.7, y + .82, y + 1.0, -.45, .45, G_LIGHT, back=True)
    for u in (-1.3, 1.3): bx(S, g, u - .16, u + .16, y, y + .82, -.32, .32, G_MID, back=True, top=False, bot=False)
    z = cz + 7.0
    lathe(T, cx, z, [(.3, y + .34), (.58, y + .52), (.64, y + .8), (.55, y + 1.0), (.66, y + 1.06), (.66, y + 1.14), (.54, y + 1.14), (.5, y + 1.02)], 14, BRASS, base=True, cap=True)
    for k in range(3):
        a = k * math.tau / 3; limb(T, [(cx + .4 * math.sin(a), y + .5, z + .4 * math.cos(a), .1, .1), (cx + .52 * math.sin(a), y + .2, z + .52 * math.cos(a), .06, .06), (cx + .5 * math.sin(a), y, z + .5 * math.cos(a), .08, .08)], 6, BRASS)
    for s in (-1, 1): limb(T, [(cx + s * .6, y + .95, z, .05, .05), (cx + s * .78, y + 1.15, z, .05, .05), (cx + s * .74, y + 1.45, z, .05, .05), (cx + s * .56, y + 1.5, z, .04, .04)], 5, BRASS)
    for s in (-1, 1): lantern(S, E, cx + s * 4.9, cz + 7.3, y, 1.12)
    # Walled court: tiled stone screen behind, a short open gallery on each side, kerb in front
    hw = 2.7; F = P.Frame(cx, z0 + .5, 0)
    for g, r in ((Wall(cx, z0 + .75), 7.7), (Wall(cx, z0 + .25, 180), 7.7)): coursed(S, g, -r, r, y, y + hw, .55, 1.7, G_MID)
    for s in (-1, 1): coursed(S, Wall(cx + s * 7.7, z0 + .5, s * 90), -.25, .25, y, y + hw, .55, .6, G_MID)
    P.roof(F, 15.8, 1.3, y + hw, y + hw + .42, 'matbae', ridge=False, thick=.12, soffit_to=.5, plain=True, lift=0)
    bar(P.ATL, F, [(u, y + hw + .36, 0) for u in (-7.9, 0, 7.9)], .1, .14, RIDGE)
    for s in (-1, 1):
        gz = z0 + 6.4; F = P.Frame(cx + s * 6.85, gz, -s * math.pi / 2)           # local +v looks at the statue
        L, dv = 4.6, .8
        F2 = P.Frame(cx + s * 6.85, gz, s * math.pi / 2)
        P.box(F2, -L - .25, L + .25, -dv - .25, dv + .25, y, y + .26, P.C_STONE, 'ashlar', tile=4, topcol=P.C_STONE_TOP)
        side = 1 if F2.d(0, 1)[0] * s < 0 else -1
        us = [-L + 2 * L * i / 4 for i in range(5)]; ye = y + 3.0
        for u in us:
            for v in (-dv, dv): P.column(F2, u, v, y + .26, ye, .13, P.C_COLUMN, 8)
        for k in (.09, -.09):
            P.ATL.poly([F2.p(-L, y + .26, -side * dv + k), F2.p(L, y + .26, -side * dv + k), F2.p(L, ye, -side * dv + k), F2.p(-L, ye, -side * dv + k)], P.C_WHITE, P.quad_uv('wall', 0, 4), F2.d(0, k))
        P.band(F2, us, [-dv, dv], ye, ye + .3, 'band', .08)
        xg, _ = P.roof(F2, 2 * L + 1.3, 2.75, ye + .28, ye + 1.25, 'matbae', ridge=False, thick=.16, soffit_to=.45)
        bar(P.ATL, F2, [(u, ye + 1.18 + .1 * (u / 5) ** 2, 0) for u in (-L - .6, -2.6, 0, 2.6, L + .6)], .13, .22, RIDGE)
        for a in (-1, 1):
            for b in (-1, 1): verge(F2, a, a * (L + .65), a * (L + .1), [(ye + .28 + .97 * P.g_prof(t), b * 1.375 * (1 - t)) for t in (0, .5, 1)], .2)
        for i in range(25):
            u = -L - .5 + (2 * L + 1.0) * i / 24
            for q in (1, -1): roll(F2, [(u, ye + .3, q * 1.36), (u, ye + .28 + .97 * P.g_prof(.5) + .02, q * .69), (u, ye + 1.25, 0)])
    for s in (-1, 1):
        for a, b, g in ((-2.2, 2.2, Wall(cx + s * 7.7, z0 + 13.6, s * 90)), (-7.9, -3.75, Wall(cx, z1 - .3)) if s < 0 else (3.75, 7.9, Wall(cx, z1 - .3))):
            bx(S, g, a, b, y, y + .5, -.16, .16, G_MID, back=True, bot=False); bx(S, g, a - .03, b + .03, y + .5, y + .64, -.22, .22, G_LIGHT, back=True)


def lathe_flower(S, g, u, y, r):
    """Eight-petalled boss carved on a panel."""
    for k in range(8):
        a, b = math.tau * k / 8, math.tau * (k + 1) / 8; m = (a + b) / 2
        S.face([g.p(u, y, .1), g.p(u + r * .7 * math.cos(a), y + r * .7 * math.sin(a), .055), g.p(u + r * math.cos(m), y + r * math.sin(m), .07), g.p(u + r * .7 * math.cos(b), y + r * .7 * math.sin(b), .055)], G_MID, 1, g.d(d=1))


def share(path):
    """Point the embedded atlas pictures at the shared files in tex/ and drop their bytes."""
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); raw = b[28 + n:]
    drop = {im.pop('bufferView') for im in j['images']}
    for im in j['images']: im.pop('mimeType', None); im['uri'] = f"tex/{im['name']}.jpg"
    out, views, at = b'', [], {}
    for i, v in enumerate(j['bufferViews']):
        if i in drop: continue
        at[i] = len(views); s = v.get('byteOffset', 0); v['byteOffset'] = len(out); views.append(v); out += raw[s:s + v['byteLength']]; out += b'\0' * (-len(out) % 4)
    j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
    for a in j['accessors']: a['bufferView'] = at[a['bufferView']]
    js = json.dumps(j, ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + out)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    P.ATL, P.GIWA, P.GLOW = P.Acc(), P.Acc(), P.Acc()
    S = Bucket('Granite_Terrace_Buddha', .84, 0, (.58, .48, .34), .38)
    T = Bucket('Gilt_Bronze_Accents', .4, .7, (.88, .70, .30), .35)
    E = Bucket('Night_Glow_Temple_Lanterns', .5, 0, (1, .78, .40), 2.15)
    daeungjeon(S, T, E); mireuk(S, T, E)
    pagoda(S, T, -4.4, 29.0)
    for s in (-1, 1): lantern(S, E, -4.4 + s * 5.2, 26.4, .05, 1.0)
    img = lambda n: P.load_canonical_tex(n, None)[0]
    obs = [S.obj(48), P.make_obj('Palace_Atlas', P.ATL, P.material('Palace_Atlas', img('palace-atlas'), .8)),
           P.make_obj('Palace_Giwa', P.GIWA, P.material('Palace_Giwa', img('palace-giwa'), .74), smooth=True), T.obj(), E.obj()]
    print('[bongeunsa]', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs})
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_apply=True, export_normals=True, export_texcoords=True,
                              export_materials='EXPORT', export_image_format='AUTO', export_vertex_color='ACTIVE', export_animations=False)
    share(out)
    tex = os.path.join(os.path.dirname(str(out)), 'tex')             # the compressor opens the shared pictures beside the file
    if not os.path.exists(tex): os.symlink(os.path.join(P.OUT, 'tex'), tex)


if __name__ == '__main__':
    export_hero(build, 'bongeunsa')
