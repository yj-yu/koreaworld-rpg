"""Uspace 2 and its plaza in Pangyo Techno Valley. Metres, north is +Y.

Two ten-storey office blocks stand either side of an open plaza, with shops
on the lower two floors. Outlines follow the map, the white folded bands and
the roofs follow satellite pictures. Facade bays, storey heights, the link
between the blocks, the stage and planting are estimates.
"""
from math import cos, pi, sin

from gyeonggi_places_kit import (Bay, Random, begin, cap, edges, fin, finish, glazing, quad, rail, rect, shade,
                                 shelf, solid, tree)
from mathutils import Vector

BASE, F1, F2, STEP, FLOORS, ROOF = -9, 5, 9.4, 4.15, 8, 42.6
WEST = [(-69.7, -23.6), (-27.9, -23.5), (-28.2, 23.7), (-85, 23.3)]
EAST = [(-9, -24.5), (85, -24.5), (85, 12), (-9, 12)]
BLUE = ['55788a', '5f8596', '4b6d7f', '68909f', '597e92']
GREEN = ['5b7f80', '66898a', '4f7375', '72969a', '5f8487']
WHITE, GREY, DARK, STONE = 'dfe1df', '9ea5a7', '454c50', 'b7b1a5'
rng = Random(2012)


def shops(plan, plaza):
    """Two shop floors set back 2.4 m behind columns under the offices."""
    inner = []
    bays = edges(plan)
    for i, bay in enumerate(bays):
        prev = bays[i-1]
        inner.append(tuple(bay.start-2.4*(bay.out+prev.out-bay.out*bay.out.dot(prev.out))/(1 if abs(bay.out.dot(prev.out)) < .2 else 1.1)))
    solid(walls, STONE, inner, BASE, .15)
    walls.face('a19c92', [(*p, .02) for p in plan])
    for bay in bays:
        quad(walls, STONE, bay, 0, bay.width, BASE, .02)
    for k, bay in enumerate(edges(inner)):
        lively = k in plaza
        glazing((walls, glass, glow), bay, 0, bay.width, .15, F1-.9, 3.1, BLUE, rng, .75 if lively else .35, DARK, d=.03, mid=2.7)
        glazing((walls, glass, glow), bay, 0, bay.width, F1+.1, F2-.6, 3.1, BLUE, rng, .5 if lively else .25, DARK, d=.03)
        shelf(walls, GREY, bay, 0, bay.width, F1-.9, F1+.1, .5)
        n = round(bay.width/6.2)
        for i in range(n):
            # Blank shop fascias and doors.
            u = i*bay.width/n
            quad(walls, rng.choice(['5d5a55', '7b6a55', '4d565b', '8b8a84']), bay, u+.4, bay.width/n-.8, F1-.8, F1-.15, .53)
            if lively or i % 3 == 1:
                quad(walls, DARK, bay, u+2.1, 1.9, .15, 2.75, .08)
                quad(glow, 'c0aa80', bay, u+2.2, .82, .22, 2.65, .1)
                quad(glow, 'c0aa80', bay, u+3.08, .82, .22, 2.65, .1)
    walls.face('77756f', [(*p, F2-.6) for p in reversed(plan)])
    for bay in bays:
        n = round(bay.width/8.2)
        for i in range(n):
            p = bay.at(.6+(bay.width-1.2)*i/n, 0, -.6)
            walls.box(STONE, p[0], p[1], .95, .95, BASE, F2-.6)
        for i in range(n):
            p = bay.at(.6+(bay.width-1.2)*(i+.5)/n, 0, -1.3)
            glow.box('f0e2ba', p[0], p[1], .5, .5, F2-.72, F2-.61)


def west_offices():
    """Ribbon windows between pale level bands, with a full-height glass corner."""
    for k, bay in enumerate(edges(WEST)):
        a = 8.4 if k == 1 else 0
        b = bay.width-(8.4 if k == 0 else 0)
        for f in range(FLOORS):
            z = F2+f*STEP
            glazing((walls, glass, glow), bay, a, b, z+1.05, z+STEP, 2.9, BLUE, rng, .13, 'b9c0c2', d=-.1)
            shelf(walls, WHITE, bay, a, b-a, z-(.6 if f == 0 else .25), z+1.05, .3, -.1)
            for x0, x1 in ((0, a), (b, bay.width)):
                if x1 > x0:
                    glazing((walls, glass, glow), bay, x0, x1, z-(.6 if f == 0 else 0), z+STEP, 2.1, BLUE, rng, .2, 'cfd5d6', d=.02)
                    quad(walls, 'aab4b8', bay, x0, x1-x0, z-.12, z+.12, .09)
        for x in range(4, int((b-a)/8.7)+1, 4):
            fin(walls, WHITE, bay, a+x*8.7, .7, F2-.6, ROOF, .34, -.1)
        quad(walls, WHITE, bay, 0, bay.width, ROOF, ROOF+.05, .3)
    crown(WEST)


def east_offices():
    """Tall fins in two-storey frames. Two dark slots mark the lift cores."""
    for k, bay in enumerate(edges(EAST)):
        w = bay.width
        slots = [(29, 33.5), (60.5, 65)] if w > 60 else [(w/2-1.6, w/2+1.6)]
        spans, x = [], 0
        for s0, s1 in slots:
            spans.append((x, s0))
            x = s1
            for f in range(FLOORS):
                z = F2+f*STEP
                quad(glass, '3c5159', bay, s0, s1-s0, z-.6 if f == 0 else z, z+STEP, -.9)
                quad(walls, '6c777b', bay, s0, s1-s0, z+STEP-.8, z+STEP-.55, -.88)
            for x0, flip in ((s0, 0), (s1, 1)):
                q = [bay.at(x0, F2-.6, 0), bay.at(x0, F2-.6, -.9), bay.at(x0, ROOF, -.9), bay.at(x0, ROOF, 0)]
                walls.face(GREY, q[::-1] if flip else q)
        spans.append((x, w))
        for x0, x1 in spans:
            for f in range(FLOORS):
                z = F2+f*STEP
                n = max(1, round((x1-x0)/2.6))
                u = (x1-x0)/n
                for i in range(n):
                    c = rng.choice(GREEN)
                    on = rng.random() < .13
                    quad(glow if on else glass, ['a08d6b' if on else shade(c, .7)]*2+[c]*2, bay, x0+i*u, u, z-(.6 if f == 0 else 0), z+STEP, 0)
                quad(walls, '8d999b', bay, x0, x1-x0, z+STEP-.75, z+STEP, .03)
                if f % 2 == 0:
                    shelf(walls, WHITE, bay, x0, x1-x0, z-(.6 if f == 0 else .22), z+.22, .55)
            for i in range(n+1):
                fin(walls, WHITE, bay, min(x0+i*u, x1-.16), .16, F2-.6, ROOF, .42)
            shelf(walls, WHITE, bay, x0, x1-x0, ROOF-.4, ROOF+.05, .55)
    crown(EAST)


def crown(plan):
    cap(walls, plan, ROOF+.05, '969a97', 1.25, WHITE, .4)


def band(path, width=2.5):
    """White folded wall on the roof with one level top, mitred at the bends."""
    z0, z1 = ROOF-.3, ROOF+3.6
    pts = [Vector(p) for p in path]
    sides = []
    for s in (-1, 1):
        line = []
        for i, p in enumerate(pts):
            d0 = (p-pts[i-1]).normalized() if i else (pts[1]-p).normalized()
            d1 = (pts[i+1]-p).normalized() if i < len(pts)-1 else d0
            n0, n1 = Vector((-d0.y, d0.x)), Vector((-d1.y, d1.x))
            line.append(p+(n0+n1)*s*width/2/(1+n0.dot(n1)))
        sides.append(line)
    right, left = sides
    for i in range(len(pts)-1):
        n = max(1, round((pts[i+1]-pts[i]).length/3))
        for k in range(n):
            u, v = k/n, (k+1)/n
            r0, r1 = right[i].lerp(right[i+1], u), right[i].lerp(right[i+1], v)
            l0, l1 = left[i].lerp(left[i+1], u), left[i].lerp(left[i+1], v)
            c = ('f1f1ee', 'eaebe8')[k % 2]
            walls.face(c, [(*r0, z1), (*r1, z1), (*l1, z1), (*l0, z1)])
            walls.face(c, [(*r0, z0), (*r1, z0), (*r1, z1), (*r0, z1)])
            walls.face(c, [(*l1, z0), (*l0, z0), (*l0, z1), (*l1, z1)])
    for a, b in ((left[0], right[0]), (right[-1], left[-1])):
        walls.face('eaebe8', [(*a, z0), (*b, z0), (*b, z1), (*a, z1)])


def patch(color, x0, x1, y0, y1, z, mat=None):
    (mat or walls).face(color, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)])


def disc(color, x, y, r, z):
    walls.face(color, [(x+r*cos(i*pi/4), y+r*sin(i*pi/4), z) for i in range(8)])


def louvres(x0, x1, y0, y1, z):
    walls.box('5f6668', (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0, z, z+1.4)
    for i in range(4):
        y = y0+(i+.5)*(y1-y0)/4
        walls.box('a9b0b1', (x0+x1)/2, y, x1-x0+.3, 1.1, z+1.4, z+1.9)


def rooftop():
    band([(-66.1, 13.3), (-68.9, 22.1), (-83.2, 22.1), (-68.8, -22.3), (-29.3, -22.3), (-29.3, -8), (-41, -8)])
    band([(12.4, -.6), (-7.75, -.6), (-7.75, 10.75), (37.9, 10.75), (46.2, .8)])
    band([(27.2, -9.9), (37.4, -23.25), (83.75, -23.25), (83.75, -12.4), (69.3, -12.4)])
    z = ROOF+.1
    # West roof: plant along the north, a glazed box, decks and a garden.
    louvres(-79.8, -70.2, 12, 20.6, z)
    for i in range(8):
        x = -62.6+4.35*i
        walls.box('b9bebe', x, 17.3, 3.9, 6.4, z, z+2.4)
        for y in (15.8, 18.8):
            disc('4b5254', x, y, 1.25, z+2.44)
    for x in (-68, -54.5):
        walls.box('aeb4b5', x, 10.5, 6, 2.6, z, z+2.2)
        walls.box('9aa1a3', x-2.4, 8.6, .9, 4, z+.6, z+1.6)
    patch('4e5658', -70.6, -42, 5, 9.2, z)
    walls.box('d9dcda', -56.4, .2, 29.4, 9.2, z, z+3.2)
    for i in range(12):
        for j in range(3):
            patch(rng.choice(['b9cdd2', 'c6d6d8', 'aebfc4']), -70.7+2.4*i, -68.5+2.4*i, -4+2.85*j, -1.4+2.85*j, z+3.24, glass)
    patch('b99a78', -41, -30.6, -.2, 9, z)
    patch('8b8c84', -41, -30.6, -6.6, -.2, z)
    patch('b98f72', -73, -41.5, -6.2, -4.6, z)
    patch('85795c', -71, -30.7, -14, -6.6, z+.01)
    patch('6d6650', -69, -30.7, -20.8, -14, z)
    walls.box('5f4a39', -51, -11.6, 11, .5, z, z+.6)
    # Grey screed in tiles, so that only the open part of the deck is kept.
    for i in range(24):
        for j in range(9):
            patch('969a97', -9+94*i/24, -9+94*(i+1)/24, -24.5+36.5*j/9, -24.5+36.5*(j+1)/9, ROOF+.08)
    # East roof: court, plant lane, long pale plant box, lawn and terraces.
    patch('7d7862', -6.4, 17, .7, 9.4, z)
    walls.box('4a4438', 2.8, 5.6, 15.2, 3, z+2.6, z+2.8)
    for x in (-4, 2.8, 9.6):
        walls.box('8c8f8c', x, 4.4, .2, .2, z, z+2.6)
    patch('70777a', 17.2, 24.4, -8.2, 9.4, z)
    for i in range(4):
        walls.box('b2b8b9', 18.2+1.7*i, .8, .8, 15+(i % 2), z, z+1.2)
    for x in (28.5, 35.5):
        walls.box('aeb4b5', x, 6, 5, 3.4, z, z+2.4)
        disc('6f7678', x, 6, 1.4, z+2.44)
        walls.box('9aa1a3', x+2.2, 3.2, .9, 3.4, z+.6, z+1.6)
    louvres(43.5, 55, 2.4, 11, z)
    walls.box('d5dcdc', 40.3, -4.2, 30.4, 9, z, z+4)
    walls.box('c3cbcb', 40.3, .6, 30.6, .3, z+3.4, z+4.15)
    patch('8a7d5a', -8.4, 14.6, -15.4, -2, z)
    patch('b9b8b0', -3, .2, -13, -2, z+.02)
    patch('7d7558', -8.4, 34, -24, -15.4, z)
    patch('c0957a', 14.6, 59, -14.4, -8.7, z+.01)
    patch('c0957a', 55.7, 59, -8.7, 0, z+.01)
    patch('595a54', 32, 82.4, -22, -14.4, z)
    patch('8c8676', 59, 84.4, -11.2, 11.4, z)
    walls.box('b9b8b0', 13.6+14, -19.6, 18, .5, z, z+1)
    for x, y, w, d in ((63, 2.4, 7, 6), (68.5, -3, 8, 4.6)):
        patch('c0957a', x-w/2, x+w/2, y-d/2, y+d/2, z+.03)
    for x, y in ((63.5, 6.5), (71.5, 7), (76, 2), (74.6, -3.6), (79.6, 7.4), (65, -.6)):
        tree(walls, x, y, 4.4, 1.7, rng.choice(['5b7441', '647d45', '55693d']), base=z)
    for i in range(6):
        walls.box('8c9192', 43+7.4*i, -21.6, .25, .9, z, z+3)


def link():
    """Low joint wing between the blocks, one floor above an open passage."""
    x0, x1 = -28.2, -9
    solid(walls, 'a8a498', rect((x0+x1)/2, -13.6, x1-x0, 18), F1, F2+.4)
    for y, s in ((-22.6, 1), (-4.6, -1)):
        bay = Bay((x0, y), (x1, y)) if s > 0 else Bay((x1, y), (x0, y))
        glazing((walls, glass, glow), bay, .3, bay.width-.3, F1+.5, F2-.4, 2.6, BLUE, rng, .3, 'cfd5d6', d=.05)
        shelf(walls, WHITE, bay, 0, bay.width, F2-.3, F2+1.1, .3)
        quad(walls, WHITE, bay, 0, bay.width, F1, F1+.45, .08)
    for i in range(6):
        for j in range(6):
            patch('a8a498', x0+3.2*i, x0+3.2*i+3.2, -22.6+3*j, -19.6+3*j, F2+.42)
    walls.box('c9bdb0', -18.6, -6.8, 19, 3.4, F2+.4, F2+1.6)
    patch('b98f72', -27.8, -17, -21.8, -9, F2+.45)
    for i in range(3):
        walls.box('b2b8b9', -14.4, -11+-3.6*i, 5, 2.4, F2+.4, F2+1.8)
    for x in (-24, -13.4):
        for y in (-20.6, -13.6, -6.6):
            walls.box(STONE, x, y, .8, .8, BASE, F1)
            glow.box('f0e2ba', x+2.4, y, .5, .5, F1-.1, F1+.01)


def plaza():
    # Paving strips with a stage at the north end and rows of trees.
    x0, x1 = -27.5, -9.6
    walls.box('a29d93', (x0+x1)/2, .1, x1-x0, 47.2, BASE, .02)
    for i in range(12):
        walls.box('8b867d', (x0+x1)/2, -21.5+4*i, x1-x0, .5, .01, .035)
    walls.box('7d6650', -18.5, 17.2, 11, 6.6, .02, .8)
    for i in range(3):
        walls.box('b9b4a9', -18.5, 13.75-.34*i, 11, .36, .02, .8-.2*(i+1))
    for i in range(1, 9):
        walls.box('69543f', -18.5, 13.9+.75*i, 11, .05, .79, .81)
    # Light steel frame over the stage.
    for x in (-23.8, -13.2):
        for y in (14.2, 20.2):
            walls.box('d7dada', x, y, .28, .28, .02, 6.4)
    for y in (14.2, 20.2):
        walls.box('d7dada', -18.5, y, 11, .3, 6.2, 6.55)
    for i in range(8):
        walls.box('c3c8c8', -23.4+1.4*i, 17.2, .14, 6, 6.55, 6.8)
    for x in (-22, -18.5, -15):
        glow.box('f2e5c0', x, 14.2, .5, .3, 6.05, 6.2)
    for y in (.4, 8):
        for x in (-23.4, -13.4):
            walls.box('8e897f', x, y, 2.6, 2.6, .02, .5)
            walls.box('62784a', x, y, 2.2, 2.2, .5, .62)
            tree(walls, x, y, 6.2, 1.75, rng.choice(['647d45', '6f864c', '5b7441']), base=.5)
            walls.box('8a6b4d', x, y+2.1, 2.6, .5, .42, .5)
            for s in (-1, 1):
                walls.box(DARK, x+s, y+2.1, .1, .4, .02, .42)
    for y in (4.4, 11.6):
        walls.box(DARK, -18.4, y, .14, .14, .02, 5)
        glow.box('f4e8c6', -18.4, y, .4, .4, 4.75, 5.15)
    # Glass canopies at the two lobby doors facing the plaza.
    for x, y, s in ((-29.2, 4, 1), (-8, 3, -1)):
        walls.box(WHITE, x+1.6*s, y, 4, 7.5, 3.75, 3.95)
        glow.box('ecdcb2', x+1.6*s, y, 2.6, 5.5, 3.7, 3.76)


walls, glass, glow = begin()
shops(WEST, (1,))
shops(EAST, (0, 3))
west_offices()
east_offices()
rooftop()
link()
plaza()
finish('tech-seongnam-pangyo', walls, glass, glow)
