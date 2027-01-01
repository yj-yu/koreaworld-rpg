"""Pond and hanok group at the foot of Hwadam Forest.

Metres, true orientation, plans listed as (x east, z south). The pond with a
round fountain at its north end, the timber walk on the dam, the three winged
tiled house around a court south of it and the long dark roofed building with
three white roof lights on the west follow a look at a satellite picture.
Levels, storeys, walls, openings, bridge rails and planting are estimates. The
valley floor drops about eleven metres from the pond to the lowest wing.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_tomb_namyangju_hongyureung import roof
from gyeonggi_forest_kit import Bay, at, bar, blob, block, courses, finish, finishes, planks, rng, sides, solid, tint, tube, window

BASE, WATER = -11, 3.2
STONE, CAP, PLASTER, WOOD, DARK, METAL = '8f897e', 'b4ada0', 'd9d2c3', '6d4a35', '3d352e', '4a4d50'
wall, pool, glow = finishes((.86, .62, .34), 'Stone, timber and tile', 'Water and glazing', 'Paper door and window glow')
SHORE = [(-6, -30), (-3.5, -35.5), (2, -38), (8, -37), (13, -33), (16.5, -27), (19, -19), (20, -10), (19.6, -2), (18.5, 3.6),
         (7, 4.4), (-4, 5.2), (-5.2, 1), (-7.6, -5), (-8.6, -12), (-8, -20), (-6.6, -26)]


def flip(p):
    return p[0], -p[1]


def pond():
    pts = [flip(p) for p in SHORE]
    cx, cy = 5.5, 15
    shrink = lambda k: [(cx+(x-cx)*k, cy+(y-cy)*k) for x, y in pts]
    outer, mid = shrink(1), shrink(.72)
    n = len(pts)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = outer[i], outer[j], mid[j], mid[i]
        pool.face(['4b5b52', '4b5b52', '394641', '394641'], [(*a, WATER), (*b, WATER), (*c, WATER), (*d, WATER)][::-1])
        pool.face('36433f', [(*c, WATER), (*d, WATER), (cx, cy, WATER)])
    # Earth bank and boulders on every side but the dam.
    bank, foot = shrink(1.05), shrink(1.2)
    for i in range(n):
        j = (i+1) % n
        if i in (9, 10):
            continue
        a, b, c, d, e, f = outer[i], outer[j], bank[j], bank[i], foot[i], foot[j]
        wall.face('6f7356', [(*a, WATER+.02), (*d, WATER+.25), (*c, WATER+.25), (*b, WATER+.02)])
        drop = lambda p: WATER-.7 if p[1] > 18 or p[0] > 10 else WATER-4
        wall.face('666b50', [(*d, WATER+.25), (*e, drop(e)), (*f, drop(f)), (*c, WATER+.25)])
        a, b = outer[i], outer[j]
        length = ((a[0]-b[0])**2+(a[1]-b[1])**2)**.5
        m = max(1, round(length/1.7))
        for k in range(m):
            t = (k+rng.uniform(.2, .8))/m
            r = rng.uniform(.45, .85)
            blob(wall, tint(rng.choice(['8d897f', '7d7a72', '9b968a']), .06), a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t,
                 WATER+.05, r, r*.85, r*rng.uniform(.5, .8), 5, 3)
    # Low islet of rock.
    for x, y, r in ((8.6, 5.4, 1.3), (9.9, 5.9, .9), (8, 6.5, .8)):
        blob(wall, tint('8a7768', .08), x, y, WATER, r, r*.8, r*.55, 7, 3)
    fountain(2.3, 29.4)
    # Clipped shrubs on the west bank.
    for x, y, r in ((-9.4, 9, 1), (-10.2, 13, 1.2), (-10, 18, 1.1), (-8.6, 24, 1.2), (21.8, 12, .9), (21.4, 20, 1)):
        blob(wall, tint('566b42', .12), x, y, WATER+.3, r, r, r*.75, 7, 4)


def fountain(x, y):
    """Broad ring of foam with low jets that lean inward."""
    n = 28
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        p = lambda r, t: (x+r*cos(t), y+r*sin(t), WATER+.04)
        k = rng.uniform(.94, 1.04)
        for r0, r1, c in ((3.4, 5, '6f8088'), (5, 6.9*k, '9fb0b6'), (6.9*k, 7.6, '6f8088')):
            pool.face(tint(c, .06), [p(r0, a), p(r1, a), p(r1, b), p(r0, b)])
        if i % 2 == 0:
            path = [(6.6-u*2.1, WATER+1.9*4*u*(1-u)) for u in (0, .25, .5, .75, 1)]
            for (r, z), (s, w) in zip(path, path[1:]):
                q = [(x+r*cos(a-.012), y+r*sin(a-.012), z), (x+r*cos(a+.012), y+r*sin(a+.012), z),
                     (x+s*cos(a+.012), y+s*sin(a+.012), w), (x+s*cos(a-.012), y+s*sin(a-.012), w)]
                pool.face('d5e0e3', q)
                pool.face('d5e0e3', q[::-1])


def dam():
    """Stone face, timber walk with rails and a thin spill of water."""
    x0, x1, y0, y1, top = -5.4, 20.6, -8.6, -4.6, WATER+.3
    block(wall, STONE, x0, x1, y0, y1, BASE, top-.15)
    front = Bay((x0, y0), (x1, y0))
    courses(wall, STONE, front, 0, front.width, -4.5, top-.2, .65, 1.7, .05, .13)
    planks(wall, '7c5342', x0, x1, y0-.15, y1, top, .3, .15)
    for y in (y0, y1-.1):
        n = 14
        for i in range(n+1):
            wall.box(WOOD, x0+.1+(x1-x0-.2)*i/n, y, .12, .12, top, top+1.05)
        for z in (.45, .95):
            bar(wall, '8a5d49', [(x0, y, top+z), (x1, y, top+z)], .09, .09)
    for x in (9.4, 10.1, 10.9):
        pool.face(['c9d6d8', 'c9d6d8', 'e2eaea', 'e2eaea'], [(x, y0-.22, -.4), (x+.6, y0-.22, -.4), (x+.6, y0-.2, top-.2), (x, y0-.2, top-.2)])
    # Steps from the walk down to the court on the west side.
    for i in range(20):
        block(wall, tint(CAP), -5.4+.0*i, -3.4, -8.6-.34*(i+1), -8.6-.34*i, BASE, top-.34*i-.2)


def bays(x0, x1, y0, y1, floor, height, open_sides):
    """Plaster walls between timber posts, with paper or glass doors on open sides."""
    block(wall, PLASTER, x0, x1, y0, y1, floor, floor+height)
    for k, bay in enumerate(sides(x0, x1, y0, y1)):
        n = max(2, round(bay.width/2.3))
        w = bay.width/n
        for i in range(n+1):
            bay.ledge(wall, WOOD, min(max(0, i*w-.11), bay.width-.22), .22, floor, floor+height, .12)
        for lo, hi in ((0, .18), (height-.35, height)):
            bay.panel(wall, WOOD, 0, bay.width, floor+lo, floor+hi, .06)
        for i in range(n):
            u = i*w+.2
            if k in open_sides:
                mat = glow if rng.random() < .35 else pool
                tone = 'c9b98f' if mat is glow else '4d5b5e'
                for j in (0, 1):
                    v = u+j*(w-.4)/2
                    bay.panel(mat, tone, v, (w-.4)/2-.05, floor+.25, floor+height-.45, .04)
                    bay.panel(wall, WOOD, v+(w-.4)/4-.03, .05, floor+.25, floor+height-.45, .06)
                    bay.panel(wall, WOOD, v, (w-.4)/2-.05, floor+1.05, floor+1.11, .06)
            else:
                bay.panel(wall, WOOD, i*w, w, floor+1.15, floor+1.25, .05)
                if i % 2:
                    bay.panel(pool, '4d5b5e', u+.3, w-1, floor+1.35, floor+2.15, .05)


def podium(x0, x1, y0, y1, top):
    block(wall, STONE, x0, x1, y0, y1, BASE, top)
    for bay in sides(x0, x1, y0, y1):
        courses(wall, STONE, bay, 0, bay.width, max(-9.2, top-5.5), top-.15, .6, 1.6, .04, .13)
        bay.ledge(wall, CAP, -.08, bay.width+.16, top-.18, top, .1)


def cover(cx, cy, w, d, eave, rise, turn=0):
    at(cx, cy, eave-3, turn)
    roof(wall, w, d, 3, rise, gable=1.3, lift=.35, rib=.8, rows=3, rafters=False, board=WOOD, soffit='6f5a45')
    at()


def hanok():
    # Three wings step down with the valley: north, middle and south.
    podium(-1.6, 22.4, -19.2, -10.6, -.6)
    bays(-.6, 21.4, -18.2, -11.8, -.6, 2.9, (0, 3))
    cover(10.4, -15, 25, 9.2, 2.35, 2.5)
    podium(5.2, 14.8, -31.5, -19.2, -2.6)
    bays(6.4, 13.8, -31.5, -18.2, -2.6, 2.9, (1, 3))
    cover(10.1, -24.6, 15.5, 9.8, .35, 2.4, pi/2)
    # The lowest wing has a stone built ground storey.
    podium(-5.6, 14.8, -39.6, -31, -3.6)
    for bay, xs in ((Bay((-5.6, -39.6), (14.8, -39.6)), (1.2, 4.6, 8, 11.4, 14.8, 17.6)),):
        for x in xs:
            window(wall, glow if x in (4.6, 11.4) else pool, bay, x, 1.9, -6.5, -4.5, out=.16, sill=CAP)
    bays(-4.6, 13.8, -38.6, -32, -3.6, 2.9, (0, 2))
    cover(4.6, -35.3, 21.5, 9.4, -.65, 2.5)
    # Paved court with a clay jar stand.
    block(wall, 'b3aa9b', -5.4, 5.2, -31, -19.2, BASE, -3.6)
    for i in range(6):
        for j in range(5):
            x, y = -5.2+1.72*i, -30.8+2.3*j
            wall.face(tint('b8afa0', .06), [(x, y, -3.58), (x+1.62, y, -3.58), (x+1.62, y+2.2, -3.58), (x, y+2.2, -3.58)])
    for i in range(7):
        x, y, r = 2.4+.72*(i % 4), -20.6-.75*(i//4), .28
        tube(wall, tint('5c4436'), [(x, y, -3.6), (x, y, -3.25), (x, y, -2.9), (x, y, -2.8)], [(r*.7, r*.7), (r, r), (r*.75, r*.75), (r*.8, r*.8)], 8)
    for i in range(8):
        block(wall, tint(CAP), .4, 3, -19.2-.32*(8-i), -19.2, BASE, -3.6+.375*(i+1))


def long_house():
    """Low dark gabled building with three square roof lights, turned to the path."""
    turn = -1.19
    at(-16.2, -15.8, 0, turn)
    w, d, floor, eave, rise = 25, 11.4, -.8, 3, 1.5
    for k, bay in enumerate(sides(-w/2+.8, w/2-.8, -d/2+.8, d/2-.8)):
        if k == 1:
            courses(wall, STONE, bay, 0, bay.width, -7, floor, .6, 1.6, .04, .13)
            for u in (1, 3.9, 6.8):
                window(wall, pool, bay, u, 2, -4.6, -2.3, out=.16, sill=CAP)
        bay.panel(wall, STONE, 0, bay.width, BASE, floor)
        bay.panel(wall, 'a79f90', 0, bay.width, floor, eave+.1)
        n = round(bay.width/2.6)
        for i in range(n):
            u = bay.width*(i+.5)/n-.9
            window(wall, glow if rng.random() < .3 else pool, bay, u, 1.8, floor+.6, eave-.45, frame=DARK, sill=CAP)
    for s in (-1, 1):
        e = [(-w/2*s, -d/2*s, eave), (w/2*s, -d/2*s, eave), (w/2*s, 0, eave+rise), (-w/2*s, 0, eave+rise)]
        wall.face('45434a', e)
        wall.face('6f675c', [(x, y, z-.3) for x, y, z in e][::-1])
        a, b, c, f = e
        wall.face(DARK, [(a[0], a[1], eave-.3), (b[0], b[1], eave-.3), b, a])
        wall.face(DARK, [(b[0], b[1], eave-.3), (c[0], 0, c[2]-.3), c, b])
        wall.face(DARK, [(a[0], a[1], eave-.3), a, f, (f[0], 0, f[2]-.3)])
        n = 30
        for i in range(1, n):
            x = (-w/2+w*i/n)*s
            wall.face('55535a', [(x-.03*s, -d/2*s, eave+.04), (x+.03*s, -d/2*s, eave+.04), (x+.03*s, 0, eave+rise+.04), (x-.03*s, 0, eave+rise+.04)])
        wall.face('a79f90', [((w/2-.8)*s, -(d/2-.8)*s, eave-.3), ((w/2-.8)*s, (d/2-.8)*s, eave-.3), ((w/2-.8)*s, 0, eave+rise-.2)])
    bar(wall, DARK, [(-w/2, 0, eave+rise-.03), (w/2, 0, eave+rise-.03)], .4, .14)
    for x in (-10, -5.4, -.8):
        y = 2.6
        block(wall, 'e6e7e4', x-1.15, x+1.15, y-1.15, y+1.15, eave+.6, eave+1.55)
        glow.face('e9ebe8', [(x-1, y-1, eave+1.57), (x+1, y-1, eave+1.57), (x+1, y+1, eave+1.57), (x-1, y+1, eave+1.57)])
    at()


def pond_house():
    """Tiled pavilion hall whose terrace stands over the pond's southwest corner."""
    at(-10.7, -1.2, 0, -1.19)
    w, d, floor = 9, 8, WATER+.35
    block(wall, STONE, -w/2, w/2, -d/2, d/2, BASE, floor-.25)
    planks(wall, '8a6248', -w/2-.2, w/2+.2, -d/2-.2, d/2+1.4, floor, .3, .25)
    bays(-w/2+.9, w/2-.9, -d/2+.8, d/2-.9, floor, 2.7, (0, 1, 2, 3))
    for i in range(7):
        x = -w/2+w*i/6
        wall.box(WOOD, x, d/2+1.3, .1, .1, floor, floor+1)
    for z in (.45, .92):
        bar(wall, WOOD, [(-w/2, d/2+1.3, floor+z), (w/2, d/2+1.3, floor+z)], .08, .08)
    roof(wall, w+1.6, d+1.2, floor+2.75, 2, gable=1.6, lift=.35, rib=.8, rows=3, rafters=False, board=WOOD, soffit='6f5a45')
    at()


pond()
dam()
hanok()
long_house()
pond_house()
finish('arboretum-hwadam', wall, pool, glow)
