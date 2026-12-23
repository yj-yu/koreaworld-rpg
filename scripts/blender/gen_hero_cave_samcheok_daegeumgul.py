"""Daegeumgul: monorail station in the side ravine, forest track and the built tunnel portal.

python3 scripts/blender/gen_hero_cave_samcheok_daegeumgul.py
Local +X is east and +Z south. The track follows the line seen from above; heights follow samples
of the game's terrain.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cave_samcheok_hwanseongul import cave_mouth, crag, curve, station, viaduct
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit, noise

COPPER = 'c0683f'
# x, rail level, z, ground level.
TRACK = [(3.2, 6.3, 14, 3), (3.4, 6.7, 26, 4), (4, 8.6, 42, 6), (4, 10.5, 57, 8.2), (-8, 11, 80, 7.3), (-15, 11, 91, 7.2), (-33, 11.4, 133, 7.6), (-51, 13.6, 175, 10.3), (-70, 16, 205, 11.1),
         (-87, 21, 235, 17.5), (-91, 24.6, 263, 20.8), (-91, 30, 291, 26), (-93, 39.4, 331, 35.8), (-87, 49, 357, 45.6), (-71, 57, 377, 53.1), (-57, 67, 398, 65)]
STREAM = [(-11, 2, -2.2), (-20, 22, -5.1), (-25, 40, -7), (-30, 58, -6.2), (-37, 77, -1.9), (-52, 105, 1.6)]


def stream(k):
    """Boulder stream that runs down the ravine west of the track."""
    line = curve([(x, y, z) for x, z, y in STREAM], 3.6)
    for i, (x, y, z) in enumerate(line):
        r = .8 + .6 * abs(noise(i * 1.3))
        k.push(x + (i % 3 - 1) * 1.9, y, z)
        k.rock('9a978d', 0, 0, [(-1.8, r * 1.2), (0, r * 1.1), (r * .5, r * .9), (r * .85, r * .4)], 7, seed=i, rough=.3, dark=.6)
        k.pop()


def bullet(k, line, start, length=15.5):
    """Three-section rounded train: copper body, dark window band and a pale roof."""
    path = curve(line, .25)
    def at(s):
        i = min(len(path) - 2, int((start + s) / .25))
        a, b = path[i], path[i + 1]
        m = hypot(b[0] - a[0], b[2] - a[2])
        return a, (b[2] - a[2]) / m, -(b[0] - a[0]) / m
    # Distance along the train, and how full the section is there.
    cuts = [(0, .3, .62), (.35, .62, .74), (1, .84, .88), (2, .97, .97), (3.2, 1, 1), (5.1, 1, 1), (5.25, .93, .97), (5.4, 1, 1), (length / 2, 1, 1)]
    cuts = cuts + [(length - s, h, w) for s, h, w in cuts[-2::-1]]
    rings = []
    for s, h, w in cuts:
        (x, y, z), nx, nz = at(s)
        prof = [(-1.0, .35), (-1.15, .9), (-1.15, 1.35), (-1.05, 2.25), (-.6, 2.75), (.6, 2.75), (1.05, 2.25), (1.15, 1.35), (1.15, .9), (1.0, .35)]
        rings.append([(x + nx * u * w, y + .1 + (v if v < 1 else .9 + (v - .9) * h), z + nz * u * w) for u, v in prof])
    tones = [COPPER, COPPER, GLASS, 'd4d6d2', 'dfe0dc', 'd4d6d2', GLASS, COPPER, COPPER]
    for a, b in zip(rings, rings[1:]):
        for i, tone in enumerate(tones):
            k.quad(tone, [a[i], b[i], b[i + 1], a[i + 1]], vary=.03)
        k.quad('3c4346', [a[9], b[9], b[0], a[0]])
    for ring, flip in ((rings[0], 1), (rings[-1], 0)):
        k.add(COPPER, ring, [tuple(range(10)) if flip else tuple(range(9, -1, -1))])


def build():
    k = Kit('cave-samcheok-daegeumgul', 33)
    k.push(2, 0, 2, -pi / 2 - .04)
    station(k, 32, 12.5, 5.6, wall='c9c2b4', accent='5f6e74', roof_color='4c625f', height=4.6, skirt=9)
    k.box('5f6e74', -15.66, 5.6, 0, .1, 2.6, 2.9)
    k.quad('ffdca0', [(-15.72, 5.65, -1.2), (-15.72, 5.65, 1.2), (-15.72, 8, 1.2), (-15.72, 8, -1.2)], glow=True)
    k.pop()
    k.steps('a09a8e', (2.6, -.8, -23.2), (2.6, 5.6, -13.9), 4.4, 18, skirt=3)
    pts = [(x, y, z) for x, y, z, _ in TRACK]
    viaduct(k, TRACK, tracks=(0,), step=7, walk=-1.5)
    bullet(k, pts, 34)
    stream(k)
    # Concrete tunnel ring set in the rock at the head of the ravine.
    k.push(-55, 65.6, 401.5, pi + .585)
    cave_mouth(k, 5.4, 4.8, 9, natural=False, seed=12, spread=1.3, smooth=1)
    ring = [(2.95 * cos(pi * i / 14), 5.05 * sin(pi * i / 14) ** .6 if 0 < i < 14 else -.6) for i in range(15)]
    for a, b in zip(ring, ring[1:]):
        k.beam('b9b5aa', (*a, .35), (*b, .35), 1.5, .6)
    for i in range(1, 14, 2):
        x, y = ring[i]
        k.box('ffe2ae', x * .88, y * .88 - .05, .9, .16, .1, .1, glow=True)
    k.box('8d877a', 0, -7, 2.2, 7.5, 6.9, 5)
    for s in (-1, 1):
        k.rail(STEEL, [(s * 3.4, -.1, 4.5), (s * 3.4, -.1, .8)], 1.1, 1.3)
    k.pop()
    crag(k, [(-63, 62, 402, 9, 4), (-46, 64, 400, 9, 4), (-49, 66, 410, 12, 5)], 70)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
