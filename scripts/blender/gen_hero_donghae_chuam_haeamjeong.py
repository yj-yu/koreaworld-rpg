"""Haeamjeong hall and the small Neungpadae pavilion above Chuam beach.

python3 scripts/blender/gen_hero_donghae_chuam_haeamjeong.py
Local +X is east and +Z south. The origin is the hall; positions follow the map footprints.
"""
from math import pi
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit
from gen_hero_jecheon_cheongpung_hanbyeongnu import PALETTE
from gen_hero_namwon_gwanghallu import roof
from gen_hero_pavilion_samcheok_jukseoru import GREEN, OCHRE, PALE, RED, absorb

ID = 'donghae-chuam-haeamjeong'


def giwa(k, x, y, z, yaw, w, d, post_h, rise, walls):
    """Small tiled hall. w and d span the outer posts."""
    k.push(x, y, z, yaw)
    k.box('8e897e', 0, -4, 0, w + 2, 4.35, d + 2, vary=.08)
    for i in range(int((w + 2) / .9)):
        for s in (-1, 1):
            k.box('a19b8e', -w / 2 - .6 + i * .9, -.35, s * (d / 2 + 1), .86, .78, .16, vary=.12)
    f = .35
    nx, nz = 3, 2
    for i in range(nx + 1):
        for j in range(nz + 1):
            if 0 < i < nx and 0 < j < nz:
                continue
            px, pz = -w / 2 + w * i / nx, -d / 2 + d * j / nz
            k.lathe('a8a294', px, pz, [(f, .32), (f + .2, .26)], 8, smooth=False)
            k.lathe(RED, px, pz, [(f + .2, .17), (f + post_h, .15)], 8, caps=(False, False))
            k.box(GREEN, px, f + post_h - .1, pz, .5, .34, .5, top=1.3, bottom=True)
    k.box('7a5a3c', 0, f + .32, 0, w, .12, d, bottom=True)
    for s in (-1, 1):
        for y0, h, c, t in ((post_h - .32, .28, GREEN, .18), (post_h - .04, .06, OCHRE, .26), (post_h + .24, .26, RED, .24)):
            k.box(c, 0, f + y0, s * d / 2, w, h, t, bottom=True)
            k.box(c, s * w / 2, f + y0, 0, t, h, d, bottom=True)
    if walls:
        # Lattice doors in front, plastered bays behind and at the sides.
        for i in range(nx):
            cx = -w / 2 + w * (i + .5) / nx
            bw = w / nx - .34
            k.box(PALE, cx, f + .44, -d / 2 + .02, bw, post_h - .8, .1)
            k.box('6b4430', cx, f + .44, d / 2 - .06, bw, post_h - .8, .08)
            for l in range(4):
                lx = cx + (l - 1.5) * bw / 4
                k.quad('ffdca0' if i == 1 else 'd9ceb2', [(lx + a * bw * .105, yy, d / 2 - .015) for a, yy in ((-1, f + .95), (1, f + .95), (1, f + post_h - .5), (-1, f + post_h - .5))], glow=i == 1)
                for a in (-.05, 0, .05):
                    k.box('5a3a2a', lx + a * bw, f + .95, d / 2, .03, post_h - 1.45, .03)
                for b in range(4):
                    k.box('5a3a2a', lx, f + 1.05 + b * .38, d / 2, bw * .21, .03, .03)
        for s in (-1, 1):
            for j in (-1, 1):
                k.box(PALE, s * (w / 2 - .02), f + .44, j * d / 4, .1, post_h - .8, d / 2 - .34)
    else:
        for s in (-1, 1):
            k.rail(RED, [(-w / 2, f + .4, s * d / 2), (w / 2, f + .4, s * d / 2)] if s < 0 else [(-w / 2, f + .4, d / 2), (-w / 6, f + .4, d / 2)], .75, .8, rows=(1, .5, .12))
            k.rail(RED, [(s * w / 2, f + .4, -d / 2), (s * w / 2, f + .4, d / 2)], .75, .8, rows=(1, .5, .12))
        k.rail(RED, [(w / 6, f + .4, d / 2), (w / 2, f + .4, d / 2)], .75, .8, rows=(1, .5, .12))
    k.box(RED, 0, f + post_h - .34, d / 2 + .28, 1.9, .62, .08, bottom=True)
    k.box('2b2422', 0, f + post_h - .27, d / 2 + .325, 1.7, .48, .02)
    top = f + post_h
    roof(ID, (0, 0), w / 2 + 1.25, d / 2 + 1.2, w / 2 - .5, d / 4, top + .3, top + .3 + rise * .42, top + .3 + rise * .8)
    # The shared roof is Z-up; its parts follow the current frame once converted.
    matte = k.layers[False]
    base = len(matte[0])
    absorb(k, ID)
    matte[0][base:] = [k.world(p) for p in matte[0][base:]]
    k.pop()


def build():
    PALETTE.update(tile=(.085, .094, .108), ridge=(.17, .175, .18), jade=(.075, .19, .135), wood=(.2, .04, .024))
    k = Kit(ID, 22)
    giwa(k, 0, 0, 0, -.09, 10.2, 4.6, 2.75, 2.9, True)
    giwa(k, 10, -.8, -42, 1.2, 5.4, 3.3, 2.7, 2.6, False)
    # Low rubble wall behind the hall, stepping stones and pines between the two.
    for i in range(26):
        k.box('8d8678', -11.5 + i * .9, -1.5, -6.2 + .25 * (i % 2), .95, 2.5 + .12 * (i % 3), .55, vary=.14, yaw=.05 * (i % 3))
    for i in range(7):
        k.lathe('a19b8e', .4 * (i % 2), 5.4 + i * 1.15, [(-.4, .5), (.08, .46)], 7, smooth=False, start=i, vary=.1)
    for i, (x, z) in enumerate(((-9, -10), (12, -12), (18, -26), (3, -30), (17, 4), (20, -47))):
        k.pine(x, 0, z, 7 + i % 3, i, .2)
    k.box('8c8a84', 7.5, -.6, 5.5, 1.1, .85, .7)
    k.box('6f6d68', 7.5, .25, 5.5, .75, 1.5, .24, top=.94)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
