"""
scripts/blender/gen_hero_dongmyo.py, Seoul Donggwanwangmyo (Dongmyo) shrine (MIT License)

Output: public/models/heroes/palace-dongmyo.glb (same id, origin, axes and ground datum as the
simple model gen_palaces.py used to make; +X east, +Y up, -Z north, metres).

Facts, with sources
  - Built 1599 to 1601. Main hall 5 bays by 6, ikgong brackets, double eaves, front hall and main hall
    joined, side and rear walls of brick (Korea Heritage Service, digital.khs.go.kr, Treasure record).
  - The ridge is T-shaped: the front hall is a gable roof across the front, the main hall behind it is
    hip-and-gable. A narrow aisle with a row of columns runs round three sides, not the front. The front has
    slatted doors, both side walls have small arched openings, the rear wall one plank door in the middle, the
    building stands on a second step on a broad platform (Encyclopedia of Korean Culture, E0027987).
  - East and west side halls: 5 bays, gable roofs, ikgong. Inner gate: 3 bays by 4, hip-and-gable, plaque
    reading Dongmyo (two characters). Outer gate: 5 bays by 2, gable roof, dapo brackets (KHS, dapsa.kr/blog/?p=9501).
  - A square stone altar stands east of the way in, and a dismounting stele and a second warning stele stand
    at the entrance; broad flagstones, not a three-lane royal way, lead to the hall (same two sources).
Estimates (no measured drawing was available): every height, bay width and member size; the split of the
  outer gate bays; which way the plaque reads (right to left, the usual way) and its colours; size and place
  of the brick roundels; position and size of altar and steles; all of the three small service buildings.
  No source describes a stele pavilion, so none is made: the 1785 stele is indoors.
  Footprints and floor levels are those of the earlier model (OSM, terrain fitted) so the colliders still fit.
  The outer gate fills the gap the OSM wall leaves, on terrain level, with its three middle bays open.

Two meshes, two draw calls: Palace_Atlas and Palace_Giwa with the shared pictures in models/heroes/tex by uri.
Usage: /tmp/bv/bin/python scripts/blender/gen_hero_dongmyo.py [-- out.glb]
"""
import json
import math
import os
import random
import struct
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import gen_palaces as gp  # noqa: E402
from gen_palaces import Frame, lin, quad_uv, uvr  # noqa: E402
from hero_output import export_hero  # noqa: E402

ROOT = gp.ROOT
LAT, LON = 37.573008, 127.018298
R = random.Random(1601)

STONE, STONE_D, STONE_T = 0xc3beb3, 0xa39e94, 0xcbc6ba
BRICK, BRICK_L, BRICK_D = 0xa09e99, 0xb5b2ab, 0x6d6c69
RED, RED_D, RED_L = 0x733024, 0x4f231b, 0x84402f
GREEN, GREEN_D = 0x4d7a66, 0x2c4a40
BLUE = 0x3d5f7e
PLASTER, EARTH = 0xe0d8c6, 0xcdbfa6
RIDGE_W, RIDGE_T = 0xcfc9bc, 0x4a4e52
DARK = 0x1d1613
GIWA = 0x8f949a


def poly(p, col, uv=None, hint=None, smooth=False):
    gp.ATL.poly(p, col, uv, hint, smooth)


def bx(F, u0, u1, v0, v1, y0, y1, col, sides=(1, 1, 1, 1), top=True, bottom=False, topcol=None):
    gp.box(F, u0, u1, v0, v1, y0, y1, col, top=top, sides=sides, bottom=bottom, topcol=topcol)


def prof(t):
    return .62 * t + .38 * t * t


# ── terrain (same tiles and interpolation as the game) ───────────────────────
_dem = {}


def dem(pts):
    need = [p for p in {(round(x, 2), round(z, 2)) for x, z in pts} if p not in _dem]
    if need:
        with open(os.path.join(ROOT, 'public/chunks/manifest.json')) as f:
            O = json.load(f)['origin']
        X, Z = (LON - O['lon']) * O['kx'], (O['lat'] - LAT) * O['kz']
        q = [[X, Z]] + [[X + x, Z + z] for x, z in need]
        h = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')],
                                      input=json.dumps(q), capture_output=True, text=True, check=True).stdout)
        for p, y in zip(need, h[1:]): _dem[p] = y - h[0]
    return [_dem[(round(x, 2), round(z, 2))] for x, z in pts]


def ground(F, u, v):
    p = F.p(u, 0, v)
    return dem([(p[0], p[2])])[0]


# ── masonry ──────────────────────────────────────────────────────────────────
def rows(F, p0, p1, y0, y1, n, col, h, rep, wob=.05):
    """Coursed face from (u,v) p0 to p1. h: metres for the two courses of the ashlar strip, rep: metres per strip length."""
    L = math.dist(p0, p1)
    y, k = y1, 0
    while y > y0 + 1e-3:
        b = max(y0, y - h)
        o = R.random()
        c = lin(col)
        s = 1 - wob * R.random() * 2
        vv = 1 - (y - b) / h
        poly([F.p(p0[0], b, p0[1]), F.p(p1[0], b, p1[1]), F.p(p1[0], y, p1[1]), F.p(p0[0], y, p0[1])],
             (c[0] * s, c[1] * s, c[2] * s, 1), [uvr('ashlar', o, vv), uvr('ashlar', o + L / rep, vv), uvr('ashlar', o + L / rep, 1), uvr('ashlar', o, 1)], F.d(*n))
        y = b


def ashlar(F, p0, p1, y0, y1, n, col=STONE):
    rows(F, p0, p1, y0, y1, n, col, .8, 3.6)


def brick(F, p0, p1, y0, y1, n, col=BRICK):
    rows(F, p0, p1, y0, y1, n, col, .19, .95, .04)


def paving(F, u0, u1, v0, v1, y, col, row, rep):
    n = max(1, round((v1 - v0) / (2 * row)))
    for i in range(n):
        a, b = v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n
        o = R.random()
        q = (u1 - u0) / rep
        poly([F.p(u0, y, b), F.p(u1, y, b), F.p(u1, y, a), F.p(u0, y, a)], col,
             [uvr('ashlar', o, 0), uvr('ashlar', o + q, 0), uvr('ashlar', o + q, 1), uvr('ashlar', o, 1)], (0, 1, 0))


def platform(F, a, b, y0, y1, row=.6, rep=3.4, fcol=STONE_T, y_foot=None):
    """Cut-stone platform, half sizes a and b, with a projecting cap course."""
    c, e = .17, .06
    for p0, p1, n in (((-a, b), (a, b), (0, 1)), ((a, -b), (-a, -b), (0, -1)), ((a, b), (a, -b), (1, 0)), ((-a, -b), (-a, b), (-1, 0))):
        ashlar(F, p0, p1, y0, y1 - c, n)
    bx(F, -a - e, a + e, -b - e, b + e, y1 - c, y1, STONE_T, top=False, bottom=True)
    paving(F, -a - e, a + e, -b - e, b + e, y1, fcol, row, rep)


def steps(F, uc, w, v0, y1, y0, rail=True):
    """Flight going down towards +v from the platform edge v0."""
    n = max(1, math.ceil((y1 - y0) / .19) - 1)
    r = (y1 - y0) / (n + 1)
    t = .31
    for i in range(n):
        y = y1 - r * (i + 1)
        a, b = v0 + t * i, v0 + t * (i + 1)
        c = STONE_T if i % 2 else STONE
        poly([F.p(uc - w, y, b), F.p(uc + w, y, b), F.p(uc + w, y, a), F.p(uc - w, y, a)], c, None, (0, 1, 0))
        lo = y - r if i < n - 1 else y0 - .5
        poly([F.p(uc - w, lo, b), F.p(uc + w, lo, b), F.p(uc + w, y, b), F.p(uc - w, y, b)], STONE_D, None, F.d(0, 1))
    L = v0 + t * n
    if rail:
        for s in (-1, 1):
            u0, u1 = sorted((uc + s * w, uc + s * (w + .3)))
            gp.slope_bar(F, u0, u1, v0, y1 - .02, L + .1, y0 + r, .1, STONE)
            for u, nn in ((u0, -1), (u1, 1)):
                poly([F.p(u, y0 - .5, v0), F.p(u, y0 - .5, L + .1), F.p(u, y0 + r, L + .1), F.p(u, y1, v0)], STONE_D, None, F.d(nn, 0))
            poly([F.p(u0, y0 - .5, L + .1), F.p(u1, y0 - .5, L + .1), F.p(u1, y0 + r, L + .1), F.p(u0, y0 + r, L + .1)], STONE_D, None, F.d(0, 1))
    else:
        for s in (-1, 1):
            for i in range(n):
                y = y1 - r * (i + 1)
                poly([F.p(uc + s * w, y0 - .5, v0 + t * i), F.p(uc + s * w, y0 - .5, v0 + t * (i + 1)), F.p(uc + s * w, y, v0 + t * (i + 1)), F.p(uc + s * w, y, v0 + t * i)], STONE_D, None, F.d(s, 0))
    return L


# ── timber ───────────────────────────────────────────────────────────────────
def column(F, u, v, y0, y1, r=.2, base=.16, n=8):
    if base: gp.taper(F, u, v, y0, y0 + base, r * 1.75, r * 1.75, r * 1.45, r * 1.45, STONE_T)
    gp.column(F, u, v, y0 + base, y1, r, RED, n)


def beam(F, p0, p1, y0, y1, w, reg='band', col=0xe4ddd2, rep=1):
    """Horizontal timber between two points on one axis, painted on both faces."""
    along_u = abs(p1[0] - p0[0]) > abs(p1[1] - p0[1])
    L = math.dist(p0, p1)
    for s in (1, -1):
        o = (0, s * w) if along_u else (s * w, 0)
        a, b = (p0[0] + o[0], p0[1] + o[1]), (p1[0] + o[0], p1[1] + o[1])
        poly([F.p(a[0], y0, a[1]), F.p(b[0], y0, b[1]), F.p(b[0], y1, b[1]), F.p(a[0], y1, a[1])], col, quad_uv(reg, 0, rep), F.d(o[0], o[1]))
    o = (0, w) if along_u else (w, 0)
    for y, h in ((y0, -1), (y1, 1)):
        poly([F.p(p0[0] - o[0], y, p0[1] - o[1]), F.p(p1[0] - o[0], y, p1[1] - o[1]), F.p(p1[0] + o[0], y, p1[1] + o[1]), F.p(p0[0] + o[0], y, p0[1] + o[1])],
             GREEN_D if reg == 'band' else RED_D, None, (0, h, 0))


def ikgong(F, u, v, du, dv, y0, y1, plain=False, lite=False):
    """Two stacked tongues (ikgong) out of a column head, a cross arm and its bearing block."""
    h = y1 - y0
    k = math.hypot(du, dv)
    du, dv = du / k, dv / k
    G = Frame(*[F.p(u, 0, v)[i] for i in (0, 2)], 0)
    d = F.d(du, dv)
    G.ca, G.sa = d[2], -d[0]                 # local +v is outward
    cs = (RED_L, RED, RED_L) if plain else (0x5f8f7a, BLUE, 0x6e9b84)
    for (l, a, b, w), c in zip(((.62, .0, .42, .09), (.86, .46, .9, .09)) if not lite else ((.7, .1, .9, .09),), cs):
        ya, yb = y0 + h * a, y0 + h * b
        q = [(.0, ya), (l * .55, ya), (l, yb - (yb - ya) * .35), (l * .92, yb), (.0, yb)]
        for s in (1, -1):
            poly([G.p(s * w, y, z) for z, y in q], c, None, G.d(s, 0))
        for (z0, ya_), (z1, yb_) in zip(q[:-2], q[1:-2]):
            poly([G.p(-w, ya_, z0), G.p(w, ya_, z0), G.p(w, yb_, z1), G.p(-w, yb_, z1)], 0xb98a62 if not plain else c, None, (G.d(0, 1)[0], -.6, G.d(0, 1)[2]))
    if not lite: bx(G, -.5, .5, -.08, .1, y0 + h * .5, y0 + h * .86, cs[2], bottom=True, top=False, sides=(1, 0, 1, 1))


def hwaban(F, u, v, du, dv, y0, y1, plain=False):
    # flower-shaped strut between two brackets
    G = Frame(*[F.p(u, 0, v)[i] for i in (0, 2)], 0)
    d = F.d(du, dv)
    G.ca, G.sa = d[2], -d[0]
    h = y1 - y0
    c = 0x456b5c
    pts = [(-.09, 0), (.09, 0), (.13, h * .4), (.31, h), (-.31, h), (-.13, h * .4)]
    poly([G.p(a, y0 + b, .11) for a, b in pts], c, None, G.d(0, 1))


def slats(F, u0, u1, v, y0, y1, leaves, s=1, step=.19):
    """Slatted door leaves (salchang): frame, upright bars before the dark room, two rails, a panel at the foot."""
    n = F.d(0, s)
    poly([F.p(u0, y0, v), F.p(u1, y0, v), F.p(u1, y1, v), F.p(u0, y1, v)], DARK, None, n)
    sd = (1, 0, 1, 1) if s > 0 else (0, 1, 1, 1)
    vv = lambda a, b: sorted((v + s * a, v + s * b))
    bx(F, u0, u1, *vv(0, .16), y0, y0 + .16, RED_D, sides=sd)
    bx(F, u0, u1, *vv(0, .16), y1 - .14, y1, RED_D, sides=sd, top=False, bottom=True)
    w = (u1 - u0) / leaves
    ph = y0 + .16 + (y1 - y0) * .22
    for i in range(leaves):
        a, b = u0 + i * w, u0 + (i + 1) * w
        for e in ((a, a + .09), (b - .09, b)): bx(F, *e, *vv(0, .1), y0 + .16, y1 - .14, RED, sides=sd, top=False)
        bx(F, a + .09, b - .09, *vv(0, .06), y0 + .16, ph, RED_L, sides=(sd[0], sd[1], 0, 0))
        bx(F, a + .2, b - .2, *vv(.06, .085), y0 + .27, ph - .11, RED, sides=(sd[0], sd[1], 0, 0))
        m = max(2, round((w - .18) / step))
        for k in range(1, m):
            c = a + .09 + (w - .18) * k / m
            z = v + s * .07
            for q in ((c - .032, v + s * .01, c, z), (c, z, c + .032, v + s * .01)):
                poly([F.p(q[0], ph, q[1]), F.p(q[2], ph, q[3]), F.p(q[2], y1 - .14, q[3]), F.p(q[0], y1 - .14, q[1])], 0x9a4635, None, n)
        for y in (ph + (y1 - ph) * .3, ph + (y1 - ph) * .66):
            bx(F, a + .09, b - .09, *vv(0, .08), y, y + .07, RED, sides=(sd[0], sd[1], 0, 0), bottom=True)


def planks(F, u0, u1, v, y0, y1, s=1):
    # pair of plank leaves in a frame
    sd = (1, 0, 1, 1) if s > 0 else (0, 1, 1, 1)
    vv = lambda a, b: sorted((v + s * a, v + s * b))
    for e in ((u0, u0 + .13), (u1 - .13, u1)): bx(F, *e, *vv(-.02, .13), y0, y1, RED_D, sides=sd, top=False)
    bx(F, u0, u1, *vv(-.02, .15), y0, y0 + .16, RED_D, sides=sd)
    bx(F, u0, u1, *vv(-.02, .15), y1 - .14, y1, RED_D, sides=sd, top=False, bottom=True)
    z = v + s * .04
    a, b, c, d = u0 + .13, u1 - .13, y0 + .16, y1 - .14
    for k in range(2):
        ya, yb = c + (d - c) * k / 2, c + (d - c) * (k + 1) / 2
        poly([F.p(a, ya, z), F.p(b, ya, z), F.p(b, yb, z), F.p(a, yb, z)], 0xe8e0d8, quad_uv('gate', 0, 1), F.d(0, s))
    m = (a + b) / 2
    for e in (-.14, .14) if s > 0 else ():
        bx(F, m + e - .05, m + e + .05, *vv(.04, .09), (c + d) / 2 - .05, (c + d) / 2 + .05, 0x2f2c29, sides=sd, bottom=True)


def infill(F, p0, p1, n, y0, y1, low=.8, plain=True):
    """Timber wall bay: stone foot, plaster panel, post strips and a middle rail."""
    ashlar(F, p0, p1, y0, y0 + low, n, 0xb6ad9e)
    L = math.dist(p0, p1)
    poly([F.p(p0[0], y0 + low, p0[1]), F.p(p1[0], y0 + low, p1[1]), F.p(p1[0], y1, p1[1]), F.p(p0[0], y1, p0[1])], PLASTER, quad_uv('plaster', 0, L / 4), F.d(*n))
    d = ((p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L)

    def bar(a, b, ya, yb, o):
        q0, q1 = (p0[0] + d[0] * a + n[0] * o, p0[1] + d[1] * a + n[1] * o), (p0[0] + d[0] * b + n[0] * o, p0[1] + d[1] * b + n[1] * o)
        r0, r1 = (q0[0] - n[0] * o, q0[1] - n[1] * o), (q1[0] - n[0] * o, q1[1] - n[1] * o)
        poly([F.p(q0[0], ya, q0[1]), F.p(q1[0], ya, q1[1]), F.p(q1[0], yb, q1[1]), F.p(q0[0], yb, q0[1])], RED, None, F.d(*n))
        poly([F.p(r0[0], yb, r0[1]), F.p(r1[0], yb, r1[1]), F.p(q1[0], yb, q1[1]), F.p(q0[0], yb, q0[1])], RED_L, None, (0, 1, 0))
        if ya > y0 + low: poly([F.p(r0[0], ya, r0[1]), F.p(r1[0], ya, r1[1]), F.p(q1[0], ya, q1[1]), F.p(q0[0], ya, q0[1])], RED_D, None, (0, -1, 0))
    bar(0, L, y0 + low, y0 + low + .16, .06)
    bar(0, L, (y0 + low + y1) / 2 + .1, (y0 + low + y1) / 2 + .24, .05)


# ── roofs ────────────────────────────────────────────────────────────────────
def slope(F, P, ns, nt, along, out):
    """Tiled surface P(s, t) -> (u, v, y), t up the slope. Tile rows always run straight up: the picture is laid by position."""
    g = [[P(-1 + 2 * i / ns, j / nt) for i in range(ns + 1)] for j in range(nt + 1)]
    d = [0]
    m = ns // 2
    for j in range(nt): d.append(d[-1] + math.dist(g[j][m], g[j + 1][m]))
    for j in range(nt):
        for i in range(ns):
            q = [(g[j][i], d[j]), (g[j][i + 1], d[j]), (g[j + 1][i + 1], d[j + 1]), (g[j + 1][i], d[j + 1])]
            keep = [q[0]]
            for x in q[1:]:
                if math.dist(x[0], keep[-1][0]) > .01 and math.dist(x[0], keep[0][0]) > .01: keep.append(x)
            if len(keep) < 3: continue
            gp.GIWA.poly([F.p(p[0], p[2], p[1]) for p, _ in keep], lin(GIWA), [(p[along] / 1.25, e / 1.25) for p, e in keep], (F.d(*out)[0] * .2, 1, F.d(*out)[2] * .2))
    return g


def eave(F, outer, inner, out, sp=.46, fly=True, plain=False, thick=.2):
    """Eave edge: tile ends, edge board, painted long rafters underneath and separate flying rafters."""
    L = [0]
    for a, b in zip(outer, outer[1:]): L.append(L[-1] + math.dist(a, b))
    n = F.d(*out)
    white = 0xffffff if not plain else 0xd8c3b0
    cnt = max(3, round(L[-1] / sp))
    rep = lambda e: (e / L[-1]) * cnt / 13
    dn = lambda p, h: (p[0], p[1], p[2] - h)
    for i in range(len(outer) - 1):
        a, b, c, d = outer[i], outer[i + 1], inner[i + 1], inner[i]
        A, B, C, D = (F.p(p[0], p[2], p[1]) for p in (a, b, c, d))
        a1, b1 = F.p(a[0], a[2] - thick, a[1]), F.p(b[0], b[2] - thick, b[1])
        poly([a1, b1, B, A], C_W, [uvr('tileend', L[i] / 4, 0), uvr('tileend', L[i + 1] / 4, 0), uvr('tileend', L[i + 1] / 4, 1), uvr('tileend', L[i] / 4, 1)], n)
        a3, b3 = F.p(a[0], a[2] - thick - .1, a[1]), F.p(b[0], b[2] - thick - .1, b[1])
        poly([a3, b3, b1, a1], RED_L, None, n)
        u0, u1 = rep(L[i]), rep(L[i + 1])
        poly([a3, b3, C, D], white, [uvr('rafter', u0, .52), uvr('rafter', u1, .52), uvr('rafter', u1, 1), uvr('rafter', u0, 1)], (0, -1, 0))
    if not fly: return
    k = 0
    for j in range(cnt):
        e = (j + .5) * L[-1] / cnt
        while e > L[k + 1]: k += 1
        f = (e - L[k]) / (L[k + 1] - L[k])
        o = [outer[k][m] + (outer[k + 1][m] - outer[k][m]) * f for m in range(3)]
        q = [inner[k][m] + (inner[k + 1][m] - inner[k][m]) * f for m in range(3)]
        o[2] -= thick + .1
        D = math.dist(o, q)
        if D < .5: continue
        x = [(q[m] - o[m]) / D for m in range(3)]
        W = (-x[1], x[0])
        w = math.hypot(*W) or 1
        W = (W[0] / w * .058, W[1] / w * .058)
        l = min(.85, D * .55)
        p = lambda t, s, h: F.p(o[0] + x[0] * t + W[0] * s, o[2] + x[2] * t - h, o[1] + x[1] * t + W[1] * s)
        body, end = (GREEN, 0x8fae98) if not plain else (0x84503c, 0xb08a6a)
        for s in (-1, 1):
            m = F.d(W[0] * s, W[1] * s)
            poly([p(.05, 1.2 * s, 0), p(.05, 0, .15), p(l, 0, .08), p(l, 1.2 * s, 0)], body, None, (m[0], -.05, m[2]))
        poly([p(.03, -1.1, 0), p(.03, 1.1, 0), p(.03, 1.1, .14), p(.03, -1.1, .14)], end, None, n)


C_W = 0xffffff


def ridge(F, path, hw, h, sink=.12, cap=True, ends=(1, 1)):
    """Tile ridge along (u, v, y) points: pale mortared sides, dark tile cap, closed ends."""
    S = []
    for i, p in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        S.append((p, (-(b[1] - a[1]) / L, (b[0] - a[0]) / L), ((b[0] - a[0]) / L, (b[1] - a[1]) / L)))
    P = lambda s, w, y: F.p(s[0][0] + s[1][0] * w, s[0][2] + y, s[0][1] + s[1][1] * w)
    for A, B in zip(S, S[1:]):
        for s in (1, -1):
            n = F.d(A[1][0] * s, A[1][1] * s)
            poly([P(A, hw * s, -sink), P(B, hw * s, -sink), P(B, hw * s, h * .72), P(A, hw * s, h * .72)], RIDGE_W, None, n)
            poly([P(A, hw * 1.25 * s, h * .72), P(B, hw * 1.25 * s, h * .72), P(B, 0, h), P(A, 0, h)], RIDGE_T, None, (n[0], 1, n[2]))
    for S_, s, on in ((S[0], -1, ends[0]), (S[-1], 1, ends[1])):
        if on:
            n = F.d(S_[2][0] * s, S_[2][1] * s)
            poly([P(S_, -hw, -sink), P(S_, hw, -sink), P(S_, hw * 1.25, h * .72), P(S_, 0, h), P(S_, -hw * 1.25, h * .72)], RIDGE_T, None, n)


def tip(F, u, v, y, du, dv, h, w=.16):
    # ridge-end tile standing up and leaning outward
    G = Frame(*[F.p(u, 0, v)[i] for i in (0, 2)], 0)
    d = F.d(du, dv)
    G.ca, G.sa = d[2], -d[0]
    q = [(-.3, 0), (.06, 0), (.2, h), (-.02, h * .92)]
    for s in (1, -1): poly([G.p(s * w, y + b, a) for a, b in q], RIDGE_T, None, G.d(s, 0))
    for (a, b), (c, e), n in ((q[1], q[2], 1), (q[3], q[0], -1)):
        poly([G.p(-w, y + b, a), G.p(w, y + b, a), G.p(w, y + e, c), G.p(-w, y + e, c)], 0x5b6065, None, G.d(0, n))
    poly([G.p(-w, y + q[2][1], q[2][0]), G.p(w, y + q[2][1], q[2][0]), G.p(w, y + q[3][1], q[3][0]), G.p(-w, y + q[3][1], q[3][0])], RIDGE_T, None, (0, 1, 0))


def beasts(F, path, n, h=.3):
    # small roof figures on the lower end of a hip
    (a, b) = path[0], path[1]
    L = math.dist(a, b)
    for i in range(n):
        f = (.35 + i * .42) / L
        p = [a[k] + (b[k] - a[k]) * f for k in range(3)]
        gp.taper(F, p[0], p[1], p[2] + h, p[2] + h + .3, .085, .085, .035, .035, 0x565b60, top=False)


def verge(F, sg, e, w, V, t0, y0, nt=4, reg='gable', col=0xffffff, board=True):
    """Gable: planks at u = sg*w below the tiled edge at u = sg*e. V(t) -> (v front, v back, y)."""
    q = [V(t0 + (1 - t0) * j / nt) for j in range(nt + 1)]
    n = F.d(sg, 0)
    if y0 is not None:
        poly([F.p(sg * w, y0, q[0][0]), F.p(sg * w, y0, q[0][1]), F.p(sg * w, q[0][2] - .17, q[0][1]), F.p(sg * w, q[0][2] - .17, q[0][0])], col, quad_uv(reg, 0, (q[0][0] - q[0][1]) / 4), n)
    for a, b in zip(q, q[1:]):
        f = lambda v: (v - q[0][1]) / 4
        poly([F.p(sg * w, a[2] - .16, a[0]), F.p(sg * w, a[2] - .16, a[1]), F.p(sg * w, b[2] - .16, b[1]), F.p(sg * w, b[2] - .16, b[0])], col,
             [uvr(reg, f(a[0]), .3), uvr(reg, f(a[1]), .3), uvr(reg, f(b[1]), .9), uvr(reg, f(b[0]), .9)], n)
        for k, z in ((0, 1), (1, -1)):
            p = lambda s, u, h: F.p(sg * u, s[2] - h, s[k])
            poly([p(a, e, .18), p(b, e, .18), p(b, e, 0), p(a, e, 0)], RIDGE_T, None, n)
            poly([p(a, e - .04, .52), p(b, e - .04, .52), p(b, e - .04, .16), p(a, e - .04, .16)], RED, None, n)
            poly([p(a, e, .18), p(b, e, .18), p(b, w, .18), p(a, w, .18)], RED_D, None, (0, -1, 0))
            poly([p(a, e - .04, .52), p(b, e - .04, .52), p(b, e - .1, .52), p(a, e - .1, .52)], RED_D, None, (0, -1, 0))


def roof(F, eu, ev, wu, wv, ye, yr, plate, kind, lift=.4, ns=6, nt=5, sp=.5, plain=False, rh=.42, hipbeasts=0, fly=True, fly_ends=True):
    """Hip-and-gable ('paljak') or gable ('matbae') roof, eaves half sizes eu, ev, over a frame wu, wv with plate level plate."""
    H = yr - ye
    tg = .5 if kind == 'paljak' else 1
    xg = eu - ev * tg * .95 if kind == 'paljak' else eu
    bow = .12 if kind == 'paljak' else 0
    lf = lambda s, t: lift * abs(s) ** 3 * max(0, 1 - t / tg) ** 2 if kind == 'paljak' else lift * abs(s) ** 4 * (1 - .4 * t)
    Y = lambda s, t: ye + H * prof(t) + lf(s, t)
    for sg in (1, -1):
        def P(s, t):
            T = t * tg
            return (s * (eu + (xg - eu) * t if kind == 'paljak' else eu), sg * (.02 + ev * (1 - T) - bow * (1 - s * s) * (1 - t)), Y(s, T))
        g = slope(F, P, ns, 3 if kind == 'paljak' else nt, 0, (0, sg))
        inn = [(p[0] * (wu / eu if kind == 'paljak' else 1), sg * wv, plate) for p in g[0]]
        eave(F, g[0], inn, (0, sg), sp, fly and (sg > 0 or fly_ends), plain)
        if kind == 'paljak':
            slope(F, lambda s, t: (s * xg, sg * (.02 + ev * (1 - tg) * (1 - t)), ye + H * prof(tg + (1 - tg) * t)), 2, 3, 0, (0, sg))
    if kind == 'paljak':
        for sg in (1, -1):
            g = slope(F, lambda s, t: (sg * (eu + (xg - .35 - eu) * t - bow * (1 - s * s) * (1 - t)), s * ev * (1 - t * tg * (1 if t < 1 else 1)), Y(s, t * tg)), 4, 3, 1, (sg, 0))
            eave(F, g[0], [(sg * wu, p[1] * wv / ev, plate) for p in g[0]], (sg, 0), sp, fly and fly_ends, plain)
            for sv in (1, -1):
                hip = [(sg * (eu + (xg - eu) * t), sv * ev * (1 - t * tg), Y(1, t * tg)) for t in (0, .4, 1)]
                ridge(F, hip, .13, .34, ends=(1, 0))
                if hipbeasts: beasts(F, hip, hipbeasts)
                ridge(F, [(sg * (xg - .1), sv * ev * (1 - t), ye + H * prof(t)) for t in (tg, (1 + tg) / 2, 1)], .13, .34, ends=(1, 0))
    else:
        for sg in (1, -1):
            for sv in (1, -1):
                ridge(F, [(sg * (eu - .16), sv * ev * (1 - t), Y(1, t)) for t in ((0, .35, .7, 1) if not plain else (0, .5, 1))], .11, .24, ends=(1, 0))
    for sg in (1, -1):
        V = lambda t: (ev * (1 - t), -ev * (1 - t), ye + H * prof(t) + (lift * (1 - .4 * t) if kind == 'matbae' else 0))
        verge(F, sg, xg, xg - .45 if kind == 'paljak' else wu + .02, V, tg if kind == 'paljak' else 0, None, 3 if plain else 4)
        if kind == 'matbae':  # closing strip between the last beam and the planks
            poly([F.p(sg * (wu + .02), plate - .05, -wv), F.p(sg * (wu + .02), plate - .05, wv), F.p(sg * (wu + .02), V(0)[2] + .02, wv), F.p(sg * (wu + .02), V(0)[2] + .02, -wv)], RED, None, F.d(sg, 0))
    x = xg + (.02 if kind == 'paljak' else -.05)
    k = lift * .6 if kind == 'matbae' else .08
    ridge(F, [(x * s, 0, yr + k * s * s) for s in ((-1, -.5, 0, .5, 1) if not plain else (-1, 0, 1))], .19, rh)
    for sg in (1, -1): tip(F, sg * x, 0, yr + k + rh * .5, sg, 0, rh * 1.25)


def frame_top(F, us, vs, y0, y1, y2, plain=False, dapo=False, hw=True, lite=False):
    """Lintel beams, bracket sets and the panels between them, round a rectangle of columns."""
    U, V = us[-1], vs[-1]
    lines = [(us, V, 0, 1), (us, vs[0], 0, -1), (vs, U, 1, 1), (vs, us[0], 1, -1)]
    for xs, c, ax, s in lines:
        n = (0, s) if ax == 0 else (s, 0)
        pt = lambda x, o=0: (x, c + s * o) if ax == 0 else (c + s * o, x)
        for a, b in zip(xs, xs[1:]):
            beam(F, pt(a), pt(b), y0, y1, .11, 'band' if not plain else 'white', 0xd9d2c8 if not plain else RED)
            if dapo: continue
            p, q = pt(a, .05), pt(b, .05)
            poly([F.p(p[0], y1, p[1]), F.p(q[0], y1, q[1]), F.p(q[0], y2, q[1]), F.p(p[0], y2, p[1])], PLASTER if plain else 0x5a342a, None, F.d(*n))
            if hw:
                m = 2 if b - a > 3.6 else 1
                for k in range(m):
                    x = a + (b - a) * (k + 1) / (m + 1)
                    hwaban(F, *pt(x), *n, y1, y2, plain)
        if not dapo and not (lite and ax):
            for x in xs if not plain else (): ikgong(F, *pt(x), *n, y1, y2, plain, lite)
    if dapo: gp.brackets(F, 2 * U, 2 * V, y1, y2, .55, len(us) - 1, 1, relief=True)


def ceiling(F, u, v, y):
    poly([F.p(-u, y, -v), F.p(u, y, -v), F.p(u, y, v), F.p(-u, y, v)], 0x3a5349, None, (0, -1, 0))


# ── main hall ────────────────────────────────────────────────────────────────
def roundel(F, G, y, r):
    """Round brick ornament on a wall. G(a, h, o) -> point: along the wall, height, out of the wall."""
    n = 16
    c = lambda i, q: (q * math.cos(2 * math.pi * i / n), q * math.sin(2 * math.pi * i / n))
    N = [G(0, 0, 1)[k] - G(0, 0, 0)[k] for k in range(3)]
    for i in range(n):
        for q0, q1, o, cl in ((r * .8, r, .06, (BRICK_L, 0xa39f97)[i % 2]), (r * .36, r * .8, .02, (BRICK_D, 0x807e7a)[i % 2]), (0, r * .36, .045, 0x9d9a93)):
            a, b, d, e = c(i, q0), c(i + 1, q0), c(i + 1, q1), c(i, q1)
            if q0 == 0: poly([G(0, y, o), G(d[0], y + d[1], o), G(e[0], y + e[1], o)], cl, None, N)
            else: poly([G(a[0], y + a[1], o), G(b[0], y + b[1], o), G(d[0], y + d[1], o), G(e[0], y + e[1], o)], cl, None, N)
        a, b = c(i, r), c(i + 1, r)
        m = c(i + .5, 1)
        O = [G(m[0], m[1], 0)[k] - G(0, 0, 0)[k] for k in range(3)]
        poly([G(a[0], y + a[1], 0), G(b[0], y + b[1], 0), G(b[0], y + b[1], .06), G(a[0], y + a[1], .06)], 0x8a8782, None, O)


def arch_window(F, G, y0, ys, w):
    """Small arched opening in the brick: voussoir ring, reveal and a wooden grille set back."""
    n = 10
    N = [G(0, 0, 1)[k] - G(0, 0, 0)[k] for k in range(3)]
    c = lambda i, q: (-q * math.cos(math.pi * i / n), ys + q * math.sin(math.pi * i / n))
    edge = [(-w, y0)] + [c(i, w) for i in range(n + 1)] + [(w, y0)]
    dp = .38
    poly([G(-w, y0, -dp), G(w, y0, -dp), G(w, ys + w, -dp), G(-w, ys + w, -dp)], DARK, None, N)
    for a, b in zip(edge, edge[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        O = [G(0, ys, 0)[k] - G(m[0], m[1], 0)[k] for k in range(3)]
        poly([G(*a, .05), G(*b, .05), G(*b, -dp), G(*a, -dp)], 0x77746f, None, O)
    poly([G(-w, y0, .1), G(w, y0, .1), G(w, y0, -dp), G(-w, y0, -dp)], STONE_T, None, (0, 1, 0))
    poly([G(-w - .1, y0 - .16, .1), G(w + .1, y0 - .16, .1), G(w + .1, y0, .1), G(-w - .1, y0, .1)], STONE, None, N)
    for i in range(n):
        a, b, d, e = c(i, w), c(i + 1, w), c(i + 1, w * 1.46), c(i, w * 1.46)
        poly([G(*a, .05), G(*b, .05), G(*d, .05), G(*e, .05)], (BRICK_L, 0x94918b)[i % 2], None, N)
        O = [G(d[0] + e[0], d[1] + e[1] - 2 * ys, 0)[k] - G(0, 0, 0)[k] for k in range(3)]
        poly([G(*e, 0), G(*d, 0), G(*d, .05), G(*e, .05)], BRICK_D, None, O)
    for i in range(1, 6):
        x = -w + 2 * w * i / 6
        t = ys + math.sqrt(max(0, w * w - x * x))
        poly([G(x - .04, y0, -.2), G(x + .04, y0, -.2), G(x + .04, t, -.2), G(x - .04, t, -.2)], RED_L, None, N)


def main_hall():
    F = Frame(-4.86, -15.19, math.radians(64.8 - 90))
    A, B, fl = 11.115, 11.785, 2.07
    platform(F, A, B, -1.34, fl - .55, .9, 3.4)
    platform(F, A - .55, B - .55, fl - .6, fl, .42, 1.9, 0xa8a49b)
    for u, w in ((0, 1.7), (-6.4, 1.0), (6.4, 1.0)):
        g = min(ground(F, u, B + 1.5), fl - .9)
        e = steps(F, u, w, B - .49, fl, g)
        for s in (-1, 1):  # stone beast heads by the middle steps
            if u == 0:
                c = s * (w + .62)
                bx(F, c - .24, c + .24, B - .5, B + .16, fl - .56, fl - .4, STONE_D, bottom=True)
                gp.lump(F, c, B - .2, fl - .42, .2, .27, .52, 0xb3aea3, 6)
                gp.taper(F, c, B + .06, fl - .36, fl - .1, .12, .12, .15, .13, 0xaaa59a)
    us, vs = [-9.55, -7.25, -2.75, 2.75, 7.25, 9.55], [-10.25, -7.95, -4.0, -.1, 3.6, 6.9, 10.25]
    ct, b1, pl = fl + 3.75, fl + 4.2, fl + 4.85
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            if i in (0, 5) or j == 0 or j == 6: column(F, u, v, fl, ct + .02, .23, .18, 8)
    # beams, brackets and panels run on all four outer lines
    frame_top(F, us, vs, ct, b1, pl)
    ceiling(F, 9.55, 10.25, b1 + .12)
    # brick walls on three sides, .5 m thick, between floor and beam
    x, yb, top = 7.5, -8.2, fl + 3.55
    for s in (-1, 1):
        G = lambda a, h, o, s=s: F.p(s * (x + o), h, a)
        Gw = lambda c: (lambda a, h, o, s=s: F.p(s * (x + o), h, c + a))
        wv, ys, y0 = 5.25, fl + 1.95, fl + 1.15
        w = .5
        n = (s, 0)
        for a, b, lo, hi in ((yb, wv - w, fl, top), (wv + w, 9.98, fl, top), (wv - w, wv + w, fl, y0), (wv - w, wv + w, ys + w, top)):
            brick(F, (s * x, a), (s * x, b), lo, hi, n)
        arch_window(F, Gw(wv), y0, ys, w)
        for c in (1.75, -2.05): roundel(F, Gw(c), fl + 1.95, .92)
        brick(F, (s * x, 9.98), (s * (x - .55), 9.98), fl, top, (0, 1))
        u0, u1 = sorted((s * (x + .09), s * (x - .6)))
        bx(F, u0, u1, yb - .09, 10.03, top, top + .13, BRICK_L, bottom=True, sides=(1, 0, 1, 1), top=False)
        u0, u1 = sorted((s * (x + .02), s * (x - .6)))
        bx(F, u0, u1, yb - .02, 9.98, top + .13, b1 + .2, 0x5a342a, sides=(1, 0, 1, 1), top=False)
        u0, u1 = sorted((s * (x + .07), s * (x)))
        bx(F, u0, u1, yb - .07, 10, fl, fl + .28, STONE, sides=(1, 1, 1, 1))
        # tie beams across the aisle
        for v in vs[1:-1]:
            u0, u1 = sorted((s * 7.4, s * 9.55))
            bx(F, u0, u1, v - .11, v + .11, ct + .05, ct + .36, GREEN, sides=(1, 1, 0, 0), bottom=True, top=False)
    d = 1.15
    for a, b, lo, hi in ((-x, -d, fl, top), (d, x, fl, top), (-d, d, fl + 2.55, top)): brick(F, (a, yb), (b, yb), lo, hi, (0, -1))
    planks(F, -d, d, yb + .02, fl, fl + 2.55, -1)
    for c in (-5.0, 5.0): roundel(F, lambda a, h, o, c=c: F.p(c - a, h, yb - o), fl + 1.95, .92)
    bx(F, -x, x, yb - .09, yb + .1, top, top + .13, BRICK_L, bottom=True, sides=(0, 1, 0, 0), top=False)
    bx(F, -x, x, yb - .02, yb + .1, top + .13, b1 + .2, 0x5a342a, sides=(0, 1, 0, 0), top=False)
    for a, b in ((-x, -d), (d, x)): bx(F, a, b, yb - .07, yb + .1, fl, fl + .28, STONE, sides=(0, 1, 1, 1))
    # slatted front
    for a, b, k in ((-7.12, -2.88, 4), (-2.62, 2.62, 4), (2.88, 7.12, 4)):
        slats(F, a, b, 10.1, fl, ct - .42, k)
        poly([F.p(a, ct - .42, 10.2), F.p(b, ct - .42, 10.2), F.p(b, ct, 10.2), F.p(a, ct, 10.2)], 0xf0e8e0, quad_uv('gable', 0, 1), F.d(0, 1))
    # T roof: gable front hall across the front, hip-and-gable main hall behind, ridges at one level
    eu, fu, vf, vr0, run, vb = 11.5, 11.25, 12.2, 5.0, 7.2, -12.25
    ye, H, tg = pl + .06, 6.3, .46
    yr = ye + H
    Y = lambda t: ye + H * prof(t)
    lf = .32
    g = slope(F, lambda s, t: (s * fu, vf + .02 - run * t, Y(t) + lf * s ** 4 * (1 - t)), 8, 6, 0, (0, 1))
    eave(F, g[0], [(p[0], 10.25, pl) for p in g[0]], (0, 1))
    lift = .75
    vh = lambda t: vr0 - run * (1 - t)
    kb = 4.9
    vback = lambda t: vb + kb * min(1, t / tg)
    for su in (1, -1):
        # rear side of the front roof, down to the valley
        slope(F, lambda s, t: (su * (min(fu, eu * (1 - t)) + (fu - min(fu, eu * (1 - t))) * (s + 1) / 2), vh(t), Y(t)), 2, 8, 0, (0, -1))
        # long side of the main roof, from the valley to the back
        P = lambda s, t: (su * (eu * (1 - t) - .15 * (1 - s * s) * max(0, 1 - t / tg) * (s < 0)), vh(t) + (vback(t) - vh(t)) * (1 - s) / 2,
                          Y(t) + lift * max(0, -s) ** 3 * max(0, 1 - t / tg) ** 2)
        g = slope(F, P, 8, 8, 1, (su, 0))
        eave(F, g[0], [(su * 9.55, max(-10.25, p[1]) if i else -10.25, pl) for i, p in enumerate(g[0])], (su, 0))
        # end of that eave, seen past the front gable
        q = g[0][-1]
        poly([F.p(su * 9.5, pl - .05, q[1]), F.p(q[0], q[2] - .3, q[1]), F.p(q[0], q[2], q[1]), F.p(su * 9.5, Y(.16), q[1])], RED, None, F.d(0, 1))
        V = lambda t: (vf - run * (1 - (1 - t)), vh(t), Y(t) + lf * (1 - t))
        V = lambda t: (vr0 + run * (1 - t), vh(t), Y(t))
        verge(F, su, fu, 10.3, V, 0, None, 6)
        poly([F.p(su * 9.4, ye - .1, vh(0)), F.p(su * 10.3, ye - .1, vh(0)), F.p(su * 10.3, ye - .1, 10.25), F.p(su * 9.4, ye - .1, 10.25)], RED_D, None, (0, -1, 0))
        ridge(F, [(su * (fu - .2), vf - run * t, Y(t) + lf * (1 - t)) for t in (0, .33, .67, 1)], .15, .36, ends=(1, 0))
        ridge(F, [(su * (fu - .2), vh(t), Y(t)) for t in (.04, .33, .67, 1)], .15, .36, ends=(1, 0))
        # valley channel
        for a, b in zip((0, .25, .5, .75), (.25, .5, .75, 1)):
            c = [(su * eu * (1 - t), vh(t), Y(t) + .05) for t in (a, b)]
            o = (.2, .2 * su)
            poly([F.p(c[0][0] - o[0], c[0][2] + .02, c[0][1] - o[1]), F.p(c[1][0] - o[0], c[1][2] + .02, c[1][1] - o[1]), F.p(c[1][0] + o[0], c[1][2] + .02, c[1][1] + o[1]), F.p(c[0][0] + o[0], c[0][2] + .02, c[0][1] + o[1])], 0x53575b, None, (0, 1, 0))
        hip = [(su * eu * (1 - t), vback(t), Y(t) + lift * (1 - t / tg) ** 2) for t in (0, .18, tg)]
        ridge(F, hip, .15, .38, ends=(1, 0))
        beasts(F, hip, 4)
        ridge(F, [(su * eu * (1 - t), vback(tg) + .1, Y(t)) for t in (tg, .64, .82, 1)], .15, .36, ends=(1, 0))
    g = slope(F, lambda s, t: (s * eu * (1 - t * tg), vback(t * tg) + .15 * (1 - s * s) * (1 - t) + (.4 if t == 1 else 0), Y(t * tg) + lift * abs(s) ** 3 * (1 - t) ** 2 + (.08 if t == 1 else 0)), 8, 3, 0, (0, -1))
    eave(F, g[0], [(p[0] * 9.55 / eu, -10.25, pl) for p in g[0]], (0, -1))
    # rear gable: reuse the verge in a frame turned to face the back
    ob = F.p(0, 0, 0)
    Fb = Frame(ob[0], ob[2], math.radians(64.8 - 90) - math.pi / 2)   # local u = back
    vg = -vback(tg)
    verge(Fb, 1, vg, vg - .45, lambda t: (eu * (1 - t), -eu * (1 - t), Y(t)), tg, None, 5)
    # ridges
    ridge(F, [(fu * s, vr0, yr + .22 * s * s) for s in (-1, -.6, 0, .6, 1)], .27, .72)
    ridge(F, [(0, vr0 - .2, yr), (0, -1, yr), (0, vback(tg) - .05, yr + .1)], .27, .72, ends=(0, 1))
    for s in (1, -1): tip(F, s * fu, vr0, yr + .5, s, 0, .85, .22)
    tip(F, 0, vback(tg) - .05, yr + .4, 0, -1, .85, .22)
    return yr


# ── side halls and small buildings ───────────────────────────────────────────
def side_hall(x, z, th, L, D, y_skirt, fl, ridge_top, bays, porch, plain=False):
    """Gable-roofed hall facing local +v. L, D: platform (collider) size."""
    F = Frame(x, z, math.radians(th - 90))
    a, b = L / 2, D / 2
    platform(F, a, b, y_skirt, fl, .45, 2.8, 0xb7b1a5)
    wu, wv = a - .9, b - .9
    us = [-wu + 2 * wu * i / bays for i in range(bays + 1)]
    vf = wv - (1.35 if porch else 0)
    vs = [-wv, 0, wv] if not porch else [-wv, (vf - wv) / 2, vf, wv]
    ct, b1, pl = fl + 2.75, fl + 3.02, fl + 3.42
    for i, u in enumerate(us):
        for v in (vs if i in (0, bays) else ([-wv, vf, wv] if porch else [-wv, wv])): column(F, u, v, fl, ct + .02, .16, 0 if plain or v != wv else .13, 6 if plain else 8)
    frame_top(F, us, vs, ct, b1, pl, plain, hw=not plain, lite=True)
    ceiling(F, wu, wv, b1 + .02)
    for i in range(bays):
        u0, u1 = us[i] + .14, us[i + 1] - .14
        infill(F, (us[i + 1], -wv + .02), (us[i], -wv + .02), (0, -1), fl, ct)
        door = porch or i in (0, bays // 2)
        if door:
            poly([F.p(u0, fl + .14, vf), F.p(u1, fl + .14, vf), F.p(u1, ct, vf), F.p(u0, ct, vf)], 0xe6ddd2, quad_uv('doors', 0, 1), F.d(0, 1))
            for u in (u0, (u0 + u1) / 2, u1): bx(F, u - .05, u + .05, vf, vf + .1, fl + .14, ct, RED, sides=(1, 0, 1, 1), top=False)
            bx(F, u0, u1, vf - .02, vf + .1, fl, fl + .14, RED_D, sides=(1, 0, 0, 0))
        else: infill(F, (us[i], vf), (us[i + 1], vf), (0, 1), fl, ct)
    for s in (1, -1):
        for v0, v1 in zip(vs, vs[1:]):
            if porch and v1 == wv: continue
            infill(F, (s * (wu - .02), v0), (s * (wu - .02), v1), (s, 0), fl, ct)
    ev = wv + 1.15
    ye = pl + .12
    k = .34
    roof(F, wu + .75, ev, wu, wv, ye, ridge_top - k - .12, pl, 'matbae', .18, 4, 4, .5, plain, k, fly=not plain, fly_ends=False)
    g = ground(F, 0, b + .9)
    steps(F, 0, 1.1, b + .05, fl, min(g, fl - .35))
    return F


def inner_gate():
    th = 66.2
    F = Frame(13.47, 24.30, math.radians(th - 90))
    a, b, fl = 6.53, 4.85, -1.75
    platform(F, a, b, -5.04, fl, .5, 3.0, 0xb7b1a5)
    us = [-5.55, -1.95, 1.95, 5.55]
    vs = [-3.9, -1.95, 0, 1.95, 3.9]
    ct, b1, pl = fl + 3.3, fl + 3.68, fl + 4.3
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            if i in (0, 3) or j != 1 and j != 3: column(F, u, v, fl, ct + .02 if i in (0, 3) or j in (0, 4) else pl, .19, .15)
    frame_top(F, us, vs, ct, b1, pl)
    ceiling(F, 5.55, 3.9, b1 + .02)
    for i in range(3):
        u0, u1 = us[i] + .17, us[i + 1] - .17
        h = fl + 2.75
        planks(F, u0, u1, 0, fl, h, 1)
        planks(F, u0, u1, -.01, fl, h, -1)
        for s in (1, -1): poly([F.p(u0, h, s * .03), F.p(u1, h, s * .03), F.p(u1, b1 + .1, s * .03), F.p(u0, b1 + .1, s * .03)], 0xffffff, quad_uv('gable', 0, 1), F.d(0, s))
    for s in (1, -1):
        for v0, v1 in zip(vs, vs[1:]):
            infill(F, (s * 5.53, v0), (s * 5.53, v1), (s, 0), fl, ct)
            infill(F, (s * 5.4, v0), (s * 5.4, v1), (-s, 0), fl, ct)
    roof(F, 7.05, 5.4, 5.55, 3.9, pl + .06, 7.01 - .45, pl, 'paljak', .5, 6, 5, .55, rh=.45, hipbeasts=2)
    plaque(F, 0, 4.22, ct - .3, b1 + .22)
    for sg, G in ((1, F), (-1, Frame(13.47, 24.30, math.radians(th + 90)))):
        for u, w in ((0, 1.35), (-3.75, .95), (3.75, .95)) if sg > 0 else ((0, 1.35),):
            steps(G, u, w, b + .05, fl, min(ground(G, u, b + 1.1), fl - .4))


GLYPH = {  # 22 px bitmaps, one row per number
    'dong': (22, [0xc00, 0xc00, 0xc00, 0x1ffffe, 0xc00, 0x7fff0, 0x60c30, 0x60c30, 0x20c30, 0x3fff0, 0x60c30, 0x60c30, 0x7fff0, 0x1e00, 0x3f00, 0xedc0, 0x1cce0, 0x70c38, 0x1e0c1e, 0x180c04, 0xc00]),
    'myo': (21, [0x0, 0x600, 0x600, 0x3ffff, 0x21000, 0x21800, 0x2187e, 0x2ff42, 0x21842, 0x27e42, 0x2467e, 0x24242, 0x27e42, 0x24242, 0x27e7e, 0x21842, 0x21842, 0x6ff42, 0x618c2, 0x41886, 0xc1b9e, 0x191c]),
}


def plaque(F, u, v, y0, y1):
    """Name board leaning out under the front eave: two characters read right to left."""
    w, lean = 1.05, .22
    P = lambda a, h, o=0: F.p(u + a, y0 + h, v + lean * h / (y1 - y0) + o)
    H = y1 - y0
    f = F.d(0, 1)
    poly([P(-w, 0), P(w, 0), P(w, H), P(-w, H)], 0x24211f, None, f)
    poly([P(-w, 0, -.1), P(w, 0, -.1), P(w, H, -.1), P(-w, H, -.1)], RED_D, None, F.d(0, -1))
    for a, b, c, d in ((-w - .1, w + .1, -.1, .02), (-w - .1, w + .1, H - .02, H + .1), (-w - .1, -w + .02, .02, H - .02), (w - .02, w + .1, .02, H - .02)):
        q = [(a, c), (b, c), (b, d), (a, d)]
        poly([P(x, y, .05) for x, y in q], 0x6d8f7c, None, f)
        for i in range(4):
            j = (i + 1) % 4
            m = ((q[i][0] + q[j][0]) - a - b, (q[i][1] + q[j][1]) - c - d)
            n = F.d(m[0], 0)
            poly([P(*q[i], .05), P(*q[j], .05), P(*q[j], -.1), P(*q[i], -.1)], GREEN_D, None, (n[0], m[1], n[2]))
    s = H * .74 / 22
    for key, cx in (('myo', -.5), ('dong', .5)):
        W, rw = GLYPH[key]
        runs = {}
        for r, bits in enumerate(rw):
            c = 0
            while c < W:
                if bits >> (W - 1 - c) & 1:
                    e = c
                    while e < W and bits >> (W - 1 - e) & 1: e += 1
                    k = (c, e)
                    if runs.get(k) and runs[k][-1][1] == r: runs[k][-1][1] = r + 1
                    else: runs.setdefault(k, []).append([r, r + 1])
                    c = e
                else: c += 1
        for (a, b), spans in runs.items():
            for r0, r1 in spans:
                x0, x1 = cx + (a - W / 2) * s * 1.1, cx + (b - W / 2) * s * 1.1
                h0, h1 = H * .87 - r1 * s, H * .87 - r0 * s
                poly([P(x0, h0, .012), P(x1, h0, .012), P(x1, h1, .012), P(x0, h1, .012)], 0xe6dfcd, None, f)


WALL = [(32.76, 45.77), (47.30, 39.19), (50.10, 34.23), (7.12, -60.13), (1.83, -62.10), (-49.04, -39.09), (-49.75, -33.35),
        (-6.77, 61.01), (-.70, 60.90), (21.10, 51.04)]


def outer_gate():
    p, q = WALL[-1], WALL[0]
    F = Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.atan2(q[1] - p[1], q[0] - p[0]))
    us, vs = [-6.2, -4.0, -1.55, 1.55, 4.0, 6.2], [-2.3, 0, 2.3]
    ct = -.85
    b1, pl = ct + .38, ct + 1.2
    for i, u in enumerate(us):
        for v in vs:
            g = ground(F, u, v)
            bx(F, u - .36, u + .36, v - .36, v + .36, g - .6, g + .14, STONE)
            column(F, u, v, g + .14, ct + .02 if v or i in (0, 5) else pl, .2, 0)
    frame_top(F, us, vs, ct, b1, pl, dapo=True)
    ceiling(F, 6.2, 2.3, pl - .02)
    gmin = min(ground(F, u, v) for u in us for v in vs)
    # side bays are closed rooms, the three middle bays an open way through
    for s in (1, -1):
        for v0, v1 in zip(vs, vs[1:]):
            g = min(ground(F, s * 6.2, v0), ground(F, s * 6.2, v1))
            infill(F, (s * 6.18, v0), (s * 6.18, v1), (s, 0), g - .3, ct, 1.5)
            infill(F, (s * 4.05, v0), (s * 4.05, v1), (-s, 0), g - .3, ct, 1.5)
        for v, n in ((2.28, 1), (-2.28, -1)):
            u0, u1 = sorted((s * 4.05, s * 6.2))
            infill(F, (u0, v), (u1, v), (0, n), gmin - .3, ct, 1.5)
        poly([F.p(s * 4.05, ct, -2.3), F.p(s * 4.05, ct, 2.3), F.p(s * 4.05, pl, 2.3), F.p(s * 4.05, pl, -2.3)], GREEN_D, None, F.d(-s, 0))
    h = ct - .55
    for i in (1, 2, 3):
        u0, u1 = us[i] + .18, us[i + 1] - .18
        bx(F, u0, u1, -.09, .09, h, h + .18, RED_D, bottom=True, sides=(1, 1, 0, 0))
        n = round((u1 - u0) / .24)
        for k in range(1, n):  # upright bars over the lintel
            x = u0 + (u1 - u0) * k / n
            bx(F, x - .035, x + .035, -.035, .035, h + .18, pl - .3, RED_L, top=False)
        bx(F, u0, u1, -.09, .09, pl - .3, pl, RED_D, bottom=True, sides=(1, 1, 0, 0), top=False)
        w = (u1 - u0) / 2 - .03
        for x, s in ((u0 + .05, 1), (u1 - .05, -1)):  # leaves standing open, folded inwards
            g = max(ground(F, x, 0), ground(F, x, -w)) + .1
            for o, m in ((-.035, -1), (.035, 1)):
                poly([F.p(x + o, g, -.08), F.p(x + o, g, -.08 - w), F.p(x + o, h, -.08 - w), F.p(x + o, h, -.08)], 0xe8e0d8, quad_uv('gate', 0, .5), F.d(m, 0))
            bx(F, x - .035, x + .035, -.085 - w, -.08, g, h, RED, sides=(1, 1, 0, 0), bottom=True)
    roof(F, 7.05, 3.75, 6.2, 2.75, pl + .1, pl + 2.95, pl, 'matbae', .28, 6, 5, .55, rh=.45)


def perimeter():
    """Wall on a stone foot: proud footing, plastered panel, brick string course, tiled coping, pale ridge."""
    N = []
    for a, b in zip(WALL, WALL[1:]):
        L = math.dist(a, b)
        n = max(1, round(L / 9.5))
        for i in range(n): N.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    N.append(WALL[-1])
    G = dem(N)
    M = []
    for i, p in enumerate(N):
        d = []
        for q, r in ((i - 1, i), (i, i + 1)):
            if q >= 0 and r < len(N):
                L = math.dist(N[q], N[r])
                d.append((-(N[r][1] - N[q][1]) / L, (N[r][0] - N[q][0]) / L))
        s = (sum(x[0] for x in d), sum(x[1] for x in d))
        k = math.hypot(*s)
        s = (s[0] / k, s[1] / k)
        c = s[0] * d[0][0] + s[1] * d[0][1]
        M.append((s[0] / c, s[1] / c))
    H = 4.2
    acc = 0
    P = lambda i, w, h: (N[i][0] + M[i][0] * w, G[i] + h, N[i][1] + M[i][1] * w)
    for i in range(len(N) - 1):
        L = math.dist(N[i], N[i + 1])
        c0 = R.uniform(.93, 1)
        tint = lambda c: tuple(x * c0 for x in lin(c)[:3]) + (1,)
        for s in (1, -1):
            n = (M[i][0] * s, 0, M[i][1] * s)

            def face(w0, h0, w1, h1, col, reg='white', rep=4, hint=n, v0=0, v1=1):
                poly([P(i, s * w0, h0), P(i + 1, s * w0, h0), P(i + 1, s * w1, h1), P(i, s * w1, h1)], col,
                     [uvr(reg, acc / rep, v0), uvr(reg, (acc + L) / rep, v0), uvr(reg, (acc + L) / rep, v1), uvr(reg, acc / rep, v1)], hint)
            face(.55, -1.0, .55, -.1, tint(STONE_D), 'ashlar', 3.6)
            face(.55, -.1, .55, .75, tint(STONE), 'ashlar', 3.3)
            face(.55, .75, .55, 1.5, tint(0xbab3a5), 'ashlar', 2.9)
            face(.55, 1.5, .44, 1.62, STONE_T, hint=(n[0], 2, n[2]))
            face(.44, 1.62, .44, 3.4, tint(EARTH), 'plaster')
            face(.5, 3.4, .5, 3.62, BRICK, 'ashlar', 1.0)
            face(.5, 3.62, .82, 3.58, 0x5d4a3e, hint=(0, -1, 0))
            face(.82, 3.58, .82, 3.76, C_W, 'tileend')
            q = [P(i, s * .82, 3.76), P(i + 1, s * .82, 3.76), P(i + 1, 0, 4.26), P(i, 0, 4.26)]
            gp.GIWA.poly(q, lin(GIWA), [(acc / 1.25, 0), ((acc + L) / 1.25, 0), ((acc + L) / 1.25, .78), (acc / 1.25, .78)], (n[0] * .5, 1, n[2] * .5))
            face(.15, 4.1, .15, 4.36, RIDGE_W)
            face(.18, 4.36, 0, 4.5, RIDGE_T, hint=(n[0], 1, n[2]))
        acc += L
    for i, j in ((0, 1), (-1, -2)):  # ends at the gate
        i %= len(N)
        j %= len(N)
        n = (N[i][0] - N[j][0], 0, N[i][1] - N[j][1])
        poly([P(i, w, h) for w, h in ((-.55, -1), (.55, -1), (.55, 1.5), (-.55, 1.5))], STONE, quad_uv('ashlar', 0, .3), n)
        poly([P(i, w, h) for w, h in ((-.44, 1.5), (.44, 1.5), (.5, 3.62), (.82, 3.58), (.82, 3.76), (0, 4.4), (-.82, 3.76), (-.82, 3.58), (-.5, 3.62))], EARTH, None, n)


def flagstones():
    """Broad flagged way, three slabs across, draped on the terrain: outer gate to inner gate, inner gate to hall."""
    def run(p, q, w):
        L = math.dist(p, q)
        d = ((q[0] - p[0]) / L, (q[1] - p[1]) / L)
        c = (-d[1], d[0])
        n = round(L / 1.25)
        W = [-w, -w * .38, w * .38, w]
        g = [[(p[0] + d[0] * L * i / n + c[0] * k, p[1] + d[1] * L * i / n + c[1] * k) for k in W] for i in range(n + 1)]
        ys = iter(dem([x for r in g for x in r]))
        g = [[(x[0], next(ys) + .06, x[1]) for x in r] for r in g]
        for i in range(n):
            for k in range(3):
                s = R.uniform(.82, 1)
                e = lin(STONE_T if k == 1 else STONE)
                b = [(27 + 341 * a) / 1024 for a in (0, 1)]
                poly([g[i][k], g[i][k + 1], g[i + 1][k + 1], g[i + 1][k]], (e[0] * s, e[1] * s, e[2] * s, 1),
                     [uvr('ashlar', b[0], 0), uvr('ashlar', b[1], 0), uvr('ashlar', b[1], .5), uvr('ashlar', b[0], .5)], (0, 1, 0))
            for k, s in ((0, -1), (3, 1)):
                a, b = g[i][k], g[i + 1][k]
                poly([a, b, (b[0], b[1] - .25, b[2]), (a[0], a[1] - .25, a[2])], STONE_D, None, (c[0] * s, 0, c[1] * s))
    g0 = ((WALL[-1][0] + WALL[0][0]) / 2, (WALL[-1][1] + WALL[0][1]) / 2)
    f = lambda x, z, th, o: (x + math.cos(math.radians(th)) * o, z + math.sin(math.radians(th)) * o)
    run(f(*g0, 65.7, 3.2), f(13.47, 24.30, 66.2, 7.4), 1.75)
    run(f(13.47, 24.30, 66.2, -7.2), f(-4.86, -15.19, 64.8, 14.0), 1.75)


def altar_and_steles():
    th = 65.7
    d, r = (math.cos(math.radians(th)), math.sin(math.radians(th))), (math.sin(math.radians(th)), -math.cos(math.radians(th)))
    at = lambda a, c: Frame(d[0] * a + r[0] * c, d[1] * a + r[1] * c, math.radians(th - 90))
    F = at(41, 14.5)   # square stone altar east of the way
    g = [ground(F, u, v) for u in (-2, 2) for v in (-2, 2)]
    platform(F, 2.0, 2.0, min(g) - .4, max(g) + .42, .5, 2.6)
    for c, h, w in ((-4.4, 1.35, .3), (13.6, 1.1, .27)):   # upright stones inside the gate, by the wall
        F = at(52.4, c)
        y = ground(F, 0, 0)
        bx(F, -w - .2, w + .2, -.3, .3, y - .4, y + .22, STONE_D, topcol=STONE)
        bx(F, -w, w, -.09, .09, y + .2, y + h, 0xb9b4a9, top=False)
        q = [(-w, 0), (w, 0), (w * .8, .13), (0, .2), (-w * .8, .13)]
        for z, s in ((.09, 1), (-.09, -1)): poly([F.p(a, y + h + b, z) for a, b in q], 0xb9b4a9, None, F.d(0, s))
        for (a, b), (e, k) in zip(q[1:], q[2:] + q[:1]):
            poly([F.p(a, y + h + b, .09), F.p(e, y + h + k, .09), F.p(e, y + h + k, -.09), F.p(a, y + h + b, -.09)], STONE_T, None, (0, 1, 0))
        poly([F.p(-w * .62, y + .4, .1), F.p(w * .62, y + .4, .1), F.p(w * .62, y + h - .08, .1), F.p(-w * .62, y + h - .08, .1)], 0x9b968c, None, F.d(0, 1))


# ── output ───────────────────────────────────────────────────────────────────
def share_images(path):
    """Point the two pictures at models/heroes/tex by uri and drop the embedded copies."""
    b = open(path, 'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    data = b[28 + jl:]
    drop = {im['bufferView'] for im in j['images'] if 'bufferView' in im}
    for im in j['images']:
        im.pop('bufferView', None)
        im['uri'] = 'tex/' + im['name'] + '.jpg'
    out, keep, remap = bytearray(), [], {}
    for i, v in enumerate(j['bufferViews']):
        if i in drop: continue
        remap[i] = len(keep)
        o = v.get('byteOffset', 0)
        while len(out) % 4: out.append(0)
        v['byteOffset'] = len(out)
        out += data[o:o + v['byteLength']]
        keep.append(v)
    for a in j['accessors']: a['bufferView'] = remap[a['bufferView']]
    while len(out) % 4: out.append(0)
    j['bufferViews'] = keep
    j['buffers'] = [{'byteLength': len(out)}]
    s = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode()
    s += b' ' * (-len(s) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(s) + len(out), len(s), 0x4e4f534a) + s + struct.pack('<II', len(out), 0x004e4942) + out)
    t = os.path.join(os.path.dirname(path), 'tex')
    if not os.path.exists(t): os.symlink(os.path.join(gp.OUT, 'tex'), t)


def tris(a):
    return sum(len(f) - 2 for f in a.f)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gp.set_layout(False)
    gp.ATL, gp.GIWA, gp.GLOW = gp.Acc(), gp.Acc(), gp.Acc()
    n = [0]

    def did(name):
        t = tris(gp.ATL) + tris(gp.GIWA)
        print(f'  {name}: {t - n[0]} triangles')
        n[0] = t
    print('  hall ridge', round(main_hall(), 2)); did('main hall')
    inner_gate(); did('inner gate')
    outer_gate(); did('outer gate')
    side_hall(-6.77, 18.69, -24.3, 16.52, 7.13, -2.85, .62, 7.39, 5, True); did('west hall')
    side_hall(24.19, 5.13, 156.0, 17.54, 7.28, -4.25, -1.02, 5.87, 5, True); did('east hall')
    side_hall(18.14, -14.79, 155.2, 11.43, 6.59, -1.79, 1.0, 7.35, 3, False, True)
    side_hall(-4.21, 50.83, -25.1, 11.18, 6.84, -3.36, -1.95, 4.6, 3, False, True)
    side_hall(40.79, 29.43, 154.2, 10.21, 5.73, -6.32, -4.55, 1.24, 3, False, True); did('service buildings')
    perimeter(); did('perimeter wall')
    flagstones(); altar_and_steles(); did('path, altar, steles')
    at, _ = gp.load_canonical_tex('palace-atlas', None)
    gi, _ = gp.load_canonical_tex('palace-giwa', None)
    obs = [gp.make_obj('palace_atlas', gp.ATL, gp.material('Palace_Atlas', at, .78)),
           gp.make_obj('palace_giwa', gp.GIWA, gp.material('Palace_Giwa', gi, .72), smooth=True)]
    for o in obs: o.select_set(True)
    kw = dict(filepath=str(out), export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO')
    if 'export_vertex_color' in bpy.ops.export_scene.gltf.get_rna_type().properties: kw['export_vertex_color'] = 'ACTIVE'
    bpy.ops.export_scene.gltf(**kw)
    share_images(str(out))
    print('  total', tris(gp.ATL) + tris(gp.GIWA), 'triangles')


if __name__ == '__main__':
    export_hero(build, 'palace-dongmyo')
