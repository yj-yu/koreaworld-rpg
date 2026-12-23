"""Goseokjeong, Cheorwon: the lone granite rock in the Hantan gorge and the
two storey pavilion on the bank above it.

python3 scripts/blender/gen_hero_cheorwon_goseokjeong.py
y = 0 is the water surface. +X is east and +Z is south.
"""
from math import atan2, cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, bracket, mesh, parts, post  # noqa: E402
from gen_hero_namwon_gwanghallu import roof  # noqa: E402

ID = 'cheorwon-goseokjeong'
m = Sculpt(ID, 77)
PALETTE.update(wood=(.27, .066, .042), jade=(.05, .24, .17), tile=(.085, .092, .10), ridge=(.15, .155, .16),
               stone=(.44, .41, .36), lime=(.70, .65, .55), deck=(.24, .13, .075), trim=(.19, .37, .30),
               ochre=(.58, .30, .10), base=(.10, .09, .075), block=(.24, .22, .18))


def crag(cx, cz, height, rx, rz, seed, turn=0, sides=40, rows=20, taper=.45, base=-3, cleft=None):
    """Jointed granite: vertical buttresses, ledges and a broken crown."""
    def gap(a, t):
        # A narrow crack that opens into the hollow inside the rock.
        if cleft is None:
            return 0
        d = abs((a - cleft - .16 * sin(t * 7) + pi) % tau - pi)
        return max(0, 1 - d / .2) * min(1, max(0, (.82 - t) * 6))

    def radius(a, t):
        joint = abs(((a * 3.5 / pi + noise(t * 2.2, seed) * .5) % 1) - .5) * 2
        r = 1 - taper * t ** 4 - .10 * t + .10 * (1 - t)
        r *= 1 + .62 * (noise(cos(a) * 1.5 + seed, t * 2.3, sin(a) * 1.5) - .5)
        r *= 1 + .24 * (noise(cos(a) * 4.5 + seed, t * 6.5, sin(a) * 4.5) - .5)
        r -= .15 * max(0, joint - .72) / .28 * (1 - .4 * t)
        ledge = (t * 5.3 + noise(a * 1.4, seed)) % 1
        return r - .08 * ledge - .5 * gap(a, t)

    grid = []
    for j in range(rows + 1):
        t = j / rows
        ring = []
        for i in range(sides):
            a = tau * i / sides
            r = radius(a, t)
            y = base + (height - base) * (t - .07 * noise(cos(a) * 2 + seed, t * 2, sin(a) * 2) * t)
            x, z = rx * r * cos(a), rz * r * sin(a)
            ring.append((cx + x * cos(turn) - z * sin(turn), y, cz + x * sin(turn) + z * cos(turn)))
        grid.append(ring)

    def color(p, a, t):
        n = noise(p[0] * .55, p[1] * .45, p[2] * .55 + seed)
        f = noise(p[0] * 1.9, p[1] * 1.5, p[2] * 1.9)
        c = mix('7a766d', 'b3aa9a', n * .8 + f * .3)
        c = mix(c, '9c7e69', max(0, n - .62) * 1.6)
        streak = noise(a * 9 + seed, p[1] * .1)
        c = mix(c, '45443f', max(0, streak - .56) * 1.9)
        c = mix(c, '3b3d38', max(0, 1 - p[1] / 1.6) * .75)      # wet foot
        joint = abs(((a * 3.5 / pi + noise(t * 2.2, seed) * .5) % 1) - .5) * 2
        return tone(c, (1 - .5 * max(0, joint - .72) / .28) * (1 - .88 * gap(a, t)))

    for j in range(rows):
        for i in range(sides):
            k = (i + 1) % sides
            q = [grid[j][k], grid[j][i], grid[j + 1][i], grid[j + 1][k]]
            cols = [color(grid[a][b], tau * b / sides, a / rows) for a, b in ((j, k), (j, i), (j + 1, i), (j + 1, k))]
            m.face(q[:3], cols[:3])
            m.face([q[0], q[2], q[3]], [cols[0], cols[2], cols[3]])
    crown = grid[-1]
    top = (sum(p[0] for p in crown) / sides, height + .5, sum(p[2] for p in crown) / sides)
    for i in range(sides):
        k = (i + 1) % sides
        m.face([crown[k], crown[i], top], [mix('8f8a80', '5d6640', .6)] * 2 + ['59643b'])
    return top


def rocks():
    top = crag(18, 19, 11.6, 6.4, 5.2, 5, .3, 42, 17, cleft=pi + .55)
    side = crag(25.6, 22.7, 7.6, 5.0, 4.4, 19, -.2, 32, 12, .5)
    crag(11.2, 24.0, 4.4, 4.4, 3.6, 31, .5, 28, 9, .5)
    crag(19, 27.2, 2.6, 5.8, 3.4, 44, .1, 26, 7, .45)
    m.pine(top[0] - 1.4, top[1] - .5, top[2] + .3, 6.2, (-.12, .06), 1.15, 8)
    m.pine(top[0] + 1.6, top[1] - .8, top[2] - .8, 4.8, (.2, -.05), 1.15, 7)
    m.pine(side[0] + .3, side[1] - .4, side[2], 4.9, (.16, .1), 1.1, 7)
    for i in range(16):
        a = i * 2.399
        r = 1.2 + .22 * i
        x, z = top[0] + r * cos(a) * .9, top[2] + r * sin(a) * .7
        m.rock((x, 9.9 - .16 * i + (.6 if i % 3 else 0), z), (1.7, .95, 1.5), '4c5c34', 6, 2)
    for i in range(46):
        a, r = m.rng.random() * tau, m.rng.uniform(9, 27)
        x, z = 18 + r * cos(a) * 1.05, 20 + r * sin(a) * .95
        s = .7 + 2.4 * m.rng.random() ** 2.2
        m.rock((x, -.7 + max(0, (4 - z) * .12) + max(0, (0 - x) * .12), z), (s * 1.4, s * .95, s),
               m.rng.choice(['9a9386', '847e74', '6d6961', 'aaa08f', '545149']), 6, 2)


def water():
    """River in the bend. The surrounding ground closes the outline."""
    def paint(x, y, z):
        d = ((x - 18) ** 2 / 1.5 + (z - 22) ** 2) ** .5
        c = mix('2f4a47', '223638', noise(x * .16, z * .22, 3))
        c = mix(c, '6d8c80', max(0, noise(x * .7, z * 1.6, 5) - .62) * 1.5)
        return mix(c, '9fb0a4', max(0, 1 - abs(d - 8.6) / 1.4) * .5 * noise(x, z))
    m.ground([-14 + 4 * i for i in range(17)], [-9 + 4 * i for i in range(18)],
             lambda x, z: .02 * noise(x * .8, z * .8), paint)


PLACE, FACE, BASE = (-29.4, -19.3), 1.40, 21.2
STEPS = [16.7, 15.6, 14.5, 13.3, 11.9, 10.5, 9, 7.6, 6.1, 4.7, 3.4, 2.1, 0.9]


def pavilion():
    # Three by two bays on concrete columns, balustraded upper floor.
    xs, ys = (-3.75, -1.3, 1.3, 3.75), (-2.1, 0, 2.1)
    box(ID, 'base', (0, 0, -3.4), (10.3, 7.1, 6.8))
    # Coursed facing on the four sides of the plinth, one quad for each block.
    for k in range(9):
        for side in range(4):
            across, out = ((10.3, 3.57) if side % 2 == 0 else (7.1, 5.17))
            count = round(across / 1.15)
            for i in range(-1, count + 1):
                u0 = max(-across / 2, -across / 2 + (i + .5 * (k % 2)) * across / count)
                u1 = min(across / 2, -across / 2 + (i + 1 + .5 * (k % 2)) * across / count)
                if u1 - u0 < .1:
                    continue
                z0, z1 = -.68 * (k + 1), -.68 * k
                c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][side]
                quad = [(u * c + out * s, u * s - out * c, z) for u, z in
                        ((u0 + .02, z0 + .02), (u1 - .02, z0 + .02), (u1 - .02, z1 - .02), (u0 + .02, z1 - .02))]
                mesh(ID, 'block', quad, [(0, 1, 2, 3)], .3)
    box(ID, 'stone', (0, 0, .09), (9.6, 6.2, .22), .05)
    for x in xs:
        for y in ys:
            post(ID, 'stone', x, y, [(.15, .33, .33), (.42, .27, .27)], 8)
            post(ID, 'wood', x, y, [(.40, .19, .19), (2.55, .18, .18)], 10)
            if y:
                post(ID, 'wood', x, y, [(2.8, .165, .165), (5.35, .15, .15)], 10)
                bracket(ID, x, y, 5.42, -1 if y < 0 else 1, 1, 2)
            elif abs(x) > 3:
                post(ID, 'wood', x, y, [(2.8, .165, .165), (5.35, .15, .15)], 10)
                bracket(ID, x, y, 5.42, -1 if x < 0 else 1, 0, 2)
    for i in range(18):
        box(ID, 'deck', (-4.25 + .5 * i, 0, 2.78), (.485, 5.5, .07), .14)
    for s in (-1, 1):
        box(ID, 'wood', (0, s * 2.1, 2.58), (8.7, .26, .3))
        box(ID, 'wood', (s * 3.75, 0, 2.58), (.26, 5.1, .3))
        box(ID, 'jade', (0, s * 2.72, 2.68), (9.0, .1, .22))
        box(ID, 'jade', (s * 4.48, 0, 2.68), (.1, 5.5, .22))
        for h, c, w in ((5.18, 'jade', .2), (5.32, 'ochre', .06), (5.44, 'wood', .16)):
            box(ID, c, (0, s * 2.1, h), (7.9, .24, w))
            box(ID, c, (s * 3.75, 0, h), (.24, 4.6, w))
        box(ID, 'jade', (0, s * 2.62, 5.78), (8.6, .2, .2))
        box(ID, 'jade', (s * 4.26, 0, 5.78), (.2, 5.4, .2))
        # Railings of the upper floor with cross pattern panels.
        for h, t in ((3.02, .07), (3.32, .06), (3.72, .1)):
            box(ID, 'wood', (0, s * 2.66, h), (8.9, .08, t))
            box(ID, 'wood', (s * 4.42, 0, h), (.08, 5.4, t))
        for i in range(-6, 7):
            box(ID, 'jade' if i % 2 else 'wood', (i * .72, s * 2.66, 3.25), (.08, .07, .9))
        for i in range(-3, 4):
            box(ID, 'jade' if i % 2 else 'wood', (s * 4.42, i * .78, 3.25), (.07, .08, .9))
        for x in xs:
            for color, r, d in (('jade', .13, 2.74), ('ochre', .07, 2.755)):
                ring = [(x + r * cos(i * pi / 4), s * d, 5.78 + r * sin(i * pi / 4)) for i in range(8)]
                from_mesh(color, ring, s)
        box(ID, 'lime', (s * 2.9, 0, 6.9), (.05, 2.0, .7))
    box(ID, 'plaque', (0, -2.84, 5.62), (1.7, .08, .56))
    box(ID, 'lime', (0, -2.89, 5.62), (1.54, .02, .42))
    for i in range(13):
        box(ID, 'stone', (-5.35 - .31 * i, 0, -.35 - .23 * i), (.33, 2.6, .7), .07)
    # Steps between the floors at the rear.
    for i in range(11):
        box(ID, 'deck', (-2.6 + .30 * i, 1.05, .38 + .22 * i), (.32, 1.2, .1))
    roof(ID, (0, 0), 5.55, 3.95, 3.35, 1.7, 6.0, 7.0, 8.15)
    soffit()
    verts, faces, colors, shading = parts[ID]
    c, s = cos(FACE), sin(FACE)

    def at(p):
        x, y, z = p[0], p[2], -p[1]
        return PLACE[0] + x * c + z * s, BASE + y, PLACE[1] - x * s + z * c
    for f, rgba, soft in zip(faces, colors, shading):
        color = rgba[:3]
        m.face([at(verts[i]) for i in f],
               [tone(color, .78 if verts[i][2] < .5 else 1) for i in f], smooth=soft)
    for u in (-1.3, 1.3):
        x, y, z = at((u, 0, 5.0))
        m.lathe(x, z, [(.05, y - .34), (.17, y - .26), (.17, y - .05), (.05, y + .02)], 'ffd9a0', 6, glow=True)


def soffit():
    """Close the underside of the eaves with boards between painted rafters."""
    for side in range(4):
        half, deep = ((5.5, 3.9) if side % 2 == 0 else (3.9, 5.5))
        inner, back = ((3.5, 1.9) if side % 2 == 0 else (1.9, 3.5))
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][side]
        n = 22 if half > 4 else 16
        for i in range(n):
            a, b = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            lift = lambda u: 5.93 + .47 * u ** 8
            pts = [(a * half, -deep, lift(a)), (a * inner, -back, 6.75), (b * inner, -back, 6.75), (b * half, -deep, lift(b))]
            mesh(ID, 'jade' if i % 2 else 'wood', [(x * c - y * s, x * s + y * c, z) for x, y, z in pts], [(0, 1, 2, 3)])
    mesh(ID, 'wood', [(-3.5, -1.9, 6.75), (-3.5, 1.9, 6.75), (3.5, 1.9, 6.75), (3.5, -1.9, 6.75)], [(0, 1, 2, 3)])


def from_mesh(color, ring, s):
    face = tuple(range(8))
    mesh(ID, color, ring, [face if s < 0 else face[::-1]])


def path():
    # Stone stair following the bank from the pavilion to the gravel shore.
    n = len(STEPS) - 1
    a, b = (-30, -9.5), (4, 10)
    yaw = atan2(b[0] - a[0], b[1] - a[1])
    for i in range(50):
        t = i / 49
        k = min(n - 1, int(t * n))
        y = STEPS[k] + (STEPS[k + 1] - STEPS[k]) * (t * n - k) + .35
        x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        m.box((x, y - .5, z), (2.3, 1.1, .78), m.rng.choice(['9b9486', '8b857a', 'a8a091']), yaw, vary=.08, bottom=False)
        if i % 5 == 0:
            for s in (-1, 1):
                px, pz = x + s * 1.2 * cos(yaw), z - s * 1.2 * sin(yaw)
                m.beam((px, y - .3, pz), (px, y + 1.0, pz), .1, .1, '6c5540')
                if i < 45:
                    v = (i + 5) / 49
                    j = min(n - 1, int(v * n))
                    yy = STEPS[j] + (STEPS[j + 1] - STEPS[j]) * (v * n - j) + .35
                    qx = a[0] + (b[0] - a[0]) * v + s * 1.2 * cos(yaw)
                    qz = a[1] + (b[1] - a[1]) * v - s * 1.2 * sin(yaw)
                    for h in (.5, .95):
                        m.beam((px, y + h, pz), (qx, yy + h, qz), .07, .07, '7c6349')


rocks()
water()
pavilion()
path()
if __name__ == '__main__':
    m.save()
