"""Cheonan Stadium: deep grey stands, highest on both long sides, a long white roof on the west and CHEONAN CITY FC over the north end.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

GREY, PALE = ['8d9299', '858a92', '969ba1'], ['a5abb2', '9da3ab', 'adb2b8']


def stadium():
    rim = lambda d: 17.5+4*cos(radians(2*d))
    seats = lambda d, r: PALE if r > 4 and 40 < d < 150 else GREY
    s = Stadium(-13.6, (0, 2.8), (-0.9, 2.4, 60.5, 95.5, 2.55), (5.7, 3.7, 99.3, 118.9, 2.08), 2, rim, seats, 2001)
    s.rows = 9
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1.4)
    s.write('CHEONAN CITY FC', 77, .56, 'e8ebee')
    s.facade(levels=(0, 5, 10), closed=.3)
    s.ground('8a9d68', 'b2604e', 'd9c9c0')
    s.roof(132, 232, 20, .06, 1.03, 9.5, 4, ['eceeee', 'e4e7e7', 'f1f2f1'], thick=1.2)
    s.board(268, 24, lift=2)
    s.masts((38, 322), 40)
    s.gate(182, 40, high=6)
    s.save('cheonan-stadium')
