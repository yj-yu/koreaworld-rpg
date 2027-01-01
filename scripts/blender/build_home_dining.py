"""Apartment eating nook, original bent ash and linen chair with an inset table.

blender -b --factory-startup -t 1 -P scripts/blender/build_home_dining.py

Local metres, y-up after export. Keep the four layouts and their interaction
points in home.js. The two tabletop sizes share one chair and one material.
"""

from math import cos, sin, tau
from pathlib import Path
import sys

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_shop_dining import Kitchen, ROOT, rounded, save_pack, shade


ASH, GRAIN = 'bc8b5c', '9c6742'


def post(k, x, z, dx, dz, height, foot, shoulder, n=7):
    """Taper and splay are in the leg itself, preserving a flat floor cut."""
    def sample(i, section):
        y, radius, c = section
        a = (i + 0.125) * tau / n
        u = 1 - y / height
        tint = 0.88 + 0.14 * cos(3 * a + 0.5) + 0.06 * sin(5 * a)
        return (x + dx * u + cos(a) * radius, y, z + dz * u + sin(a) * radius), shade(c, tint)
    k.bands(n, [(0, foot, '634330'), (0.015, foot, GRAIN),
                (height, shoulder, 'a1734e')], sample)


def chair():
    k = Kitchen()
    for side in (-1, 1):
        for end in (-1, 1):
            post(k, side * 0.158, end * 0.148, side * 0.03, end * 0.03, 0.414, 0.016, 0.023)
        # A tapered tenon terminates inside the back, so no end grain
        # protrudes through the face in a close-up from the opposite seat.
        def upright(i, section):
            y, z, radius = section
            a = tau * i / 8
            return (side * 0.169 + cos(a) * radius, y, z + sin(a) * radius), shade(ASH, 0.88 + 0.14 * sin(3 * a))
        k.bands(8, [(0.384, -0.148, 0.018), (0.493, -0.166, 0.017),
                    (0.642, -0.162, 0.016), (0.696, -0.16, 0.009)], upright)
        k.box(0, 0.384, side * 0.149, 0.309, 0.054, 0.024, GRAIN, 'fbu')
        k.box(side * 0.157, 0.383, 0, 0.024, 0.052, 0.29, ASH, 'lru')
    # A slim timber shell with an ivory upholstered seat. The welt darkens
    # the lower perimeter. The centre height matches the existing sit anchor.
    rounded(k, 0, 0, [(0.396, 0.374, 0.397, 0.075, GRAIN),
                      (0.433, 0.41, 0.416, 0.09, ASH),
                      (0.434, 0.41, 0.428, 0.091, 'cb9863'),
                      (0.418, 0.39, 0.432, 0.083, '99673d')])
    rounded(k, 0, 0.014, [(0.382, 0.325, 0.43, 0.073, '938572'),
                          (0.41, 0.356, 0.438, 0.078, 'c4b390'),
                          (0.411, 0.357, 0.444, 0.08, 'ddcdb2'),
                          (0.398, 0.345, 0.454, 0.078, 'f2e6ca'),
                          (0.351, 0.291, 0.46, 0.064, 'e7ddca')])
    # Book-matched bent plywood back, curved along the shoulders and rolled
    # around the upper and lower edges. Leave space below for the sitter.
    def shape(i, side):
        s = i / 7 - 1
        x = 0.211 * s
        depth = -0.196 + 0.039 * s**2
        lo, hi = 0.665 + 0.022 * abs(s)**4, 0.865 - 0.016 * s**2
        h, dz, c = side
        tone = 1 + 0.08 * cos(54 * x) + 0.045 * sin(95 * x)
        return (x, lo + h * (hi - lo), depth + dz + 0.012 * (1 - h)), shade(c, tone)
    profile = [(0.06, -0.014, GRAIN), (0.0, -0.006, '845d40'),
               (0.01, 0.01, '9c6942'), (0.12, 0.014, 'b68455'),
               (0.75, 0.014, 'c58f5e'), (1.0, 0.009, 'daa56f'),
               (0.99, -0.008, 'd7a770'), (0.91, -0.014, ASH),
               (0.21, -0.014, 'b37b4b')]
    # Profile winds clockwise as seen from the left. Caps at the sides hold
    # the shading across the ends and cover the tops of the uprights.
    start = len(k.pos)
    n, steps = 15, len(profile)
    k.bands(steps, range(n), lambda i, j: shape(j, profile[i]))
    k.faces.append(tuple(start + i for i in range(steps)))
    k.faces.append(tuple(len(k.pos) - 1 - i for i in range(steps)))
    return k


def table(w, d):
    k = Kitchen()
    x, z = w / 2 - 0.068, d / 2 - 0.074
    for side in (-1, 1):
        for end in (-1, 1):
            post(k, x * side, z * end, side * 0.022, end * 0.018,
                 0.708, 0.019, 0.031, n=6)
        k.box(x * side, 0.668, 0, 0.032, 0.073, z * 2 - 0.029, GRAIN, 'lru')
        k.box(0, 0.673, z * side, x * 2 - 0.036, 0.064, 0.034, ASH, 'bfu')
    rounded(k, 0, 0, [(w - 0.062, d - 0.062, 0.692, 0.031, '8b603d'),
                      (w, d, 0.71, 0.063, ASH),
                      (w, d, 0.722, 0.063, 'daa769'),
                      (w - 0.002, d - 0.002, 0.724, 0.062, 'a27249'),
                      (w - 0.008, d - 0.008, 0.726, 0.059, 'd7cdb9'),
                      (w - 0.015, d - 0.015, 0.735, 0.055, 'fbf4e6')])
    return k


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    save_pack(ROOT / 'public/zones/interior-home-dining.glb',
              {'chair': chair(), 'couple': table(0.70, 0.70), 'family': table(1.30, 0.78)},
              1000, 36500)
