"""Yongso falls in Jujeongol valley, Osaek: a narrow fall over smooth pink granite
beside a dark hollow, into a round green pool, with the footbridge and boardwalk that face it.

python3 scripts/blender/gen_hero_waterfall_yangyang_osaek_jujeongol.py
Game frame: metres, +Y up, the stream runs towards +Z, y = 0 is the pool surface.
"""
from math import atan2, cos, exp, floor, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import Ruin, mix, noise, tone  # noqa: E402

m = Ruin('waterfall-yangyang-osaek-jujeongol', 33, .8)
LIP = 6.0
# Hillside of the game terrain round the falls, 10 m grid from (-40, -30), relative to the pool
# (python3 scripts/bake-river-ground.py --hill).
HILL = [[43.2, 36.4, 30.8, 26.9, 19.4, 13.1, 7.4, 3.1, 0.5],
        [37.6, 29.8, 23.0, 18.0, 13.6, 7.7, 4.9, 0.8, -0.9],
        [33.6, 24.8, 16.5, 9.6, 6.2, 6.5, 3.9, 0.4, -0.5],
        [30.3, 21.4, 12.5, 3.5, -1.0, 3.5, 5.8, 2.6, 1.8],
        [26.8, 17.9, 9.0, 0.1, -1.5, 3.8, 9.7, 6.8, 5.2],
        [23.6, 14.4, 5.6, -2.5, -2.2, 5.7, 14.4, 12.1, 9.5],
        [22.7, 13.2, 3.8, -3.1, -3.0, 6.0, 15.0, 17.8, 14.8],
        [24.0, 14.5, 5.1, -4.1, -4.3, 2.8, 11.9, 20.9, 19.0]]


def hill(x, z):
    u, v = min(7.999, max(0, (x + 40) / 10)), min(6.999, max(0, (z + 30) / 10))
    i, j = floor(u), floor(v)
    u, v = u - i, v - j
    return ((HILL[j][i] * (1 - u) + HILL[j][i + 1] * u) * (1 - v) + (HILL[j + 1][i] * (1 - u) + HILL[j + 1][i + 1] * u) * v)


def smooth(a, b, t):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


def lip(x):
    """Plan line of the drop: a slab running out furthest on the left of the chute."""
    return .5 - .055 * x + 1.3 * noise(x * .33, 4) - .9 * exp(-((x + .9) / 1.6) ** 2)


def channel(z):
    """Middle of the stream above and below the falls."""
    if z < 1:
        return -1.2 + 1.1 * sin((z - 1) * .17) * smooth(-14, -4, z) + .95 * max(0, -4 - z)
    return .6 + .10 * max(0, z - 16) * -1


def rock(x, z):
    """Granite surface of the gorge."""
    n = noise(x * .24, z * .24, 2) - .5
    f = noise(x * .8, z * .8, 7) - .5
    cx = channel(z)
    d = abs(x - cx)
    # Upper shelf with the polished chute.
    up = LIP + .035 * max(0, -z) - .55 * exp(-(d / 1.5) ** 2) + smooth(2.2, 11, d) * (3.4 if x < cx else 2.2) + 1.5 * n * smooth(2, 5, d) + .5 * f * smooth(2, 4, d)
    # Round pool and the ledges that close it in.
    q = hypot((x - .4) / 7.4, (z - 9) / 7.0)
    wall = 7.6 if x < 0 else 5.2
    low = -1.6 + 1.9 * smooth(.62, 1.06, q) + smooth(1.02, 1.9, q) * wall * smooth(26, 8, z)
    low += (1.5 * n + .9 * f) * smooth(1, 1.35, q)
    # Outlet: the stream leaves between boulders and steps down.
    run = -.35 - .42 * max(0, z - 16.5) - .5 * floor(max(0, z - 16) / 4.5)
    out = run + smooth(1.6, 7, d) * (1.8 if x < 0 else 1.5) + .8 * f * smooth(1.2, 3, d)
    low = low * (1 - smooth(14, 18, z)) + out * smooth(14, 18, z)
    t = smooth(0, 1.15, z - lip(x) - .5 * (noise(x * 1.1, 3) - .5))
    h = up * (1 - t) + low * t
    # Run out into the hillside at the edges of the patch.
    e = max(smooth(17, 32, abs(x)), smooth(-13, -25, z), smooth(24, 35, z))
    return h * (1 - e) + (hill(x, z) - .5 + 1.2 * n * (1 - e)) * e


def paint(x, y, z):
    s = hypot(rock(x + .5, z) - rock(x - .5, z), rock(x, z + .5) - rock(x, z - .5))
    c = mix('a28679', 'd2b3a2', noise(x * .3, y * .5, z * .3))
    c = mix(c, 'b06f4c', max(0, noise(x * .5, y * 1.7, z * .5 + 9) - .5) * 1.7)
    c = mix(c, '4a463f', max(0, noise(x * 1.7, y * .22, z * 1.7) - .46) * 2.4 * min(1, s))
    c = mix(c, '57524a', .8 * max(0, noise(x * .4, y * 2.3 + x * .25, z * .4) - .62) * 2.6)
    d = abs(x - channel(z))
    wet = exp(-(d / 2.4) ** 2) if z < 1 or z > 15 else smooth(.9, .2, y)
    c = mix(c, '5d5a50', .6 * wet)
    # Hollow worn behind the fall, rust stained at the water line.
    drop = smooth(-.6, .5, z - lip(x)) * smooth(4.2, 2.2, z - lip(x))
    c = mix(c, 'a5613c', .4 * drop * smooth(1.6, .5, y))
    c = mix(c, '8c5a40', .45 * drop * smooth(-1.2, -2.6, x) * smooth(-7, -4, x))
    flat = smooth(1.0, .35, s) * smooth(3.5, 9, d) * smooth(.8, 2.0, y + max(0, z - 15) * .5)
    c = mix(c, mix('4d5c34', '6b6a42', noise(x, z, 4)), min(.92, flat * (.35 + noise(x * .4, z * .4, 6))))
    e = max(smooth(17, 30, abs(x)), smooth(-13, -24, z))
    # Towards the rim: grey rock like the slopes of the game map, green only where it is gentle.
    rim = mix(mix('8a8178', '6f6861', noise(x * .7, z * .7, 1)), mix('4a5933', '6a6843', noise(x * .7, z * .7, 1)), smooth(.8, .4, s))
    c = mix(c, rim, .9 * e)
    return tone(c, .44 + .36 * noise(x * 1.9, z * 1.9, y))


def gorge():
    m.at()
    xs = [-37, -31, -26, -22, -18.5, -15.5, -13, -11, -9.2, -7.6, -6.2, -5, -3.9, -2.9, -2, -1.1, -.2, .7, 1.7, 2.8, 4, 5.4, 7, 8.8, 11, 13.5, 16.5, 20, 25, 31, 37]
    zs = [-28, -21, -16, -12, -8.5, -5.5, -3.2, -1.6, -.5, .2, .8, 1.4, 2.0, 2.8, 4, 6, 8.5, 11, 13.5, 15.5, 17.5, 19.8, 22.5, 26, 30.5, 36]
    m.ground(xs, zs, rock, paint, smooth=False)


def hollow():
    """Dark undercut to the right of the fall, following the face of the drop."""
    m.at()

    def on_wall(x, y):
        a, b = lip(x) - .6, lip(x) + 3.2
        for _ in range(18):
            c = (a + b) / 2
            a, b = (c, b) if rock(x, c) > y else (a, c)
        return x, y, a + .5
    n, rows = 9, 5
    grid = []
    for i in range(n + 1):
        x = -.5 + 5.6 * i / n
        top = .25 + 4.1 * max(0, 1 - ((x - 2.1) / 2.9) ** 2) ** .5
        grid.append([(on_wall(x, .02 + top * j / rows), j / rows) for j in range(rows + 1)])
    for a, b in zip(grid, grid[1:]):
        for j in range(rows):
            q = [a[j], b[j], b[j + 1], a[j + 1]]
            m.face([p for p, _ in q], [mix('99583a', '1c1715', smooth(.02, .3, t)) if t < .9 else '4a3a33' for _, t in q], smooth=True)


def water():
    m.at()
    # Chute above the lip.
    zs = [-24, -18, -13, -9, -6, -3.6, -1.8, -.6]
    g = lambda x, z: rock(x, z)
    prev = None
    for z in zs:
        c = channel(z)
        w = 1.35 - .35 * smooth(-10, -1, z)
        y = g(c, z) + .22
        row = [(c + u * w, y + .05 * (1 - u * u), z) for u in (-1, -.35, .3, 1)]
        if prev:
            for i in range(3):
                f = max(0, noise(z * .9, i * 2.0) - .35) + smooth(-5, -.5, z)
                m.face([row[i], row[i + 1], prev[i + 1], prev[i]], mix('6f928b', 'eef3f1', min(1, f)), smooth=True)
        prev = row
    # The jet leaves the lip sideways and falls towards the right.
    x0, y0, z0 = channel(-.6), g(channel(-.6), -.6) + .22, -.6
    steps = [0, .09, .19, .32, .48, .66, .84, 1]
    strands = 7
    P = []
    for t in steps:
        drop = y0 - (y0 - .02) * (t ** 1.75)
        cx = x0 + .35 * t ** .75
        cz = z0 + 2.9 * t ** .5
        w = .5 + .5 * t
        P.append([(cx + w * (2 * i / strands - 1) * .93, drop + .10 * sin(i * 2.3 + t * 9) * (t > 0),
                   cz + .42 * cos((2 * i / strands - 1) * 1.5) + .13 * sin(i * 3.1 + t * 4)) for i in range(strands + 1)])
    for k in range(len(P) - 1):
        for i in range(strands):
            v = .55 + .45 * noise(i * 1.7, k * .5, 3)
            a, b = mix('86a59f', 'f6f9f8', v * (.62 + .38 * (i % 3 != 1))), mix('93b0aa', 'ffffff', min(1, v + .12) * (.66 + .34 * (i % 3 != 1)))
            m.face([P[k + 1][i], P[k + 1][i + 1], P[k][i + 1], P[k][i]], [b, b, a, a], smooth=True)
    # Thin side falls that slip down the slab.
    for x, w in ():
        z = lip(x)
        pts = [(rock(x, z + d) + .07, z + d + .06) for d in (-.6, 0, .35, .7, 1.0)]
        for (a, p), (b, q) in zip(pts, pts[1:]):
            m.face([(x - w, b, q), (x + w, b, q), (x + w * .8, a, p), (x - w * .8, a, p)], ['e4ecea'] * 2 + ['b9cbc7'] * 2, smooth=True)
    # Pool: white round the plunge, jade at the rim, deep green in the middle.
    px, pz = P[-1][4][0], P[-1][4][2] + .3
    rings, n = [0, .16, .3, .46, .64, .82, 1.0, 1.12], 22

    def shade(x, z):
        q = hypot((x - .4) / 7.4, (z - 9) / 7.0)
        d = hypot(x - px, (z - pz) * .85)
        c = mix('145a57', '4f9c8d', smooth(.35, .95, q) * .8 + .25 * noise(x * .7, z * .7))
        c = mix(c, '9fb8a4', smooth(.86, 1.05, q) * .6)
        return mix(c, 'f2f7f5', max(0, 1 - d / 2.7) ** .7 + max(0, noise(x * 1.5, z * 1.5, 8) - .6) * max(0, 1 - d / 7) * 2)
    P2 = [[(.4 + 7.4 * r * sin(i * tau / n), .05 * (noise(i, r * 9) - .5) * min(1, r * 9) + .13 * max(0, 1 - hypot(.4 + 7.4 * r * sin(i * tau / n) - px, 9 + 7 * r * cos(i * tau / n) - pz) / 2.2),
             9 + 7 * r * cos(i * tau / n)) for i in range(n)] for r in rings]
    for a, b in zip(P2, P2[1:]):
        for i in range(n):
            e = (i + 1) % n
            q = [b[i], b[e], a[e], a[i]] if a is not P2[0] else [b[i], b[e], a[i]]
            m.face(q, [shade(p[0], p[2]) for p in q], smooth=True)
    # Stepped run below the pool.
    prev = None
    for k in range(30):
        z = 15.9 + .64 * k
        c = channel(z) + .3 * sin(z * .9)
        w = 1.05 + .35 * sin(z * 1.3)
        y = max(rock(c + u * w, z + v) for u in (-.8, 0, .8) for v in (-.3, .3)) + .1 if k else -.03
        if prev:
            y = min(y, prev[0][1] + .01)
        row = [(c + u * w, y + .04 * (noise(z, u * 3) - .5), z) for u in (-1, -.3, .35, 1)]
        if prev:
            f = .75 * smooth(.15, .7, prev[0][1] - y)
            for i in range(3):
                g = [min(1, f + 1.4 * max(0, noise(p[0] * 2.4, p[2] * 1.3) - .52)) for p in (row[i], row[i + 1], prev[i + 1], prev[i])]
                m.face([row[i], row[i + 1], prev[i + 1], prev[i]], [mix('39594f', 'dfe9e6', v) for v in g], smooth=True)
        prev = row
    # Spray mounds at the foot of the jet.
    for i in range(9):
        a = i * 2.4
        m.blob(px + .95 * sin(a) * (.4 + .07 * i), .02, pz + .8 * cos(a) * (.4 + .07 * i), .42, .2 + .1 * m.rng.random(), .36, 'f7faf9', 6, 3)


def stones():
    m.at()
    grey = ['9a8478', 'a98f82', '7d7068', '93796b', 'b39c8e']
    for x, z, k in ((-5.6, 14.6, 2.3), (4.2, 15.6, 2.0), (6.8, 13.2, 2.5), (-3.0, 16.8, 1.4), (2.8, 18.4, 1.3), (-4.6, 21, 1.9), (3.6, 23, 2.1), (-2.2, 25.5, 1.4),
                    (.9, 27.4, 1.2), (-5.4, 28, 2.2), (4.6, 29.5, 1.8), (-8.2, 6, 2.4), (8.6, 7.5, 2.2), (-7.4, 11.5, 1.8), (-9, -2.5, 2.6), (6.4, -3.5, 2.4), (4.4, -8, 1.8), (-5.8, -9, 2.0)):
        y = rock(x, z) - .4 * k * .6
        m.rock((x, y, z), (k * m.rng.uniform(1.1, 1.5), k * m.rng.uniform(.6, .9), k * m.rng.uniform(.9, 1.2)), m.pick(grey), 7, 3, moss='6c7146' if abs(x) > 5 and m.rng.random() < .5 else None)
    # Tall jointed crags on both shoulders.
    for x, z, w, h in ((-15.5, -1.5, 5.6, 4.2), (-18, 5.5, 6, 4.4), (14.5, -3, 5.4, 3.6), (18.0, 3.5, 5.6, 4.0)):
        y = rock(x, z) - 1.6
        m.rock((x, y, z), (w, h, w * .8), m.pick(grey), 8, 5, .3, moss='616b3f')
        m.rock((x + w * .5, y - .6, z + 1.2), (w * .75, h * .62, w * .7), m.pick(grey), 7, 4, .3, moss='69704a')


WOOD = '8c6c4b'


def rail(a, b):
    L = hypot(b[0] - a[0], b[2] - a[2])
    n = max(1, round(L / 1.9))
    p = lambda t, h: tuple(u + (v - u) * t + (h if i == 1 else 0) for i, (u, v) in enumerate(zip(a, b)))
    for i in range(n + 1):
        x, y, z = p(i / n, 0)
        m.block(x - .06, x + .06, y - .1, y + 1.16, z - .06, z + .06, '6f5439')
    m.beam(p(0, 1.18), p(1, 1.18), .13, .07, '7d5f41')
    for h in (.3, .58, .86):
        m.tube([p(0, h), p(1, h)], [.02, .02], '5c6063', 3)


def walk(a, b, w, rails=(1, 1), legs=True):
    """Boardwalk of cross planks from a to b, rails left and right."""
    dx, dz = b[0] - a[0], b[2] - a[2]
    L = hypot(dx, dz)
    ux, uz = dx / L, dz / L
    nx, nz = -uz * w / 2, ux * w / 2
    n = max(1, round(L / .42))
    for i in range(n):
        t0, t1 = i / n, (i + .93) / n
        q = [(a[0] + dx * t + s * nx, a[1] + (b[1] - a[1]) * t, a[2] + dz * t + s * nz) for t, s in ((t0, -1), (t1, -1), (t1, 1), (t0, 1))]
        m.face(q, m.pick([WOOD, '97765a', '7f6243'], .1))
    for s in (-1, 1):
        e = lambda t, y: (a[0] + dx * t + s * nx * .96, a[1] + (b[1] - a[1]) * t + y, a[2] + dz * t + s * nz * .96)
        m.beam(e(0, -.17), e(1, -.17), .14, .28, '5f4a36')
        if rails[(s + 1) // 2]:
            rail(e(0, 0), e(1, 0))
        if legs:
            for t in (.08, .5, .92):
                x, y, z = e(t, -.3)
                g = min(rock(x, z), hill(x, z) + 1)
                if y - g > .3:
                    m.block(x - .09, x + .09, g - .5, y, z - .09, z + .09, '5b5f60')


def bridge():
    m.at()
    y, z = 2.35, 20.2
    # Bridge on two steel arches facing the falls.
    n = 12
    x0, x1 = -9.5, 9.5
    arch = lambda x: y + .55 * (1 - (x / 9.5) ** 2)
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        for k in range(4):
            p, q = a + (b - a) * k / 4, a + (b - a) * (k + .93) / 4
            m.face([(p, arch(p), z + .95), (q, arch(q), z + .95), (q, arch(q), z - .95), (p, arch(p), z - .95)], m.pick([WOOD, '97765a', '7f6243'], .1))
        for s in (-.9, .9):
            m.beam((a, arch(a) - .2, z + s), (b, arch(b) - .2, z + s), .16, .34, '71503a')
            m.block(a - .055, a + .055, arch(a) - .1, arch(a) + 1.16, z + s - .055, z + s + .055, '6f5439')
            m.beam((a, arch(a) + 1.18, z + s), (b, arch(b) + 1.18, z + s), .13, .07, '7d5f41')
            for h in (.35, .75):
                m.tube([(a, arch(a) + h, z + s), (b, arch(b) + h, z + s)], [.02, .02], '5c6063', 3)
    for x in (-9.5, 9.5):
        # Stone abutments.
        s = 1 if x > 0 else -1
        for r in range(4):
            m.block(min(x - .2 * s, x + 1.5 * s), max(x - .2 * s, x + 1.5 * s), y - 1.7 - 1.25 * r, y - .45 - 1.25 * r, z - 1.35 - .1 * r, z + 1.35 + .1 * r, m.pick(['8f8778', '9d9584', '7f786b']), 'snewt', .75, .04)
    # Viewing deck on the right, boardwalks to both slopes.
    walk((9.5, y, z), (12, y, z), 1.9, (0, 0), False)
    walk((12, y, 18.6), (17.5, y, 18.6), 5.4, (0, 0))
    rail((12.1, y, 15.95), (17.4, y, 15.95))
    rail((17.4, y, 15.95), (17.4, y, 18.4))
    rail((12.1, y, 15.95), (12.1, y, 19.1))
    rail((15.8, y, 21.25), (17.4, y, 21.25))
    walk((14.8, y, 21.3), (11.5, y + .6, 30), 1.8)
    walk((11.5, y + .6, 30), (8.5, 3.9, 38.5), 1.8)
    walk((-9.5, y, z), (-17, y + .5, 19), 1.9)
    walk((-17, y + .5, 19), (-21, 5.4, 26), 1.8)
    for u in (13.4, 16):
        m.block(u - .8, u + .8, y + .4, y + .48, 20.3, 20.75, '9b7a54')
        for k in (-.6, .6):
            m.block(u + k - .06, u + k + .06, y, y + .4, 20.35, 20.7, '5b5f60')
    # Board without lettering, and a lamp at each end of the bridge.
    m.block(16.75, 16.85, y, y + 1.7, 16.5, 18.1, '4f5b4b')
    m.face([(16.74, y + .8, 16.6), (16.74, y + .8, 18.0), (16.74, y + 1.6, 18.0), (16.74, y + 1.6, 16.6)], 'd2cfc0')
    for a, b in ((12.1, 19.15), (12.1, 21.2), (-9.5, 19.3), (-9.5, 21.1)):
        m.box((a, y + 1.32, b), (.16, .2, .16), 'ffe0a8', glow=True, bottom=False)


def trees():
    m.at()
    for x, z, h in ((-15.5, -3.5, 8), (-19, 6, 9.5), (14.5, -5.5, 8.5), (21, 3.5, 9), (-8.5, -13, 9), (9.5, -14, 10)):
        needles(x, rock(x, z) - .4, z, h)


def needles(x, y, z, h):
    """Mountain pine: bent red trunk and many small layered needle masses."""
    k = m.rng
    s = -1 if x < 0 else 1
    trunk = [(x - s * h * .07 * sin(t * 2.6), y + h * t, z + .05 * h * t) for t in (0, .3, .62, .95)]
    m.tube(trunk, [h * .024, h * .019, h * .014, h * .005], '7a5140', 5)
    for i in range(13):
        t = .42 + .56 * i / 12
        a = i * 2.4 + x
        r = h * (.27 * (1.12 - t) + .02)
        q = (x - s * h * .07 * sin(t * 2.6) + r * sin(a), y + h * t, z + .05 * h * t + r * cos(a))
        w = h * k.uniform(.1, .14) * (1.25 - .5 * t)
        green = tone(mix('3d5a38', '5f7842', k.random()), 1.25)
        n = 6
        ring = [(q[0] + w * k.uniform(.8, 1.2) * sin(j * tau / n), q[1] - .1 * w + .12 * w * k.random(), q[2] + w * k.uniform(.8, 1.2) * cos(j * tau / n)) for j in range(n)]
        for j in range(n):
            e = (j + 1) % n
            c = tone(green, k.uniform(.8, 1.15))
            m.face([ring[j], ring[e], (q[0], q[1] + .75 * w, q[2])], [tone(c, .75), tone(c, .75), tone(c, 1.25)])
            m.face([ring[e], ring[j], (q[0], q[1] - .3 * w, q[2])], [tone(c, .62), tone(c, .62), tone(c, .5)])


if __name__ == '__main__':
    gorge()
    hollow()
    water()
    stones()
    bridge()
    trees()
    m.save()
