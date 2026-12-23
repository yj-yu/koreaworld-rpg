"""Yeoju Service Area, Incheon direction. Metres, front (south) toward -Y.

Plan and roofs follow a satellite picture (about half a metre per pixel): a
round west end under a dark roof, a white sail-shaped roof piece beside it, a
long flat grey hall in three fields, a white cross wall, a green roof at the
east end and a pale canopy that runs along the whole front and bends round
the west end. Heights and fronts are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rest_area_kit import Site, fresh

WHITE, GREY, ROOF, DARK, PANEL = 'e6e7e2', '9c9d97', '8b867e', '4d5557', 'd2d1c8'
CX, CD, RX, RD = -17.2, -.6, 14.4, 10.2


def round_end(s):
    n = 40
    at = lambda i, k=1, h=0: (CX+RX*k*cos(2*pi*i/n), CD+RD*k*sin(2*pi*i/n), h)
    out = lambda i, r, h: (CX+(RX+r)*cos(2*pi*i/n), CD+(RD+r)*sin(2*pi*i/n), h)
    for i in range(n):
        p, q = at(i), at(i+1)
        b = s.edge(q[:2], p[:2])
        front = -1 <= i <= 23
        if front:
            s.shopfront(b, 0, b.width, 0, 6.2, b.width, .5, rail=2.7, frame=DARK)
            b.panel(s.glass, 'a9b5b2', 0, b.width, 4.1, 4.3, .12)
        else:
            b.panel(s.stone, PANEL, 0, b.width, 0, 6.2)
        b.panel(s.stone, '77736b', 0, b.width, s.base, 0, .04)
        b.panel(s.stone, WHITE, 0, b.width, 6.2, 7.5, .25)
        # Roof: a shallow dark cone inside a pale kerb.
        s.stone.face(WHITE, [s.pt(*c) for c in [out(i+1, .3, 7.5), out(i, .3, 7.5), out(i, -.5, 7.5), out(i+1, -.5, 7.5)]])
        s.stone.face('b9bab4', [s.pt(*c) for c in [out(i, .3, 6.2), out(i+1, .3, 6.2), at(i+1, 1, 6.2), at(i, 1, 6.2)]])
        shade = ['5f5a55', '66615b'][i % 2]
        s.stone.face(shade, [s.pt(*c) for c in [out(i+1, -.5, 7.2), out(i, -.5, 7.2), at(i, .08, 8.6), at(i+1, .08, 8.6)]])
        # Glass canopy that carries the front canopy round the end.
        if 9 <= i <= 21:
            s.glass.face(['7f9c92', '8aa79c'][i % 2], [s.pt(*c) for c in [out(i+1, 3.4, 4.1), out(i, 3.4, 4.1), out(i, .2, 4.6), out(i+1, .2, 4.6)]])
            s.stone.face('b9bab4', [s.pt(*c) for c in [out(i, 3.4, 4), out(i+1, 3.4, 4), out(i+1, .2, 4.5), out(i, .2, 4.5)]])
            s.stone.face(WHITE, [s.pt(*c) for c in [out(i+1, 3.4, 3.95), out(i, 3.4, 3.95), out(i, 3.4, 4.2), out(i+1, 3.4, 4.2)]])
            if i % 2:
                x, d, _ = out(i, 3, 0)
                s.posts([x], d, 0, 4.05, .2, 'd7d9d5')
    s.box(s.stone, '8a857d', CX-1.6, CX+1.6, CD-1.2, CD+1.2, 8.2, 9.3)


def sail(s):
    """White quarter-shell: high along its straight edge, low along the curve."""
    n, x0, d0, d1 = 12, -5, -9.4, 5
    low = [(x0+8.2*sin(pi/2*i/n), d0+(d1-d0)*i/n, 7.5) for i in range(n+1)]
    top = [(x0, d, 7.5+4*sin(pi/2*i/n)**.7) for i, (_, d, _) in enumerate(low)]
    for i in range(n):
        s.stone.face(['f3f3ef', 'eceee9'][i % 2], [s.pt(*c) for c in [top[i+1], low[i+1], low[i], top[i]]])
        s.stone.face('cfd2cd', [s.pt(*c) for c in [(x0, low[i][1], 7), (x0, low[i+1][1], 7), top[i+1], top[i]]])
    s.stone.face('dfe1dc', [s.pt(*c) for c in [(x0, d1, 7), (low[-1][0], d1, 7), low[-1], top[-1]]])


def hall(s):
    s.mass(PANEL, -7, 28.6, -9, 8.8, 7.2, roof=ROOF, lip=.35, cap='c9c8bf')
    s.mass(PANEL, 28.6, 37.5, -11, 8.8, 7.2, roof='938d84', lip=.35, cap='c9c8bf')
    s.box(s.stone, 'b4b3b0', 27.6, 29.6, -9, 5, 6.8, 7.9)
    s.box(s.stone, 'b2ab9f', 3, 27.6, 4.6, 8.4, 6.7, 7.1)
    # White cross wall that stands above the roofs.
    s.box(s.stone, WHITE, 37.5, 41.6, -9.6, 8.8, s.base, 8.6)
    s.top('f1f1ed', 37.5, 41.6, -9.6, 8.8, 8.62)
    s.box(s.stone, 'c8cac5', 39, 39.3, -9.4, 8.6, 8.6, 8.75)
    s.mass(PANEL, 41.6, 63, -10, 8.8, 6.4, roof='c6c3b6', lip=.3)
    s.mass(PANEL, 45.6, 66.6, -4, 8.8, 7, roof='5f8274', lip=.2, cap='7a9789')
    for i in range(1, 7):
        s.box(s.stone, '547567', 45.6+3*i, 45.7+3*i, -3.6, 8.4, 6.75, 6.86)
    f = s.side(-7, 66.6, -9, 8.8, 'S')
    s.shopfront(f, 3, 44, 0, 4.4, 2.6, .6, doors=(3, 4, 9, 10, 14), rail=2.6)
    s.shopfront(f, 49, 73.2, 0, 4.4, 2.6, .6, doors=(2, 3, 7), rail=2.6)
    s.shopfront(f, 10, 44, 5, 6.5, 2.8, .25, rail=2, frame='8f9695')
    for i in range(11):
        f.ledge(s.stone, ['7c8785', '8f7457', '6b7d88'][i*5 % 3], 5.4+6.1*i, 4.3, 4.65, 5.35 if i < 6 else 5.5, .35)
    n = s.side(-7, 63, -11, 8, 'N')
    s.windows(s.side(-7, 28.6, -9, 9, 'N'), 2, 34, 3.9, 5.3, 8, 2)
    s.windows(n, 1, 20, 3.6, 5, 5, 2)
    s.windows(s.side(45.6, 66.6, -4, 8.8, 'E'), 1, 12, 1.2, 3.2, 4, 2)
    # Service yard along the rear.
    s.mass('b1ada2', 9, 27, -12.4, -9, 3.6, roof='6b625c', lip=.2)
    s.mass('b1ada2', -22, -8, -13.6, -9.6, 3.4, roof='a8a49a', lip=.2)
    s.mass('d8d8d1', -37, -28.4, -10, -1.4, 3.6, roof='dcdcd5', lip=.1)
    s.plant(5.5, -4.6, 6.85, 3, 2)
    s.plant(31, -6, 6.85, 2, 2)
    s.plant(45, -7, 6.1, 4, 2)
    s.duct(8, 24, -1.4, 6.85)


def canopy(s):
    """Pale two-step canopy along the front."""
    s.sheet(s.stone, ['dfe2db', 'd6dad3'], -19, 66.6, [(13, 4), (11, 4.35), (8.8, 4.35)], 28, 'b9c0b8', .08)
    s.box(s.stone, 'b3b8b0', -19, 66.6, 10.9, 11.1, 4.3, 4.5)
    s.posts([-17+6.1*i for i in range(14)], 12.3, 0, 4, .22, 'd7d9d5')
    for i in range(14):
        s.box(s.glow, 'efdcb4', -14.6+6.1*i, -13.4+6.1*i, 10.4, 10.6, 4.1, 4.2)


def forecourt(s):
    s.deck(-34, 67, 8.6, 17.4, color='a99d90', joint='91867a')
    s.steps(-14, -6, 17.4, .66)
    s.steps(18, 28, 17.4, .66)
    s.railing(-33.6, -14.6, 17.2)
    s.railing(28.6, 66.6, 17.2)
    for x, c in ((-29, 'c9b06a'), (50, 'd8bd6f'), (54.5, 'd8bd6f')):
        s.box(s.stone, WHITE, x-1.4, x+1.4, 14, 16.4, 0, 2.4)
        s.hip(c, x-1.4, x+1.4, 14, 16.4, 2.4, 3.3, .3)
    for i in range(7):
        s.table(-2+3*i, 15.4, 'b5704f' if i % 2 else None)
    s.vending(8, 9.9, 5)
    for x in (-18, 30, 60):
        s.bins(x, 16.4)
    for x in (32, 38, 61.5):
        s.planter(x, x+4.4, 15.4, 16.7)


if __name__ == '__main__':
    fresh()
    s = Site(1971, base=-4)
    round_end(s)
    sail(s)
    hall(s)
    canopy(s)
    forecourt(s)
    s.save('rest-yeoju')
