"""Tomb of Yeonsangun, Banghak-dong, Dobong-gu, Seoul (Historic Site).

Run from the repository root (numpy only, no Blender needed):
  python scripts/blender/gen_hero_yeonsangunmyo.py [-- out.glb]

Documented (Encyclopedia of Korean Culture E0036805; Seoul Media Hub article 1290707):
  five mounds in three rows on a south-facing slope. Top row, a twin mound: Yeonsangun
  (west, stele "燕山君之墓", moved here in 1513) and his wife, Lady Shin (east, stele
  "居昌愼氏之墓", died 1537). Middle row: Uijeong Gungju Jo, the oldest grave (1454).
  Front row, a twin mound: the son-in-law Gu Mun-gyeong (west) and Princess Hwisun (east).
  Built to the rules for a prince: no screen stones and no railing stones around the
  mounds. A curved wall (gokjang) embraces the top row. Every mound has a stele and an
  offering table. Top row: a lantern each, incense stone in the middle, pillar stones at the
  sides, two pairs of civil officials. Middle row: one pair. Front row: pillar stones, one pair.
Satellite picture (Esri World Imagery, by eye only; the shadows of the stones are clear in it): the
  tomb is turned 16 degrees anticlockwise from north. The wall is 14.8 x 11.3 m with square corners.
  The top mounds stand 5.5 m apart and are about 5 m wide, each with two stones in front (stele,
  lantern). A pillar stone and two officials line each side south of the wall ends, and a straight
  low edge closes the terrace. The middle and front rows lie about 4.5 m west of the axis of the top row.
All coordinates here are in that turned frame (x to the right of the tomb, z downhill), which the
game turns by ry = RY. The origin on the ground is the one the game already had.
Estimates: heights, mound sizes to about half a metre, the exact places of the middle and front mounds
  (hardly visible from above), the lantern type, dress details of the officials, the terrace edging
  stones and the few steps. The top wall may be a little narrower at the back than at the front.
Run with --meta to print the colliders and other fields for landmarks-meta.json.
The ground heights below are the game terrain relative to the model origin, sampled on a
2 m grid of the turned frame with scripts/palaces/sample-dem.mjs. Everything stands on that slope.
Texture: the shared palace atlas by uri, one material, one draw call.
"""
import json
import math
import struct
import subprocess
import sys
from pathlib import Path

import numpy as np

RY = math.radians(16)
GX0, GZ0, GS = -16, -28, 2
GROUND = np.array([[float(v) for v in row.split()] for row in """
2.75 2.66 2.53 2.39 2.26 2.13 2.07 2.07 2.05 2.03 2.01 1.99 2.07 2.13 2.11 2.09 2.07
2.36 2.24 2.11 1.98 1.89 1.93 1.95 1.96 1.98 1.99 2.00 2.01 2.00 1.98 1.96 1.94 1.90
1.96 1.83 1.71 1.75 1.78 1.81 1.83 1.84 1.86 1.87 1.90 1.89 1.86 1.83 1.81 1.79 1.68
1.55 1.56 1.60 1.63 1.66 1.69 1.71 1.72 1.74 1.77 1.80 1.78 1.75 1.72 1.69 1.68 1.53
1.38 1.43 1.48 1.51 1.55 1.57 1.59 1.62 1.65 1.68 1.70 1.66 1.63 1.61 1.66 1.72 1.48
1.20 1.25 1.30 1.35 1.40 1.45 1.50 1.52 1.55 1.58 1.58 1.55 1.60 1.65 1.70 1.68 1.43
1.03 1.08 1.13 1.18 1.23 1.28 1.33 1.38 1.43 1.48 1.53 1.58 1.63 1.68 1.74 1.63 1.37
0.86 0.91 0.96 1.01 1.06 1.11 1.16 1.21 1.26 1.31 1.41 1.52 1.63 1.72 1.77 1.58 1.35
0.69 0.74 0.79 0.83 0.88 0.93 0.98 1.03 1.08 1.15 1.26 1.36 1.47 1.58 1.75 1.55 1.35
0.48 0.55 0.61 0.66 0.71 0.76 0.81 0.86 0.91 0.99 1.10 1.21 1.39 1.60 1.65 1.45 1.25
0.23 0.30 0.37 0.44 0.52 0.59 0.64 0.69 0.74 0.84 1.00 1.21 1.41 1.61 1.55 1.35 1.15
-0.02 0.05 0.12 0.19 0.27 0.34 0.41 0.48 0.58 0.82 1.02 1.22 1.43 1.63 1.45 1.25 1.06
-0.27 -0.20 -0.13 -0.06 0.02 0.09 0.16 0.23 0.39 0.65 0.91 1.18 1.44 1.55 1.36 1.18 0.99
-0.52 -0.45 -0.38 -0.31 -0.23 -0.16 -0.09 -0.02 0.19 0.46 0.72 0.98 1.14 1.16 1.10 1.04 0.92
-0.71 -0.70 -0.63 -0.56 -0.48 -0.41 -0.34 -0.27 0.00 0.26 0.44 0.56 0.67 0.64 0.58 0.52 0.46
-0.73 -0.73 -0.72 -0.72 -0.71 -0.66 -0.59 -0.46 -0.25 -0.14 -0.02 0.09 0.18 0.12 0.06 0.02 0.18
-0.75 -0.75 -0.74 -0.74 -0.73 -0.73 -0.72 -0.73 -0.72 -0.60 -0.49 -0.38 -0.33 -0.39 -0.26 -0.10 0.06
-0.77 -0.77 -0.76 -0.76 -0.75 -0.74 -0.74 -0.75 -0.76 -0.78 -0.79 -0.81 -0.70 -0.54 -0.38 -0.22 -0.06
-0.79 -0.79 -0.78 -0.78 -0.77 -0.76 -0.76 -0.78 -0.79 -0.80 -0.82 -0.83 -0.71 -0.59 -0.47 -0.34 -0.19
-0.81 -0.81 -0.80 -0.79 -0.79 -0.78 -0.79 -0.80 -0.81 -0.83 -0.84 -0.82 -0.70 -0.58 -0.46 -0.34 -0.22
-0.87 -0.85 -0.84 -0.82 -0.81 -0.80 -0.81 -0.82 -0.84 -0.85 -0.87 -0.81 -0.69 -0.57 -0.43 -0.30 -0.27
-0.93 -0.91 -0.89 -0.88 -0.86 -0.85 -0.85 -0.85 -0.86 -0.88 -0.89 -0.79 -0.67 -0.53 -0.40 -0.26 -0.32
-0.99 -0.97 -0.95 -0.94 -0.92 -0.91 -0.91 -0.91 -0.92 -0.92 -0.91 -0.76 -0.63 -0.49 -0.36 -0.22 -0.37
-1.04 -1.03 -1.01 -0.99 -0.98 -0.97 -0.97 -0.98 -0.98 -0.98 -0.93 -0.77 -0.62 -0.47 -0.32 -0.24 -0.42
-1.10 -1.08 -1.07 -1.05 -1.03 -1.04 -1.04 -1.04 -1.04 -1.05 -0.94 -0.79 -0.64 -0.49 -0.31 -0.29 -0.47
-1.27 -1.22 -1.16 -1.11 -1.10 -1.10 -1.10 -1.10 -1.11 -1.11 -0.96 -0.81 -0.64 -0.45 -0.26 -0.34 -0.52
-1.46 -1.41 -1.35 -1.30 -1.25 -1.22 -1.18 -1.17 -1.17 -1.13 -0.97 -0.78 -0.58 -0.39 -0.22 -0.39 -0.56
""".strip().splitlines()])


def ground(x, z):
    fx = min(max((x - GX0) / GS, 0), GROUND.shape[1] - 1.001)
    fz = min(max((z - GZ0) / GS, 0), GROUND.shape[0] - 1.001)
    i, j = int(fx), int(fz)
    u, v = fx - i, fz - j
    g = GROUND
    return (g[j, i] * (1 - u) + g[j, i + 1] * u) * (1 - v) + (g[j + 1, i] * (1 - u) + g[j + 1, i + 1] * u) * v


def lin(h):
    return np.array([(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)])


GRANITE, GRANITE_L, GRANITE_D, FACE = (lin(c) for c in (0xa3a298, 0xb6b4aa, 0x797870, 0xaeaca2))
MARBLE, INK = lin(0xc9c5b8), lin(0x4c4a45)
TURF, TURF_D, TURF_L = lin(0x66793c), lin(0x4d5c30), lin(0x7b8a4a)
TILE, TILE_L, TILE_D = lin(0x4b4f53), lin(0x5b5f62), lin(0x33363a)
WHITE_UV = (.03, .97)                       # plain cream patch of the atlas
rng = np.random.default_rng(1513)
P, N, C, U = [], [], [], []


def poly(pts, col, hint=None, normals=None, uv=None):
    """Convex polygon, turned to face hint. col: one colour or one per corner."""
    pts = [np.array(p, float) for p in pts]
    n = np.zeros(3)
    for i in range(1, len(pts) - 1):
        n += np.cross(pts[i] - pts[0], pts[i + 1] - pts[0])
    if np.linalg.norm(n) < 1e-9:
        return
    n /= np.linalg.norm(n)
    cols = list(col) if isinstance(col, list) else [col] * len(pts)
    uv = uv or [WHITE_UV] * len(pts)
    order = list(range(len(pts)))
    if hint is not None and np.dot(n, hint) < 0:
        n = -n
        order.reverse()
    for i in range(1, len(pts) - 1):
        for k in (order[0], order[i], order[i + 1]):
            P.append(pts[k]); N.append(normals[k] if normals else n); C.append(cols[k]); U.append(uv[k])


def ashlar(L, tile=3.2):
    o = rng.random()
    return lambda t, h: (o + t * L / tile, .8428 - .0762 * h)


class At:
    """Local frame: u to the right, v up, w towards the front. turn in degrees about the vertical."""

    def __init__(self, x, z, turn=0, y=None):
        a = math.radians(turn)
        self.x, self.z, self.c, self.s = x, z, math.cos(a), math.sin(a)
        self.y = ground(x, z) if y is None else y

    def __call__(self, u, v, w):
        return (self.x + u * self.c + w * self.s, self.y + v, self.z - u * self.s + w * self.c)

    def d(self, u, v, w):
        return np.array([u * self.c + w * self.s, v, -u * self.s + w * self.c])


def block(F, u0, u1, v0, v1, w0, w1, col, inset=0, top=None, under=False, joints=False, foot=1.0):
    """Stone block; inset narrows the head, foot < 1 darkens the lower edge."""
    lo = [(u0, w1), (u1, w1), (u1, w0), (u0, w0)]
    hi = [(u0 + inset, w1 - inset), (u1 - inset, w1 - inset), (u1 - inset, w0 + inset), (u0 + inset, w0 + inset)]
    for i, n in enumerate(((0, 1), (1, 0), (0, -1), (-1, 0))):
        j = (i + 1) % 4
        uv = None
        if joints:
            f = ashlar(math.dist(lo[i], lo[j]))
            uv = [f(0, 0), f(1, 0), f(1, 1), f(0, 1)]
        poly([F(lo[i][0], v0, lo[i][1]), F(lo[j][0], v0, lo[j][1]), F(hi[j][0], v1, hi[j][1]), F(hi[i][0], v1, hi[i][1])],
             [col * foot, col * foot, col, col], F.d(n[0], .01, n[1]), uv=uv)
    poly([F(a, v1, b) for a, b in hi], col if top is None else top, (0, 1, 0))
    if under:
        poly([F(a, v0, b) for a, b in lo], col * .6, (0, -1, 0))


def rings(F, prof, n, smooth=True, cap=True, wave=None, rot=0.0, hollow=False):
    """Stacked ellipses: (height, half width, half depth, forward shift, colour)."""
    R = []
    for k, (v, ru, rw, dw, col) in enumerate(prof):
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n + rot
            f = 1 + (wave(k, a) if wave else 0)
            ring.append(np.array((ru * f * math.sin(a), v, dw + rw * f * math.cos(a))))
        R.append(ring)
    ctr = [np.mean(r, 0) for r in R]

    def nrm(k, i):
        a, b = R[min(k + 1, len(R) - 1)][i], R[max(k - 1, 0)][i]
        t = R[k][(i + 1) % n] - R[k][i - 1]
        q = np.cross(t, a - b)
        q /= np.linalg.norm(q) or 1
        return F.d(*(q if np.dot(q, R[k][i] - ctr[k]) >= 0 else -q))
    for k in range(len(R) - 1):
        for i in range(n):
            j = (i + 1) % n
            q = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]]
            m = np.mean(q, 0) - (ctr[k] + ctr[k + 1]) / 2
            c0, c1 = prof[k][4], prof[k + 1][4]
            if np.linalg.norm(m) < 1e-6:
                m = np.array((0, R[k + 1][0][1] - R[k][0][1], 0))
            hint = F.d(m[0], 0, m[2])
            if abs(hint[0]) + abs(hint[2]) < 1e-4:
                hint = np.array((0, 1, 0))
            poly([F(*p) for p in q], [c0, c0, c1, c1], hint,
                 normals=[nrm(k, i), nrm(k, j), nrm(k + 1, j), nrm(k + 1, i)] if smooth else None)
    if cap:
        poly([F(*p) for p in R[-1]], prof[-1][4], (0, 1, 0))


def mound(x, z, r, h, n=24):
    """Grass mound, soft foot running out into the slope, no stone ring."""
    prof = ((1.13, -.12), (1.0, .10), (.93, .36), (.78, .68), (.52, .91), (.24, .99))
    g0 = ground(x, z)
    pts, col = [], []
    for k, (q, t) in enumerate(prof):
        ring, cc = [], []
        for i in range(n):
            a = 2 * math.pi * i / n
            px, pz = x + r * q * math.cos(a), z + r * q * math.sin(a)
            blend = max(0, 1 - t * 1.6)
            y = (ground(px, pz) * blend + g0 * (1 - blend)) + (h * t if k else -.18)
            y += .03 * math.sin(3 * a + x) * (k > 1)
            ring.append(np.array((px, y, pz)))
            w = np.clip(.25 + .75 * t + rng.uniform(-.17, .17), 0, 1)
            cc.append((TURF_D * (1 - w) + TURF * w) if w < .75 else TURF * (1 - (w - .75) * 2) + TURF_L * (w - .75) * 2)
        pts.append(ring); col.append(cc)
    top = np.array((x, g0 + h * 1.0, z))

    def nrm(k, i):
        a = pts[k + 1][i] if k + 1 < len(pts) else top
        q = np.cross(pts[k][(i + 1) % n] - pts[k][i - 1], a - pts[max(k - 1, 0)][i])
        q /= np.linalg.norm(q)
        return q if q[1] >= 0 else -q
    for k in range(len(prof) - 1):
        for i in range(n):
            j = (i + 1) % n
            poly([pts[k][i], pts[k][j], pts[k + 1][j], pts[k + 1][i]], [col[k][i], col[k][j], col[k + 1][j], col[k + 1][i]],
                 (0, 1, 0), [nrm(k, i), nrm(k, j), nrm(k + 1, j), nrm(k + 1, i)])
    for i in range(n):
        j = (i + 1) % n
        poly([pts[-1][i], pts[-1][j], top], [col[-1][i], col[-1][j], TURF], (0, 1, 0), [nrm(len(prof) - 1, i), nrm(len(prof) - 1, j), np.array((0, 1, 0.))])


# Seal letters drawn as strokes on a 10 by 10 grid, x right, y down.
def _box(a, b, c, d, *mids):
    return [(a, b, c, b), (a, d, c, d), (a, b, a, d), (c, b, c, d)] + [(a, m, c, m) for m in mids]


GLYPH = {
    '燕': [(1, 1.5, 9, 1.5), (3.5, .5, 3.5, 2.5), (6.5, .5, 6.5, 2.5), *_box(4.1, 3.1, 6, 4.9), (2.7, 2.8, 2.7, 5.8), (1, 3.7, 2.7, 3.7),
         (1, 5.8, 2.7, 5), (7.4, 2.8, 7.4, 5.6), (7.4, 4, 9, 3.4), (7.4, 5.6, 9.1, 5.6), (1.6, 7, 1, 9), (3.9, 7, 4.1, 9), (6, 7, 6.4, 9), (8.2, 7, 9, 9)],
    '山': [(5, 1, 5, 8.6), (1.5, 4, 1.5, 8.6), (8.5, 4, 8.5, 8.6), (1.5, 8.6, 8.5, 8.6)],
    '君': [(2, 1.2, 8, 1.2), (.8, 2.8, 9.2, 2.8), (2, 4.4, 8, 4.4), (8, 1.2, 8, 4.4), (4.6, 1.2, 1, 8.8), *_box(3.6, 6.1, 8.2, 9.1)],
    '之': [(4.8, .6, 5.5, 1.9), (1.8, 3.1, 8, 3.1), (8, 3.1, 2.3, 8), (2.3, 8, 9.3, 8.9), (1, 9, 2.3, 8)],
    '墓': [(1, 1.2, 9, 1.2), (3.3, .4, 3.3, 2), (6.7, .4, 6.7, 2), *_box(3, 2.7, 7, 5, 3.8), (.8, 5.9, 9.2, 5.9), (4.5, 5.2, 1, 8), (5.5, 5.2, 9, 8),
         (3.2, 7.7, 6.8, 7.7), (5, 6.7, 5, 9.4), (1.6, 9.4, 8.4, 9.4)],
    '居': [(2, 1, 8.4, 1), (2, 2.8, 8.4, 2.8), (8.4, 1, 8.4, 2.8), (2, 1, 1, 9.3), (3, 4.7, 9.2, 4.7), (6, 3.5, 6, 6.3), *_box(3.8, 6.3, 8.4, 9.2)],
    '昌': [*_box(2.8, .8, 7.2, 4, 2.4), *_box(1.8, 5, 8.2, 9.2, 7.1)],
    '愼': [(2, .6, 2, 9.4), (.8, 3, 1.1, 4.6), (3, 2.6, 3.4, 3.8), (4.4, 1.2, 9, 1.2), (6.6, .3, 6.6, 2), *_box(5, 2.2, 8.4, 6.2, 3.5, 4.9),
         (4, 7.2, 9.4, 7.2), (5.7, 7.8, 4.6, 9.4), (7.6, 7.8, 8.8, 9.4)],
    '氏': [(7, 1, 2.4, 1.9), (2.4, 1.9, 2.4, 8.7), (2.4, 8.7, 4.7, 7.5), (2.4, 4.9, 8.6, 4.5), (5, 1.6, 8.8, 9), (8.8, 9, 9.2, 7.6)],
}


def letters(F, text, w, top, size, step):
    for k, ch in enumerate(text):
        for a, b, c, d in GLYPH[ch]:
            L = math.hypot(c - a, d - b)
            nx, ny = -(d - b) / L * .42, (c - a) / L * .42
            q = [(a + nx, b + ny), (c + nx, d + ny), (c - nx, d - ny), (a - nx, b - ny)]
            poly([F((x - 5) * size / 10, top - k * step - y * size / 10, w) for x, y in q], INK, F.d(0, 0, 1))


def stele(x, z, text=None, s=1.0):
    """Marker stone: granite plinth, slab, lotus-leaf cap."""
    F = At(x, z)
    block(F, -.52 * s, .52 * s, -.35, .3 * s, -.34 * s, .34 * s, GRANITE, .05 * s, GRANITE_L, foot=.7)
    b, h, t = .27 * s, 1.48 * s, .1 * s
    block(F, -b, b, .3 * s, h, -t, t, MARBLE if text else FACE, foot=.8)
    # Cap in side view: a drooping leaf with a bud, cut from one thick stone
    e = [(-.4, 0), (.4, 0), (.43, .1), (.33, .24), (.14, .33), (.07, .43), (-.07, .43), (-.14, .33), (-.33, .24), (-.43, .1)]
    e = [(u * s, h + v * s) for u, v in e]
    c = [GRANITE * .75, GRANITE * .75, GRANITE, GRANITE, GRANITE_L, GRANITE_L, GRANITE_L, GRANITE_L, GRANITE, GRANITE]
    q = .17 * s
    for sg in (1, -1):
        poly([F(u, v, sg * q * (1 - .5 * (v - h) / (.43 * s))) for u, v in e], c, F.d(0, 0, sg))
    for i in range(len(e)):
        (u0, v0), (u1, v1) = e[i], e[(i + 1) % len(e)]
        q0, q1 = (q * (1 - .5 * (v - h) / (.43 * s)) for v in (v0, v1))
        poly([F(u0, v0, q0), F(u1, v1, q1), F(u1, v1, -q1), F(u0, v0, -q0)], [c[i], c[(i + 1) % 10], c[(i + 1) % 10], c[i]],
             F.d(v1 - v0, -(u1 - u0), 0))
    if text:
        step = (h - .3 * s - .16 * s) / len(text)
        letters(F, text, t + .006, h - .09 * s, step * .86, step)


def table(x, z, w=1.7, d=1.05):
    """Offering table: a slab on two foot stones."""
    F = At(x, z)
    for s in (-1, 1):
        block(F, s * w * .33 - .17, s * w * .33 + .17, -.4, .3, -d * .36, d * .36, GRANITE_D, foot=.7)
    block(F, -w / 2, w / 2, .28, .55, -d / 2, d / 2, GRANITE, .025, GRANITE_L, under=True)


def incense(x, z):
    F = At(x, z)
    block(F, -.3, .3, -.35, .12, -.3, .3, GRANITE_D, .02, foot=.7)
    block(F, -.21, .21, .12, .55, -.21, .21, GRANITE, .03, foot=.8)
    block(F, -.27, .27, .55, .68, -.27, .27, GRANITE_L, .02, under=True)


def official(x, z, turn, s=1.0):
    """Civil official in court robe and hat, both hands on an upright tablet."""
    F = At(x, z, turn)
    block(F, -.46 * s, .46 * s, -.4, .16 * s, -.38 * s, .38 * s, GRANITE_D, .03, GRANITE, foot=.7)
    a, b, c, d = GRANITE * .72, GRANITE * .92, GRANITE, GRANITE_L
    fold = lambda k, t: .05 * math.cos(5 * t) * (k < 3)          # robe folds, gone above the waist
    rings(F, [(v * s, u * s, w * s, dw * s, q) for v, u, w, dw, q in (
        (.16, .34, .27, 0, a), (.52, .32, .25, 0, b), (.86, .33, .25, .01, b), (1.12, .36, .25, .01, c),
        (1.36, .35, .22, 0, d), (1.47, .22, .17, .01, c), (1.52, .12, .12, .03, a))], 10, wave=fold)
    # Sleeves fall in front to the knee, hands meet at the chest
    for sg in (-1, 1):
        q = [(sg * .37, 1.3, .03), (sg * .04, 1.2, .3), (sg * .05, .72, .3), (sg * .32, .6, .2)]
        q = [np.array(p) * s for p in q]
        poly([F(*p) for p in q], [d, d, b, b], F.d(sg * .3, .2, 1))
        poly([F(*q[0]), F(*q[3]), F(sg * .36 * s, .72 * s, -.04 * s)], [c, a, a], F.d(sg, 0, 0))
        poly([F(*q[2]), F(*q[3]), F(sg * .2 * s, .75 * s, .12 * s)], a, F.d(0, -1, .2))
        poly([F(*q[0]), F(*q[1]), F(sg * .1 * s, 1.36 * s, .14 * s)], d, F.d(0, 1, .4))
    poly([F(u * s, v * s, .3 * s) for u, v in ((-.05, .72), (.05, .72), (.04, 1.2), (-.04, 1.2))], a, F.d(0, 0, 1))
    block(F, -.055 * s, .055 * s, 1.08 * s, 1.52 * s, .29 * s, .34 * s, GRANITE_L, .008, under=True)
    # Face, then the stepped cloth hat with its two stiff wings behind
    rings(F, [(v * s, u * s, w * s, .035 * s, q) for v, u, w, q in (
        (1.48, .1, .1, a), (1.56, .145, .15, c), (1.7, .165, .165, d), (1.8, .16, .16, c))], 8, cap=False)
    poly([F(u * s, v * s, w * s) for u, v, w in ((-.028, 1.62, .195), (.028, 1.62, .195), (0, 1.73, .2))], a, F.d(0, 0, 1))
    for sg in (-1, 1):
        poly([F((sg * .065 + u) * s, v * s, .192 * s) for u, v in ((-.03, 1.70), (.03, 1.70), (.025, 1.725), (-.025, 1.725))], a * .7, F.d(0, 0, 1))
    block(F, -.168 * s, .168 * s, 1.77 * s, 1.93 * s, -.15 * s, .185 * s, b, .012, under=True)
    block(F, -.15 * s, .15 * s, 1.93 * s, 2.14 * s, -.15 * s, .04 * s, c, .02)
    for sg in (-1, 1):
        block(F, *sorted((sg * .14 * s, sg * .34 * s)), 1.8 * s, 1.86 * s, -.17 * s, -.13 * s, b, under=True)


def lantern(x, z, s=1.0):
    """Square stone lantern: base, light chamber open on four sides, hipped stone roof, bud."""
    F = At(x, z)
    block(F, -.5 * s, .5 * s, -.4, .22 * s, -.5 * s, .5 * s, GRANITE_D, .05 * s, GRANITE, foot=.7)
    block(F, -.36 * s, .36 * s, .22 * s, .92 * s, -.36 * s, .36 * s, GRANITE, .05 * s, foot=.8)
    block(F, -.42 * s, .42 * s, .92 * s, 1.06 * s, -.42 * s, .42 * s, GRANITE_L, .02 * s, under=True)
    for u in (-1, 1):
        for w in (-1, 1):
            block(F, *sorted((u * .19 * s, u * .36 * s)), 1.06 * s, 1.5 * s, *sorted((w * .19 * s, w * .36 * s)), GRANITE)
    r0, r1, y0, y1, y2 = .62 * s, .12 * s, 1.5 * s, 1.62 * s, 2.02 * s
    poly([F(u * r0, y0, w * r0) for u, w in ((-1, 1), (1, 1), (1, -1), (-1, -1))], GRANITE * .55, (0, -1, 0))
    for k in range(4):
        G = At(x, z, 90 * k)
        # Eave line dips in the middle and rises to the corners
        e = [(-1, .07), (-.45, 0), (.45, 0), (1, .07)]
        for (a, p), (b, q) in zip(e, e[1:]):
            poly([G(a * r0, y0, r0), G(b * r0, y0, r0), G(b * r0, y1 + q * s, r0), G(a * r0, y1 + p * s, r0)], GRANITE, G.d(0, 0, 1))
        poly([G(a * r0, y1 + p * s, r0) for a, p in e] + [G(r1, y2, r1), G(-r1, y2, r1)], [GRANITE] * 4 + [GRANITE_L] * 2, G.d(0, 1, 1))
    rings(F, [(v * s, r * s, r * s, 0, GRANITE_L) for v, r in ((2.0, .12), (2.1, .17), (2.2, .14), (2.32, .03))], 8)


def pillar(x, z, s=1.0):
    """Octagonal pillar stone with a lotus collar and a bud."""
    F = At(x, z)
    block(F, -.34 * s, .34 * s, -.4, .16 * s, -.34 * s, .34 * s, GRANITE_D, .03, GRANITE, foot=.7)
    p = [(.16, .27, GRANITE * .8), (.4, .22, GRANITE), (.42, .165, GRANITE * .8), (1.72, .135, GRANITE)]
    rings(F, [(v * s, r * s, r * s, 0, c) for v, r, c in p], 8, smooth=False, cap=False, rot=math.pi / 8)
    p = [(1.72, .15, GRANITE * .7), (1.82, .24, GRANITE), (1.9, .22, GRANITE_L), (1.95, .12, GRANITE * .8), (2.06, .16, GRANITE), (2.17, .11, GRANITE_L), (2.27, .02, GRANITE_L)]
    rings(F, [(v * s, r * s, r * s, 0, c) for v, r, c in p], 8, cap=False)


def edging(x0, x1, z, gap=0):
    """One low course of long dressed stones that holds the front of a terrace."""
    x = x0
    while x < x1 - .1:
        e = min(x + rng.uniform(1.5, 2.1), x1)
        if gap and x < gap and e > -gap:
            if x < -gap:
                e = -gap
            else:
                x = gap
                continue
        zz = z
        y0, y1 = ground(x, zz), ground(e, zz)
        t = GRANITE * rng.uniform(.86, 1.06)
        a, b = x + .012, e - .012
        poly([(a, y0 - .5, zz + .17), (b, y1 - .5, zz + .17), (b, y1 + .2, zz + .15), (a, y0 + .2, zz + .15)], [t * .6, t * .6, t, t], (0, 0, 1))
        poly([(a, y0 + .2, zz + .15), (b, y1 + .2, zz + .15), (b, y1 + .2, zz - .17), (a, y0 + .2, zz - .17)], t * 1.08, (0, 1, 0))
        poly([(a, y0 - .1, zz - .17), (b, y1 - .1, zz - .17), (b, y1 + .2, zz - .17), (a, y0 + .2, zz - .17)], t * .8, (0, 0, -1))
        for q, y, sg in ((a, y0, -1), (b, y1, 1)):
            poly([(q, y - .4, zz + .17), (q, y - .4, zz - .17), (q, y + .2, zz - .17), (q, y + .2, zz + .15)], t * .7, (sg, 0, 0))
        x = e


def steps(x, z, n, half=.95):
    """Short flight between two rows, each tread sitting on the slope."""
    for k in range(n):
        F = At(x, z + .36 * k)
        block(F, -half, half, -.4, .1, -.18, .18, GRANITE * rng.uniform(.9, 1.05), .008, GRANITE_L, foot=.6)


def gokjang():
    """Low wall around three sides of the top row, square corners: coursed stone under a tiled ridge."""
    path = [(CX - WX, WF - (WF - WB) * k / 3) for k in range(3)]
    path += [(CX - WX + 2 * WX * k / 4, WB) for k in range(5)]
    path += [(2 * CX - x, z) for x, z in reversed(path[:3])]
    path = [np.array(p) for p in path]
    n, H, T, E, RH = len(path), 1.42, .27, .5, .42
    out = []
    for i in range(n):
        N = []
        for p, q in ((i - 1, i), (i, i + 1)):
            if p >= 0 and q < n:
                t = path[q] - path[p]
                N.append(np.array((t[1], -t[0])) / np.linalg.norm(t))     # away from the mounds
        m = sum(N) / len(N)
        out.append(m / np.dot(m, N[0]))                                    # full width at the corners
    g = [ground(*p) for p in path]
    at = lambda i, o, y: (path[i][0] + out[i][0] * o, g[i] + y, path[i][1] + out[i][1] * o)
    for i in range(n - 1):
        L = float(np.linalg.norm(path[i + 1] - path[i]))
        for sg in (1, -1):
            hint = np.array((out[i][0] + out[i + 1][0], 0, out[i][1] + out[i + 1][1])) * sg
            for a, b, col in ((0, .74, GRANITE * 1.12), (.74, H, GRANITE * 1.25)):
                f = ashlar(L, 2.6)
                lo = a if a else -.6
                sh = .72 if not a else 1
                poly([at(i, sg * T, lo), at(i + 1, sg * T, lo), at(i + 1, sg * T, b), at(i, sg * T, b)], [col * sh, col * sh, col, col], hint,
                     uv=[f(0, 0), f(1, 0), f(1, 1), f(0, 1)])
            poly([at(i, sg * T, H), at(i + 1, sg * T, H), at(i + 1, sg * E, H - .03), at(i, sg * E, H - .03)], TILE_D, (0, -1, 0))
            poly([at(i, sg * E, H - .03), at(i + 1, sg * E, H - .03), at(i + 1, sg * E, H + .07), at(i, sg * E, H + .07)], TILE_D, hint)
            up = hint * .5 + np.array((0, 1, 0))
            poly([at(i, sg * E, H + .07), at(i + 1, sg * E, H + .07), at(i + 1, sg * .09, H + RH), at(i, sg * .09, H + RH)], TILE, up)
            # Cover tiles: low ridges down the slope with a pale round end
            m = max(1, round(L / .36))
            tan = np.array((path[i + 1] - path[i]) / L)
            for k in range(m):
                t = (k + .5) / m
                c = path[i] * (1 - t) + path[i + 1] * t
                o = out[i] * (1 - t) + out[i + 1] * t
                y = g[i] * (1 - t) + g[i + 1] * t
                q = lambda s, r, h: (c[0] + tan[0] * s + o[0] * sg * r, y + h, c[1] + tan[1] * s + o[1] * sg * r)
                a0, a1, am = q(-.075, E + .02, H + .06), q(.075, E + .02, H + .06), q(0, E + .02, H + .16)
                b0, b1, bm = q(-.065, .09, H + RH - .01), q(.065, .09, H + RH - .01), q(0, .09, H + RH + .05)
                side = np.array((tan[0], .6, tan[1]))
                poly([a0, am, bm, b0], TILE_L * .8, np.array((-tan[0], .6, -tan[1])))
                poly([am, a1, b1, bm], TILE_L, side)
                poly([a0, a1, am], TILE_L * 1.5, hint)
            poly([at(i, sg * .1, H + RH - .04), at(i + 1, sg * .1, H + RH - .04), at(i + 1, sg * .1, H + RH + .15), at(i, sg * .1, H + RH + .15)], TILE_D * 1.3, hint)
        poly([at(i, -.1, H + RH + .15), at(i + 1, -.1, H + RH + .15), at(i + 1, .1, H + RH + .15), at(i, .1, H + RH + .15)], TILE_L, (0, 1, 0))
    for i, d in ((0, 1), (n - 1, 1)):
        h = (0, 0, d)
        f = ashlar(2 * T, 2.6)
        poly([at(i, -T, -.6), at(i, T, -.6), at(i, T, H), at(i, -T, H)], GRANITE * 1.1, h, uv=[f(0, 0), f(1, 0), f(1, 1), f(0, 1)])
        poly([at(i, -E, H - .03), at(i, E, H - .03), at(i, E, H + .07), at(i, .1, H + RH + .15), at(i, -.1, H + RH + .15), at(i, -E, H + .07)], TILE_D * 1.4, h)


CX, WX, WB, WF = 2.2, 7.4, -22.4, -11.1          # wall: middle, half width, back, front
MOUNDS = [(CX - 2.75, -16.2, 2.55, 1.95), (CX + 2.75, -16.2, 2.55, 1.95), (-1.9, 1.95, 2.1, 1.6),
          (-5.1, 9, 2.15, 1.6), (0, 9, 2.15, 1.6)]


def build(out):
    for x, z, r, h in MOUNDS:
        mound(x, z, r, h, 24 if z < 0 else 22)
    # Top row: Yeonsangun west, Lady Shin east
    for (x, *_), name in zip(MOUNDS, ('燕山君之墓', '居昌愼氏之墓')):
        stele(x, -12.6, name, 1.1)
        table(x, -11.45)
        lantern(x, -7.9, .95)
    incense(CX, -10.2)
    for sg in (-1, 1):
        pillar(CX + sg * 6.6, -9.7, .95)
        official(CX + sg * 6.6, -7.3, -90 * sg, 1.0)
        official(CX + sg * 6.6, -4.7, -90 * sg, .96)
    edging(-5.4, 9.8, -3.7)
    steps(.6, -3.75, 2)
    # Middle row: Uijeong Gungju Jo
    x = MOUNDS[2][0]
    stele(x, 4.7, None, .92)
    table(x, 5.5, 1.45, .9)
    for sg in (-1, 1):
        official(x + sg * 3.5, 4.95, -90 * sg, .82)
    # Front row: Gu Mun-gyeong west, Princess Hwisun east
    for x, *_ in MOUNDS[3:]:
        stele(x, 11.75, None, .92)
        table(x, 12.6, 1.45, .9)
    x = -2.55
    lantern(x, 12.5, .85)
    for sg in (-1, 1):
        official(x + sg * 4.6, 13.6, -90 * sg, .85)
        pillar(x + sg * 4.6, 15.1, .95)
    edging(x - 6, x + 6, 16)
    steps(x, 16.05, 2)
    gokjang()
    write(out)


def meta():
    """Colliders in the turned frame and the far silhouette in world axes."""
    c, s = math.cos(RY), math.sin(RY)
    rd = lambda v: round(float(v), 2)
    coll = []
    for x, z, r, h in MOUNDS:
        q = r * .97
        coll.append({'pts': [[rd(x + q * math.cos(math.pi * (k + .5) / 4)), rd(z + q * math.sin(math.pi * (k + .5) / 4))] for k in range(8)],
                     'h': rd(ground(x, z) + h)})
    t, top = .3, lambda *p: rd(max(ground(*q) for q in p) + 1.9)
    coll += [[rd(CX - WX - t), rd(CX - WX + t), WB, WF, top((CX - WX, WB), (CX - WX, WF))],
             [rd(CX + WX - t), rd(CX + WX + t), WB, WF, top((CX + WX, WB), (CX + WX, WF))],
             [rd(CX - WX - t), rd(CX + WX + t), rd(WB - t), rd(WB + t), top((CX - WX, WB), (CX, WB), (CX + WX, WB))]]
    far = [['b', rd(x * c + z * s), rd(ground(x, z) - .3), rd(-x * s + z * c), 4.2, 1.9, 4.2, round(RY, 4), 10107434] for x, z, *_ in MOUNDS[:2]]
    return {'meta': {'ry': round(RY, 4), 'coll': coll}, 'farShapes': far}


def write(out):
    pos, nor, uv = (np.array(a, '<f4') for a in (P, N, U))
    col = np.clip(np.array(C), 0, 1)
    rgba = np.concatenate([np.round(col * 255), np.full((len(col), 1), 255)], 1).astype('u1')
    packed = np.concatenate([pos.view('u1').reshape(len(pos), -1), nor.view('u1').reshape(len(pos), -1), uv.view('u1').reshape(len(pos), -1), rgba], 1)
    _, first, inv = np.unique(packed, axis=0, return_index=True, return_inverse=True)
    parts = [pos[first], nor[first], uv[first], rgba[first], inv.reshape(-1).astype('<u2' if len(first) < 65536 else '<u4')]
    blob, views, acc = b'', [], []
    for a, t, ct in zip(parts, ('VEC3', 'VEC3', 'VEC2', 'VEC4', 'SCALAR'), (5126, 5126, 5126, 5121, 5123 if len(first) < 65536 else 5125)):
        blob += b'\0' * (-len(blob) % 4)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, 'target': 34963 if t == 'SCALAR' else 34962})
        acc.append({'bufferView': len(views) - 1, 'componentType': ct, 'count': len(a), 'type': t, **({'normalized': True} if ct == 5121 else {})})
        blob += a.tobytes()
    acc[0].update(min=[float(v) for v in parts[0].min(0)], max=[float(v) for v in parts[0].max(0)])
    blob += b'\0' * (-len(blob) % 4)
    doc = {
        'asset': {'version': '2.0', 'generator': 'KO-OP gen_hero_yeonsangunmyo.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'mesh': 0, 'name': 'palace_atlas'}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views, 'accessors': acc,
        'meshes': [{'name': 'palace_atlas', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'COLOR_0': 3}, 'indices': 4, 'material': 0}]}],
        'images': [{'name': 'palace-atlas', 'mimeType': 'image/jpeg', 'uri': 'tex/palace-atlas.jpg'}],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'textures': [{'source': 0, 'sampler': 0}],
        'materials': [{'name': 'Palace_Atlas', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .86}}],
    }
    j = json.dumps(doc).encode()
    j += b' ' * (-len(j) % 4)
    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
    print(len(P) // 3, 'triangles', len(first), 'vertices', out)


if __name__ == '__main__':
    if '--meta' in sys.argv:
        print(json.dumps(meta()))
        sys.exit()
    out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'public/models/heroes/palace-yeonsangunmyo.glb'
    build(out)
    if '--' not in sys.argv:
        subprocess.run(['node', 'scripts/compress-heroes.mjs', out], check=True)
