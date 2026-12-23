"""Chuam candlestick rock, its sea stacks, the Neungpadae shore crags and the suspension footbridge.

python3 scripts/blender/gen_hero_donghae_chuam_chotdaebawi.py
North up: +X east, +Z south, y = 0 the water level and the candlestick at the origin.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit, noise
from gen_hero_sky_donghae_dozzaebigol import deck

ID = 'donghae-chuam-chotdaebawi'
PALE, GREY, WARM, WET = 'b5aa95', '9c9484', 'ab9474', '4f4536'
RAIL, WOOD, LOG = 'dfe3e2', '9c6a45', '6b4a38'
# x, z, height, radius, squash across z, turn, crown (0 blunt, 1 pointed), tone
STACKS = (
    (-3.9, -13.3, 9.5, 4.3, .8, .5, .2, PALE), (2.6, -17.6, 6.2, 5.2, .75, -.5, .1, WARM), (6.9, 4.9, 5.6, 5.6, .85, .3, 0, PALE),
    (12.4, -5.2, 5.2, 3.8, .8, 1, .3, WARM), (14.8, -12.4, 3.6, 3.2, .7, .2, .2, GREY), (18.6, 22.7, 1.5, 4.8, .7, .4, 0, WET),
    (25.2, 33, .8, 2.6, .8, 0, 0, WET), (-9.6, -11.4, 3.4, 2.2, .8, .7, .3, GREY), (-6.8, 1.4, 2.6, 3.4, .5, .3, 0, WARM),
    # Offshore row to the south-east: the broad block with its pointed neighbours.
    (48.3, 61.2, 14.2, 5.6, .72, -.7, .1, PALE), (58.1, 55.6, 9.6, 4.0, .75, .3, .8, GREY), (61, 45.5, 5.6, 4.6, .8, .2, .3, WARM),
    (71.5, 50, 1.8, 2.6, .8, 0, 0, WET), (34.7, 77.6, 11.2, 2.7, .8, .4, .45, GREY), (37.6, 83, 4.6, 4.6, .6, -.2, .2, WARM),
    (23.4, 80.4, 4.6, 5.4, .8, .9, .3, WET), (16.6, 82.4, 5.4, 2.4, .8, .1, .3, PALE), (20.4, 94, 4.2, 5.8, .7, .3, .2, GREY),
    (35.2, 111, 1.8, 2.0, .8, 0, 0, WET),
    # Shore crags below the viewpoint, falling away along the headland.
    (-21, 1.4, 9.4, 4.6, .7, .3, .5, GREY), (-17.4, 8.6, 10.2, 5.4, .7, -.4, .3, PALE), (-24.6, -8.2, 11.4, 6.6, .8, .5, .1, PALE),
    (-32, -15.6, 11.6, 6.6, .8, .2, .3, GREY), (-23.8, -24.6, 5.4, 4.4, .8, .8, .3, WARM), (-32.5, -1, 12, 6, .8, 1, .4, GREY),
    (-13.6, 19.2, 5.6, 2.8, .8, .3, .5, PALE), (-20.6, 27, 7.4, 4.6, .8, 1.3, .5, GREY), (-19.6, 40, 7.6, 5, .7, 1.6, .4, WARM),
    (-20.4, 54, 8.6, 5.4, .7, 1.5, .3, GREY), (-11.2, 56, 2.8, 2.6, .8, .3, .2, WET), (-19.4, 68, 7.6, 5, .7, 1.4, .4, PALE), (-22, 79.4, 5, 4.4, .7, 1, .2, GREY))
PATH = [(-24, 17, 7.3), (-23, 22, 6.9), (-24, 28, 6.6), (-27, 33, 6.7), (-31, 37, 7.2)]
NORTH, SOUTH, LEVEL = (-218.4, -129), (-197.7, -59.8), 16.6


def sag(t):
    return LEVEL - 1.5 * 4 * t * (1 - t)


def splinter(k, color, x, z, rings, n, *, seed, rough=.3, jag=.2, sz=1, yaw=0, dark=.6):
    """Vertically jointed rock: rings of (y, radius, dx, dz). Ribs and clefts run the full height and
    every rib breaks off at its own level."""
    y0, y1 = rings[0][0], rings[-1][0]
    rib = [1 + rough * (1 if i % 2 else -1) * (.35 + .65 * abs(noise(i * 2.7, seed * 1.3))) + rough * .6 * noise(i * .9, seed * 3.1) for i in range(n)]
    cut = [jag * abs(noise(i * 1.9 + 7, seed * 2.2)) * (1.5 if i % 3 == 0 else .6) for i in range(n)]
    c, s = cos(yaw), sin(yaw)
    pts = []
    for j, (y, r, dx, dz) in enumerate(rings):
        q = (y - y0) / (y1 - y0)
        for i in range(n):
            t = tau * (i + .35 * noise(i * 4.1, seed)) / n
            f = rib[i] * (1 + .13 * noise(i * 3.3, j * 1.7, seed))
            a, b = r * f * cos(t), r * f * sz * sin(t)
            pts.append((x + dx + a * c + b * s, y - cut[i] * (y1 - y0) * q * q + (.25 * r * noise(i * 2.1, j * 2.9, seed) if 0 < j < len(rings) - 1 else 0), z + dz - a * s + b * c))
    last = (len(rings) - 1) * n
    pts.append(tuple(sum(p[a] for p in pts[last:]) / n + (.22 * rings[-1][1] if a == 1 else 0) for a in range(3)))

    def shade(px, py, pz):
        q = max(0, min(1, (py - y0) / (y1 - y0)))
        return (dark + (1.1 - dark) * min(1, q * 1.4)) * (1 + .2 * noise(px * .9, py * .7, pz * .9))
    faces = []
    for j in range(len(rings) - 1):
        for i in range(n):
            m = (i + 1) % n
            a, b, d, e = j * n + i, j * n + m, (j + 1) * n + m, (j + 1) * n + i
            faces += [(a, e, b), (b, e, d)] if i % 2 else [(a, e, d), (a, d, b)]
    faces += [(last + i, len(pts) - 1, last + (i + 1) % n) for i in range(n)]
    for f in faces:
        side = sum(pts[v][1] for v in f) / 3 < rings[-1][0] * .97
        k.add(color, [pts[v] for v in f], [(0, 1, 2)], vary=.1 if side else .05, shade=shade)


def crag(k, x, z, h, r, sz, yaw, crown, tone, seed, n=11):
    """Dark tidal foot, steep split sides and a pale broken top."""
    k.rock(WET, x, z, [(-3.5, r * 1.3), (-.2, r * 1.14), (min(1.1, h * .3), r)], 8, rough=.34, seed=seed, sz=sz, yaw=yaw, dark=.7)
    lx, lz = .09 * h * cos(seed * 1.7), .09 * h * sin(seed * 1.7)
    rings = [(h * .06, r * .98, 0, 0), (h * .4, r * (.95 - .12 * crown), lx * .3, lz * .3), (h * .76, r * (.8 - .42 * crown), lx * .8, lz * .8), (h, r * (.5 - .4 * crown), lx, lz)]
    if h < 3:
        rings = rings[:1] + rings[2:]
    splinter(k, tone, x, z, rings, n, seed=seed, rough=.33, jag=.55, sz=sz, yaw=yaw, dark=.62)
    if h > 5:
        # A split-off slab standing against the main mass.
        a = seed * 1.9
        splinter(k, GREY if tone == PALE else PALE, x + r * .8 * cos(a), z + r * .8 * sin(a), [(-.5, r * .55, 0, 0), (h * .4, r * .46, 0, 0), (h * .8, r * .2, lx, lz)], 7, seed=seed + 9, jag=.25, sz=.65, yaw=a, dark=.55)


def candle(k):
    """Broken pedestal, waist, the shoulder that overhangs to one side and the leaning pointed flame."""
    k.rock(WET, 0, 0, [(-4, 3.7), (-.2, 3.2), (1.3, 2.7)], 11, seed=3, rough=.32, sz=.85, dark=.7)
    splinter(k, WARM, 0, 0, [(.6, 2.7, 0, 0), (2.6, 2.35, .1, 0), (4.6, 1.75, .15, .05), (6.6, 1.3, .1, .05)], 11, seed=5, rough=.2, jag=.12, sz=.85, dark=.62)
    splinter(k, PALE, 1.5, 1.2, [(.4, 1.5, 0, 0), (2.4, 1.2, 0, 0), (4.4, .5, -.3, -.2)], 8, seed=15, rough=.25, sz=.8, dark=.6)
    splinter(k, 'b3a07e', 0, 0, [(5.6, 1.42, .12, .05), (7.2, 1.2, .1, .05), (8.8, 1.02, .05, .1), (9.7, 1.12, -.12, .15), (10.6, 1.42, -.35, .2), (11.8, 1.4, -.38, .15), (13, .98, -.1, .05), (13.5, .85, .02, 0)], 9, seed=8, rough=.15, jag=.03, sz=.8, yaw=.4, dark=.86)
    splinter(k, 'b6a889', 0, 0, [(12.4, 1.05, -.12, .1), (13.3, .82, .08, 0), (14.1, .88, .2, 0), (15, .55, .3, -.05), (16.4, .14, .2, -.1)], 8, seed=11, rough=.16, jag=.06, sz=.8, dark=.9)


def viewpoint(k):
    """Log-rail path and sign frame facing the candlestick."""
    for (x0, z0, y0), (x1, z1, y1) in zip(PATH, PATH[1:]):
        for s in (-1.3, 1.3):
            nx, nz = -(z1 - z0), x1 - x0
            m = hypot(nx, nz)
            a, b = ((x + nx / m * s, y, z + nz / m * s) for x, z, y in ((x0, z0, y0), (x1, z1, y1)))
            for h in (1.1, .6):
                k.tube(LOG, [(a[0], a[1] + h, a[2]), (b[0], b[1] + h, b[2])], .07, 5)
            for t in (0, .5):
                p = [u + (v - u) * t for u, v in zip(a, b)]
                k.box(LOG, p[0], p[1] - .8, p[2], .17, 2.1, .17)
        k.prism('b39a78', [(x0 + 1.2, z0), (x1 + 1.2, z1), (x1 - 1.2, z1), (x0 - 1.2, z0)], min(y0, y1) - 1.5, lambda x, z: y0 + .08 + (y1 - y0) * (z - z0) / (z1 - z0))
    k.box('2b2927', -21.2, 5.6, 19.4, .12, 3, .12)
    k.box('2b2927', -21.2, 8.4, 19.4, 1.5, 1.35, .08, yaw=.9, bottom=True)
    k.box('eceae4', -21.2, 8.48, 19.4, 1.34, 1.19, .11, yaw=.9)


def bridge(k):
    """72 m footbridge: a shallow deck slung from low side cables, without towers."""
    length = hypot(SOUTH[0] - NORTH[0], SOUTH[1] - NORTH[1])
    k.push(NORTH[0], 0, NORTH[1], atan2(SOUTH[0] - NORTH[0], SOUTH[1] - NORTH[1]))
    n = 22
    path = [(0, sag(i / n), length * i / n) for i in range(n + 1)]
    left, right = deck(k, path, 2.4, WOOD, depth=.2, plank=1.7, side='c9cdca')
    for a, b in zip(path, path[1:]):
        k.quad('6d7678', [(-.42, a[1] + .02, a[2]), (-.42, b[1] + .02, b[2]), (.42, b[1] + .02, b[2]), (.42, a[1] + .02, a[2])])
    for s, side in ((-1, left), (1, right)):
        for i, (x, y, z) in enumerate(side):
            # Curved stanchion with a round foot under the deck.
            k.beam(RAIL, (x, y - .25, z), (x + s * .24, y + .55, z), .13, .1, ends=False)
            k.beam(RAIL, (x + s * .24, y + .55, z), (x + s * .1, y + 1.3, z), .12, .09)
        k.tube(WOOD, [(x + s * .02, y + 1.12, z) for x, y, z in side], .06, 4)
        k.tube(RAIL, [(x + s * .1, y + 1.34 + .9 * (2 * i / n - 1) ** 4, z) for i, (x, y, z) in enumerate(side)], .085, 5)
        for h in (.25, .5, .78):
            k.tube(RAIL, [(x + s * .16, y + h, z) for x, y, z in side], .03, 3)
        for z, back in ((0, -7), (length, length + 7)):
            k.tube(RAIL, [(s * 1.3, LEVEL + 2.24, z), (s * 2.1, LEVEL - .9, back)], .085, 5)
            k.box('a39f95', s * 2.1, LEVEL - 4, back, 1.2, 3.5, 1.5)
            k.box(RAIL, s * 1.42, LEVEL - 2, z, .26, 4.3, .3)
    for z, sgn in ((0, -1), (length, 1)):
        k.box('9b968b', 0, LEVEL - 6, z + sgn * 2.2, 5, 5.93, 4.4, shade=lambda x, y, _z: .7 if y < LEVEL - 3 else 1)
        k.rail(RAIL, [(2.4, LEVEL, z), (2.4, LEVEL, z + sgn * 4.2)], 1.2, 2, rows=(1, .55))
        k.rail(RAIL, [(-2.4, LEVEL, z), (-2.4, LEVEL, z + sgn * 4.2)], 1.2, 2, rows=(1, .55))
    k.pop()


def build():
    k = Kit(ID, 21)
    candle(k)
    for i, s in enumerate(STACKS):
        crag(k, *s, seed=20 + i, n=14 if s[3] > 4 else 11)
    # Wind-bent shrub on the crown of the broad offshore block.
    for dx, dz in ((0, 0), (1.1, .6)):
        k.lathe('46603a', 47.6 + dx, 60.6 + dz, [(13.6, .7), (14.5, 1.1), (15.2, .5)], 6, smooth=False, vary=.15)
    viewpoint(k)
    bridge(k)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
