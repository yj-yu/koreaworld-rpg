"""Yongmunsa under Yongmunsan: main yard, green roofed Jijangjeon and quarters.

World frame: blender x east, y north, z 0 = ground at the origin.
Hall places, turns and roof sizes follow an aerial picture. Jijangjeon follows
a photograph, the faces of the other halls are estimates.
Run with --site to print the collision and the walkable floors as JSON.
"""
from math import cos, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ganghwa_bomunsa import (
    DARKGREEN, GREEN, RED, Bay, Place, Tiles, at, bracket, hall, lantern, plinth, post, prism, rect, save, shade, start, steps)
from gen_hero_goyang_haengju_monument import Cone

GREY, GLAZE = '464b48', '3a6353'
RUBBLE = ('8d8a80', '7c7a72', '9a968a', '86857d')
TIMBER = ('5a4030', '6d5640')
YARD = .15


def yard(stone, site):
    plan = [(-13.5, -14.6), (16.5, -10.4), (18.6, 4.), (-10.5, 1.6)]
    stone.face('b0a288', [(*p, 0) for p in plan])
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        Bay(a, b).panel(stone, '8d8a80' if i < 2 else '9c8a69', 0, ((a[0]-b[0])**2+(a[1]-b[1])**2)**.5, -5, 0)
    site.floor(plan, 0)
    site.block(plan, 0)


def jijangjeon(mats, site):
    """Three bays, green glazed tiles, paper doors and a rubble bank in front."""
    stone, wood, lamps = mats
    plinth(stone, site, 0, -1.2, 19., 11., 0, -7, course=.62, block=1.5, tones=RUBBLE, cap='8f8b7f')
    steps(stone, site, 0, -6.7, (0, -1), 3., 0, -1.3, 6, .36, color='a39f94')
    plinth(stone, site, 0, 0, 10.8, 7., .35, -.1, tones=('aba597', 'a29c8f'))
    hall(mats, site, 8.8, 5., 3, 2, Tiles(6.6, 4.7, 4.6, 7.7, 4.1, .5, .7, .4), 3., .35, ['paper', 'paper', 'grid'], sides='boards', brackets=2, reach=.75, bh=.7, col=.19,
         tiles=dict(spacing=.5, rafters=.7, segs=3, rear=3, ridge_h=.42, color=GLAZE, side='8fa497', seed=41, parts=8, eaves=GREEN))
    # Open white door leaves stand beside the two west openings.
    front = Bay((-4.4, -2.5), (4.4, -2.5))
    for u in (.35, 2.05, 3.3, 5.):
        front.panel(wood, '7a4a34', u, .56, .62, 2.55, .11)
        front.panel(wood, 'd5cfbf', u+.05, .46, .68, 2.5, .13)
    for u in (.95, 3.9):
        front.panel(wood, '1f1a17', u, 1.06, .62, 2.5, .1)
    # Dark verse boards on the columns, left blank.
    for x in (-4.4, -4.4/3, 4.4/3, 4.4):
        wood.box('2a2724', x, -2.74, .24, .06, .9, 3.)
    for s in (-1, 1):
        lantern(stone, lamps, s*5.6, -7.9, -1.3, 1.)
        site.block(rect(s*5.6, -7.9, .9, .9), 1.5)


def bell(mats, site):
    """Six sided open bell pavilion."""
    stone, wood, lamps = mats
    ring = lambda r: [(r*cos(2*pi*(i+.5)/6-pi/2), r*sin(2*pi*(i+.5)/6-pi/2)) for i in range(6)]
    plan = ring(6.3)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        Bay(a, b).panel(stone, '9a968a', 0, 6.3, -4, .6)
    stone.face('b3ad9f', [(*p, .6) for p in plan])
    site.block(plan, .6)
    site.floor(plan, .6)
    cols, top = ring(4.7), 4.6
    for x, y in cols:
        post(wood, RED, x, y, [(.6, .24), (top, .22)], 6)
        site.block(rect(x, y, .5, .5), top)
    for a, b in zip(cols, cols[1:]+cols[:1]):
        bay = Bay(a, b)
        prism(wood, GREEN, (*a, top-.4), (*b, top-.4), .22, .4)
        prism(wood, DARKGREEN, (*a, top+.7), (*b, top+.7), .24, .2)
        bay.panel(wood, shade(DARKGREEN, .8), 0, bay.width, top, top+.7)
        Bay(b, a).panel(wood, shade(DARKGREEN, .7), 0, bay.width, top, top+.7)
        for u in (0, .25, .5, .75):
            p = bay.at(bay.width*u, 0)
            bracket(wood, p[0], p[1], (bay.out.x, bay.out.y) if u else a, top+.05, .7, .85)
        for h in (1.2,):
            prism(wood, RED, (*a, h), (*b, h), .08, .1)
    Cone(6, 7.6, 5.8, 9.2, .85).build(wood, 5.1, top+.95, .75, 3, .8, color=GREY, seed=42)
    post(wood, '8f938c', 0, 0, [(8.9, .5), (9.4, .4), (9.55, .2), (9.8, .34), (10.1, .05)], 6)
    post(wood, '5d6a60', 0, 0, [(1.3, .85), (1.4, .9), (2.4, .8), (3.2, .68), (3.5, .4), (3.6, .12), (4.6, .1)], 8)
    site.block(rect(0, 0, 1.7, 1.7), 3.6)


def main():
    mats = stone, wood, lamps = start((.36, .235, .11))
    site = Place(0)
    go = lambda deg, x, y, z: at(site, mats, radians(deg), x, y, z)
    small = lambda seed, **k: dict(dict(spacing=2., rafters=0, rear=2, segs=2, seed=seed, color=GREY), **k)
    dark = dict(eaves='6d5640', trim='6b4a38', gable='cfc8b4')
    go(0, 0, 0, YARD)
    yard(stone, site)
    go(8, -1.9, 9.4, YARD)
    plinth(stone, site, 0, -.3, 23.4, 14.4, 1.25, -2.5, course=.62, block=2.2, tones=('a29d92', 'a8a398', '9b968b'))
    steps(stone, site, 0, -7.5, (0, -1), 5., 1.25, 0, 7)
    hall(mats, site, 19., 9.6, 5, 3, Tiles(12.6, 7.9, 6.75, 11.6, 8.3, .5, 1.05, .45), 3.9, 1.25, ['grid']*5, brackets=2, reach=1.15, bh=1.1, col=.24,
         tiles=dict(spacing=.95, rafters=1.5, segs=3, rear=3, ridge_h=.55, seed=43, parts=8, color=GREY))
    for s in (-1, 1):
        lantern(stone, lamps, s*7., -9.2, 0, 1.1)
        site.block(rect(s*7., -9.2, 1, 1), 3.1)
    go(8, 21., 13.4, 4.2)
    jijangjeon(mats, site)
    # Long quarters that close the yard to the west, and the houses behind.
    go(98, -19.2, -7.2, -1.6)
    plinth(stone, site, 0, 0, 17.4, 10.6, 0, -4, tones=RUBBLE)
    hall(mats, site, 15.4, 8.2, 6, 2, Tiles(9.3, 6.2, 3.9, 8.1, 6.6, .5, .6), 3.2, 0, ['paper', 'paper', 'paper', 'paper', 'paper', 'paper'], sides='plaster', brackets=0,
         board=False, paint=TIMBER, tiles=small(44, **dark))
    go(8, -33.6, 15., -.9)
    plinth(stone, site, 0, 0, 12., 10.6, 0, -4, tones=RUBBLE)
    hall(mats, site, 10., 8., 4, 2, Tiles(6.7, 6.2, 3.7, 7.6, 4.4, .5, .55), 3., 0, ['paper']*4, sides='plaster', brackets=0,
         board=False, paint=TIMBER, tiles=small(45, **dark))
    go(8, -36.2, 33.4, 2.4)
    plinth(stone, site, 0, 0, 13., 13.8, 0, -4.5, tones=RUBBLE)
    hall(mats, site, 10.6, 10., 4, 3, Tiles(7.1, 7.4, 3.9, 8.6, 5., .5, .6), 3.2, 0, ['paper']*4, sides='plaster', brackets=0,
         board=False, paint=TIMBER, tiles=small(46, **dark))
    go(8, -32.8, -26.8, -5.4)
    plinth(stone, site, 0, 0, 25.6, 13.8, 0, -4, tones=RUBBLE)
    hall(mats, site, 22., 10.4, 7, 3, Tiles(12.9, 7.3, 4.3, 9.6, 9.4, .5, .7), 3.5, 0, ['paper']*7, sides='boards', brackets=0,
         board=False, paint=TIMBER, tiles=small(47, **dark))
    go(20, 51.6, -2.2, 1.3)
    bell(mats, site)
    save('yangpyeong-yongmunsa', site, *mats)


if __name__ == '__main__':
    main()
