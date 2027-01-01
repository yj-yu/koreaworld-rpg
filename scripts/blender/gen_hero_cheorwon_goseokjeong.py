"""Goseokjeong, Cheorwon: the lone granite rock in the Hantan gorge and the
pavilion on the north bank that looks at it.

python3 scripts/blender/gen_hero_cheorwon_goseokjeong.py
y = 0 is the water surface. +X is east and +Z is south.
"""
from math import atan2, cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE, box, mesh, parts, post  # noqa: E402
import gen_hero_namwon_gwanghallu as kit  # noqa: E402

ID = 'cheorwon-goseokjeong'
m = Sculpt(ID, 77)
PALETTE.update(wood=(.27, .066, .042), jade=(.05, .24, .17), tile=(.085, .092, .10), ridge=(.15, .155, .16),
               stone=(.44, .41, .36), lime=(.70, .65, .55), deck=(.24, .13, .075), trim=(.19, .37, .30),
               ochre=(.58, .30, .10), base=(.10, .09, .075), block=(.24, .22, .18))


# The shared tiled roof with wider courses and only the ridge tubes: this one is seen from the gorge.
_tube, _slope = kit.tube, kit.tiled_slope
kit.tube = lambda group, color, line, r, n=5: _tube(group, color, line[::2] if len(line) > 4 and len(line) % 2 else line, r, 5) if color == 'ridge' else None
kit.tiled_slope = lambda group, surface, width, double: _slope(group, surface, width, False, 1.0)
roof = kit.roof


def bracket(group, x, y, z, side, axis, tiers):
    for k in range(tiers):
        reach = .5 + .34 * k
        size = (.16, reach, .13) if axis else (reach, .16, .13)
        shift = side * (.1 + .12 * k)
        box(group, 'jade' if k % 2 else 'ochre', (x, y + shift, z + .07 + .16 * k) if axis else (x + shift, y, z + .07 + .16 * k), size)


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
        r = 1 - taper * t ** 4 - .06 * t + .06 * (1 - t)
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


def slab(points, height, thick, color):
    """A smooth sloping granite slab: outline, height of each corner, broken edge."""
    top = [(x, h + height, z) for x, h, z in points]
    cx, cy, cz = (sum(p[i] for p in top) / len(top) for i in range(3))
    mid = (cx, cy + .35, cz)
    for i, p in enumerate(top):
        q = top[(i + 1) % len(top)]
        e, f = [(cx + (v[0] - cx) * .82, v[1] + .3, cz + (v[2] - cz) * .82) for v in (p, q)]
        shade = lambda v: tone(color, .8 + .4 * noise(v[0] * .5, v[2] * .5, 7))
        m.face([f, e, mid], [shade(f), shade(e), shade(mid)], smooth=True)
        m.face([q, p, e, f], [tone(color, .72), tone(color, .72), shade(e), shade(f)], smooth=True)
        lo = [(v[0] + (v[0] - cx) * .06, v[1] - thick, v[2] + (v[2] - cz) * .06) for v in (p, q)]
        m.face([lo[1], lo[0], p, q], ['4a4843', '4a4843', tone(color, .62), tone(color, .62)])


def rocks():
    # The tall jointed column stands on the river side, a lower shelf leans on its west.
    top = crag(-29, 40, 17.5, 8.2, 13.5, 5, 0, 32, 13, taper=.12, cleft=pi + .85)
    side = crag(-39.5, 41, 12, 6.4, 11, 19, .15, 22, 8, .4, base=1)
    crag(-33, 57, 8.5, 8, 6.5, 31, .3, 18, 5, .5, base=0)
    # Smooth slabs falling towards the shore north west of the column.
    slab([(-37, 1.6, 17), (-29, 0, 19), (-24, 2.4, 27), (-31, 4, 31), (-39, 4.2, 29), (-43, 3, 23)], 6.3, 7, '918c82')
    slab([(-52, 1.8, 26), (-43.5, 2.8, 24), (-38, 4.4, 31), (-42, 4.2, 40), (-50, 2.8, 38), (-55, 1.2, 32)], 6.4, 7, '9a958a')
    slab([(-57, .4, 38), (-49, 2, 38), (-45, 2, 47), (-51, 1, 52), (-58, 0, 47)], 6.6, 6, '87837a')
    for x, z, h in ((-3, -6, 7), (2.5, -7.5, 6), (3.5, 2, 6.6), (-3.4, 6, 6), (0, 11, 5.4)):
        m.pine(top[0] + x, top[1] - 1.1, top[2] + z, h, (.12 if x > 0 else -.16, .05), 1.35, 5)
    m.pine(side[0], side[1] - .4, side[2] + 1, 5.2, (.16, .1), 1.2, 5)
    m.pine(-34, 8, 57, 4.6, (.1, .1), 1.2, 5)
    for i in range(10):
        a = i * 2.399
        r = (i / 10) ** .5
        m.rock((top[0] + 7 * r * cos(a), top[1] - .9, top[2] + 11 * r * sin(a)), (2, .9, 1.9),
               m.rng.choice(['5a5f38', '6d6240', '4c5c34']), 6, 2)
    for i in range(20):
        a, r = m.rng.random() * 3.6 + 2.6, m.rng.uniform(14, 25)
        x, z = -34 + r * cos(a), 38 + r * sin(a)
        s = .6 + 1.7 * m.rng.random() ** 2.2
        ground = 128 - 128 + max(0, (-20 - x) * .19) + max(0, (30 - z) * .16)
        m.rock((x, ground - .2, z), (s * 1.4, s * .95, s), m.rng.choice(['9a9386', '847e74', '6d6961', '45433f', '3f3e3b']), 6, 2)


def water():
    """River in the bend. The surrounding ground closes the outline."""
    def paint(x, y, z):
        d = ((x + 29) ** 2 / 2 + (z - 40) ** 2 / 4) ** .5
        c = mix('263a3c', '1d2c31', noise(x * .16, z * .22, 3))
        c = mix(c, '6d8c80', max(0, noise(x * .7, z * 1.6, 5) - .62) * 1.5)
        return mix(c, '9fb0a4', max(0, 1 - abs(d - 7.4) / 1.2) * .5 * noise(x, z))
    # The mapped river is narrower than the real bend. This fills the rest and follows the game's water level,
    # which climbs towards the south west (scripts/bake-river-ground.py lowers the ground under it).
    m.ground([-62 + 5.5 * i for i in range(18)], [0 + 6 * i for i in range(14)],
             lambda x, z: .12 + max(0, -.55 * x + .83 * z - 55) * .07 + max(0, x - 5) * .02 + .02 * noise(x * .8, z * .8), paint)


PLACE, FACE, BASE = (.4, -1.6), -1.235, 7.0


def pavilion():
    # Three by two bays on concrete columns, balustraded upper floor.
    xs, ys = (-3.75, -1.3, 1.3, 3.75), (-2.1, 0, 2.1)
    box(ID, 'base', (0, 0, -3.8), (10.3, 7.1, 7.6))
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
            post(ID, 'stone', x, y, [(.15, .33, .33), (.42, .27, .27)], 6)
            post(ID, 'wood', x, y, [(.40, .19, .19), (2.55, .18, .18)], 7)
            if y:
                post(ID, 'wood', x, y, [(2.8, .165, .165), (5.35, .15, .15)], 7)
                bracket(ID, x, y, 5.42, -1 if y < 0 else 1, 1, 2)
            elif abs(x) > 3:
                post(ID, 'wood', x, y, [(2.8, .165, .165), (5.35, .15, .15)], 7)
                bracket(ID, x, y, 5.42, -1 if x < 0 else 1, 0, 2)
    for i in range(10):
        box(ID, 'deck', (-4.05 + .9 * i, 0, 2.78), (.885, 5.5, .07), .14)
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
        for x in ():
            for color, r, d in (('jade', .13, 2.74), ('ochre', .07, 2.755)):
                ring = [(x + r * cos(i * pi / 4), s * d, 5.78 + r * sin(i * pi / 4)) for i in range(8)]
                from_mesh(color, ring, s)
        box(ID, 'lime', (s * 2.9, 0, 6.9), (.05, 2.0, .7))
    box(ID, 'plaque', (0, -2.84, 5.62), (1.7, .08, .56))
    box(ID, 'lime', (0, -2.89, 5.62), (1.54, .02, .42))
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
        n = 10 if half > 4 else 8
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
    # Stone stair from the north end of the terrace up to the bank path, with a timber fence.
    a, b, n = (-1.35, -6.5, 6.7), (-6.4, -21.5, 13.2), 28
    yaw = atan2(b[0] - a[0], b[1] - a[1])
    at = lambda t, s: (a[0] + (b[0] - a[0]) * t + s * 1.15 * cos(yaw), a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t - s * 1.15 * sin(yaw))
    for i in range(n):
        x, y, z = at((i + .5) / n, 0)
        m.box((x, y - .45, z), (2.2, .9, .6), m.rng.choice(['9b9486', '8b857a', 'a8a091']), yaw, vary=.08, bottom=False)
    for s in (-1, 1):
        for i in range(7):
            x, y, z = at(i / 6, s)
            m.beam((x, y - .3, z), (x, y + 1.05, z), .1, .1, '6c5540')
            if i:
                u, v, w = at((i - 1) / 6, s)
                for h in (.5, .95):
                    m.beam((u, v + h, w), (x, y + h, z), .07, .07, '7c6349')


rocks()
water()
pavilion()
path()
if __name__ == '__main__':
    m.save()
