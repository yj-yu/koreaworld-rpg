"""Jogyesa main hall (대웅전), ten-storey relic pagoda and lantern court (조계사, 서울 종로구 견지동).

    python scripts/blender/gen_hero_jogyesa.py [-- /tmp/raw.glb]

Local frame: +X east, +Y up, -Z north, metres (the scene turns it by ry 0.05). Footprint, court level
(0.16), plinth top (1.95) and the 3.5 m skirt are those of the older model, so the colliders still fit.

Known facts
  - Finished 25 October 1938 with the columns and beams of the Sibiljeon hall of Jeongeup. 7 bays by 4 bays,
    one storey, hipped and gabled (paljak) roof, about 155.7 pyeong (515 m2), 22 outer columns, one-tier stone
    base about 1.6 m high, bracket sets with 5 steps outside, front filled with flower lattice doors, Buddhist
    murals on the outer walls, haetae figures on the base.
    Seoul Shinmun 2006-05-01, https://www.seoul.co.kr/news/plan/2006/05/01/20060501018001
  - Pagoda of 2009: octagonal, 10 storeys, granite, 15.6 m high and 6.6 m wide, gold finial, eight guardian
    figures around the base and eight Buddhas around the first body.
    Korea Times 2009-01-28, https://www.koreatimes.co.kr/lifestyle/arts-theater/20090128/jogye-temple-to-replace-pagoda
Estimates (no measured drawing was available)
  - Bay widths (chosen so that the columns enclose 515 m2), column, eave and ridge heights, leaves per bay, the
    drawing of each lattice and mural (own compositions, not copies), number and place of the haetae, storey
    heights of the pagoda, lantern positions. The plinth stays at the older 1.95 m. The source says the base has
    stairs on all four sides: only the front ones are built, the others would leave the footprint.

Four draws: palace_atlas (stone, timber: tex/palace-atlas.jpg), palace_giwa (tex/palace-giwa.jpg),
Night_Glow_Hall (own painted sheet, lattice paper lit after dark), Night_Glow_Lantern (vertex colours).
The roof, bracket and panel helpers are also used by gen_hero_jogyesa_gate.py.
"""
import json
import math
import os
from pathlib import Path
import struct
import sys
import tempfile

import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_palaces as gp  # noqa: E402
from hero_output import export_hero  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / 'public/models/heroes/tex'

STONE, STONE_D, STONE_T, PAVE = 0xaaa59a, 0x8b867d, 0xb6b1a6, 0xa9a397
RED, RED_D, WOOD = 0x86392b, 0x5e261d, 0x6d4a33
GREEN, GREEN_D, BLUE, OCHRE, GOLD, CREAM = 0x3f7a64, 0x24493e, 0x35577f, 0xb98a3e, 0xc79a45, 0xd9cdb0
RIDGE_A, RIDGE_B, RIDGE_LIME, RIDGE_CAP = 0x54585c, 0x62666a, 0xb9b5ab, 0x3d4144
PLASTER = 0xcdbf9f

A, G, P, L = gp.Acc(), gp.Acc(), gp.Acc(), gp.Acc()   # atlas, giwa, painted panels, lanterns


def white(n=4):
    return [gp.uvr('white', .5, .5)] * n


def poly(pts, col, hint, reg=None, ku=1., smooth=False, uvs=None, acc=None):
    (acc or A).poly(pts, col, uvs or (gp.quad_uv(reg, 0, ku) if reg else white(len(pts))), hint, smooth)


# ── one wall seen square on: s along it, y up, o outwards ────────────────────
class Face:
    def __init__(self, F, origin, along, out):
        self.F, self.o, self.t, self.n = F, origin, along, out

    def p(self, s, y, o=0.):
        return self.F.p(self.o[0] + self.t[0] * s + self.n[0] * o, y, self.o[1] + self.t[1] * s + self.n[1] * o)

    def d(self, s, o):
        return self.F.d(self.t[0] * s + self.n[0] * o, self.t[1] * s + self.n[1] * o)

    def quad(self, s0, s1, y0, y1, o, col, reg=None, ku=1., uvs=None, acc=None):
        poly([self.p(s0, y0, o), self.p(s1, y0, o), self.p(s1, y1, o), self.p(s0, y1, o)], col, self.d(0, 1),
             reg, ku, uvs=uvs, acc=acc)

    def box(self, s0, s1, y0, y1, o0, o1, col, sides='flrtb', reg=None, ku=1., dark=None):
        q = lambda *c: [self.p(*k) for k in c]
        dark = dark or col
        if 'f' in sides: self.quad(s0, s1, y0, y1, o1, col, reg, ku)
        if 'k' in sides: poly(q((s0, y0, o0), (s1, y0, o0), (s1, y1, o0), (s0, y1, o0)), col, self.d(0, -1), reg, ku)
        if 'l' in sides: poly(q((s0, y0, o0), (s0, y0, o1), (s0, y1, o1), (s0, y1, o0)), dark, self.d(-1, 0))
        if 'r' in sides: poly(q((s1, y0, o0), (s1, y0, o1), (s1, y1, o1), (s1, y1, o0)), dark, self.d(1, 0))
        if 't' in sides: poly(q((s0, y1, o0), (s1, y1, o0), (s1, y1, o1), (s0, y1, o1)), col, (0, 1, 0))
        if 'b' in sides: poly(q((s0, y0, o0), (s1, y0, o0), (s1, y0, o1), (s0, y0, o1)), dark, (0, -1, 0))


def ring_faces(F, hu, hv):
    """Four outward faces of a rectangle, each with its half length. s runs left to right as seen from outside."""
    return [(Face(F, (0, hv), (1, 0), (0, 1)), hu), (Face(F, (hu, 0), (0, -1), (1, 0)), hv),
            (Face(F, (0, -hv), (-1, 0), (0, -1)), hu), (Face(F, (-hu, 0), (0, 1), (-1, 0)), hv)]


def bar(p, q, w, h, col, end=True, under=True, prism=False, endcol=None):
    """Rafter or beam hanging h below the line p-q (world points)."""
    d = np.subtract(q, p); s = np.cross(d, (0, 1, 0)); s = s / np.linalg.norm(s)
    a, b = s * w / 2, np.array((0, -h, 0))
    p, q = np.array(p), np.array(q)
    if prism:
        poly([p - a, q - a, q + b, p + b], col, -s + b, smooth=True); poly([p + a, q + a, q + b, p + b], col, s + b, smooth=True)
        if end: poly([q - a, q + a, q + b], endcol or col, d)
        return
    poly([p - a, q - a, q - a + b, p - a + b], col, -s); poly([p + a, q + a, q + a + b, p + a + b], col, s)
    if under: poly([p - a + b, q - a + b, q + a + b, p + a + b], col, b)
    if end: poly([q - a, q + a, q + a + b, q - a + b], endcol or col, d)


def column(F, u, v, y0, y1, r, n=12, seen=None):
    """Lacquered shaft with a painted collar under the beam. seen: only the half facing these directions."""
    h = y1 - y0
    for a, b, c in ((0, .82, RED), (.82, .84, CREAM), (.84, .93, GREEN), (.93, 1, BLUE)):
        ra, rb = (r * (1 - .1 * t) for t in (a, b))
        for i in range(n):
            t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            c0, s0 = math.cos((t0 + t1) / 2), math.sin((t0 + t1) / 2)
            if seen and all(c0 * a_ + s0 * b_ < -.2 for a_, b_ in seen): continue
            m = F.d(c0, s0)
            poly([F.p(u + ra * math.cos(t0), y0 + h * a, v + ra * math.sin(t0)), F.p(u + ra * math.cos(t1), y0 + h * a, v + ra * math.sin(t1)),
                  F.p(u + rb * math.cos(t1), y0 + h * b, v + rb * math.sin(t1)), F.p(u + rb * math.cos(t0), y0 + h * b, v + rb * math.sin(t0))],
                 c, m, smooth=True)


def lathe(x, z, prof, n, col, rot=0., smooth=False, acc=None, cap=True):
    """prof: (radius, y[, colour]) from the bottom up."""
    pt = lambda r, y, i: (x + r * math.cos(rot + 2 * math.pi * i / n), y, z + r * math.sin(rot + 2 * math.pi * i / n))
    for a, b in zip(prof, prof[1:]):
        c = b[2] if len(b) > 2 else col
        dr, dy = b[0] - a[0], b[1] - a[1]
        for i in range(n):
            m = rot + 2 * math.pi * (i + .5) / n
            hint = (math.cos(m) * dy, -dr, math.sin(m) * dy)
            q = [pt(a[0], a[1], i), pt(a[0], a[1], i + 1), pt(b[0], b[1], i + 1), pt(b[0], b[1], i)]
            if b[0] < 1e-4: q = q[:3]
            if a[0] < 1e-4: q = q[1:]
            poly(q, c, hint, smooth=smooth, acc=acc)
    if cap and prof[-1][0] > 1e-3:
        poly([pt(prof[-1][0], prof[-1][1], i) for i in range(n)], col, (0, 1, 0), acc=acc)


def blob(c, r, col, n=8, m=4, acc=None):
    pr = [(math.cos(-math.pi / 2 + math.pi * j / m), math.sin(-math.pi / 2 + math.pi * j / m)) for j in range(m + 1)]
    pt = lambda j, i: (c[0] + r[0] * pr[j][0] * math.cos(2 * math.pi * i / n), c[1] + r[1] * pr[j][1], c[2] + r[2] * pr[j][0] * math.sin(2 * math.pi * i / n))
    for j in range(m):
        for i in range(n):
            q = [pt(j, i), pt(j, i + 1), pt(j + 1, i + 1), pt(j + 1, i)]
            if j == 0: q = q[1:]
            if j == m - 1: q = q[:3]
            poly(q, col, np.subtract(np.mean(q, axis=0), c) / np.array(r) ** 2, smooth=True, acc=acc)


# ── bracket sets ─────────────────────────────────────────────────────────────
def bracket_set(F, u, v, out, y0, tiers, step, dy, rich=True, w=.17, ends=True):
    f = Face(F, (u, v), (out[1], -out[0]), out)
    for i in range(tiers):
        r, y = (i + 1) * step, y0 + i * dy
        c, cd = ((GREEN, GREEN_D) if i % 2 else (BLUE, 0x23364f))
        prof = [(0, y), (r - .1, y), (r + .24, y + .15), (r + .05, y + .2), (0, y + .2)]
        for s in (-w / 2, w / 2):
            poly([f.p(s, b, a) for a, b in prof], cd if i % 2 else GREEN_D, f.d(s, 0))
        poly([f.p(-w / 2, y, 0), f.p(w / 2, y, 0), f.p(w / 2, y, r - .1), f.p(-w / 2, y, r - .1)], RED_D, (0, -1, 0))
        poly([f.p(-w / 2, y, r - .1), f.p(w / 2, y, r - .1), f.p(w / 2, y + .15, r + .24), f.p(-w / 2, y + .15, r + .24)], CREAM if i % 2 else c, np.add(f.d(0, 1), (0, -1, 0)))
        a = .36 + .1 * (i % 2)
        f.box(-a, a, y + dy * .45, y + dy * .84, r - .07, r + .07, c, 'flrb' if ends else 'fb', dark=RED_D)
        if rich:
            for s in (-a + .06, a - .06):
                f.box(s - .08, s + .08, y + dy * .84, y + dy * 1.12, r - .09, r + .09, OCHRE if i % 2 else 0x8f4432, 'fb')


# ── hipped and gabled roof ───────────────────────────────────────────────────
def paljak(F, W, D, ye, yr, dh, lift, reach, bow, purlin, spacing, ridge_h, hip_h, nd=4, nupper=4, double=True):
    """W x D eave outline, hips at 45 degrees in plan up to dh from the eave, then a gable.
    Tile columns run straight down each slope (texture mapped in metres), purlin: (half u, half v, y)."""
    hw, hd, H = W / 2, D / 2, yr - ye
    xg, zg = hw - dh, hd - dh
    prof = lambda d: ye + H * (.56 * d / hd + .44 * (d / hd) ** 2)

    def pt(long, sg, a, d):
        c = (hw if long else hd) - abs(a); k = max(0., 1 - d / dh)
        y = prof(d) + lift * max(0., 1 - c / reach) ** 2.3 * k ** 1.3
        off = (hd if long else hw) - d - bow * min(1., max(0., (c - d) / reach)) * k
        return (a, y, sg * off) if long else (sg * off, y, -sg * a)

    def cols(half, inner):
        o = [half - (half - inner) * i / 5 for i in range(5)]
        m = max(2, round(inner * 2 / 4.5))
        return [-q for q in o] + [-inner + 2 * inner * i / m for i in range(m + 1)] + o[::-1]
    S = 1.35
    tint = 0x868b90
    for long in (True, False):
        half, inner, ph, po = (hw, xg, purlin[0], purlin[1]) if long else (hd, zg, purlin[1], purlin[0])
        us = cols(half, inner)
        for sg in (1, -1):
            wp = lambda q: F.p(*q)
            out = F.d(0, sg) if long else F.d(sg, 0)
            hint = (out[0], 2., out[2])
            for a, b in zip(us, us[1:]):
                da, db = min(dh, half - abs(a)), min(dh, half - abs(b))
                for j in range(nd):
                    c = [(a, da * j / nd), (b, db * j / nd), (b, db * (j + 1) / nd), (a, da * (j + 1) / nd)]
                    if da < 1e-6 and j == 0: c = [c[0], c[1], c[2]]
                    elif da < 1e-6: c = [c[0], c[1], c[2]]
                    elif db < 1e-6: c = [c[0], c[1], c[3]]
                    G.poly([wp(pt(long, sg, *k)) for k in c], tint, [(k[0] / S, k[1] * 1.06 / S) for k in c], hint, True)
                # tile ends, red batten and the closing strip behind them
                e0, e1 = pt(long, sg, a, 0), pt(long, sg, b, 0)
                dn = lambda q, y: (q[0], q[1] - y, q[2])
                A.poly([wp(q) for q in (dn(e0, .27), dn(e1, .27), dn(e1, -.02), dn(e0, -.02))], 0xd8d8d6,
                       [gp.uvr('tileend', a / 5.4, 0), gp.uvr('tileend', b / 5.4, 0), gp.uvr('tileend', b / 5.4, 1), gp.uvr('tileend', a / 5.4, 1)], out)
                i0, i1 = line(pt, purlin, long, sg, a, ph, po), line(pt, purlin, long, sg, b, ph, po)
                poly([wp(q) for q in (dn(e0, .27), dn(e1, .27), i1[1], i0[1])], RED_D, (0, -1, 0))
                poly([wp(q) for q in (i0[1], i1[1], i1[0], i0[0])], 0x7c5a43, (0, -1, 0))
                for s, w, h, c in ((.99, .12, .13, RED), (.67, .12, .1, RED)):
                    if s < .9 and not double: continue
                    m0, m1 = (tuple(np.add(np.multiply(i[0], 1 - s), np.multiply(i[1], s))) for i in (i0, i1))
                    if math.dist(m0, m1) > .02: bar(wp(m0), wp(m1), w, h, c, end=False)
            n = max(4, round(2 * half / spacing))
            for i in range(n):
                a = -half + 2 * half * (i + .5) / n
                p, q = line(pt, purlin, long, sg, a, ph, po)
                at = lambda s: F.p(*(np.add(np.multiply(p, 1 - s), np.multiply(q, s))))
                if double:
                    bar(at(0), at(.66), .17, .17, 0x477a66, prism=True, end=False)
                    bar(at(.62), at(.97), .11, .12, 0x477a66, end=False)
                else:
                    bar(at(0), at(.97), .16, .16, 0x477a66, prism=True, end=False)
    # upper slopes, over the gables
    for sg in (1, -1):
        m = max(2, round(xg * 2 / 5))
        for i in range(m):
            for j in range(nupper):
                c = [(-xg + 2 * xg * (i + e) / m, dh + (hd - dh) * (j + f) / nupper) for e, f in ((0, 0), (1, 0), (1, 1), (0, 1))]
                G.poly([F.p(u, prof(d), sg * (hd - d)) for u, d in c], tint, [(u / S, d * 1.06 / S) for u, d in c],
                       np.add(F.d(0, sg), (0, 1, 0)), True)
    back = .75
    for sg in (1, -1):
        # low slope carried in under the gable, plank wall, barge boards
        G.poly([F.p(sg * xg, prof(dh), -zg), F.p(sg * xg, prof(dh), zg), F.p(sg * (xg - back), prof(dh) + .12, zg), F.p(sg * (xg - back), prof(dh) + .12, -zg)],
               tint, [(0, 0), (2 * zg / S, 0), (2 * zg / S, back / S), (0, back / S)], (0, 1, 0))
        for j in range(nupper):
            d0, d1 = (dh + (hd - dh) * (j + e) / nupper for e in (0, 1))
            z0, z1, y0, y1 = hd - d0, hd - d1, prof(d0) - .12, prof(d1) - .12
            w = [F.p(sg * (xg - back), y0, -z0), F.p(sg * (xg - back), y0, z0), F.p(sg * (xg - back), y1, z1), F.p(sg * (xg - back), y1, -z1)]
            uv = [gp.uvr('gable', z / 3.4, .5 + .1 * e) for z, e in ((-z0, 0), (z0, 0), (z1, 1), (-z1, 1))]
            if z1 < 1e-6: w, uv = w[:3], uv[:3]
            A.poly(w, 0xffffff, uv, F.d(sg, 0))
            for sv in (1, -1):
                q = lambda u, y, z: F.p(sg * u, y, sv * z)
                b = .46
                poly([q(xg - .06, y0 - b, z0), q(xg - .06, y1 - b, z1), q(xg - .06, y1 + .08, z1), q(xg - .06, y0 + .08, z0)], RED, F.d(sg, 0))
                poly([q(xg - .18, y0 - b, z0), q(xg - .18, y1 - b, z1), q(xg - .18, y1 + .08, z1), q(xg - .18, y0 + .08, z0)], RED_D, F.d(-sg, 0))
                poly([q(xg - .18, y0 - b, z0), q(xg - .18, y1 - b, z1), q(xg - .06, y1 - b, z1), q(xg - .06, y0 - b, z0)], CREAM, (0, -1, 0))
        g = Face(F, (sg * (xg - .04), 0), (0, -sg), (sg, 0))          # pendant where the boards meet
        s = min(1., H / 6)
        poly([g.p(a * s, yr - .15 + b * s, 0) for a, b in ((-.3, 0), (-.42, -.5), (0, -1.1), (.42, -.5), (.3, 0))], GREEN, g.d(0, 1))
        poly([g.p(a * s, yr - .15 + b * s, .02) for a, b in ((-.2, -.15), (-.24, -.5), (0, -.85), (.24, -.5), (.2, -.15))], OCHRE, g.d(0, 1))
    # ridges
    for su in (1, -1):
        for sv in (1, -1):
            hip = [(su * (hw - d), pt(True, 1, hw - d, d)[1], sv * (hd - d)) for d in (dh * j / 6 for j in range(7))]
            ridge(F, hip, .2, hip_h, end=True)
            ridge(F, [(su * (xg - .16), prof(d), sv * (hd - d)) for d in (dh - .15 + (hd - dh + .15) * j / 4 for j in range(5))], .2, hip_h, end=True)
            # corner beam under the hip
            e, i = pt(True, 1, hw, 0), (purlin[0] - .3, purlin[2] - .04, purlin[1] - .3)
            bar(F.p(su * i[0], i[1], sv * i[2]), F.p(su * (hw - .25), e[1] - .36, sv * (hd - .25)), .26, .32, GREEN, endcol=CREAM)
    ridge(F, [(-xg, yr - .1, 0), (0, yr - .1, 0), (xg, yr - .1, 0)], .3, ridge_h + .1)
    k = ridge_h / .95                                                     # ridge end ornaments
    lv = [(-.1, -.5, .3), (.55, -.62, .34), (1.0, -.5, .42), (1.3, -.2, .5), (1.5, .12, .46), (1.62, .3, .36)]
    for su in (1, -1):
        f = Face(F, (su * (xg - .12), 0), (su, 0), (0, 1))
        for (y0, a0, b0), (y1, a1, b1) in zip(lv, lv[1:]):
            t0, t1 = (.34 * (1 - .35 * max(0, y)) * k for y in (y0, y1))
            Q = lambda s, y, o: f.p(s * k, yr + y * k, o)
            for o in (1, -1): poly([Q(a0, y0, o * t0), Q(b0, y0, o * t0), Q(b1, y1, o * t1), Q(a1, y1, o * t1)], RIDGE_B, f.d(0, o))
            poly([Q(b0, y0, -t0), Q(b0, y0, t0), Q(b1, y1, t1), Q(b1, y1, -t1)], RIDGE_A, f.d(1, 0))
            poly([Q(a0, y0, -t0), Q(a0, y0, t0), Q(a1, y1, t1), Q(a1, y1, -t1)], RIDGE_A, np.add(f.d(-1, 0), (0, .3, 0)))
        poly([Q(a1, y1, -t1), Q(b1, y1, -t1), Q(b1, y1, t1), Q(a1, y1, t1)], RIDGE_CAP, (0, 1, 0))
    return xg


def line(pt, purlin, long, sg, a, ph, po):
    """Underside of the eave over position a: (at the purlin, near the edge). Fans out at the corners."""
    e = pt(long, sg, a, .2 if (abs(a) < 1e9) else 0)
    i = max(-ph, min(ph, a))
    p = (i, purlin[2], sg * po) if long else (sg * po, purlin[2], -sg * i)
    k = .14 / max(.5, math.dist(p, e)) * min(1., abs(a) / ph) ** 8        # corners stay inside the hip line
    q = np.add(np.multiply(e, 1 - k), np.multiply(p, k))
    return p, (q[0], q[1] - .36, q[2])


def ridge(F, path, hw, h, end=False):
    """Stacked ridge tiles: two dark courses, one thin mortar seam, rounded cap."""
    pts = [np.array(F.p(*p)) for p in path]
    for i, (p, q) in enumerate(zip(pts, pts[1:])):
        d = q - p; s = np.cross(d, (0, 1, 0)); s = s / np.linalg.norm(s); up = np.array((0, 1, 0))
        for sg in (1, -1):
            for a, b, c in ((-.12 / h, .42, RIDGE_A), (.42, .5, RIDGE_LIME), (.5, .84, RIDGE_B)):
                poly([p + s * sg * hw + up * h * a, q + s * sg * hw + up * h * a, q + s * sg * hw + up * h * b, p + s * sg * hw + up * h * b], c, s * sg)
            poly([p + s * sg * hw * 1.1 + up * h * .84, q + s * sg * hw * 1.1 + up * h * .84, q + up * h * 1.04, p + up * h * 1.04], RIDGE_CAP, s * sg + up, smooth=True)
        if end and i == 0:                                              # upright end tile
            o = -d / np.linalg.norm(d) * .04
            poly([p + o + s * hw * 1.25 - up * .1, p + o - s * hw * 1.25 - up * .1, p + o - s * hw * 1.4 + up * h, p + o + up * h * 1.45, p + o + s * hw * 1.4 + up * h], RIDGE_B, -d)


# ── painted sheet ────────────────────────────────────────────────────────────
def cjk(size):
    for f in ('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSerifCJK-Bold.ttc',
              '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    raise SystemExit('a CJK font is needed for the name board')


def plaque(w, h, text, size):
    """Dark board, pale brush-weight characters read from right to left, painted frame."""
    im = Image.new('RGB', (w, h), (52, 74, 66)); d = ImageDraw.Draw(im); b = h // 11
    d.rectangle([b // 3, b // 3, w - b // 3, h - b // 3], fill=(136, 62, 44))
    for i in range(0, w, b * 3): d.ellipse([i, 0, i + b, b], fill=(196, 158, 84)); d.ellipse([i, h - b, i + b, h], fill=(196, 158, 84))
    d.rectangle([b, b, w - b, h - b], fill=(188, 150, 78)); d.rectangle([b * 1.35, b * 1.35, w - b * 1.35, h - b * 1.35], fill=(27, 26, 25))
    m = Image.new('L', (w, h)); t = ImageDraw.Draw(m); f = cjk(size); n = len(text); inner = w - b * 4
    for i, ch in enumerate(text): t.text((b * 2 + inner * (n - i - .5) / n, h * .5), ch, font=f, fill=255, anchor='mm', stroke_width=max(1, size // 45))
    im.paste((226, 206, 158), (0, 0), m)
    return im


def rosette(d, x, y, r, c, core=(216, 176, 84), n=6, rot=0.):
    for i in range(n):
        a = rot + 2 * math.pi * i / n; px, py = x + math.cos(a) * r * .55, y + math.sin(a) * r * .55
        d.ellipse([px - r * .5, py - r * .5, px + r * .5, py + r * .5], fill=c, outline=(66, 32, 24))
    d.ellipse([x - r * .3, y - r * .3, x + r * .3, y + r * .3], fill=core)


PAPER = (222, 203, 160)
PINKS = [(178, 70, 58), (196, 118, 104), (72, 100, 142), (204, 168, 92), (214, 196, 168)]


def lattice(w, h, kind):
    im = Image.new('RGB', (w, h), PAPER); d = ImageDraw.Draw(im)
    cx, cy = w / 4, w / 4 * .866 * 1.155
    bars = (92, 128, 104) if kind != 1 else (150, 72, 52)
    for i in range(-24, 40):                                              # three-way bars
        for k in (1, -1):
            x0 = i * cx
            d.line([x0, 0, x0 + k * h / math.tan(math.radians(60)), h], fill=(60, 44, 32), width=17)
            d.line([x0 - 1, 0, x0 - 1 + k * h / math.tan(math.radians(60)), h], fill=bars, width=11)
    step = cx * math.tan(math.radians(60)) / 2
    for j in range(int(h / step) + 2):
        for i in range(-1, 7):
            x, y = (i + .5 * (j % 2)) * cx, j * step
            if kind == 0: rosette(d, x, y, 27, PINKS[(i * 2 + j) % 5])
            else:
                for a in range(3): 
                    t = a * math.pi / 3; d.ellipse([x + 11 * math.cos(t) - 9, y + 11 * math.sin(t) - 9, x + 11 * math.cos(t) + 9, y + 11 * math.sin(t) + 9], fill=bars, outline=(60, 44, 32))
    if kind:                                                              # a carved flowering stem over the bars
        sway = lambda y: w / 2 + math.sin(y / h * 7 + kind) * w * .17
        pts = [(sway(y), y) for y in range(h, int(h * .05), -8)]
        d.line(pts, fill=(48, 40, 26), width=17); d.line(pts, fill=(84, 118, 74), width=10)
        for k, y in enumerate(range(int(h * .95), int(h * .1), -int(h * .075))):
            sg = 1 if k % 2 else -1; x = sway(y); lx = x + sg * w * .22
            d.line([x, y, lx, y - 26], fill=(84, 118, 74), width=7)
            for q in (0, 26): d.ellipse([lx - 40 + sg * 8, y - 44 + q, lx + 40 + sg * 8, y - 14 + q], fill=(64 + q, 112 + q // 2, 84), outline=(36, 52, 38), width=3)
        for k in range(5):
            y = h * (.12 + .19 * k); x = sway(y) + (w * .1 if k % 2 else -w * .1)
            c = PINKS[(k * 2 + kind) % 5]
            rosette(d, x, y, 58, tuple(int(v * .8) for v in c), n=9, rot=k); rosette(d, x, y, 38, c, n=7)
    return im


def seated(d, x, y, s, robe=(156, 68, 48), halo=(196, 160, 88), skin=(214, 178, 128)):
    """Seated haloed figure, y at the seat."""
    E = lambda a, b, c, e, f: d.ellipse([x + a * s, y + b * s, x + c * s, y + e * s], fill=f, outline=(58, 42, 34), width=2)
    E(-.85, -1.75, .85, .05, (108, 138, 116)); E(-.72, -1.62, .72, -.08, tuple(int(v * .86) for v in halo)); E(-.36, -2.1, .36, -1.36, halo)
    for i in range(7): E(-.95 + i * .27, -.12, -.67 + i * .27, .24, (190, 112, 104) if i % 2 else (206, 158, 140))
    d.polygon([(x - .42 * s, y - 1.12 * s), (x + .42 * s, y - 1.12 * s), (x + .78 * s, y - .06 * s), (x - .78 * s, y - .06 * s)], fill=robe, outline=(58, 34, 28))
    d.polygon([(x - .14 * s, y - 1.14 * s), (x + .2 * s, y - 1.14 * s), (x - .06 * s, y - .5 * s)], fill=skin)
    E(-.21, -1.84, .21, -1.4, (52, 50, 62)); E(-.2, -1.68, .2, -1.12, skin)
    for q in (-.09, .09): d.line([x + (q - .05) * s, y - 1.42 * s, x + (q + .05) * s, y - 1.42 * s], fill=(70, 48, 38), width=max(1, int(s * .03)))
    E(-.24, -.5, .24, -.24, skin)


def tree(d, x, y, s, rng):
    d.line([x, y, x - .1 * s, y - .5 * s, x + .08 * s, y - 1.1 * s], fill=(92, 66, 48), width=max(3, int(s * .1)))
    for _ in range(16):
        a, b, r = x + rng.uniform(-.6, .6) * s, y - rng.uniform(.8, 1.7) * s, s * rng.uniform(.16, .3)
        g = rng.uniform(.8, 1.15); d.ellipse([a - r, b - r * .6, a + r, b + r * .6], fill=tuple(int(v * g) for v in (86, 116, 84)))


def mural(w, h, kind):
    rng = np.random.default_rng(40 + kind)
    t = np.linspace(0, 1, h)[:, None, None]
    im = Image.fromarray(np.uint8(np.broadcast_to(np.array((142, 160, 158)) * (1 - t) + np.array((206, 188, 144)) * t, (h, w, 3)))); d = ImageDraw.Draw(im)
    for k in range(3):                                                    # hills, one range behind the other
        c = [(134, 152, 146), (108, 134, 118), (126, 136, 92)][k]; y0 = h * (.42 + .17 * k)
        ph = rng.uniform(0, 6, 3)
        ys = [y0 - h * (.13 - .03 * k) * (math.sin(x / w * 7 + ph[0]) + .6 * math.sin(x / w * 17 + ph[1])) for x in range(0, w + 8, 8)]
        d.polygon([(0, h)] + [(i * 8, y) for i, y in enumerate(ys)] + [(w, h)], fill=c); d.line([(i * 8, y) for i, y in enumerate(ys)], fill=tuple(int(v * .68) for v in c), width=4)
    for _ in range(5):
        x, y = rng.uniform(0, w), rng.uniform(h * .06, h * .3)
        for q in range(5): d.ellipse([x + q * 26, y - (q % 2) * 12, x + q * 26 + 56, y + 24], fill=(222, 212, 188), outline=(160, 154, 140), width=2)
    robes = [(150, 78, 56), (90, 112, 134), (170, 134, 72), (108, 124, 92)]
    if kind == 0:
        tree(d, w * .5, h * .8, h * .5, rng); seated(d, w * .5, h * .8, h * .27)
        for i in range(4): seated(d, w * (.12 + .24 * i + (.06 if i > 1 else 0)), h * .93, h * .12, robes[i], (178, 160, 120))
    elif kind == 1:
        tree(d, w * .86, h * .85, h * .5, rng); seated(d, w * .28, h * .82, h * .29, (166, 116, 58))
        for i in range(6): seated(d, w * (.5 + .085 * i), h * (.84 + .07 * (i % 2)), h * .13, robes[i % 4], (190, 170, 128))
    elif kind == 2:
        for x in (.14, .86): tree(d, w * x, h * .86, h * .52, rng)
        d.rounded_rectangle([w * .24, h * .62, w * .76, h * .74], 14, fill=(150, 88, 60), outline=(70, 44, 34), width=4)
        d.rounded_rectangle([w * .34, h * .5, w * .74, h * .63], 26, fill=(176, 104, 58), outline=(70, 44, 34), width=3)
        d.ellipse([w * .24, h * .38, w * .4, h * .64], fill=(200, 164, 92)); d.ellipse([w * .28, h * .45, w * .37, h * .6], fill=(214, 178, 128), outline=(70, 44, 34), width=3)
        for i in range(6): seated(d, w * (.2 + .12 * i), h * .95, h * .13, robes[i % 4], (178, 160, 120))
    else:
        d.polygon([(w * .56, h), (w * .64, h * .5), (w * .98, h * .5), (w, h)], fill=(172, 158, 128))
        for y, a in ((.5, .3), (.36, .24)):                               # palace of the departure scene
            d.polygon([(w * (.8 - a * .6), h * y), (w * (.8 + a * .6), h * y), (w * (.8 + a * .4), h * (y - .1)), (w * (.8 - a * .4), h * (y - .1))], fill=(72, 82, 90))
            d.rectangle([w * (.8 - a * .4), h * y, w * (.8 + a * .4), h * (y + .1)], fill=(164, 84, 60))
        tree(d, w * .1, h * .86, h * .45, rng); seated(d, w * .36, h * .84, h * .25, (196, 172, 118))
        seated(d, w * .56, h * .92, h * .14, robes[1], (178, 160, 120))
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)), np.float32)
    grime = np.asarray(Image.fromarray(np.uint8(rng.integers(90, 166, (12, 20)))).resize((w, h), Image.BICUBIC), np.float32)[..., None] / 128
    grey = a.mean(axis=2, keepdims=True)
    im = Image.fromarray(np.uint8(np.clip((a * .84 + grey * .16) * (.9 + .1 * grime), 0, 255))); d = ImageDraw.Draw(im)
    for q, c in ((0, (92, 40, 32)), (9, (206, 190, 150)), (14, (58, 96, 82))): d.rectangle([q, q, w - 1 - q, h - 1 - q], outline=c, width=7)
    return im


def bodhi_wall(w, h, k):
    """Plaster between two bracket sets with a small seated Buddha."""
    im = Image.new('RGB', (w, h), (150, 118, 72)); d = ImageDraw.Draw(im)
    d.rectangle([6, 6, w - 7, h - 7], outline=(62, 96, 80), width=8)
    seated(d, w / 2, h * .82, h * .33, ((148, 62, 46), (78, 100, 126))[k], (204, 172, 104))
    return im


def panel_low(w, h):
    im = Image.new('RGB', (w, h), (118, 58, 42)); d = ImageDraw.Draw(im)
    d.rectangle([10, 10, w - 11, h - 11], fill=(56, 84, 70), outline=(186, 166, 122), width=5)
    for x, r in ((w * .5, 52), (w * .2, 30), (w * .8, 30)): rosette(d, x, h * .5, r, (178, 92, 76), n=8); rosette(d, x, h * .5, r * .55, (206, 160, 132), n=6)
    return im


def relief(w, h, kind):
    """Low relief on pale granite: seated Buddha (0) or a standing guardian (1, 2)."""
    m = Image.new('L', (w, h), 96); d = ImageDraw.Draw(m)
    E = lambda a, b, c, e, f: d.ellipse([w * a, h * b, w * c, h * e], fill=f)
    d.rounded_rectangle([w * .07, h * .05, w * .93, h * .95], 24, fill=70)
    if kind == 0:
        E(.16, .16, .84, .84, 92); E(.32, .1, .68, .42, 112)
        for i in range(6): E(.12 + i * .13, .78, .27 + i * .13, .92, 150)
        d.polygon([(w * .34, h * .38), (w * .66, h * .38), (w * .84, h * .8), (w * .16, h * .8)], fill=178); E(.4, .17, .6, .39, 214); E(.36, .58, .64, .7, 214)
    else:
        E(.28, .06, .72, .36, 104); E(.4, .12, .6, .3, 214)
        d.polygon([(w * .3, h * .3), (w * .7, h * .3), (w * .62, h * .56), (w * .72, h * .86), (w * .28, h * .86), (w * .38, h * .56)], fill=182)
        d.line([w * .24, h * .16, w * .3, h * .9] if kind == 1 else [w * .3, h * .5, w * .78, h * .2], fill=210, width=12)
        d.line([w * .32, h * .36, w * .2, h * .5, w * .36, h * .56], fill=196, width=16); d.line([w * .68, h * .36, w * .82, h * .42, w * .72, h * .26], fill=196, width=16)
        d.line([w * .4, h * .84, w * .38, h * .93], fill=196, width=18); d.line([w * .6, h * .84, w * .64, h * .93], fill=196, width=18)
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(5)), np.float32); gy, gx = np.gradient(a)
    s = np.clip(1 - .055 * (gx + gy) - .12 * (a < 80), .5, 1.3)
    return Image.fromarray(np.uint8(np.clip(np.array((190, 185, 174)) * s[..., None], 0, 255)))


SHEET = 1024
SLOTS = {'lat0': (0, 0, 224, 512), 'lat1': (224, 0, 224, 512), 'lat2': (448, 0, 224, 512),
         'mur0': (672, 0, 352, 210), 'mur1': (672, 210, 352, 210), 'mur2': (672, 420, 352, 210), 'mur3': (672, 630, 352, 210),
         'wall0': (0, 512, 128, 128), 'wall1': (128, 512, 128, 128), 'low': (256, 512, 192, 96), 'tran': (448, 512, 224, 128),
         'board': (0, 640, 448, 176), 'rel0': (0, 816, 128, 208), 'rel1': (128, 816, 128, 208), 'rel2': (256, 816, 128, 208)}


def slot_uv(name, u0=0., u1=1., v0=0., v1=1., slots=None, size=(SHEET, SHEET)):
    x, y, w, h = (slots or SLOTS)[name]; e = 1.5
    X = lambda u: (x + e + (w - 2 * e) * u) / size[0]
    Y = lambda v: 1 - (y + e + (h - 2 * e) * (1 - v)) / size[1]
    return [(X(u0), Y(v0)), (X(u1), Y(v0)), (X(u1), Y(v1)), (X(u0), Y(v1))]


def paint_sheet():
    im = Image.new('RGB', (SHEET, SHEET), (150, 140, 120)); lit = Image.new('RGB', (SHEET, SHEET))
    art = {**{f'lat{k}': lattice(448, 1024, k) for k in range(3)}, **{f'mur{k}': mural(704, 420, k) for k in range(4)},
           'wall0': bodhi_wall(256, 256, 0), 'wall1': bodhi_wall(256, 256, 1), 'low': panel_low(384, 192),
           'tran': lattice(448, 1024, 0).crop((0, 0, 448, 256)), 'board': plaque(896, 352, '大雄殿', 236),
           **{f'rel{k}': relief(256, 416, k) for k in range(3)}}
    for k, a in art.items():
        x, y, w, h = SLOTS[k]; im.paste(a.resize((w, h), Image.LANCZOS), (x, y))
        if k[:3] in ('lat', 'tra'):
            p = np.asarray(a, np.float32); near = np.abs(p - np.array(PAPER)).max(axis=2) < 14
            g = Image.fromarray(np.uint8(p * np.where(near, 1., .16)[..., None])); lit.paste(g.resize((w, h), Image.LANCZOS), (x, y))
        elif k[:3] in ('wal', 'boa'):                                     # wash of the eave lights
            lit.paste(a.resize((w, h), Image.LANCZOS).point(lambda v: int(v * .3)), (x, y))
    return im, lit.resize((512, 512), Image.LANCZOS)


# ── materials and export ─────────────────────────────────────────────────────
def packed(name, im, quality=84):
    path = Path(tempfile.mkdtemp()) / (name + '.jpg'); im.save(path, quality=quality)
    img = bpy.data.images.load(str(path)); img.name = name; img.pack()
    return img


def shared(name):
    img = bpy.data.images.load(str(TEX / (name + '.jpg'))); img.name = name
    return img


def write(path, parts):
    """parts: (mesh name, Acc, material). Shared atlases stay outside as tex/<name>.jpg."""
    total = 0
    for name, acc, mat in parts:
        ob = gp.make_obj(name, acc, mat)
        n = sum(len(p.vertices) - 2 for p in ob.data.polygons); total += n
        print(f'  {name}: {n} triangles')
    print('  total', total)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True, export_apply=True, export_normals=True,
                              export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_image_format='JPEG', export_image_quality=84, export_animations=False)
    buf = Path(path).read_bytes(); n = struct.unpack_from('<I', buf, 12)[0]
    doc, blob_ = json.loads(buf[20:20 + n]), buf[28 + n:]
    drop = {i['bufferView'] for i in doc['images'] if i['name'].startswith('palace-')}
    keep, out, remap = [], b'', {}
    for i, v in enumerate(doc['bufferViews']):
        if i in drop: continue
        o = v.get('byteOffset', 0); remap[i] = len(keep)
        keep.append({**v, 'byteOffset': len(out)}); out += blob_[o:o + v['byteLength']]; out += b'\0' * (-len(out) % 4)
    for i in doc['images']:
        if i['bufferView'] in drop: i['uri'] = 'tex/' + i['name'] + '.jpg'; del i['bufferView']
        else: i['bufferView'] = remap[i['bufferView']]
    for a in doc['accessors']: a['bufferView'] = remap[a['bufferView']]
    doc['bufferViews'], doc['buffers'] = keep, [{'byteLength': len(out)}]
    js = json.dumps(doc, ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
    Path(path).write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + out)
    link = Path(path).parent / 'tex'
    if not link.exists(): link.symlink_to(TEX)


# ── the hall ─────────────────────────────────────────────────────────────────
HF = gp.Frame(2.4, -2.3, 0.)
US = [-14.7, -11.0, -6.9, -2.4, 2.4, 6.9, 11.0, 14.7]
VS = [-8.7, -4.35, 0., 4.35, 8.7]
FLOOR = 1.95
BEAM = 6.3


def plinth():
    hu, hv = 16.2, 10.9
    for f, h in ring_faces(HF, hu, hv):
        for j in range(3): f.quad(-h, h, -3.5 + j * 1.16, -3.5 + (j + 1) * 1.16, -.12, STONE_D, 'ashlar', h / 2.4)
        f.box(-h, h, -.02, .3, -.12, .0, STONE, 'ft', 'white')
        f.quad(-h + .1, h - .1, .3, 1.68, -.14, STONE, 'ashlar', h / 2.6)
        n = max(2, round(h / 2.2))                                        # posts between the panels
        for i in range(2 * n + 1):
            s = -h + .3 + (2 * h - .6) * i / (2 * n); f.box(s - .16, s + .16, .3, 1.68, -.14, -.06, STONE_T, 'flr')
        f.box(-h, h, 1.68, FLOOR, -.12, 0, STONE_T, 'fb')
    for j in range(8):                                                    # floor slabs
        a, b = -hv + 2 * hv * j / 8, -hv + 2 * hv * (j + 1) / 8
        poly([HF.p(-hu, FLOOR, b), HF.p(hu, FLOOR, b), HF.p(hu, FLOOR, a), HF.p(-hu, FLOOR, a)], STONE_T, (0, 1, 0), 'ashlar', 8)
    f = Face(HF, (0, hv), (1, 0), (0, 1))
    n, run = 6, 2.64
    for c, w in ((0, 3.6), (-10.6, 1.9), (10.6, 1.9)):
        for i in range(n):
            y1 = FLOOR - i * (FLOOR - .16) / n - .002; y0 = y1 - (FLOOR - .16) / n; o = run * i / n
            f.box(c - w, c + w, y0, y1, 0, o + run / n, STONE if i % 2 else STONE_T, 'f')
            poly([f.p(c - w, y1, o), f.p(c + w, y1, o), f.p(c + w, y1, o + run / n), f.p(c - w, y1, o + run / n)], STONE_T, (0, 1, 0))
        for sg in (1, -1):                                                # cheek stones with a rounded foot
            a, b = c + sg * w, c + sg * (w + .5)
            pr = [(0, .1), (run + .32, .1), (run + .4, .4), (run + .28, .68), (run + .0, .74), (run - .35, .72), (.35, FLOOR + .16), (0, FLOOR + .16)]
            for s, m in ((a, -sg), (b, sg)): 
                for k in range(1, 7): poly([f.p(s, pr[0][1], 0), f.p(s, pr[k][1], pr[k][0]), f.p(s, pr[k + 1][1], pr[k + 1][0])], STONE, f.d(m, 0))
            for (o0, y0), (o1, y1) in zip(pr[1:], pr[2:]):
                poly([f.p(a, y0, o0), f.p(b, y0, o0), f.p(b, y1, o1), f.p(a, y1, o1)], STONE_T, np.add(f.d(0, y1 - y0), (0, o0 - o1, 0)))
    for u, o in ((-5.0, -.75), (5.0, -.75), (-15.2, -.75), (15.2, -.75)): haetae(HF.p(u, FLOOR, hv + o))


def haetae(c):
    """Seated guardian beast looking at the court, on a small block."""
    x, y, z = c; k = 0x9d988e
    f = Face(gp.Frame(x, z, 0), (0, 0), (1, 0), (0, 1))
    f.box(-.32, .32, y, y + .28, -.48, .48, STONE_T, 'fklrt')
    blob((x, y + .62, z - .14), (.25, .38, .34), k, 7); blob((x, y + .86, z + .1), (.2, .3, .2), k, 6)
    blob((x, y + 1.17, z + .12), (.33, .3, .2), 0x89847b, 7, 3); blob((x, y + 1.18, z + .26), (.24, .23, .22), k, 7)
    blob((x, y + 1.08, z + .46), (.18, .11, .1), 0xaaa59a, 6, 3)
    for s in (-.13, .13): f.box(s - .065, s + .065, y + .28, y + .8, .16, .32, k, 'flr')


def door_bay(f, s0, s1, leaves, transom=True):
    """Folding leaves with flower lattice over a painted low panel, all set between real frames."""
    y0, yh, yt = FLOOR + .3, 5.38, BEAM - .28
    f.box(s0, s1, FLOOR, y0, -.14, .14, RED_D, 'ft')
    f.box(s0, s1, yh, yh + .2, -.14, .12, RED, 'ftb', dark=RED_D)
    f.box(s0, s1, yt, BEAM, -.14, .12, RED, 'fb', dark=RED_D)
    for a, b in ((s0, s0 + .13), (s1 - .13, s1)): f.box(a, b, y0, yt, -.14, .1, RED, 'flr')
    a, b = s0 + .13, s1 - .13; w = (b - a) / leaves
    back, front = -.1, .0
    for i in range(leaves + 1):
        s = a + w * i; e = .095 if 0 < i < leaves else .06
        f.box(s - e, s + e, y0, yh, back, front, WOOD, 'flr', dark=RED_D)
        if 0 < i < leaves: f.box(s - .008, s + .008, y0, yh, back, front + .003, 0x2a1712, 'f')
        if i % 2 and leaves > 2:                                          # ring pulls
            for g in (-.05, .05): f.box(s + g - .018, s + g + .018, y0 + 1.02, y0 + 1.16, front, front + .03, 0x2c2b29, 'fb')
    ys = [(y0, y0 + .1), (y0 + .66, y0 + .78), (yh - .1, yh)]
    for p, q in ys: f.box(a, b, p, q, back, front - .012, WOOD, 'ftb', dark=RED_D)
    for i in range(leaves):
        c, e = a + w * i + .06, a + w * (i + 1) - .06
        f.quad(c, e, y0 + .1, y0 + .66, back + .03, 0xffffff, uvs=slot_uv('low'), acc=P)
        k = (i if i < leaves / 2 else leaves - 1 - i) % 3
        flip = i >= leaves / 2
        f.quad(c, e, y0 + .78, yh - .1, back + .035, 0xffffff, uvs=slot_uv(f'lat{(k + 1) % 3}', 1. if flip else 0., 0. if flip else 1.), acc=P)
    if transom:
        m = max(2, round((s1 - s0) / 1.1)); w = (b - a) / m
        for i in range(m):
            f.quad(a + w * i, a + w * (i + 1), yh + .2, yt, -.08, 0xffffff, uvs=slot_uv('tran'), acc=P)
            if i: f.box(a + w * i - .05, a + w * i + .05, yh + .2, yt, -.1, .06, RED, 'flr')


def wall_bay(f, s0, s1, scene):
    """Boarded foot, plaster, and a framed mural under the beam."""
    ys = (FLOOR, FLOOR + .3, FLOOR + 1.5, FLOOR + 1.72, BEAM - .26, BEAM)
    f.box(s0, s1, ys[0], ys[1], -.14, .14, RED_D, 'ft')
    f.quad(s0, s1, ys[1], ys[2], -.06, PLASTER, 'plaster', 1)
    f.box(s0, s1, ys[2], ys[3], -.14, .12, RED, 'ftb', dark=RED_D)
    f.box(s0, s1, ys[4], ys[5], -.14, .12, RED, 'fb', dark=RED_D)
    for a, b in ((s0, s0 + .14), (s1 - .14, s1)): f.box(a, b, ys[1], ys[4], -.14, .1, RED, 'flr')
    m = (s0 + s1) / 2; f.box(m - .08, m + .08, ys[1], ys[2], -.1, .06, RED, 'flr')
    f.quad(s0 + .14, s1 - .14, ys[3], ys[4], -.07, 0xffffff, uvs=slot_uv(f'mur{scene % 4}'), acc=P)


def hall():
    F = HF; plinth()
    r = .33
    for i, u in enumerate(US):
        for j, v in enumerate(VS):
            if 0 < i < 7 and 0 < j < 4: continue
            x, _, z = F.p(u, 0, v)
            lathe(x, z, [(.6, FLOOR), (.58, FLOOR + .16), (.42, FLOOR + .3)], 9, STONE_T, cap=False)
            column(F, u, v, FLOOR + .28, BEAM + .1, r, seen=[q for q, on in (((1, 0), i == 7), ((-1, 0), i == 0), ((0, 1), j == 4), ((0, -1), j == 0)) if on])
    hu, hv = US[-1], VS[-1]
    for side, (f, h) in enumerate(ring_faces(F, hu, hv)):
        xs = US if side % 2 == 0 else VS
        for i, (a, b) in enumerate(zip(xs, xs[1:])):
            s0, s1 = a + r * .86, b - r * .86
            if side == 0: door_bay(f, s0, s1, 6 if i == 3 else 4)
            elif (side == 1 and i == 0) or (side == 3 and i == 3): door_bay(f, s0, s1, 4)
            else: wall_bay(f, s0, s1, i + side)
            # lintel with the painted pattern once per bay, gilt fillets above and below
            f.box(a, b, BEAM, BEAM + .52, -.1, .14, 0xf2e2c4, 'f', 'band'); f.box(a, b, BEAM, BEAM + .001, -.1, .14, GREEN_D, 'b')
        for s0, s1 in ((-h - .16, -h), (h, h + .16)): f.box(s0, s1, BEAM, BEAM + .52, -.1, .15, GREEN, 'flrb')
        f.box(-h - .3, h + .3, BEAM + .52, BEAM + .58, -.3, .3, GOLD, 'fb')
        f.box(-h - .34, h + .34, BEAM + .58, BEAM + .8, -.3, .34, GREEN, 'ftb', dark=RED_D)
        f.box(-h - .34, h + .34, BEAM + .66, BEAM + .72, .3, .345, 0xa65440, 'f')
    y0, n, step, dy = BEAM + .8, 5, .31, .36
    top = y0 + n * dy + .02
    for side, (f, h) in enumerate(ring_faces(F, hu, hv)):
        xs = US if side % 2 == 0 else VS; at = []
        for a, b in zip(xs, xs[1:]):
            m = 4 if b - a > 4.6 else 3
            at += [a + (b - a) * k / m for k in range(m)]
        at.append(xs[-1])
        for i, s in enumerate(at):
            c = f.o[0] + f.t[0] * s, f.o[1] + f.t[1] * s
            bracket_set(F, *c, f.n, y0, n, step, dy, rich=side == 0, ends=side != 2)
            if i + 1 < len(at):                                           # painted plaster between two sets
                f.quad(s + .1, at[i + 1] - .1, y0, y0 + 1.25, .02, 0xffffff, uvs=slot_uv(f'wall{i % 2}'), acc=P)
        f.quad(-h, h, y0, top + .1, .0, GREEN_D)
        o = n * step
        f.box(-h - o - .1, h + o + .1, top - .12, top + .12, o - .1, o + .1, GREEN, 'fb', dark=RED_D)
        poly([f.p(-h, top + .1, 0), f.p(h, top + .1, 0), f.p(h + o, top + .1, o), f.p(-h - o, top + .1, o)], 0x36584c, (0, -1, 0))
        q = math.sqrt(.5)                                                 # corner set
        bracket_set(F, f.o[0] + f.t[0] * h, f.o[1] + f.t[1] * h, ((f.n[0] + f.t[0]) * q, (f.n[1] + f.t[1]) * q), y0, n, step * 1.42, dy, rich=False, w=.2)
    paljak(F, 36.2, 24.4, 8.85, 15.95, 7.3, 1.45, 10., .45, (hu + n * step + .1, hv + n * step + .1, top + .13), .62, .95, .52)
    # name board leaning out in front of the middle brackets
    f = Face(F, (0, hv), (1, 0), (0, 1)); a, y, h, o, lean = 1.95, 7.0, 1.5, 1.25, .62
    q = [f.p(-a, y, o), f.p(a, y, o), f.p(a, y + h, o + lean), f.p(-a, y + h, o + lean)]; k = np.array(f.d(0, -.14))
    P.poly(q, 0xffffff, slot_uv('board'), f.d(0, 1))
    for i in range(4):
        m = np.subtract(np.add(q[i], q[(i + 1) % 4]), np.add(q[0], q[2])); poly([q[i], q[(i + 1) % 4], q[(i + 1) % 4] + k, q[i] + k], RED_D, m)
    poly([p + k for p in q], WOOD, f.d(0, -1))


# ── court, pagoda, lanterns ──────────────────────────────────────────────────
def octagon(x, z, r0, y0, r1, y1, col, cap=None):
    lathe(x, z, [(r0, y0), (r1, y1)], 8, col, math.pi / 8, cap=False)
    if cap is not None: lathe(x, z, [(r1, y1), (cap, y1 + .001)], 8, STONE_T, math.pi / 8, cap=False)


def pagoda(x=2.4, z=17.6):
    K = 1 / math.cos(math.pi / 8)                                         # given radii are to the flats
    y = .16
    for r, h in ((3.2, .3), (2.8, .3)): octagon(x, z, r * K, y, r * K, y + h, STONE, (r - .55) * K); y += h
    pale, warm = 0xb4aea2, 0xa19a8d
    base = y; octagon(x, z, 2.2 * K, y, 2.2 * K, y + .2, warm); octagon(x, z, 2.05 * K, y + .2, 2.05 * K, y + 1.3, pale); y += 1.3
    lathe(x, z, [(2.05 * K, y), (2.4 * K, y + .14), (2.4 * K, y + .3), (2.0 * K, y + .4)], 8, pale, math.pi / 8, cap=False)
    lathe(x, z, [(2.0 * K, y + .4), (1.55 * K, y + .42)], 8, pale, math.pi / 8, cap=False)
    y2 = y + .42; octagon(x, z, 1.55 * K, y2, 1.55 * K, y2 + .34, warm)
    y = y2 + .34
    for i in range(16):                                                   # lotus petals under the body
        a = 2 * math.pi * (i + .5) / 16; blob((x + 1.58 * math.cos(a), y + .12, z + 1.58 * math.sin(a)), (.32, .16, .32), pale, 6, 2)
    lathe(x, z, [(1.55 * K, y), (1.98 * K, y + .16), (1.98 * K, y + .3), (1.5 * K, y + .32)], 8, pale, math.pi / 8, cap=False); y += .32
    first = y
    k = math.tan(math.pi / 8)

    def reliefs(r, y0, y1, names, fit):
        for i in range(8):
            a = math.pi / 4 * i; n = (math.cos(a), math.sin(a)); t = (n[1], -n[0]); w = r * k * fit
            c = lambda s, yy: (x + n[0] * (r + .012) + t[0] * s, yy, z + n[1] * (r + .012) + t[1] * s)
            P.poly([c(-w, y0), c(w, y0), c(w, y1), c(-w, y1)], 0xffffff, slot_uv(names[i % len(names)]), (n[0], 0, n[1]))
    reliefs(2.05, base + .22, base + 1.28, ('rel1', 'rel2'), .62)
    reliefs(1.3, first + .05, first + 1.12, ('rel0',), .8)
    tops = 13.15
    hs = [1.6] + [1.12 - .055 * i for i in range(9)]; s = (tops - first) / sum(hs)
    body = [1.3 - .078 * i for i in range(11)]
    for i in range(10):
        h = hs[i] * s; r = body[i]; e = r + .56 - .022 * i; hb = h * (.72 if i == 0 else .56); hr = h - hb
        octagon(x, z, r * K, y, (r - .03) * K, y + hb, pale)
        for j in range(8):                                                # corner posts
            a = math.pi / 8 + math.pi / 4 * j; q = r * K - .03
            if i < 4: lathe(x + q * math.cos(a), z + q * math.sin(a), [(.085 - .01 * i, y), (.075 - .01 * i, y + hb)], 5, 0xbfb9ac, cap=False)
        up, yb = .13 - .006 * i, y + hb
        rim = lambda rr, yy, m, lift=0.: (x + (rr * K if m % 2 == 0 else rr) * math.cos(math.pi / 8 * (m + 1)), yy + (lift if m % 2 == 0 else 0), z + (rr * K if m % 2 == 0 else rr) * math.sin(math.pi / 8 * (m + 1)))
        nx = body[i + 1] + .02
        bands = [((r - .03, yb, 0), (r + .22, yb + .1, 0), warm), ((r + .22, yb + .1, 0), (e, yb + .14, up), warm),
                 ((e, yb + .14, up), (e, yb + .26, up * 1.2), STONE_T), ((e, yb + .26, up * 1.2), (nx, y + h, 0), pale)]
        for (r0, a0, l0), (r1, a1, l1), c in bands:
            for m in range(16):
                t = math.pi / 8 * (m + 1.5); d = (math.cos(t) * (a1 - a0), r0 - r1, math.sin(t) * (a1 - a0))
                poly([rim(r0, a0, m, l0), rim(r0, a0, m + 1, l0), rim(r1, a1, m + 1, l1), rim(r1, a1, m, l1)], c, d)
        for m in range(0, 16 if i < 5 else 0, 2):                                         # wind bells
            b = rim(e - .06, yb + .1, m, up); lathe(b[0], b[2], [(.035, b[1] - .11), (.012, b[1])], 3, 0x8f7a4a, cap=False)
        y += h
    g = 0xc29a45
    lathe(x, z, [(.42, y), (.46, y + .2), (.3, y + .24), (.34, y + .42), (.16, y + .52), (.07, y + .6)]
          + [q for j in range(6) for q in ((.3 - .03 * j, y + .72 + j * .2), (.3 - .03 * j, y + .79 + j * .2), (.06, y + .83 + j * .2))]
          + [(.2, y + 1.98), (.06, y + 2.1), (.13, y + 2.24), (.11, y + 2.36), (0, y + 2.6)], 8, g, smooth=True, cap=False)


def stone_lantern(x, z):
    y = .16
    lathe(x, z, [(.56, y), (.56, y + .2), (.44, y + .24), (.46, y + .34), (.2, y + .4), (.17, y + 1.0), (.17, y + 1.45), (.46, y + 1.6), (.46, y + 1.7), (.3, y + 1.72)], 8, STONE, math.pi / 8, cap=False)
    lathe(x, z, [(.25, y + 1.72), (.25, y + 2.26)], 8, 0xeadfc6, math.pi / 8, acc=L, cap=False)
    for i in range(8):
        a = math.pi / 8 + math.pi / 4 * i; lathe(x + .28 * math.cos(a), z + .28 * math.sin(a), [(.05, y + 1.72), (.05, y + 2.26)], 4, STONE, a, cap=False)
    lathe(x, z, [(.3, y + 2.24), (.68, y + 2.3), (.7, y + 2.4), (.3, y + 2.6), (.1, y + 2.68), (.13, y + 2.78), (0, y + 2.92)], 8, STONE_T, math.pi / 8, cap=False)


LANTERNS = (0xeb5a6e, 0xf4b938, 0xe2493e, 0x45ad78, 0xd65192, 0xf08332, 0xf6e6c4)


def court():
    cx, pave = 2.4, .16
    x0, x1, z0, z1 = cx - 15.6, cx + 15.6, 8.6, 24.8
    f4 = ring_faces(gp.Frame(cx, 16.7, 0), 15.6, 8.1)
    for f, h in f4:
        for j in range(3): f.quad(-h, h, -3.5 + j * 1.16, -3.5 + (j + 1) * 1.16, 0, STONE_D, 'ashlar', h / 2.4)
        f.quad(-h, h, -.02, pave, 0, STONE)
    for j in range(9):
        a, b = z0 + 1.8 * j, z0 + 1.8 * (j + 1)
        for u0, u1, c in ((x0, cx - 2.7, PAVE), (cx - 2.7, cx + 2.7, STONE_T), (cx + 2.7, x1, PAVE)):
            sh = .45 * (j % 3)
            A.poly([(u0, pave, b), (u1, pave, b), (u1, pave, a), (u0, pave, a)], c,
                   [gp.uvr('ashlar', u / 4.4 + sh, v) for u, v in ((u0, 0), (u1, 0), (u1, 1), (u0, 1))], (0, 1, 0))
    for f, h in (f4[0], f4[1], f4[3]): f.box(-h, h, pave, .38, -.44, .0, STONE_T, 'fkt')
    pagoda()
    for s in (-5.8, 5.8): stone_lantern(cx + s, 13.6)
    # poles, cables and paper lanterns: same places, colours and sizes as before
    top = 6.15
    for px in (cx - 14.4, cx - 5.2, cx + 5.2, cx + 14.4):
        for pz in (10.6, 17.4, 24.0):
            if abs(px - cx) < 6 and pz < 23: continue
            lathe(px, pz, [(.3, pave), (.27, pave + .42), (.12, pave + .43)], 8, STONE, cap=False)
            lathe(px, pz, [(.1, pave + .42), (.075, top), (.1, top + .02), (0, top + .12)], 6, 0x393834, smooth=True, cap=False)
    a, b = cx - 13.6, cx + 13.6
    for ri, rz in enumerate((11.2, 13.2, 15.2, 17.2, 19.2, 21.2, 23.2)):
        pts = []
        for k in range(13):
            u = k / 12; x = a + (b - a) * u; near = max(0., 1 - abs(x - cx) / 4.4)
            z = rz + (-1.5 * math.sin(near * math.pi / 2) if rz == 17.2 else 0)       # passes in front of the pagoda body
            pts.append((x, top - .15 - .72 * (1 - (2 * u - 1) ** 2), z))
        for p, q in zip(pts, pts[1:]): bar(p, q, .035, .03, 0x393834, end=False, prism=True)
        for ci in range(13):
            u = (ci + .5) / 13; x = a + (b - a) * u
            if math.hypot(x - cx, rz - 17.6) < 3.45: continue
            sag = .72 * (1 - (2 * u - 1) ** 2); y = top - .68 - sag + .18 * math.sin(ci * .9 + ri * 1.1)
            lantern(x, y, rz, LANTERNS[(ri * 3 + ci) % 7], top - .17 - sag)


def lantern(x, y, z, col, hook):
    r, h, n = .46, .68, 5
    tone = lambda s: tuple(min(1., c * s) for c in gp.lin(col)[:3]) + (1.,)
    ring = [(x + math.cos(i / n * math.tau) * r, y + h * .04, z + math.sin(i / n * math.tau) * r) for i in range(n)]
    for i in range(n):
        p, q = ring[i], ring[(i + 1) % n]; m = (p[0] + q[0] - 2 * x, 0, p[2] + q[2] - 2 * z)
        poly([p, q, (x, y + h * .52, z)], tone(1.08), (m[0], .6, m[2]), smooth=True, acc=L)
        poly([p, q, (x, y - h * .48, z)], tone(.84), (m[0], -.6, m[2]), smooth=True, acc=L)
    t = y - h * .48
    for s in (1, -1): poly([(x - .08, t, z), (x + .08, t, z), (x, t - .34, z)], tone(.92), (0, 0, s), acc=L)
    if hook - (y + h * .52) > .03: bar((x, y + h * .5, z), (x + .001, hook, z), .02, .02, 0x393834, end=False, prism=True)


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hall(); court()
    sheet, lit = paint_sheet()
    hallglow = gp.material('Night_Glow_Hall', packed('jogyesa-panels', sheet), .72, glow=packed('jogyesa-panels-lit', lit, 78))
    paper = gp.material('Night_Glow_Lantern', None, .55)
    b = paper.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = (1., .56, .22, 1.); b.inputs['Emission Strength'].default_value = 1.55
    hallglow.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.45
    giwa = gp.material('Palace_Giwa', shared('palace-giwa'), .74); giwa.use_backface_culling = False
    write(path, [('palace_atlas', A, gp.material('Palace_Atlas', shared('palace-atlas'), .8)), ('palace_giwa', G, giwa),
                 ('Night_Glow_Hall', P, hallglow), ('Night_Glow_Lantern', L, paper)])


if __name__ == '__main__':
    export_hero(build, 'jogyesa')
