"""Haerang sea lookout below Dojjaebigol. python3 scripts/blender/gen_hero_donghae_haerang_observatory.py

North up: +X east, +Z south, y = 0 is the water level. A neck leaves the seawall under a row of
turning blue square frames and opens into an eye-shaped loop with a round platform in the middle.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit
from gen_hero_sky_donghae_dozzaebigol import deck, edges

DECK, WIDTH = 6.8, 3.0
WHITE, BLUE, PINK, GREEN, AQUA, YELLOW = 'e6e9e8', '3da3da', 'b98079', '5d8a7c', '86b9bd', 'dfa32a'
NECK = [(-47.8, 23.2), (-41, 18.9), (-34.6, 14.2), (-29.2, 9.8), (-25.1, 6.5)]
LOOP = [(-25.1, 6.5), (-18.9, -.4), (-14.5, -6.9), (-10.5, -13.1), (-6.9, -16.6), (-1.5, -20.3), (5.1, -23.1), (12, -24.1),
        (16, -22.2), (19, -18.2), (19.5, -14.2), (17.5, -10.9), (13.5, -5.8), (8.7, -.7), (2.2, 3.3), (-4, 5.8), (-10.9, 7.3), (-18.2, 7.6), (-25.1, 6.5)]
IRIS = [(-10.5, -13.3), (-5.5, -14.4), (-.7, -14.4), (4, -11.3), (8.5, -8.6), (13.8, -8.7), (18.2, -11.3)]
EYE, EYE_R = (4, -11.3), 4.4


def smooth(points, step=2):
    """Catmull-Rom through the surveyed points."""
    out = []
    for i in range(len(points) - 1):
        a, b = points[i], points[i + 1]
        p = points[i - 1] if i else tuple(2 * u - v for u, v in zip(a, b))
        q = points[i + 2] if i + 2 < len(points) else tuple(2 * v - u for u, v in zip(a, b))
        n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step))
        for j in range(n):
            t = j / n
            out.append(tuple(.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t ** 3) for k in (0, 1)))
    return out + [points[-1]]


def ways():
    return smooth(NECK, 4), smooth(LOOP, 4.6), smooth(IRIS, 3)


def gap(p, way):
    """Distance from a point to a polyline."""
    best = 1e9
    for (ax, az), (bx, bz) in zip(way, way[1:]):
        ux, uz = bx - ax, bz - az
        t = max(0, min(1, ((p[0] - ax) * ux + (p[1] - az) * uz) / (ux * ux + uz * uz or 1)))
        best = min(best, hypot(p[0] - ax - ux * t, p[1] - az - uz * t))
    return best


def railing(k, side, others):
    """White rail with a pale lower panel, open where another deck joins."""
    pts = []
    for a, b in zip(side, side[1:]):
        pts += [tuple(u + (v - u) * t / 4 for u, v in zip(a, b)) for t in range(4)]
    pts.append(side[-1])
    run, runs = [], []
    for p in pts:
        blocked = any(gap((p[0], p[2]), way) < w - .05 for way, w in others)
        if blocked:
            runs.append(run)
            run = []
        else:
            run.append(p)
    for r in runs + [run]:
        if len(r) < 3:
            continue
        r = r[::4] + ([r[-1]] if (len(r) - 1) % 4 else [])
        for a, b in zip(r, r[1:]):
            k.quad('b9d2d8', [(a[0], DECK + .16, a[2]), (b[0], DECK + .16, b[2]), (b[0], DECK + .95, b[2]), (a[0], DECK + .95, a[2])])
            k.quad('6f9dff', [(a[0], DECK + 1.0, a[2]), (b[0], DECK + 1.0, b[2]), (b[0], DECK + 1.06, b[2]), (a[0], DECK + 1.06, a[2])], glow=True)
        k.tube(WHITE, [(x, DECK + 1.2, z) for x, _, z in r], .065, 3)
        for x, _, z in r[::2] + r[-1:]:
            k.tube(WHITE, [(x, DECK - .1, z), (x, DECK + 1.2, z)], .06, 3)


def lookout(k, plan):
    """Glass-floored box standing proud of the loop."""
    k.prism(WHITE, plan, DECK - .45, DECK - .02, bottom=True)
    k.prism(AQUA, [(x * .985 + sum(p[0] for p in plan) / 4 * .015, z * .985 + sum(p[1] for p in plan) / 4 * .015) for x, z in plan], DECK - .02, DECK + .03)
    for (ax, az), (bx, bz) in list(zip(plan, plan[1:]))[:3]:
        k.quad('b5dce2', [(ax, DECK + .1, az), (bx, DECK + .1, bz), (bx, DECK + 1.05, bz), (ax, DECK + 1.05, az)])
        k.beam(WHITE, (ax, DECK + 1.2, az), (bx, DECK + 1.2, bz), .1, .09)
        for x, z in ((ax, az), (bx, bz)):
            k.box(WHITE, x, DECK - .1, z, .11, 1.3, .11)


def pier(k, x, z, yaw, spread=1.05):
    k.push(x, 0, z, yaw)
    k.beam(WHITE, (0, DECK - .85, -2.3), (0, DECK - .85, 2.3), .7, .6)
    for s in (-spread, spread):
        k.lathe('3c7da8', 0, s, [(-5, .4), (DECK - 1.1, .38)], 7, caps=(False, False), shade=lambda _x, y, _z: .55 if y < 0 else 1)
        k.lathe('7d7a70', 0, s, [(-4, .72), (.7, .72), (.8, .4)], 6, caps=(False, False), smooth=False)
    k.pop()


def build():
    k = Kit('donghae-haerang-observatory', 6)
    neck, loop, iris = ways()

    def up(way, y=DECK):
        return [(x, y, z) for x, z in way]
    sides = []
    for way, y in ((neck, DECK), (loop, DECK + .02), (iris, DECK + .04)):
        sides.append(deck(k, up(way, y), WIDTH, PINK, side=WHITE, plank=9, depth=.6, vary=.03))
    k.lathe('c9b99a', *EYE, [(DECK - .55, EYE_R - .8), (DECK - .1, EYE_R), (DECK + .07, EYE_R)], 24, caps=(True, True), smooth=False, vary=.02)
    # Green leaf inlays scattered over the red deck.
    for way, step in ((neck, 2), (loop, 3), (iris, 4)):
        for i in range(1, len(way) - 1, step):
            (ax, az), (bx, bz) = way[i], way[i + 1]
            a = atan2(bz - az, bx - ax) + (.5 if i % 2 else -.45)
            c, s, o = cos(a), sin(a), .55 if i % 2 else -.55
            nx, nz = -(bz - az) / hypot(bx - ax, bz - az), (bx - ax) / hypot(bx - ax, bz - az)
            k.quad(GREEN, [(ax + nx * o + u * c - v * s, DECK + .06, az + nz * o + u * s + v * c) for u, v in ((-1.2, 0), (-.1, .42), (1.2, 0), (.1, -.42))], vary=.1)
    half = WIDTH / 2
    west = [(-14.2, -10.4), (-18.2, -10.4), (-16.7, -14.9), (-10.9, -14.9)]
    east = [(19.6, -17.4), (22.9, -16.1), (22.4, -11.1), (18.6, -10.6)]
    rim = [(EYE[0] + EYE_R * cos(tau * i / 20), DECK, EYE[1] + EYE_R * sin(tau * i / 20)) for i in range(21)]
    railing(k, sides[0][0], [(loop, half)])
    railing(k, sides[0][1], [(loop, half)])
    for s in sides[1]:
        railing(k, s, [(iris, half), (neck, half), (loop[1:4], half - .3), (loop[-4:-1], half - .3)])
    for s in sides[2]:
        railing(k, s, [(loop, half), ([EYE, (EYE[0] + .01, EYE[1])], EYE_R)])
    railing(k, rim, [(iris, half)])
    lookout(k, west)
    lookout(k, east)
    # Golden funnel tree with a round seat on the middle platform.
    k.lathe('a98a62', *EYE, [(DECK + .07, 1.5), (DECK + .5, 1.5), (DECK + .5, .5)], 14, caps=(False, False), smooth=False)
    flare = [(DECK + .1, .55), (DECK + 1.5, .6), (DECK + 2.3, .85), (DECK + 3.0, 1.5), (DECK + 3.35, 2.25)]
    k.lathe('c58a1d', *EYE, [(y, r * .8) for y, r in flare[:4]], 10, caps=(False, False))
    for i in range(12):
        c, s = cos(tau * i / 12), sin(tau * i / 12)
        for (y0, r0), (y1, r1) in zip(flare, flare[1:]):
            k.beam(YELLOW, (EYE[0] + r0 * c, y0, EYE[1] + r0 * s), (EYE[0] + r1 * c, y1, EYE[1] + r1 * s), .13, .2, ends=False)
        k.box('8dff9e', EYE[0] + 2.2 * c, DECK + 3.36, EYE[1] + 2.2 * s, .16, .1, .16, glow=True)
    for y, r in ((DECK + 2.3, .95), (DECK + 3.0, 1.6)):
        k.tube(YELLOW, [(EYE[0] + r * cos(tau * i / 12), y, EYE[1] + r * sin(tau * i / 12)) for i in range(13)], .05, 3)
    # Pile bents under the small pointed bays.
    for x, z, a in ((-33.6, 13.4, .68), (-23, 5, .8), (-13.3, -8.7, 1), (-2.6, -19.6, .55), (13, -24, 0), (19.6, -14.2, 1.4), (9.6, -1.6, -2.3), (-4.4, 6, -2.8), (4, -11.3, .4)):
        pier(k, x, z, a)
    for x, z, a in ((-2.6, -19.6, 3.75), (13, -24.1, 4.9), (9.6, -1.6, .8), (-4.4, 6, 1.2)):
        c, s = cos(a), sin(a)
        tri = [(x + c * 2.7, z + s * 2.7), (x + c * 1.3 - s * 1.7, z + s * 1.3 + c * 1.7), (x + c * 1.3 + s * 1.7, z + s * 1.3 - c * 1.7)]
        k.prism(WHITE, tri, DECK - .5, DECK - .02, bottom=True)
    # Square frames, each turned a little further than the last, with a light line inside.
    n = 10
    for i in range(n):
        t = i / (n - 1)
        x, z = NECK[0][0] + 3.9 + 12.2 * t, NECK[0][1] - 2.8 - 9.0 * t
        turn = t * pi / 2
        k.push(x, DECK + 1.95, z, pi / 2 + .636)
        def ring(r):
            return [(r * 2 ** .5 * cos(turn + pi / 4 + j * pi / 2), r * 2 ** .5 * sin(turn + pi / 4 + j * pi / 2)) for j in range(4)]
        out, line, inner = ring(2.62), ring(2.5), ring(2.44)
        for j in range(4):
            m = (j + 1) % 4
            k.beam(BLUE, (*out[j], 0), (*out[m], 0), .32, .24, ends=False, vary=.04)
            for z0 in (-.17, .17):
                k.quad('f4f6ff', [(*line[j], z0), (*line[m], z0), (*inner[m], z0 * .3), (*inner[j], z0 * .3)], glow=True)
        k.pop()
    # Entrance posts and open gates.
    for s in (-1, 1):
        gx, gz = NECK[0][0] + .5 + s * 1.2, NECK[0][1] - .4 + s * 1.75
        k.box('2f86bd', gx, DECK - 2.5, gz, .5, 4.3, .5, yaw=.61)
        k.quad('e7ecee', [(gx, DECK + .15, gz), (gx + 1.5, DECK + .15, gz - 1.02), (gx + 1.5, DECK + 1.4, gz - 1.02), (gx, DECK + 1.4, gz)])
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
