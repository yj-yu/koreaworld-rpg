"""Haerang sea lookout below Dojjaebigol. python3 scripts/blender/gen_hero_donghae_haerang_observatory.py

Local +X runs out to sea and y = 0 is the water level.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit
from gen_hero_sky_donghae_dozzaebigol import FRAME, TEAL, deck

SEA = 0.0


def sea_deck(k):
    """Haerang lookout: an 85 m club-shaped pier with a net and glass floor at its round head."""
    y = SEA + 6
    x0, z0 = -42, 4
    axis = [(x0 + 85 * t, y, z0 - 9 * sin(t * pi * .55)) for t in [i / 17 for i in range(18)]]

    def width(i):
        return [3.4, 3.2, 3.0, 3.0, 3.0, 3.0, 3.0, 3.2, 3.6, 4.2, 5.0, 6.0, 7.4, 8.8, 9.8, 10, 8.6, 4.6][i]
    left, right = deck(k, axis, width, lambda i: '86aeb6' if i in (13, 14, 15) else ('b8b2a4' if i % 2 else 'aca698'), plank=1.5, depth=.55)
    for s in (left, right, [left[-1], right[-1]]):
        k.rail(FRAME, s, 1.25, 2.4, rows=(1, .66, .33), t=.06)
    for i in range(2, 17):
        if i % 3 == 2:
            x, _, z = axis[i]
            w = width(i) * .36
            for s in (-w, w):
                k.tube('cfd6d7', [(x, SEA - 4, z + s), (x, y - .5, z + s)], .42, 10)
                k.lathe('6d6a62', x, z + s, [(SEA - 4, .75), (SEA + 1.1, .75), (SEA + 1.2, .5)], 10, smooth=False)
            k.box(FRAME, x, y - 1.15, z, .7, .6, w * 2 + 1.6, bottom=True)
    # Studs of the club: pointed rock-like posts along the head, lit at night.
    for i in (10, 11, 12, 13, 14, 15):
        for s in (left, right):
            x, _, z = s[i]
            k.lathe('5fa9ad', x, z, [(y - .4, .32), (y + 1.5, .24), (y + 2.1, .03)], 6, smooth=False, vary=.1)
    # Ring gate over the entry and slim light posts.
    gx, _, gz = axis[2]
    k.push(gx, y, gz, pi / 2 + .12)
    arc = [(2.5 * cos(a), 1.7 + 2.5 * sin(a), 0) for a in [-.75 + (pi + 1.5) * i / 20 for i in range(21)]]
    k.tube(TEAL, arc, .22, 8)
    k.tube('ffe3b0', [(p[0] * .9, 1.7 + (p[1] - 1.7) * .9, .1) for p in arc], .05, 4, glow=True)
    k.pop()
    for i in range(4, 17, 3):
        for s in (left, right):
            x, _, z = s[i]
            k.lathe('ffe3b0', x, z, [(y + 1.3, .07), (y + 1.55, .07)], 6, glow=True)
    # Seawall landing, with steps up from the shore walk.
    k.steps('a5a197', (x0 - 15.5, y - 3.2, z0), (x0 - 10, y - .02, z0), 6, 18, skirt=3)
    k.prism('8f8c84', [(x0 - 10, z0 - 5), (x0 + .5, z0 - 4), (x0 + .5, z0 + 4), (x0 - 10, z0 + 5)], SEA - 4, y - .02, shade=lambda x, yy, z: .75 if yy < y - 1 else 1)
    k.rail(FRAME, [(x0 - 9.6, y, z0 - 4.8), (x0, y, z0 - 3.9), (x0 + .2, y, z0 - 1.8)], 1.15, 1.8)
    k.rail(FRAME, [(x0 - 9.6, y, z0 + 4.8), (x0, y, z0 + 3.9), (x0 + .2, y, z0 + 1.8)], 1.15, 1.8)


def build():
    k = Kit('donghae-haerang-observatory', 6)
    sea_deck(k)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
