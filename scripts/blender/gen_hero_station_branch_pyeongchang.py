"""KTX Pyeongchang Station: a bow fronted hall under a wide brown roof between two stone wings.

python3 scripts/blender/gen_hero_station_branch_pyeongchang.py
node scripts/regional-landmarks/gangwon/finish.mjs station-branch-pyeongchang

Metres, +Y up, the station square faces +Z (downhill, north). The roof plan is traced from the air; heights and elevations are estimates.
"""
from math import floor, hypot, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, car, sign, slab, tint  # noqa: E402

BASE = 555.5
# Terrain in the model frame above BASE, every 10 m from x -60, z -20.
GROUND = [
    [0.7, 1.3, 2.4, 3.6, 4.3, 5.3, 6.4, 7.0, 7.4, 8.5, 10.5, 12.7, 14.6, 16.5, 18.1],
    [-0.6, -0.0, 0.7, 1.8, 2.8, 3.9, 5.0, 5.6, 6.1, 7.3, 9.4, 11.7, 13.6, 15.4, 17.0],
    [-2.1, -1.5, -0.8, 0.0, 1.3, 2.4, 3.3, 4.1, 5.0, 6.2, 7.9, 10.0, 12.1, 13.7, 14.9],
    [-4.1, -3.1, -2.1, -1.2, -0.1, 0.8, 1.4, 2.4, 3.6, 4.8, 5.9, 7.9, 10.3, 12.0, 13.3],
    [-5.8, -4.6, -3.3, -2.1, -1.3, -0.6, -0.1, 0.6, 1.5, 2.7, 3.9, 5.7, 8.1, 10.2, 11.8],
    [-6.9, -6.0, -4.8, -3.1, -2.5, -2.0, -1.4, -1.1, -0.8, 0.1, 1.6, 3.4, 5.4, 7.9, 9.8],
    [-7.6, -7.0, -6.1, -4.6, -3.9, -3.4, -2.9, -2.9, -2.9, -2.3, -0.8, 1.0, 3.1, 5.3, 7.4],
    [-8.3, -7.6, -7.0, -6.0, -5.7, -5.4, -4.9, -4.9, -4.9, -4.3, -3.3, -1.6, 0.7, 2.8, 4.9],
]
ROCKS = ['9b9284', 'a59c8d', '8a8276', 'b0a696', '948d83', 'a29480', '7f796f', 'b8ad9b']
MORTAR, STEEL, CLOUD = '4f4a44', '5d666c', 'd3d5d1'
COURSE, LEAN = 1.1, .03
BACK, PLAZA = -15.7, 2.4
# Bow of the hall roof from east to west, as seen from the square from left to right.
FRONT = [(-14.6, -13.4), (-13.1, -5.8), (-10.1, 1.6), (-5.3, 7.7), (3.3, 12.9), (13.6, 14.2), (26.2, 11.5), (33.6, 7.2), (40.1, -0.8), (41.9, -10.5)]
CROWN, ROOF = 20.2, '6f5a50'


def lie(x, z):
    u, v = min(13.99, max(0, (x + 60) / 10)), min(6.99, max(0, (z + 20) / 10))
    i, j = floor(u), floor(v)
    u, v = u - i, v - j
    g = GROUND
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v


def spline():
    """Smooth the outline and return points with their arc length."""
    out = []
    p = [FRONT[0]] + FRONT + [FRONT[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(8):
            t = i / 8
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t * .8 + (2 * a[k] * .8 - (6 - .8 * 1) * b[k] + (6 - .8 * 2) * c[k] - .8 * d[k]) * t * t
                                   + (-.8 * a[k] + (4 - .8) * b[k] + (.8 - 4) * c[k] + .8 * d[k]) * t ** 3) for k in (0, 1)))
    out.append(FRONT[-1])
    acc, s = [0], 0
    for a, b in zip(out, out[1:]):
        s += hypot(b[0] - a[0], b[1] - a[1])
        acc.append(s)
    return out, acc


PATH, LEN = spline()


def on(s, y=0, off=0):
    """Point on the battered front: arc length s, height y, offset outwards."""
    s = min(LEN[-1], max(0, s))
    i = max(j for j in range(len(PATH) - 1) if LEN[j] <= s + 1e-9)
    a, b = PATH[i], PATH[i + 1]
    d = LEN[i + 1] - LEN[i]
    t = (s - LEN[i]) / d
    # Outward normal, averaged over a short length so the curve has no kinks.
    p, q = PATH[max(0, i - 1)], PATH[min(len(PATH) - 1, i + 2)]
    nx, nz = -(q[1] - p[1]), q[0] - p[0]
    m = hypot(nx, nz)
    o = off - LEAN * max(0, y)
    return a[0] + (b[0] - a[0]) * t + nx / m * o, y, a[1] + (b[1] - a[1]) * t + nz / m * o


def stone(k, place, s0, s1, y0, y1, first=False):
    """One dressed rock: uneven face, visible top and one return."""
    r = k.rng
    c = tint(r.choice(ROCKS), r.uniform(.9, 1.1))
    d = r.uniform(.14, .42)
    j = .045
    a, b, u, v = s0 + j, s1 - j, y0 + j, y1 - j
    w = [d + r.uniform(-.07, .07) for _ in range(4)]
    f = [place(a, u, w[0]), place(b, u, w[1]), place(b, v, w[2]), place(a, v, w[3])]
    k.face(f, [tint(c, .84), tint(c, .84), tint(c, 1.06), tint(c, 1.06)])
    k.face([f[3], f[2], place(b, v, 0), place(a, v, 0)], tint(c, 1.18))
    if first or r.random() < .6:
        k.face([f[0], f[3], place(a, v, 0), place(a, u, 0)], tint(c, .62))
    if r.random() < .5:
        k.face([f[2], f[1], place(b, u, 0), place(b, v, 0)], tint(c, .7))


def rampart(k, place, s0, s1, height, foot, bay=5.6, slots=(4, 9), wide=2.3):
    """Courses of rock from s0 to s1 with deep slot windows on two floors."""
    n = max(1, round((s1 - s0) / bay))
    bay = (s1 - s0) / n
    for i in range(n):
        a = s0 + i * bay
        h = min(height(a + .1), height(a + bay - .1))
        low = foot(a + bay / 2)
        rows = round(h / COURSE)
        k.face([place(a, low - 2, 0), place(a + bay, low - 2, 0), place(a + bay, h, 0), place(a, h, 0)], MORTAR)
        g0, g1 = a + bay * .36, a + bay * .36 + 1.15
        for q in range(-3, rows):
            y = q * COURSE
            if y + COURSE < low - .15:
                continue
            pair = next((t for t in slots if q in (t, t + 1)), None)
            gap = pair is not None and pair * COURSE > low + 1.2 and pair + 2 < rows
            # Courses overlap the window bays so that no joint runs through the wall.
            left = right = (q % 3) * .85
            if i == 0 or height(a - .1) < y + COURSE:
                left = 0
            if i == n - 1 or height(a + bay + .1) < y + COURSE:
                right = 0
            spans = [(a + left, g0), (g1, a + bay + right)] if gap else [(a + left, a + bay + right)]
            for u, v in spans:
                m = max(1, round((v - u) / wide + k.rng.uniform(-.25, .25)))
                cut = [u] + sorted(u + (v - u) * (t + k.rng.uniform(-.2, .2)) / m for t in range(1, m)) + [v]
                for e, w in zip(cut, cut[1:]):
                    stone(k, place, e, w, y, y + COURSE, e == u)
            if gap and q == pair:
                t = y + 2 * COURSE
                k.face([place(g0, y, .16), place(g1, y, .16), place(g1, t, .16), place(g0, t, .16)], ['22313a', '22313a', '46616f', '46616f'])
                if k.rng.random() < .75:
                    k.face([place(g0 + .1, y + .7, .18), place(g1 - .1, y + .7, .18), place(g1 - .1, t - .15, .18), place(g0 + .1, t - .15, .18)],
                           'a8946a', glow=True)
                for e in (y, t - .06):
                    k.face([place(g0, e, .24), place(g1, e, .24), place(g1, e + .08, .24), place(g0, e + .08, .24)], STEEL)
        # Coping stones along the parapet.
        k.face([place(a, h, .46), place(a + bay, h, .46), place(a + bay, h + .32, .46), place(a, h + .32, .46)], 'bdb4a4')
        k.face([place(a, h + .32, .46), place(a + bay, h + .32, .46), place(a + bay, h + .32, -.7), place(a, h + .32, -.7)], 'c8bfaf')
        k.face([place(a, h, .46), place(a, h, 0), place(a + bay, h, 0), place(a + bay, h, .46)], '6b645a')
        for e, o in ((a, -1), (a + bay, 1)):
            other = height(e + o * .2)
            if other < h - .1 or e in (s0, s1):
                p = [place(e, other if s0 < e < s1 else low, 0), place(e, other if s0 < e < s1 else low, -.7), place(e, h + .32, -.7), place(e, h + .32, .46), place(e, h, .46), place(e, h, 0)]
                k.face(p if o < 0 else p[::-1], 'a0978a')


def vault(x):
    """Height of the hall roof: highest over the entrance, lower towards the wings."""
    return CROWN - 3.4 * ((x - 14) / 28) ** 2


def line(x0, z0, x1, z1):
    d = hypot(x1 - x0, z1 - z0)
    ux, uz = (x1 - x0) / d, (z1 - z0) / d

    def place(s, y, off):
        o = off - LEAN * max(0, y)
        return x0 + ux * s - uz * o, y, z0 + uz * s + ux * o
    return place, d


def wing(k, x0, x1, z0, z1, h, outer, sag):
    """Stone wing with a hanging roof and a pale frame at its outer end."""
    y = floor((h - 1.2) / COURSE) * COURSE
    for a in ((x0, z1, x1, z1), (x1, z1, x1, z0) if outer > 0 else (x0, z0, x0, z1)):
        rock, d = line(*a)
        low = min(lie(*rock(d * t, 0, 0)[::2]) for t in (0, .5, 1))
        q = max(2, floor((low + 2) / COURSE) + 1)
        rampart(k, rock, 0, d, lambda s: y, lambda s, rock=rock: lie(*rock(s, 0, 0)[::2]), 6, (q, q + 4), 2.4)
    k.face([(x1, -1, z0), (x0, -1, z0), (x0, y + .3, z0), (x1, y + .3, z0)], '9b9386')
    for i in range(4):
        a = x0 + (x1 - x0) * (i + .2) / 4
        k.box(a, a + 3.2, y - 2.4, y - .8, z0 - .08, z0, '3d5563', 'bts')
    n, u0, u1, v0, v1 = 6, x0 - (.9 if outer < 0 else 0), x1 + (.9 if outer > 0 else 0), z0 - .8, z1 + 1.4
    top = [(u0 + (u1 - u0) * i / n, h + sag * (2 * i / n - 1) ** 2) for i in range(n + 1)]
    for (a, p), (b, r) in zip(top, top[1:]):
        k.face([(a, p, v1), (b, r, v1), (b, r + .3, v0), (a, p + .3, v0)], ROOF, (0, 1, 0), vary=.04)
        k.face([(a, y + .3, z1), (b, y + .3, z1), (b, r - .4, z1), (a, p - .4, z1)], ['33474f'] * 2 + ['5d7885'] * 2)
        k.face([(a, p - .5, v1), (b, r - .5, v1), (b, r - .5, z0), (a, p - .5, z0)], 'b09268', (0, -1, 0))
        k.face([(a, p - .5, v1), (b, r - .5, v1), (b, r, v1), (a, p, v1)], CLOUD)
        k.face([(b, r - .5, v0), (a, p - .5, v0), (a, p + .3, v0), (b, r + .3, v0)], CLOUD)
        k.beam((a, p + .05, v1), (a, p + .35, v0), .08, .12, tint(ROOF, 1.2), ends=False)
    e = u1 if outer > 0 else u0
    k.box(min(e, e + outer * 1.3), max(e, e + outer * 1.3), top[-1 if outer > 0 else 0][1] - .9, top[-1 if outer > 0 else 0][1] + .25, v0, v1, 'd8d3c8', '')
    x = x1 if outer > 0 else x0
    k.face([(x, y + .3, z1), (x, y + .3, z0), (x, h + sag - .3, z0), (x, h + sag - .3, z1)], '8f887c', (outer, 0, 0))


def body(k):
    wing(k, -40.6, -13.5, -15.6, .2, 11.4, -1, .9)
    wing(k, 41, 66, -13.6, 2.4, 18.4, 1, .9)
    # Rear wall of the hall towards the tracks.
    n = 11
    for i in range(n):
        a, b = -13.5 + 54.7 * i / n, -13.5 + 54.7 * (i + 1) / n
        p, q = vault(a) - .5, vault(b) - .5
        k.face([(b, 0, BACK), (a, 0, BACK), (a, p, BACK), (b, q, BACK)], 'a69d8f', vary=.05)
        k.face([(b - .5, 11.5, BACK - .05), (a + .5, 11.5, BACK - .05), (a + .5, 15, BACK - .05), (b - .5, 15, BACK - .05)], ['3d5563'] * 2 + ['5f7a87'] * 2)
        k.face([(b - .7, 11.7, BACK - .07), (a + .7, 11.7, BACK - .07), (a + .7, 13, BACK - .07), (b - .7, 13, BACK - .07)], '97886a', glow=True)


def roofs(k):
    """Brown sheet roof: a bow in plan, a shallow vault in height, white rim along the bow."""
    n = 36
    pts = [on(LEN[-1] * i / n) for i in range(n + 1)]
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        ax, az, bx, bz = a[0], a[2], b[0], b[2]
        if bx - ax < .05:
            continue
        p, q = vault(ax), vault(bx)
        m = -9.0
        lo, hi = min(m, az), min(m, bz)
        k.face([(ax, p, az), (bx, q, bz), (bx, q + .4, hi), (ax, p + .4, lo)], ROOF, (0, 1, 0), vary=.03)
        k.face([(ax, p + .4, lo), (bx, q + .4, hi), (bx, q - .1, BACK - .6), (ax, p - .1, BACK - .6)], tint(ROOF, .93), (0, 1, 0), vary=.03)
        k.face([(ax, p - .7, az), (bx, q - .7, bz), (bx, q + .12, bz), (ax, p + .12, az)], 'dedbd2')
        k.face([(ax, p - .7, az), (bx, q - .7, bz), (bx, q - .7, BACK), (ax, p - .7, BACK)], 'b09268', (0, -1, 0))
        k.face([(bx, q - .7, BACK - .6), (ax, p - .7, BACK - .6), (ax, p - .1, BACK - .6), (bx, q - .1, BACK - .6)], CLOUD)
        if i % 2 == 0:
            k.beam((ax, p + .06, az), (ax, p + .46, lo), .08, .12, tint(ROOF, 1.2), ends=False)


def hall(k):
    """Glass bow between stone piers, three storeys high under the roof edge."""
    n, inset = 26, -1.9
    s = [LEN[-1] * i / n for i in range(n + 1)]

    def pane(i, y, off=0):
        x, _, z = on(s[i], 0, inset + off)
        return x, y, z

    for i in range(n):
        head = [vault(pane(j, 0)[0]) - .7 for j in (i, i + 1)]
        low = min(lie(*pane(j, 0)[::2]) for j in (i, i + 1)) - 1.5
        base = max(PLAZA, max(lie(*pane(j, 0)[::2]) for j in (i, i + 1)) + .5)
        base = PLAZA if 8 <= i <= 15 else base
        rock = i < 4 or i >= n - 4

        def bar(a, b, off, color, glow=False, i=i):
            k.face([pane(i, a, off), pane(i + 1, a, off), pane(i + 1, b, off), pane(i, b, off)], color, glow=glow)
        k.face([pane(i, low), pane(i + 1, low), pane(i + 1, base), pane(i, base)], '857d71')
        if rock:
            def place(d, y, off, i=i):
                a, b = pane(i, y, off), pane(i + 1, y, off)
                return tuple(u + (v - u) * d for u, v in zip(a, b))
            k.face([pane(i, base), pane(i + 1, base), pane(i + 1, head[1]), pane(i, head[0])], MORTAR)
            for j in range(floor((min(head) - base) / COURSE)):
                y = base + j * COURSE
                cut = k.rng.uniform(.3, .7)
                stone(k, place, 0, cut, y, y + COURSE)
                stone(k, place, cut, 1, y, y + COURSE)
            continue
        rows = [base, base + 4.2, base + 4.9, base + 8.8, base + 9.5]
        for j, (a, b) in enumerate(zip(rows, rows[1:])):
            if j % 2:
                bar(a, b, .06, '737c80')
                bar(b - .14, b, .2, CLOUD)
                continue
            c = ['37535f', '3f5d6a', '314a57'][(i * 5 + j) % 3]
            bar(a, b, 0, [tint(c, .65)] * 2 + [tint(c, 1.4)] * 2)
            if (i * 3 + j) % 5 < 3:
                bar(a + 2.1, b - .25, .03, tint('9c8c68', k.rng.uniform(.85, 1.15)), True)
            bar(a + 1.9, a + 1.98, .1, STEEL)
        if min(head) > rows[-1]:
            k.face([pane(i, rows[-1]), pane(i + 1, rows[-1]), pane(i + 1, head[1]), pane(i, head[0])], ['3f5d6a'] * 2 + ['64828f'] * 2)
            if i % 2:
                bar(rows[-1] + .4, min(head) - .5, .03, '9c8c68', True)
        d = .8 if i % 3 == 0 else .3
        w = .012 if i % 3 else .06
        ends = [on(s[i] + e * LEN[-1] * w / 3, 0, inset + g)[::2] for e, g in ((-1, 0), (-1, d), (1, d), (1, 0))]
        for (a, b), c in zip(zip(ends, ends[1:]), ('9a9285', 'c3baaa', '877f73') if i % 3 == 0 else ('8e979b', 'c6cbca', '7a8387')):
            k.face([(a[0], base, a[1]), (b[0], base, b[1]), (b[0], head[0], b[1]), (a[0], head[0], a[1])], c)
    # Entrance block with two pairs of doors and a steel canopy.
    k.box(4.5, 23.5, 5.9, 6.4, 10.8, 19.6, 'c4c8c6', '', top='a2a8a9', foot='aeb2b0')
    k.box(4.5, 23.5, 5.84, 5.9, 19.1, 19.3, 'f0ddb0', 't', glow=True)
    for x in (5.4, 14, 22.6):
        k.box(x - .2, x + .2, PLAZA, 5.9, 18.4, 18.8, STEEL, 'bt')
    for x in (9.6, 18.4):
        z = 14.4
        k.box(x - 2.4, x + 2.4, PLAZA, 5.5, z - 4, z, '46626f', 'bn', foot='2c3e47')
        for i in range(4):
            a = x - 2.4 + i * 1.2
            k.face([(a, PLAZA, z + .02), (a + 1.2, PLAZA, z + .02), (a + 1.2, 4.9, z + .02), (a, 4.9, z + .02)], ['3c5561'] * 2 + ['7894a1'] * 2)
            k.face([(a + .1, 3.8, z + .04), (a + 1.1, 3.8, z + .04), (a + 1.1, 4.8, z + .04), (a + .1, 4.8, z + .04)], 'b3a274', glow=True)
            k.box(a - .04, a + .04, PLAZA, 4.9, z, z + .1, CLOUD, 'btn')
        k.box(x - 2.5, x + 2.5, 4.9, 5.5, z - 1, z + .2, '35424a', 'n')
    k.box(10, 18, 6.4, 8, 19.1, 19.3, '2b4a6b', 'b')
    sign(k, '평창역', 14, 6.65, 19.33, 1.1, 'f2efe4', True, 1.35, .12)


def shelter(k, x0, x1, z0, z1, along=0):
    """Dark glazed canopy over the bus and taxi lanes, following the fall of the forecourt."""
    n = max(2, round(((x1 - x0) if not along else (z1 - z0)) / 8))
    line = [((x0 + (x1 - x0) * i / n, (z0 + z1) / 2) if not along else ((x0 + x1) / 2, z0 + (z1 - z0) * i / n)) for i in range(n + 1)]
    h = [lie(*line[0]) + 4 + along * .5, lie(*line[-1]) + 4 + along * .5]
    for i in range(n + 1):
        x, z = line[i]
        y = h[0] + (h[1] - h[0]) * i / n
        if not along:
            for c in (z0 + .9, z1 - .9):
                k.box(x - .12, x + .12, lie(x, c) - .5, y, c - .12, c + .12, 'c9cccb', 'bt')
        if i == n:
            break
        u, v = line[i + 1]
        w = h[0] + (h[1] - h[0]) * (i + 1) / n
        a = [(x, y, z1), (u, w, z1), (u, w, z0), (x, y, z0)] if not along else [(x0, y, z), (x1, y, z), (x1, w, v), (x0, w, v)]
        up = [(p, q + .25, r) for p, q, r in a]
        k.face(up, ['2f4552', '2f4552', '3f5a68', '3f5a68'], (0, 1, 0), vary=.05)
        k.face(a, '8a9296', (0, -1, 0))
        for p, q in ((0, 1), (2, 3)) if not along else ((1, 2), (3, 0)):
            k.face([a[p], a[q], up[q], up[p]], CLOUD, (0, 0, 1 if p == 0 else -1) if not along else (1 if p == 1 else -1, 0, 0))


def square(k):
    # Paved terrace held above the slope, with steps down to the forecourt.
    x0, x1, z1 = 1, 25, 23
    slab(k, x0, x1, 8, z1, PLAZA, 'aba598', (8, 5), 5, .07)
    k.box(9.4, 9.8, PLAZA, PLAZA + .012, 15, z1, 'b99a45', 'b')
    k.steps(5, 23, z1, z1 + 4.6, -.3, PLAZA, 14, 'b4ad9f', -4)
    k.rail([(x0 + .2, PLAZA, z1 - .2), (5, PLAZA, z1 - .2)], 'b9bfbf', 1.1, 2, 3)
    k.rail([(x0 + .2, PLAZA, 13.5), (x0 + .2, PLAZA, z1 - .2)], 'b9bfbf', 1.1, 2.4, 3)
    for x in (6, 12, 16, 22):
        k.box(x - 1.1, x + 1.1, PLAZA + .4, PLAZA + .5, 21, 21.5, 'a87d52', '')
        k.box(x - .9, x + .9, PLAZA, PLAZA + .4, 21.2, 21.3, '4b5054', 'bt')
    shelter(k, 20, 68.5, 29.3, 34.3)
    shelter(k, 29, 67, 20.3, 24.5)
    shelter(k, 37, 43, 17.5, 37.5, 1)
    car(k, 33, 27, pi / 2, 'c9772e', lie(33, 27) + .02)
    car(k, 39.5, 27, pi / 2, 'dcdcd8', lie(39.5, 27) + .02)


if __name__ == '__main__':
    kit = Kit('Pyeongchang Station', (.95, .8, .52), rough=.82, seed=11)
    body(kit)
    roofs(kit)
    hall(kit)
    square(kit)
    kit.save('station-branch-pyeongchang')
