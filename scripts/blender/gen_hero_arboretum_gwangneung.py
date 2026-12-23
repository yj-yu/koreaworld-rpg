"""National Forest Museum in the Korea National Arboretum, Gwangneung forest.

Metres, front toward -Y (southeast in the world, see ry of the placement).
The plan with its open court follows the mapped outline, the connected hipped
roofs, flat roofed parts and the front stair follow the satellite picture. Two
storeys over a basement, granite facing and the carved mountain and water
relief on the front come from published descriptions. The relief here is a
plain abstract pattern. Heights, bays and window forms are estimates.
"""
from math import sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_forest_kit import Bay, bar, block, courses, finish, finishes, flight, rng, sides, tint, window

FLOOR, BASE, STEP, EAVE, RIDGE = 2.6, -3.5, 4.3, 11.4, 15.6
GRANITE, DARK, PALE, ROOF = 'bcb5a8', '918b80', 'cdc7ba', '68706c'
stone, glass, glow = finishes((.75, .58, .36), 'Granite and roof metal')


def roof(x0, x1, y0, y1, a, b, over=1.3, seam=1.5, thick=.32):
    """Hipped roof between a common eave and a given ridge a to b (y or x runs up)."""
    x0, x1, y0, y1 = x0-over, x1+over, y0-over, y1+over
    p = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    long_x = a[1] == b[1]
    ends = [(a, b), (b, b), (b, a), (a, a)] if long_x else [(a, a), (a, b), (b, b), (b, a)]
    for (p0, p1), (c, d) in zip(zip(p, p[1:]+p[:1]), ends):
        bay = Bay(p0, p1)
        w = bay.width
        pts = [(*p0, EAVE), (*p1, EAVE), (*d, RIDGE), (*c, RIDGE)]
        stone.face(tint(ROOF, .03), pts if c != d else pts[:3])
        bay.panel(stone, '4a4f4d', 0, w, EAVE-thick, EAVE, .01)
        along = lambda q: (q[0]-p0[0])*bay.u.x+(q[1]-p0[1])*bay.u.y
        run = -((c[0]-p0[0])*bay.out.x+(c[1]-p0[1])*bay.out.y)
        lo, hi = along(c), along(d)
        for i in range(1, max(2, round(w/seam))):
            u = w*i/max(2, round(w/seam))
            t = min(1, u/lo if lo > 0 else 1, (w-u)/(w-hi) if hi < w else 1)
            foot, head = bay.at(u, EAVE+.05), bay.at(u, EAVE+.05+(RIDGE-EAVE)*t, -run*t)
            left = lambda q: (q[0]-bay.u.x*.04, q[1]-bay.u.y*.04, q[2])
            right = lambda q: (q[0]+bay.u.x*.04, q[1]+bay.u.y*.04, q[2])
            stone.face('626a67', [left(foot), right(foot), right(head), left(head)])
    stone.face('a39c8f', [(*q, EAVE-thick) for q in reversed(p)])
    bar(stone, '59605d', [(*a, RIDGE-.05), (*b, RIDGE-.05)], .4, .22)


def storeys(bay, x0, x1, module=3.3, lit=.18):
    """Granite piers with tall window slots on both floors."""
    n = max(1, round((x1-x0)/module))
    w = (x1-x0)/n
    for f in range(2):
        z = FLOOR+f*STEP
        for i in range(n):
            u = x0+i*w
            window(stone, glow if rng.random() < lit else glass, bay, u+.75, w-1.5, z+.85, z+3.45,
                   rng.choice(['50626a', '5b6f78', '45565e']), rail=z+2.7)
            bay.panel(stone, DARK, u+.65, w-1.3, z+3.6, z+STEP-.15, .04)
    for i in range(n+1):
        u = min(max(x0, x0+i*w-.32), x1-.64)
        bay.ledge(stone, tint(PALE, .03), u, .64, BASE, EAVE-.3, .28)


def body(x0, x1, y0, y1, faces, a, b):
    block(stone, GRANITE, x0, x1, y0, y1, BASE, EAVE-.1)
    for k, bay in enumerate(sides(x0, x1, y0, y1)):
        if k not in faces:
            continue
        courses(stone, DARK, bay, 0, bay.width, BASE, FLOOR, 1.2, 2.4)
        bay.ledge(stone, PALE, 0, bay.width, FLOOR-.22, FLOOR, .16)
        bay.ledge(stone, PALE, 0, bay.width, EAVE-.95, EAVE-.4, .34)
        spans = faces[k] if isinstance(faces, dict) and faces[k] else [(1, bay.width-1)]
        for u0, u1 in spans:
            storeys(bay, u0, u1)
    roof(x0, x1, y0, y1, a, b)


def relief():
    """Windowless front block with a carved wall: ridges above, ripples below."""
    x0, x1, y0, y1 = -29.1, -4.5, -35.5, -12
    block(stone, GRANITE, x0, x1, y0, y1, BASE, EAVE-.1)
    faces = sides(x0, x1, y0, y1)
    for bay in (faces[0], faces[1], faces[3]):
        courses(stone, DARK, bay, 0, bay.width, BASE, FLOOR, 1.2, 2.4)
        courses(stone, GRANITE, bay, 0, bay.width, FLOOR, EAVE-.95, .92, 2.1)
        bay.ledge(stone, PALE, 0, bay.width, FLOOR-.22, FLOOR, .16)
        bay.ledge(stone, PALE, 0, bay.width, EAVE-.95, EAVE-.4, .34)
    front = faces[0]
    a, b, lo, hi = 1.6, 23, FLOOR+.7, EAVE-1.4
    front.ledge(stone, PALE, a-.4, b-a+.8, lo-.35, lo, .3)
    front.ledge(stone, PALE, a-.4, b-a+.8, hi, hi+.35, .3)
    front.panel(stone, 'a59d8f', a, b-a, lo, hi, .05)
    # Rows of rounded peaks, each row in front of the one above it.
    for row, (z, high, width) in enumerate([(4.1, 2.1, 4.28), (2.7, 1.9, 3.06), (1.5, 1.5, 3.57)]):
        n = round((b-a)/width)
        for i in range(n):
            u, d = a+i*width, .08+.05*row
            grow = high*(.8+.2*sin(2.3*i+row))
            crest = [(0, 0), (1, 0), (.97, .35), (.8, .78), (.62, .97), (.5, 1), (.38, .97), (.2, .78), (.03, .35)]
            for scale, tone, up in ((1, '8a8274', 0), (.82, 'c3bbac', .025), (.56, '978f81', .05), (.42, 'bab2a3', .075)):
                stone.face(tint(tone, .04), [front.at(u+width*(.5+(p-.5)*scale), lo+z+q*grow*scale-.6, d+up)
                                             for p, q in crest])
    for r in range(4):
        pts = [(a+(b-a)*i/30, lo+.12+.22*r+.07*sin(i*1.1+r)) for i in range(31)]
        for (u, z), (v, t) in zip(pts, pts[1:]):
            stone.face('c9c2b4' if r % 2 else '8a8274', [front.at(u, z, .24), front.at(v, t, .24),
                                                         front.at(v, t+.13, .24), front.at(u, z+.13, .24)])
    roof(x0, x1, y0, -17.5, (-18.65, -21), (-18.65, -19.5))


def entrance():
    # Glazed hall in the front wall, reached over a paved deck and a wide stair.
    x = 17.5
    front = Bay((-4.5, -30), (28.3, -30))
    for i in range(6):
        u = x+4.5-6.3+i*2.1
        pane = glow if i % 5 else glass
        pane.face(['b59a6d']*2+['4c5a60']*2, [front.at(a, z, .06) for a, z in
                  [(u, FLOOR), (u+2.1, FLOOR), (u+2.1, EAVE-1.1), (u, EAVE-1.1)]])
        front.panel(stone, '55534e', u-.05, .1, FLOOR, EAVE-1, .16)
        for z in (FLOOR+2.6, FLOOR+4.2, FLOOR+6.2):
            front.panel(stone, '55534e', u, 2.1, z, z+.1, .15)
    for s in (-1, 1):
        front.ledge(stone, PALE, x+4.5+6.7*s-.55, 1.1, BASE, EAVE-.95, .7)
    block(stone, PALE, x-3.2, x+3.2, -31.9, -30, FLOOR+2.95, FLOOR+3.25, True)
    glow.box('f2dfb0', x, -31, 4, .3, FLOOR+2.9, FLOOR+2.96)
    for s in (-1, 1):
        stone.box('3d3b37', x+s*1.1, -30.2, 2.1, .3, FLOOR, FLOOR+2.6)
        glow.box('b9a47c', x+s*1.1, -30.38, 1.8, .08, FLOOR+.1, FLOOR+2.45)
    block(stone, 'b9b4a8', x-5.7, x+5.7, -36, -30, BASE, FLOOR)
    for k in range(1, 5):
        stone.box('9c978b', x, -30-1.2*k, 11.4, .06, FLOOR-.02, FLOOR+.012)
    end = flight(stone, 'b3ac9f', x, -36, 11.4, FLOOR, .6, .42, BASE, .16)
    for s in (-1, 1):
        block(stone, GRANITE, x+s*6.1-.4, x+s*6.1+.4, end, -30, BASE, FLOOR+.7)
        block(stone, PALE, x+s*6.1-.5, x+s*6.1+.5, end-.1, -30, FLOOR+.7, FLOOR+.85)
        glow.box('ecd7a4', x+s*6.1, end+.6, .4, .4, FLOOR+.85, FLOOR+1.5)


def flat(x0, x1, y0, y1, lo, hi, edge=.7):
    """Low part with a pale flat roof behind a kerb."""
    block(stone, GRANITE, x0, x1, y0, y1, lo, hi)
    stone.face('cfd0ca', [(x0, y0, hi+.02), (x1, y0, hi+.02), (x1, y1, hi+.02), (x0, y1, hi+.02)])
    for bay in sides(x0, x1, y0, y1):
        bay.ledge(stone, 'dcdcd6', -.12, bay.width+.24, hi-.3, hi+edge, .12)
        q = Bay(bay.at(bay.width, 0, -.3)[:2], bay.at(0, 0, -.3)[:2])
        q.panel(stone, 'b9bab4', 0, q.width, hi, hi+edge, 0)
        stone.face('dcdcd6', [bay.at(0, hi+edge), bay.at(bay.width, hi+edge), bay.at(bay.width, hi+edge, -.3), bay.at(0, hi+edge, -.3)])


def court():
    # The court is open to the northeast between the two wings.
    stone.face('9a958a', [(-8.7, -9, 1.2), (28, -9, 1.2), (28, 10, 1.2), (-8.7, 10, 1.2)])
    block(stone, '7a7468', -2, 6, -3, 3, 1, 1.65)
    glass.face('5b6f52', [(-1.7, -2.7, 1.68), (5.7, -2.7, 1.68), (5.7, 2.7, 1.68), (-1.7, 2.7, 1.68)])


court()
RN, RS = 19.9, -19.5
body(-29.8, 31.5, 10.2, 29.6, {0: [(21.6, 40)], 1: [(12, 18.5)], 2: [(1.5, 42)], 3: [(1, 18.4)]}, (-20.1, RN), (22.6, RN))
body(11.5, 36.2, -4.4, 21.4, {0: [(1, 24)], 1: [(1, 25)], 2: [(1, 5)], 3: [(.8, 14)]}, (22.6, 8.5), (22.6, RN))
body(-28.6, 28.3, -30, -9, {0: [(24.8, 38.2), (53.4, 56)], 1: [(1, 20)], 2: [(1, 36)]}, (-18.65, RS), (17.8, RS))
body(-28.6, -8.7, -20, 4.2, {1: [(12, 23.4)], 2: [(1, 6)], 3: [(1, 23)]}, (-18.65, RS+.5), (-18.65, -6.2))
relief()
entrance()
# Flat roofed link between the two west gables.
flat(-22.7, -10, 4, 11, BASE, 9.6)
for bay in sides(-22.7, -10, 4, 11):
    if bay.width < 8:
        window(stone, glass, bay, 1.4, bay.width-2.8, 3.4, 6, parts=4)
        window(stone, glass, bay, 1.4, bay.width-2.8, 7, 9, parts=4)
# Flat plant deck cut into the north slope, with the stair tower behind it.
flat(7.6, 20.8, 22.2, 28.8, EAVE-1, EAVE+2.7)
flat(13.9, 18.9, 28.8, 34.2, BASE, EAVE+2.9)
window(stone, glass, Bay((18.9, 29.6), (18.9, 33.6)), 1, 1.6, 4, 9.5, parts=1, rail=6.6)
for a, y, w in ((10, 25.4, 2.4), (13.4, 25.8, 2.4), (16.6, 25.4, 1.8)):
    stone.box('a9aeac', a, y, w, 1.5, EAVE+2.75, EAVE+3.9)
    stone.box('4f5658', a, y, w-.6, 1, EAVE+3.9, EAVE+3.93)
# Small vent turrets on the north ridge slope and pipes on the others.
for a in (-17.6, 1.2):
    stone.box('7d8480', a, 22.6, 2.4, 2.2, EAVE+1.5, EAVE+4.1)
    stone.box('8f9692', a, 22.6, 2.8, 2.6, EAVE+4.1, EAVE+4.3)
for a, y in ((-21.4, -5.5), (-21.4, -15.7), (-21.4, -24.2), (-17, 17.4), (8.6, 17.5)):
    stone.box('525957', a, y, .5, .5, EAVE+1.5, EAVE+3.9)
# Low store beside the front wing and the small hut at the west corner.
flat(28.3, 34, -18.5, -6.5, BASE, 3.6, .4)
flat(-32.6, -29.1, -27.7, -22.6, BASE, 5.2, .3)
finish('arboretum-gwangneung', stone, glass, glow)
