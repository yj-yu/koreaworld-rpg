"""Jeju Stadium: mint, blue and sand coloured seats round a red track, a white roof on the west side.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

MINT, BLUE, SAND = ['8fbfb6', '85b5ac', '9ac9c0'], ['8a9fce', '8095c4', '96aad6'], ['bfb48f', 'b5aa86', 'c9bf9b']


def stadium():
    rim = lambda d: 12.6+2*cos(radians(2*d))
    seats = lambda d, r: SAND if d < 33 or d > 328 else BLUE if d < 94 else MINT if d < 266 else BLUE
    s = Stadium(-21.2, (5.1, -7.7), (5.3, -8, 67, 92.5, 2.45), (7.9, -5.1, 93.3, 108.5, 2.06), 1.8, rim, seats, 1968)
    s.rows = 7
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1.1)
    s.facade(levels=(0, 4.8), closed=.4)
    s.ground('4f8a72', 'b25658', 'dcc0be')
    s.roof(152, 206, 11, .12, 1.0, 8.5, 4.5, ['e6eaec', 'dfe4e7', 'eceff0'], panels=(1, 10))
    s.board(75, 20, lift=2)
    s.masts((40, 140, 222, 318), 34)
    s.gate(180, 30)
    s.save('jeju-stadium')
