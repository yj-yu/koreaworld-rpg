"""Gukto Jeongjungang observatory, Yanggu: a curved white building round a circular lawn.

python3 scripts/blender/gen_hero_astro_yanggu_center.py. Metres, +Y up, +Z front (south east).
The plan was read from a satellite picture, the fronts from photographs.
"""
from math import atan2, cos, hypot, pi, radians, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_ferry_donghae_mukho import JAMO

STROKES = JAMO | {
    'ㄷ': [(.12, .12, .88, .12), (.12, .12, .12, .88), (.12, .88, .9, .88)],
    'ㅈ': [(.05, .12, .95, .12), (.5, .12, .08, .92), (.42, .45, .92, .92)],
    'ㅊ': [(.32, 0, .68, 0), (.05, .24, .95, .24), (.5, .24, .08, .95), (.42, .54, .92, .95)],
    'ㅔ': [(.85, 0, .85, 1), (.5, 0, .5, 1), (.05, .5, .5, .5)],
    'ㅑ': [(.4, 0, .4, 1), (.4, .33, .95, .33), (.4, .67, .95, .67)],
    'ㅘ': [(.32, .1, .32, .8), (0, .8, .66, .8), (.95, -1.2, .95, 1), (.95, -.1, 1.15, -.1)],
    'ㅠ': [(0, .2, 1, .2), (.3, .2, .3, .95), (.7, .2, .7, .95)]}

WALL, TRIM, STONE, PAVE = 'e3e4df', 'f1f1ec', '8f8c84', 'a8a498'
LIT = 'ffd89a'


def on_wall(k, a, b, y=0):
    """Frame at the middle of a wall from a to b, +Z looking to the left of the walk."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    k.push((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, atan2(-dz, dx))
    return hypot(dx, dz)


def letters(k, text, x, y, z, size, color, *, depth=.1, weight=.12, glow=False):
    """Standing Korean letters facing +Z, centred on x with their feet at y."""
    lead, vowel, tail = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
    x -= (len(text) - 1) * size * 1.12 / 2 + size / 2
    for ch in text:
        if ch != ' ':
            n = ord(ch) - 0xac00
            a, v, t = lead[n // 588], vowel[n % 588 // 28], tail[n % 28]
            h = .56 if t != ' ' else 1
            cells = [(a, 0, 0, .56, h), (v, .62, 0, .38, h)] if v in 'ㅏㅐㅑㅓㅔㅕㅣ' else [(a, .15, 0, .7, h * .55), (v, 0, h * .55, 1, h * .45)]
            if t != ' ':
                cells.append((t, .15, .64, .75, .36))
            for j, cx, cy, cw, high in cells:
                for x0, y0, x1, y1 in STROKES[j]:
                    k.beam(color, (x + (cx + x0 * cw) * size, y + (1 - cy - y0 * high) * size, z), (x + (cx + x1 * cw) * size, y + (1 - cy - y1 * high) * size, z),
                           depth, weight * size, ends=False, glow=glow, vary=0)
        x += size * 1.12


def pane(k, x, y, w, h, lit=False, sill=True, mull=1, frame='c9ced0', back=.03, glass=GLASS):
    """Window on the current wall: pane, mullions, transom and sill, no hidden faces."""
    k.quad(LIT if lit else glass, [(x - w / 2, y, back), (x + w / 2, y, back), (x + w / 2, y + h, back), (x - w / 2, y + h, back)],
           glow=lit, vary=.1)
    for i in range(mull + 1 if mull else 0):
        u = x - w / 2 + w * i / mull
        k.quad(frame, [(u - .04, y, back + .05), (u + .04, y, back + .05), (u + .04, y + h, back + .05), (u - .04, y + h, back + .05)])
    if sill:
        k.box(frame, x, y - .1, back + .06, w + .16, .1, .18)
        k.box(frame, x, y + h, back + .06, w + .16, .1, .18, bottom=True)


def panels(k, w, y0, y1, color, step=1.5, rows=2, gap=.03, z=0, vary=.05):
    """Cladding sheets with dark joints."""
    n = max(1, round(w / step))
    k.quad('6c7274', [(-w / 2, y0, z), (w / 2, y0, z), (w / 2, y1, z), (-w / 2, y1, z)], vary=0)
    for i in range(n):
        for j in range(rows):
            a, b = -w / 2 + w * i / n + gap, -w / 2 + w * (i + 1) / n - gap
            c, d = y0 + (y1 - y0) * j / rows + gap, y0 + (y1 - y0) * (j + 1) / rows - gap
            k.quad(color, [(a, c, z + .03), (b, c, z + .03), (b, d, z + .03), (a, d, z + .03)], vary=vary)


def dome(k, x, z, r, base, top, n=28):
    """Turning dome on a panelled drum. The slit faces south."""
    ring = [(x + (r + .45) * cos(tau * i / n), z + (r + .45) * sin(tau * i / n)) for i in range(n)]
    for i in range(n):
        a, b = ring[(i + 1) % n], ring[i]
        w = on_wall(k, a, b)
        k.quad(WALL if i % 2 else 'd5d8d5', [(-w / 2, base, 0), (w / 2, base, 0), (w / 2, top - .5, 0), (-w / 2, top - .5, 0)], vary=.02)
        k.quad('5e686c', [(-w / 2, top - .5, -.06), (w / 2, top - .5, -.06), (w / 2, top + .1, -.06), (-w / 2, top + .1, -.06)])
        if i % 4 == 1:
            pane(k, 0, base + .35, w * .7, .75, lit=i % 8 == 1, sill=False, back=.03)
        k.pop()
    k.lathe('aeb5b7', x, z, [(top - .02, r + .6), (top + .22, r + .6), (top + .3, r + .02)], n, caps=(False, False), smooth=False)
    # Half sphere of metal gores.
    rows = 7
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        pts = [(x + r * cos(pi / 2 * j / rows) * cos(t), top + .25 + r * sin(pi / 2 * j / rows), z + r * cos(pi / 2 * j / rows) * sin(t))
               for j in range(rows + 1) for t in (a, b)]
        k.add(('dfe3e4', 'cdd3d5')[i % 2], pts, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(rows)], vary=.025)
    # Shutter rails and the closed twin leaves over the crown.
    half, up = .17 * r, 9
    arc = [(top + .25 + (r + .1) * sin(t), z + (r + .1) * cos(t)) for t in (pi * .64 * i / up for i in range(up + 1))]
    for (y0, z0), (y1, z1) in zip(arc, arc[1:]):
        for lo, hi, c in ((-half, -.06, 'b8c0c3'), (-.06, .06, '3f484c'), (.06, half, 'b8c0c3')):
            k.quad(c, [(x + lo, y0, z0), (x + hi, y0, z0), (x + hi, y1, z1), (x + lo, y1, z1)], vary=.02)
    for s in (-1, 1):
        k.tube('8b9598', [(x + s * half, y, q) for y, q in arc], .09, 4)


# The court is a circle round (0, COURT). Angles run clockwise from the axis that leads to the dome.
COURT, INNER, OUTER, TOP = 16, 14.2, 21.4, 8.7
WEST_END, EAST_END, STAIR_END, DOOR = -69, 61, 102, 11
BAND, TURF, TILE = '9b8c7c', '3f6b4c', 'e6e6e1'


def at(deg, r):
    a = radians(deg)
    return r * sin(a), COURT - r * cos(a)


def curve(k, d0, d1, r, rows, inside, colors=None, step=1.55, top=None):
    """Curved wall of panels between angles; rows are the heights of the joints. inside: seen from the court."""
    n = max(1, round(radians(abs(d1 - d0)) * r / step))
    for i in range(n):
        a, b = d0 + (d1 - d0) * i / n, d0 + (d1 - d0) * (i + 1) / n
        (x0, z0), (x1, z1) = at(a, r), at(b, r)
        for j, (u, v) in enumerate(zip(rows, rows[1:])):
            va, vb = (min(v, top(a)), min(v, top(b))) if top else (v, v)
            if top and max(va, vb) <= u:
                continue
            q = [(x0, u, z0), (x1, u, z1), (x1, max(u, vb), z1), (x0, max(u, va), z0)]
            k.quad((colors or {}).get(j, TILE), q if inside else q[::-1], vary=.03, shade=lambda x, y, z, u=u: .84 if y < u + .01 else 1.03)


def shell(k):
    low, rows = -5, [0, 1.35, 2.7, 3.9, 4.4, 5.8, 7.2, TOP]
    for d0, d1 in ((WEST_END, -DOOR), (DOOR, EAST_END)):
        curve(k, d0, d1, INNER, rows, True, {3: BAND})
    curve(k, WEST_END, EAST_END, OUTER, [low, 0, 1.45, 2.9, 4.4, 5.8, 7.2, TOP], False, {3: BAND, 0: STONE}, 2.1)
    # Roof with its green coat, white parapet and the units at the west end.
    n = 32
    for i in range(n):
        a, b = WEST_END + (EAST_END - WEST_END) * i / n, WEST_END + (EAST_END - WEST_END) * (i + 1) / n
        p, q, u, v = at(a, INNER), at(b, INNER), at(b, OUTER), at(a, OUTER)
        if not -DOOR < (a + b) / 2 < DOOR:
            k.quad(TURF, [(p[0], TOP - .4, p[1]), (q[0], TOP - .4, q[1]), (u[0], TOP - .4, u[1]), (v[0], TOP - .4, v[1])], vary=.02)
            k.beam(TRIM, (p[0], TOP, p[1]), (q[0], TOP, q[1]), .34, .14, ends=False)
        k.beam(TRIM, (v[0], TOP, v[1]), (u[0], TOP, u[1]), .34, .14, ends=False)
    for d, r in ((-64, 16.4), (-64, 19.2), (-59, 16.4)):
        x, z = at(d, r)
        k.box('d5d8d6', x, TOP - .4, z, 1.5, 1.3, 1.5, yaw=-radians(d))
    # Tall teal windows of the upper floor on both sides, small ones below on the west.
    def windows(angles, y, w, h, lit=()):
        for i, d in enumerate(angles):
            x, z = at(d, INNER)
            k.push(x, 0, z, -radians(d))
            pane(k, 0, y, w, h, lit=i in lit, sill=False, mull=1, back=.05, glass='2f7a78' if h > 2 else '35505a', frame='7c8789')
            k.pop()
    tall = [14.6, 18.2, 22.4, 26, 30.2, 33.8, 38, 41.6, 45.8]
    windows(tall, 5.0, .78, 2.1, (1, 4))
    windows([-d for d in tall] + [-50, -54], 5.0, .78, 2.1, (0, 3, 6))
    windows([-15, -19, -23.5], 1.75, .9, 1.5, (1,))
    windows([-29, -33.5, -38, -42.5, -49, -53.5], 2.3, .7, .75, (2,))
    for d in (24, 31, 38, 45, 52, -45, -52):
        x, z = at(d, INNER)
        k.push(x, 0, z, -radians(d))
        k.quad('343b3e', [(-.16, .55, .03), (.16, .55, .03), (.16, .82, .03), (-.16, .82, .03)])
        k.pop()
    # Outer side: two rows of plain windows over the service yard.
    for i, d in enumerate((-60, -52, 12, 20, 28, 36, 44, 52)):
        x, z = at(d, OUTER)
        k.push(x, 0, z, pi - radians(d))
        for y in (1.6, 5.2):
            pane(k, 0, y, 1.9, 1.4, lit=(i + int(y)) % 4 == 0, mull=2, back=.05)
        k.pop()


def west_end(k):
    # Flat end with the name, a door under a green awning and the outside stair along the court.
    a, b = at(WEST_END, OUTER), at(WEST_END, INNER)
    w = on_wall(k, a, b)
    k.quad(STONE, [(-w / 2, -5, 0), (w / 2, -5, 0), (w / 2, 0, 0), (-w / 2, 0, 0)])
    panels(k, w, 0, 4.0, TILE, 1.45, 3)
    k.quad(BAND, [(-w / 2, 4.0, .02), (w / 2, 4.0, .02), (w / 2, 4.6, .02), (-w / 2, 4.6, .02)], vary=0)
    panels(k, w, 4.6, 9.7, TILE, 1.45, 4)
    letters(k, '국토정중앙천문대', -1.0, 8.2, .12, .5, '3a4144', depth=.1, weight=.15)
    k.quad('2c3a3e', [(2.0, 4.65, .06), (3.1, 4.65, .06), (3.1, 7.0, .06), (2.0, 7.0, .06)])
    k.box('3f9a86', 2.55, 7.1, .7, 1.9, .16, 1.4, bottom=True)
    for x in (1.7, 3.4):
        k.beam('3f9a86', (x, 7.1, 1.3), (x, 6.2, .05), .07, .07)
    k.pop()
    # Raised end bay.
    c, d = at(WEST_END + 7, OUTER), at(WEST_END + 7, INNER)
    for p, q in ((b, d), (d, c), (c, a)):
        w = on_wall(k, p, q)
        panels(k, w, TOP, 9.7, TILE, 1.45, 1)
        k.pop()
    k.quad('8e9290', [(p[0], 9.6, p[1]) for p in (a, b, d, c)], vary=0)
    n, s0, s1 = 17, WEST_END, WEST_END - 32
    for i in range(n):
        t = (i + .5) / n
        x, z = at(s0 + (s1 - s0) * t, INNER + 1.1)
        y = 4.6 * (1 - i / n)
        k.box('cfcdc5', x, -.6, z, .56, y + .6, 1.7, yaw=-radians(s0 + (s1 - s0) * t), vary=.03)
    for r in (INNER + .25, INNER + 1.95):
        k.rail(STEEL, [(*at(s0 + (s1 - s0) * t, r)[:1], 4.7 * (1 - t), at(s0 + (s1 - s0) * t, r)[1]) for t in (0, .33, .66, .97)], .95, 1.6, rows=(1, .5), t=.05)


def east_end(k):
    # The curve runs out in a broad stair down to the ground.
    a, b = at(EAST_END, INNER), at(EAST_END, OUTER)
    w = on_wall(k, a, b)
    panels(k, w, 5.0, TOP, TILE, 1.45, 3)
    k.quad('2c3a3e', [(-.6, 5.65, .06), (.6, 5.65, .06), (.6, 7.8, .06), (-.6, 7.8, .06)])
    k.pop()
    top = lambda d: .5 + 6.2 * (STAIR_END - d) / (STAIR_END - EAST_END)
    rows = [0, 1.35, 2.7, 3.9, 4.4, 5.8, 7.2]
    curve(k, EAST_END, STAIR_END, INNER, rows, True, {3: BAND}, top=top)
    curve(k, EAST_END, STAIR_END, OUTER, [-3, 0, 1.45, 2.9, 4.4, 5.8, 7.2], False, {0: STONE}, 2.1, top=top)
    n = 22
    for i in range(n):
        d0, d1 = EAST_END + (STAIR_END - EAST_END) * i / n, EAST_END + (STAIR_END - EAST_END) * (i + 1) / n
        y, under = 5.6 * (1 - i / n), 5.6 * (1 - (i + 1) / n)
        p, q, u, v = at(d0, INNER + .1), at(d1, INNER + .1), at(d1, OUTER - .1), at(d0, OUTER - .1)
        k.quad('e3e1d9', [(p[0], y, p[1]), (q[0], y, q[1]), (u[0], y, u[1]), (v[0], y, v[1])], vary=.03)
        k.quad('b5b2a9', [(q[0], under, q[1]), (u[0], under, u[1]), (u[0], y, u[1]), (q[0], y, q[1])][::-1], vary=.03)
    for r in (INNER, OUTER):
        pts = [at(EAST_END + (STAIR_END - EAST_END) * i / 8, r) for i in range(9)]
        hs = [top(EAST_END + (STAIR_END - EAST_END) * i / 8) for i in range(9)]
        for i in range(8):
            k.beam(TRIM, (pts[i][0], hs[i], pts[i][1]), (pts[i + 1][0], hs[i + 1], pts[i + 1][1]), .3, .14, ends=False)
        k.rail(STEEL, [(x, h, z) for (x, z), h in list(zip(pts, hs))[::2]], .8, 2.6, rows=(1,), t=.05)


def entrance(k):
    # Two storey glass set back between the wings, below the observatory tower.
    deep = 2.6
    (x0, z0), (x1, z1) = at(-DOOR, INNER), at(DOOR, INNER)
    zb = z0 - deep
    for x, s in ((x0, 1), (x1, -1)):
        k.quad(TILE, [(x, 0, z0), (x, 0, zb), (x, TOP, zb), (x, TOP, z0)][::s], vary=.02)
    n = 5
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        for y0, y1 in ((.05, 2.9), (3.8, 4.9), (4.9, 6.0), (6.0, 7.1)):
            lit = y0 < 1 and 0 < i < 4
            k.quad(LIT if lit else '27353d', [(a, y0, zb + .05), (b, y0, zb + .05), (b, y1, zb + .05), (a, y1, zb + .05)], glow=lit, vary=.12)
        k.box('59646a', a, 0, zb + .1, .1, 7.1, .1)
    for y in (2.9, 4.9, 6.0):
        k.box('59646a', 0, y - .05, zb + .1, x1 - x0, .1, .1)
    k.box('e9e9e4', 0, 2.95, zb + 1.0, x1 - x0 - .1, .85, 2.0, bottom=True)
    letters(k, '국토정중앙천문대', 0, 3.12, zb + 2.06, .42, '3c474c', depth=.08, weight=.15)
    k.box(TILE, 0, 7.1, zb - .1, x1 - x0, TOP - 7.1, .4, bottom=True)
    k.box('8e9290', 0, TOP - .5, zb - 2.6, x1 - x0, .1, 4.6)
    for i in range(2):
        k.box('b9b5aa', 0, 0, z0 + .3 - .4 * i, x1 - x0 + .8 - i * .8, .15 + .13 * i, 1.6 - .5 * i, vary=.02)


def tower(k):
    x, z, r = 0, COURT - 29.3, 5.8
    n = 26
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        rows = [-6, 0, 2.2, 4.4, 6.6, 8.8, 11.2]
        for j, (u, v) in enumerate(zip(rows, rows[1:])):
            k.quad(STONE if not j else TILE, [(x + r * sin(t), y, z + r * cos(t)) for t, y in ((a, u), (b, u), (b, v), (a, v))], vary=.03,
                   shade=lambda px, y, pz, u=u: .84 if y < u + .01 else 1.03)
    k.lathe(TRIM, x, z, [(11.05, r), (11.05, r + .22), (11.4, r + .22), (11.4, r - .25), (10.9, r - .25), (10.9, .5)], n, caps=(False, False), smooth=False, vary=.01)
    # Viewing slot over the entrance and the metal dome.
    k.box('ecece7', 0, 9.4, z + r - .12, 2.6, 1.3, .4)
    k.quad('27353d', [(-1, 9.6, z + r + .1), (1, 9.6, z + r + .1), (1, 10.5, z + r + .1), (-1, 10.5, z + r + .1)])
    k.quad(TILE, [(-2.8, TOP - .4, z + r + 1.6), (2.8, TOP - .4, z + r + 1.6), (2.8, TOP - .4, z + 4.4), (-2.8, TOP - .4, z + 4.4)])
    dome(k, x, z, 4.55, 10.9, 11.9, 24)


def planetarium(k):
    # Truncated cone in ribbed metal with a glazed lean-to round its outer side.
    x, z = -10.5, COURT - 23.0
    n = 24
    k.lathe('d2d3ce', x, z, [(-6, 5.6), (4.3, 5.6)], n, caps=(False, False), smooth=False, vary=.02)
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        p = [(x + r * sin(t), y, z + r * cos(t)) for t, r, y in ((a, 6.3, 4.0), (b, 6.3, 4.0), (b, 4.2, 8.3), (a, 4.2, 8.3))]
        k.quad('a3a8a8' if i % 2 else '90979a', p, vary=.03)
    k.lathe('b4b8b7', x, z, [(8.3, 4.25), (8.45, 4.2)], n, smooth=False)
    m = 12
    for i in range(m):
        a, b = -2.75 + 2.7 * i / m, -2.75 + 2.7 * (i + 1) / m
        f = lambda t, r, y: (x + r * sin(t), y, z + r * cos(t))
        k.quad('86a9ad', [f(a, 8.4, .3), f(b, 8.4, .3), f(b, 8.4, 2.9), f(a, 8.4, 2.9)], vary=.1)
        k.quad('9dbcbf', [f(a, 8.4, 2.9), f(b, 8.4, 2.9), f(b, 5.9, 4.0), f(a, 5.9, 4.0)], vary=.08)
        k.quad(STONE, [f(a, 8.45, -5), f(b, 8.45, -5), f(b, 8.45, .3), f(a, 8.45, .3)], vary=.03)
        k.beam('d9dedd', f(a, 8.45, .3), f(a, 8.45, 2.95), .1, .1, ends=False)
        k.beam('d9dedd', f(a, 8.45, 2.95), f(a, 5.9, 4.05), .1, .1, ends=False)
        k.beam('d9dedd', f(a, 8.45, 2.92), f(b, 8.45, 2.92), .12, .12, ends=False)


def forecourt(k):
    c = (0, COURT)
    n = 36
    ring = lambda r, y: [(c[0] + r * cos(tau * i / n), y, c[1] + r * sin(tau * i / n)) for i in range(n)]
    k.add('7f9a45', ring(11.0, .22)[::-1], [tuple(range(n))], vary=0)
    k.lathe('d6d3c8', *c, [(0, 11.3), (.26, 11.3), (.26, 11.0)], n, caps=(False, False), smooth=False)
    # Brown brick paving, wider on the open side, with a darker middle strip on the approach.
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        far = lambda t: 14.25 if sin(t) < .2 else 14.25 + 2.6 * min(1, (sin(t) - .2) * 2)
        for r in range(2):
            q = [(c[0] + e * cos(t), .04, c[1] + e * sin(t)) for t, e in ((a, 11.3 + (far(a) - 11.3) * r / 2), (b, 11.3 + (far(b) - 11.3) * r / 2),
                                                                         (b, 11.3 + (far(b) - 11.3) * (r + 1) / 2), (a, 11.3 + (far(a) - 11.3) * (r + 1) / 2))]
            k.quad(('8a6f60', '7d6456')[(i + r) % 2], q[::-1], vary=.06)
        x, z = [c[j] + (far((a + b) / 2) + .02) * f((a + b) / 2) for j, f in enumerate((cos, sin))]
        if sin(a) > .1:
            p, q = [(c[0] + far(t) * cos(t), c[1] + far(t) * sin(t)) for t in (a, b)]
            k.quad('8d8a80', [(q[0], -2, q[1]), (p[0], -2, p[1]), (p[0], .04, p[1]), (q[0], .04, q[1])], vary=.04)
    for j in range(4):
        for x0, x1, col in ((-5, -.8, '8a6f60'), (-.8, .8, '6f7060'), (.8, 5, '80675a')):
            z0, z1 = COURT + 16.5 + 2 * j, COURT + 18.5 + 2 * j
            k.quad(col, [(x0, .05, z1), (x1, .05, z1), (x1, .05, z0), (x0, .05, z0)], vary=.05)
    # Sundial: leaning gnomon, plumb weight and a ring of short posts.
    k.box('a09788', 0, .2, COURT + .6, 5.4, .14, 8.4)
    k.add('b9b6ab', [(x, y, z) for x in (.75, 1.35) for y, z in ((.3, COURT - 1.2), (.3, COURT + .6), (4.3, COURT + 3.0), (4.3, COURT + 2.2))],
          [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], convex=True, vary=.02)
    k.beam('8b8f8e', (1.05, 4.2, COURT + 2.7), (-.2, 4.2, COURT + 2.7), .1, .1)
    k.beam('8b8f8e', (-.2, 4.2, COURT + 2.7), (-.2, 2.0, COURT + 2.7), .04, .04)
    k.lathe('c97a35', -.2, COURT + 2.7, [(.75, .05), (1.75, .48), (1.95, .42), (2.05, .1)], 10)
    for i in range(14):
        a = tau * i / 14
        x, z = 4.4 * cos(a), COURT + .8 + 5.2 * sin(a)
        k.box('d8d6cc', x, .2, z, .16, .85, .16)
    # Clipped trees on the south side of the court and lamps at the approach.
    for i in range(8):
        x, z = at(202 + 5.6 * i, 18.8)
        k.lathe('5d4a3a', x, z, [(-.5, .1), (1.0, .07)], 5, caps=(False, False))
        k.lathe('44603a', x, z, [(.8, .5), (1.4, 1.35), (2.1, 1.25), (2.7, .5)], 7, smooth=False, vary=.1)
    for x in (-5.8, 5.8):
        k.tube('545d61', [(x, 0, COURT + 18), (x, 3.2, COURT + 18)], .06, 5)
        k.lathe('ffe0a8', x, COURT + 18, [(3.2, .16), (3.5, .2)], 7, glow=True)
        k.lathe('545d61', x, COURT + 18, [(3.5, .3), (3.6, .1)], 7)


def build():
    k = Kit('astro-yanggu-center', 38)
    for part in (shell, west_end, east_end, entrance, tower, planetarium, forecourt):
        before = k.tris()
        part(k)
        print(part.__name__, k.tris() - before)
    return k


if __name__ == '__main__':
    build().export()
