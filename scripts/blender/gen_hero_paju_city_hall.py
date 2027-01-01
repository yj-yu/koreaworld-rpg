"""Paju City Hall: old L-shaped main building and the taller new building.

Metres, plan points are (x, z), x east and z south. The frame (u, v) follows the
long wing, with v toward the garden court. Plans follow public map outlines and
the storeys the city's own building guide. The solar arrays, green roof strips,
flat porch in the garden, brown roof, pale window wall and low east wing follow
aerial views. Window patterns, wall details, heights and lighting are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_hwaseong_city_hall import pane
from gen_hero_gimpo_city_hall import cells, wall

BRICK, DEEP, PALE, CREAM, STONE = '96806d', '7c6959', 'cbc5b8', 'e8dfcd', 'a39f96'
GREEN, LIME, STEEL, FRAME, BROWN, PANEL = '4c8a70', '5f9c55', '8c9697', 'c3c8c7', '74594d', '27323f'
C, D = .4947, .8691
BASE, FLOOR, RISE = -7.5, -.8, 3.6
MAIN = FLOOR+3*RISE+.6
NEW = FLOOR+5*RISE+.9


def uv(*pts):
    return [(u*C-v*D, u*D+v*C) for u, v in pts]


def rect(u0, u1, v0, v1):
    return uv((u0, v0), (u1, v0), (u1, v1), (u0, v1))


def strip(k, b, u0, u1, floors, mod=3.3, pier=.55, lit=.24, tone=PALE, depth=.45):
    """Window bands between brick piers, with sills, heads and sashes."""
    n = max(1, round((u1-u0)/mod))
    du = (u1-u0)/n
    cells(k, b, BRICK if tone == PALE else tone, u0, u1, n, floors, FLOOR, RISE, MAIN if floors == 3 else 3.6)
    for f in range(floors):
        lo = FLOOR+f*RISE
        for i in range(n):
            a, w = u0+i*du+pier/2, du-pier
            for j in range(2):
                pane(k, b, a+j*w/2, w/2, lo+.95, lo+2.85, .03, lit)
            b.ledge(k.s, FRAME, a+w/2-.04, .08, lo+.95, lo+2.85, .08)
            for h in (.95, 2.25, 2.78):
                b.panel(k.s, FRAME, a, w, lo+h, lo+h+.07, .07)
            for j in (0, w-.07):
                b.panel(k.s, FRAME, a+j, .07, lo+.95, lo+2.85, .07)
        b.ledge(k.s, tone, u0, u1-u0, lo+.8, lo+.95, .28)
        b.ledge(k.s, tone, u0, u1-u0, lo+2.85, lo+3.1, .28)
    for i in range(n+1):
        b.ledge(k.s, BRICK if tone == PALE else tone, min(max(u0+i*du-pier/2, 0), b.width-pier), pier, BASE, FLOOR+floors*RISE, depth)


def small(k, b, us, floors, tone, w=1.2, h=1.35, top=MAIN):
    cells(k, b, CREAM if tone != PALE else BRICK, 0, b.width, len(us), floors, FLOOR, RISE, top)
    for f in range(floors):
        lo = FLOOR+f*RISE+1.2
        for u in us:
            pane(k, b, u, w, lo, lo+h, .03, .2)
            b.panel(k.s, FRAME, u+w/2-.03, .06, lo, lo+h, .06)
            b.ledge(k.s, tone, u-.1, w+.2, lo-.13, lo, .15)
            b.ledge(k.s, tone, u-.1, w+.2, lo+h, lo+h+.13, .15)


def solar(k, u0, u1, v0, v1, z, rows, along=False):
    """Low steel canopy that carries rows of tilted panels."""
    for u in (u0+.2, (u0+u1)/2, u1-.4):
        for v in (v0+.2, v1-.4):
            k.mass(k.s, STEEL, rect(u, u+.18, v, v+.18), z, z+1.5)
    k.mass(k.s, STEEL, rect(u0, u1, v0, v1), z+1.5, z+1.62)
    step = ((v1-v0) if along else (u1-u0))/rows
    for i in range(rows):
        a = (v0 if along else u0)+i*step
        q = rect(u0+.1, u1-.1, a+.08, a+step-.14) if along else rect(a+.08, a+step-.14, v0+.1, v1-.1)
        low = [(x, -y, z+1.66+(.0 if j in ((2, 3) if along else (1, 2)) else .42)) for j, (x, y) in enumerate(q)]
        k.g.face(PANEL if i % 2 else '2d3a49', low[::-1])
        k.g.face('1d262f', [(x, y, h-.05) for x, y, h in low])
    for i in range(1, 6):
        if along:
            a = u0+i*(u1-u0)/6
            k.mass(k.s, 'aab4b8', rect(a, a+.08, v0, v1), z+1.62, z+1.9)
        else:
            a = v0+i*(v1-v0)/6
            k.mass(k.s, 'aab4b8', rect(u0, u1, a, a+.08), z+1.62, z+1.9)


def main_wing(k):
    plan = uv((-29.2, -1.9), (-29.2, 7.1), (46, 7.1), (46, -11.4), (-5.1, -11.4), (-5.1, -1.9))
    for b in wall(k, plan, BASE, MAIN, BRICK, GREEN, .35):
        if b.width > 60:
            strip(k, b, .4, b.width-.4, 3)
        elif b.width > 20:
            strip(k, b, .4, b.width-.4, 3)
        elif b.width > 7:
            small(k, b, [b.width*f-.6 for f in ((.25, .75) if b.width > 12 else (.5,))], 3, PALE)
        b.ledge(k.s, DEEP, 0, b.width, BASE, FLOOR+.45, .5)
    solar(k, -27.5, -9.5, -.6, 4.2, MAIN, 9)
    solar(k, -1.5, 27, -8.6, 2.4, MAIN, 14)
    solar(k, 28.4, 44.6, -10, 5.6, MAIN, 7)
    # Row of plant along the garden edge.
    for i in range(11):
        u = 1.5+i*2.25
        k.mass(k.s, 'd3d6d2', rect(u, u+1.1, 4.2, 5), MAIN, MAIN+.95+.25*(i % 3 == 0))
    k.mass(k.s, DEEP, rect(-8, -3, -.8, 5.4), MAIN, MAIN+2.4)
    k.mass(k.s, PALE, rect(-8.2, -2.8, -1, 5.6), MAIN+2.4, MAIN+2.6)
    for i in range(6):
        k.mass(k.s, 'dfe1dc', rect(-29+(i % 3)*1.9, -27.7+(i % 3)*1.9, 4.6-(i//3)*6, 5.7-(i//3)*6), MAIN, MAIN+1.2)
    # Stair end with its open terrace on the south.
    k.mass(k.s, PALE, uv((46, -10), (49.8, -10), (50.2, 2.4), (46.7, 3.6), (46, 6.9)), BASE, 3)
    k.mass(k.s, CREAM, uv((49.5, -10), (49.9, -10), (50.3, 2.4), (49.9, 2.5)), 3, 4)
    k.mass(k.s, CREAM, uv((46.5, 3.2), (50.1, 2), (50.3, 2.4), (46.7, 3.6)), 3, 4)
    b = k.edge(*uv((50.2, 2.4), (49.8, -10)))
    for i in range(3):
        pane(k, b, 1.2+i*3.6, 2.2, FLOOR+.6, 1.9, .03, .3)


def porch(k):
    """Entrance block and flat porch in the garden court."""
    for b in k.mass(k.s, PALE, rect(9.5, 20.3, 6.9, 8.9), BASE, MAIN+.5):
        if b.width > 9:
            b.panel(k.s, PALE, 0, b.width, 2.4, 3.6, .02)
            for u in (0, b.width-3.3):
                b.panel(k.s, PALE, u, 3.3, FLOOR-1, 2.4, .02)
            b.panel(k.s, PALE, 0, b.width, MAIN-1, MAIN+.5, .02)
            k.glazing(b, .9, b.width-.9, 3.6, MAIN-1, 5, 4, .3, FRAME, .04)
            b.ledge(k.s, PALE, 0, .7, BASE, MAIN, .35)
            b.ledge(k.s, PALE, b.width-.7, .7, BASE, MAIN, .35)
    k.mass(k.s, 'b4b9b8', rect(9.8, 17.4, 8.9, 15.8), 2.5, 3.2)
    k.mass(k.s, '9aa3a3', rect(10.2, 17, 9, 15.4), 3.2, 3.26)
    for u in (12, 14.4):
        k.mass(k.l, 'f0e4c8', rect(u, u+.8, 11.4, 12.2), 2.44, 2.52)
    for u in (10.3, 16.3):
        k.mass(k.s, PALE, rect(u, u+.6, 14.6, 15.2), BASE, 2.5)
        k.mass(k.s, STONE, rect(u-.12, u+.72, 14.48, 15.32), BASE, FLOOR+.3)
    for i in range(5):
        k.mass(k.s, 'b8b3a8', rect(9.8-i*.34, 17.4+i*.34, 8, 14.4+i*.36), BASE, FLOOR+.1-i*.15)
    d = k.edge(*uv((10.2, 8.94), (17, 8.94)))
    d = d if d.out.x < 0 else k.edge(*uv((17, 8.94), (10.2, 8.94)))
    d.panel(k.g, '35444a', 0, d.width, FLOOR+.1, 2.5, .03)
    for i in range(4):
        d.panel(k.l, 'aaa38e', i*1.7+.08, 1.54, FLOOR+.15, 1.5, .05)
        for a in (i*1.7, i*1.7+.82):
            d.ledge(k.s, FRAME, a, .07, FLOOR+.1, 2.5, .12)
    d.ledge(k.s, FRAME, 0, d.width, 1.5, 1.62, .13)


def north_bar(k):
    plan = uv((-34, 7.1), (-34, 32.6), (-15, 32.4), (-14.8, 7.1))
    for b in wall(k, plan, BASE, MAIN, BRICK, GREEN, .35):
        if b.width > 20:
            strip(k, b, .4, b.width-.4, 3)
        else:
            small(k, b, (b.width*.3-.6, b.width*.7-.6), 3, PALE)
        b.ledge(k.s, DEEP, 0, b.width, BASE, FLOOR+.45, .5)
    solar(k, -31, -20.4, 9.6, 30.4, MAIN, 6)
    # Lime green lean-to roof along the court side, under the panels.
    q = [(x, -z) for x, z in uv((-20, 9), (-16, 9), (-16, 31), (-20, 31))]
    k.s.face(LIME, [(*q[3], MAIN+1.3), (*q[2], MAIN+.5), (*q[1], MAIN+.5), (*q[0], MAIN+1.3)])
    k.mass(k.s, LIME, rect(-20.1, -19.9, 9, 31), MAIN, MAIN+1.3)
    k.mass(k.s, LIME, rect(-16.2, -16, 9, 31), MAIN, MAIN+.5)
    for v in (9, 30.8):
        k.mass(k.s, LIME, rect(-20, -16, v, v+.2), MAIN, MAIN+.5)
    # Stair head that joins the two wings.
    for b in k.mass(k.s, BRICK, rect(-36.4, -24.6, 5.4, 9.4), BASE, MAIN+2.7):
        small(k, b, (b.width/2-.6,), 3, PALE, top=MAIN+2.7)
    k.mass(k.s, GREEN, rect(-36.7, -24.3, 5.1, 9.7), MAIN+2.7, MAIN+2.95)


def new_building(k):
    plan = uv((-31.6, -31.4), (-32, -5.4), (-10, -5), (-9.2, -31.6))
    for b in wall(k, plan, BASE, NEW, CREAM, BROWN, .4):
        inner = b.width-2.4
        cells(k, b, CREAM, 0, b.width, 4, 5, FLOOR, RISE, NEW)
        # Pale wall with paired windows inside thin dark borders.
        for f in range(5):
            lo = FLOOR+f*RISE
            for i in range(4):
                a = 1.6+i*(inner-.8)/4
                w = (inner-.8)/4-1.3
                b.ledge(k.s, '564f4a', a-.16, w+.32, lo+.72, lo+.9, .16)
                b.ledge(k.s, '564f4a', a-.16, w+.32, lo+2.8, lo+2.96, .16)
                for s in (a-.16, a+w):
                    b.ledge(k.s, '564f4a', s, .16, lo+.9, lo+2.8, .16)
                n = 3
                for j in range(n):
                    pane(k, b, a+j*w/n, w/n, lo+.9, lo+2.8, .03, .25)
                    if j:
                        b.panel(k.s, FRAME, a+j*w/n-.04, .08, lo+.9, lo+2.8, .08)
            if f:
                b.panel(k.s, 'cfc5b1', 0, b.width, lo+.12, lo+.24, .03)
        b.ledge(k.s, STONE, 0, b.width, BASE, FLOOR+.5, .15)
        for a in (0, b.width-.6):
            b.ledge(k.s, CREAM, a, .6, FLOOR+.5, NEW-.4, .25)
    k.mass(k.s, '6a5146', rect(-21.2, -20.9, -31, -5.6), NEW+.04, NEW+.16)
    k.mass(k.s, 'c9c4b8', rect(-30.6, -26.6, -11.4, -6.6), NEW, NEW+2.6)
    for i in range(3):
        k.mass(k.s, 'bcc1bf', rect(-15+i*1.8, -13.7+i*1.8, -8, -6.6), NEW, NEW+1.2)
    # East stair block and the pale lift tower toward the old wing.
    for b in wall(k, uv((-26, -36.4), (-13.2, -36.1), (-13.2, -31), (-26, -31)), BASE, NEW-1.4, CREAM, BROWN, .3):
        if b.width > 9:
            small(k, b, (2.4, b.width/2-.6, b.width-3.6), 5, 'cfc5b1', top=None)
    for b in k.mass(k.s, 'e9e5da', rect(-17.6, -10.6, -7, -1.4), BASE, NEW-3.2):
        small(k, b, (b.width/2-.6,), 4, 'cfc5b1', top=NEW-3.2)
    k.mass(k.s, 'd2cec3', rect(-17.9, -10.3, -7.3, -1.1), NEW-3.2, NEW-2.9)
    k.mass(k.s, BROWN, rect(-27, -17.6, -5.4, -1.6), BASE, 7.4)


def low_wing(k):
    """Single storey link behind the long wing, green roofed."""
    for b in wall(k, rect(-9.4, 12.8, -17.4, -11), BASE, 3.6, PALE, GREEN, .3):
        if b.width > 15 and b.out.x > 0:
            strip(k, b, .4, b.width-.4, 1, 3.2, .4, .3, 'cbc5b9', .2)
    for u in (-2, 6):
        k.mass(k.s, 'd3d6d2', rect(u, u+1.3, -13.4, -12.4), 3.6, 4.7)
    k.mass(k.s, 'e4e2da', rect(12.8, 16.2, -15.4, -11.4), BASE, 4.2)


if __name__ == '__main__':
    k = Kit('City hall', 1976, (.76, .6, .38))
    main_wing(k)
    porch(k)
    north_bar(k)
    new_building(k)
    low_wing(k)
    k.save('paju-city-hall')
