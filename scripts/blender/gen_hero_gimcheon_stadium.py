"""Gimcheon Stadium: broad concrete bowl with worn pink and green seats, a clear blue roof on the west side.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

ROSE, SLATE = ['a98a83', '9d9088', 'a3827c'], ['8b9da3', '83959c', '95a6ab']


def stadium():
    rim = lambda d: 14.6+1.8*cos(radians(2*d))
    seats = lambda d, r: ROSE if d < 128 or d > 302 else SLATE
    s = Stadium(0, (9, 3), (8.7, 3.8, 67.7, 94.4, 2.44), (10.7, 4.5, 98.9, 116.3, 2.19), 2, rim, seats, 2000)
    s.rows = 8
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1.2)
    s.facade(levels=(0, 5), closed=.4)
    s.ground('86a057', 'c07670', 'e2cdc8')
    s.roof(155, 203, 10, .08, 1.02, 9, 4.5, ['4f86bd', '588fc5', '487eb4'], edge='dfe6ea', under='7ea3c4')
    s.board(270, 22, lift=2)
    s.masts((42, 138, 222, 318), 36)
    s.gate(180, 34)
    s.save('gimcheon-stadium')
