"""Sokcho Stadium: low ring of seats in orange and blue blocks with a white covered main stand on the east side and an earth pitch.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

ORANGE, BLUE, TEAL = ['d99a5e', 'cf9055', 'e0a569'], ['5c78b4', '5470aa', '6784be'], ['3f7f9c', '387691', '478aa6']


def stadium():
    rim = lambda d: 9.4+.8*cos(radians(2*d))
    seats = lambda d, r: TEAL if 48 < d < 66 or d > 332 else BLUE if int(d/9) % 4 == 3 else ORANGE
    s = Stadium(24, (1.5, 5.9), (1.1, 7.4, 60.9, 98.6, 3), (3, 8.4, 80.1, 118.2, 2.74), 1.5, rim, seats, 1985)
    s.rows = 6
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1)
    s.facade(levels=(0,), closed=.5)
    s.ground('5fa283', 'b8695c', 'd9c2b9', ('b7a57e', 'bcab85'), 'bfae8a')
    s.roof(-14, 19, 8, .22, 1.08, 7.5, 6, ['dcdad4', 'e4e2dc', 'd3d1cb'], edge='c3c1ba')
    s.masts((38, 142, 222, 318), 30, 1.1)
    s.gate(2, 40)
    s.save('sokcho-stadium')
