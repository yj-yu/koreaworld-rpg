"""Uijeolsa (의절사, 義節祠), shrine of the Six Martyred Ministers, Noryangjin, Dongjak-gu (palace-sayuksinmyo.glb).

Run: python scripts/blender/gen_hero_sayuksinmyo.py -- /tmp/out/palace-sayuksinmyo.glb   (without -- : compress and replace)

What is known, and from where
  - Shrine and gate were built in 1978 when the grounds were rearranged: Encyclopedia of Korean Culture, E0025866.
  - Hipped-and-gabled roof (팔작지붕), a raised base, concrete structure of the late 1970s, name 義節祠, the middle stands
    open on a dark room where seven black tablet boxes stand on a red platform: visitor's account, brunch.co.kr/@kar37/32.
  - Outline and direction: Overture footprint, as in the first version of this model.
ESTIMATES: five bays by three (divided from the outline), all heights, two-winged brackets, door pattern, colours of the
  paintwork, wall framing, plaque lettering direction, ridge finish. No measured drawing or free photograph was at hand.

Frame: u along the ridge, v toward the front (east). Base top y = 0.93, skirt to y = -0.68, as before.
Three meshes with the shared pictures tex/palace-atlas.jpg and tex/palace-giwa.jpg; small parts use vertex colours.
"""
import json
import math
import os
import shutil
import struct
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_palaces as gp  # noqa: E402
from hero_output import export_hero  # noqa: E402

FONT = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
F = gp.Frame(-29.39, -3.78, -1.6506)
RED, RED_D, GREEN, GREEN_D, GREEN_L = 0x76382b, 0x532b22, 0x5f7f6b, 0x35564a, 0x86a48d
OCHRE, BLUE, CREAM, PAPER, PLASTER = 0xb8924f, 0x3d5c80, 0xcfc6ae, 0xd8d0b9, 0xddd6c4
STONE, STONE_D, STONE_T, JOINT = 0xbdb8ac, 0x9f9a8e, 0xc8c3b7, 0x7d786d
TILE, TILE_D, LIME = 0x5a5f63, 0x3c4044, 0xb3afa4
BASE, GROUND = .93, -.08                    # floor, ground beside the base
US = [-7.55 + 15.1 * i / 5 for i in range(6)]
VS = [-5.36 + 10.72 * i / 3 for i in range(4)]
HC = 5.0                                    # head of the columns
A, G = gp.ATL, gp.GIWA


def quad(pts, col, hint, uv=None, smooth=False):
    """pts in (u, y, v), hint likewise."""
    d = F.d(hint[0], hint[2])
    gp.ATL.poly([F.p(*p) for p in pts], col, uv, (d[0], hint[1], d[2]), smooth=smooth)


def box(u0, u1, v0, v1, y0, y1, col, **k):
    gp.box(F, min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1), y0, y1, col, **k)


def turned(u, v, prof, n, col, cap=True):
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        for i in range(n):
            a, b = math.tau * i / n, math.tau * (i + 1) / n; m = (a + b) / 2
            quad([(u + r0 * math.cos(a), y0, v + r0 * math.sin(a)), (u + r0 * math.cos(b), y0, v + r0 * math.sin(b)),
                  (u + r1 * math.cos(b), y1, v + r1 * math.sin(b)), (u + r1 * math.cos(a), y1, v + r1 * math.sin(a))],
                 col, (math.cos(m), (r0 - r1) / (abs(y1 - y0) + 1e-3), math.sin(m)), smooth=abs(y1 - y0) > .1)
    if cap:
        r, y = prof[-1]
        quad([(u + r * math.cos(math.tau * i / n), y, v + r * math.sin(math.tau * i / n)) for i in range(n)], col, (0, 1, 0))


# ── stone base ──────────────────────────────────────────────────────────────
def coursed(p0, p1, out, y0, y1, rows, size, seed):
    """Dressed blocks standing 25 mm proud of a dark joint."""
    rng = np.random.default_rng(seed); L = math.dist(p0, p1); d = ((p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L)
    P = lambda s, y, k: (p0[0] + d[0] * s + out[0] * k, y, p0[1] + d[1] * s + out[1] * k)
    h = (out[0], 0, out[1]); g = .012
    quad([P(0, y0, -.025), P(L, y0, -.025), P(L, y1, -.025), P(0, y1, -.025)], JOINT, h)
    for r in range(rows):
        a, b = y0 + (y1 - y0) * r / rows, y0 + (y1 - y0) * (r + 1) / rows
        n = max(1, round(L / size)); e = [L * (i + (.5 if r % 2 else 0) + rng.uniform(-.12, .12)) / n for i in range(1, n + (0 if not r % 2 else 0))]
        e = [0] + sorted(x for x in e if .3 < x < L - .3) + [L]
        for s, t in zip(e, e[1:]):
            m = rng.uniform(.86, 1.06); c = tuple(x * m for x in gp.lin(STONE)[:3]) + (1.,)
            s0, t0 = s + (g if s else 0), t - (g if t < L else 0)
            quad([P(s0, a + g, 0), P(t0, a + g, 0), P(t0, b, 0), P(s0, b, 0)], c, h)


def base():
    a, b = 8.33, 6.14                       # faces sit inside the coping
    for p, q, o, s in (((-a, b), (a, b), (0, 1), 1), ((a, -b), (-a, -b), (0, -1), 2), ((a, b), (a, -b), (1, 0), 3), ((-a, -b), (-a, b), (-1, 0), 4)):
        coursed(p, q, o, -.68, BASE - .2, 3, 1.35, s)
    A_, B = 8.45, 6.26
    box(-A_, A_, -B, B, BASE - .2, BASE, STONE_T, top=False, bottom=True)
    # paved walk around the building, one slab at a time
    rng = np.random.default_rng(5); w = .72
    rows = [(-A_, A_, B - 1.0, B, 14), (-A_, A_, -B, -B + 1.0, 14), (-A_, -A_ + 1.0, -B + 1.0, B - 1.0, 9), (A_ - 1.0, A_, -B + 1.0, B - 1.0, 9)]
    for u0, u1, v0, v1, n in rows:
        for i in range(n):
            m = rng.uniform(.9, 1.03); c = tuple(x * m for x in gp.lin(STONE_T)[:3]) + (1.,)
            if u1 - u0 > 2: q = (u0 + (u1 - u0) * i / n + .008, u0 + (u1 - u0) * (i + 1) / n - .008, v0, v1)
            else: q = (u0, u1, v0 + (v1 - v0) * i / n + .008, v0 + (v1 - v0) * (i + 1) / n - .008)
            quad([(q[0], BASE, q[2]), (q[1], BASE, q[2]), (q[1], BASE, q[3]), (q[0], BASE, q[3])], c, (0, 1, 0))
    quad([(-A_, BASE - .012, -B), (A_, BASE - .012, -B), (A_, BASE - .012, B), (-A_, BASE - .012, B)], JOINT, (0, 1, 0))
    # front steps between rounded cheek stones, same reach as before
    n, run = 5, .272; w = 2.2
    for i in range(n):
        y = BASE - (i + 1) * (BASE - GROUND) / (n + 1); v = B + i * run
        quad([(-w, y, v), (w, y, v), (w, y, v + run), (-w, y, v + run)], STONE_T, (0, 1, 0))
        quad([(-w, y - .2 if i < n - 1 else -.45, v + run), (w, y - .2 if i < n - 1 else -.45, v + run), (w, y, v + run), (-w, y, v + run)], STONE_D, (0, 0, 1))
        for u in (-.75, .75): quad([(u - .008, y + .003, v), (u + .008, y + .003, v), (u + .008, y + .003, v + run), (u - .008, y + .003, v + run)], JOINT, (0, 1, 0))
    for s in (-1, 1):
        u0, u1 = sorted((s * w, s * 2.6)); e = B + n * run
        pts = [(B, -.45), (e, -.45), (e, .1), (e - .1, .2), (e - .3, .26), (B + .25, BASE + .06), (B, BASE + .06)]
        for u, h in ((u0, -1), (u1, 1)): quad([(u, y, v) for v, y in pts], STONE, (h, 0, 0))
        for (v, y), (V, Y) in zip(pts[1:], pts[2:] + pts[:1]):
            m = (Y - y, v - V); o = (0, abs(m[1]) + 1e-3, max(0, V + v - 2 * B - .6) * (Y != y)) if v != V else (0, 0, 1 if v > B + .1 else -1)
            quad([(u0, y, v), (u1, y, v), (u1, Y, V), (u0, Y, V)], STONE_T, o)


# ── timber frame (in fact painted concrete) ─────────────────────────────────
def columns():
    for i, u in enumerate(US):
        for j, v in enumerate(VS):
            if 0 < i < 5 and 0 < j < 3: continue
            box(u - .36, u + .36, v - .36, v + .36, BASE - .01, BASE + .1, STONE)
            turned(u, v, [(.31, BASE + .1), (.29, BASE + .22)], 10, STONE_T)
            turned(u, v, [(.235, BASE + .22), (.245, 2.4), (.215, HC)], 11, RED, cap=False)


def sides():
    """Wall lines: (point on line from s along the wall and k outwards, outward hint, posts, front?)."""
    yield lambda s, y, k: (s, y, VS[-1] + k), (0, 0, 1), US, 'front'
    yield lambda s, y, k: (-s, y, VS[0] - k), (0, 0, -1), US, 'rear'
    yield lambda s, y, k: (US[-1] + k, y, -s), (1, 0, 0), VS, 'side'
    yield lambda s, y, k: (US[0] - k, y, s), (-1, 0, 0), VS, 'side'


def slab(P, o, s0, s1, y0, y1, k0, k1, col, ends=True, top=True, bot=True, uv=None):
    """Board on a wall line from depth k0 to k1."""
    t = P(1, 0, 0); q = P(0, 0, 0); d = (t[0] - q[0], 0, t[2] - q[2])
    quad([P(s0, y0, k1), P(s1, y0, k1), P(s1, y1, k1), P(s0, y1, k1)], col, o, uv)
    if ends:
        quad([P(s0, y0, k0), P(s0, y0, k1), P(s0, y1, k1), P(s0, y1, k0)], col, (-d[0], 0, -d[2]))
        quad([P(s1, y0, k0), P(s1, y0, k1), P(s1, y1, k1), P(s1, y1, k0)], col, d)
    if top: quad([P(s0, y1, k0), P(s1, y1, k0), P(s1, y1, k1), P(s0, y1, k1)], col, (0, 1, 0))
    if bot: quad([P(s0, y0, k0), P(s1, y0, k0), P(s1, y0, k1), P(s0, y0, k1)], col, (0, -1, 0))


def leaf(P, o, s0, s1, y0, y1, k=0.):
    """Door leaf: stiles, rails, sunk board below, papered lattice above with three bands of cross bars."""
    st = .075; yb = y0 + .62
    for a, b in ((s0, s0 + st), (s1 - st, s1)): slab(P, o, a, b, y0, y1, k, k + .06, GREEN, top=False, bot=False)
    for a, b in ((y0, y0 + .1), (yb, yb + .08), (y1 - .08, y1)): slab(P, o, s0 + st, s1 - st, a, b, k, k + .056, GREEN, ends=False)
    quad([P(s0 + st, y0 + .1, k + .015), P(s1 - st, y0 + .1, k + .015), P(s1 - st, yb, k + .015), P(s0 + st, yb, k + .015)], GREEN_D, o)
    slab(P, o, s0 + st + .05, s1 - st - .05, y0 + .15, yb - .05, k + .015, k + .035, GREEN)
    a, b = yb + .08, y1 - .08
    quad([P(s0 + st, a, k + .01), P(s1 - st, a, k + .01), P(s1 - st, b, k + .01), P(s0 + st, b, k + .01)], PAPER, o)
    n = 5; w = (s1 - s0 - 2 * st) / (n + 1)
    for i in range(n):
        c = s0 + st + w * (i + 1); slab(P, o, c - .011, c + .011, a, b, k + .01, k + .042, GREEN_L, top=False, bot=False)
    for m, r in ((a + .12, 2), ((a + b) / 2, 3), (b - .12, 2)):
        for i in range(r):
            y = m + (i - (r - 1) / 2) * .085; slab(P, o, s0 + st, s1 - st, y - .011, y + .011, k + .01, k + .036, GREEN_L, ends=False, top=False)


def walls():
    yl = HC - .42                                           # underside of the head beam
    for P, o, posts, kind in sides():
        for i, (a, b) in enumerate(zip(posts, posts[1:])):
            s0, s1 = a + .2, b - .2
            open_bay = kind == 'front' and i == 2
            slab(P, o, s0, s1, BASE, BASE + (.1 if open_bay else .2), -.14, .12, RED, ends=False)      # sill
            # painted head beam with its thin upper plate
            slab(P, o, s0 - .02, s1 + .02, yl, HC - .02, -.13, .13, 0xffffff, ends=False, uv=gp.quad_uv('band', 0, 1))
            if kind == 'front':
                yt = yl - .52
                slab(P, o, s0, s1, yt, yt + .11, -.08, .1, RED, ends=False)                               # transom
                quad([P(s0, yt + .11, -.02), P(s1, yt + .11, -.02), P(s1, yl, -.02), P(s0, yl, -.02)], PAPER, o)
                m = 11
                for j in range(1, m): c = s0 + (s1 - s0) * j / m; slab(P, o, c - .013, c + .013, yt + .11, yl, -.02, .02, GREEN_L, top=False, bot=False)
                slab(P, o, s0, s1, (yt + .11 + yl) / 2 - .013, (yt + .11 + yl) / 2 + .013, -.02, .016, GREEN_L, ends=False)
                for c in (s0 + .05, s1 - .05): slab(P, o, c - .05, c + .05, BASE + .1, yt, -.08, .09, RED, top=False, bot=False)
                f0, f1, y0 = s0 + .1, s1 - .1, BASE + .2
                w = (f1 - f0) / 4
                if not open_bay:
                    quad([P(f0, y0, -.045), P(f1, y0, -.045), P(f1, yt, -.045), P(f0, yt, -.045)], GREEN_D, o)   # dark behind the gaps
                    for j in range(4): leaf(P, o, f0 + w * j + .008, f0 + w * (j + 1) - .008, y0, yt, -.03)
                else:                                       # leaves folded back outwards, two to a side
                    for sg, h0 in ((1, f0), (-1, f1)):
                        for q in range(2):
                            Q = lambda s, y, k, h0=h0, sg=sg, q=q: (h0 + sg * (.09 * q + .02 + k * (1 if q else 1)), y, VS[-1] + .11 + s)
                            leaf(Q, (sg, 0, 0), 0, w, BASE + .12, yt, 0)
                            quad([Q(0, BASE + .12, 0), Q(w, BASE + .12, 0), Q(w, yt, 0), Q(0, yt, 0)], GREEN_D, (-sg, 0, 0))
                            quad([Q(w, BASE + .12, 0), Q(w, BASE + .12, .06), Q(w, yt, .06), Q(w, yt, 0)], GREEN, (0, 0, 1))
            else:
                y0 = BASE + .2; ym = y0 + 1.05; yu = yl - .75
                quad([P(s0, y0, 0), P(s1, y0, 0), P(s1, yl, 0), P(s0, yl, 0)], PLASTER, o, gp.quad_uv('plaster', 0, 1))
                for y in (ym, yu): slab(P, o, s0, s1, y, y + .15, 0, .075, RED, ends=False)
                c = (s0 + s1) / 2
                slab(P, o, c - .075, c + .075, ym + .15, yu, 0, .07, RED, top=False, bot=False)
                for c in (s0 + .045, s1 - .045): slab(P, o, c - .045, c + .045, y0, yl, 0, .06, RED, top=False, bot=False)
                # low part faced with stone against the rain
                coursed((P(s0 + .09, 0, .05)[0], P(s0 + .09, 0, .05)[2]), (P(s1 - .09, 0, .05)[0], P(s1 - .09, 0, .05)[2]), (o[0], o[2]), y0, ym, 3, .62, i + 20)


def interior():
    u, vb, vf, yt = US[3] + .6, .9, VS[-1] - .12, HC - .3
    D = 0x2a211c
    quad([(-u, BASE + .1, vb), (u, BASE + .1, vb), (u, BASE + .1, vf), (-u, BASE + .1, vf)], 0x5b4330, (0, 1, 0), gp.quad_uv('floorwood', 0, 1))
    quad([(-u, BASE, vb), (u, BASE, vb), (u, yt, vb), (-u, yt, vb)], 0x5a5146, (0, 0, 1))
    for s in (-1, 1): quad([(s * u, BASE, vb), (s * u, BASE, vf), (s * u, yt, vf), (s * u, yt, vb)], D, (-s, 0, 0))
    quad([(-u, yt, vb), (u, yt, vb), (u, yt, vf), (-u, yt, vf)], D, (0, -1, 0))
    for s in (-1, 1): quad([(s * u, BASE, vf), (s * US[3] * .9, BASE, vf), (s * US[3] * .9, yt, vf), (s * u, yt, vf)], D, (0, 0, -1))
    y = BASE + .1
    box(-1.95, 1.95, vb, vb + .9, y, y + 1.0, 0x6b2a20); box(-2.02, 2.02, vb, vb + .97, y + 1.0, y + 1.07, 0x843527, bottom=True)
    for i in range(7):                                       # seven black tablet boxes
        c = (i - 3) * .53; box(c - .16, c + .16, vb + .3, vb + .62, y + 1.07, y + 1.62, 0x181614); box(c - .2, c + .2, vb + .26, vb + .66, y + 1.62, y + 1.67, 0x24201c, bottom=True)
    box(-1.0, 1.0, vb + 1.5, vb + 2.05, y + .72, y + .78, 0x4a2a1e, bottom=True)          # offering table and burner
    for a in (-.92, .92):
        for b in (1.56, 1.99): box(a - .04, a + .04, vb + b - .04, vb + b + .04, y, y + .72, 0x3c2318, top=False)
    turned(0, vb + 1.78, [(.07, y + .78), (.14, y + .86), (.13, y + .95)], 8, 0x6e6546)


# ── brackets, beams under the eaves ─────────────────────────────────────────
WING = [(.0, .02), (.34, .02), (.52, .1), (.66, .24), (.6, .27), (.42, .25), (.0, .27)]
ARM = [(.0, .0), (.42, .0), (.62, .07), (.8, .22), (.74, .3), (.5, .27), (.0, .27)]


def wing(u, v, d, y, prof, col, w=.065):
    e = (-d[1], d[0]); P = lambda r, s, h: (u + d[0] * r + e[0] * s, y + h, v + d[1] * r + e[1] * s)
    for s in (-w, w):
        # split so that each piece is convex enough to triangulate cleanly
        for q in ((0, 1, 5, 6), (1, 2, 4, 5), (2, 3, 4)): quad([P(prof[i][0], s, prof[i][1]) for i in q], col, (e[0] * s, 0, e[1] * s))
    for i in range(1, 6):
        (r0, h0), (r1, h1) = prof[i - 1], prof[i]
        c = OCHRE if i in (2, 3) else (GREEN_D if i < 3 else CREAM)
        quad([P(r0, -w, h0), P(r0, w, h0), P(r1, w, h1), P(r1, -w, h1)], c, (d[0] * (h1 - h0 + .001), r0 - r1, d[1] * (h1 - h0 + .001)))


def brackets():
    y = HC - .02
    for P, o, posts, kind in sides():
        ends = (posts[0], posts[-1])
        # flat plate, bearing blocks, long beam under the rafters
        slab(P, o, posts[0] - .3, posts[-1] + .3, y, y + .1, -.2, .2, GREEN_D)
        slab(P, o, posts[0] - .12, posts[-1] + .12, y + .52, y + .76, -.12, .12, 0xffffff, ends=False, uv=gp.quad_uv('band', 0, len(posts) - 1))
        quad([P(posts[0], y + .74, -.02), P(posts[-1], y + .74, -.02), P(posts[-1], y + .96, -.02), P(posts[0], y + .96, -.02)], RED_D, o)
        quad([P(posts[0], y + .1, -.03), P(posts[-1], y + .1, -.03), P(posts[-1], y + .52, -.03), P(posts[0], y + .52, -.03)], 0x6d3a2c, o)
        for i, (a, b) in enumerate(zip(posts, posts[1:])):
            for t in (1 / 3, 2 / 3):                         # painted lotus block between the columns
                c = a + (b - a) * t; w0, w1 = .17, .3
                quad([P(c - w0, y + .1, .05), P(c + w0, y + .1, .05), P(c + w1, y + .36, .05), P(c - w1, y + .36, .05)], GREEN, o)
                quad([P(c - .1, y + .15, .056), P(c + .1, y + .15, .056), P(c + .16, y + .3, .056), P(c - .16, y + .3, .056)], OCHRE, o)
                quad([P(c - .055, y + .18, .062), P(c + .055, y + .18, .062), P(c + .08, y + .27, .062), P(c - .08, y + .27, .062)], RED, o)
                slab(P, o, c - .12, c + .12, y + .38, y + .52, -.02, .13, BLUE, top=False)
    for i, u in enumerate(US):
        for j, v in enumerate(VS):
            du, dv = (i == 5) - (i == 0), (j == 3) - (j == 0)
            if not du and not dv: continue
            box(u - .2, u + .2, v - .2, v + .2, y + .1, y + .26, GREEN, top=False)
            dirs = [(du, 0)] * bool(du) + [(0, dv)] * bool(dv) + ([(du * .7071, dv * .7071)] if du and dv else [])
            for d in dirs:
                wing(u, v, d, y + .08, WING, GREEN); wing(u, v, d, y + .33, ARM, BLUE, .055)
                for w in (-1, 1) if len(dirs) == 1 else ():  # arms along the wall
                    e = (-d[1], d[0]); c = (u + e[0] * w * .42, v + e[1] * w * .42)
                    h = (.36 if e[0] else .06, .36 if e[1] else .06)
                    box(c[0] - h[0], c[0] + h[0], c[1] - h[1], c[1] + h[1], y + .28, y + .42, GREEN, bottom=True)
                    b = (u + e[0] * w * .66, v + e[1] * w * .66); box(b[0] - .09, b[0] + .09, b[1] - .09, b[1] + .09, y + .42, y + .52, OCHRE, top=False)


# ── roof: one height field for all four slopes ──────────────────────────────
HW, HD, YE, YR, XG = 9.85, 7.66, 6.62, 12.45, 9.85 * 11 / 24  # half width, half depth, eave, ridge, gable line
prof = lambda t: .5 * t + .5 * t * t


def lift(u, v): return .62 * (min(1, abs(u) / HW) * min(1, abs(v) / HD)) ** 3.2


def plan(u, v):
    a, b = min(1, abs(u) / HW), min(1, abs(v) / HD)
    return u * (1 - .022 * (1 - b * b) * a ** 4), v * (1 - .032 * (1 - a * a) * b ** 4)


def surf(u, v, side, dy=0.):
    """Point on the front/rear slopes (side False) or the end slopes."""
    t = (HW - abs(u)) if side else (HD - abs(v))
    p = plan(u, v); return (p[0], YE + (YR - YE) * prof(max(0., t) / HD) + lift(u, v) + dy, p[1])


def gquad(pts, uv, hint=(0, 1, 0), col=gp.C_GIWA, smooth=True):
    d = F.d(hint[0], hint[2]); gp.GIWA.poly([F.p(*p) for p in pts], col, uv, (d[0], hint[1], d[2]), smooth=smooth)


GAB = HW - XG                                                # run of the end slopes
VG = HD - GAB                                                # half width of the gable foot


def slopes():
    pitch = .40; r, h = .088, .085
    for side in (False, True):
        span, half = (HD, HW) if side else (HW, HD)
        n = round(2 * span / pitch); w = 2 * span / n; top = GAB if side else HD
        nl = 3 if side else 4; levels = [(top * z / nl, top * (z + 1) / nl) for z in range(nl)]
        for sg in (1, -1):
            S = lambda a, d, dy=0.: surf(sg * (HW - d), a, True, dy) if side else surf(a, sg * (HD - d), False, dy)
            across = (0, 0, 1) if side else (1, 0, 0)

            def reach(a, middle):
                hip = span - abs(a)
                return min(GAB, hip) if side else (HD if abs(middle) < XG else hip)
            for i in range(n):
                a0, a1 = -span + i * w, -span + (i + 1) * w; m = (a0 + a1) / 2
                e0, e1 = reach(a0, m), reach(a1, m)
                for lo, hi in levels:                       # neighbours share these heights, so no cracks open
                    q = [(a0, min(lo, e0)), (a1, min(lo, e1)), (a1, min(hi, e1)), (a0, min(hi, e0))]
                    q = [p for z, p in enumerate(q) if p != q[z - 1]]
                    if len(q) > 2: gquad([S(*p) for p in q], [(.02 + .1 * (p[0] == a1), p[1] / 1.35) for p in q])
                # round cover tile over the middle of the trough
                e = reach(m, m)
                if e < .35: continue
                sec = [(-r, 0), (-r * .55, h), (r * .55, h), (r, 0)]
                for lo, hi in levels:
                    d0, d1 = min(lo, e), min(hi, e)
                    if d1 - d0 < .02: continue
                    for (x0, h0), (x1, h1) in zip(sec, sec[1:]):
                        q = (x0 + x1) / 2 / r
                        gquad([S(m + x0, d0, h0), S(m + x1, d0, h1), S(m + x1, d1, h1), S(m + x0, d1, h0)],
                              [(.26, d0 / 1.35), (.36, d0 / 1.35), (.36, d1 / 1.35), (.26, d1 / 1.35)], (across[0] * q, 1, across[2] * q))
                # round end tile and the hanging lip of the pan tile
                out = (sg, 0, 0) if side else (0, 0, sg); c = S(m, 0)
                ring = [(c[0] + across[0] * .1 * math.cos(x) + out[0] * .03, c[1] + .015 + .1 * math.sin(x), c[2] + across[2] * .1 * math.cos(x) + out[2] * .03) for x in (math.tau * (z + .5) / 6 for z in range(6))]
                quad(ring, 0x6c7175, out)
                a, b = S(m - w / 2, 0), S(m + w / 2, 0)
                quad([a, b, (b[0], b[1] - .09, b[2]), (c[0], c[1] - .13, c[2]), (a[0], a[1] - .09, a[2])], TILE, out)


def eaves():
    """Boards, round rafters and square flying rafters; the corner ones fan out."""
    yb = HC + .74                                            # back of the rafters on the beam
    for P, o, posts, kind in sides():
        side = kind == 'side'; half = posts[-1]; HL, wall = (HD, US[-1]) if side else (HW, VS[-1])
        full = HW if side else HD
        E = lambda s, d, dy: (lambda q: q)(surf(math.copysign(full - d, P(0, 0, 1)[0]) if side else P(s, 0, 0)[0],
                                                P(s, 0, 0)[2] if side else math.copysign(full - d, o[2]), side, dy))
        n = round(2 * HL / .5)
        tip, foot = [], []
        for i in range(n + 1):
            s = -HL + 2 * HL * i / n
            f = max(-half - .02, min(half + .02, s))
            tip.append((s, f))
        # soffit boards: wall to mid eave, mid eave to edge
        for (s0, f0), (s1, f1) in zip(tip, tip[1:]):
            mid = lambda s, f: tuple(.42 * a + .58 * b for a, b in zip(P(f, yb + .12, 0), E(s, .06, -.12)))
            M0, M1 = mid(s0, f0), mid(s1, f1)
            quad([P(f0, yb + .12, 0), P(f1, yb + .12, 0), M1, M0], CREAM, (0, -1, 0))
            quad([M0, M1, E(s1, .0, -.18), E(s0, .0, -.18)], 0xb9b096, (0, -1, 0))
            a, b = E(s0, .0, -.08), E(s1, .0, -.08)
            quad([a, b, (b[0], b[1] - .1, b[2]), (a[0], a[1] - .1, a[2])], RED, o)         # eave board
        for i in range(n):
            s = (tip[i][0] + tip[i + 1][0]) / 2; f = max(-half, min(half, s))
            if abs(s) > HL - .25: continue
            a = np.array(P(f, yb + .02, -.05)); z = np.array(E(s, .1, -.21)); b = a + (z - a) * .64
            ax = (b - a) / np.linalg.norm(b - a); sd = np.cross(ax, (0, 1, 0)); sd /= np.linalg.norm(sd); up = np.cross(sd, ax)
            rr = .075; sec = [(rr * math.cos(x), rr * math.sin(x)) for x in (math.pi, 1.33 * math.pi, 1.67 * math.pi, 2 * math.pi)]
            b2 = b - ax * .16
            for (x0, h0), (x1, h1) in zip(sec, sec[1:]):
                hint = tuple(sd * (x0 + x1) + up * (h0 + h1))
                quad([tuple(a + sd * x0 + up * h0), tuple(a + sd * x1 + up * h1), tuple(b2 + sd * x1 + up * h1), tuple(b2 + sd * x0 + up * h0)], GREEN, hint, smooth=True)
                quad([tuple(b2 + sd * x0 + up * h0), tuple(b2 + sd * x1 + up * h1), tuple(b + sd * x1 + up * h1), tuple(b + sd * x0 + up * h0)], RED, hint, smooth=True)
            quad([tuple(b + sd * x + up * h) for x, h in sec] , OCHRE, tuple(ax))
            c = a + (z - a) * .5 + up * .1; e = z + up * .0; w = .05; y0 = -.09
            for x in (-w, w): quad([tuple(c + sd * x + up * y0), tuple(e + sd * x + up * y0), tuple(e + sd * x), tuple(c + sd * x)], GREEN_D, tuple(sd * x))
            quad([tuple(c - sd * w + up * y0), tuple(c + sd * w + up * y0), tuple(e + sd * w + up * y0), tuple(e - sd * w + up * y0)], GREEN_D, tuple(-up))
            quad([tuple(e - sd * w + up * y0), tuple(e + sd * w + up * y0), tuple(e + sd * w), tuple(e - sd * w)], CREAM, tuple(ax))
    # hip rafters
    for su in (-1, 1):
        for sv in (-1, 1):
            a = np.array((su * US[-1], yb - .02, sv * VS[-1])); z = np.array(surf(su * (HW - .12), sv * (HD - .12), False, -.18))
            ax = z - a; ax /= np.linalg.norm(ax); sd = np.cross(ax, (0, 1, 0)); sd /= np.linalg.norm(sd); up = np.cross(sd, ax)
            for x in (-.11, .11): quad([tuple(a + sd * x - up * .22), tuple(z + sd * x - up * .22), tuple(z + sd * x), tuple(a + sd * x)], GREEN, tuple(sd * x))
            quad([tuple(a - sd * .11 - up * .22), tuple(a + sd * .11 - up * .22), tuple(z + sd * .11 - up * .22), tuple(z - sd * .11 - up * .22)], GREEN_D, tuple(-up))
            quad([tuple(z - sd * .11 - up * .22), tuple(z + sd * .11 - up * .22), tuple(z + sd * .11), tuple(z - sd * .11)], OCHRE, tuple(ax))


def ridge(path, w, h, layers=3, close=(1, 1)):
    """Ridge of stacked flat tiles with lime between and a row of round tiles on top."""
    P = [np.array(p, float) for p in path]
    fr = []
    for i in range(len(P)):
        d = P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]; d[1] = 0; d /= np.linalg.norm(d); fr.append((np.array((-d[2], 0, d[0])), d))
    sec = [(w, -.12)]
    for k in range(layers):
        y0, y1 = h * k / layers, h * (k + 1) / layers; x = w * (1 - .08 * k); sec += [(x, y1 - .045), (x - .03, y1)]
    top = w * .62; sec += [(top, h), (top * .75, h + top * .7), (0, h + top * .95)]
    col = [TILE, LIME] * layers + [TILE_D, TILE, TILE]
    for i in range(len(P) - 1):
        for sg in (-1, 1):
            for j in range(len(sec) - 1):
                (x0, y0), (x1, y1) = sec[j], sec[j + 1]
                if abs(x0 - x1) + abs(y0 - y1) < 1e-6: continue
                q = [P[i] + fr[i][0] * sg * x0 + (0, y0, 0), P[i + 1] + fr[i + 1][0] * sg * x0 + (0, y0, 0), P[i + 1] + fr[i + 1][0] * sg * x1 + (0, y1, 0), P[i] + fr[i][0] * sg * x1 + (0, y1, 0)]
                hint = fr[i][0] * sg * (y1 - y0 + 1e-4) + np.array((0, x0 - x1, 0))
                quad([tuple(p) for p in q], col[j], tuple(hint))
    for i, s, on in ((0, -1, close[0]), (len(P) - 1, 1, close[1])):
        if not on: continue
        q = [P[i] + fr[i][0] * x + (0, y, 0) for x, y in ((w, -.12), (w, h), (top * .75, h + top * .7), (0, h + top * .95), (-top * .75, h + top * .7), (-w, h), (-w, -.12))]
        quad([tuple(p) for p in q], TILE_D, tuple(fr[i][1] * s))
        # upright end tile, a shallow arched plate leaning outwards
        n = 7; c = P[i] + fr[i][1] * s * .05; R = w * 1.35; b = h * .35
        arc = [(R * math.cos(math.pi * k / n), b + (h * 1.25) * math.sin(math.pi * k / n)) for k in range(n + 1)] + [(-R * .8, -.02), (R * .8, -.02)]
        f = lambda x, y, t: tuple(c + fr[i][0] * x + (0, y, 0) + fr[i][1] * s * (t + .22 * max(0, y) / (h * 1.6)))
        quad([f(x, y, .07) for x, y in arc], 0x64696d, tuple(fr[i][1] * s)); quad([f(x, y, 0) for x, y in arc], TILE_D, tuple(-fr[i][1] * s))
        for (x0, y0), (x1, y1) in zip(arc, arc[1:] + arc[:1]): quad([f(x0, y0, 0), f(x1, y1, 0), f(x1, y1, .07), f(x0, y0, .07)], TILE, tuple(fr[i][0] * (x0 + x1) + np.array((0, y0 + y1 - h * .9, 0))))
        quad([f(R * .52 * math.cos(math.tau * k / 8), b + h * .42 + h * .42 * math.sin(math.tau * k / 8), .08) for k in range(8)], 0x7a7f83, tuple(fr[i][1] * s))


def ridges():
    n = 8; x = XG + .32
    ridge([(-x + 2 * x * i / n, YR - .05 + .2 * abs(2 * i / n - 1) ** 2.2, 0) for i in range(n + 1)], .27, .62, 4)
    for su in (-1, 1):
        for sv in (-1, 1):
            m = 6                                            # hip ridge, from gable foot to the corner
            ridge([surf(su * (HW - GAB * (1 - i / m) - .16), sv * (HD - GAB * (1 - i / m) - .16), False, .05) for i in range(m + 1)], .17, .3, 2, (0, 1))
            m = 3                                            # ridge down the edge of the gable
            ridge([(su * (XG + .02), surf(XG, sv * VG * i / m, False, .06)[1], sv * VG * i / m) for i in range(m + 1)][0:], .16, .26, 2, (0, 1))
    # gable: boards set back under a thick bargeboard
    for su in (-1, 1):
        m = 6; Y = lambda v: surf(XG, v, False)[1]
        yf = Y(VG) - .25
        for i in range(-m, m):
            a, b = VG * i / m, VG * (i + 1) / m; u = su * (XG - .42)
            ya, yb = Y(a) - .1, Y(b) - .1
            uvf = lambda v, y: gp.uvr('gable', v / 4, min(1, max(0, (y - yf) / (YR - yf))))
            quad([(u, yf, a), (u, yf, b), (u, yb, b), (u, ya, a)], 0xffffff, (su, 0, 0), [uvf(a, yf), uvf(b, yf), uvf(b, yb), uvf(a, ya)])
            for x0, d0, d1, c in ((XG + .02, .0, .3, RED), (XG + .035, .23, .3, CREAM)):
                quad([(su * x0, ya + .1 - d1, a), (su * x0, yb + .1 - d1, b), (su * x0, yb + .1 - d0, b), (su * x0, ya + .1 - d0, a)], c, (su, 0, 0))
            quad([(su * (XG - .42), ya - .2, a), (su * (XG - .42), yb - .2, b), (su * (XG + .035), yb - .2, b), (su * (XG + .035), ya - .2, a)], RED_D, (0, -1, 0))
        box(su * (XG - .42), su * (XG + .1), -VG - .1, VG + .1, yf - .15, yf + .12, TILE)
        # pendant board at the peak
        quad([(su * (XG + .05), YR - .35, -.3), (su * (XG + .05), YR - .35, .3), (su * (XG + .05), YR - .95, .2), (su * (XG + .05), YR - 1.2, 0), (su * (XG + .05), YR - .95, -.2)], GREEN_D, (su, 0, 0))


def plaque():
    y0, y1, v0, v1 = HC - .12, HC + .72, VS[-1] + .72, VS[-1] + 1.02; w = 1.05
    P = lambda u, t, k=0.: (u, y0 + (y1 - y0) * t - k * .3, v0 + (v1 - v0) * t + k * .94)
    quad([P(-w, 0), P(w, 0), P(w, 1), P(-w, 1)], RED_D, (0, 0, -1))
    for a, b, s, t in ((-w, w, 0, .1), (-w, w, .9, 1), (-w, -w + .1, .1, .9), (w - .1, w, .1, .9)):
        quad([P(a, s, .1), P(b, s, .1), P(b, t, .1), P(a, t, .1)], 0x3f6a55, (0, 0, 1))
    quad([P(-w + .1, .1, .05), P(w - .1, .1, .05), P(w - .1, .9, .05), P(-w + .1, .9, .05)], 0x1d1b19, (0, 0, 1))
    for a, b, s, t, h in ((-w, -w, 0, 1, (-1, 0, 0)), (w, w, 0, 1, (1, 0, 0)), (-w, w, 0, 0, (0, -1, 0)), (-w, w, 1, 1, (0, 1, 0))):
        q = [P(a, s), P(b, t), P(b, t, .1), P(a, s, .1)]; quad(q, 0x35564a, h)
    for u in (-w + .1, w - .1):                              # inner returns of the frame
        quad([P(u, .1, .05), P(u, .1, .1), P(u, .9, .1), P(u, .9, .05)], 0x35564a, (-u, 0, 0))
    for t, h in ((.1, 1), (.9, -1)): quad([P(-w + .1, t, .05), P(w - .1, t, .05), P(w - .1, t, .1), P(-w + .1, t, .1)], 0x35564a, (0, h, 0))
    for i, ch in enumerate('祠節義'):                          # 義節祠, read from the right
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = ch; cu.size = .62; cu.align_x = 'CENTER'; cu.resolution_u = 1
        cu.font = bpy.data.fonts.load(FONT, check_existing=True)
        ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob); bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ys = [q.co.y for q in me.vertices]; mid = (min(ys) + max(ys)) / 2
        for f in me.polygons:
            quad([P((i - 1) * .6 + me.vertices[k].co.x, .5 + (me.vertices[k].co.y - mid) / (y1 - y0), .058) for k in f.vertices], 0xd9cfae, (0, 0, 1))
        bpy.data.objects.remove(ob)
    for u in (-.75, .75): box(u - .03, u + .03, VS[-1] + .12, v1 - .02, y1 - .14, y1 - .08, 0x2a2826)


def glow():
    for sg in (1, -1):
        v = sg * (VS[-1] + .135)
        for a, b in zip(US, US[1:]):
            gp.GLOW.poly([F.p(a + .3, HC - .47, v - sg * .06), F.p(b - .3, HC - .47, v - sg * .06), F.p(b - .3, HC - .47, v), F.p(a + .3, HC - .47, v)], gp.C_GLOW, None, (0, -1, 0))
            gp.GLOW.poly([F.p(a + .3, HC - .47, v), F.p(b - .3, HC - .47, v), F.p(b - .3, HC - .425, v), F.p(a + .3, HC - .425, v)], gp.C_GLOW, None, F.d(0, sg))


def share_pictures(path):
    """Point the two house pictures at public/models/heroes/tex instead of carrying copies."""
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    beside = os.path.join(os.path.dirname(path), 'tex'); os.makedirs(beside, exist_ok=True)   # the compressor opens them
    drop = set()
    for im in j['images']:
        name = im['name'].split('.')[0]; assert name in ('palace-atlas', 'palace-giwa'), name
        drop.add(im.pop('bufferView')); im['name'] = name; im['uri'] = f'tex/{name}.jpg'; im.pop('mimeType', None)
        if not os.path.exists(os.path.join(beside, name + '.jpg')): shutil.copy(os.path.join(gp.OUT, 'tex', name + '.jpg'), beside)
    views, out, remap = [], b'', {}
    for i, v in enumerate(j['bufferViews']):
        if i in drop: continue
        out += b'\0' * (-len(out) % 4); o = v.get('byteOffset', 0); remap[i] = len(views)
        views.append({**v, 'byteOffset': len(out)}); out += data[o:o + v['byteLength']]
    out += b'\0' * (-len(out) % 4)
    for a in j['accessors']: a['bufferView'] = remap[a['bufferView']]
    j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for part in (base, columns, walls, interior, brackets, slopes, eaves, ridges, plaque, glow):
        n = [sum(len(f) - 2 for f in a.f) for a in (gp.ATL, gp.GIWA)]; part()
        print('  ', part.__name__, *(sum(len(f) - 2 for f in a.f) - k for a, k in zip((gp.ATL, gp.GIWA), n)))
    atlas, giwa = (gp.load_canonical_tex(n, None)[0] for n in ('palace-atlas', 'palace-giwa'))
    obs = [gp.make_obj('palace_atlas', gp.ATL, gp.material('Palace_Atlas', atlas, .8)), gp.make_obj('palace_giwa', gp.GIWA, gp.material('Palace_Giwa', giwa, .75)),
           gp.make_obj('palace_glow', gp.GLOW, gp.material('Night_Emissive', None, .4, emissive=gp.C_GLOW))]
    for o in obs: o.data.calc_loop_triangles(); print('[sayuksinmyo]', o.name, len(o.data.loop_triangles))
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_apply=True, export_normals=True, export_texcoords=True,
                              export_materials='EXPORT', export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    share_pictures(out)


if __name__ == '__main__':
    export_hero(build, 'palace-sayuksinmyo')
