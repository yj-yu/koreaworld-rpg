"""Gimpo Stadium: low oval of seats round a violet blue track, a covered main stand on the east side.

Rings, turn, seat colours, track colour and the place of the main stand follow
the satellite picture. Heights, facade and masts are estimates. See
gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Placed, Stadium

PINK, YELLOW = ['c99a9c', 'd2a5a6', 'c08f92'], ['e0b24c', 'd6a743', 'e8bd5c']
GREEN, SLATE = ['6fb08d', '7bbb98', '64a481'], ['8e9ba0', '98a4a8', '839095']


def stadium():
    rim = lambda d: 7.6
    seats = lambda d, r: (GREEN if d < 50 or d > 325 else YELLOW if d < 118 else PINK if d < 232 else SLATE)
    s = Stadium(-4.5, (-13.1, -2.5), (-6.3, -2, 60, 97, 2.7), (-6.3, -2, 69.5, 107, 2.6), 3, rim, seats, 1998)
    s.rows = 5
    return s


# main stand in the turned frame: x0, x1, y0, y1
MAIN = (50, 66, -44, 4)

if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=.9)
    s.facade(levels=(0,), closed=.55, fins=False)
    s.ground('57a083', '8087b4', 'd5d8e6')
    x0, x1, y0, y1 = MAIN
    n = 6
    for j in range(n):
        lo, hi = y0+(y1-y0)*j/n, y0+(y1-y0)*(j+1)/n
        for r in range(6):
            x, h = x0+1.6*r, 4.4+.95*r
            s.stone.face(GREEN[(j+r) % 3], [(x, lo+.6, h), (x+1.5, lo+.6, h+.1), (x+1.5, hi, h+.1), (x, hi, h)])
            s.stone.face('b4b1a8', [(x, lo, h), (x+1.5, lo, h+.1), (x+1.5, lo+.6, h+.1), (x, lo+.6, h)])
            s.stone.face('92908a', [(x, lo, h-.95), (x, lo, h), (x, hi, h), (x, hi, h-.95)][::-1])
        s.steel.face('eef0ee', [(x0+1, lo, 15.6), (x1+1, lo, 14.4), (x1+1, hi, 14.4), (x0+1, hi, 15.6)])
        s.steel.face('b9bdbc', [(x0+1, lo, 15.2), (x0+1, hi, 15.2), (x1+1, hi, 14), (x1+1, lo, 14)])
        s.steel.box('c6cbcd', x0+11.2, (lo+hi)/2, .4, .4, 9, 14.8)
        s.glow.box('f4f0e2', x0+5, (lo+hi)/2, 1.4, 1.4, 14.6, 14.9)
    s.stone.box('c9c5ba', (x0+10+x1)/2, (y0+y1)/2, x1-x0-10, y1-y0, s.base, 12)
    for h in (1.2, 5, 8.6):
        for j in range(12):
            y = y0+(y1-y0)*(j+.5)/12
            (s.glow if s.rng.random() < .25 else s.steel).box('55707c', x1+.02, y, .12, 2.9, h, h+2.2)
    s.steel.box('eef0ee', x0+1, (y0+y1)/2, .4, y1-y0, 15, 15.9)
    s.board(268, 16, lift=1.5, tall=6.5)
    s.masts((38, 142, 218, 322), 32, 1.12)
    s.save('gimpo-stadium')
