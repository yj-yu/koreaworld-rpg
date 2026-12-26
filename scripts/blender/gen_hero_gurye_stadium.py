"""Gurye Stadium: a low grass bank round the track and a long white roof over the main stand on the west side.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Stadium

GRASS, SEAT = ['a39768', '9b8f61', 'ab9f70'], ['c9cbc6', 'c0c3be']


def stadium():
    rim = lambda d: 4.6
    seats = lambda d, r: SEAT if 146 < d < 214 else GRASS
    s = Stadium(0, (2.5, 4), (-1.7, 5.4, 60.4, 92.5, 2.95), (0, 6.2, 68.5, 105.2, 3), 1.4, rim, seats, 1995)
    s.rows = 2
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=.6)
    s.bank(6, ('6c6d4e', '666749', '727353'))
    s.ground('b0a071', 'c76360', 'e3c9c6')
    s.masts((42, 138, 222, 318), 30, 1.3)
    # main stand in the bank: x, y of the middle, rows of seats under a flat white roof
    x, y, n = -73, 5.5, 9
    for j in range(n):
        lo, hi = y-40.5+81*j/n, y-40.5+81*(j+1)/n
        for r in range(7):
            u, h = x+12-2*r, 2.6+.8*r
            s.stone.face(['6f8fb5', '6786ac', '7898bd'][(j+r) % 3], [(u-2, lo+.6, h), (u-.1, lo+.6, h), (u-.1, hi, h), (u-2, hi, h)])
            s.stone.face('b4b1a8', [(u-2, lo, h), (u-.1, lo, h), (u-.1, lo+.6, h), (u-2, lo+.6, h)])
            s.stone.face('92908a', [(u, lo, h-.8), (u, hi, h-.8), (u, hi, h), (u, lo, h)])
        s.steel.face('eef0ee', [(x-14, lo, 12.6), (x+13.5, lo, 14.2), (x+13.5, hi-.3, 14.2), (x-14, hi-.3, 12.6)])
        s.steel.face('b9bdbc', [(x-14, hi, 12.2), (x+13.5, hi, 13.8), (x+13.5, lo, 13.8), (x-14, lo, 12.2)])
        s.steel.box('c6cbcd', x-3, lo+.3, .5, .5, 6, 13)
        s.glow.box('f4f0e2', x+6, (lo+hi)/2, 1.4, 1.4, 13.2, 13.5)
    s.stone.box('c9c5ba', x-8, y, 12, 81, s.base, 8.4)
    s.steel.box('eef0ee', x+13.5, y, .4, 81, 13.4, 14.5)
    for j in range(14):
        for h in (.8, 4.6):
            (s.glow if s.rng.random() < .25 else s.steel).box('55707c', x-14.02, y-40.5+81*(j+.5)/14, .12, 4.4, h, h+2.6)
    s.save('gurye-stadium')
