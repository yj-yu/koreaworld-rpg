"""Yonghwa station of the Samcheok marine cable car. python3 scripts/blender/gen_hero_samcheok_yonghwa_cablecar.py

Local +X looks along the ropes to Jangho station, whose generator holds the shared parts.
"""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, Kit
from gen_hero_samcheok_jangho_cablecar import PODIUM, ROPE, TOP, TRACK, WHITE, box, deck_roof, lean, parapet, podium, ropes, v_pillars


def rear_stairs(k, x0, x1, depth):
    """Open white frame with the stair flights behind the box."""
    zs = (-depth / 2, 0, depth / 2)
    for x in (x0, x1):
        for z in zs:
            k.box(WHITE, x, -2, z, .45, TOP - 1, .45)
    for y in (PODIUM, 13, 18, 23, TOP - 3.4):
        for z in zs:
            k.beam(WHITE, (x0, y, z), (x1, y, z), .3, .4)
        k.beam(WHITE, (x0, y, zs[0]), (x0, y, zs[2]), .3, .4)
    for i, (a, b) in enumerate(((0, PODIUM), (PODIUM, 13), (13, 18), (18, 23))):
        z = -depth / 4 if i % 2 else depth / 4
        lo, hi = ((x0 + .6, a, z), (x1 - .4, b, z))[::1 if i % 2 else -1]
        k.steps('cfd3d1', (lo[0], a, z), (hi[0], b, z), 2.6, 9, skirt=.25)
        for s in (-1.3, 1.3):
            k.rail(STEEL, [(lo[0], a, z + s), (hi[0], b, z + s)], 1.05, 3, rows=(1, .5))


def yonghwa():
    k = Kit('samcheok-yonghwa-cablecar', 42)
    length, depth = 44, 20
    box(k, length, depth)
    v_pillars(k, length, depth, -22)
    podium(k, -23, 26, 24, 9, .3)
    parapet(k, length, depth)
    deck_roof(k, -21.5, 3.5, depth, '4d413c')
    k.box('8fa0a6', lean(-8, TOP), TOP, 1.5, 13, 1.5, 2.6)
    k.box(GLASS, lean(-8, TOP), TOP + .5, 1.5, 12.4, .7, 2.7)
    k.box('9fadb1', lean(12.6, TOP), TOP, 0, 17, .2, depth - .9)
    rear_stairs(k, -33, -23.6, 15)
    # Entrance on the plaza side.
    k.box(WHITE, -4, 4.2, 14.2, 9, .3, 5, bottom=True)
    for x in (-8, 0):
        k.box(STEEL, x, -1, 16.2, .25, 5.2, .25)
    k.box('ffdca0', -4, .3, 10.45, 5, 3.1, .2, glow=True)
    k.box('b5b1a6', -4, -2, 13.5, 11, 2.3, 6)
    k.steps('a7a297', (-4, -.2, 18.6), (-4, .3, 16.5), 9, 3, skirt=2)
    ropes(k, lean(22, ROPE), 11.4, ((26, -TRACK, 'c22a33'), (205.5, TRACK, 'c22a33')))
    return k


if __name__ == '__main__':
    kit = yonghwa()
    print(kit.tris())
    kit.export()
