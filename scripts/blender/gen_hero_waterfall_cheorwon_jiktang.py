"""Jiktang falls, Cheorwon: the Hantan river dropping over a wide basalt step.

python3 scripts/blender/gen_hero_waterfall_cheorwon_jiktang.py
The river runs towards +Z (south). y = 0 is the lower river bed level. No deck or tower stands here in the pictures.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402

m = Sculpt('waterfall-cheorwon-jiktang', 80)
LIP, POOL = 3.95, .95
WEST, EAST = -36, 41
LINE = [(-36, 32), (-30, 27), (-24, 23), (-13, 20.4), (1.5, 24), (13, 19), (25, 13), (33, 13.5), (41, 16)]
BASALT = ['4a4844', '57544e', '3f3e3b', '615c54', '4d4a43']


def edge(x):
    """Plan line of the lip, read from the satellite picture: 75 m from the west shore to the basalt bank."""
    x = min(EAST, max(WEST, x))
    i = next(i for i in range(len(LINE) - 1) if x <= LINE[i + 1][0])
    (a, p), (b, q) = LINE[i], LINE[i + 1]
    t = (x - a) / (b - a)
    return p + (q - p) * t * t * (3 - 2 * t) - 1.8 + 1.3 * (noise(x * .33, 4) - .5) + .9 * (noise(x * .9, 8) - .5)


def flow(x):
    """How much water covers this stretch of the step."""
    return min(1, max(.12, 2.3 * noise(x * .34 + 3, 2.5) - .3)) * min(1, max(0, (38.7 - abs(x - 2.5)) / 2))


def hexagon(x, z, r, y0, y1, color, turn=0):
    ring = [(x + r * sin(turn + i * tau / 6), z + r * cos(turn + i * tau / 6)) for i in range(6)]
    for i in range(6):
        a, b = ring[i], ring[(i + 1) % 6]
        c = tone(color, .84 + .3 * m.rng.random())
        m.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], [tone(c, .55), tone(c, .55), c, c])
    m.face([(p[0], y1, p[1]) for p in ring], tone(color, 1.2))


def step():
    # Columnar basalt face. Column tops stand at different broken levels.
    x = WEST - 2
    while x < EAST + 1:
        w = m.rng.uniform(.8, 1.35)
        dry = 1 - flow(x)
        for row in range(2):
            z = edge(x) - .35 + row * m.rng.uniform(.55, .95)
            y1 = LIP - .28 - row * m.rng.uniform(.65, 1.25) + (.22 * dry if row == 0 else 0)
            hexagon(x + m.rng.uniform(-.25, .25) + .4 * (row % 2), z, w * .62, -1.6, y1,
                    m.rng.choice(BASALT), m.rng.random())
        x += w * .86
    # Fallen blocks at the foot, whitened where the spray keeps them wet.
    for i in range(48):
        x = m.rng.uniform(-35, -4) if i % 4 else m.rng.uniform(-4, 38)
        d = m.rng.uniform(1.6, 9.5)
        k = m.rng.uniform(.5, 1.0) + 1.3 * m.rng.random() ** 4
        m.rock((x, -.55 + POOL * .6, edge(x) + d), (k * 1.7, k * .95, k * 1.2), m.rng.choice(BASALT), 6, 2, moss='4c5140' if i % 4 == 0 else None)


def water():
    def river(x, y, z):
        c = mix('35493f', '263a3a', noise(x * .16, z * .1, 6))
        c = mix(c, '7f9a8f', max(0, noise(x * .8, z * .35, 2) - .6) * 1.7)
        near = max(0, 1 - (edge(x) - z) / 2.6)
        return mix(c, 'cfdad4', near * .7 * flow(x))
    n = 26
    side = lambda z, t: (-41.5 + (z + 58) * .07) * (1 - t) + (32.5 + max(0, z + 58) * .115) * t
    rows = [-1, -.82, -.62, -.42, -.24, -.1, 0]
    P = []
    for k in rows:
        row = []
        for i in range(n + 1):
            t = i / n
            z = edge(side(20, t)) + 80 * k
            row.append((side(z, t), LIP + (.03 if k else 0) - .05 * noise(i, k) - (2 if k == -1 else 0), z))
        P.append(row)
    xs = range(n + 1)
    for a, b in zip(P, P[1:]):
        for i in range(len(xs) - 1):
            q = [b[i], b[i + 1], a[i + 1], a[i]]
            m.face(q, [river(*p) for p in q], smooth=True)
    # Falling sheets bulge past the lip and break into white strands.
    n = 150
    for i in range(n):
        x0, x1 = WEST + (EAST - WEST) * i / n, WEST + (EAST - WEST) * (i + 1) / n
        mid = (x0 + x1) / 2
        f = flow(mid)
        if f < .22 or m.rng.random() > .55 + f * .6:
            continue
        bulge = .55 + .55 * f + .28 * m.rng.random()
        prof = [(0, LIP - .02), (.4, LIP - .16), (.8, LIP - .95), (1.0, POOL - .1)]
        white = m.rng.uniform(.45, 1.0)
        cols = [mix('6f8d86', 'e9f0ee', v * white) for v in (.45, .85, 1, 1)]
        for (d0, y0), (d1, y1), c0, c1 in zip(prof, prof[1:], cols, cols[1:]):
            za, zb = edge(x0) + (2.05 + bulge) * d0, edge(x1) + (2.05 + bulge) * d0
            zc, zd = edge(x1) + (2.05 + bulge) * d1, edge(x0) + (2.05 + bulge) * d1
            m.face([(x0, y1, zd), (x1, y1, zc), (x1, y0, zb), (x0, y0, za)], [c1, c1, c0, c0], smooth=True)
    # Plunge pool: foam close to the step, dark green water beyond it.
    xs = [WEST + (EAST - WEST) * i / 30 for i in range(31)]
    ds = [1.0, 2.6, 4.2, 7, 12, 20, 32]

    def pool(x, y, z):
        d = z - edge(x)
        c = mix(mix('3f5b50', '29433e', noise(x * .15, z * .15, 9)), '222f38', (d - 6) / 11)
        foam = max(0, 1 - abs(d - 3.0) / 3.4) * (.35 + .75 * flow(x)) + max(0, noise(x * .7, z * .5, 3) - .66) * 1.5 * max(0, 1 - d / 18)
        return mix(c, 'dfe8e4', min(.95, foam))
    P = [[(x, POOL + (.13 * noise(x * 1.1, d * 1.2) if d < 6 else -1.5 if d > 30 else 0), edge(x) + d) for x in xs] for d in ds]
    for a, b in zip(P, P[1:]):
        for i in range(len(xs) - 1):
            q = [b[i], b[i + 1], a[i + 1], a[i]]
            m.face(q, [pool(*p) for p in q], smooth=True)


def banks():
    # Low basalt slab bridge above the falls: flat stones laid on short piers.
    a, b = (-40.7, -51.6), (31.5, -54.2)
    n = 36
    for i in range(n):
        t, u = i / n, (i + 1) / n
        x0, x1 = a[0] + (b[0] - a[0]) * t, a[0] + (b[0] - a[0]) * u
        z = a[1] + (b[1] - a[1]) * (t + u) / 2
        c = m.rng.choice(['4c4b4a', '575553', '434242', '605d59'])
        w = 1.9 + .35 * m.rng.random()
        jog = [m.rng.uniform(-.22, .22) for _ in range(4)]
        top = [(x0 + .03, LIP + 1.0, z + w / 2 + jog[0]), (x1 - .03, LIP + 1.0, z + w / 2 + jog[1]),
               (x1 - .03, LIP + 1.0, z - w / 2 + jog[2]), (x0 + .03, LIP + 1.0, z - w / 2 + jog[3])]
        m.face(top, [tone(c, .85 + .4 * m.rng.random()) for _ in top])
        for p, q in ((0, 1), (2, 3)):
            A, B = top[p], top[q]
            m.face([(A[0], LIP + .55, A[2]), (B[0], LIP + .55, B[2]), B, A], [tone(c, .5)] * 2 + [tone(c, .9)] * 2)
        m.box((x0, LIP + .1, z), (.75, .95, 1.7), tone(c, .8), vary=.12, bottom=False)
        # Broken water below each gap.
        m.face([(x0 + .5, LIP + .06, z + 1.1), (x1 - .4, LIP + .06, z + 1.1), (x1 - .5, LIP + .32, z + .7), (x0 + .5, LIP + .32, z + .7)],
               ['8fa8a2', '8fa8a2', 'dfe8e6', 'dfe8e6'])
    # West shore: boulders along the terrace of the restaurants.
    for i in range(30):
        k = m.rng.uniform(1.0, 2.6)
        z = -50 + 3.4 * i
        x = -42.5 + .07 * (z + 58) - k * .3 + (2.5 if z > 34 else 0)
        m.rock((x, (LIP if z < 30 else POOL) - .7, z), (k * 1.3, k * .8, k), m.rng.choice(BASALT + ['8a8478', '978f80']), 6, 2, moss='55603f' if i % 4 == 0 else None)
    # East bank: rubble masonry upstream, a rough columnar basalt wall beside the falls, a paved track on top.
    path = [(33.5, -56), (34.5, -30), (36, -14), (39.5, 2), (41.5, 16), (44, 26), (46.5, 35)]
    for (x0, z0), (x1, z1) in zip(path, path[1:]):
        rough = z0 > -16
        low = LIP - .8 if z1 <= 16 else POOL - .8
        high = LIP + (1.6 if not rough else 2.6 if z1 < 20 else 3.4)
        parts = max(3, round((z1 - z0) / (1.5 if rough else 2.4)))
        for i in range(parts):
            t, u = i / parts, (i + 1) / parts
            A = (x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)
            B = (x0 + (x1 - x0) * u, z0 + (z1 - z0) * u)
            rows = 3
            for j in range(rows):
                y0, y1 = low + (high - low) * j / rows, low + (high - low) * (j + 1) / rows
                d = m.rng.uniform(-.55, .5) if rough else m.rng.uniform(-.08, .08)
                c = tone(m.rng.choice(BASALT) if rough else m.rng.choice(['a39c8c', '8f897b', 'b0a896']), m.rng.uniform(.8, 1.15))
                q = [(A[0] + d, y0, A[1]), (B[0] + d, y0, B[1]), (B[0] + d + .2, y1, B[1]), (A[0] + d + .2, y1, A[1])]
                m.face(q, [tone(c, .6)] * 2 + [c, c])
                m.face([(A[0] + d + .2, y1, A[1]), (B[0] + d + .2, y1, B[1]), (B[0] + 1.2, y1, B[1]), (A[0] + 1.2, y1, A[1])], tone(c, 1.1))
                m.face([(B[0] + d, y0, B[1]), (B[0] + 1.2, y0, B[1]), (B[0] + 1.2, y1, B[1]), (B[0] + d + .2, y1, B[1])], tone(c, .7))
                m.face([(A[0] + d, y0, A[1]), (A[0] + 1.2, y0, A[1]), (A[0] + 1.2, y1, A[1]), (A[0] + d + .2, y1, A[1])], tone(c, .7))
        m.face([(x0 + .6, high + .03, z0), (x1 + .6, high + .03, z1), (x1 + 3.6, high + .1, z1), (x0 + 3.6, high + .1, z0)], ['b8b0a0', 'aaa293', 'b8b0a0', 'aaa293'])
    # Rounded boulders that split the west end of the fall.
    for x, d, k in ((-31, 2.5, 2.6), (-27.5, 4.2, 3.2), (-22, 3.4, 2.2), (-18, 6, 2.4), (-11, 3.8, 1.8), (6, 5.2, 1.6), (17, 4.4, 1.5)):
        m.rock((x, POOL - .5, edge(x) + d + 1), (k, k * .95, k * .9), '45423d', 7, 3)
    for x, z in ((44.5, 16), (42.5, 4), (39, -14)):
        m.lathe(x, z, [(.05, LIP + 1.5), (.05, LIP + 3.4)], '4a4f50', 5)
        m.box((x, LIP + 3.5, z), (.2, .18, .2), 'ffe2ae', glow=True)


step()
water()
banks()
if __name__ == '__main__':
    m.save()
