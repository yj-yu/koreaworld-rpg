"""Incheon toll plaza on the Gyeongin Expressway, Seoun-dong and Samsan-dong.

A narrow flat roof, 118 m by 12.6 m, over 11 lanes each way. Its length, pale
sheet with one joint down the middle, the 25 m name board over the median and
the two 20 m edge boards follow satellite pictures. The raking twin columns,
heights, edge colours and lane equipment are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tollgate_kit import DARK, STEEL, Plaza

GRID = [
    [-.3, -.63, -.81, -.31, -.04, -.25, -.66, -.72, -.75, -1.15, -1.1, -.59, -.24, -.23, -.25],
    [-.28, -.02, .36, .72, .91, .75, .32, .05, -.37, -1.02, -1.57, -1.64, -1.25, -.83, -.59],
    [-.6, -.04, .59, .69, .72, .68, .54, 0, -.74, -1.41, -2.14, -2.83, -2.91, -2.27, -1.67],
    [-1.33, -1.15, -.34, .4, .68, .4, -.37, -1.05, -1.67, -2.33, -2.93, -3.36, -3.44, -2.88, -2.34],
    [-1.31, -1.42, -1.43, -.88, -.54, -.78, -1.44, -2.11, -2.85, -3.56, -3.75, -3.57, -3.41, -2.84, -2.26],
]
ROADS = [(-54.7, 8.2), (-8.7, 21.8), (11.5, 25.4), (59.6, 8.4)]
WEST, EAST, D, THICK = -59, 59, 6.3, 1.55
P = Plaza('toll-incheon-main', GRID, ROADS, 1991)


def under(x):
    return P.level(x, 6.7, 40)


def roof():
    n = 24
    xs = [WEST+(EAST-WEST)*i/n for i in range(n+1)]

    def section(x):
        z = under(x)
        return [(D, z+.3), (D, z+THICK), (0, z+THICK+.22), (-D, z+THICK), (-D, z+.3), (-D, z), (-D+.55, z), (-D+.55, z+.85), (D-.55, z+.85), (D-.55, z), (D, z)]
    P.loft(xs, section, ['e4e7e6', 'c3c8c5', 'c9cdc9', 'e4e7e6', '35679a', '8d979b', '8d979b', '868f93', '8d979b', '8d979b', '35679a'])
    # Dark joint down the middle, eaves gutters and the sheet laps.
    for y, c, h in ((0, '59636a', .3), (D-.16, 'aab2b3', .16), (-D+.16, 'aab2b3', .16)):
        P.loft(xs, lambda x: [(y+.11, under(x)+THICK-.1), (y+.11, under(x)+THICK+h), (y-.11, under(x)+THICK+h), (y-.11, under(x)+THICK-.1)], [c]*4)
    for i in range(1, 2*n):
        x = WEST+(EAST-WEST)*i/(2*n)
        for u, v, p, q in ((-D+.3, -.12, .01, .22), (.12, D-.3, .22, .01)):
            P.out(P.metal, 'adb4b3', [(x-.05, u, under(x)+THICK+p+.04), (x+.05, u, under(x)+THICK+p+.04), (x+.05, v, under(x)+THICK+q+.04), (x-.05, v, under(x)+THICK+q+.04)], (0, 0, 1))
    for i, x in enumerate(xs):
        z = under(x)
        if 0 < i < n:
            P.metal.box('b9c0c2', x, 0, .2, 2*D-1.1, z+.2, z+.86)
        if i < n:
            v = xs[i+1]
            for y in (-3, 3):
                P.glow.box('f1ebd6', (x+v)/2, y, 1.7, .36, z+.62, z+.8)
            for y in (-3.9, 0, 3.9):
                P.metal.box('c2c9ca', (x+v)/2, y, v-x+.02, .13, z+.3, z+.46)
        # Vertical joints of the edge sheet.
        for s in (1, -1):
            P.metal.box('b4bcbd', x, s*(D+.01), .07, .05, z+.34, z+THICK-.05)


def boards():
    """Name board over the median and a low plain board above each arriving side."""
    x0, x1, y, n = -12.3, 12.5, -2.2, 10
    base = max(under(x) for x in (x0, 0, x1))+THICK
    top = base+4.6
    for i in range(n+1):
        x = x0+(x1-x0)*i/n
        P.metal.box(STEEL, x, y, .18, .18, under(x)+THICK, top)
        if i % 2 == 0:
            for s in (1, -1):
                P.tube(P.metal, STEEL, (x, y+s*2.1, under(x)+THICK+.15), (x, y+s*.1, top-.8), .07, .07, 4)
    P.metal.box('46525b', (x0+x1)/2, y, x1-x0+.5, .28, base+.5, top)
    P.metal.box('cfd5d6', (x0+x1)/2, y, x1-x0+.9, .62, top, top+.2)
    P.metal.box('cfd5d6', (x0+x1)/2, y, x1-x0+.9, .5, base+.32, base+.5)
    for s in (1, -1):
        for i in range(1, n):
            P.metal.box('5b6870', x0+(x1-x0)*i/n, y+s*.16, .08, .05, base+.5, top)
        P.name(['in', 'cheon'], y+s*.42, s, base+.95, 3.2, 'eef1ee', x=(x0+x1)/2, weight=.14)
    for a, b, side in ((28.5, 48.5, -1), (-44.5, -24.5, 1)):
        y, n = side*(D-.9), 6
        for i in range(n+1):
            x = a+(b-a)*i/n
            P.metal.box(STEEL, x, y-side*.14, .1, .1, under(x)+THICK, under(x)+THICK+1.9)
            P.tube(P.metal, STEEL, (x, y-side*1.6, under(x)+THICK+.15), (x, y-side*.15, under(x)+THICK+1.6), .05, .05, 4)
        P.loft([a+(b-a)*i/n for i in range(n+1)], lambda x: [(y+.08, under(x)+THICK+.4), (y+.08, under(x)+THICK+1.95), (y-.08, under(x)+THICK+1.95), (y-.08, under(x)+THICK+.4)],
               ['dfe4e4' if side > 0 else '8d989d', 'c8cfd1', '8d989d' if side > 0 else 'dfe4e4', 'c8cfd1'])


def columns(islands):
    # Two raking legs per column line, joined under the eaves.
    for want in (-57, -47, -34, -21, 26, 38, 47, 54):
        x, w = min(islands, key=lambda i: abs(i[0]-want))
        for s in (1, -1):
            g, z = P.ground(x, s*3), under(x)
            P.block('90979a', x, s*3, min(1.2, 1.8*w), 1.5, g-.5, g+1)
            P.tube(P.metal, 'e1e5e5', (x, s*2.9, g+.9), (x, s*5.6, z+.3), .4, .27, 8)
            P.tube(P.metal, 'c5cccd', (x, s*3.6, z-1.9), (x, 0, z+.45), .17, .14, 6)
        yield x


def lanes(islands, posts):
    xs = [x for x, _ in islands]
    for k, (x, w) in enumerate(islands):
        P.island(x, w, 14)
        if w > .7:
            P.booth(x, 0 if x in posts else (-1.4, 1.4)[k % 2], 'c9ccc8', '2f6496', k % 5 != 3, 1.4, 2.4)
            P.ticket_machine(x, (4.6, -4.6)[k % 2])
        P.gate(x, 9.2, w > .7 and x > 0)
        P.gate(x, -9.2, w > .7 and x < 0)
    stops = [((a+b)/2, ('cash', 'cash', 'hipass', 'cash')[i % 4]) for i, (a, b) in enumerate(zip(xs, xs[1:])) if b-a < 7.2]
    # The two middle roadways overlap on the map, so their panels keep one rhythm.
    stops += [(-17.2+i*4.55, 'hipass') for i in range(10)]+[(c+d, 'hipass') for c in (-54.7, 59.6) for d in (-1.9, 1.9)]
    for x, kind in stops:
        if not WEST+1.2 < x < EAST-1.2:
            continue
        for s in (1, -1):
            P.sign(x, s*(D-.55), s, under(x)+.2, kind, 2.5)


if __name__ == '__main__':
    spots = P.islands(WEST, EAST, 5.4)
    P.apron(WEST-1, EAST+1, 22)
    roof()
    posts = set(columns(spots))
    lanes(spots, posts)
    boards()
    P.export()
