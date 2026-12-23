"""Art Center White Block beside the reed pond in Heyri. Metres, pond side toward -Y.

White galleries hang in a three-storey glass box. The roof plan, its green
floor, the sunk terrace and the two white boxes on the south side follow the
satellite picture. The one hollow glass wall is set between those boxes.
Storey heights, bays, doors and the northwest box are estimates.
"""
from math import pi, sin

from gyeonggi_places_kit import Bay, Random, begin, edges, fin, finish, quad, rail, rect, shade, shelf, solid

BASE, F1, F2, TOP = -3, 4.3, 8.1, 11.9
# West, east, north wall, south walls (left and right), terrace, hollow wall.
XW, XE, YN, YL, YS, YT, X1, X2 = -13.7, 14.4, 13.4, -9.8, -8.4, 3, -1, 4.6
GREEN = '4f8469'
WHITE, SEAM, STEEL, CLEAR = 'e9ebea', 'cfd3d3', 'dfe3e3', '5c727b'
MIST = ['d3dddf', 'c9d6da', 'dbe3e4', 'c2d1d6']
rng = Random(2011)


def gallery(plan, lo, hi):
    """Solid box in honeycomb panels with fine joints and a dark shadow gap."""
    solid(walls, WHITE, plan, lo, hi, bottom=True)
    for bay in edges(plan):
        n = max(1, round(bay.width/1.5))
        for i in range(1, n):
            quad(walls, SEAM, bay, i*bay.width/n-.015, .03, lo, hi, .012)
        m = round((hi-lo)/3)
        for i in range(1, m):
            quad(walls, SEAM, bay, 0, bay.width, lo+i*(hi-lo)/m-.015, lo+i*(hi-lo)/m+.015, .012)
        quad(walls, shade(WHITE, .7), bay, 0, bay.width, lo, lo+.1, .014)


def misty(bay, x0, x1, lo, hi, base):
    """Two stacked panes per storey, whiter toward the top."""
    n = max(1, round((x1-x0)/1.55))
    w = (x1-x0)/n
    cut = lo+(hi-lo)*.55
    for i in range(n):
        c, x = rng.choice(MIST), x0+i*w
        half = shade(c, .86)
        warm = base and rng.random() < .75
        quad(glow if warm else glass, ['9c8a6b' if warm else CLEAR]*2+[half]*2, bay, x, w, lo, cut, .04)
        quad(glass, [half]*2+[c]*2, bay, x, w, cut, hi, .04)
        fin(walls, STEEL, bay, x-.04, .08, lo, hi, .16, .04)
    fin(walls, STEEL, bay, x1-.08, .08, lo, hi, .16, .04)
    quad(walls, STEEL, bay, x0, x1-x0, cut-.03, cut+.03, .1)


def body():
    # The green north and east wings share one level roof. The southwest part
    # is a roof terrace sunk behind its white walls.
    arc = [(X2-(X2-X1)*i/8, YS+2.6*sin(pi*i/8)) for i in range(9)]
    solid(walls, 'b9bbb8', rect((XW+XE)/2, (YS+YN)/2, XE-XW, YN-YS), BASE, .12)
    solid(walls, 'b9bbb8', [(XW, YL), (X1, YL), (X1, YS), (XW, YS)], BASE, .12)
    plan = [(XW, YL), (X1, YL)]+arc[::-1]+[(XE, YS), (XE, YN), (XW, YN)]
    for bay in edges(plan):
        for f, (lo, hi) in enumerate([(.12, F1), (F1, F2), (F2, TOP)]):
            misty(bay, 0, bay.width, lo+.05, hi-.38, f == 0)
            shelf(walls, WHITE, bay, 0, bay.width, hi-.38, hi+(.05 if f < 2 else -.02), .2)
    roof = [(X1, YS), (XE, YS), (XE, YN), (XW, YN), (XW, YT), (X1, YT)]
    walls.face(GREEN, [(*p, TOP) for p in roof])
    # Soffit over the hollow entrance wall.
    walls.face('d5d8d6', [(*p, TOP-.4) for p in arc])
    rim(roof, TOP, .62, .55, GREEN)
    # Terrace with a wooden deck, reached from the top gallery.
    floor = TOP-2.3
    walls.face('a59d8e', [(XW, YL, floor), (X1, YL, floor), (X1, YT, floor), (XW, YT, floor)])
    walls.box('7d5f4c', -5.8, -3, 9, 9.4, floor, floor+.08)
    for i in range(14):
        walls.box('6d5141', -5.8, -7.6+.7*i, 9, .04, floor+.07, floor+.09)
    walls.box('a98a63', -11.6, -2.6, 1.6, 7.6, floor, floor+.45)
    for a, b in (((X1, YT), (XW, YT)), ((X1, YL), (X1, YT))):
        bay = Bay(a, b)
        quad(walls, 'c8cccb', bay, 0, bay.width, floor, TOP, .01)
        for k in range(4):
            quad(glass, rng.choice(MIST), bay, .6+k*bay.width/4, bay.width/4-.5, floor+.1, TOP-.4, .03)
    for x0, x1, y0, y1 in ((XW, XW+.5, YL, YT), (XW, X1, YL, YL+.5)):
        walls.box(WHITE, (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0, floor, TOP+.62)
    # Three solid galleries: southwest, hanging southeast, northwest.
    gallery([(XW-.35, YL-.35), (X1, YL-.35), (X1, YL+.1), (XW+.1, YL+.1), (XW+.1, -1), (XW-.35, -1)], .75, TOP+.64)
    gallery([(X2, YS-.6), (XE+.4, YS-.6), (XE+.4, -1.4), (XE-.1, -1.4), (XE-.1, YS+.1), (X2, YS+.1)], F1+.1, TOP+.64)
    walls.box('dfe2e1', (X2+XE)/2, YS-.25, XE-X2, .7, F1, F1+.12)
    for x in (X1, X2):
        walls.box(WHITE, x, YS-.02, .4, .5, BASE, TOP+.6)
    gallery([(XW-.35, 4.5), (XW+.1, 4.5), (XW+.1, YN-.1), (-3, YN-.1), (-3, YN+.35), (XW-.35, YN+.35)], F1+.1, TOP+.64)
    # Slim posts under the hanging gallery.
    for i in range(4):
        x = 8.2+1.7*i
        walls.box('eef0ee', x, YS-.35, .16, .16, -.1, F1+.12)
    # Doors in the hollow wall between the galleries, and on the street side.
    es = edges(arc[::-1])
    for k in (3, 4):
        bay = es[k]
        quad(walls, '49433d', bay, .02, bay.width-.04, .12, 2.75, .2)
        quad(glow, 'c9b58d', bay, .1, bay.width-.2, .2, 2.6, .22)
        quad(walls, 'dcdcd8', bay, bay.width*(.8 if k == 3 else .15), .05, .9, 1.7, .26)
    north = Bay((XE, YN), (XW, YN))
    quad(walls, '49433d', north, 9.4, 2.9, .12, 2.75, .17)
    for u in (9.5, 10.9):
        quad(glow, 'c9b58d', north, u, 1.3, .2, 2.6, .19)
    walls.box('c9cdcb', XE-10.85, YN+.9, 4.2, 1.8, 3.1, 3.3)


def rim(plan, z, h, t, floor):
    """White parapet of even width around the roof outline."""
    n, inner = len(plan), []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = plan[i-1], plan[i], plan[(i+1) % n]
        l1, l2 = ((bx-ax)**2+(by-ay)**2)**.5, ((cx-bx)**2+(cy-by)**2)**.5
        inner.append((bx-t*((by-ay)/l1+(cy-by)/l2), by+t*((bx-ax)/l1+(cx-bx)/l2)))
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = plan[i], plan[j], inner[j], inner[i]
        walls.face(WHITE, [(*a, z-.4), (*b, z-.4), (*b, z+h), (*a, z+h)])
        walls.face('f0f1ef', [(*a, z+h), (*b, z+h), (*c, z+h), (*d, z+h)])
        walls.face('bfc4c2', [(*d, z+h), (*c, z+h), (*c, z), (*d, z)])


def corner_stair():
    """The glazed fire stair in the northeast corner shows its flights."""
    bay = Bay((XE, YN-5.8), (XE, YN))
    n = 11
    for f, (lo, hi) in enumerate([(.12, F1), (F1, F2), (F2, TOP)]):
        for i in range(n):
            x = .4+i*.44 if f % 2 == 0 else bay.width-.84-i*.44
            z = lo+(hi-lo)*i/n
            quad(walls, 'f1f1ee', bay, x, .44, z, z+.3, .07)


def pond_terrace():
    # Concrete apron in front of the hanging gallery, deck in front of the doors.
    walls.box('b4aea2', 10.6, YS-2.4, 9.4, 4.8, BASE, .04)
    for i in range(1, 6):
        walls.box('98938a', 5.9+1.57*i, YS-2.4, .04, 4.8, .03, .05)
    walls.box('75695d', 2.4, YS-2.4, 7, 4.8, BASE, .05)
    for i in range(1, 9):
        walls.box('655a50', 2.4, YS-.53*i, 7, .04, .04, .06)
    for k in range(5):
        walls.box('a5a29a' if k % 2 else '98958d', 5.5, YS-4.95-.32*k, 5, .34, BASE, -.12-.17*k)
    edge = Bay((-1, YS-4.7), (15.2, YS-4.7))
    for x0, x1 in ((0, 3.9), (9.2, 16.2)):
        rail(walls, edge, x0, x1, .05, 0, bars=4, step=1.9)
    for x, y in ((7.8, 2.9), (11, 2.6), (13.6, 3.2)):
        walls.box('d9dad6', x, YS-y, .9, .9, .72, .78)
        walls.box('55595b', x, YS-y, .09, .09, .04, .72)
        for s in (-1, 1):
            walls.box('8c6f52', x+.9*s, YS-y, .46, .46, .44, .5)
            walls.box('8c6f52', x+1.11*s, YS-y, .05, .46, .5, .92)
            for t in (-.18, .18):
                walls.box('55595b', x+.9*s, YS-y+t, .4, .04, .04, .44)
    # Low wall along the path from the west.
    solid(walls, 'c4c2ba', [(-11.2, -13.2), (-1.4, -11.3), (-1.4, -11), (-11.2, -12.9)], BASE, .55)


def rooftop():
    z = TOP
    for i in range(3):                      # long service pipes on low feet
        walls.box('c9d2cc', 3, 8+1.25*i, 8.4, .14, z+.18, z+.32)
        for k in range(4):
            walls.box('8f9a95', -.6+2.4*k, 8+1.25*i, .3, .3, z, z+.2)
    for x, y in ((8.4, 10.4), (10.6, 10.2), (9.2, 8)):
        walls.box('c3c8c6', x, y, 1.7, 1, z+.15, z+1.25)
        walls.box('4f5658', x, y, 1.2, .7, z+1.25, z+1.28)
    for x, y in ((3, -1), (8, 3), (-8, 9)):
        walls.box('9aa5a0', x, y, .5, .5, z, z+.5)


walls, glass, glow = begin()
body()
corner_stair()
pond_terrace()
rooftop()
finish('art-paju-heyri', walls, glass, glow)
