"""Sajikdan (사직단): the altars of soil and grain, their inner fence, the red spiked gates and a tiled hut.

Run from the repository root:
  python scripts/blender/gen_hero_sajikdan.py [-- raw.glb]

The game streams four Korea Heritage Service survey models over this place (inner wall, inner gates, both
altars with their paving, west gate with its wall: public/palaces/survey.js) and cuts this model where they
stand. This model is what is seen before they load and farther away, plus what they lack: three of the four
outer gates, three sides of the outer wall and the hut. So its altars, inner fence and gates copy the shapes and proportions of those
surveys, read off their meshes by eye: altar sides in three courses with a rim round an earth top, three
steps between sloping cheeks on every side, a small domed stone on the soil altar, spikes held between two
beams, posts with pointed heads on stone blocks.
Facts: two square altars, soil to the east and grain to the west, three steps on all four sides, a gate in
each side of the fence (Encyclopedia of Korean Culture, encykorea.aks.ac.kr E0025971); eight red gates, the
outer north gate being the largest.
Positions: OpenStreetMap contributors (ODbL), data/palaces/sites.json. The corners of the outer wall and of
the inner fence were read off a satellite picture, where the turned surveys fit them. Estimates: the three bays
and the size of the north gate, the use and look of the hut, all heights. The court is level ground laid by
scripts/paint-palace-grounds.mjs (sandy earth, paving inside the fence). Ground levels follow the terrain. Axes: X east, Y up, Z south.
"""
import math
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_hwanghakjeong as K  # noqa: E402
from gen_hero_hwanghakjeong import P, box, quad  # noqa: E402
from hero_output import export_hero  # noqa: E402

LAT, LON = 37.57566, 126.967684
STONE, STONE_D, STONE_T, EARTH = 0x9f9e9a, 0x868480, 0x9a9a96, 0x92765c
BRICK, JOINT, BLOCK = 0x8d8b85, 0x74726d, 0xa6a6a3
RED, RED_D = 0x74342b, 0x5c2a23
# Inner fence and outer wall, metres from LAT, LON
FENCE = [(-9.9, -18.7), (20.6, -3.5), (5.6, 24.9), (-24.7, 9.4), (-9.9, -18.7)]
WALL = [(-9.8, -56.7), (50.2, -21), (10.2, 47.6), (-50.2, 15), (-9.8, -56.7)]
INNER = [(6.21, -8.94, .56345), (12.24, 12.44, 2.04925), (-17.31, -2.79, -1.09234), (-10.08, 19.33, 3.62307)]
OUTER = [(20.52, -36.47, .50853), (27.63, 22.81, 2.10779), (-18.28, 35.84, 3.61232), (-33.48, -13.45, -1.03562)]
ALTARS = [(3.01, 4.54, True), (-5.46, .17, False)]     # as in the survey, turned by TURN
TURN = .475
WALL_H, WALL_OUT = 1.3, 2.1


def on(a, b, p):
    """Distance of p along a to b, and its offset from the line."""
    L = math.dist(a, b)
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    w = (p[0] - a[0], p[1] - a[1])
    return w[0] * d[0] + w[1] * d[1], abs(w[0] * d[1] - w[1] * d[0])


def fence(a, b, gaps=(), H=WALL_H, ends=(True, True)):
    """Low stone and brick wall under a tiled cap, following the ground, open at the gates."""
    L = math.dist(a, b)
    cuts = sorted(set([0, L] + [k for g in gaps for k in g]))
    F = P.Frame(*a, math.atan2(b[1] - a[1], b[0] - a[0]))
    for u0, u1 in zip(cuts, cuts[1:]):
        if any(g[0] < (u0 + u1) / 2 < g[1] for g in gaps) or u1 - u0 < .05:
            continue
        n = max(1, round((u1 - u0) / 2.4))
        us = [u0 + (u1 - u0) * i / n for i in range(n + 1)]
        gs = K.ground(LAT, LON, [F.p(u, 0, 0)[::2] for u in us])
        T = .24
        for ua, ub, ga, gb in zip(us, us[1:], gs, gs[1:]):
            at = lambda u, h, v: (u, ga + (gb - ga) * (u - ua) / (ub - ua) + h, v)
            for s in (1, -1):
                face = lambda ha, hb, t, col, uv=None: quad(F, [at(ua, ha, s * t), at(ub, ha, s * t), at(ub, hb, s * t), at(ua, hb, s * t)], col, F.d(0, s), uv)
                k0, k1 = ua / 4, ub / 4
                face(-.6, .42, T + .04, BLOCK, [P.uvr('ashlar', k0, 0), P.uvr('ashlar', k1, 0), P.uvr('ashlar', k1, 1), P.uvr('ashlar', k0, 1)])
                quad(F, [at(ua, .42, s * T), at(ub, .42, s * T), at(ub, .42, s * (T + .04)), at(ua, .42, s * (T + .04))], BLOCK, (0, 1, 0))
                y = .42                       # brick courses with darker joints
                for i in range(4):
                    face(y, y + .115, T, BRICK if i % 2 else 0x95928b)
                    face(y + .115, y + .135, T, JOINT)
                    y += .135
                eave = .4
                face(y, y + .07, T + .05, STONE)
                quad(F, [at(ua, y, s * T), at(ub, y, s * T), at(ub, y, s * eave), at(ua, y, s * eave)], JOINT, (0, -1, 0))
                e0, e1 = y + .04, y + .15
                q = [P.uvr('tileend', p, r) for p, r in ((ua / 2.6, 0), (ub / 2.6, 0), (ub / 2.6, 1), (ua / 2.6, 1))]
                quad(F, [at(ua, e0, s * eave), at(ub, e0, s * eave), at(ub, e1, s * eave), at(ua, e1, s * eave)], K.WHITE, F.d(0, s), q)
                d = F.d(0, s)
                quad(F, [at(ua, e1, s * eave), at(ub, e1, s * eave), at(ub, H - .04, 0), at(ua, H - .04, 0)], K.LINE(K.TILE_D), (d[0] * .5, 1, d[2] * .5),
                     [(ua / 1.3, 0), (ub / 1.3, 0), (ub / 1.3, .4), (ua / 1.3, .4)], acc=P.GIWA)
                m = max(1, round((ub - ua) / .36))
                for i in range(m):
                    u = ua + (ub - ua) * (i + .5) / m
                    p, r = at(u, e1 + .01, s * (eave + .02)), at(u, H - .03, s * .04)
                    K.cover_tiles(F, [p, r], .06)
            K.bar(F, [at(ua, H - .05, 0), at(ub, H - .05, 0)], .1, .17, drop=.05)
        for u, g, sg, on_ in ((u0, gs[0], -1, u0 > 0 or ends[0]), (u1, gs[-1], 1, u1 < L or ends[1])):
            if on_:                           # closed wall ends
                q = [(u, g + y, v) for y, v in ((-.6, -T - .04), (-.6, T + .04), (.42, T + .04), (.42, T), (.96, T), (1.0, .4), (1.11, .4), (H, 0), (1.11, -.4), (1.0, -.4), (.96, -T), (.42, -T), (.42, -T - .04))]
                quad(F, q, BRICK, F.d(sg, 0))


def long_wall(a, b, gap):
    """Outer wall: stone foot, plain brick face and tiled cap in pieces of up to 9 m, open at its gate."""
    F, L = P.Frame(*a, math.atan2(b[1] - a[1], b[0] - a[0])), math.dist(a, b)
    T, H = .3, WALL_OUT
    for u0, u1 in ((-T, gap[0]), (gap[1], L + T)):
        n = math.ceil((u1 - u0) / 9)
        us = [u0 + (u1 - u0) * i / n for i in range(n + 1)]
        gs = K.ground(LAT, LON, [F.p(u, 0, 0)[::2] for u in us])
        for ua, ub, ga, gb in zip(us, us[1:], gs, gs[1:]):
            at = lambda u, h, v: (u, ga + (gb - ga) * (u - ua) / (ub - ua) + h, v)
            for s in (1, -1):
                d = F.d(0, s)
                face = lambda ha, hb, t, col, uv=None: quad(F, [at(ua, ha, s * t), at(ub, ha, s * t), at(ub, hb, s * t), at(ua, hb, s * t)], col, d, uv)
                tex = lambda name, k: [P.uvr(name, p / k, q) for p, q in ((ua, 0), (ub, 0), (ub, 1), (ua, 1))]
                face(-.8, .5, T + .05, BLOCK, tex('ashlar', 4))
                quad(F, [at(ua, .5, s * T), at(ub, .5, s * T), at(ub, .5, s * (T + .05)), at(ua, .5, s * (T + .05))], BLOCK, (0, 1, 0))
                face(.5, H - .5, T, BRICK, tex('ashlar', 2.2))
                face(H - .52, H - .42, T + .06, STONE)
                quad(F, [at(ua, H - .46, s * T), at(ub, H - .46, s * T), at(ub, H - .46, s * .52), at(ua, H - .46, s * .52)], JOINT, (0, -1, 0))
                face(H - .46, H - .34, .52, K.WHITE, tex('tileend', 2.6))
                quad(F, [at(ua, H - .34, s * .52), at(ub, H - .34, s * .52), at(ub, H - .04, 0), at(ua, H - .04, 0)], K.LINE(K.TILE_D), (d[0] * .5, 1, d[2] * .5),
                     [(ua / 1.3, 0), (ub / 1.3, 0), (ub / 1.3, .45), (ua / 1.3, .45)], acc=P.GIWA)
            K.bar(F, [at(ua, H - .05, 0), at(ub, H - .05, 0)], .12, .2, drop=.05)
        for u, g, sg in ((u0, gs[0], -1), (u1, gs[-1], 1)):
            quad(F, [(u, g + y, v) for y, v in ((-.8, -T), (-.8, T), (H - .46, T), (H - .34, .52), (H, 0), (H - .34, -.52), (H - .46, -T))], BRICK, F.d(sg, 0))


def post(F, u, g, h, r, block=.38, bh=.62):
    P.taper(F, u, 0, g - .5, g + bh - .05, block, block, block * .96, block * .96, STONE)
    P.taper(F, u, 0, g + bh - .05, g + bh, block * .96, block * .96, block * .8, block * .8, STONE_T)
    P.column(F, u, 0, g + bh, g + h - .34, r, RED, n=12)
    P._lathe(F, u, 0, [(g + h - .34, r * 1.02), (g + h - .3, r * .72), (g + h - .26, r * .72), (g + h - .22, r * 1.05), (g + h - .12, r * .8), (g + h, .01)], 12, RED_D)


def rack(F, u0, u1, g, h, r, n):
    """Two beams running through the posts, with spikes held between them."""
    lo, hi = g + h - 1.02, g + h - .56
    for y in (lo, hi):
        box(F, u0 - r - .42, u1 + r + .42, -.065, .065, y, y + .13, RED, bottom=True)
    for i in range(n):
        u = u0 + (u1 - u0) * (i + 1) / (n + 1)
        box(F, u - .032, u + .032, -.032, .032, lo + .13, hi, RED, top=False)


def leaf(F, u, side, w, g, face=1):
    """Low plank leaf with spikes, standing open against its post."""
    v0, v1 = (.1, .1 + w) if face > 0 else (-.1 - w, -.1)
    x0, x1 = u - .03, u + .03
    y0 = g + .14
    quad(F, [(x0, y0, v0), (x0, y0, v1), (x0, y0 + 1.05, v1), (x0, y0 + 1.05, v0)], 0xb0a29a, F.d(-1, 0), P.quad_uv('gate', 0, .5))
    quad(F, [(x1, y0, v0), (x1, y0, v1), (x1, y0 + 1.05, v1), (x1, y0 + 1.05, v0)], 0xb0a29a, F.d(1, 0), P.quad_uv('gate', 0, .5))
    for a, b, c, d in ((v0, v0 + .07, y0 - .04, y0 + 1.6), (v1 - .07, v1, y0 - .04, y0 + 1.6)):
        box(F, x0 - .02, x1 + .02, a, b, c, d, RED_D, bottom=True)
    for y in (y0 + 1.0, y0 + 1.34):
        box(F, x0 - .01, x1 + .01, v0, v1, y, y + .07, RED_D, bottom=True)
    for i in range(6):
        v = v0 + .07 + (v1 - v0 - .14) * (i + .5) / 6
        P.taper(F, u, v, y0 + 1.07, y0 + 1.78, .018, .022, .004, .004, RED, top=False)


def gate(x, z, a, half, h, r, g=None, wings=0., bays=1, leaves=False, spikes=11):
    F = P.Frame(x, z, a)
    side = half * 1.42                        # width of a side bay
    us = [-half, half] if bays == 1 else [-half - side, -half, half, half + side]
    gs = [g] * len(us) if g is not None else K.ground(LAT, LON, [F.p(u, 0, 0)[::2] for u in us])
    mid = sum(gs) / len(gs)
    for u in us:
        post(F, u, mid, h if abs(u) == half else h - .7, r)
    rack(F, -half, half, mid, h, r, spikes)
    if bays == 3:
        for s in (-1, 1):
            lo, hi = mid + h - 1.72, mid + h - 1.26
            for y in (lo, hi):
                box(F, s * (half + .05), s * (half + side + r + .4), -.06, .06, y, y + .12, RED, bottom=True)
            for i in range(8):
                u = s * (half + side * (i + 1) / 9)
                box(F, u - .032, u + .032, -.032, .032, lo + .12, hi, RED, top=False)
    # stone sill between the blocks
    for u0, u1 in zip(us, us[1:]):
        box(F, u0 + .36, u1 - .36, -.3, .3, mid - .6, mid + .08, STONE_T)
    if leaves:
        for s in (-1, 1):
            leaf(F, s * (half - .44), s, half - .47, mid)
    if wings:
        for s in (-1, 1):
            p, q = F.p(s * (half + .36), 0, 0), F.p(s * (half + .36 + wings), 0, 0)
            fence((p[0], p[2]), (q[0], q[2]), H=WALL_H + .15 if not leaves else 1.75)
    return mid


def altar(x, z, soil, g, foot):
    F = P.Frame(x, z, TURN)
    h, top = 3.82, g + .9
    a = h - .06
    ring = (((-a, a), (a, a), (0, 1)), ((a, -a), (-a, -a), (0, -1)), ((a, a), (a, -a), (1, 0)), ((-a, -a), (-a, a), (-1, 0)))
    for i, (p, q, n) in enumerate(ring):      # three courses of blocks with real joints between them
        y = g - .02
        for c in range(2):
            k, L, m = .36, 2 * a, 7
            b = [0] + [L * (j + (.5 if c else 0) + .13 * math.sin(3.1 * j + 5 * i + c)) / m for j in range(1, m)] + [L]
            for s0, s1 in zip(b, b[1:]):
                at = lambda s, o: (p[0] + (q[0] - p[0]) * s / L + n[0] * o, p[1] + (q[1] - p[1]) * s / L + n[1] * o)
                e = .012
                p0, p1 = at(s0 + e, .05), at(s1 - e, .05)
                tone = (STONE, 0x97928a, 0xa5a39d, 0x918f8a)[(int(s0 * 7) + i + c) % 4]
                box(F, min(p0[0], p1[0], p0[0] - n[0] * .1), max(p0[0], p1[0], p0[0] - n[0] * .1), min(p0[1], p1[1], p0[1] - n[1] * .1), max(p0[1], p1[1], p0[1] - n[1] * .1),
                    y + .008, y + k - .008, tone, sides=(n[1] >= 0, n[1] <= 0, n[0] >= 0, n[0] <= 0))
            y += k
        quad(F, [(p[0], g - .1, p[1]), (q[0], g - .1, q[1]), (q[0], top - .1, q[1]), (p[0], top - .1, p[1])], 0x5f594f, F.d(*n))
    for s in (1, -1):                         # rim stones, laid end to end round the earth
        for j in range(6):
            u0, u1 = -h + 2 * h * j / 6, -h + 2 * h * (j + 1) / 6
            box(F, u0 + .008, u1 - .008, s * (h - .36), s * (h + .03), top - .19, top, (STONE_T, 0xa2a19c)[j % 2], bottom=True)
            if 0 < j < 5:
                box(F, s * (h - .36), s * (h + .03), u0 + .008, u1 - .008, top - .19, top, (0xa2a19c, STONE_T)[j % 2], bottom=True)
            elif j in (0, 5):
                w0, w1 = (u0 + .376, u1 - .008) if j == 0 else (u0 + .008, u1 - .376)
                box(F, s * (h - .36), s * (h + .03), w0, w1, top - .19, top, STONE_T, bottom=True)
    e = h - .34
    N = 4                                     # trodden earth, slightly domed and uneven in colour
    y = lambda i, j: top - .05 + .06 * math.sin(math.pi * i / N) * math.sin(math.pi * j / N)
    for i in range(N):
        for j in range(N):
            c = [(-e + 2 * e * p / N, y(p, q), -e + 2 * e * q / N) for p, q in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            P.ATL.poly([F.p(*k) for k in c], (EARTH, 0x94785e, 0x90745a)[(i * 2 + j * 3) % 3], None, (0, 1, 0), smooth=True)
    if soil:                                  # stone post marking the altar of soil
        P._lathe(F, 0, h - 1.1, [(top - .1, .2), (top + .1, .2), (top + .2, .15), (top + .25, .02)], 10, STONE_T)
    # Footing: the terrain falls below the court, the footing keeps both altars off the air
    b = h + .16
    for p, q, n in (((-b, b), (b, b), (0, 1)), ((b, -b), (-b, -b), (0, -1)), ((b, b), (b, -b), (1, 0)), ((-b, -b), (-b, b), (-1, 0))):
        K.coursed(F, p, q, foot, foot, g, n, STONE_D)
    quad(F, [(-b, g, -b), (b, g, -b), (b, g, b), (-b, g, b)], STONE_T, (0, 1, 0))
    for k in range(4):
        G = P.Frame(x, z, TURN + k * math.pi / 2)
        K.steps(G, 0, 1.15, h - .02, h + .92, top, g, 3, foot)


def hut():
    """Small tiled store at the west side: two plank door bays."""
    a = math.atan2(2.47, 5.42)
    F = P.Frame(-40.43, 16.49, a)
    y = .4
    K.podium(F, 5.5, 3.75, -.5, y, .16)
    us, vs, r = K.span(3.9, 2), K.span(2.3, 1), .11
    plate = K.frame_ring(F, us, vs, y, 2.2, r, painted=False)
    for u0, u1 in zip(us, us[1:]):
        K.door_bay(F, 'u', u0 + r, u1 - r, 1.15, 1, y, y + 2.2, 'plank', frame=0x7a6450)
        K.wall_bay(F, 'u', u0 + r, u1 - r, -1.15, -1, y, y + 2.2, .6, K.WOOD)
    for s in (1, -1):
        K.wall_bay(F, 'v', -1.15 + r, 1.15 - r, s * 1.95, s, y, y + 2.2, .6, K.WOOD)
    box(F, -1.2, 1.2, 1.4, 1.75, y, y + .15, STONE_T)
    K.tiled_roof(F, 5.9, 4.05, y + 2.67, y + 4.3, (3.9, 2.3), plate, kind='matbae', lift=.3, painted=False, pitch=.33, ridge_h=.26)


def build(out):
    K.reset()
    g = .05                                   # the paving, just above the level ground
    for x, z, soil in ALTARS:
        F = P.Frame(x, z, TURN)
        low = min(K.ground(LAT, LON, [F.p(u, 0, v)[::2] for u in (-5, 0, 5) for v in (-5, 0, 5)]))
        altar(x, z, soil, g, max(-4.4, min(-.1, low - .3)))
    legs = list(zip(FENCE, FENCE[1:]))
    gaps = {}
    for x, z, a in INNER:
        i = min(range(len(legs)), key=lambda i: on(*legs[i], (x, z))[1] if 1 < on(*legs[i], (x, z))[0] < math.dist(*legs[i]) - 1 else 99)
        s, off = on(*legs[i], (x, z))
        (ax, az), (bx, bz) = legs[i]
        L = math.dist(*legs[i])
        gaps[i] = [(s - 1.5, s + 1.5)]        # opening in the fence, the gate set exactly on its line
        gate(ax + (bx - ax) * s / L, az + (bz - az) * s / L, math.atan2(bz - az, bx - ax), 1.15, 3.4, .13, spikes=9)
        c, d = (bx - ax) / L, (bz - az) / L
        print('gate on fence leg', i, 'offset', round(off, 2), 'opening from', [round(ax + c * (s - 1.15), 2), round(az + d * (s - 1.15), 2)],
              'to', [round(ax + c * (s + 1.15), 2), round(az + d * (s + 1.15), 2)])
    for i, (a, b) in enumerate(legs):
        fence(a, b, gaps.get(i, ()), ends=(False, False))
    for i, (p, q) in enumerate(zip(WALL, WALL[1:])):
        L = math.dist(p, q)
        near = min(OUTER, key=lambda o: on(p, q, o)[1] if 3 < on(p, q, o)[0] < L - 3 else 99)
        s, c, d = on(p, q, near)[0], (q[0] - p[0]) / L, (q[1] - p[1]) / L
        x, z, a = p[0] + c * s, p[1] + d * s, math.atan2(d, c)
        half = 5.1 if i == 0 else 1.75       # the north gate has three bays
        long_wall(p, q, (s - half, s + half))
        if i == 0:
            gate(x, z, a, 2.1, 5.6, .19, bays=3, spikes=15)
        else:
            gate(x, z, a, 1.43, 4.25, .16, leaves=True)
        print('wall side', i, 'gate at', [round(x, 2), round(z, 2)], 'opening', round(2 * half, 1))
    hut()
    K.write(out)


if __name__ == '__main__':
    export_hero(build, 'palace-sajikdan')
