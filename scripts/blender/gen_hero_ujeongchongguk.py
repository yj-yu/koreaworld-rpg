"""우정총국 (Seoul Ujeongchongguk, the 1884 post office), palace-ujeongchongguk.glb.

  /tmp/bv/bin/python scripts/blender/gen_hero_ujeongchongguk.py              writes public/models/heroes
  ... -- /tmp/x.glb                                                          raw export for inspection

Facts (Korean Wikipedia "우정총국", Seoul mediahub 1226757, Overture/OSM footprint):
  one storey, 5 x 3 bays, facing south; paljak roof with single eaves (홑처마); gables closed with
  brick (전벽돌); choikgong brackets without projecting steps (무출목 초익공); dancheong; round posts
  at the two south corners and along the north side, square posts elsewhere; the plaque 郵征總局 hangs
  under the gable-side eave towards the road (Ujeongguk-ro, east).
Estimates: every height, the split of doors, windows and plaster between the bays, the lettering
  style and colour of the plaque, the steps, the flower-shaped struts, the grey (not limed) ridges.
Size and turn come from the footprint used by the collider in landmarks-meta.json.

The timber and tile helpers here are shared with gen_hero_tapgol.py. They write into the two
accumulators of gen_palaces.py, so the model stays at two draws and uses the shared atlas pictures.
"""
import math
import os
import sys
from pathlib import Path

os.chdir(Path(__file__).resolve().parents[2])
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
import gen_palaces as G  # noqa: E402
from gen_palaces import Frame, lin, quad_uv, uvr  # noqa: E402
from hero_output import export_hero  # noqa: E402

RED, RED_D, RED_L = 0x6d2d23, 0x4f211a, 0x7c3a2c   # 석간주, calm and weathered
GREEN, GREEN_D = 0x426656, 0x2a453b                # 뇌록
STONE, STONE_D, STONE_T = 0xb4b0a8, 0x949087, 0xb2aea6
PAPER, LIME = 0xcfc6b1, 0xc9c1af
TILE, TILE_D, TILE_L = 0x595d61, 0x43474b, 0x6b6f73
WOOD = 0x6b5140
PITCH = 1.35 / 4                                   # one roll of the shared giwa picture
FLAT = uvr('white', .5, .5)


# ── Faces and swept bars ──────────────────────────────────────────────────────
def poly(pts, col, hint, uvs=None, acc=None, smooth=False):
    """Polygon turned towards hint. Newell normal, so concave outlines work too."""
    a = np.array(pts, float); b = np.roll(a, -1, axis=0)
    n = np.cross(a, b).sum(axis=0)
    if np.linalg.norm(n) < 1e-7: return
    uvs = list(uvs) if uvs else [FLAT] * len(pts)
    if np.dot(n, hint) < 0: pts, uvs = pts[::-1], uvs[::-1]
    (acc or G.ATL).poly(pts, col, uvs, None, smooth)


def box(F, u0, u1, v0, v1, y0, y1, col, skip='', reg=None, tile=4.0, row=None, topcol=None):
    """skip: letters of missing faces: f(ront +v) b(ack) r(+u) l(-u) t(op) d(own)."""
    c = {(i, j, k): F.p((u0, u1)[i], (y0, y1)[j], (v0, v1)[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
    for f, idx, n, w in (('f', ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)), F.d(0, 1), u1 - u0),
                         ('b', ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)), F.d(0, -1), u1 - u0),
                         ('r', ((1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)), F.d(1, 0), v1 - v0),
                         ('l', ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)), F.d(-1, 0), v1 - v0),
                         ('t', ((0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)), (0, 1, 0), 0),
                         ('d', ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)), (0, -1, 0), 0)):
        if f in skip: continue
        uv = None
        if reg and w:
            s = u0 if f in 'fb' else v0
            a, b = row or (0, 1)
            uv = [uvr(reg, s / tile, a), uvr(reg, (s + w) / tile, a), uvr(reg, (s + w) / tile, b), uvr(reg, s / tile, b)]
        poly([c[i] for i in idx], topcol if f == 't' and topcol else col, n, uv)


def sweep(F, path, prof, col, closed=False, caps='', acc=None, uv=None, smooth=False, capcol=None):
    """Section prof [(side, up)] carried along path [(u, y, v)]; sides stay level."""
    P = np.array(path, float); rings = []
    for i, p in enumerate(P):
        d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
        L = math.hypot(d[0], d[2])
        s = np.array([-d[2] / L, 0, d[0] / L]) if L > 1e-6 else np.array([1., 0, 0])
        rings.append([p + s * a + np.array([0, b, 0]) for a, b in prof])
    n = len(prof); m = n if closed else n - 1
    c = np.array(prof, float).mean(axis=0)
    for i in range(len(P) - 1):
        for j in range(m):
            k = (j + 1) % n
            q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]]
            mid = (np.array(prof[j]) + prof[k]) / 2 - c
            if not closed and n == 2: mid = np.array([0, 1])
            d = P[i + 1] - P[i]; L = math.hypot(d[0], d[2]) or 1
            h = np.array([-d[2] / L * mid[0], mid[1], d[0] / L * mid[0]])
            hw = F.d(h[0], h[2]); hw = (hw[0], h[1], hw[2])
            cc = col[j] if isinstance(col, (list, tuple)) and not isinstance(col[0], float) else col
            poly([F.p(*x) for x in q], cc, hw, uv(i, j) if uv else None, acc, smooth)
    for w, r, o in (('s', rings[0], P[0] - P[1]), ('e', rings[-1], P[-1] - P[-2])):
        if w in caps:
            h = F.d(o[0], o[2]); poly([F.p(*x) for x in r], capcol or (col if not isinstance(col, (list, tuple)) else col[0]), (h[0], o[1], h[2]))


def ngon(n, rx, ry=None, turn=.5):
    return [(rx * math.cos(math.tau * (i + turn) / n), (ry or rx) * math.sin(math.tau * (i + turn) / n)) for i in range(n)]


def plate(F, out, u, t, col, v0=0., edge=None):
    """Outline out [(v, y)] cut from a plank of thickness t, standing across the wall."""
    for s in (-1, 1): poly([F.p(u + s * t / 2, y, v0 + v) for v, y in out], col, F.d(s, 0))
    a = np.array(out, float); area = np.sum(a[:, 0] * np.roll(a[:, 1], -1) - np.roll(a[:, 0], -1) * a[:, 1])
    for i in range(len(out)):
        (v, y), (V, Y) = out[i], out[(i + 1) % len(out)]
        k = 1 if area > 0 else -1; h = F.d(0, (Y - y) * k)
        poly([F.p(u - t / 2, y, v0 + v), F.p(u + t / 2, y, v0 + v), F.p(u + t / 2, Y, v0 + V), F.p(u - t / 2, Y, v0 + V)],
             edge or col, (h[0], -(V - v) * k, h[2]))


def lathe(F, u, v, prof, n, col, smooth=True, turn=.5, cap=True):
    """prof [(radius, y)] from the foot up."""
    for (r, y), (R, Y) in zip(prof, prof[1:]):
        for i in range(n):
            a, b = math.tau * (i + turn) / n, math.tau * (i + 1 + turn) / n
            q = [(r, y, a), (r, y, b), (R, Y, b), (R, Y, a)]
            if r < 1e-4: q = q[1:]
            elif R < 1e-4: q = q[:3]
            m = (a + b) / 2; h = F.d(math.cos(m) * abs(Y - y), math.sin(m) * abs(Y - y))
            poly([F.p(u + e * math.cos(t), w, v + e * math.sin(t)) for e, w, t in q], col, (h[0], r - R, h[2]), smooth=smooth)
    if cap and prof[-1][0] > 1e-4:
        poly([F.p(u + prof[-1][0] * math.cos(math.tau * (i + turn) / n), prof[-1][1], v + prof[-1][0] * math.sin(math.tau * (i + turn) / n)) for i in range(n)], col, (0, 1, 0))


def post(F, u, v, y0, y1, r, round_=True, n=10, col=RED, base=True):
    if base:
        box(F, u - r * 1.75, u + r * 1.75, v - r * 1.75, v + r * 1.75, y0 - .02, y0 + .07, STONE_D, 'd', topcol=STONE)
        if round_: lathe(F, u, v, [(r * 1.42, y0 + .07), (r * 1.3, y0 + .2), (r, y0 + .202)], n, STONE, cap=False)
        else: box(F, u - r * 1.25, u + r * 1.25, v - r * 1.25, v + r * 1.25, y0 + .07, y0 + .2, STONE, 'd')
        y0 += .2
    if round_: lathe(F, u, v, [(r * 1.03, y0), (r * 1.03, y0 + (y1 - y0) * .45), (r * .9, y1)], n, col, cap=False)
    else: box(F, u - r * .9, u + r * .9, v - r * .9, v + r * .9, y0, y1, col, 'td')


C_W = 0xffffff


# ── Tiled roofs ───────────────────────────────────────────────────────────────
class Slope:
    """One roof face seen square on. a runs along the eave, t from the eave (0) to the ridge (1).

    A half eave width, D eave distance from the frame origin, (xg, zg, tg) where the hip meets the
    gable, H rise, lift upturn at the corners, bow how far the middle of the eave draws in."""

    def __init__(s, F, A, D, ye, H, xg=0., zg=0., tg=1., lift=.5, bow=.2, k=.52, top=1.):
        s.F, s.A, s.D, s.ye, s.H, s.xg, s.zg, s.tg, s.lift, s.bow, s.k, s.top = F, A, D, ye, H, xg, zg, tg, lift, bow, k, top

    def w(s, t): return s.A + (s.xg - s.A) * min(1, t / s.tg) if s.tg else s.A

    def pos(s, a, t, dy=0.):
        w = s.w(t); q = min(1, abs(a) / w) if w > 1e-4 else 1.
        if s.tg:
            ev = s.D - s.bow * (1 - q * q)
            v = ev + (s.zg - ev) * t / s.tg if t <= s.tg else s.zg * (1 - (t - s.tg) / (1 - s.tg))
            up = max(0, 1 - t / s.tg) ** 2
        else: v, up = s.D * (1 - t), 1.
        return (a, s.ye + s.H * (s.k * t + (1 - s.k) * t * t) + s.lift * q ** 2.6 * up + dy, v)

    def tmax(s, a):
        if not s.tg or abs(a) <= s.xg: return s.top
        return min(s.top, s.tg * (s.A - abs(a)) / (s.A - s.xg))

    def tiles(s, ns=6, nt=3, seg=3, discs=True):
        """Concave pan layer with the painted joints, and a raised row of rolls over every painted roll."""
        ts = [s.top * j / nt for j in range(nt + 1)] if s.tg in (0, 1) else \
            [s.tg * j / nt for j in range(nt + 1)] + ([s.tg + (1 - s.tg) * j / 2 for j in (1, 2)] if s.top > s.tg else [])
        L = math.hypot(s.D - (0 if s.tg != 1 else s.zg), s.H)
        for t, T in zip(ts, ts[1:]):
            for i in range(ns):
                q = [s.pos(s.w(e) * (2 * k / ns - 1), e) for e, k in ((t, i), (t, i + 1), (T, i + 1), (T, i))]
                poly([s.F.p(*p) for p in q], G.C_GIWA, (0, 1, 0), [(p[0] / 1.35 + .125, e * L / 1.35) for p, e in zip(q, (t, t, T, T))], G.GIWA, True)
        s.L = L
        if not seg: return                           # a minor roof keeps to the painted tiles
        n = int((s.A - .2) / PITCH)
        for i in range(-n, n + 1):
            a = i * PITCH; tm = s.tmax(abs(a) + .1)
            if tm < .04: continue
            k = seg if tm > .6 else max(1, round(seg * tm + .4))
            path = [s.pos(a, tm * j / k, -.01) for j in range(k + 1)]
            path[0] = (path[0][0], path[0][1], path[0][2] + .035)
            sweep(s.F, path, [(-.088, 0), (-.05, .075), (.05, .075), (.088, 0)], G.C_GIWA, acc=G.GIWA, smooth=True,
                  uv=lambda i, j, tm=tm, k=k: [(.125 - .055 + .0367 * b, e * L / 1.35) for b, e in ((j, tm * i / k), (j + 1, tm * i / k), (j + 1, tm * (i + 1) / k), (j, tm * (i + 1) / k))])
            if discs:
                u, y, v = path[0]
                poly([s.F.p(u + x, y + h - .005, v + .012) for x, h in ngon(6, .088)], TILE_L, s.F.d(0, 1))

    def eave(s, ns=8, soffit=.3, col=LIME, rows=1, painted=False):
        """Curved end tiles, the red board under them, and the boarding above the rafters."""
        for i in range(ns):
            p, q = (s.pos(s.A * (2 * k / ns - 1), 0) for k in (i, i + 1))
            d = lambda x, y, v=0.: s.F.p(x[0], x[1] + y, x[2] + v)
            h = s.F.d(0, 1)
            a, b = p[0] / PITCH / 16 + .031, q[0] / PITCH / 16 + .031
            poly([d(p, -.15), d(q, -.15), d(q, .02), d(p, .02)], G.C_WHITE, h, [uvr('tileend', a, 0), uvr('tileend', b, 0), uvr('tileend', b, 1), uvr('tileend', a, 1)])
            poly([d(p, -.15), d(q, -.15), d(q, -.15, -.09), d(p, -.15, -.09)], TILE_D, (0, -1, 0))
            poly([d(p, -.26, -.09), d(q, -.26, -.09), d(q, -.15, -.09), d(p, -.15, -.09)], RED_L, h)
            low = [d(p, -.26, -.09), d(q, -.26, -.09)]
            for j in range(1, rows + 1):             # follows the curve when the ceiling is open to the boards
                t = soffit * j / rows; up = [d(s.pos(s.w(t) * (2 * k / ns - 1), t), -.24) for k in (i, i + 1)]
                poly([low[0], low[1], up[1], up[0]], C_W if painted else col, (0, -1, 0), quad_uv('rafter', p[0] / 4, q[0] / 4) if painted else None); low = up

    def rafters(s, wall, half, pitch=.33, r=.062, square=False, reach=.1, tin=None, dy=-.26, tipcol=0xa9553c, tip=True):
        """Rafters from the wall plate (distance wall, half length half) to the eave, fanning at the corners."""
        m = round(2 * (s.A - .28) / pitch); inner = half - .75
        for i in range(m + 1):
            a = -(s.A - .28) + 2 * (s.A - .28) * i / m
            b = a if abs(a) <= inner or not s.tg else math.copysign(inner + (abs(a) - inner) * (half - .08 - inner) / (s.A - .28 - inner), a)
            e = s.pos(a, 0, dy - r); e = (e[0], e[1], e[2] - reach)
            ti = tin or max(0, (s.D - wall) / (s.D - s.zg) * s.tg if s.tg else 1 - wall / s.D)
            c = s.pos(0, ti); c = (b, c[1] + dy - r + .02, wall)
            if tin: c = s.pos(a * s.w(tin) / s.A, tin, dy - r)      # flying rafters stop on the lower row
            pr = [(-r, r), (-r, -r), (r, -r), (r, r)] if square else [(-r, r * .6), (-r * .62, -r), (r * .62, -r), (r, r * .6)]
            m0 = tuple(np.array(e) + (np.array(c) - e) * min(.4, .11 / max(.2, math.dist(c, e)))) if tip else e
            sweep(s.F, [c, m0], pr, GREEN, caps='' if tip else 'e', capcol=0xb8a97f)
            if tip: sweep(s.F, [m0, e], pr, tipcol, caps='e', capcol=0xb8a97f)


RIDGE = [(-.2, 0), (-.2, .1), (-.15, .1), (-.15, .42), (-.1, .5), (.1, .5), (.15, .42), (.15, .1), (.2, .1), (.2, 0)]


SLIM = [(-.2, 0), (-.16, .1), (-.14, .42), (0, .52), (.14, .42), (.16, .1), (.2, 0)]


def ridge(F, path, sc=1., h=1., lime=True, caps='se', end=True, slim=False, skirt=0.):
    """Stacked ridge tiles: lime bed, courses of flat tile, a roll on top."""
    pr = [(a * sc, b * h) for a, b in (SLIM if slim else RIDGE)]
    pr[0], pr[-1] = (pr[0][0], -skirt), (pr[-1][0], -skirt)      # closes the gap under raised ends
    c = LIME if lime else TILE_L
    sweep(F, path, pr, [c, TILE, TILE_L, TILE_L, TILE, c] if slim else [c, TILE_L, TILE, TILE_L, TILE_D, TILE_L, TILE, TILE_L, c], caps=caps, capcol=TILE)
    for f in () if slim else (.24,):                                # a shadow line between the flat courses
        for s in (-1, 1):
            sweep(F, [(p[0], p[1], p[2]) for p in path], [(s * .15 * sc, f * h), (s * .172 * sc, f * h + .012), (s * .172 * sc, f * h + .035), (s * .15 * sc, f * h + .045)], TILE_L)
    if end:
        for i, w in ((0, 's'), (-1, 'e')):
            if w not in caps: continue
            p, q = np.array(path[i], float), np.array(path[1 if i == 0 else -2], float)
            d = p - q; d[1] = 0; d /= np.linalg.norm(d); side = np.array([-d[2], 0, d[0]])
            o = p + d * .03                          # 망와: upright end tile
            pts = [o + side * x * sc + np.array([0, y * h, 0]) for x, y in ((-.2, .06), (.2, .06), (.22, .46), (.12, .64), (-.12, .64), (-.22, .46))]
            hd = F.d(d[0], d[2]); poly([F.p(*x) for x in pts], TILE_L, hd); poly([F.p(*(x - d * .07)) for x in pts], TILE_D, [-e for e in hd])
            for j in range(6):
                a, b = pts[j], pts[(j + 1) % 6]; m = (a + b) / 2 - (o + np.array([0, .35 * h, 0])); hh = F.d(m[0], m[2])
                poly([F.p(*x) for x in (a, b, b - d * .07, a - d * .07)], TILE, (hh[0], m[1], hh[2]))


def hip(slope, sg=1, t0=.0, t1=None, n=5, sc=.85, h=.72, slim=False):
    t1 = slope.tg if t1 is None else t1
    path = []
    for j in range(n + 1):
        t = t0 + (t1 - t0) * j / n; path.append(slope.pos(sg * slope.w(t), t, -.02))
    ridge(slope.F, path, sc, h, caps='s', slim=slim)


def hip_rafter(s, wall, half, sg=1, r=.12):
    """추녀 with a small tile cap on the end (토수)."""
    e = s.pos(sg * s.A, 0, -.3); f = .12 / s.A
    ti = max(.02, (s.D - wall) / (s.D - s.zg) * s.tg)
    c = s.pos(sg * s.w(ti), ti, -.42)
    p = np.array(e) + (np.array(c) - e) * f
    sweep(s.F, [c, tuple(p)], [(-r, .2), (-r, -.12), (r, -.12), (r, .2)], GREEN_D)
    sweep(s.F, [tuple(np.array(e) + (np.array(c) - e) * f * 2.4), tuple(np.array(e) - (np.array(c) - e) * f * .3)],
          [(-r * 1.15, .1), (-r * 1.15, -.14), (r * 1.15, -.14), (r * 1.15, .1)], TILE_D, closed=True, caps='e', capcol=TILE)


def paljak(F, W, D, ye, yr, xg, tg, lift=.55, bow=.22, ns=8, seg=4, wall=None, rafter=.33, k=.52, brick=True, eave_ns=10, slim=False):
    """Hip-and-gable roof over eaves W x D. wall: (half length, half depth) of the wall plate."""
    H = yr - ye; zg = D / 2 * (1 - tg); out = []; m = 2 if slim else 4
    for a, A, E, x, z, top in ((0, W / 2, D / 2, xg, zg, 1), (math.pi, W / 2, D / 2, xg, zg, 1),
                               (-math.pi / 2, D / 2, W / 2, zg, xg, tg), (math.pi / 2, D / 2, W / 2, zg, xg, tg)):
        S = Slope(turned(F, a), A, E, ye, H, x, z, tg, lift, bow, k, top)
        if top < 1: S.top = tg
        S.tiles(ns if top == 1 else max(4, ns - 2), 3, seg); S.eave(eave_ns if top == 1 else eave_ns - 2, painted=not rafter)
        if wall:
            half, dist = (wall[0], wall[1]) if top == 1 else (wall[1], wall[0])
            if rafter: S.rafters(dist, half, rafter)
            hip_rafter(S, dist, half) if top == 1 else None
            hip_rafter(S, dist, half, -1) if top == 1 else None
        out.append(S)
    for S in out[:2]:
        for sg in (-1, 1):
            hip(S, sg, n=3 if slim else 5, slim=slim)
            ridge(S.F, [S.pos(sg * (xg - .1), tg + (1 - tg) * j / m, -.02) for j in range(m + 1)], .85, .72, caps='s', slim=slim)
            # barge board and its tile edge, standing out from the gable
            pa = [S.pos(sg * (xg + .06), tg + (1 - tg) * j / m) for j in range(m + 1)]
            sweep(S.F, [(p[0] + sg * .0, p[1], p[2]) for p in pa], [(-.05, .03), (-.05, -.42), (.05, -.42), (.05, .03)], RED_D)
    y = lambda t: ye + H * (k * t + (1 - k) * t * t)
    for sg in (-1, 1):                               # recessed gable: brick in courses
        g = sg * (xg - .34); foot = y(tg) - .06; n = 9
        for j in range(n):
            t, T = tg + (1 - tg) * j / n, tg + (1 - tg) * (j + 1) / n
            z0, z1 = zg * (1 - j / n), zg * (1 - (j + 1) / n); q0, q1 = y(t) - .06, y(T) - .06
            rows = max(1, round((q1 - q0) / .16))
            for i in range(rows):
                f0, f1 = i / rows, (i + 1) / rows; a, b = z0 + (z1 - z0) * f0, z0 + (z1 - z0) * f1; h0, h1 = q0 + (q1 - q0) * f0, q0 + (q1 - q0) * f1
                reg, sc = ('ashlar', .78) if brick else ('gable', 4.)
                rr = (0, 1) if brick else (.2 + .7 * f0 * .1, .3)
                poly([F.p(g, h0, -a), F.p(g, h0, a), F.p(g, h1, b), F.p(g, h1, -b)], 0x7b7f86 if brick else C_W, F.d(sg, 0),
                     [uvr(reg, -a / sc, rr[0]), uvr(reg, a / sc, rr[0]), uvr(reg, b / sc, rr[1]), uvr(reg, -b / sc, rr[1])])
        # roof ledge between the gable wall and the side slope
        poly([F.p(g, foot + .02, -zg), F.p(g, foot + .02, zg), F.p(sg * xg, foot + .02, zg), F.p(sg * xg, foot + .02, -zg)], TILE_D, (0, 1, 0))
        ridge(F, [(sg * (xg - .1), foot, -zg), (sg * (xg - .1), foot, zg)], .7, .4, caps='', end=False)
    ridge(F, [((xg + .12) * s, yr - .12 + .22 * abs(s) ** 2.4, 0) for s in (-1, -.72, -.36, 0, .36, .72, 1)], 1.15, 1.2, slim=slim, skirt=.12)
    return out


def turned(F, a, du=0., dv=0.):
    """Frame turned by a about F's origin, then moved du, dv along its own axes."""
    b = math.atan2(F.sa, F.ca) + a; g = Frame(F.x, F.z, b); p = g.p(du, 0, dv)
    return Frame(p[0], p[2], b)


# ── Walls between posts. F: u along the wall, v outwards, wall plane at v = 0 ─────
def frame_bars(F, u0, u1, y0, y1, w=.09, d=.07, col=RED, foot=None):
    box(F, u0, u0 + w, -d, d, y0, y1, col, 'tdl'); box(F, u1 - w, u1, -d, d, y0, y1, col, 'tdr')
    box(F, u0 + w, u1 - w, -d, d, y1 - w, y1, col, 'lrt'); box(F, u0 + w, u1 - w, -d, d, y0, y0 + (foot or w), col, 'lrd')


def lattice(F, u0, u1, y0, y1, v, nv, rows, col=RED_L, both=False):
    """Ttisal lattice: upright bars all over, cross bars in groups; paper behind."""
    if both is False: poly([F.p(u0, y0, v), F.p(u1, y0, v), F.p(u1, y1, v), F.p(u0, y1, v)], PAPER, F.d(0, 1), quad_uv('plaster', u0 / 2, u1 / 2))
    b, d = .009, .022
    for i in range(1, nv + 1):
        u = u0 + (u1 - u0) * i / (nv + 1); box(F, u - b, u + b, v, v + d, y0, y1, col, 'btd')
    for f in rows:
        y = y0 + (y1 - y0) * f; box(F, u0, u1, v, v + d + .004, y - b, y + b, col, 'blr')


ROWS_TALL = (.04, .085, .13, .46, .505, .55, .87, .915, .96)


def leaf(F, u0, u1, y0, y1, v=0., sill=.5, nv=6, ring=True):
    """Door leaf: stiles and rails, a sunk panel below, papered lattice above."""
    w = .06; poly([F.p(u0 - .006, y0, v + .031), F.p(u0 + .006, y0, v + .031), F.p(u0 + .006, y1, v + .031), F.p(u0 - .006, y1, v + .031)], 0x2b1512, F.d(0, 1))
    box(F, u0, u0 + w, v - .025, v + .03, y0, y1, RED, 'tdb'); box(F, u1 - w, u1, v - .025, v + .03, y0, y1, RED, 'tdb')
    for a, b in ((y0, y0 + .09), (y0 + sill, y0 + sill + .07), (y1 - .07, y1)): box(F, u0 + w, u1 - w, v - .025, v + .03, a, b, RED, 'lrb')
    poly([F.p(u0 + w, y0 + .09, v), F.p(u1 - w, y0 + .09, v), F.p(u1 - w, y0 + sill, v), F.p(u0 + w, y0 + sill, v)], RED_D, F.d(0, 1))
    box(F, u0 + w + .05, u1 - w - .05, v, v + .012, y0 + .14, y0 + sill - .05, RED_L, 'b')
    lattice(F, u0 + w, u1 - w, y0 + sill + .07, y1 - .07, v - .004, nv, ROWS_TALL)
    if ring:
        u = u1 - w / 2 if ring > 0 else u0 + w / 2
        box(F, u - .02, u + .02, v + .03, v + .045, y0 + sill + .12, y0 + sill + .24, 0x2e2b28, 'b')


def plaster(F, u0, u1, y0, y1, v=-.03, col=LIME):
    poly([F.p(u0, y0, v), F.p(u1, y0, v), F.p(u1, y1, v), F.p(u0, y1, v)], col, F.d(0, 1), quad_uv('plaster', u0 / 3, u1 / 3))


def door_bay(F, u0, u1, y0, y1, n=4, head=.52):
    """Four leaves under a papered transom."""
    frame_bars(F, u0, u1, y0, y1, .08, .075, foot=.12)
    ym = y1 - head; box(F, u0 + .08, u1 - .08, -.075, .075, ym, ym + .09, RED, 'lr')
    a, b = u0 + .08, u1 - .08; w = (b - a) / n
    for i in range(n):
        leaf(F, a + w * i, a + w * (i + 1), y0 + .12, ym, nv=6 if n > 2 else 8, ring=0 if n > 2 and i in (0, 3) else (1 if i % 2 else -1) * -1)
    k = 2
    for i in range(k):
        p, q = a + (b - a) * i / k, a + (b - a) * (i + 1) / k
        if i: box(F, p - .03, p + .03, -.03, .04, ym + .09, y1 - .08, RED, 'tdb')
        lattice(F, p + .03 * (i > 0), q - .03 * (i < k - 1), ym + .09, y1 - .08, -.004, 11, (.2, .5, .8))


def window_bay(F, u0, u1, y0, y1, sill=.92, head=.52, nv=7):
    """Plaster below a rail, a pair of lattice windows, plaster above."""
    frame_bars(F, u0, u1, y0, y1, .08, .075, foot=.14)
    a, b = u0 + .08, u1 - .08
    box(F, a, b, -.06, .06, y0 + sill, y0 + sill + .11, RED, 'lr'); ym = y1 - head; box(F, a, b, -.06, .06, ym, ym + .09, RED, 'lr')
    plaster(F, a, b, y0 + .14, y0 + sill); plaster(F, a, b, ym + .09, y1 - .08)
    c, w = (a + b) / 2, min(.98, (b - a) / 2 - .16)
    for s in (-1, 1):
        p = c + s * w; box(F, min(p, p + s * .08), max(p, p + s * .08), -.06, .06, y0 + sill + .11, ym, RED, 'td')
        plaster(F, *sorted((p + s * .08, b if s > 0 else a)), y0 + sill + .11, ym)
        q0, q1 = sorted((c, p)); Y0, Y1 = y0 + sill + .11, ym
        for x0, x1, h0, h1 in ((q0, q0 + .05, Y0, Y1), (q1 - .05, q1, Y0, Y1), (q0 + .05, q1 - .05, Y0, Y0 + .05), (q0 + .05, q1 - .05, Y1 - .05, Y1)):
            box(F, x0, x1, -.02, .035, h0, h1, RED_L, 'b')
        lattice(F, q0 + .05, q1 - .05, Y0 + .05, Y1 - .05, .0, nv, (.08, .16, .46, .54, .84, .92))


def wall_bay(F, u0, u1, y0, y1):
    """Plaster in three fields between rails."""
    frame_bars(F, u0, u1, y0, y1, .08, .075, foot=.14)
    a, b, c = u0 + .08, u1 - .08, (u0 + u1) / 2
    for f in (.36, .74): box(F, a, b, -.055, .055, y0 + (y1 - y0) * f, y0 + (y1 - y0) * f + .1, RED, 'lr')
    box(F, c - .05, c + .05, -.055, .055, y0 + .14, y0 + (y1 - y0) * .36, RED, 'td')
    for p, q in ((.14 / (y1 - y0), .36), (.36 + .1 / (y1 - y0), .74), (.74 + .1 / (y1 - y0), 1 - .08 / (y1 - y0))):
        plaster(F, a, b, y0 + (y1 - y0) * p, y0 + (y1 - y0) * q)


def lintel(F, u0, u1, y0, y1, t=.1, col=C_W, inside=True):
    """Painted tie beam (창방), one length of the pattern to a bay."""
    uv = quad_uv('band', 0, 1)
    poly([F.p(u0, y0, t), F.p(u1, y0, t), F.p(u1, y1, t), F.p(u0, y1, t)], 0xc9c9c2, F.d(0, 1), uv)
    if inside: poly([F.p(u0, y0, -t), F.p(u1, y0, -t), F.p(u1, y1, -t), F.p(u0, y1, -t)], 0xb0b0aa, F.d(0, -1), uv)
    for y, s in ((y0, -1), (y1, 1)): poly([F.p(u0, y, -t), F.p(u1, y, -t), F.p(u1, y, t), F.p(u0, y, t)], GREEN_D, (0, s, 0))


BEAK = [(-.3, 0), (.3, 0), (.42, .05), (.56, .17), (.66, .33), (.55, .30), (.42, .27), (.34, .34), (-.3, .34)]


def ikgong(F, u, y, sc=1., t=.13, inner=True):
    """초익공: one curved wing through the post head, bearing block above it."""
    out = [(v * sc, y + h * sc) for v, h in (BEAK if inner else [(max(v, 0), h) for v, h in BEAK])]
    plate(F, out, u, t, GREEN, edge=0x9a5a44)
    box(F, u - .19 * sc, u + .19 * sc, -.19 * sc, .19 * sc, y + .34 * sc, y + .5 * sc, GREEN_D, 't')


def strut(F, u, y0, y1, w=.5, lite=False):
    """화반: flower-shaped board between tie beam and purlin."""
    h = y1 - y0; q = [(-.12, 0), (.12, 0), (.2, .22), (.5, .5), (.34, .8), (.16, 1), (-.16, 1), (-.34, .8), (-.5, .5), (-.2, .22)]
    for s in (1,) if lite else (-1, 1): poly([F.p(u + a * w, y0 + b * h, s * .045) for a, b in q], GREEN, F.d(0, s))
    for i in () if lite else range(10):
        (a, b), (A, B) = q[i], q[(i + 1) % 10]; hh = F.d(B - b, 0)
        poly([F.p(u + a * w, y0 + b * h, -.045), F.p(u + A * w, y0 + B * h, -.045), F.p(u + A * w, y0 + B * h, .045), F.p(u + a * w, y0 + b * h, .045)], 0xb9a47a, (hh[0], -(A - a), hh[2]))
    poly([F.p(u + a * .13, y0 + (.5 + b * .24) * h, .05) for a, b in ngon(8, 1)], 0xa4513d, F.d(0, 1))
    poly([F.p(u + a * .06, y0 + (.5 + b * .11) * h, .055) for a, b in ngon(6, 1)], 0xc9a85e, F.d(0, 1))


PURLIN = lambda r: [(r * math.cos(t), r * math.sin(t)) for t in (math.pi * (1 - .1 + 1.2 * i / 5) for i in range(6))]   # the top is out of sight


def purlin(F, u0, u1, y, r=.13, v=0., plain=False):
    """Round wall plate over a squared bearer, with banded ends."""
    box(F, u0, u1, v - .07, v + .07, y - r - .12, y - r + .04, GREEN, 'tlr')
    e = min(.5, (u1 - u0) * .2)
    if plain: return sweep(F, [(u0, y, v), (u1, y, v)], PURLIN(r), GREEN, smooth=True)
    for a, b, c in ((u0, u0 + e * .4, 0x35567a), (u0 + e * .4, u0 + e, 0xa4553f), (u0 + e, u1 - e, GREEN), (u1 - e, u1 - e * .4, 0xa4553f), (u1 - e * .4, u1, 0x35567a)):
        sweep(F, [(a, y, v), (b, y, v)], PURLIN(r), c, smooth=True)


# ── Lettering ─────────────────────────────────────────────────────────────────
def glyph(F, ch, u, y, v, size, col, font):
    """One character as flat triangles, a little proud of the board. The face is only a stand-in."""
    cu = bpy.data.curves.new('glyph', 'FONT'); cu.body = ch; cu.size = 1; cu.resolution_u = 2; cu.offset = .012
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    ob = bpy.data.objects.new('glyph', cu); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update()
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    P = np.array([p.co[:2] for p in me.vertices]); lo, hi = P.min(0), P.max(0); k = size / max(hi - lo); P = (P - (lo + hi) / 2) * k
    for t in me.loop_triangles: poly([F.p(u + P[i][0], y + P[i][1], v) for i in t.vertices], col, F.d(0, 1))
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)


def board(F, text, w, h, y, v, lean=.16, bg=0x25221f, ink=0xd8d2c2, font='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', size=.7):
    """Plaque with a moulded frame, leaning out at the head. Text runs left to right as given."""
    class Lean:                                      # local frame that follows the lean of the board
        p = staticmethod(lambda a, b, c: F.p(a, b, v + (b - y) * lean + c)); d = staticmethod(F.d)
    B = Lean
    box(B, -w / 2, w / 2, -.05, 0, y - h / 2, y + h / 2, bg)
    f = .09
    for q in ((-w / 2 - f, w / 2 + f, y + h / 2, y + h / 2 + f), (-w / 2 - f, w / 2 + f, y - h / 2 - f, y - h / 2), (-w / 2 - f, -w / 2, y - h / 2, y + h / 2), (w / 2, w / 2 + f, y - h / 2, y + h / 2)):
        box(B, q[0], q[1], -.06, .045, q[2], q[3], 0x7a3a2b)
    n = len(text)
    for i, ch in enumerate(text): glyph(B, ch, (i - (n - 1) / 2) * w / n * .94, y, .006, h * size, ink, font)


# ── Stone ─────────────────────────────────────────────────────────────────────
def podium(F, W, D, courses, foot, cap=.16, over=.05):
    """장대석: courses of long stones over a rough footing, a projecting cap, paving on top."""
    y = courses[-1]
    for j, (a, b) in enumerate(zip([foot] + courses[:-1], courses)):
        last = j == len(courses) - 1; o = over if last else -.015 * (len(courses) - 2 - j)
        box(F, -W / 2 - o, W / 2 + o, -D / 2 - o, D / 2 + o, a, b, STONE if last else (STONE_D if j == 0 else 0xb7b1a5), 'd' if last else 'td', 'ashlar', 5.2, (0, .47) if j % 2 else (.53, 1), STONE_T)
    nu, nv = max(2, round(W / 1.05)), max(2, round(D / 1.05)); t = 0x9a958a
    for i in range(1, nu): u = -W / 2 + W * i / nu; strip(F, (u, -D / 2), (u, D / 2), y + .003, .008, t)
    for i in range(1, nv): v = -D / 2 + D * i / nv; strip(F, (-W / 2, v), (W / 2, v), y + .003, .008, t)


def strip(F, a, b, y, h, col):
    d = np.subtract(b, a); L = math.hypot(*d); n = (-d[1] / L * h, d[0] / L * h)
    poly([F.p(a[0] - n[0], y, a[1] - n[1]), F.p(b[0] - n[0], y, b[1] - n[1]), F.p(b[0] + n[0], y, b[1] + n[1]), F.p(a[0] + n[0], y, a[1] + n[1])], col, (0, 1, 0))


def steps(F, u0, u1, v, tops, foot, tread=.32, cheek=.26):
    """Steps going down in +v from the podium edge v, between sloping cheek stones."""
    for i, y in enumerate(tops):
        box(F, u0, u1, v, v + tread * (i + 1), foot if i == len(tops) - 1 else tops[i + 1] - .02, y, STONE, 'bd', 'ashlar', 6., (0, .47), STONE_T)
    e = v + tread * len(tops) + .12
    for s, u in ((-1, u0), (1, u1)):
        a, b = sorted((u, u + s * cheek)); y = tops[0] + .16
        for x, h in ((a, -1), (b, 1)): poly([F.p(x, foot, v), F.p(x, foot, e), F.p(x, tops[-1] + .06, e), F.p(x, y, v + .12), F.p(x, y, v)], STONE_D, F.d(h, 0))
        poly([F.p(a, y, v + .12), F.p(b, y, v + .12), F.p(b, tops[-1] + .06, e), F.p(a, tops[-1] + .06, e)], STONE_T, (0, 1, 0))
        poly([F.p(a, y, v), F.p(b, y, v), F.p(b, y, v + .12), F.p(a, y, v + .12)], STONE_T, (0, 1, 0))
        poly([F.p(a, foot, e), F.p(b, foot, e), F.p(b, tops[-1] + .06, e), F.p(a, tops[-1] + .06, e)], STONE, F.d(0, 1))


# ── Export ────────────────────────────────────────────────────────────────────
def export(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    img = lambda n: bpy.data.images.load(str(Path('public/models/heroes/tex', n + '.jpg').resolve()))
    a, g = img('palace-atlas'), img('palace-giwa'); a.name, g.name = 'palace-atlas', 'palace-giwa'
    lift = float(os.environ.get('LIFT', 0))          # only to see the foot of the model over a flat preview ground
    if lift:
        for acc in (G.ATL, G.GIWA): acc.v = [(x, y + lift, z) for x, y, z in acc.v]
    obs = [G.make_obj('palace_atlas', G.ATL, G.material('Palace_Atlas', a, .82)),
           G.make_obj('palace_giwa', G.GIWA, G.material('Palace_Giwa', g, .74), smooth=True)]
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    share(path)
    tex = Path(path).parent / 'tex'                  # the compressor resolves the shared pictures beside the file
    if not tex.exists(): tex.symlink_to(Path('public/models/heroes/tex').resolve())


def share(path):
    """Point the two pictures at the files under tex/ instead of carrying copies (same as share-textures.mjs)."""
    import json
    import struct
    b = Path(path).read_bytes(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    drop = {im['bufferView'] for im in j['images']}
    for im in j['images']: im.pop('bufferView'); im['uri'] = f"tex/{im['name']}.jpg"
    out, keep, remap = b'', [], {}
    for i, v in enumerate(j['bufferViews']):
        if i in drop: continue
        o = v.get('byteOffset', 0); remap[i] = len(keep); d = bin_[o:o + v['byteLength']]; v['byteOffset'] = len(out); out += d + b'\0' * (-len(d) % 4); keep.append(v)
    j['bufferViews'] = keep; j['buffers'] = [{'byteLength': len(out)}]
    for a in j['accessors']: a['bufferView'] = remap[a['bufferView']]
    js = json.dumps(j, ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
    Path(path).write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + out)


# ── The building ──────────────────────────────────────────────────────────────
def post_office():
    F = Frame(0., -.12, math.atan2(-1.31, 15.7))
    W, D, floor = 14.1, 8.8, .78
    podium(F, 15.65, 10.4, [.26, .52, floor], -.74)
    steps(F, -1.35, 1.35, 5.2 + .05, [.58, .39, .2], -.35)
    us = [-W / 2 + W * i / 5 for i in range(6)]; vs = [-D / 2 + D * i / 3 for i in range(4)]
    r, head = .17, floor + 2.95                      # head: top of the tie beam
    ye, yr = 4.42, 8.75
    pl = head + .62                                  # centre of the wall plate
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            if 0 < i < 5 and 0 < j < 3: continue
            post(F, u, v, floor, head, r, round_=(j == 0 or (j == 3 and i in (0, 5))))
    for a, half, d, line, kind in ((0, W / 2, D / 2, us, 'wdddw'), (math.pi, W / 2, D / 2, us, 'pwwwp'),
                                   (-math.pi / 2, D / 2, W / 2, vs, 'wdw'), (math.pi / 2, D / 2, W / 2, vs, 'wpw')):
        E = turned(F, a, 0, d)
        for i, k in enumerate(kind):
            u0, u1 = line[i] + r * .8, line[i + 1] - r * .8; y1 = head - .27
            box(E, u0 - .02, u1 + .02, -.11, .13, floor, floor + .1, STONE_D, 'dlr', topcol=STONE)
            {'d': door_bay, 'w': window_bay, 'p': wall_bay}[k](E, u0, u1, floor + .1, y1)
            lintel(E, line[i], line[i + 1], y1, head, .11, inside=False)
            c = (line[i] + line[i + 1]) / 2; strut(E, c, head, pl - .25)
            plaster(E, line[i], line[i + 1], head, pl - .2, -.06, 0x9fa58f)
            purlin(E, line[i], line[i + 1], pl)
            plaster(E, line[i], line[i + 1], pl + .05, pl + .74, -.09)
        for i, u in enumerate(line):
            if 0 < i < len(line) - 1 or abs(a) < 4 and a in (0, math.pi): ikgong(E, u, head, .74, inner=False)
            if i in (0, len(line) - 1) and a not in (0, math.pi): ikgong(E, u, head, .74, inner=False)
        for s in (-1, 1): sweep(E, [(s * half, pl, 0), (s * (half + .42), pl, 0)], ngon(8, .13), 0x35567a, closed=True, caps='e', capcol=0xc9b98f)
    paljak(F, 17.75, 12.35, ye, yr, 5.95, .5, lift=.52, bow=.22, wall=(W / 2, D / 2), seg=3)
    # The road is on the east: the plaque hangs there, in front of the bracket course
    E = turned(F, -math.pi / 2, 0, W / 2)
    board(E, '局總征郵', 1.9, .56, head + .12, .62, .22)


def build(path):
    post_office(); export(path)


if __name__ == '__main__':
    export_hero(build, 'palace-ujeongchongguk')
