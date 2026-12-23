"""Baekdamsa, Inje: the temple beside the stony Baekdam stream, its halls, two bridges and the visitors' cairns.

python3 scripts/blender/gen_hero_inje_baekdamsa.py
Built in world axes (+X east, +Z south, metres above 469 m) and turned so that the model front +Z looks east.
Roof plans were read from a satellite picture, the main court and the bridge from photographs.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit, noise  # noqa: E402

# Ground in decimetres above 469 m: rows run south from z = -136, columns east from x = -120, every 8 m.
GRID = [
    [295,285,271,256,240,225,212,199,183,167,151,131,110,96,86,76,65,59,54,46,33,15,-3,-16,-24],
    [279,268,257,245,231,214,195,177,161,146,129,111,94,80,70,60,49,43,38,29,17,4,-9,-21,-29],
    [263,254,244,231,216,196,174,154,137,123,109,94,80,68,57,46,35,28,24,16,6,-4,-13,-23,-32],
    [249,244,232,214,195,174,152,132,116,102,92,80,69,58,46,35,25,18,13,8,1,-9,-18,-25,-31],
    [238,230,217,199,178,156,134,114,98,84,74,65,56,48,38,29,21,13,6,2,-3,-14,-23,-27,-31],
    [229,215,200,182,162,140,119,99,82,69,58,50,44,38,33,28,21,12,3,-3,-10,-19,-28,-30,-31],
    [223,201,184,166,144,121,101,84,69,57,48,43,40,37,32,27,22,12,1,-8,-15,-24,-30,-31,-32],
    [219,194,172,150,124,100,83,69,58,48,42,40,40,37,32,27,21,13,1,-10,-19,-26,-29,-29,-31],
    [217,191,165,138,110,86,69,57,49,41,37,35,35,35,31,27,22,13,2,-9,-19,-24,-25,-24,-26],
    [219,192,162,130,102,78,60,48,43,38,33,30,30,31,31,28,22,12,1,-10,-19,-21,-21,-20,-22],
    [225,196,163,128,97,71,52,42,41,38,32,28,28,31,31,27,19,8,-4,-13,-19,-21,-20,-19,-21],
    [237,204,168,131,96,68,49,41,40,38,33,29,29,31,30,23,11,0,-9,-16,-19,-20,-20,-19,-19],
    [252,216,176,135,96,67,52,45,42,37,33,30,31,31,27,15,1,-9,-15,-18,-19,-20,-19,-15,-13],
    [262,223,182,140,100,70,55,49,45,39,33,29,28,28,22,9,-7,-19,-23,-22,-22,-22,-21,-16,-11],
    [266,224,182,141,104,75,57,50,48,44,35,27,23,22,17,5,-13,-27,-34,-31,-27,-26,-27,-22,-15],
    [266,222,177,137,104,78,60,52,52,48,37,27,22,17,9,-3,-19,-32,-40,-38,-33,-31,-30,-26,-18],
    [265,217,171,132,101,79,64,57,54,48,36,28,24,14,-1,-15,-26,-35,-40,-41,-38,-34,-29,-24,-19],
    [258,211,167,129,99,79,68,61,53,43,32,25,22,11,-5,-20,-29,-35,-39,-40,-40,-37,-32,-27,-22],
    [248,205,165,129,99,79,68,59,49,37,26,19,15,7,-6,-18,-28,-35,-39,-40,-40,-40,-38,-34,-27],
    [240,200,163,130,101,79,64,55,46,36,25,16,9,1,-10,-19,-28,-35,-40,-41,-41,-40,-38,-34,-27],
    [235,195,160,130,102,78,60,50,44,37,26,15,5,-5,-16,-23,-29,-35,-39,-41,-40,-36,-31,-26,-20],
    [231,192,158,128,101,77,59,47,40,32,21,11,3,-6,-14,-22,-29,-34,-36,-37,-36,-32,-25,-20,-14],
    [229,193,160,129,102,78,60,48,37,27,17,7,2,-2,-8,-18,-27,-31,-31,-31,-30,-26,-20,-15,-9],
    [231,198,165,134,106,82,65,52,41,29,18,10,5,2,-3,-13,-24,-27,-26,-25,-24,-20,-15,-11,-3],
    [233,201,169,139,111,88,71,57,46,36,26,18,12,8,4,-6,-17,-21,-20,-20,-19,-15,-10,-5,4],
    [233,202,170,140,114,94,77,63,51,43,35,28,23,19,13,4,-6,-12,-14,-15,-13,-10,-4,3,13],
    [234,203,171,141,118,99,82,68,57,50,44,39,34,29,23,14,3,-5,-9,-11,-10,-6,2,12,25],
    [240,208,175,146,123,104,87,74,66,60,55,50,45,39,31,20,9,1,-3,-8,-9,-3,8,21,35],
    [246,214,181,152,128,109,92,80,74,70,66,62,57,48,36,24,15,8,2,-4,-7,-1,13,29,46],
    [250,218,186,157,134,115,98,86,79,77,75,74,69,56,41,31,25,18,8,0,-2,4,18,37,57],
    [256,225,193,163,139,119,102,90,84,82,82,81,77,64,49,39,34,26,14,5,3,11,26,47,68],
    [267,236,204,173,147,125,108,95,89,87,87,86,81,71,59,49,40,30,19,10,8,18,37,59,78],
    [282,251,219,188,158,133,115,104,98,96,96,94,89,79,68,56,45,34,25,18,17,28,46,68,87],
    [299,267,236,204,171,144,126,115,109,107,107,106,101,90,74,61,50,39,30,26,28,36,51,71,93],
    [315,283,251,219,186,157,138,125,116,113,114,114,109,96,79,66,56,45,33,29,32,40,53,71,94],
]


def ground(x, z):
    u, v = min(23.999, max(0, (x + 120) / 8)), min(33.999, max(0, (z + 136) / 8))
    i, j = int(v), int(u)
    f, g = v - i, u - j
    return ((GRID[i][j] * (1 - g) + GRID[i][j + 1] * g) * (1 - f) + (GRID[i + 1][j] * (1 - g) + GRID[i + 1][j + 1] * g) * f) / 10


TILE = ('43484d', '50565b')
SHINGLE = ('5e5349', '6b5f53')
RED, GREEN, WHITE, TIMBER, STONE, SAND = '7d2d22', '2f7a62', 'ebe4d4', '6b4c35', 'a39f95', 'cbb893'

# Roof rectangles from the picture: centre x, z, eave length, eave depth, bearing of the front (0 south, 90 east), kind.
# kind: main, side (painted), gate, living (plain timber), tea (shingle roof)
HALLS = [
    (-80.8, -3.3, 23.2, 11.8, 90, 'main'), (-62.2, -11.6, 17.5, 12.6, 0, 'side'), (-62.0, 8.8, 17.0, 12.2, 180, 'side'),
    (-77.5, 13.8, 6.4, 4.8, 90, 'living'), (-29.5, -8.4, 25.4, 8.8, 90, 'gate'), (-14.4, -.5, 14.9, 8.4, 90, 'gate'),
    (-33.4, 15.0, 21.8, 13.4, 90, 'tea'), (-35.9, -48.9, 21.2, 14.4, 0, 'side'), (-31.6, -31.4, 19.0, 12.0, 90, 'living'),
    (-62.2, -51.8, 18.2, 13.6, 0, 'side'), (-88.4, -35.4, 21.2, 11.8, 90, 'side'), (-56.6, -75.7, 27.0, 12.0, 90, 'tea'),
    (-18.6, -100.6, 43.0, 14.4, 0, 'living'), (-35.7, -86.6, 10.0, 9.0, 90, 'living'), (-1.6, -84.0, 24.0, 9.0, 270, 'living'), (-18.8, -65.6, 43.6, 15.0, 0, 'living'),
    (-29.5, -119.0, 20.0, 10.4, 90, 'living'), (-5.9, -36.3, 26.5, 13.4, 270, 'living'),
    (-81.8, 51.3, 34.0, 13.0, 90, 'side'), (-69.0, 61.2, 18.0, 13.0, 180, 'side'), (-56.2, 37.8, 20.0, 15.4, 0, 'side'), (-52.0, 57.0, 21.0, 12.4, 90, 'side'),
    (-28.1, 46.3, 22.7, 11.3, 90, 'side'), (-67.7, 86.3, 24.2, 23.4, 90, 'ring'), (-35.7, 79.4, 19.9, 9.0, 0, 'living'),
    (-91.6, 78.4, 27.0, 7.2, 103, 'living'), (-58.4, 120.6, 17.0, 14.8, 90, 'living'), (-42.6, 114.9, 23.8, 8.6, 97, 'living')]


def roof(k, a, b, e, H, tones, lift, fine):
    """Hip and gable roof with sagging slopes and raised corners; a, b are the half sizes at the eaves."""
    g, m = a - b * .5, .5
    curve = lambda t: e + H * t ** 1.35
    cols, rows = (8, (0, .25, .5, 1)) if fine else (4, (0, .5, 1))

    def pt(u, t, s):
        half = a - (a - g) * min(1, t / m)
        return u * half, curve(t) + lift * abs(u) ** 5 * max(0, 1 - t / m), s * b * (1 - t)
    for s in (1, -1):
        for i in range(cols):
            u, v = -1 + 2 * i / cols, -1 + 2 * (i + 1) / cols
            for t, w in zip(rows, rows[1:]):
                q = [pt(u, t, s), pt(v, t, s), pt(v, w, s), pt(u, w, s)]
                k.quad(tones[i % 2], q[::s], vary=.05, shade=lambda x, y, z: .82 + .25 * min(1, (y - e) / H))
    for s in (1, -1):
        for i in range(4 if fine else 1):
            n = 4 if fine else 1
            u, v = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            rise = lambda w: lift * abs(w) ** 5
            q = [(s * a, e + rise(u), u * b), (s * a, e + rise(v), v * b), (s * g, curve(m), v * b * m), (s * g, curve(m), u * b * m)]
            k.quad(tones[i % 2], q[::-s], vary=.05, shade=lambda x, y, z: .82 + .25 * min(1, (y - e) / H))
        tri = [(s * (g - .25), curve(m), b * m), (s * (g - .25), curve(m), -b * m), (s * (g - .25), e + H, 0)]
        k.add(RED if tones is TILE else TIMBER, tri, [(0, 1, 2)[::s]], vary=.03)
        # Ridges of the gables and hips.
        for d in (1, -1) if fine else ():
            k.beam('3a3e42', (s * g, e + H + .1, 0), (s * g, curve(m) + .08, d * b * m), .3, .3, ends=False)
            k.beam('3a3e42', (s * g, curve(m) + .1, d * b * m), (s * a * .99, e + lift + .1, d * b * .99), .26, .26, ends=False)
    k.box('3a3e42', 0, e + H - .1, 0, 2 * g + .3, .5, .42)
    # Painted boards under the eaves.
    under = GREEN if tones is TILE else TIMBER
    A, B = a - 1.35, b - 1.35
    for s in (1, -1):
        k.quad(under, [(-a, e - .02 + lift * .4, s * b), (a, e - .02 + lift * .4, s * b), (A, e + .25, s * B), (-A, e + .25, s * B)][::-s], vary=0, shade=lambda *_: .75)
        k.quad(under, [(s * a, e - .02 + lift * .4, b), (s * a, e - .02 + lift * .4, -b), (s * A, e + .25, -B), (s * A, e + .25, B)][::s], vary=0, shade=lambda *_: .75)
        if fine:
            k.beam(under, (-a, e + .02, s * b), (a, e + .02, s * b), .1, .14, ends=False)


def hall(k, n, cx, cz, L, D, deg, kind):
    yaw = deg * pi / 180
    c, s = cos(yaw), sin(yaw)
    fine = kind in ('main', 'gate', 'tea') or n in (1, 2)
    a, b = L / 2, D / 2
    front = max(ground(cx + s * b + c * t * a, cz + c * b - s * t * a) for t in (-.8, 0, .8))
    y = front + (.9 if kind == 'main' else .45)
    tones = SHINGLE if kind == 'tea' else TILE
    e = 4.3 if kind == 'main' else 3.5 if D > 10 else 3.1
    H = min(4.4, D * .29)
    painted = kind in ('main', 'side', 'gate', 'ring')
    post, board = (RED, WHITE) if painted else (TIMBER, 'd9ceb8')
    k.push(cx, y, cz, yaw)
    A, B = a - 1.45, b - 1.45
    k.box(STONE, 0, -5, 0, 2 * A + 1.9, 5, 2 * B + 1.9, vary=.03, shade=lambda x, yy, z: .75 if yy < -1 else 1)
    if kind == 'main':
        for i in range(3):
            k.box('b4b0a6', 0, -.9 + .3 * i - .6, B + 2.2 - .4 * i, 9.4, .6, .45, vary=.02)
    else:
        k.box('b4b0a6', 0 if kind != 'gate' else -(A if n == 4 else 0) * .5, -.7, B + 1.25, 2.4, .5, .7)
    bays = max(2, round(2 * A / 3.1))
    w = 2 * A / bays
    opening = {4: bays - 2, 5: bays // 2}.get(n)
    if n == 4:
        opening = 1
    for side in (1, -1):
        band = lambda v0, v1, d=0, u0=-A, u1=A: [(u0, v0, side * (B + d)), (u1, v0, side * (B + d)), (u1, v1, side * (B + d)), (u0, v1, side * (B + d))][::side]
        if not fine:
            k.quad(post if painted else '7a5a40', band(0, .95), vary=.04)
            k.quad(board, band(.95, e - .3), vary=.03)
            k.quad(GREEN if painted else TIMBER, band(e - .5, e, .03), vary=.03)
            for i in range(bays) if side == 1 else ():
                x0, x1 = -A + w * i, -A + w * (i + 1)
                if i % 2 == (bays // 2) % 2:
                    k.quad(GREEN if painted else '8a6a49', band(.1, 2.5, .03, x0 + .2, x1 - .2), vary=.06)
                    lit = (i + n) % 3 == 0
                    k.quad('ffdfaa' if lit else 'e6dcc4', band(1.0, 2.3, .06, x0 + .5, x1 - .5), glow=lit)
                k.quad(post, band(0, e, .09, x0 - .15, x0 + .15), vary=.03)
        for i in range(bays) if fine else ():
            x0, x1 = -A + w * i, -A + w * (i + 1)
            z = side * B
            f = lambda u0, u1, v0, v1, d=0: [(u0, v0, z + side * d), (u1, v0, z + side * d), (u1, v1, z + side * d), (u0, v1, z + side * d)][::side]
            if i == opening:
                continue
            if side == 1 and kind == 'main':
                # Paired lattice doors in pale green, the middle ones stand open.
                mid = abs(i - (bays - 1) / 2) < 1.6
                k.quad('2a2522' if mid else '8fb0a2', f(x0, x1, 0, e - .75), vary=.03)
                for u in ((x0 + .1, x0 + .75), (x1 - .75, x1 - .1)) if mid else ():
                    k.quad('dfe5dc', f(*u, .1, e - .8, .12), vary=.02)
                if mid:
                    k.quad('ffd79a', f(x0 + .95, x1 - .95, .9, 2.2, .02), glow=True)
            elif side == 1 and (i % 2 == (bays // 2) % 2 or kind == 'tea'):
                k.quad(GREEN if painted else '8a6a49', f(x0 + .1, x1 - .1, .1, 2.5), vary=.06)
                lit = (i + n) % 3 == 0
                k.quad('ffdfaa' if lit else 'e6dcc4', f(x0 + .35, x1 - .35, 1.0, 2.3, .03), glow=lit)
                k.quad(board, f(x0, x1, 2.5, e - .3), vary=.02)
            else:
                k.quad(post if painted else '7a5a40', f(x0, x1, 0, .95), vary=.05)
                k.quad(board, f(x0, x1, .95, e - .3), vary=.03)
        for i in range(bays + 1) if fine else ():
            x = -A + w * i
            if side == 1 or i % 2 == 0 or i == bays:
                k.box(post, x, 0, side * B, .3, e, .3)
        if fine:
            k.beam(GREEN if painted else TIMBER, (-A - .3, e - .3, side * B), (A + .3, e - .3, side * B), .26, .4, ends=False)
        if fine and painted:
            k.beam('b5622e', (-A - .3, e + .02, side * (B + .3)), (A + .3, e + .02, side * (B + .3)), .5, .14, ends=False)
        x = side * A
        q = lambda v0, v1: [(x, v0, B), (x, v0, -B), (x, v1, -B), (x, v1, B)][::side]
        k.quad(post if painted else '7a5a40', q(0, .95), vary=.05)
        k.quad(board, q(.95, e + .1), vary=.03)
        if fine:
            k.box(post, x, .9, 0, .16, .16, 2 * B, vary=.02)
            k.box(post, x, 0, 0, .22, e, .26)
    if opening is not None:
        x0, x1 = -A + w * opening, -A + w * (opening + 1)
        for x, s1 in ((x0, 1), (x1, -1)):
            k.quad(RED, [(x, 0, B), (x, 0, -B), (x, e, -B), (x, e, B)][::s1], vary=.03)
        k.box(GREEN, (x0 + x1) / 2, e - .75, B, w, .5, .2, bottom=True)
        k.box('26221f', (x0 + x1) / 2, e - .15, B + .5, 1.9, .6, .12)
        k.quad('d6a94e', [((x0 + x1) / 2 - .75, e - .02, B + .57), ((x0 + x1) / 2 + .75, e - .02, B + .57), ((x0 + x1) / 2 + .75, e + .32, B + .57), ((x0 + x1) / 2 - .75, e + .32, B + .57)])
        k.box('ffd79a', (x0 + x1) / 2, e - .9, 0, .3, .3, .3, glow=True)
    if kind == 'main':
        k.box('26221f', 0, e - .35, B + .75, 3.0, .85, .14)
        for i in range(4):
            k.quad('d6a94e', [(-1.2 + .62 * i, e - .15, B + .83), (-.75 + .62 * i, e - .15, B + .83), (-.75 + .62 * i, e + .3, B + .83), (-1.2 + .62 * i, e + .3, B + .83)])
    if kind == 'ring':
        # Square court building: four slopes round a pale covered yard.
        H, m = 2.6, 4.6
        for i in range(4):
            k.push(0, 0, 0, i * pi / 2)
            p, q = (a, b) if i % 2 == 0 else (b, a)
            k.quad(TILE[i % 2], [(-p, e, q), (p, e, q), (p - m, e + H, q - m), (-p + m, e + H, q - m)], shade=lambda x, yy, z: .85 if yy < e + .1 else 1.05)
            k.beam('3a3e42', (p - m, e + H + .08, q - m), (p, e + .1, q), .28, .28, ends=False)
            k.beam('3a3e42', (-p + m, e + H, q - m), (p - m, e + H, q - m), .4, .5, ends=False)
            k.pop()
        k.quad('c3c5c0', [(-a + m, e + H - .15, b - m), (a - m, e + H - .15, b - m), (a - m, e + H - .15, -b + m), (-a + m, e + H - .15, -b + m)])
    else:
        roof(k, a, b, e, H, tones, .55 if fine else .4, fine)
    k.pop()
    return dict(n=n, x=cx, z=cz, a=A + .3, b=B + .3, yaw=yaw, top=y + e + H * .6, gate=opening, bay=(-A + w * opening, w) if opening is not None else None, floor=y)


def bridge(k):
    # Stone balustraded bridge to the gate: a straight 68 m deck on low piers.
    x0, x1, z, y = -.5, 69, 1.2, 0
    k.box('a9a59a', (x0 + x1) / 2, y - .55, z, x1 - x0, .55, 4.0, vary=.02, bottom=True)
    n = 23
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        k.quad('bdb9ae', [(a, y + .02, z + 1.75), (b, y + .02, z + 1.75), (b, y + .02, z - 1.75), (a, y + .02, z - 1.75)], vary=.05)
    for i in range(1, 9):
        x = x0 + (x1 - x0) * i / 9
        k.box('8f8b81', x, ground(x, z) - 1.2, z, 1.1, y - .5 - ground(x, z) + 1.2, 3.9, vary=.05)
    for s in (-1, 1):
        w = z + s * 1.82
        for i in range(25):
            x = x0 + (x1 - x0) * i / 24
            k.lathe('b0aca0', x, w, [(y, .19), (y + .84, .19), (y + .95, .22), (y + 1.16, .09)], 4, start=pi / 4, smooth=False, vary=.06)
        k.box('b8b4a8', (x0 + x1) / 2, y + .56, w, x1 - x0, .16, .2, bottom=True)
        k.box('aaa69b', (x0 + x1) / 2, y + .12, w, x1 - x0, .12, .16)
    # Landings at both ends.
    k.quad('bcb3a0', [(-9.8, 1.0, 3.6), (x0, y + .02, 3.2), (x0, y + .02, -.8), (-9.8, 1.0, -2.6)], vary=.02)
    k.prism('8f8b81', [(-9.8, -3.2), (x0, -1.4), (x0, 3.8), (-9.8, 4.2)], -5, lambda x, _: .92 if x < -5 else -.05, vary=.03)
    k.quad('bcb3a0', [(x1, y + .02, 3.2), (87, -.3, 4.2), (87, -.3, -.2), (x1, y + .02, -.8)], vary=.02)
    k.prism('8f8b81', [(x1, -1.1), (87, -.6), (87, 4.6), (x1, 3.5)], -5, lambda x, _: -.06 if x < 75 else -.38, vary=.03)
    # The low curved causeway 70 m downstream.
    pts = [(-10.5, 71.5), (-2, 72.4), (8, 74.2), (18, 75.6), (28, 75), (38, 72.6), (48, 69.2), (59, 66)]
    for (a, c), (b, d) in zip(pts, pts[1:]):
        L = hypot(b - a, d - c)
        s, t = (d - c) / L * 1.9, (b - a) / L * 1.9
        g0, g1 = ground(a, c) + .85, ground(b, d) + .85
        top = lambda x, z, a=a, b=b, g0=g0, g1=g1: g0 + (g1 - g0) * min(1, max(0, (x - a) / (b - a)))
        k.prism('b1ada2', [(a + s, c - t), (b + s, d - t), (b - s, d + t), (a - s, c + t)], min(g0, g1) - 2.5, top, vary=.03, shade=lambda x, yy, z, g0=g0: .65 if yy < g0 - 1.6 else 1)


def bed(k):
    # Pale cobbles with a dark braided channel, draped over the river bed.
    west = lambda z: 5 + 11 * max(0, (-z - 30) / 80) + (3 if z < 30 else -4)
    east = lambda z: 64 - .02 * z + (8 if z < -40 else 0)
    nx, zs = 9, [-104 + 11 * i for i in range(20)]
    y = lambda x, z: ground(x, z) + .28

    def color(x, z):
        mid = 13 + 6 * sin(z * .045 + .6) if z < 20 else 17 + .13 * (z - 20)
        d = abs(x - mid)
        return max(0, 1 - d / 5.5)
    for z0, z1 in zip(zs, zs[1:]):
        for i in range(nx):
            at = lambda j, z: west(z) + (east(z) - west(z)) * j / nx
            q = [(at(i, z1), z1), (at(i + 1, z1), z1), (at(i + 1, z0), z0), (at(i, z0), z0)]
            wet = sum(color(*p) for p in q) / 4
            tone = '4e5a53' if wet > .5 else '8f887b' if wet > .22 else ('b5aa98', 'aea392', 'bcb2a1')[(i * 2 + int(z0)) % 3]
            k.quad(tone, [(x, y(x, z), z) for x, z in q], vary=.06, smooth=True)
    # Visitors' cairns.
    count = 0
    while count < 26:
        x, z = k.rng.uniform(22, 60), k.rng.uniform(-60, 62)
        if abs(z - 1.2) < 4:
            continue
        h, r = k.rng.uniform(.6, 1.5), k.rng.uniform(.22, .42)
        g = y(x, z) - .1
        tone = k.rng.choice(('9b9283', 'a89f90', '878073'))
        k.lathe(tone, x, z, [(g, r), (g + h * .5, r * .75), (g + h, r * .25)], 4, smooth=False, start=x, vary=.1)
        count += 1


def court(k):
    # Swept sand between the halls, draped on the slope.
    xs = [-94, -86, -78, -70, -62, -54, -46, -38, -30, -22, -14]
    zs = [-60, -52, -44, -36, -28, -20, -12, -4, 4, 12, 20, 28, 36, 44, 52, 60, 68, 76]
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            k.quad(SAND, [(x, ground(x, z) + .16, z) for x, z in ((a, d), (b, d), (b, c), (a, c))], vary=.025, smooth=True)
    # Three storey pagoda inside its iron fence.
    x, z = -66.2, -2.2
    y = ground(x, z)
    k.box('8f8b82', x, y - .6, z, 2.0, .85, 2.0)
    k.box('8f8b82', x, y + .25, z, 1.25, .75, 1.25)
    k.box('9a968c', x, y + 1.0, z, 1.6, .2, 1.6)
    v = y + 1.2
    for w, h in ((.95, .85), (.8, .45), (.66, .38)):
        k.box('8f8b82', x, v, z, w, h, w)
        k.box('a5a198', x, v + h, z, w + .75, .16, w + .75, bottom=True)
        k.box('8f8b82', x, v + h + .16, z, w + .7, .2, w + .7, top=.55)
        v += h + .36
    k.lathe('8f8b82', x, z, [(v, .2), (v + .15, .26), (v + .35, .1)], 6)
    r = 2.3
    ring = [(x - r, y + .15, z - r), (x + r, y + .15, z - r), (x + r, y + .15, z + r), (x - r, y + .15, z + r), (x - r, y + .15, z - r)]
    k.rail('55524c', ring, .85, 2.3, (1, .2), .06)
    # Bank wall over the stream, ginkgo and the big shade trees.
    line = [(-7, 6), (-8.5, 22), (-9.5, 38), (-11, 52), (-13, 66)]
    for (a, c), (b, d) in zip(line, line[1:]):
        g0, g1 = ground(a, c) + .7, ground(b, d) + .7
        for s in (1, -1):
            p, q = ((a, c), (b, d)) if s < 0 else ((b, d), (a, c))
            h0, h1 = (g0, g1) if s < 0 else (g1, g0)
            k.quad('857f73', [(p[0] + s * .3, h0 - 3, p[1]), (q[0] + s * .3, h1 - 3, q[1]), (q[0] + s * .3, h1, q[1]), (p[0] + s * .3, h0, p[1])], vary=.08)
        k.quad('a19b8e', [(b - .3, g1, d), (b + .3, g1, d), (a + .3, g0, c), (a - .3, g0, c)], vary=.05)
    for x, z, h, r, tone in ((-52, -25.5, 13, 4.8, '7f8f3c'), (-47, 16.2, 9, 4.2, '4f6d36'), (-26.6, 26, 9, 3.6, '4a6a35'), (-13.8, -21.4, 8, 3.2, '486634'), (-5, 14.4, 10, 4.6, '4a6636')):
        g = ground(x, z)
        k.tube('6a594a', [(x, g - .5, z), (x + .3, g + h * .3, z), (x, g + h * .6, z + .2)], .32, 5)
        for i in (0, 1, 3):
            t = i * 2.6
            f = 0 if i == 3 else .42
            px, pz, py, q = x + r * f * cos(t), z + r * f * sin(t), g + h * (.55 + .1 * i), r * (.72 if i < 3 else .6)
            k.lathe(tone, px, pz, [(py - q * .5, q * .4), (py, q), (py + q * .55, q * .75), (py + q * .9, q * .2)], 6, caps=(True, True), start=t, smooth=False, vary=.12)


def build():
    k = Kit('inje-baekdamsa', 809)
    k.push(0, 0, 0, -pi / 2)
    info = [hall(k, i, *h[:4], *h[4:]) for i, h in enumerate(HALLS)]
    print('halls', k.tris())
    for part in (bridge, bed, court):
        part(k)
        print(part.__name__, k.tris())
    k.pop()
    return k, info


if __name__ == '__main__':
    build()[0].export()
