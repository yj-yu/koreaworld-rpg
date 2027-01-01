"""Suwon Singal toll plaza at the Suwon Singal interchange, Yongin.

The small one of the four: an interchange gate, not a plaza across the main
line. The map outline is 44.5 m by 18 m. The white raised middle with its low
ridge, the lower grey strips with a white rim, the open exit road beside the roof
and the light frames north of it were read off a satellite picture. Columns,
heights, booths and colours below the roof are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tollgate_kit import DARK, STEEL, Plaza

GRID = [
    [-1.85, -1.11, -.35, .07, .58, 1.03, 1.51, 1.87, 1.88, 1.66, 1.18],
    [-1.54, -1.05, -.45, -.16, .15, .55, 1, 1.38, 1.42, 1.1, .9],
    [-1.31, -.98, -.51, -.19, -.1, 0, .41, .79, .94, .9, .9],
    [-1.39, -1.1, -1.01, -.7, -.28, -.02, .4, .82, .9, .9, .9],
    [-1.72, -1.33, -1.37, -1.3, -.95, -.51, -.06, .39, .75, .89, .69],
]
ROADS = [(-8.1, 6), (26, 12.4)]
HALF, D = 22.25, 9
P = Plaza('toll-suwon-singal', GRID, ROADS, 1969)


def under(x):
    return 7.2+x*.018


def roof():
    """A raised white middle with a low ridge between two lower grey strips."""
    n = 11
    xs = [-HALF+2*HALF*i/n for i in range(n+1)]
    for s in (1, -1):
        def strip(x):
            z = under(x)
            pts = [(D, z), (D, z+.95), (D-.35, z+.95), (D-.35, z+.6), (5.4, z+.7), (5.4, z)]
            return pts if s > 0 else [(-u, h) for u, h in pts[::-1]]
        c = ['e3e5e3', 'eef0ee', 'cfd2d0', '9da19f', 'a4a8a6', 'b9bdbb']
        # Mirrored points run the other way round, so each face takes the next colour back.
        P.loft(xs, strip, c if s > 0 else [c[4-k] for k in range(5)]+[c[5]])
        for x in xs[1:-1]:
            P.metal.box('8b908e', x, s*7.1, .12, 3.0, under(x)+.62, under(x)+.78)
    # Middle part, 1.2 m short of the east end.
    ys = [-xs[0], xs[-1]-1.2]
    up = [-ys[0]+(ys[1]+ys[0])*i/n for i in range(n+1)]
    P.loft(up, lambda x: [(5.5, under(x)+.7), (5.5, under(x)+1.75), (2.8, under(x)+2.2), (0, under(x)+2.38), (-2.8, under(x)+2.2),
                          (-5.5, under(x)+1.75), (-5.5, under(x)+.7)], ['dfe2e0', 'e2e6e5', 'e8ecea', 'f4f5f3', 'f1f2f0', 'dfe2e0', 'b9bdbb'])
    for x in up[1:-1]:
        for s in (1, -1):
            P.out(P.metal, 'c9cecc', [(x-.05, 0, under(x)+2.41), (x+.05, 0, under(x)+2.41), (x+.05, s*5.5, under(x)+1.79), (x-.05, s*5.5, under(x)+1.79)], (0, 0, 1))
    # White soffit of the middle bay and lamp strips.
    for x, y in zip(xs, xs[1:]):
        z, w = under(x), under(y)
        P.out(P.metal, 'c9cdcb', [(x, -5.5, z-.01), (y, -5.5, w-.01), (y, 5.5, w-.01), (x, 5.5, z-.01)], (0, 0, -1))
        for v in (-6, 0, 6):
            P.out(P.glow, 'f3e6c4', [(x+.9, v-.16, z-.05), (y-.9, v-.16, w-.05), (y-.9, v+.16, w-.05), (x+.9, v+.16, z-.05)], (0, 0, -1))


def columns(islands):
    for want in (-20.5, -3.5, 7, 18.7):
        x, w = min(islands, key=lambda i: abs(i[0]-want))
        for y in (-4.9, 4.9):
            g, z = P.ground(x, y), under(x)
            P.block('9a958b', x, y, 1.15, 1.15, g-.5, g+1.2)
            P.tube(P.metal, 'e4e6e4', (x, y, g+1.2), (x, y, z), .33, .33, 10)
        P.metal.box('b4babb', x, 0, .5, 2*D-1.6, under(x)-.6, under(x)+.05)
        yield x


def frames(islands):
    """Light frames with readers north of the roof, over the middle lanes."""
    xs = [x for x, _ in islands]
    a, b = (min(xs, key=lambda x: abs(x-w)) for w in (-12, 6))
    for y in (13.4, 19.4):
        z = max(P.ground(x, y) for x in (a, b))+6
        for x in (a, b):
            P.metal.box('b9bfc0', x, y, .3, .3, P.ground(x, y)+.2, z)
        P.metal.box('b9bfc0', (a+b)/2, y, b-a+.5, .36, z-.36, z)
        for i in range(4):
            x = a+(b-a)*(i+.5)/4
            P.metal.box('e4e6e4', x, y, .5, .4, z-.8, z-.36)


def lanes(islands, posts):
    xs = [x for x, _ in islands]
    for k, (x, w) in enumerate(islands):
        P.island(x, w, 21)
        P.booth(x, 0, 'a7664a', 'e4dfd2', k != 2, 1.45, 3.0)
        P.ticket_machine(x, (7, -7)[x > -5])
        for s in (1, -1):
            P.gate(x, s*9.7, s == (1 if x > -5 else -1))
    stops = [((a+b)/2, ('cash', 'hipass', 'cash', 'cash', 'hipass')[i % 5]) for i, (a, b) in enumerate(zip(xs, xs[1:]))]
    for x, kind in stops:
        for s in (1, -1):
            P.sign(x, s*(D+.12), s, under(x)+.75, kind)
            P.metal.box(STEEL, x, s*(D-.7), .1, .1, under(x)+.5, under(x)+.6)


if __name__ == '__main__':
    spots = P.islands(-HALF, HALF, 5.6)
    P.apron(-HALF-1, HALF, 22)
    roof()
    posts = set(columns(spots))
    lanes(spots, posts)
    frames(spots)
    for s in (1, -1):
        P.name(['su', 'won', 'sin', 'gal'], s*(D-.2), s, under(0)+1.25, 1.6, '2f5f9f', x=0)
        P.metal.box(DARK, 0, s*(D-.2), 8.6, .1, under(0)+.9, under(0)+1.25)
    P.export()
