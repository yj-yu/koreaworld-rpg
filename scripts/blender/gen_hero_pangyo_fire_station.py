"""Pangyo 119 Safety Center. Metres, street side toward -Y (placed facing north).

A three-storey station on the map outline of 38.5 by 18.5 m. The satellite
picture shows a white roof with a thick panelled parapet that steps back at
the east end, a stair house and tank room near the rear, a louvred shed on the
west side and the marked engine exit in front of the western half. Facade,
bay count and heights are estimates.
"""
from gyeonggi_places_kit import (Bay, Random, begin, cap, edges, fin, finish, glazing, quad, rail, rect, shade,
                                 shelf, solid, tree)

W, D, BASE, F1, F2, TOP, TOWER = 38.4, 18.4, -3, 4.9, 8.6, 12.3, 15.4
BRICK, PANEL, RED, FRAME, CONC = 'a8775c', 'd6d5cf', 'b23a2c', '454b4e', 'a7a6a0'
TINTS = ['56707c', '627d89', '4d6571', '6c8791']
rng = Random(119)
SPLIT = 26.6
OFF = W-SPLIT   # the engine hall is the western part


def window(bay, x, w, lo, hi, lit=.22, parts=2):
    m = glow if rng.random() < lit else glass
    quad(walls, FRAME, bay, x-.07, w+.14, lo-.07, hi+.07, .02)
    quad(m, ['a08c66' if m is glow else '43565f']*2+[rng.choice(TINTS)]*2, bay, x, w, lo, hi, .04)
    for i in range(1, parts):
        quad(walls, FRAME, bay, x+w*i/parts-.03, .06, lo, hi, .06)
    shelf(walls, CONC, bay, x-.1, w+.2, lo-.2, lo-.07, .12)


def street():
    y = -D/2
    bay = Bay((-W/2+OFF, y), (W/2+OFF, y))
    # Engine hall. Doors sit back between piers under a deep lintel.
    n, w = 5, SPLIT/5
    deep = -.9
    quad(walls, '7d7c76', bay, 0, SPLIT, BASE, .03)
    walls.face('8b8a84', [bay.at(0, .03, 0), bay.at(SPLIT, .03, 0), bay.at(SPLIT, .03, deep), bay.at(0, .03, deep)])
    for i in range(n):
        x = i*w
        a, b = x+.42, x+w-.42
        up = i == 1
        # One door stands open and shows the lit hall.
        quad(walls, FRAME, bay, a, b-a, .03, 4.2, deep)
        if up:
            for x0, x1 in ((a, a+.3), (b-.3, b)):
                quad(walls, RED, bay, x0, x1-x0, .03, 4.2, deep+.05)
            quad(glow, ['8d8168']*2+['cbbd98']*2, bay, a+.3, b-a-.6, .05, 3.7, deep+.03)
            quad(walls, RED, bay, a+.3, b-a-.6, 3.7, 4.2, deep+.05)
            truck(bay.at((a+b)/2, 0, deep)[0], y+.15)
        else:
            for k in range(7):
                z = .05+k*.59
                view = k in (2, 3, 4)
                quad(walls, RED if k % 2 else shade(RED, .93), bay, a+.05, b-a-.1, z, z+.57, deep+.05)
                if view:
                    for j in range(4):
                        u = (b-a-.5)/4
                        m = glow if (i+j) % 3 == 0 else glass
                        quad(m, 'a3916c' if m is glow else '536a75', bay, a+.25+j*u+.06, u-.12, z+.07, z+.5, deep+.07)
        walls.face(CONC, [bay.at(a, .03, 0), bay.at(a, .03, deep), bay.at(a, 4.2, deep), bay.at(a, 4.2, 0)])
        walls.face(CONC, [bay.at(b, .03, deep), bay.at(b, .03, 0), bay.at(b, 4.2, 0), bay.at(b, 4.2, deep)])
        walls.face('6b6a66', [bay.at(a, 4.2, deep), bay.at(b, 4.2, deep), bay.at(b, 4.2, 0), bay.at(a, 4.2, 0)])
        glow.box('f1e2b9', (a+b)/2-W/2+OFF, y+.45, .9, .2, 4.12, 4.19)
        # Yellow and black guards on the piers.
        for s in (x, x+w-.42):
            quad(walls, PANEL, bay, s, .42, .03, 4.2, 0)
            for j in range(4):
                quad(walls, 'd8b13a' if j % 2 else '2f3233', bay, s+.02, .38, .05+.28*j, .33+.28*j, .015)
    quad(walls, PANEL, bay, 0, SPLIT, 4.2, F1+.35)
    shelf(walls, RED, bay, 0, SPLIT, F1-.05, F1+.35, .5)
    # Numerals for the emergency call number.
    x = 11.1
    for d in '119':
        strokes = [(.5, 0, .25, 1.5)] if d == '1' else [(.71, 0, .24, 1.5), (0, 0, .71, .22), (0, .7, .71, .22), (0, 1.28, .71, .22), (0, .92, .24, .36)]
        for a, b, c, e in strokes:
            quad(walls, 'f1efe8', bay, x+a, c, 5.55+b, 5.55+b+e, .16)
        x += 1.45
    # Office floors over the hall: brick with paired windows.
    for f, (lo, hi) in enumerate(((F1+.35, F2), (F2, TOP))):
        quad(walls, BRICK, bay, 0, SPLIT, lo, hi, 0)
        for i in range(10):
            u = SPLIT/10
            if f == 0 and 4 <= i <= 5:
                continue
            window(bay, i*u+.42, u-.84, lo+(.75 if f == 0 else 1), hi-.65)
        quad(walls, shade(BRICK, .8), bay, 0, SPLIT, hi-.3, hi-.12, .02)
    # Entrance end: pale panels, tall stair glazing and a canopy.
    hall, bay = bay, Bay((-W/2-SPLIT, y), (W/2-SPLIT, y))
    quad(walls, CONC, bay, SPLIT, W-SPLIT, BASE, .1, .4)
    quad(walls, PANEL, bay, SPLIT, W-SPLIT, .1, TOP+.6, .4)
    walls.face(PANEL, [bay.at(SPLIT, BASE, 0), bay.at(SPLIT, BASE, .4), bay.at(SPLIT, TOP+.6, .4), bay.at(SPLIT, TOP+.6, 0)][::-1])
    walls.face(PANEL, [bay.at(W, BASE, .4), bay.at(W, BASE, 0), bay.at(W, TOP+.6, 0), bay.at(W, TOP+.6, .4)][::1])
    for z in (2.4, 4.7, 7, 9.3, 11.6):
        quad(walls, shade(PANEL, .8), bay, SPLIT, W-SPLIT, z-.015, z+.015, .412)
    for i in range(1, 6):
        quad(walls, shade(PANEL, .8), bay, SPLIT+i*2, .03, .1, TOP+.6, .412)
    front = Bay((-W/2, y-.4), (-W/2+OFF, y-.4))
    quad(walls, FRAME, front, .9, 3.4, 3.7, 11.8, .02)
    for k in range(5):
        z = 3.8+1.6*k
        for j in (0, 1):
            m = glow if (k+j) % 4 == 0 else glass
            quad(m, 'a89570' if m is glow else rng.choice(TINTS), front, 1+1.65*j, 1.55, z, z+1.5, .04)
    for lo, hi in ((5.8, 7.9), (9.5, 11.4)):
        window(front, 5.7, 5, lo, hi, .4, 3)
    quad(walls, FRAME, front, .9, 4.4, .1, 2.95, .03)
    for j in range(4):
        quad(glow, 'bba87e', front, 1+1.07*j, 1, .18, 2.85, .05)
    window(front, 6.6, 4, .95, 2.75, .9, 3)
    walls.box(RED, -W/2+3.1, y-1.5, 5.6, 2.4, 3.1, 3.4)
    glow.box('f1e2b9', -W/2+3.1, y-1.6, 3.4, .3, 3.05, 3.11)
    walls.box(CONC, -W/2+3.1, y-1.7, 5.6, 2.7, BASE, .1)
    # Red beacons above two piers.
    for x in (2*w, 3*w):
        p = hall.at(x, 0, .3)
        glow.box('c65a42', p[0], p[1], .3, .3, F1+.35, F1+.65)


def truck(x, y):
    """Nose of a plain fire engine inside the open bay."""
    walls.box(RED, x, y+.35, 2.4, .5, .75, 1.9)
    walls.box('e9e7e0', x, y+.35, 2.4, .5, 1.9, 2.05)
    walls.box(RED, x, y+.4, 2.4, .5, 2.05, 3)
    glass.box('394a52', x, y+.12, 2.1, .06, 2.1, 2.85)
    walls.box('2d3132', x, y+.3, 2.44, .56, .4, .75)
    for s in (-1, 1):
        walls.box('222526', x+s*.95, y+.4, .35, .5, .03, .9)
        glow.box('efe6cb', x+s*.9, y+.08, .32, .06, 1, 1.25)
    glow.box('5d7fae', x, y+.4, 1.5, .3, 3, 3.18)


def other_sides():
    plan = rect(0, 0, W, D)
    for k, bay in enumerate(edges(plan)):
        if k == 0:
            continue
        w = bay.width
        quad(walls, CONC, bay, 0, w, BASE, .5, .03)
        quad(walls, BRICK, bay, 0, w, .5, TOP+.02)
        for z in (F1, F2):
            quad(walls, shade(BRICK, .8), bay, 0, w, z-.09, z+.09, .02)
        n = round(w/3.2)
        for f, z in enumerate((0, F1, F2)):
            for i in range(n):
                if f == 0 and k == 2 and i in (3, 8):
                    quad(walls, FRAME, bay, i*w/n+.7, 1.5, .05, 2.4, .04)
                    shelf(walls, CONC, bay, i*w/n+.4, 2.1, 2.6, 2.75, .9)
                else:
                    window(bay, i*w/n+.65, w/n-1.3, z+(1.6 if f == 0 else 1), z+(3.2 if f == 0 else 2.8), .15)
        for x in (.25, w-.4):
            quad(walls, '8e9290', bay, x, .12, .3, TOP, .1)
    # Louvred shed along the west side.
    for y in (1.5, 6.4, 11.3):
        for x in (W/2+.5, W/2+4.9):
            walls.box('6d6258', x, y, .16, .16, BASE, 2.9)
    walls.box('5f564d', W/2+2.7, 6.4, 4.8, .14, 2.75, 2.9)
    for i in range(16):
        walls.box('8a7a69' if i % 2 else '7b6c5d', W/2+2.7, 1.1+.71*i, 5, .5, 2.9, 3.04)


def roof():
    plan = rect(0, 0, W, D)
    cap(walls, plan, TOP, 'd5d7d5', .6, PANEL)
    # Thick panelled parapet. The east part of the street side steps back.
    e, h = 1.25, TOP+1.15
    white, seam = 'e4e4df', 'b4b5b0'
    runs = [(-W/2+OFF+2.6, W/2, -D/2, -D/2+e), (-W/2, -W/2+OFF+2.6, -D/2+1.7, -D/2+1.7+e*.7), (-W/2, -W/2+e, -D/2+1.7, D/2),
            (W/2-e, W/2, -D/2, D/2), (-1.6, W/2, D/2-e, D/2), (-W/2, -5.4, D/2-e*.5, D/2)]
    for x0, x1, y0, y1 in runs:
        walls.box(white, (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0, TOP, h)
        along = x1-x0 > y1-y0
        n = round((x1-x0 if along else y1-y0)/1.2)
        for k in range(1, n):
            if along:
                walls.box(seam, x0+(x1-x0)*k/n, (y0+y1)/2, .06, y1-y0+.03, TOP+.62, h+.015)
            else:
                walls.box(seam, (x0+x1)/2, y0+(y1-y0)*k/n, x1-x0+.03, .06, TOP+.62, h+.015)
    # Stair house in two steps and the tank room.
    walls.box('c9ccca', .8, 1, 4.6, 5, TOP, TOP+2.2)
    walls.box('5d6466', .8, 1, 4.2, 4.6, TOP+2.2, TOP+2.26)
    walls.box(white, .8, 6.1, 4.2, 5.2, TOP, TOWER-.25)
    walls.box(PANEL, .8, 6.1, 4.5, 5.5, TOWER-.25, TOWER)
    walls.box('dcdedb', 8.2, 4.6, 5.8, 4.8, TOP, TOP+2.3)
    walls.box('a9adab', 8.2, 1.6, 5.8, 1.2, TOP, TOP+1.2)
    for x, y in ((-1.5, .4), (3.1, .4)):
        walls.box(FRAME, x, y, .06, 1, TOP+.05, TOP+2)
    for i in range(5):
        walls.box('9da2a0', -3.6-1.5*(i % 3), 3.4+1.6*(i//3), .9, .8, TOP, TOP+1.1)
        walls.box('4b5254', -3.6-1.5*(i % 3), 3.4+1.6*(i//3), .6, .5, TOP+1.1, TOP+1.13)


def forecourt():
    y = -D/2
    walls.box('8f908b', -W/2+OFF+SPLIT/2, y-2.4, SPLIT, 4.8, BASE, .02)
    for i in range(6):
        walls.box('d2b354', -W/2+OFF+i*SPLIT/5, y-2.4, .12, 4.6, .01, .035)
    for x in (-16, -14.5, -13):
        walls.box('d6d8d6', x, y-4.4, .1, .1, BASE, 8.5)
    walls.box('8b867b', -14.5, y-4.4, 5, 1.2, BASE, .35)
    walls.box('667a49', -14.5, y-4.4, 4.6, .8, .35, .6)


walls, glass, glow = begin()
other_sides()
street()
roof()
forecourt()
finish('pangyo-fire-station', walls, glass, glow)
