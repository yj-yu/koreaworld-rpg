"""의릉과 태릉: 위성 영상의 실제 배치대로 다시 놓은 조선왕릉 두 곳.

Uireung (palace-uireung) and Taereung (palace-taereung), laid out as the satellite picture shows them.

    /tmp/bv/bin/python scripts/blender/gen_hero_royal_tombs_uireung_taereung.py -- OUT_DIR [uireung taereung]

writes OUT_DIR/palace-<id>.glb (quantised) and OUT_DIR/palace-<id>.json with the matching colliders (coll),
walked surfaces (plat), far shapes, h and exclusionPoly. Without -- it writes to build/royal-tombs.
After installing a GLB run share-textures.mjs and watermark-assets.mjs --register.

Layout sources (looked at, nothing stored): Esri World Imagery, for every plan position, axis and size below;
general knowledge and the earlier notes in data/palaces/sites.json for what stands there: Uireung (1724, King Gyeongjong at the back,
Queen Seonui lower down the same ridge; only the king's mound has the curved wall, neither has a screen
of carved slabs, both have stone railings) and Taereung (1565, Queen Munjeong; screen slabs, railing, curved wall).
Heights follow the game terrain (scripts/palaces/sample-dem.mjs).
Estimates: all heights, mound radii to about 0.7 m, the lateral place of figures hidden by trees or shadow (the pair
on the visible side is mirrored), and the red gate of Taereung, which trees cover: it stands where the paved spirit
path leaves the clearing plus a few metres. The spirit path of Uireung also lies on the footway of the map data (OpenStreetMap).

The carved figures, halls and gates are the shared royal tomb parts of gen_palaces.py. This file owns the plan,
the ground forms (low kerbed grass steps with banks that run into the slope, as at the real tombs, with no stairs),
the paved ways and the colliders. Do not rebuild these two with gen_palaces.py: it would put the old plan back.
"""
import inspect
import json
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
import gen_palaces as gp  # noqa: E402

ROOT = gp.ROOT
KX, KZ, LAT0, LON0 = 88237.38064104556, 110950, 37.5665, 126.978
PI = math.pi

# All plan positions are metres from the landmark origin (x east, z south). up = angle of the axis, shrine to mound.
SITES = {
    'uireung': dict(
        lat=37.60386, lon=127.05755, up=math.radians(153.0),
        # T shaped shrine: origin of its frame, hall width, hall depth, porch depth, stone terrace in front of the porch
        shrine=dict(at=(2.75, 1.62), Wm=13.8, Dm=7.0, Dp=7.8, front=8.1),
        apron=(3.6, 7.5),                      # lower paved strip on the north side and in front of the terrace
        bigak=dict(at=(-20.8, -13.6), a=math.radians(63.0)),
        gate=(64.8, -33.6), path=[(63.4, -32.9), (23.8, -11.6)], lanes=1.0,
        paving=[],
        mounds=[
            dict(name='선의왕후', at=(-40.2, 24.4), R=4.6, H=3.2, screen=False, wall=None, half=9.8, back=9.0, sc=.85, lod='medium',
                 kerb=(-9.0, -12.1, -15.0), mang=(-7.9, 6.4), lantern=-10.0, mun=(-10.9, 6.4), mu=(-13.6, 6.5), horse=1.9,
                 beasts=[(-3.4, 6.5, 1), (.2, 6.5, 1), (3.8, 6.5, 1), (6.9, 3.1, 0)]),
            dict(name='경종', at=(-74.5, 42.2), R=4.8, H=3.3, screen=False, half=9.8, back=11.4, sc=.85, lod='medium',
                 wall=[(-8.0, 7.7), (5.2, 7.7), (9.7, 3.9)],
                 kerb=(-9.0, -12.1, -15.0), mang=(-7.6, 6.0), lantern=-10.0, mun=(-10.9, 6.4), mu=(-13.6, 6.5), horse=1.9,
                 beasts=[(-3.6, 6.5, 1), (0, 6.5, 1), (3.5, 6.5, 1), (7.1, 3.0, 0)]),
        ],
        clear=[(-34, -35), (35, -51), (50, -56), (82, -47), (82, -38), (66, -19), (62, -5), (38, -8), (23, 12), (10, 25),
               (-9, 24), (-36, 40), (-49, 43), (-50, 59), (-58, 67), (-79, 60), (-88, 48), (-98, 38), (-61, 9), (-31, -7), (-43, -25)]),
    'taereung': dict(
        lat=37.63357, lon=127.09726, up=math.radians(-106.15),
        shrine=dict(at=(5.97, -2.09), Wm=11.4, Dm=6.6, Dp=5.2, front=2.05),
        apron=None,
        bigak=dict(at=(45.9, -21.6), a=math.radians(-8.0)),
        gate=(29.2, 56.4), path=[(28.6, 55.0), (23.2, 40.0), (18.5, 27.7), (10.6, 9.4)], lanes=1.32,
        paving=[[(14.6, -3.4), (39.3, -8.7), (40.8, 1.4), (15.6, 4.8)]],   # flagged court east of the shrine
        mounds=[
            dict(name='태릉', at=(-30.8, -121.8), R=5.2, H=3.7, screen=True, half=11.6, back=14.6, sc=1.05,
                 wall=[(-12.9, 10.1), (8.9, 10.1), (11.9, 6.3), (13.0, 2.0)],
                 kerb=(-13.4, -19.4, -26.0), mang=(-10.9, 5.0), lantern=-15.0, mun=(-16.6, 5.4), mu=(-22.8, 5.5), horse=2.1,
                 beasts=[(-5.8, 8.0, 1), (.2, 8.0, 1), (5.4, 7.9, 1), (9.2, 3.9, 0)]),
        ],
        clear=[(-51, -143), (-22, -146), (-15, -120), (-14, -101), (-4, -78), (3, -46), (11, -42), (22, -26), (36, -30), (54, -30),
               (55, -14), (46, 12), (36, 20), (29, 34), (36, 52), (33, 61), (21, 61), (13, 38), (4, 17), (-18, 14), (-23, -12), (-31, -24),
               (-25, -50), (-33, -86), (-44, -110)]),
}


def patched_shrine():
    """royal_jeongjagak with the plan given by the site instead of clamped from a footprint, and only the hall solid."""
    src = inspect.getsource(gp.royal_jeongjagak)
    for old, new in (
        ('W_m = max(10.2, min(14.8, span_u * 0.86))', "W_m = b['Wm']"),
        ('D_m = max(5.4, min(7.2, span_v * 0.42))', "D_m = b['Dm']"),
        ('D_p = max(4.4, min(6.0, span_v * 0.36))', "D_p = b['Dp']"),
        ('wv1 = v_p1 + 2.05', "wv1 = v_p1 + b['front']"),
        ('add_coll(F, -wu, wu, wv0, wv1, yr_m + 0.6)', 'add_coll(F, -W_m / 2 - .2, W_m / 2 + .2, v_m0 - .2, v_m1 + .2, yr_m + 0.6)'),
    ):
        assert src.count(old) == 1, old
        src = src.replace(old, new)
    ns = {}
    exec(compile(src, 'royal_jeongjagak (site plan)', 'exec'), gp.__dict__, ns)
    return ns['royal_jeongjagak']


class Ground:
    """Game terrain around the origin: heights relative to the origin, from a 2 m grid."""

    def __init__(self, s, x0, x1, z0, z1, step=2.0):
        self.x0, self.z0, self.st = x0, z0, step
        self.nx, self.nz = int((x1 - x0) / step) + 2, int((z1 - z0) / step) + 2
        ox, oz = (s['lon'] - LON0) * KX, (LAT0 - s['lat']) * KZ
        q = [[ox, oz]] + [[ox + x0 + i * step, oz + z0 + j * step] for j in range(self.nz) for i in range(self.nx)]
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(q), capture_output=True, text=True, check=True)
        h = json.loads(r.stdout)
        self.base, self.h = h[0], [v - h[0] for v in h[1:]]

    def __call__(self, x, z):
        a, b = (x - self.x0) / self.st, (z - self.z0) / self.st
        i, j = min(self.nx - 2, max(0, int(a))), min(self.nz - 2, max(0, int(b)))
        a, b, H, n = min(1, max(0, a - i)), min(1, max(0, b - j)), self.h, self.nx
        return (H[j * n + i] * (1 - a) + H[j * n + i + 1] * a) * (1 - b) + (H[j * n + n + i] * (1 - a) + H[j * n + n + i + 1] * a) * b

    def hi(self, x, z, r=1.7):
        """Highest ground close by, for coarse surfaces that must not let the terrain through between their corners."""
        return max(self(x + a * r, z + b * r) for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (.7, -.7), (-.7, .7), (-.7, -.7)))

    def of(self, F):
        return lambda u, v: self(F.p(u, 0, v)[0], F.p(u, 0, v)[2])


PLAT = []
TURF = 0x6c7648


def r3(v):
    return round(v, 3) + 0.0


def flat(F, pts, y):
    PLAT.append({'pts': [[r3(F.p(u, 0, v)[0]), r3(F.p(u, 0, v)[2])] for u, v in pts], 'slope': [r3(y), 0, 0]})


def rect(F, u0, u1, v0, v1, y):
    flat(F, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y)


def tilted(P):
    """Walked plane through the corners P (x, y, z), least squares when there are four."""
    n = len(P); mx, my, mz = (sum(p[i] for p in P) / n for i in range(3))
    sxx = sum((p[0] - mx) ** 2 for p in P); szz = sum((p[2] - mz) ** 2 for p in P); sxz = sum((p[0] - mx) * (p[2] - mz) for p in P)
    sxy = sum((p[0] - mx) * (p[1] - my) for p in P); szy = sum((p[2] - mz) * (p[1] - my) for p in P)
    d = sxx * szz - sxz * sxz
    gx, gz = (sxy * szz - szy * sxz) / d, (szy * sxx - sxy * sxz) / d
    PLAT.append({'pts': [[r3(p[0]), r3(p[2])] for p in P], 'slope': [r3(my), round(gz, 5), r3(-mz), round(gx, 5), r3(-mx)]})


def stairs_plat(F, axis, c, w, a0, a1, y0, y1):
    """Flight as one ramp from (a0, y0) out to (a1, y1); axis 'v' or 'u', c = middle of the flight across it."""
    q = [(a0, c - w, y0), (a0, c + w, y0), (a1, c + w, y1), (a1, c - w, y1)]
    tilted([F.p(b, y, a) if axis == 'v' else F.p(a, y, b) for a, b, y in q])


# == paved ways ==
def way(points, lanes, ground, step=2.6, cap=0.0):
    """Ribbon along points; lanes = [(v0, v1, height above ground, colour)], each edge laid on the ground under it."""
    st = []
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        L = math.hypot(x1 - x0, z1 - z0); n = max(1, round(L / step))
        st += [(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n) for k in range(n)]
    st.append(points[-1])
    fr = []
    for i, (x, z) in enumerate(st):
        a, b = st[max(0, i - 1)], st[min(len(st) - 1, i + 1)]
        L = math.hypot(b[0] - a[0], b[1] - a[1]); fr.append((x, z, -(b[1] - a[1]) / L, (b[0] - a[0]) / L))
    vs = [l[0] for l in lanes] + [lanes[-1][1]]
    # the bed: a smooth cross section that clears the terrain at every lane edge
    P = lambda i, v, y: (fr[i][0] + fr[i][2] * v, y, fr[i][1] + fr[i][3] * v)
    G = [[ground(P(i, v, 0)[0], P(i, v, 0)[2]) for v in vs] for i in range(len(st))]
    s = 0
    for i in range(len(st) - 1):
        L = math.hypot(st[i + 1][0] - st[i][0], st[i + 1][1] - st[i][1])
        uv = lambda k, t: gp.uvr('ashlar', (s + k * L) / 3.2 % 1 * .5 + k * 0, t)
        side = (fr[i][2], 0, fr[i][3]); back = (-fr[i][2], 0, -fr[i][3])
        for k, (v0, v1, d, col) in enumerate(lanes):
            q = [P(i, v0, G[i][k] + d), P(i, v1, G[i][k + 1] + d), P(i + 1, v1, G[i + 1][k + 1] + d), P(i + 1, v0, G[i + 1][k] + d)]
            gp.ATL.poly(q, col, gp.quad_uv('ashlar', 0, L / 3.2), (0, 1, 0))
            if k + 1 < len(lanes) and abs(lanes[k + 1][2] - d) > .02:
                e = lanes[k + 1][2]; lo, hi = min(d, e), max(d, e)
                gp._wpoly(gp.ATL, [P(i, v1, G[i][k + 1] + lo), P(i + 1, v1, G[i + 1][k + 1] + lo), P(i + 1, v1, G[i + 1][k + 1] + hi), P(i, v1, G[i][k + 1] + hi)],
                          gp.C_RT_STONE_D, side if d > e else back)
        for v, k, d, n in ((vs[0], 0, lanes[0][2], back), (vs[-1], len(vs) - 1, lanes[-1][2], side)):
            gp._wpoly(gp.ATL, [P(i, v, G[i][k] - .5), P(i + 1, v, G[i + 1][k] - .5), P(i + 1, v, G[i + 1][k] + d), P(i, v, G[i][k] + d)], gp.C_RT_STONE_D, n)
        s += L
    for i, sg in ((0, -1), (len(st) - 1, 1)):
        n = (sg * fr[i][3], 0, -sg * fr[i][2])
        for k, (v0, v1, d, col) in enumerate(lanes):
            gp._wpoly(gp.ATL, [P(i, v0, G[i][k] - .5), P(i, v1, G[i][k + 1] - .5), P(i, v1, G[i][k + 1] + d), P(i, v0, G[i][k] + d)], gp.C_RT_STONE_D, n)
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        L = math.hypot(x1 - x0, z1 - z0); nx, nz = -(z1 - z0) / L, (x1 - x0) / L
        mean = sum((l[1] - l[0]) * l[2] for l in lanes) / (vs[-1] - vs[0])
        PLAT.append({'pts': [[r3(a), r3(b)] for a, b in ((x0 + nx * vs[0], z0 + nz * vs[0]), (x0 + nx * vs[-1], z0 + nz * vs[-1]),
                                                          (x1 + nx * vs[-1], z1 + nz * vs[-1]), (x1 + nx * vs[0], z1 + nz * vs[0]))], 'd': r3(mean)})


# spirit lane on the left going in, king's lane one step lower on the right. High enough to cover the map's own path (c_14_-9).
SPIRIT = lambda k: [(-1.75 * k, -1.5 * k, .28, gp.C_RT_STONE_L), (-1.5 * k, -.1 * k, .24, 0xc9c2b5), (-.1 * k, 1.28 * k, .16, gp.C_RT_STONE_M), (1.28 * k, 1.53 * k, .20, gp.C_RT_STONE_L)]


def court(q, ground, d=.10, n=9, m=4):
    """Flagstones over a four cornered court, laid on the ground, with a stone kerb round it."""
    at = lambda i, j: tuple((q[0][c] * (1 - i / n) + q[1][c] * i / n) * (1 - j / m) + (q[3][c] * (1 - i / n) + q[2][c] * i / n) * j / m for c in (0, 1))
    P = {(i, j): (at(i, j)[0], ground.hi(*at(i, j), 1.2) + d, at(i, j)[1]) for i in range(n + 1) for j in range(m + 1)}
    for i in range(n):
        for j in range(m):
            col = (0xa8a294, 0xb0a999, 0x9f998c)[(i * 2 + j) % 3]
            gp.ATL.poly([P[i, j], P[i + 1, j], P[i + 1, j + 1], P[i, j + 1]], col, gp.quad_uv('ashlar', 0, 1), (0, 1, 0))
    cx, cz = (sum(p[c] for p in q) / 4 for c in (0, 1))
    ring = [(i, 0) for i in range(n)] + [(n, j) for j in range(m)] + [(i, m) for i in range(n, 0, -1)] + [(0, j) for j in range(m, 0, -1)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        A, B = P[a], P[b]; L = math.hypot(B[0] - A[0], B[2] - A[2])
        F = gp.Frame((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, math.atan2(B[2] - A[2], B[0] - A[0]))
        out = F.d(0, 1); s = 1 if out[0] * (F.x - cx) + out[2] * (F.z - cz) > 0 else -1
        up = lambda p, k, v: (p[0] + F.d(0, 1)[0] * v, p[1] + k, p[2] + F.d(0, 1)[2] * v)
        gp._wpoly(gp.ATL, [up(A, .05, 0), up(B, .05, 0), up(B, .05, .3 * s), up(A, .05, .3 * s)], gp.C_RT_STONE_L, (0, 1, 0))
        gp._wpoly(gp.ATL, [up(A, -.6, .3 * s), up(B, -.6, .3 * s), up(B, .05, .3 * s), up(A, .05, .3 * s)], gp.C_RT_STONE_D, (out[0] * s, 0, out[2] * s))
    PLAT.append({'pts': [[r3(x), r3(z)] for x, z in q], 'd': r3(d)})


# == shrine ==
def shrine(s, ground):
    p = s['shrine']; a_tr = s['up'] + PI / 2
    F = gp.Frame(*p['at'], a_tr); g = ground.of(F)
    vc = -p['Dp'] * .35; v0, v1 = vc - p['Dm'] / 2, vc + p['Dm'] / 2; vp = v1 + p['Dp']
    wu, wv0, wv1 = p['Wm'] / 2 + 2.35, v0 - 1.65, vp + p['front']
    us, vs = [-wu + 2 * wu * i / 6 for i in range(7)], [wv0 + (wv1 - wv0) * i / 8 for i in range(9)]
    H = [g(u, v) for u in us for v in vs]
    b = dict(poly=[(F.p(u, 0, v)[0], F.p(u, 0, v)[2]) for u, v in ((-wu, -wu), (wu, -wu), (wu, wu), (-wu, wu))], tombAxis=s['up'],
             g0=min(H), g1=max(H), gMin=min(H), gMax=max(H), gCtr=sorted(H)[len(H) // 2], gYegam=g(-wu - 2.35, wv0 - 1.15), **p)
    top = patched_shrine()(b, lod='high')
    yw = max(b['gCtr'] + .92, b['gMax'] + .38); yf = yw + .36
    n = max(3, min(6, int(round((yw - b['gMin']) / .30)))); g0 = b['gMin']
    rect(F, -wu - .14, wu + .14, wv0 - .14, wv1 + .14, yw)
    rect(F, -p['Wm'] / 2 - .25, p['Wm'] / 2 + .25, v0 - .2, v1 + .05, yf)
    wp = max(4.6, min(6.2, p['Wm'] * .46)) / 2
    rect(F, -wp - .2, wp + .2, v1 + .05, vp + .2, yf - .04)
    for su in (-1, 1): gp.add_coll(F, *sorted((su * (wp + .04), su * (wp + .24))), v1 + .3, vp - .2, yf + 1.0)
    vd = v1 + p['Dp'] * .45; e = n * .38
    stairs_plat(F, 'v', -.55, 1.15, wv1 + .14, wv1 + .22 + e, yw, g0)
    for su in (-1, 1): stairs_plat(F, 'u', vd, 1.1, su * (wu + .14), su * (wu + .22 + e), yw, g0)
    m = max(2, n - 1); stairs_plat(F, 'v', 0, 1.0, wv0 - .14, wv0 - .22 - m * .36, yw, b['gCtr'])
    if s['apron']:                                       # low paved strip that wraps the terrace, level with the ground
        side, front = s['apron']; q = lambda u, v: (F.p(u, 0, v)[0], F.p(u, 0, v)[2])
        # north is -u at Uireung (seen from the mound the right hand side)
        sg = -1 if F.d(-1, 0)[2] < 0 else 1
        court([q(sg * (wu + side), wv1 + front), q(-sg * (wu - 3.0), wv1 + front), q(-sg * (wu - 3.0), wv1 + .1), q(sg * (wu + side), wv1 + .1)], ground, n=7, m=3)
        court([q(sg * (wu + side), wv1 - .5), q(sg * (wu + .1), wv1 - .5), q(sg * (wu + .1), vd + 1.6), q(sg * (wu + side), vd + 1.6)], ground, n=1, m=5)
    return top


# == burial ground ==
def burial(s, m, ground):
    F = gp.Frame(*m['at'], s['up']); g = ground.of(F)
    R, H, W, sc = m['R'], m['H'], m['half'], m['sc']; k0, k1, k2 = m['kerb']; B = m['back']
    rail = R + 1.0
    top_of = lambda ua, ub, w: max(g(ua + (ub - ua) * i / 5, -w + 2 * w * j / 8) for i in range(6) for j in range(9))
    y2 = top_of(k2, k1, m['mu'][1] + m['horse'] + .6) + .12
    y1 = max(y2 + .45, top_of(k1, k0, m['mun'][1] + m['horse'] + .6) + .12)
    disc = max(g(q * (rail + .4) * math.cos(a * PI / 8), q * (rail + .4) * math.sin(a * PI / 8)) for a in range(16) for q in (.5, 1))
    y0 = max(y1 + .5, disc + .12)
    tiers = [(k0, B, y0), (k1, k0, y1), (k2, k1, y2)]

    def level(u):
        return y0 if u >= k0 else y1 if u >= k1 else y2

    def ty(u, v, y):                                      # the step itself, or the slope where that is higher
        p = F.p(u, 0, v)
        return max(y, ground.hi(p[0], p[2], 2.0) + .12)

    BANK = ((0, 1), (2.0, .70), (4.2, .30), (6.4, None))

    def edge(u, v, y, k):
        p = F.p(u, 0, v); q = g(u, v)
        return q - .45 if k is None else max(q, ground.hi(p[0], p[2], 1.4)) + .08 + max(0, y - q - .1) * k

    def cells(us, vs, f, walk=None):
        P = [[F.p(u, f(i, j), v) for j, v in enumerate(vs)] for i, u in enumerate(us)]
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]
                gp._wpoly(gp.ATL, q, TURF, (0, 1, 0), smooth=True)
                if walk and walk(i, j): tilted(q)

    inner = [-W, -W * .72, -W * .4, 0, W * .4, W * .72, W]
    for t, (a, b, y) in enumerate(tiers):
        lo = tiers[t + 1][2] if t < 2 else None
        n = max(1, round((b - a) / 4.2)); us = [a + (b - a) * i / n for i in range(n + 1)]
        lift = lambda i, j: ty(us[i], inner[j], y)
        cells(us, inner, lift, lambda i, j: max(lift(p, q) for p in (i, i + 1) for q in (j, j + 1)) > y + .03)
        rect(F, a, b, -W, W, y)
        for sv in (-1, 1):                                # grass banks at the sides
            vs = [sv * (W + o) for o, _ in BANK]
            if t == 2: us = [a - .75] + us[1:]
            cells(us, vs, lambda i, j: edge(us[i], vs[j], ty(us[i], sv * W, y), BANK[j][1]) if j else ty(us[i], sv * W, y),
                  lambda i, j: j < 2 and y - g(us[i], vs[j]) > .5)
            if t < 2:                                     # close the fall of the bank against the next step down
                low = [edge(a, v, ty(a, sv * W, lo), k) if o else ty(a, sv * W, lo) for v, (o, k) in zip(vs, BANK)]
                high = [edge(a, v, ty(a, sv * W, y), k) if o else ty(a, sv * W, y) for v, (o, k) in zip(vs, BANK)]
                for j in range(3):
                    q = [(vs[j], low[j] - .1), (vs[j + 1], low[j + 1] - .1), (vs[j + 1], high[j + 1]), (vs[j], high[j])]
                    if high[j] - low[j] > .02: gp._wpoly(gp.ATL, [F.p(a, h, v) for v, h in (q if high[j + 1] - low[j + 1] > .02 else q[:2] + q[3:])], TURF, F.d(-1, 0))
        # low dressed kerb at the front of the step
        nseg = 6
        for j in range(nseg):
            va, vb = -W + 2 * W * j / nseg, -W + 2 * W * (j + 1) / nseg
            ya, yb = ty(a, va, y), ty(a, vb, y)
            fa, fb = [(max(lo, g(a, v) + .16) if lo is not None else y - .45) - .12 for v in (va, vb)]
            gp.ATL.poly([F.p(a - .3, fa, va), F.p(a - .3, fb, vb), F.p(a - .3, yb + .07, vb), F.p(a - .3, ya + .07, va)], gp.C_RT_STONE_M,
                        gp.quad_uv('ashlar', 0, (vb - va) / 3.6), F.d(-1, 0))
            gp._wpoly(gp.ATL, [F.p(a - .3, ya + .07, va), F.p(a + .14, ya + .07, va), F.p(a + .14, yb + .07, vb), F.p(a - .3, yb + .07, vb)], gp.C_RT_STONE_L, (0, 1, 0))
            gp._wpoly(gp.ATL, [F.p(a + .14, ya - .1, va), F.p(a + .14, yb - .1, vb), F.p(a + .14, yb + .07, vb), F.p(a + .14, ya + .07, va)], gp.C_RT_STONE_M, F.d(1, 0))
        for sv in (-1, 1):
            q = ty(a, sv * W, y)
            gp._wpoly(gp.ATL, [F.p(a - .3, q - 1.0, sv * W), F.p(a + .14, q - 1.0, sv * W), F.p(a + .14, q + .07, sv * W), F.p(a - .3, q + .07, sv * W)], gp.C_RT_STONE_M, F.d(0, sv))
    # grass slope in front and behind, with the corners closed by the side banks' own fall
    wide = [-W - 6.4, -W - 4.2, -W - 2.0] + inner + [W + 2.0, W + 4.2, W + 6.4]
    K = {6.4: None, 4.2: .30, 2.0: .70}
    for a, d, y in ((k2 - .28, -1, y2 - .42), (B, 1, y0)):
        off = [0, 2.4, 5.0, 8.0]; fall = [1, .66, .28, None]
        us = [a + d * o for o in off]

        def f(i, j):
            v = wide[j]; o = abs(v) - W; c = max(-W, min(W, v)); k = fall[i]
            if o > .1:
                kv = K[min(K, key=lambda q: abs(q - o))]
                k = None if k is None or kv is None else k * kv
            q = g(us[i], v)
            if k is None: return q - .45
            p = F.p(us[i], 0, v); h = ground.hi(p[0], p[2], 1.4) + .08
            return max(h, q + .1 + max(0, ty(a, c, y) + (.36 if d < 0 and o > -.1 else 0) - q - .1) * k)
        cells(us, wide, f, lambda i, j: i < 2 and 2 < j < len(wide) - 4 and f(i, j) - g(us[i], wide[j]) > .5)

    # mound, railing and, at Taereung, the carved screen
    gp._rt_bongbun_assembly(F, 0, 0, R, H, y0, m['screen'], False, m.get('lod', 'high'))
    railing(F, rail + (.25 if m['screen'] else 0), y0)
    gp._rt_honyuseok(F, -(rail + (1.65 if m['screen'] else 1.15)), 0, y0, sc=sc * .82, lod='high')
    for i, (u, v, side) in enumerate(m['beasts']):
        for sv in (-1, 1):
            fn = gp._rt_seokho if i % 2 else gp._rt_seokyang
            fn(F, u, sv * v, ty(u, sv * v, y0), face_da=sv * PI / 2 if side else 0, sc=sc * .8, lod=m.get('lod', 'high'))
    top = y0 + H + 1.2
    if m['wall']:
        half = m['wall']; arc = [(u, -v) for u, v in half] + [(u, v) for u, v in half[::-1]]
        fine = []
        for (a, b), (c, d) in zip(arc, arc[1:]):
            n = max(1, round(math.hypot(c - a, d - b) / 3.4)); fine += [(a + (c - a) * i / n, b + (d - b) * i / n) for i in range(n)]
        fine.append(arc[-1]); hy = lambda u, v: ty(u, v, y0)
        top = max(top, gp._rt_gokjang(F, fine, g, hy))
        for (a, b), (c, d) in zip(arc, arc[1:]):
            L = math.hypot(c - a, d - b); q = gp._rt_local_frame(F, (a + c) / 2, (b + d) / 2, math.atan2(d - b, c - a))
            gp.add_coll(q, -L / 2 - .2, L / 2 + .2, -.4, .4, max(hy(a, b), hy(c, d)) + 2.4)

    u, v = m['mang']
    for sv in (-1, 1): gp._rt_mangjuseok(F, u, sv * v, ty(u, sv * v, y0), sc=sc, lod='high', seho_side=-sv)
    gp._rt_jangmyeongdeung(F, m['lantern'], 0, ty(m['lantern'], 0, y1), shape='octagonal', sc=sc, lod='high')
    for (u, v), y, man in ((m['mun'], y1, gp._rt_muninseok), (m['mu'], y2, gp._rt_muinseok)):
        for sv in (-1, 1):
            man(F, u, sv * v, y, face_da=-sv * PI / 2, sc=sc, lod='high')
            gp._rt_seokma(F, u + .2, sv * (v + m['horse']), y, face_da=-sv * PI / 2, sc=sc, lod=m.get('lod', 'high'))
            gp.add_coll(F, u - .6, u + .75, *sorted((sv * (v - .55), sv * (v + m['horse'] + .9))), y + 3.0 * sc)
    # colliders: the ring of the railing as an octagon, then the single stones
    rr = rail + (.45 if m['screen'] else .2)
    gp.COLL.append({'pts': [[round(c, 2) for c in (F.p(rr * math.cos(a * PI / 4 + PI / 8), 0, rr * math.sin(a * PI / 4 + PI / 8))[0::2])] for a in range(8)], 'h': round(y0 + H + .3, 2)})
    lu = m['lantern']; gp.add_coll(F, lu - .8 * sc, lu + .8 * sc, -.8 * sc, .8 * sc, y1 + 3.4 * sc)
    for sv in (-1, 1):
        u, v = m['mang']; gp.add_coll(F, u - .5, u + .5, sv * v - .5, sv * v + .5, ty(u, sv * v, y0) + 4 * sc)
    gp.FAR.append(('b', m['at'][0], y0 - .3, m['at'][1], 1.7 * R, H + .6, 1.7 * R, -s['up']))
    return top


def railing(F, rn, y):
    """Twelve sided stone railing: posts with lotus buds, one round-shouldered rail and a small middle post each."""
    P = [(rn * math.cos(2 * PI * j / 12 + PI / 12), rn * math.sin(2 * PI * j / 12 + PI / 12)) for j in range(12)]
    for (u, v), (c, d) in zip(P, P[1:] + P[:1]):
        gp._rt_box(F, u - .15, u + .15, v - .15, v + .15, y - .2, y + .16, gp.C_RT_STONE_D, topcol=gp.C_RT_STONE_M)
        gp._rt_lathe(F, u, v, [(y + .16, .125), (y + .84, .115), (y + .95, .16), (y + 1.03, .11)], 8, gp.C_RT_STONE_L, smooth=False, cap_top=False)
        gp._rt_cone_cap(F, u, v, y + 1.03, y + 1.2, .11, 8, gp.C_RT_STATUE_L, smooth=True)
        L = math.hypot(c - u, d - v) / 2 - .13; q = gp._rt_local_frame(F, (u + c) / 2, (v + d) / 2, math.atan2(d - v, c - u))
        gp._rt_box(q, -L, L, -.11, .11, y - .2, y + .12, gp.C_RT_STONE_M, 'ashlar', tile=2, topcol=gp.C_RT_STONE_L, sides=(1, 1, 0, 0))
        gp._rt_box(q, -L, L, -.06, .06, y + .62, y + .75, gp.C_RT_STONE_L, bottom=True, sides=(1, 1, 0, 0))
        gp._rt_lathe(q, 0, 0, [(y + .12, .09), (y + .38, .075), (y + .62, .1)], 6, gp.C_RT_STATUE_M, smooth=False, cap_top=False)


def far_shapes(far):
    out = []
    for f in far:
        _, x, y, z, w, h, d, ry = f
        out.append(['b', round(x, 1), round(y, 2), round(z, 1), round(w, 1), round(h, 2), round(d, 1), round(ry, 4), 0x9a3a2a if h > 7 else 0x7d8450])
    return out


def build(pid, out_dir):
    s = SITES[pid]
    gp.ATL, gp.GIWA, gp.GLOW, gp.COLL, gp.FAR = gp.Acc(), gp.Acc(), gp.Acc(), [], []
    PLAT.clear(); gp.set_layout(False); gp.RT_Y_CLAMP = -19.5
    xs, zs = [p[0] for p in s['clear']], [p[1] for p in s['clear']]
    ground = Ground(s, min(xs) - 20, max(xs) + 20, min(zs) - 20, max(zs) + 20)
    top = shrine(s, ground)
    bg = s['bigak']; F = gp.Frame(*bg['at'], bg['a']); g = ground.of(F)
    H = [g(u, v) for u in (-3.2, 0, 3.2) for v in (-3.2, 0, 3.2)]
    top = max(top, gp.royal_bigak(dict(x=bg['at'][0], z=bg['at'][1], a=bg['a'], w=5.2, d=4.8, g0=min(H), g1=max(H)), lod='high'))
    rect(F, -3.2, 3.2, -3.0, 3.0, max(H) + .68)
    p = s['path']; up = math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]); a = up + PI / 2
    F = gp.Frame(*s['gate'], a); g = ground.of(F); C = [g(u, v) for u in (-2.6, 2.6) for v in (-1.2, 1.2)]
    Q = [g(3.8 + u, -3.4 + v) for u in (0, -2, 2) for v in (0, -2, 2)]
    top = max(top, gp.royal_hongsal(dict(x=s['gate'][0], z=s['gate'][1], a=a, w=4.4, h=6.6, g=g(0, 0), g0=min(C), gPanwi=max(Q) - .1, gPanwi0=min(Q)), lod='high'))
    rect(F, 3.8 - 2.05, 3.8 + 2.05, -3.4 - 2.05, -3.4 + 2.05, max(Q) + .15)
    way(p, SPIRIT(s['lanes']), ground)
    for q in s['paving']: court(q, ground)
    for m in s['mounds']: top = max(top, burial(s, m, ground))

    if os.environ.get('SHOW_TERRAIN'):                    # look at the fit only: game terrain as a sand coloured sheet
        for i in range(int(min(xs)) - 8, int(max(xs)) + 8, 3):
            for j in range(int(min(zs)) - 8, int(max(zs)) + 8, 3):
                gp._wpoly(gp.ATL, [(x, ground(x, z), z) for x, z in ((i, j), (i + 3, j), (i + 3, j + 3), (i, j + 3))], 0x9a8a63, (0, 1, 0), smooth=True)
    for ob in list(bpy.context.scene.objects): bpy.data.objects.remove(ob, do_unlink=True)
    for it in list(bpy.data.meshes) + list(bpy.data.materials):   # else the second site gets names ending in .001
        (bpy.data.materials if isinstance(it, bpy.types.Material) else bpy.data.meshes).remove(it)
    tex = lambda n: gp.load_canonical_tex(n, None)[0]
    obs = [gp.make_obj('palace_atlas', gp.ATL, gp.material('Palace_Atlas', tex('palace-atlas'), .78)),
           gp.make_obj('palace_giwa', gp.GIWA, gp.material('Palace_Giwa', tex('palace-giwa'), .72), smooth=True),
           gp.make_obj('palace_glow', gp.GLOW, gp.material('Night_Emissive', None, .4, emissive=gp.C_GLOW))]
    for ob in obs: ob.select_set(True)
    raw, out = os.path.join(out_dir, pid + '.raw.glb'), os.path.join(out_dir, f'palace-{pid}.glb')
    bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_normals=True,
                              export_texcoords=True, export_materials='EXPORT', export_image_format='AUTO', export_vertex_color='ACTIVE',
                              export_all_vertex_colors=False)
    subprocess.run([os.path.join(ROOT, 'node_modules/.bin/gltfpack'), '-i', raw, '-o', out, '-kn', '-km', '-vp', '16', '-vt', '12', '-vn', '8'], check=True, stdout=subprocess.DEVNULL)
    os.remove(raw)
    reach = max(math.hypot(*q) for q in s['clear'])
    ll = [[round(s['lat'] - z / KZ, 6), round(s['lon'] + x / KX, 6)] for x, z in s['clear']]
    meta = {'why': 'Plan rebuilt from the satellite picture: mounds, shrine axis, stele pavilion, spirit path and red gate were in the wrong places; '
                   'plat gives the terraces, stairs, banks and paving a walked height; r covers the far mound; exclusionPoly follows the real clearing.',
            'meta': {'coll': gp.COLL, 'plat': PLAT, 'walkSlope': True, 'r': math.ceil(reach / 5) * 5},
            'hero': {'h': round(top, 1), 'exclusionRadius': math.ceil(reach / 5) * 5, 'exclusionPoly': ll},
            'farShapes': far_shapes(gp.FAR)}
    json.dump(meta, open(os.path.join(out_dir, f'palace-{pid}.json'), 'w'), ensure_ascii=False)
    print(pid, 'triangles', sum(len(f) - 2 for A in (gp.ATL, gp.GIWA, gp.GLOW) for f in A.f), 'coll', len(gp.COLL), 'plat', len(PLAT), 'top', round(top, 2))


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [os.path.join(ROOT, 'build', 'royal-tombs')]
    os.makedirs(argv[0], exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for pid in argv[1:] or SITES: build(pid, argv[0])
