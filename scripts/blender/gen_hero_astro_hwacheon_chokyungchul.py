"""Cho Kyung-chul observatory, Hwacheon: planetarium drum, two telescope towers and a sliding vault on a ridge.

python3 scripts/blender/gen_hero_astro_hwacheon_chokyungchul.py
Metres, +Y up, +Z front (south). The plan was read from a satellite picture, the fronts from photographs.
"""
from math import cos, pi, sin, sqrt, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit  # noqa: E402
from gen_hero_astro_yanggu_center import letters  # noqa: E402
from gen_hero_peace_cheorwon_observatory import block, clad  # noqa: E402

WALL, CAP, METAL, ROOF, GLASS, LIT = 'dcdad2', 'efeee9', 'aebccb', 'b4b0a6', '26343d', 'ffe0a8'
DEEP = -13


def drum(k, x, z, r, y0, y1, n, rows, color=WALL, skip=lambda a, y: False):
    """Panelled round wall with darker joints below each sheet."""
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        for j in range(rows):
            c, d = y0 + (y1 - y0) * j / rows, y0 + (y1 - y0) * (j + 1) / rows
            if skip((a + b) / 2, (c + d) / 2):
                continue
            p = [(x + r * sin(t), y, z + r * cos(t)) for t, y in ((a, c), (b, c), (b, d), (a, d))]
            k.quad(color, p, vary=.045, shade=lambda u, y, w, c=c: .84 if y < c + .01 else 1.03)


def dome(k, x, z, r, y, height, n, slit=None):
    """Ribbed metal dome; slit is the bearing of the shutter, measured from +Z to +X."""
    rows = 6
    rr = lambda j: r * cos(pi / 2 * j / rows)
    yy = lambda j: y + height * sin(pi / 2 * j / rows)
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        tone = METAL if i % 2 else 'a2b1c1'
        pts, faces = [], []
        for j in range(rows + 1):
            pts += [(x + rr(j) * sin(t), yy(j), z + rr(j) * cos(t)) for t in (a, b)]
        faces = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(rows)]
        k.add(tone, pts, faces, smooth=True, vary=.02)
    k.lathe(CAP, x, z, [(y - .25, r + .06), (y - .25, r + .28), (y + .1, r + .28), (y + .1, r - .02)], n, caps=(False, False), smooth=False, vary=.01)
    if slit is None:
        k.lathe('8d99a4', x, z, [(y + height - .08, .45), (y + height + .35, .3)], 8)
        return
    s, c, w = sin(slit), cos(slit), r * .2
    line = [(rr(j) + .09, yy(j) + .05) for j in range(1, rows)] + [(-r * .16, y + height + .12)]
    for (p, u), (q, v) in zip(line, line[1:]):
        k.quad('7d8a97', [(x + p * s - w * c, u, z + p * c + w * s), (x + p * s + w * c, u, z + p * c - w * s),
                          (x + q * s + w * c, v, z + q * c - w * s), (x + q * s - w * c, v, z + q * c + w * s)][::-1 if False else 1], vary=.03)
        for e in (-1, 1):
            k.beam(CAP, (x + p * s + e * w * c, u, z + p * c - e * w * s), (x + q * s + e * w * c, v, z + q * c - e * w * s), .12, .16, ends=False)


def win(k, x, y, z, w, h, lit=False, side=1, mull=2):
    """Window on a wall that looks along +Z (side 1) or -Z (side -1)."""
    q = [(x - side * w / 2, y, z + side * .03), (x + side * w / 2, y, z + side * .03), (x + side * w / 2, y + h, z + side * .03), (x - side * w / 2, y + h, z + side * .03)]
    k.quad(LIT if lit else GLASS, q, glow=lit, vary=.08)
    for i in range(mull + 1):
        k.box('6f777b', x - w / 2 + w * i / mull, y, z + side * .05, .07, h, .06)
    for v in (y, y + h - .06):
        k.box('6f777b', x, v, z + side * .05, w, .07, .06)


def planetarium(k):
    x, z = -17.6, 12.1
    band = lambda a, y: -.2 < a < 1.25 and y < 4.4
    drum(k, x, z, 8.3, 0, 6.6, 36, 4, skip=lambda a, y: (0 < a < 1.4) and y < 5)
    # Long dark window of the lobby on the south east side, with a coloured top row.
    n = 9
    for i in range(n):
        a, b = 1.4 * i / n, 1.4 * (i + 1) / n
        for y0, y1, r in ((.25, 3.3, 8.1), (3.3, 4.95, 8.1)):
            p = [(x + r * sin(t), y, z + r * cos(t)) for t, y in ((a, y0), (b, y0), (b, y1), (a, y1))]
            top = y0 > 3
            k.quad((['e2a13c', '9db6c4', '6f8fa6', 'cf6f3e'][i % 4] if i % 3 == 0 else '5b6a72') if top else GLASS, p, vary=.06)
            if top and i in (1, 4, 7):
                k.quad(LIT, [(u + sin(a) * .03, v, w + cos(a) * .03) for u, v, w in p], glow=True)
        k.box('7b8488', x + 8.16 * sin(a), .25, z + 8.16 * cos(a), .1, 4.7, .1, yaw=a)
    for y0, y1 in ((0, .25), (3.24, 3.36), (4.95, 4.95)):
        k.add(WALL, [(x + r * sin(1.4 * i / n), y, z + r * cos(1.4 * i / n)) for y, r in ((y0, 8.3), (y1, 8.3), (y1, 8.05)) for i in range(n + 1)],
              [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)] + [(i + n + 1, i + n + 2, i + 2 * n + 3, i + 2 * n + 2) for i in range(n)], vary=0)
    # Gutter behind the parapet, then the shell of the 12 m projection dome.
    k.lathe(ROOF, x, z, [(6.6, 8.3), (6.62, 7.85), (5.9, 7.8), (5.9, 7.0)], 36, caps=(False, False), smooth=False, vary=.01)
    k.lathe(CAP, x, z, [(5.9, 7.05), (6.45, 7.05)], 32, caps=(False, False), smooth=False)
    dome(k, x, z, 6.95, 6.4, 4.5, 32)


def west_tower(k):
    # The 1 m telescope: an upper drum that oversails an open foot with a stair shaft.
    x, z, r = -26.2, 5.3, 4.9
    drum(k, x, z, r, 4.2, 9.4, 28, 3)
    k.lathe('8d8a82', x, z, [(4.2, r), (4.2, 0.1)], 28, caps=(False, False), smooth=False, vary=0, shade=lambda *p: .6)
    drum(k, x, z, 3.7, 0, 4.2, 20, 2, 'd0cec6')
    for a in (-.95, .1, 1.2):
        k.lathe('d8d6ce', x + 4.4 * sin(a), z + 4.4 * cos(a), [(0, .42), (4.2, .42)], 10, caps=(False, False))
    dome(k, x, z, 4.75, 9.6, 4.6, 28, -.35)
    for a in (-1.7, 2.6, 3.6):
        px, pz = x + (r + .03) * sin(a), z + (r + .03) * cos(a)
        c, s = cos(a), sin(a)
        k.quad(GLASS, [(px - .4 * c, 6.4, pz + .4 * s), (px + .4 * c, 6.4, pz - .4 * s), (px + .4 * c, 7.4, pz - .4 * s), (px - .4 * c, 7.4, pz + .4 * s)])
    # Block that ties the tower to the planetarium, with a small roof terrace.
    block(k, -22.5, -13.2, -1.6, 6.5, DEEP * .3, 7.9, 'nw', cw=1.8, ch=1.1, color=WALL)
    k.rail('c9c5bd', [(-22.0, 7.6, -1.3), (-13.5, 7.6, -1.3)], 1.0, 1.6, (1, .5), .05)
    win(k, -20.8, 5, -1.6, .7, .9, side=-1, mull=1)
    win(k, -18.6, 5, -1.6, .7, .9, side=-1, mull=1)
    # Open ground floor below that block.
    k.quad('3a3f41', [(-14.4, 0, -1.63), (-21.4, 0, -1.63), (-21.4, 3.4, -1.63), (-14.4, 3.4, -1.63)])


def main_block(k):
    P = dict(cw=1.8, ch=1.1, color=WALL)
    # West part with the entrance, set back behind the forecourt.
    door = (3.1, 8.0, 0, 4.2)
    block(k, -13.2, -2.8, -6.0, 3.2, 0, 9.4, 'snw', holes=(door,), **P)
    x0, x1, z = -10.1, -5.2, 2.2
    k.quad(LIT, [(x0, .1, z), (x1, .1, z), (x1, 4.1, z), (x0, 4.1, z)], glow=True)
    for i in range(6):
        k.box('8f989c', x0 + (x1 - x0) * i / 5, 0, z + .06, .1, 4.2, .1)
    for y in (0, 2.5, 4.1):
        k.box('8f989c', (x0 + x1) / 2, y, z + .07, x1 - x0, .12, .1)
    for x, s in ((x0, 1), (x1, -1)):
        k.quad('bdbab2', [(x, 0, 3.2), (x, 0, 2.2), (x, 4.2, 2.2), (x, 4.2, 3.2)][::s])
    k.quad('8a877f', [(x0, 4.2, 2.2), (x1, 4.2, 2.2), (x1, 4.2, 3.2), (x0, 4.2, 3.2)], vary=0)
    letters(k, '조경철천문대', -7.7, 4.95, 3.32, .72, '59626a', depth=.12, weight=.15)
    for x in (-11.4, -8.6, -5.4):
        win(k, x, 6.6, 3.2, 2.0, 1.6, lit=x > -11, mull=3)
    # Taller east part.
    block(k, -2.8, 8.2, -6.6, 7.2, 0, 10.2, 'snw', **P)
    for x, lit in ((.2, False), (3.6, True)):
        win(k, x, 7.0, 7.2, 1.7, 1.2, lit, mull=2)
        win(k, x, 3.4, 7.2, 1.7, 1.2, mull=2)
    win(k, 6.6, .1, 7.2, 1.3, 2.4, mull=1)
    for x, y in ((-.6, 2.2), (-.6, 5.4), (1.2, 5.4), (6.8, 2.2), (6.8, 5.4), (5.2, 2.2)):
        win(k, x, y, -6.6, .6, 1.0, side=-1, mull=1)
    # Stair and lift towers on the north side with the dark gap between them.
    block(k, -9.9, -6.2, -8.8, -5.8, DEEP * .5, 8.4, 'snew', **P)
    block(k, -4.6, -2.4, -8.2, -5.8, DEEP * .5, 12.0, 'snew', **P)
    k.quad(GLASS, [(-4.65, .4, -6.1), (-6.15, .4, -6.1), (-6.15, 9.0, -6.1), (-4.65, 9.0, -6.1)])
    for y in (1.6, 4.8):
        win(k, -8, y, -8.8, .8, 1.1, side=-1, mull=1)
    # Roof plant.
    k.box('c9c6be', -6.4, 9.0, -2.6, 2.2, 1.5, 1.4)
    k.box('c9c6be', 5.4, 9.8, -3.6, 1.8, 1.3, 1.3)
    k.rail('b9bcbc', [(-12.9, 9.1, 2.9), (-3.1, 9.1, 2.9)], .9, 2.4, (1, .5), .05)


def vault_block(k):
    P = dict(cw=1.8, ch=1.1, color=WALL)
    block(k, 8.2, 20.0, -.4, 14.6, 0, 9.0, 'se', **P)
    for x, lit in ((10.4, True), (12.8, True), (17.8, False)):
        win(k, x, 5.9, 14.6, 1.8, 1.3, lit, mull=3)
        win(k, x, 2.0, 14.6, 1.8, 1.3, mull=3)
    # East wall windows.
    for z in (3, 7, 11):
        k.quad(GLASS, [(20.03, 5.6, z + .8), (20.03, 5.6, z - .8), (20.03, 6.9, z - .8), (20.03, 6.9, z + .8)])
        for d in (-.8, 0, .8):
            k.box('6f777b', 20.05, 5.6, z + d, .06, 1.3, .07)
    # Curved roof over the row of telescopes: it slides north on two rails.
    x0, x1, z0, z1, n = 11.2, 19.4, .4, 13.6, 10
    arc = [(x0 + (x1 - x0) * i / n, 9.7 + 2.3 * sqrt(max(0, 1 - (2 * i / n - 1) ** 2)) ** 1.0) for i in range(n + 1)]
    bays = 6
    for j in range(bays):
        a, b = z0 + (z1 - z0) * j / bays, z0 + (z1 - z0) * (j + 1) / bays
        for (p, u), (q, v) in zip(arc, arc[1:]):
            k.quad('d3dade' if j % 2 else 'c6ced3', [(p, u, b), (q, v, b), (q, v, a), (p, u, a)], smooth=True, vary=.015)
    for z, s in ((z1, 1), (z0, -1)):
        k.quad('c3c6c5', ([(p, y, z) for p, y in arc][::-1])[::s])
    for x in (x0, x1):
        k.box('8f8b83', x, 8.6, 6.4, .25, 1.15, 15.0)
        k.beam('6e4038', (x, 9.65, -6.8), (x, 9.65, z1), .18, .16)


def north_tower(k):
    # Terrace wing towards the car park and the smaller telescope tower on an open foot.
    P = dict(cw=1.8, ch=1.1, color=WALL)
    block(k, 8.2, 25.6, -7.4, -.4, DEEP, 8.6, 'e', **P)
    clad(k, (15.4, -7.4), (8.2, -7.4), -4, 8.6, 1.8, 1.1, WALL)
    clad(k, (25.6, -7.4), (21.4, -7.4), DEEP * .5, 8.6, 1.8, 1.1, WALL)
    clad(k, (21.4, -7.4), (15.4, -7.4), 4.4, 8.6, 1.8, 1.1, WALL)
    clad(k, (20, -.4), (25.6, -.4), 0, 8.6, 1.8, 1.1, WALL)
    for x in (10, 12.4, 23.6):
        win(k, x, 5.2, -7.4, .9, 1.2, side=-1, mull=1)
        win(k, x, 1.6, -7.4, .9, 1.2, side=-1, mull=1)
    win(k, 22.8, 4.8, -.4, 1.4, 1.2, mull=2)
    x, z, r = 18.4, -8.6, 3.9
    drum(k, x, z, r, 4.4, 9.0, 24, 3)
    k.lathe('8d8a82', x, z, [(4.4, r), (4.4, .1)], 24, caps=(False, False), smooth=False, vary=0, shade=lambda *p: .6)
    drum(k, x, z, 1.7, -6, 4.4, 12, 3, 'c9c7bf')
    for a in (2.2, 3.14, 4.1):
        k.box('d6d4cc', x + 3.3 * sin(a), -6, z + 3.3 * cos(a), .7, 10.4, .5, yaw=a)
    dome(k, x, z, 3.7, 9.2, 3.5, 24, 2.7)
    k.quad(GLASS, [(x + .4, 6.2, z - r - .02), (x - .4, 6.2, z - r - .02), (x - .4, 7.1, z - r - .02), (x + .4, 7.1, z - r - .02)])
    k.rail('c9c5bd', [(8.6, 8.3, -7.1), (14.2, 8.3, -7.1)], 1.0, 1.6, (1, .5), .05)
    k.rail('c9c5bd', [(22.6, 8.3, -7.1), (25.3, 8.3, -7.1), (25.3, 8.3, -.8)], 1.0, 1.6, (1, .5), .05)


YARD = [(-33.6, 1.5), (-31.5, 13), (-25.5, 25), (-17.2, 33.5), (-6.2, 29.5), (8, 25.5), (17.6, 20.6), (27.4, 9),
        (28.2, -8.6), (20.5, -13.6), (-1, -13.5), (-17, -9), (-28, -4)]


def yard(k):
    def shade(x, y, z):
        return .55 if y < -1 else 1
    k.prism('8f8b80', YARD, DEEP, 0, top=False, shade=shade)
    k.prism('9c968a', YARD, -.4, 0, vary=.02)
    # Paler paving around the drum, the round plinth and a lawn, as in the satellite picture.
    k.prism('b7b1a2', [(-17.6 + 10.6 * sin(tau * i / 20), 12.1 + 10.6 * cos(tau * i / 20)) for i in range(20)], 0, .06, vary=.02)
    k.prism('c0bab0', [(-13.2, 3.2), (-2.8, 3.2), (-2.8, 12), (-9, 14.5)], 0, .1, vary=.02)
    k.lathe('8d897d', -13.8, 23, [(0, 4.4), (.18, 4.4)], 20, smooth=False)
    k.lathe('c6c0b3', -13.8, 23, [(.18, 1.7), (.45, 1.6)], 14, smooth=False)
    k.prism('8a7f5c', [(-7.5, 17), (4, 13.5), (5.6, 21.5), (-4, 25.2)], 0, .07, vary=.03)
    edge = YARD[1:9]
    for a, b in zip(edge, edge[1:]):
        k.beam('c9c4b8', (a[0], .22, a[1]), (b[0], .22, b[1]), .35, .45)
    # Marked bays east of the vault and low lamps by the path.
    for i in range(5):
        k.quad('d9d6cc', [(21.2, .02, 13 - 2.6 * i), (25.8, .02, 12.4 - 2.6 * i), (25.8, .02, 12.3 - 2.6 * i), (21.2, .02, 12.9 - 2.6 * i)])
    for x, z in ((-4, 13), (-1, 24), (-22, 23.5)):
        k.lathe('5a6165', x, z, [(0, .08), (.8, .07)], 6)
        k.lathe(LIT, x, z, [(.8, .1), (.98, .1)], 6, glow=True)


if __name__ == '__main__':
    kit = Kit('astro-hwacheon-chokyungchul', 61)
    for part in (planetarium, west_tower, main_block, vault_block, north_tower, yard):
        before = kit.tris()
        part(kit)
        print(part.__name__, kit.tris() - before)
    kit.export()
