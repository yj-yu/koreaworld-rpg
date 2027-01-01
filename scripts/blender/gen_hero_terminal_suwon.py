"""Suwon Bus Terminal, Gyeongsu-daero 270, Gwonseon-dong.

Metres. The front (Blender -Y) faces the avenue in the west, +X runs south,
the boarding bays and the bus yard lie on the east. The 100 by 26.7 m plan is
the map outline. A satellite picture shows one level roof with broad pale rims
in the north, along the whole east side and along the southwest side, a long
grey metal box between them, and a square tower with an open crown that stands
out of the middle of the street front. Yellowish canopy panels cover the bays.
23,192 m2 of floors on the plan give about six storeys above ground. Facade,
heights, bay pitch and plant are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, rect, solid
import tollgate_kit as kit

GRID = [
    [1.65, 1.7, 1.79, 1.85, 2.13, 2.39, 2.23, 1.7, .75, .16, .14, .46, .68, .61, .21],
    [.76, .61, .59, .83, .94, .91, .79, .43, -.05, -.31, -.23, .32, .82, .82, .24],
    [-.12, -.15, .17, .62, .68, .68, .5, 0, -.2, .19, .84, 1.34, 1.42, .95, .09],
    [-.32, -.32, -.12, .45, .68, .55, .05, -.23, -.2, .29, .92, 1.4, 1.09, .34, -.48],
    [-.5, -.32, -.23, .23, .56, .24, -.14, -.3, -.32, .01, .57, .82, .51, -.29, -.94],
]
P = kit.Plaza('terminal-suwon', GRID, [], 2001)
L, W, BASE, EAVE, TOP = 50, 13.35, -2.6, 28.3, 38.2
FLOORS = [6.2, 10.6, 15, 19.3, 23.6, EAVE]
PANEL, WARM, JOINT, DARK, TRIM = 'cdc9bf', 'b7a58f', '8e8b84', '35424a', 'e2e1db'
TINTS = ['4f6875', '5a7583', '466070', '66808c']
wall, glass, glow, rng = P.metal, P.solid, P.glow, P.rng


def plan(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def sides(p):
    return [Bay(a, b) for a, b in zip(p, p[1:]+p[:1])]


def pane(bay, x, w, lo, hi, lit=.18, depth=.05, warm='8f8f80'):
    on = rng.random() < lit
    c = warm if on else rng.choice(TINTS)
    (glow if on else glass).face(c, [bay.at(a, h, depth) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])


def post(bay, color, x, w, lo, hi, depth):
    """Upright bar. Its ends always meet a sill or a head."""
    bay.panel(wall, color, x, w, lo, hi, depth)
    for u, v, p, q in ((x, x, 0, depth), (x+w, x+w, depth, 0)):
        wall.face(color, [bay.at(u, lo, p), bay.at(v, lo, q), bay.at(v, hi, q), bay.at(u, hi, p)])


def ribbon(bay, x, w, lo, hi, module=2.5):
    """Window band set between projecting sill and head, with mullions."""
    n = max(1, round(w/module))
    for i in range(n):
        pane(bay, x+i*w/n, w/n, lo, hi)
    for i in range(1, n):
        post(bay, 'a7adae', x+i*w/n-.05, .1, lo, hi, .16)
    bay.ledge(wall, TRIM, x-.15, w+.3, lo-.2, lo, .34)
    bay.ledge(wall, TRIM, x-.15, w+.3, hi, hi+.16, .34)


def stone(bay, lo, hi, x0=0, x1=None, color=PANEL, module=5, course=2.2):
    x1 = bay.width if x1 is None else x1
    n = max(1, round((hi-lo)/course))
    for i in range(n):
        d = rng.choice((-5, -2, 1, 4))
        c = bytes(v+d for v in bytes.fromhex(color)).hex()
        m = max(1, round((x1-x0)/8))  # short panels, so that none is taken for a hidden one
        for k in range(m):
            bay.panel(wall, c, x0+k*(x1-x0)/m, (x1-x0)/m, lo+i*(hi-lo)/n+.05, lo+(i+1)*(hi-lo)/n, .02)
        bay.panel(wall, JOINT, x0, x1-x0, lo+i*(hi-lo)/n, lo+i*(hi-lo)/n+.05, .02)
    for i in range(1, round((x1-x0)/module)):
        x = x0+i*(x1-x0)/round((x1-x0)/module)
        bay.panel(wall, JOINT, x-.025, .05, lo, hi, .03)


def coping(p, z, h, color=TRIM):
    for bay in sides(p):
        bay.ledge(wall, color, -.25, bay.width+.5, z-.4, z+h, .3)
        q = [bay.at(bay.width, z, -.25), bay.at(0, z, -.25), bay.at(0, z+h, -.25), bay.at(bay.width, z+h, -.25)]
        wall.face(JOINT, q)
        wall.face(color, [bay.at(0, z+h), bay.at(bay.width, z+h), bay.at(bay.width, z+h, -.25), bay.at(0, z+h, -.25)])


def body():
    # Ground floor is set back 3 m behind the street arcade.
    low = plan(-L, L, -W+3, W)
    mid = plan(-L, L, -W, W)
    solid(wall, '8d8b86', low, BASE, FLOORS[0])
    solid(wall, PANEL, mid, FLOORS[0]-.5, EAVE, bottom=True)
    front, south, back, north = sides(mid)
    for bay, zones in [(front, [(3, 29), (53, 97)]), (back, [(4, 37), (45, 86)])]:
        # Stone pieces end where the windows end. The wall behind the bow stays bare.
        for a, b in ([(0, 3), (3, 29), (29, 32), (49, 53), (53, 97), (97, 100)] if bay is front else
                     [(0, 4), (4, 37), (37, 45), (45, 86), (86, 100)]):
            stone(bay, FLOORS[0]-.5, EAVE-.4, a, b)
        for lo, hi in zip(FLOORS, FLOORS[1:]):
            for a, b in zones:
                ribbon(bay, a, b-a, lo+1.15, hi-.75)
    for bay in (south, north):
        for a, b in ((0, 10.6), (10.6, 16.1), (16.1, bay.width)):
            stone(bay, FLOORS[0]-.5, EAVE-.4, a, b)
        for lo, hi in zip(FLOORS, FLOORS[1:]):
            ribbon(bay, 10.6, 5.5, lo+1.15, hi-.75, 1.8)
    # Upright stone piers give the long sides a slow rhythm.
    for bay, us in ((front, (2.4, 29, 53, 68, 83, 96.8)), (back, (3.4, 20, 36.8, 45, 58, 72, 85.8))):
        for u in us:
            bay.ledge(wall, 'dcd9cf', u, .8, FLOORS[0]-.4, EAVE-.4, .5)
    coping(mid, EAVE, .9)


TX0, TX1, TY0, TY1 = -18, -1, -18.6, -1.2


def tower():
    """Square tower over the main entrance. Its crown is an open box."""
    p = plan(TX0, TX1, TY0, TY1)
    solid(wall, TRIM, p, 6.2, TOP-4.2, bottom=True)
    for k, bay in enumerate(sides(p)):
        w = bay.width
        stone(bay, 6.2, TOP-.6, color='dad7cd', module=4.2, course=2.6)
        if k == 0:
            # Tall glass field to the street between two stone edges.
            for f in range(9):
                lo = 7.2+f*2.55
                for i in range(6):
                    pane(bay, 2.5+2*i, 2, lo, lo+2.55, .3, .06)
                bay.ledge(wall, 'a7adae', 2.5, 12, lo-.05, lo+.07, .16)
            for i in range(7):
                post(bay, 'c5cacb', 2.5+2*i-.05, .1, 7.2, 30.1, .22)
            bay.ledge(wall, TRIM, 2, 13, 6.8, 7.2, .4)
            bay.ledge(wall, TRIM, 2, 13, 30.1, 30.5, .4)
        elif k in (1, 3):
            u = 11.7 if k == 1 else 2.2
            for f in range(8):
                pane(bay, u, 1.6 if k == 1 else 1.8, 7.6+f*2.8, 9.7+f*2.8, .4, .06)
        bay.ledge(wall, 'e9e6dc', 0, w, TOP-.6, TOP, .3)
        # Inside of the crown, a deep dark box with a frame of beams.
        t = 1.3
        q = [bay.at(u, h, -t) for u, h in ((w-t, TOP-4.2), (t, TOP-4.2), (t, TOP), (w-t, TOP))]
        wall.face(['8f8a7f', '8f8a7f', 'bdb8ab', 'bdb8ab'], q)
        wall.face('e9e6dc', [bay.at(0, TOP), bay.at(w, TOP), bay.at(w-t, TOP, -t), bay.at(t, TOP, -t)])
    m, n = (TX0+TX1)/2, (TY0+TY1)/2
    wall.face('3c4040', [(*q, TOP-4.15) for q in rect(m, n, 14.3, 14.7)])
    for d in (-3.4, 3.4):
        solid(wall, '6d7678', rect(m+d, n+1, 5, 6), TOP-4.15, TOP-2.4)
        wall.face('2f3638', [(m+d+1.9*cos(k*pi/6), n+1+1.9*sin(k*pi/6), TOP-2.37) for k in range(12)])
        P.tube(wall, '838d8f', (m+d, n+1, TOP-2.4), (m+d, n+1, TOP-1.9), .5, .5, 8)
    # Raised step of the roof around the tower, with a row of small openings.
    step = [(-26, -9.8), (-26, 2), (2.3, 2), (2.3, -9.8)]
    solid(wall, 'd8d4c8', step[::-1], EAVE, EAVE+3.2)
    for bay in (Bay((2.3, 2), (-26, 2)),):
        for i in range(9):
            bay.panel(wall, DARK, 1.2+i*3, 1.1, EAVE+1.3, EAVE+2.4, .03)
        bay.ledge(wall, TRIM, 0, bay.width, EAVE+2.9, EAVE+3.4, .3)
    # Entrance canopy below the tower.
    y = TY0
    solid(wall, TRIM, [(-15, y-3), (-4, y-3), (-3, -W+.4), (-16, -W+.4)], 4.75, 5.15, bottom=True)
    glow.face('f2e6c8', [(-14, y-2, 4.72), (-14.5, y+1, 4.72), (-4.5, y+1, 4.72), (-5, y-2, 4.72)])
    for x in (-13.6, -5.4):
        g = P.ground(x, -14)
        P.tube(wall, 'c9cccb', (x, y-1.6, g-.5), (x, y-1.6, 4.8), .2, .18, 8)
    for x in (TX0+1, TX1-1):
        g = P.ground(x, -14)
        solid(wall, 'cfccc2', rect(x, TY0+1.1, 1.3, 1.3), g-.6, 6.25)
    glow.box('f0e3c2', m, -W-2.4, 8, .4, 6.1, 6.17)


def arcade():
    front = Bay((-L, -W+3), (L, -W+3))
    skip = (32, 49)  # the hall doors below the tower
    for i in range(18):
        x = 12.6+i*4.86
        g = P.ground(x-L+2, -10)
        hall = skip[0]-3 < x < skip[1]-1
        # Shop fronts and doors: transom above, solid sign band without lettering.
        for k in range(3):
            pane(front, x+.12+k*1.54, 1.48, g+(.05 if hall else .55), g+2.7, .8 if hall else .55, .05, '9c9580')
            pane(front, x+.12+k*1.54, 1.48, g+2.82, 4.9, .6, .05, 'a39d88')
            if hall:
                front.ledge(wall, 'c5cacb', x+.12+k*1.54+.68, .07, g+.9, g+1.5, .14)
        front.ledge(wall, 'a7adae', x, 4.86, g+2.68, g+2.84, .15)
        if not hall:
            front.panel(wall, ['6d7f86', '8a7a66', '707a6c', '7d6f6b'][i % 4], x+.1, 4.66, 4.9, 5.6, .12)
            front.ledge(wall, '77746e', x, 4.86, BASE, g+.55, .12)
        post(front, TRIM, x-.08, .16, g-.5, 5.7, .2)
    for i in range(15):
        x = -L+13.5+i*36.2/7*.98
        if x > L-.6:
            break
        g = P.ground(x, -13)
        P.tube(wall, 'c6c3ba', (x, -W+.65, g-.6), (x, -W+.65, 5.75), .42, .42, 12)
        solid(wall, '86827a', rect(x, -W+.65, 1.1, 1.1), g-.6, g+.35)
    for i in range(9):
        x = -34+i*9.4
        glow.box('f0e3c2', x, -W+1.7, 2.2, .3, 5.6, 5.68)


def boarding():
    """Sawtooth kerb with bays 2 to 25, doors, benches and a long canopy over the platforms."""
    back = Bay((L, W), (-L, W))
    n, pitch, x0 = 24, 2.96, -24.5
    y0, y1 = W, W+7.6
    for i in range(n):
        a, b = x0+i*pitch, x0+(i+1)*pitch
        g = min(P.ground(a, 18), P.ground(b, 18))
        top = max(P.ground(a, 17), P.ground(b, 17))+.2
        tooth = [(a, y0), (b, y0), (b, y0+4), (a, y0+5.6)]
        solid(wall, ['a3a49f', '9b9c97'][i % 2], tooth, g-1.4, top)
        P.out(glass, 'cfa93f', [(a+.1, y0+5.3, top+.012), (b-.1, y0+3.75, top+.012), (b-.1, y0+3.45, top+.012), (a+.1, y0+5, top+.012)], (0, 0, 1))
        # Glass doors into the hall, one pair for each bay.
        u = L-b
        for k in range(2):
            pane(back, u+.2+k*1.28, 1.26, top, top+2.35, .75, .06, '9c9580')
        pane(back, u+.2, 2.54, top+2.5, 5, .55, .06, 'a39d88')
        post(back, 'a7adae', u-.1, .2, g-1, 5.5, .22)
        back.ledge(wall, 'a7adae', u+.1, 2.76, top+2.33, top+2.5, .18)
        # Bay panel under the canopy edge, bumper posts and a bench.
        m = (a+b)/2
        wall.box('31568a' if i < 20 else '8a4a35', m, y0+6.6, 1.5, .16, 4.35, 5.05)
        for s in (1, -1):
            P.out(glow, 'e6edf0', [(m-.55, y0+6.6+s*.09, 4.5), (m+.55, y0+6.6+s*.09, 4.5), (m+.55, y0+6.6+s*.09, 4.9), (m-.55, y0+6.6+s*.09, 4.9)], (0, s, 0))
        for k in (.7, pitch-.7):
            P.block('d0a336', a+k, y0+5.1-k*.5-.35, .18, .18, top, top+.85)
        if i % 2:
            P.block('6d7c84', m, y0+1.35, 1.9, .5, top+.32, top+.44)
            P.block('4d565b', m, y0+1.35, 1.6, .12, top, top+.34)
        if i % 3 == 0:
            P.tube(wall, 'd9dad6', (a, y0+3.1, top-.2), (a, y0+3.1, 5.4), .2, .2, 8)
            for d in (-2.4, 4.2):
                P.tube(wall, 'c5cacb', (a, y0+3.1, 4.3), (a, y0+3.1+d, 5.5), .1, .08, 6)
            wall.box('b5bbbc', a, y0+3.9, .25, 7.2, 5.35, 5.62)
    # Canopy of yellowish sheet: framed panels, each tipped a little to the next.
    e0, e1 = x0-.6, x0+n*pitch+.6
    k = 9
    for i in range(k):
        u, v = e0+(e1-e0)*i/k, e0+(e1-e0)*(i+1)/k-.14
        q = [(u, y0+.05, 6.35), (v, y0+.05, 6), (v, y1, 5.75), (u, y1, 6.1)]
        wall.face(('b9ac84', 'c3b78f', 'afa27a')[i % 3], q)
        wall.face('a39a7e', [(x, y, z-.12) for x, y, z in q][::-1])
        for f in (1/3, 2/3):
            a, b = u+(v-u)*f, u+(v-u)*f+.1
            z = 6.35-.35*f
            wall.face('8c8a7c', [(a, y0+.05, z+.03), (b, y0+.05, z+.03), (b, y1, z-.22), (a, y1, z-.22)])
        wall.box('dcdcd4', u, (y0+y1)/2, .16, y1-y0, 5.72, 6.42)
        P.out(wall, 'dcdcd4', [(u, y1, 5.7), (v+.14, y1, 5.4), (v+.14, y1, 5.8), (u, y1, 6.15)], (0, 1, 0))
        glow.box('f2ead2', (u+v)/2, y0+4.6, 2.6, .26, 5.55, 5.63)
    wall.box('dcdcd4', e1, (y0+y1)/2, .16, y1-y0, 5.6, 6.1)
    # Pale wing wall in the northeast that screens the yard from the street.
    solid(wall, 'dcd8cb', [(-L, W-.05), (-L+.9, W-.05), (-L+.9, W+6), (-L, W+6)], BASE, 11)


def roof():
    z = EAVE
    wall.face('7c7a68', [(*p, z+.1) for p in plan(-L+.3, L-.3, -W+.3, W-.3)])
    for x, y, w, d in ((-34, 0, 12, 9), (12, 5, 30, 5), (36, 5, 20, 4)):
        wall.face('87856f', [(*p, z+.13) for p in rect(x, y, w, d)])
    # Broad pale rims: north end, whole east side with three grooves, southwest side.
    rims = [plan(-L+.2, -L+8.6, -W+.2, W-.2), plan(-L+8.6, L-.2, W-5.4, W-.2), plan(4.5, L-2.5, -W+.2, -W+5), plan(L-2.5, L-.2, -W+.2, W-5.4)]
    for r in rims:
        solid(wall, 'dfdacb', r, z, z+1.5)
    for k in range(3):
        y = W-4.2+1.3*k
        wall.face('b3ad9d', [(*p, z+1.52) for p in plan(-L+8.6, L-.4, y, y+.16)])
    for x in range(-40, 50, 8):
        wall.face('c3bdad', [(*p, z+1.53) for p in plan(x, x+.1, W-5.3, W-.3)])
    # Two long dark slots behind the north rim.
    for y in (-3.6, 4):
        solid(wall, 'c9c4b6', rect(-L+9.9, y, 2.4, 7), z, z+1.3)
        wall.face('2f3333', [(*p, z+1.33) for p in rect(-L+9.9, y, 1.7, 6.4)])
    # Long grey metal box, lapped sheet every four metres.
    box = plan(4, L-2.8, -6, .9)
    solid(wall, 'aab0b2', box, z, z+2.8)
    for i in range(1, 11):
        x = 4+(L-6.8)*i/11
        wall.face('92999c', [(*p, z+2.82) for p in plan(x-.06, x+.06, -5.9, .8)])
    side = sides(box)
    for bay in (side[0], side[2]):
        for i in range(10):
            bay.panel(wall, '7d8689', 1.4+i*4.3, 2.6, z+.7, z+2, .03)
    # Plant in the north court and by the south end.
    for x, y, w, d, h, c in ((-36, -4.5, 5, 4, 2.6, '5b6466'), (-32, 1.5, 6, 3.4, 2.2, 'c9ccc6'), (-36, 5.5, 3, 2.4, 1.6, '8e9698'), (L-5.6, 3.6, 3.2, 3, 2.4, 'e1ddd0')):
        wall.box(c, x, y, w, d, z+.2, z+h)
        wall.box('454d4f', x, y, w*.6, d*.6, z+h, z+h+.05)
    for i in range(5):
        wall.box('9aa1a2', -22+i*9, 6.2, .5, .5, z, z+1.1)


def name():
    # Place name in plain strokes on the crown of the tower.
    kit.JAMO.update(t=[(0, 1, 1, 1), (0, .5, .92, .5), (0, 1, 0, 0), (0, 0, 1, 0)],
                    m=[(0, 1, 1, 1), (0, 0, 1, 0), (0, 0, 0, 1), (1, 0, 1, 1)])
    kit.SYLLABLES.update(teo=([('t', 0, .1, .58, .95)], [(.9, 0, .9, 1), (.64, .55, .9, .55)]),
                         mi=([('m', 0, .15, .58, .9)], [(.88, 0, .88, 1)]),
                         neol=([('n', 0, .52, .56, 1), ('r', .16, 0, .9, .34)], [(.9, .42, .9, 1), (.6, .72, .9, .72)]))
    P.name(['su', 'won', 'teo', 'mi', 'neol'], TY0-.42, -1, 32, 2.5, '2f5a92', x=(TX0+TX1)/2)


if __name__ == '__main__':
    body()
    tower()
    arcade()
    boarding()
    roof()
    name()
    P.export()
