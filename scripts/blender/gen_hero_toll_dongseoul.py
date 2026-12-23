"""Dongseoul toll plaza on the Jungbu Expressway, Hasangok-dong, Hanam.

The widest plaza of the four: one unbroken blue sheet roof, 182 m by 20 m, over
some 34 lanes, about 15 of them shut since the fast lanes opened. Length,
colour, joints, the long sign frame, the roof walks and the camera frames over
the fast lanes follow satellite pictures. The terrain data falls 27 m along the
roof, so the roof line is eased down with it. Heights, truss, columns, booths
and lane signs are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tollgate_kit import DARK, STEEL, Plaza

GRID = [
    [17.06, 15.46, 15.12, 14.42, 13.47, 13.07, 12.67, 11.69, 10.31, 8.72, 6.62, 4.42, 2.33, .35, -1.74, -3.34, -4.98, -6.43, -7.35, -8.5, -8.96, -9.91, -11.21],
    [17.49, 16.31, 15.54, 14.3, 13.18, 12.27, 11.55, 10.37, 8.44, 6.52, 4.38, 2.25, .23, -1.29, -2.67, -3.87, -5.09, -6.46, -7.87, -8.71, -9.44, -10.49, -11.46],
    [17.3, 16.09, 14.9, 13.87, 13.22, 12.24, 10.94, 8.88, 6.48, 4.24, 2.01, 0, -1.63, -2.96, -3.65, -4.63, -5.84, -7.69, -8.64, -9.79, -10.44, -11.07, -11.68],
    [16.41, 15.23, 14.18, 13.27, 12.52, 11.41, 9.76, 7.36, 4.95, 2.56, .17, -1.59, -2.72, -3.55, -4.2, -5.29, -6.11, -7.52, -8.75, -10.03, -10.85, -11.46, -12.26],
    [15.06, 13.81, 12.84, 11.82, 10.54, 9.21, 7.6, 5.64, 3.41, 1.34, -.72, -2.19, -3.02, -3.51, -4.37, -5.21, -6.15, -7.21, -8.35, -10.05, -11.44, -12.17, -13.03],
]
ROADS = [(-65.9, 6), (33.4, 18.6), (51.3, 15), (79.2, 6)]
WEST, EAST, DEPTH, THICK = -84, 98, 10, 1.5
P = Plaza('toll-dongseoul', GRID, ROADS, 1987)
BLUE = ['7793b3', '7d99b8', '7390b1', '809bb9']


def deck(x):
    """One unbroken roof line, eased over the slope of the terrain."""
    return P.level(x, 6.7, 34)


def canopy():
    # A single long sheet-metal roof. Two dark joints split it into three strips.
    d, t, n = DEPTH, THICK, 34
    xs = [WEST+(EAST-WEST)*i/n for i in range(n+1)]

    def section(x):
        h = deck(x)
        return [(d, h+.45), (d, h+t), (d/3, h+t+.3), (-d/3, h+t+.3), (-d, h+t), (-d, h+.45),
                (-d, h), (-d+.9, h), (-d+.9, h+.75), (d-.9, h+.75), (d-.9, h), (d, h)]
    P.loft(xs, section, ['dde2e4', BLUE[0], BLUE[1], BLUE[2], 'dde2e4', '4f7199', '8d979b', '8d979b', '767f83', '8d979b', '8d979b', '4f7199'])
    for y in (-d+.12, -d/3, d/3, d-.12):
        P.loft(xs, lambda x: [(y+.13, deck(x)+t-.1), (y+.13, deck(x)+t+.42), (y-.13, deck(x)+t+.42), (y-.13, deck(x)+t-.1)], ['4d6580']*4)
    cross = lambda c, x, w, k: [P.out(P.metal, c, [(x-w, u, deck(x-w)+t+p+k), (x+w, u, deck(x+w)+t+p+k), (x+w, v, deck(x+w)+t+q+k), (x-w, v, deck(x-w)+t+q+k)], (0, 0, 1))
                                for u, v, p, q in ((-d+.3, -d/3-.2, .01, .29), (-d/3+.2, d/3-.2, .3, .3), (d/3+.2, d-.3, .29, .01))]
    for i in range(1, n):
        cross('6a86a6', xs[i], .09, .05)
    # Weathered expansion joints, seen as reddish bands from above.
    for x in (-53, -24, 38, 82):
        for k in range(5):
            cross(('96879a', '8d8ba3')[k % 2], x-2+k, .22, .07)
    # Truss members below the roof, chords along both column lines, lamps.
    for x in xs[1:-1]:
        P.metal.box('b9c0c2', x, 0, .22, 2*d-2, deck(x)+.12, deck(x)+.8)
    for y in (-5.2, 5.2):
        P.loft(xs[1:-1], lambda x: [(y+.1, deck(x)+.05), (y+.1, deck(x)+.35), (y-.1, deck(x)+.35), (y-.1, deck(x)+.05)], ['c8cdce']*4)
        for u, v in zip(xs, xs[1:]):
            m = (u+v)/2
            P.glow.box('f3ecd6', m, y*.52, 1.6, .4, deck(m)+.5, deck(m)+.72)
    # Green glazed strip at the east end.
    q = [(EAST-3, -d+.3), (EAST-.1, -d+.3), (EAST-.1, d-.3), (EAST-3, d-.3)]
    P.metal.face('6f9a90', [(x, y, deck(x)+t+.42) for x, y in q])
    # Low plain boards above the lanes of arriving traffic.
    edge_board(-66, -34, 1)
    edge_board(47, 78, -1)


def edge_board(x0, x1, side, n=8):
    y = side*(DEPTH-1.7)
    for i in range(n):
        u, v = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
        zu, zv = deck(u)+THICK, deck(v)+THICK
        for f, c in ((side, 'dfe4e4'), (-side, '8d989d')):
            P.out(P.metal, c, [(u, y+f*.07, zu+.45), (v, y+f*.07, zv+.45), (v, y+f*.07, zv+2.1), (u, y+f*.07, zu+2.1)], (0, f, 0))
        P.out(P.metal, 'c8cfd1', [(u, y-.07, zu+2.1), (v, y-.07, zv+2.1), (v, y+.07, zv+2.1), (u, y+.07, zu+2.1)], (0, 0, 1))
        P.metal.box(STEEL, u, y-side*.14, .12, .12, zu, zu+2.1)
        P.tube(P.metal, STEEL, (u, y-side*1.9, zu+.2), (u, y-side*.15, zu+1.7), .05, .05, 4)


def board():
    """Long sign frame on the roof, 47 m by about 5 m, with the place name in the middle."""
    x0, x1, y, n = -21, 26, -1.6, 16
    xs = [x0+(x1-x0)*i/n for i in range(n+1)]
    lift = max(deck(x)-deck(x0)-(deck(x1)-deck(x0))*(x-x0)/(x1-x0) for x in xs)
    foot = lambda x: deck(x0)+(deck(x1)-deck(x0))*(x-x0)/(x1-x0)+lift+THICK+.3
    bar = lambda c, d, lo, hi: P.loft([x0-.3, x1+.3], lambda x: [(y+d, foot(x)+lo), (y+d, foot(x)+hi), (y-d, foot(x)+hi), (y-d, foot(x)+lo)], [c]*4)
    bar('5a6d7e', .15, .4, 4.7)
    bar('d3d8da', .35, 4.7, 4.92)
    bar('d3d8da', .3, .2, .4)
    for i, x in enumerate(xs):
        P.metal.box(STEEL, x, y, .2, .2, deck(x)+THICK, foot(x)+.4)
        if i % 2 == 0:
            P.tube(P.metal, STEEL, (x, y+4, deck(x)+THICK+.2), (x, y+.1, foot(x)+4), .09, .09, 4)
        for s in (1, -1):
            P.metal.box('6e8191', x, y+s*.17, .1, .06, foot(x)+.4, foot(x)+4.7)
    m = (x0+x1)/2
    for s in (1, -1):
        P.name(['dong', 'seo', 'ul'], y+s*.45, s, foot(m)+1, 3, 'eef1ee', x=m)
    for x in (x0+.6, x1-.6):
        P.tube(P.metal, 'c3c9cb', (x, y, foot(x)), (x, y, foot(x)+4.9), .75, .75, 10)


def gantries():
    """Three camera frames over each fast non-stop roadway, ahead of the roof."""
    for x, w, s in ((33.4, 18.6, 1), (51.3, 15, -1)):
        r = w/2+.55
        for k in range(3):
            y = s*(13+6*k)
            g = min(P.ground(x-r, y), P.ground(x+r, y))
            z = max(P.ground(x-r, y), P.ground(x+r, y))+6.6
            for e in (-r, r):
                P.metal.box('b4bcc0', x+e, y, .42, .42, g-.6, z)
            for h in (0, .85):
                P.metal.box('c3cacd', x, y, 2*r+.42, .26, z-.3-h, z-.08-h)
            for i in range(9):
                P.metal.box('aeb7bb', x-r+2*r*(i+.5)/9, y, .1, .12, z-.95, z-.3)
            for i in range(4):
                u = x-w/2+w*(i+.5)/4
                P.metal.box(DARK, u, y-.25*s, .5, .7, z-1.65, z-1.15)
                P.glow.box('cfe0ea', u, y+.3*s, .3, .2, z-1.5, z-1.25)


def columns(islands):
    # Twin box columns with a flared head, on the islands nearest an even spacing.
    done = set()
    for want in (-81, -70, -59, -47, -35, -23, -11, 1, 13, 23, 43, 60, 71, 84, 95):
        x, w = min(islands, key=lambda i: abs(i[0]-want))
        if x not in done:
            done.add(x)
            for y in (-5.2, 5.2):
                g, h = P.ground(x, y), deck(x)
                P.block('8e9598', x, y, min(1.25, w*1.8), 1.3, g-.5, g+1.1)
                P.metal.box('dfe2e1', x, y, .62, .62, g+1.1, h-1.4)
                P.tube(P.metal, 'cfd4d4', (x, y, h-1.5), (x, y, h+.3), .44, 1.3, 4, .7854)
            yield x


def lanes(islands, posts):
    xs = [x for x, _ in islands]
    for k, (x, w) in enumerate(islands):
        P.island(x, w)
        # The booths between the fast lanes and the cash lanes stand unused.
        shut = -50 < x < 24 and not -14 < x < -6
        if w > .7:
            y = 0 if x in posts else (-2.2, 2.2)[k % 2]
            P.booth(x, y, 'a3a8a7' if shut else '6f8793', '777d7e' if shut else '3f6d9d', not shut)
        for s in (1, -1):
            P.gate(x, s*10.8, arm=not shut and w > .7 and s == (1 if x < 24 else -1))
    stops = [((a+b)/2, 'shut' if -50 < (a+b)/2 < 24 else ('hipass', 'cash', 'cash')[i % 3]) for i, (a, b) in enumerate(zip(xs, xs[1:])) if b-a < 8.5]
    stops += [(c+(i-(n-1)/2)*3.7, 'hipass') for c, n in ((33.4, 4), (51.3, 4)) for i in range(n)]
    for x, kind in stops:
        for s in (1, -1):
            P.sign(x, s*(DEPTH-.75), s, deck(x)+.15, kind)


if __name__ == '__main__':
    spots = P.islands(WEST, EAST, 6)
    P.apron(WEST-1, EAST+1)
    canopy()
    posts = set(columns(spots))
    lanes(spots, posts)
    board()
    gantries()
    P.export()
