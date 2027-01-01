"""Sujongsa on Ungilsan: main hall, pagoda yard, tea house and their terraces.

World frame: blender x east, y north, z 0 = ground at the origin.
Places, turns and roof sizes follow an aerial picture, the main hall, the
stone pagodas and the white arch follow photographs. Levels are estimates.
Run with --site to print the collision and the walkable floors as JSON.
"""
from math import cos, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ganghwa_bomunsa import (
    DARKGREEN, DOWN, RED, SLATE, UP, Bay, Place, Tiles, Vector, at, hall, lantern, masonry, plinth, post, prism,
    rect, save, shade, start, steps)

MOSS = ('8a7f6b', '95897a', '7d7462', 'a0947f')
TIMBER = ('5a4030', '6d5640')
COURT, UPPER = 2., 4.


def octagon(stone, x, y, z, storeys, s=1.):
    """Slim eight sided pagoda with a lotus base and thin roofs."""
    c = 'bdb39c'
    levels = [(z-.6, .95*s), (z+.2*s, .95*s), (z+.2*s, .72*s), (z+.42*s, .8*s), (z+.5*s, .5*s), (z+.85*s, .5*s), (z+.95*s, .8*s), (z+1.1*s, .74*s)]
    post(stone, shade(c, .92), x, y, levels, 8)
    h, w = z+1.1*s, .46*s
    for k in range(storeys):
        b = s*(.42-.03*k)
        post(stone, c, x, y, [(h, w), (h+b, w), (h+b, w*1.75), (h+b+.07*s, w*1.8), (h+b+.22*s, w*.8)], 8)
        h, w = h+b+.22*s, w*.86
    post(stone, c, x, y, [(h, .12*s), (h+.12*s, .2*s), (h+.24*s, .1*s), (h+.5*s, .03*s)], 8)


def stupa(stone, x, y, z):
    """Round body on an eight sided base under a wide roof."""
    c = 'b6ad99'
    post(stone, shade(c, .9), x, y, [(z-.6, .85), (z+.35, .85), (z+.35, .62), (z+.6, .75)], 8)
    post(stone, c, x, y, [(z+.6, .42), (z+.8, .56), (z+1.1, .58), (z+1.35, .4)], 10)
    post(stone, c, x, y, [(z+1.35, .85), (z+1.45, .84), (z+1.75, .3), (z+1.95, .34), (z+2.05, .16), (z+2.3, .2), (z+2.5, .04)], 8)


def white_arch(stone, site):
    """Offering place: a carved wall with a halo slab, a leaning pylon and an arch."""
    w = 'ccc9c2'
    stone.box('8e8b84', 0, 1.2, 8.6, 5.4, -4, .05)
    stone.box('77756f', 0, 3.1, 7.6, .9, .05, 1.3)
    stone.box(w, 0, 3.1, 7.8, 1., 1.3, 1.95)
    # Plain rounded slab with a simple seated mass in front of it.
    n, back = 14, []
    for i in range(n+1):
        a = pi*i/n
        back.append((1.75*cos(a)*(1+.1*sin(a)), 1.95+1.15+2.*sin(a)**.8 if 0 < i < n else 1.95))
    stone.face(w, [(-x, 3.2, z) for x, z in back])
    stone.face(shade(w, .8), [(x, 3.5, z) for x, z in back])
    for (x0, z0), (x1, z1) in zip(back, back[1:]):
        stone.toward(shade(w, .95), [(x0, 3.2, z0), (x1, 3.2, z1), (x1, 3.5, z1), (x0, 3.5, z0)], ((x0+x1)*50, 3.3, (z0+z1)*50))
    post(stone, w, 0, 2.9, [(1.95, .8), (2.15, .95), (2.35, .8), (2.45, .75), (2.75, .5), (3.2, .34), (3.3, .16), (3.4, .24), (3.62, .22), (3.72, .08)], 10)
    stone.box(shade(w, .9), 0, .6, 1.5, .8, .05, .85)
    # Pylon on the right, column on the left, a flat arc between them.
    prism(stone, w, (4.6, -1., -.3), (3., -1., 5.6), 1.1, 1.0)
    stone.box(w, -3.9, -1., .95, .95, -.3, 2.1)
    stone.box(w, -3.9, -1., .62, .62, 2.1, 4.1)
    arc = [(-3.9+7*t, -1., 4.1+1.35*sin(pi*(.12+.5*t))) for t in (0, .2, .4, .6, .8, 1)]
    for a, b in zip(arc, arc[1:]):
        prism(stone, w, a, b, .55, .45)
    site.block(rect(0, 3.1, 7.8, 1.), 3.6)
    site.block(rect(-3.9, -1., .95, .95), 4.2)
    site.block(rect(3.9, -1., 2., 1.1), 5.4)
    site.floor(rect(0, 1.2, 8.6, 5.4), .05)


def fence(wood, a, b, z):
    a, b = Vector(a), Vector(b)
    n = max(1, round((b-a).length/1.3))
    for k in range(n+1):
        p = a.lerp(b, k/n)
        wood.box('4a3b30', p.x, p.y, .1, .1, z, z+.95)
    for h in (.2, .5, .82):
        prism(wood, '4a3b30', (*a, z+h), (*b, z+h), .05, .06)


def terrace(stone, site, plan, z, lo, walls, cap=True):
    """Level yard. walls lists the edges that show a rubble retaining wall."""
    stone.face('b7a383', [(*p, z) for p in plan])
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = Bay(a, b)
        if i not in walls:
            bay.panel(stone, '9c8a69', 0, bay.width, z-5, z)
            continue
        masonry(stone, bay, (0, 0, 0), lo, z, course=1.15, stone=2.1, tones=list(MOSS))
        if cap:
            # Low tiled wall along the drop.
            back = Bay((b[0]-bay.out.x*.45, b[1]-bay.out.y*.45), (a[0]-bay.out.x*.45, a[1]-bay.out.y*.45))
            for f in (bay, back):
                f.panel(stone, '9b8e78', 0, f.width, z, z+.85)
                stone.toward([shade(SLATE, .8)]*2+[SLATE]*2, [f.at(0, z+.8, .22), f.at(f.width, z+.8, .22), f.at(f.width, z+1.15, -.22), f.at(0, z+1.15, -.22)], UP)
                stone.toward(shade(SLATE, .6), [f.at(0, z+.8, .22), f.at(f.width, z+.8, .22), f.at(f.width, z+.8), f.at(0, z+.8)], DOWN)
            site.block([bay.at(0, 0)[:2], bay.at(bay.width, 0)[:2], back.at(0, 0)[:2], back.at(back.width, 0)[:2]], z+1.1)
    site.block(plan, z)
    site.floor(plan, z)


def main():
    mats = stone, wood, lamps = start((.36, .235, .11))
    site = Place(0)
    go = lambda deg, x, y, z: at(site, mats, radians(deg), x, y, z)
    small = lambda seed, **k: dict(dict(spacing=1.3, rafters=0, rear=2, segs=2, seed=seed), **k)
    go(0, 0, 0, 0)
    terrace(stone, site, [(-24.5, -12.2), (-5.4, -13.6), (9.8, -14.), (9.8, -3.), (9.6, 1.6), (-3., 3.), (-23.5, 4.)], COURT, -11.5, (0, 1))
    # Main hall on a rubble terrace, steps between plants.
    go(-6.5, 7.1, 6.8, UPPER)
    plinth(stone, site, 0, -.6, 14.2, 11.4, 0, -4.5, course=.6, block=1.4, tones=MOSS)
    steps(stone, site, 0, -6.3, (0, -1), 4.6, 0, COURT-UPPER, 8, .36, color='a59a88')
    stone.box('b1a999', 0, -.1, 11.8, 8.2, 0, .32)
    hall(mats, site, 10.6, 6.8, 3, 3, Tiles(7.9, 5.9, 5.25, 9.4, 5.2, .5, .95, .45), 3.45, .32, ['paper', 'paper', 'paper'], sides='boards', brackets=2, reach=1.05, bh=1.05, col=.22,
         tiles=dict(spacing=.5, rafters=.72, segs=3, rear=2, ridge_h=.55, seed=21, parts=8))
    for s in (-1, 1):
        lantern(stone, lamps, s*6.1, -5.5, .0, .85)
    # The three old stones on their gravel bed west of the hall.
    go(-6.5, -4.2, 6.7, 4.5)
    plinth(stone, site, 0, 0, 7., 5.4, 0, -4, tones=MOSS, course=1.)
    stone.face('a49b89', [(x, y, .02) for x, y in rect(0, 0, 6.6, 5.)])
    octagon(stone, 1.7, -.7, 0, 5, 1.12)
    octagon(stone, .1, -.5, 0, 2, .72)
    stupa(stone, -1.7, -.7, 0)
    for a, b in (((-3.4, -2.6), (3.4, -2.6)), ((-3.4, -2.6), (-3.4, 2.6)), ((3.4, -2.6), (3.4, 2.6))):
        fence(wood, a, b, 0)
    for x, y in ((1.7, -.7), (.1, -.5), (-1.7, -.7)):
        site.block(rect(x, y, 1.2, 1.2), 2.6)
    # Living quarters with white walls and dark timber.
    go(-5.5, -15.2, 7.7, 3.6)
    plinth(stone, site, 0, 0, 15.2, 6.9, 0, -4, tones=MOSS)
    hall(mats, site, 13.4, 5., 6, 2, Tiles(8.1, 4., 3.2, 6.4, 6.1, .5, .45), 2.75, 0, ['paper', 'plaster', 'paper', 'paper', 'plaster', 'paper'], sides='plaster', brackets=0,
         board=False, paint=TIMBER, tiles=small(22, eaves='6d5640', trim='6b4a38', gable='cfc8b4'))
    # Tea house at the edge of the yard, glazed toward the river.
    go(-5.5, -23.3, -5.7, COURT)
    plinth(stone, site, 0, 0, 10.8, 8.6, .35, -9, tones=MOSS)
    hall(mats, site, 8.6, 6.2, 4, 3, Tiles(5.9, 4.8, 3.5, 7., 4.1, .5, .55), 2.8, .35, ['paper']*4, sides='boards', back='paper', brackets=0,
         board=False, paint=TIMBER, tiles=small(23, eaves='6d5640', trim='6b4a38', gable='8a7a62'))
    # Two more quarters east of the main hall and below the path.
    go(-6.5, 25., 4.2, 2.6)
    plinth(stone, site, 0, 0, 16., 8.8, 0, -7.5, tones=MOSS)
    hall(mats, site, 14., 6.4, 5, 2, Tiles(8.6, 5., 3.6, 7.4, 6.3, .5, .5), 3., 0, ['paper', 'paper', 'grid', 'paper', 'paper'], sides='plaster', brackets=0,
         board=False, paint=TIMBER, tiles=small(24, eaves='6d5640', trim='6b4a38', gable='cfc8b4'))
    go(-7, 14.6, -9.8, -.6)
    plinth(stone, site, 0, 0, 7.2, 6., 0, -8.5, tones=MOSS)
    hall(mats, site, 6., 4.4, 3, 1, Tiles(3.5, 3.4, 3., 5.2), 2.6, 0, ['paper', 'plaster', 'paper'], sides='plaster', brackets=0, board=False, paint=TIMBER,
         tiles=small(25, eaves='6d5640', trim='6b4a38', gable='cfc8b4'))
    go(-7, 25.4, -11.9, -2.6)
    plinth(stone, site, 0, 0, 9.4, 6.8, 0, -8.5, tones=MOSS)
    hall(mats, site, 8., 5., 3, 2, Tiles(5.4, 4., 3.3, 6., 3.7, .5, .45), 2.8, 0, ['paper', 'paper', 'plaster'], sides='plaster', brackets=0, board=False, paint=TIMBER,
         tiles=small(26, eaves='6d5640', trim='6b4a38', gable='cfc8b4'))
    # Small gate between the west yard and the hall yard, ridge north to south.
    go(84.5, -5.7, -9.6, COURT)
    roof = Tiles(3.3, 1.9, 3.15, 4.7)
    for x in (-2.2, 2.2):
        for y in (-.8, .8):
            stone.box('a59a88', x, y, .5, .5, 0, .2)
            wood.box(RED, x, y, .3, .3, .2, 3.)
            site.block(rect(x, y, .3, .3), 3.)
    for y in (-.8, .8):
        prism(wood, DARKGREEN, (-2.9, y, 2.75), (2.9, y, 2.75), .2, .3)
    for x in (-2.2, 2.2):
        prism(wood, RED, (x, -1.2, 2.6), (x, 1.2, 2.6), .18, .24)
    roof.build(wood, (3., 1.2, 3.), **small(27, spacing=.7, rear=1, rafters=.7))
    # White arch and altar at the west end.
    go(62, -26.2, 10.4, 4.6)
    white_arch(stone, site)
    save('namyangju-sujongsa', site, *mats)


if __name__ == '__main__':
    main()
