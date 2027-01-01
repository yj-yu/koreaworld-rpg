"""Seoseoul toll plaza on the Seohaean Expressway, Jangha-dong, Ansan.

One long wing over 31 lanes, 16 towards Seoul and 15 towards Mokpo. The map
outline is 180 m by 13 m, and its west end is 3.3 m deeper over the last
31 m. Flat pale sheet in three strips, a white tube along the south edge, green
glazing at the east end, the 31 m name board and the camera frames over the
fast lanes follow satellite pictures. Single round columns with twin arms,
heights, edge colours and lane equipment are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tollgate_kit import DARK, STEEL, Plaza

GRID = [
    [-.63, -1.24, -1.64, -1.6, -1.65, -1.81, -1.6, -1.5, -1.65, -1.64, -1.64, -1.53, -1.32, -1.23, -1.18, -.98, -1.03, -1.14, -1.08, -.79, -.82, -1.47, -2.72],
    [.02, -.88, -1.13, -1.3, -1.82, -2.42, -2.45, -2.33, -2.05, -1.68, -1.3, -.69, 0, .16, .39, .85, 1.05, 1.09, 1.01, .55, -.26, -1.16, -2.42],
    [.75, -.36, -.75, -1.31, -2.17, -2.73, -2.93, -2.89, -2.41, -1.58, -.69, 0, .77, 1.28, 1.39, 1.88, 2.76, 3.25, 2.9, 1.68, .4, -.78, -1.72],
    [-.13, -.59, -1.16, -2.17, -3.09, -3.52, -3.73, -3.32, -2.3, -.88, .35, .8, 1.16, 1.36, 1.41, 2.02, 2.9, 3.14, 2.75, 1.63, .46, -.36, -.95],
    [-2.21, -2.14, -2.65, -3.46, -4.09, -4.39, -4.25, -3.49, -1.98, -.14, 1.09, 1.66, 1.87, 1.71, 1.54, 1.86, 1.94, 1.62, 1.03, .27, -.71, -1.01, -.87],
]
ROADS = [(-58.8, 8.2), (-27.1, 22), (8, 19), (59.8, 8.8)]
HALF, STEP = 90.2, -58.8
P = Plaza('toll-seoseoul', GRID, ROADS, 1997)


def edge(x, wide=None):
    """South and north lips. The mapped roof turns by half a degree along its length."""
    k = (x-STEP)/149
    wide = x < STEP if wide is None else wide
    return (-7.9, 8.2) if wide else (-7.8+1.2*k, 5.1+1.3*k)


def mid(x):
    k = (x-STEP)/149
    return -1.35+1.25*k


def under(x):
    return P.level(x, 6.9)


def wing(a, b, n, wide):
    xs = [a+(b-a)*i/n for i in range(n+1)]

    def section(x):
        s, t = edge(x, wide)
        z, w = under(x), (t-s)/3
        return [(t, z+.3), (t, z+1.45), (t-w, z+1.62), (s+w, z+1.62), (s, z+1.45), (s, z+.3), (s, z-.05), (s+.5, z-.05), (s+2.2, z+.25), (t-2.2, z+.25), (t-.5, z-.05), (t, z-.05)]
    P.loft(xs, section, ['dfe2df', 'c5c7bf', 'cbccc4', 'c1c3bb', 'dfe2df', '4f7f6c', '9aa3a5', '9aa3a5', 'b7bebe', '9aa3a5', '9aa3a5', '4f7f6c'])
    top = lambda x, y: max(z for z in [under(x)+1.45+.17*min(1, (y-edge(x, wide)[0])/4, (edge(x, wide)[1]-y)/4)])
    for f in (1/3, 2/3):
        P.loft(xs, lambda x: [(edge(x, wide)[0]+(edge(x, wide)[1]-edge(x, wide)[0])*f+d, under(x)+h) for d, h in ((.09, 1.55), (.09, 1.76), (-.09, 1.76), (-.09, 1.55))], ['7b8482']*4)
    # White tube along the south edge, held off the sheet by short brackets.
    P.loft(xs, lambda x: [(edge(x, wide)[0]-.45+d, under(x)+h) for d, h in ((.17, .95), (.12, 1.12), (0, 1.19), (-.12, 1.12), (-.17, .95), (-.12, .78), (0, .71), (.12, .78))], ['f0f2ef']*8)
    for i, (u, v) in enumerate(zip(xs, xs[1:])):
        s, t = edge((u+v)/2, wide)
        z, w = under(u), under(v)
        P.metal.box('b7bebf', u, s-.2, .1, .5, z+.88, z+1.02)
        for k, l in ((s+.2, s+(t-s)/3-.1), (s+(t-s)/3+.1, t-(t-s)/3-.1), (t-(t-s)/3+.1, t-.2)):
            P.out(P.metal, 'aeb3ae', [(u-.06, k, top(u, k)+.035), (u+.06, k, top(u, k)+.035), (u+.06, l, top(u, l)+.035), (u-.06, l, top(u, l)+.035)], (0, 0, 1))
        for y in (s+2.9, t-2.9):
            P.out(P.glow, 'f0ead4', [(u+.5, y-.14, z+.23), (v-.5, y-.14, w+.23), (v-.5, y+.14, w+.23), (u+.5, y+.14, z+.23)], (0, 0, -1))
    return xs


def crown():
    """Green glazing at the east end and the long name board near the middle."""
    a = HALF-5
    s, t = edge(HALF-2.5)
    for k in range(6):
        y0, y1 = s+.3+(t-s-.6)*k/6, s+.3+(t-s-.6)*(k+1)/6
        P.out(P.metal, ('7fa896', '89b09f')[k % 2], [(a, y0, under(a)+1.72), (HALF-.1, y0, under(HALF)+1.72), (HALF-.1, y1-.12, under(HALF)+1.72), (a, y1-.12, under(a)+1.72)], (0, 0, 1))
    x0, x1, y, n = -6, 25, .2, 12
    z = max(under(x) for x in (x0, 10, x1))+1.5
    head = z+4.3
    for i in range(n+1):
        x = x0+(x1-x0)*i/n
        P.metal.box(STEEL, x, y, .18, .18, under(x)+1.4, head)
        if i % 2 == 0:
            for e in (1, -1):
                P.tube(P.metal, STEEL, (x, y+e*2.4, under(x)+1.6), (x, y+e*.1, head-.8), .07, .07, 4)
    P.metal.box('4b5f58', (x0+x1)/2, y, x1-x0+.5, .28, z+.45, head)
    P.metal.box('d3d8d5', (x0+x1)/2, y, x1-x0+.9, .6, head, head+.2)
    P.metal.box('d3d8d5', (x0+x1)/2, y, x1-x0+.9, .5, z+.27, z+.45)
    for e in (1, -1):
        for i in range(1, n):
            P.metal.box('61766e', x0+(x1-x0)*i/n, y+e*.16, .08, .05, z+.45, head)
        P.name(['seo', 'seo', 'ul'], y+e*.42, e, z+.85, 3, 'eef1ee', x=(x0+x1)/2)


def gantries():
    """Camera frames with rounded shoulders over the two fast roadways."""
    for x, w, e, ys in ((8, 19, -1, (17, 23, 28)), (-27.1, 22, 1, (15, 21))):
        r = w/2+1.1
        for y in ys:
            y *= e
            g = min(P.ground(x-r, y), P.ground(x+r, y))
            z = max(P.ground(x-r, y), P.ground(x+r, y))+6.7
            line = [(-r, g-.6), (-r, z-1.6), (-r+.5, z-.5), (-r+1.7, z), (r-1.7, z), (r-.5, z-.5), (r, z-1.6), (r, g-.6)]
            for (u, h), (v, k) in zip(line, line[1:]):
                P.tube(P.metal, 'b9c4c2', (x+u, y, h), (x+v, y, k), .19, .19, 6)
            for i in range(4):
                u = x-w/2+w*(i+.5)/4
                P.metal.box(DARK, u, y, .5, .7, z-.85, z-.3)
                P.glow.box('cfe0ea', u, y-.4*e, .3, .2, z-.7, z-.45)


def columns(islands):
    for want in (-86, -70, -50, -14, 22, 40, 55, 72, 87):
        x, w = min(islands, key=lambda i: abs(i[0]-want)-(i[1] > .7))
        y, z = mid(x), under(x)
        g = P.ground(x, y)
        P.tube(P.solid, '989d9d', (x, y, g-.4), (x, y, g+1.1), .72, .72, 12)
        P.tube(P.metal, 'dde0de', (x, y, g+1.1), (x, y, z-.6), .5, .42, 12)
        s, t = edge(x)
        for tip in (s+1.7, t-1.7):
            P.tube(P.metal, 'cdd2d1', (x, y, z-1.5), (x, tip, z), .34, .16, 6)
        for d in (-3.2, 3.2):
            P.tube(P.metal, 'cdd2d1', (x, y, z-1.4), (x+d, y, under(x+d)), .26, .15, 6)
        yield x


def lanes(islands, posts):
    xs = [x for x, _ in islands]
    for k, (x, w) in enumerate(islands):
        P.island(x, w, 15, '4f8d70' if k % 3 == 1 else 'd0a336')
        y = -5.2 if x in posts else (-1.6, 1.6)[k % 2]
        if w > .7:
            if k % 4 == 3:
                P.ticket_machine(x, y)
            else:
                P.booth(x, y, '8c9a93', '4f7f6c', k % 5 != 2)
        P.gate(x, 9.5, x < -10 and w > .7)
        P.gate(x, -9.8, x > -10 and w > .7)
    stops = [((a+b)/2, ('hipass', 'cash', 'cash', 'cash', 'shut')[i % 5]) for i, (a, b) in enumerate(zip(xs, xs[1:])) if b-a < 7.5]
    stops += [(c+(i-(n-1)/2)*w, 'hipass') for c, n, w in ((-27.1, 5, 4.2), (8, 4, 4.4), (-58.8, 2, 3.6), (59.8, 2, 3.6)) for i in range(n)]
    for x, kind in stops:
        s, t = edge(x)
        P.sign(x, s+.9, -1, under(x)+.05, kind)
        P.sign(x, t-.9, 1, under(x)+.05, kind)


if __name__ == '__main__':
    spots = P.islands(-HALF, HALF, 5.6)
    P.apron(-HALF-2, HALF+2, 24)
    wing(-HALF, STEP-.1, 7, True)
    wing(STEP+.1, HALF, 34, False)
    posts = set(columns(spots))
    lanes(spots, posts)
    crown()
    gantries()
    P.export()
