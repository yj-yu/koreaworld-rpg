"""Jungmisan Observatory, a small private star house on a forest slope.

Metres, front toward -Y (southeast in the world). The ground drops about 4.5 m
from the left front corner to the right rear one, so a lower room opens there.
Outline from the map. One large dome in a round tower at the right end, the
pale flat roof and the row of white piers on its front half follow a look at
a satellite picture. Storeys, facing, windows and the landing are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_forest_kit import (Bay, bar, block, courses, fence, finish, finishes,
                                 planks, rng, sides, tint, tube, window)

BASE, FLOOR, UPPER, ROOF = -3.6, 2.5, 5.7, 8.9
TOWER = 12, .2, 4.2
CREAM, SHADE, WOOD, STEEL = 'd6d1c4', 'a9a497', '86613f', '4a5054'
wall, glass, glow = finishes((.8, .5, .28), 'Stucco, timber and dome')


def dome(x, y, z, r, turn, drum):
    """Metal half sphere of riveted gores with an open slit and two shutters."""
    ring = [(x+r*1.02*cos(2*pi*i/24), y+r*1.02*sin(2*pi*i/24)) for i in range(24)]
    for i in range(24):
        bay = Bay(ring[i], ring[(i+1) % 24])
        bay.panel(wall, tint(CREAM, .02), 0, bay.width, z-drum, z)
        bay.panel(wall, STEEL, 0, bay.width, z-.05, z+.16, .1)
        wall.face('8c9296', [bay.at(0, z+.16, .1), bay.at(bay.width, z+.16, .1), bay.at(bay.width, z+.16, -.1), bay.at(0, z+.16, -.1)])
    rows, cols, z = 6, 24, z+.16

    def p(a, t, k=1.0):
        return (x+r*k*cos(t)*cos(a), y+r*k*cos(t)*sin(a), z+r*k*sin(t))
    for i in range(cols):
        a, b = turn+2*pi*(i+.5)/cols, turn+2*pi*(i+1.5)/cols
        for j in range(rows):
            s, t = pi/2*j/rows, pi/2*(j+1)/rows
            tone = tint('c9ced1' if i % 2 else 'bfc5c9', .025)
            quad = [p(a, s), p(b, s), p(b, t), p(a, t)]
            wall.face(tone, quad if j < rows-1 else quad[:3])
        # Folded seam of each gore.
        for j in range(rows-1):
            s, t = pi/2*j/rows, pi/2*(j+1)/rows
            wall.face('989fa3', [p(a-.012, s, 1.012), p(a+.012, s, 1.012), p(a+.014, t, 1.012), p(a-.014, t, 1.012)])
    # Slit from the rim to just past the top, between two raised shutters.
    c, s = cos(turn), sin(turn)

    def q(u, t, k):
        d, h = r*k*cos(t), r*k*sin(t)
        return (x+c*d-s*u, y+s*d+c*u, z+h)
    w = r*.17
    ts = [.12+(1.78-.12)*k/9 for k in range(10)]
    for t0, t1 in zip(ts, ts[1:]):
        wall.face('20262b', [q(-w, t0, 1.02), q(w, t0, 1.02), q(w, t1, 1.02), q(-w, t1, 1.02)])
        for side in (-1, 1):
            i, o = side*w, side*(w*2.1)
            lo, hi = sorted((i, o))
            wall.face('d9dddf', [q(lo, t0, 1.05), q(hi, t0, 1.05), q(hi, t1, 1.05), q(lo, t1, 1.05)])
            for u, flip in ((lo, -1), (hi, 1)):
                f = [q(u, t0, .99), q(u, t1, .99), q(u, t1, 1.05), q(u, t0, 1.05)]
                wall.face('8d9498', f if flip < 0 else f[::-1])
    # End of the telescope tube in the slit.
    a = q(0, .72, .8), q(0, .72, 1.03)
    bar(wall, 'e4e4df', a, r*.16, r*.16)


def body():
    x0, x1, y0, y1 = -10.2, 10.2, -4.8, 4.8
    block(wall, CREAM, x0, x1, y0, y1, BASE, ROOF)
    faces = sides(x0, x1, y0, y1)
    for bay in faces:
        courses(wall, '8f897d', bay, 0, bay.width, BASE, FLOOR-.15, .5, 1.1, .05, .1)
        bay.ledge(wall, SHADE, 0, bay.width, FLOOR-.15, FLOOR, .12)
        bay.ledge(wall, SHADE, 0, bay.width, UPPER-.25, UPPER-.05, .08)
        bay.ledge(wall, STEEL, -.1, bay.width+.2, ROOF-.3, ROOF+.06, .3)
    front, right, back, left = faces
    # Vertical larch boards beside the entrance and round the upper corner.
    for bay, a, b, lo, hi in [(front, 5.1, 9.3, FLOOR, ROOF-.3), (right, 0, 2.4, UPPER, ROOF-.3), (front, 17.6, 20.4, UPPER, ROOF-.3)]:
        n = round((b-a)/.24)
        for i in range(n):
            bay.panel(wall, tint(WOOD, .1), a+(b-a)*i/n+.012, (b-a)/n-.024, lo, hi, .07)
    for x, lit in ((1, 0), (3.1, 1), (10.2, 1), (12.6, 0), (15, 1)):
        window(wall, glow if lit else glass, front, x, 1.6, FLOOR+.95, FLOOR+2.5, sill=SHADE)
    for x, lit in ((1, 1), (3.1, 0), (9.9, 0), (12.3, 1), (14.7, 0)):
        window(wall, glow if lit else glass, front, x, 1.7, UPPER+.85, UPPER+2.45, sill=SHADE)
    window(wall, glow, front, 5.8, 2.8, UPPER+.2, UPPER+2.5, 'a08a66', parts=3, out=.14)
    for bay, xs in ((back, (1.2, 4.4, 7.6, 12, 15.2, 18)), (left, (1.5, 5.8))):
        for x in xs:
            window(wall, glow if rng.random() < .25 else glass, bay, x, 1.3, UPPER+.95, UPPER+2.3, sill=SHADE)
            if bay is back:
                window(wall, glass, bay, x, 1.3, FLOOR+1.1, FLOOR+2.4, sill=SHADE)
    # Lower lecture room at the right end, where the slope falls away.
    window(wall, glow, right, 1.2, 4.2, .1, 2.15, 'a08a66', parts=4, out=.12)
    right.panel(wall, STEEL, 6.3, 1.5, -1.1, 1.3, .1)
    for x in (1.4, 5.3):
        window(wall, glass, right, x, 2.2, FLOOR+.8, FLOOR+2.5, parts=3, sill=SHADE)
    window(wall, glow, right, 4.4, 3.6, UPPER+.5, UPPER+2.5, parts=4, sill=SHADE)
    # Door under a thin steel hood on two posts.
    front.panel(wall, STEEL, 6.1, 2.3, FLOOR, FLOOR+2.5, .1)
    for i in range(2):
        front.panel(glow, 'a98f64', 6.2+1.1*i, 1, FLOOR+.1, FLOOR+2.4, .13)
        front.panel(wall, 'c9cccd', 7.12+.16*i, .05, FLOOR+.8, FLOOR+1.6, .17)
    block(wall, STEEL, -5.3, -.7, -7.2, -4.8, FLOOR+2.75, FLOOR+2.93, True)
    for x in (-5.1, -.9):
        wall.box(STEEL, x, -7, .1, .1, BASE, FLOOR+2.75)
    glow.box('f1ddaf', -3, -5.6, 1.1, .16, FLOOR+2.69, FLOOR+2.76)


def roof():
    e = ROOF+.12
    wall.face('d3d5d0', [(-10.1, -4.7, e), (10.1, -4.7, e), (10.1, 4.7, e), (-10.1, 4.7, e)])
    for x in (-6, -2, 2, 6):
        wall.face('bfc2bd', [(x, -1.9, e+.01), (x+.07, -1.9, e+.01), (x+.07, 4.5, e+.01), (x, 4.5, e+.01)])
    # Pale parapet on all sides.
    for x0, x1, y0, y1 in ((-10.4, 10.4, 4.6, 4.9), (-10.4, 10.4, -4.9, -4.6), (-10.4, -10.1, -4.6, 4.6)):
        block(wall, 'e2e2da', x0, x1, y0, y1, ROOF-.1, ROOF+.95)
    # Observing deck along the front with five white piers for telescopes.
    planks(wall, '6d675d', -6.4, 7.2, -4.5, -2, e+.05, .4, .05)
    for i, x in enumerate((-5.9, -3.1, -.3, 2.5, 5.3)):
        wall.box('eceae2', x, -3.2, .5, 1.9, e, e+1.5)
        wall.box('c9c9c2', x, -3.2, .62, 2.02, e+1.5, e+1.58)
        if i in (1, 3):
            tube(wall, '9b9d9c', [(x+1.4, -3.2, e), (x+1.4, -3.2, e+1)], [(.15, .15), (.12, .12)], 8)
            bar(wall, 'e6e5df', [(x+1.75, -2.9, e+1.05), (x+.95, -3.6, e+1.6)], .22, .22)
    # Round tower and the one large dome at the right end.
    x, y, r = TOWER
    ring = [(x+r*cos(2*pi*i/24), y+r*sin(2*pi*i/24)) for i in range(24)]
    for z0, z1, c, k in ((BASE-1.5, FLOOR-.15, '8f897d', 1.045), (FLOOR-.15, FLOOR, SHADE, 1.055), (UPPER-.25, UPPER-.05, SHADE, 1.04)):
        for i in range(24):
            a, b = [(x+(p[0]-x)*k, y+(p[1]-y)*k) for p in (ring[i], ring[(i+1) % 24])]
            Bay(a, b).panel(wall, tint(c, .03), 0, Bay(a, b).width, z0, z1)
    dome(x, y, ROOF+.9, r, -2.2, ROOF+.9-BASE)
    for i in (14, 16, 19, 21, 23, 2):
        bay = Bay(*[(x+(p[0]-x)*1.025, y+(p[1]-y)*1.025) for p in (ring[i], ring[(i+1) % 24])])
        window(wall, glow if i == 21 else glass, bay, bay.width/2-.4, .8, UPPER+.7, UPPER+2.3, sill=SHADE)
    wall.box('b7bcbe', -9.6, 4, .1, .1, ROOF, ROOF+3.2)


def landing():
    # Small timber landing in front of the door.
    z = FLOOR-.05
    planks(wall, '8f7355', -6, .2, -7.6, -4.8, z, .36, .16)
    for x in (-5.8, 0):
        wall.box('5f4a37', x, -7.4, .2, .2, BASE, z-.16)
    fence(wall, [(-4.6, -7.6, z), (.2, -7.6, z), (.2, -4.85, z)], 1.1, 1.8, WOOD)
    # The path arrives from the uphill side at the left.
    for i in range(5):
        block(wall, tint('8b857a'), -6.45-.42*i, -6-.42*i, -7.5, -5.6, BASE+2, z+.02-.13*i)

body()
roof()
landing()
finish('astro-yangpyeong-jungmisan', wall, glass, glow)
