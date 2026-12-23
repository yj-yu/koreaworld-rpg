"""Jiktang falls, Cheorwon: the Hantan river dropping over a wide basalt step.

python3 scripts/blender/gen_hero_waterfall_cheorwon_jiktang.py
The river runs towards +Z. y = 0 is the lower river bed level.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402

m = Sculpt('waterfall-cheorwon-jiktang', 80)
LIP, POOL = 3.55, .55
BASALT = ['4a4844', '57544e', '3f3e3b', '615c54', '4d4a43']


def edge(x):
    """Plan line of the lip: a shallow broken curve, 80 m from bank to bank."""
    return 3.4 * cos(x / 40 * pi / 2) - 2 + 2.3 * (noise(x * .23, 4) - .5) + 1.1 * (noise(x * .9, 8) - .5)


def flow(x):
    """How much water covers this stretch of the step."""
    return min(1, max(0, 2.0 * noise(x * .34 + 3, 2.5) - .5)) * min(1, (41 - abs(x)) / 4)


def hexagon(x, z, r, y0, y1, color, turn=0):
    ring = [(x + r * sin(turn + i * tau / 6), z + r * cos(turn + i * tau / 6)) for i in range(6)]
    for i in range(6):
        a, b = ring[i], ring[(i + 1) % 6]
        c = tone(color, .84 + .3 * m.rng.random())
        m.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], [tone(c, .55), tone(c, .55), c, c])
    m.face([(p[0], y1, p[1]) for p in ring], tone(color, 1.2))


def step():
    # Columnar basalt face. Column tops stand at different broken levels.
    x = -43.0
    while x < 43:
        w = m.rng.uniform(.8, 1.35)
        dry = 1 - flow(x)
        for row in range(3):
            z = edge(x) - .35 + row * m.rng.uniform(.55, .95)
            y1 = LIP - .28 - row * m.rng.uniform(.65, 1.25) + (.22 * dry if row == 0 else 0)
            hexagon(x + m.rng.uniform(-.25, .25) + .4 * (row % 2), z, w * .62, -1.6, y1,
                    m.rng.choice(BASALT), m.rng.random())
        x += w * .86
    # Fallen blocks at the foot, whitened where the spray keeps them wet.
    for i in range(110):
        x = m.rng.uniform(-41, 41)
        d = m.rng.uniform(1.6, 9.5)
        k = m.rng.uniform(.5, 1.0) + 1.3 * m.rng.random() ** 4
        m.rock((x, -.55 + POOL * .6, edge(x) + d), (k * 1.7, k * .95, k * 1.2), m.rng.choice(BASALT), 6, 2, moss='4c5140' if i % 4 == 0 else None)


def water():
    def river(x, y, z):
        c = mix('35493f', '263a3a', noise(x * .16, z * .1, 6))
        c = mix(c, '7f9a8f', max(0, noise(x * .8, z * .35, 2) - .6) * 1.7)
        near = max(0, 1 - (edge(x) - z) / 2.6)
        return mix(c, 'cfdad4', near * .7 * flow(x))
    xs = [-43 + 86 * i / 34 for i in range(35)]
    rows = [-1, -.82, -.62, -.42, -.24, -.1, 0]
    P = [[(x, LIP + (.03 if k else 0) - .05 * noise(x, k) - (2.6 if k == -1 else 0), edge(x) + 46 * k) for x in xs] for k in rows]
    for a, b in zip(P, P[1:]):
        for i in range(len(xs) - 1):
            q = [b[i], b[i + 1], a[i + 1], a[i]]
            m.face(q, [river(*p) for p in q], smooth=True)
    # Falling sheets bulge past the lip and break into white strands.
    n = 210
    for i in range(n):
        x0, x1 = -42 + 84 * i / n, -42 + 84 * (i + 1) / n
        mid = (x0 + x1) / 2
        f = flow(mid)
        if f < .22 or m.rng.random() > .42 + f * .75:
            continue
        bulge = .55 + .55 * f + .28 * m.rng.random()
        prof = [(0, LIP - .02), (.35, LIP - .16), (.72, LIP - .75), (.92, LIP - 1.75), (1.0, POOL - .1)]
        white = m.rng.uniform(.45, 1.0)
        cols = [mix('6f8d86', 'e9f0ee', v * white) for v in (.45, .8, 1, .95, 1)]
        for (d0, y0), (d1, y1), c0, c1 in zip(prof, prof[1:], cols, cols[1:]):
            za, zb = edge(x0) + (2.05 + bulge) * d0, edge(x1) + (2.05 + bulge) * d0
            zc, zd = edge(x1) + (2.05 + bulge) * d1, edge(x0) + (2.05 + bulge) * d1
            m.face([(x0, y1, zd), (x1, y1, zc), (x1, y0, zb), (x0, y0, za)], [c1, c1, c0, c0], smooth=True)
    # Plunge pool: foam close to the step, dark green water beyond it.
    xs = [-42 + 84 * i / 40 for i in range(41)]
    ds = [1.0, 2.6, 3.8, 5.4, 8, 12, 18, 26]

    def pool(x, y, z):
        d = z - edge(x)
        c = mix(mix('3f5b50', '29433e', noise(x * .15, z * .15, 9)), '222f38', (d - 6) / 11)
        foam = max(0, 1 - abs(d - 3.0) / 3.4) * (.35 + .75 * flow(x)) + max(0, noise(x * .7, z * .5, 3) - .66) * 1.5 * max(0, 1 - d / 18)
        return mix(c, 'dfe8e4', min(.95, foam))
    P = [[(x, POOL + (.13 * noise(x * 1.1, d * 1.2) if d < 6 else -1.5 if d > 20 else 0), edge(x) + d) for x in xs] for d in ds]
    for a, b in zip(P, P[1:]):
        for i in range(len(xs) - 1):
            q = [b[i], b[i + 1], a[i + 1], a[i]]
            m.face(q, [pool(*p) for p in q], smooth=True)


def banks():
    # Stepping stones across the calm reach above the falls.
    for i in range(44):
        x = -37.5 + 75 * i / 43
        z = -31 + .5 * sin(i * .9)
        m.box((x, LIP + .1, z), (1.18, .62, .95), m.rng.choice(['5d5a53', '6d6961', '504e49', '77736a']),
              m.rng.uniform(-.12, .12), vary=.12, bottom=False)
    # Low basalt masonry and the viewing deck on the restaurant side.
    for s in (-1, 1):
        for i in range(24):
            k = m.rng.uniform(1.1, 3.0)
            z = -24 + 2.1 * i
            y = (LIP if z < edge(s * 40) else POOL) - .6
            m.rock((s * (42.5 + m.rng.uniform(-1.6, 2)), y, z), (k * 1.3, k * .85, k), m.rng.choice(BASALT), 6, 3, moss='55603f' if i % 3 == 0 else None)
    x0, x1, z0, z1, y = -52.5, -41.5, 6, 17, 6.8
    n = 38
    for i in range(n):
        z = z0 + (z1 - z0) * (i + .5) / n
        m.box(((x0 + x1) / 2, y, z), (x1 - x0, .09, (z1 - z0) / n - .025), '8e6f4e', vary=.13)
    for x in (x0 + .4, -46.5, x1 - .4):
        m.box((x, y - .22, (z0 + z1) / 2), (.2, .34, z1 - z0), '5d4a38')
        for z in (z0 + .5, (z0 + z1) / 2, z1 - .5):
            m.box((x, y - 3.4, z), (.24, 6.2, .24), '55585a')
            m.box((x, y - 5.6, z), (.8, 1.6, .8), '8d897e')

    def rail(a, b):
        length = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5
        k = max(1, round(length / 1.6))
        for i in range(k + 1):
            t = i / k
            x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            m.box((x, y + .6, z), (.12, 1.2, .12), '6b5036')
        for h, t in ((1.2, .11), (.85, .05), (.55, .05), (.25, .05)):
            m.beam((a[0], y + h, a[1]), (b[0], y + h, b[1]), t, t, '7b5d40')
    rail((x1 - .1, z0 + .1), (x1 - .1, z1 - .1))
    rail((x1 - .1, z1 - .1), (x0 + .1, z1 - .1))
    rail((x0 + .1, z0 + .1), (x1 - .1, z0 + .1))
    for z in (8.5, 13.5):
        m.box((-44.2, y + .42, z), (.5, .09, 2.0), '94744f')
        for q in (-.7, .7):
            m.box((-44.2, y + .2, z + q), (.4, .36, .12), '55585a')
    # Panel and lamps beside the deck.
    m.box((-50.2, y + 1.15, 6.6), (1.7, .95, .08), '47564f')
    m.box((-50.2, y + 1.15, 6.66), (1.52, .78, .03), 'cdd0c2')
    for q in (-.7, .7):
        m.box((-50.2 + q, y + .4, 6.6), (.08, .8, .08), '47564f')
    for x, z in ((x1 - .25, z0 + .25), (x1 - .25, z1 - .25), (x0 + .25, z1 - .25)):
        m.box((x, y + 1.36, z), (.18, .22, .18), 'ffe2ae', glow=True)
    # Red maples and pines keep the outline of the gorge edge.
    for x, z, h in ((-53, 1.5, 7.5), (-54, 20, 8), (47, -6, 8), (49, 9, 7)):
        m.pine(x, 3.6, z, h, (.06, .04), 1.05, 6)


step()
water()
banks()
if __name__ == '__main__':
    m.save()
