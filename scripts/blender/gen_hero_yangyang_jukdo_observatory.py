"""Jukdo observatory: the white lookout wrapped in a basket of crossing steel tubes, on the pine headland.

python3 scripts/blender/gen_hero_yangyang_jukdo_observatory.py. +Z faces the path up from the village.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit

WHITE, SHADE, PALE, WOOD, DARK = 'f1f2f1', 'd8dcdc', 'c3cacc', '96694a', '8a7362'
FLOORS = (4.5, 7.9, 11.3, 14.7)
RIM, CORE, OCT = 14.4, 2.35, 3.0


def skin(y):
    """Radius of the tube basket: wide at the foot, almost upright at the rim."""
    t = 1 - y / RIM
    return 5.15 + 1.75 * t ** 1.8


def at(r, a, y):
    return r * sin(a), y, r * cos(a)


def basket(k):
    n = 22
    for i in range(n):
        for s in (-1, 1):
            a = tau * (i + .5) / n
            if abs(sin(a / 2)) * 2 < .3:
                continue
            path = [at(skin(y), a + s * .42 * (y / RIM - .32), y) for y in (0, 5.2, RIM)]
            k.tube(WHITE, path, .055, 3, vary=.03)
    for y, r in ((4.4, .06), (8.0, .06), (11.4, .06), (RIM, .085)):
        k.tube(WHITE, [at(skin(y), tau * i / 16, y) for i in range(17)], r, 3, vary=.02)
    # Braced crown: a second hoop inside the rim, joined by a zigzag.
    k.tube(WHITE, [at(4.35, tau * i / 16, RIM) for i in range(17)], .06, 3, vary=.02)
    zig = [at(5.15 if i % 2 else 4.35, tau * i / 32, RIM) for i in range(33)]
    k.tube(WHITE, zig, .035, 3, vary=.02)


def core(k):
    k.tube(WHITE, [(0, -3, 0), (0, FLOORS[3] + 3.4, 0)], .2, 8)
    for i in range(6):
        a = tau * i / 6
        k.tube(WHITE, [at(CORE, a, -3), at(CORE, a, FLOORS[3] + 2.75)], .13, 5)
        for y in FLOORS[:3]:
            k.beam(SHADE, at(.2, a, y - 1.0), at(CORE + .3, a, y - .22), .09, .12, ends=False)


def balusters(k, a, b, n, h=1.05):
    """Hand rail from a to b with flat uprights."""
    k.beam(WHITE, (a[0], a[1] + h, a[2]), (b[0], b[1] + h, b[2]), .06, .06, ends=False)
    k.beam(WHITE, (a[0], a[1] + .1, a[2]), (b[0], b[1] + .1, b[2]), .04, .04, ends=False)
    d = ((b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2) ** .5
    u, w = (b[0] - a[0]) / d * .018, (b[2] - a[2]) / d * .018
    for i in range(n):
        p = [q + (r - q) * i / n for q, r in zip(a, b)]
        k.quad(WHITE, [(p[0] - u, p[1] + .1, p[2] - w), (p[0] + u, p[1] + .1, p[2] + w), (p[0] + u, p[1] + h, p[2] + w), (p[0] - u, p[1] + h, p[2] - w)], vary=.02)


def decks(k):
    """Octagonal floors; each flight wraps the side of the core up to the next one."""
    for f, y in enumerate(FLOORS):
        ring = [tau * (i + .5) / 8 for i in range(8)]
        out = OCT if f < 3 else 3.35
        for i, a in enumerate(ring):
            b = a + tau / 8
            k.quad(WOOD, [at(.2, a, y), at(out, a, y), at(out, b, y), at(.2, b, y)], vary=.12)
            k.quad(DARK, [at(.2, a, y - .16), at(.2, b, y - .16), at(out, b, y - .16), at(out, a, y - .16)], shade=lambda *_: .8)
            k.quad(WHITE, [at(out, a, y - .2), at(out, b, y - .2), at(out, b, y + .06), at(out, a, y + .06)], vary=.02)
            # Open where a flight arrives or leaves.
            if i in (f % 8, (f + 4) % 8) and f < 3 or f == 3 and i == 3:
                continue
            balusters(k, at(out - .05, a, y), at(out - .05, b, y), 5 if f == 3 else 3)
    low = 0
    for f, y in enumerate(FLOORS):
        start, turn, n = tau * (f + 4.2) / 8 + (.3 if f == 0 else 0), 1.12 * pi, 14
        pts = [(start + turn * i / n, low + (y - low) * i / n) for i in range(n + 1)]
        for (a, p), (b, q) in zip(pts, pts[1:]):
            k.quad(WOOD, [at(OCT, a, q), at(OCT + 1.05, a, q), at(OCT + 1.05, b, q), at(OCT, b, q)], vary=.1)
            k.quad(PALE, [at(OCT, a, p), at(OCT + 1.05, a, p), at(OCT + 1.05, a, q), at(OCT, a, q)], shade=lambda *_: .75)
        for (a, p), (b, q) in zip(pts[::2], pts[2::2]):
            k.beam(WHITE, at(OCT + 1.07, a, p - .1), at(OCT + 1.07, b, q - .1), .05, .26, ends=False)
            balusters(k, at(OCT + 1.07, a, p), at(OCT + 1.07, b, q), 2)
        low = y


def canopy(k):
    """Shallow white cone whose outer band is cut into triangles."""
    y, n = FLOORS[3] + 2.45, 16
    hi, mid, lo = (.75, y + 1.15), (3.75, y + .3), (4.95, y)
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        c = (a + b) / 2
        k.quad(WHITE, [at(*[mid[0], a, mid[1]]), at(mid[0], b, mid[1]), at(hi[0], b, hi[1]), at(hi[0], a, hi[1])], vary=.05)
        for r in (4.0, 4.45, 4.95):
            h = mid[1] + (lo[1] - mid[1]) * (r - 3.75) / 1.2
            k.quad(WHITE, [at(r - .06, a, h + .015), at(r + .04, a, h), at(r + .04, b, h), at(r - .06, b, h + .015)], vary=.02)
        for (r0, a0), (r1, a1) in (((3.75, a), (4.45, c)), ((4.45, c), (3.75, b)), ((4.45, a), (4.95, c)), ((4.45, c), (4.95, b)), ((4.45, a), (4.95, a)), ((3.75, a), (4.45, a))):
            h0, h1 = (mid[1] - (r - 3.75) / 1.2 * .3 for r in (r0, r1))
            k.quad(WHITE, [at(r0, a0 - .02, h0), at(r1, a1 - .02, h1), at(r1, a1 + .02, h1), at(r0, a0 + .02, h0)], vary=.02)
    k.lathe(WHITE, 0, 0, [(y + 1.1, .55), (y + 1.35, .55), (y + 1.36, 1.0), (y + 1.7, .12)], 12, smooth=False)
    k.tube(PALE, [(0, y + 1.6, 0), (0, y + 3.1, 0)], .035, 4)
    for i in range(6):
        k.beam(SHADE, at(.2, tau * i / 6, y + .85), at(3.7, tau * i / 6, y + .22), .08, .14, ends=False)
    k.lathe('ffe8bd', 0, 0, [(y + .75, .5), (y + .75, .3)], 10, caps=(False, False), glow=True)


def base(k):
    k.lathe('8f8a80', 0, 0, [(-3, 7.6), (.04, 7.6), (.04, 0)], 16, caps=(False, False), smooth=False)
    for i in range(16):
        a, b = tau * i / 16, tau * (i + 1) / 16
        for r0, r1 in ((.4, 7.5),):
            k.quad('b3aea3' if i % 2 else 'a59f94', [at(r0, a, .07), at(r1, a, .07), at(r1, b, .07), at(r0, b, .07)], vary=.06)
    # Four nested hoops make the entrance.
    for j in range(4):
        r, z = 1.15 + .14 * j, 5.7 + .38 * j
        k.tube(WHITE, [(-r - .28, 0, z), (-r, 2.0 + .05 * j, z)] + [(-r * cos(pi * i / 8), 2.2 + .05 * j + r * 1.12 * sin(pi * i / 8), z) for i in range(9)] + [(r, 2.0 + .05 * j, z), (r + .28, 0, z)], .075, 4, vary=.02)
    # Brown steps up from the path, timber rails either side.
    k.steps('7d4f3c', (0, -1.5, 10.6), (0, .05, 7.4), 4.4, 6, skirt=1.4)
    for s in (-1, 1):
        k.rail('74503f', [(s * 2.3, -1.5, 10.6), (s * 2.3, .05, 7.3)], 1.1, 1.7, rows=(1, .7, .4), t=.09)


def build():
    k = Kit('yangyang-jukdo-observatory', 43)
    for part in (basket, core, decks, canopy, base):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
