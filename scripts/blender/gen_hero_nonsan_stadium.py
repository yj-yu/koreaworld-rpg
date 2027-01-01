"""Nonsan Stadium: seats in yellow, blue and green, a flat blue roof on the west side and an earth pitch.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

YELLOW, BLUE, GREEN = ['d3ae49', 'c9a441', 'dcb856'], ['6f97bd', '658db3', '7ba2c6'], ['5d9c82', '549179', '68a78d']


def stadium():
    rim = lambda d: 12.6+1.6*cos(radians(2*d))
    seats = lambda d, r: YELLOW if d < 56 or d > 303 else BLUE if d < 131 else GREEN if d < 234 else BLUE
    s = Stadium(9.2, (-4.8, 4.5), (-5.6, 4.6, 65.6, 92.5, 2.7), (-4.4, 0.2, 94, 115.6, 1.95), 1.5, rim, seats, 1987)
    s.rows = 7
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1.1)
    s.facade(levels=(0, 4.8), closed=.5)
    s.ground('7c8a62', 'aa5a50', 'd3bdb6', ('a08b70', 'a69176'), 'a8957a')
    s.roof(156, 208, 10, .2, 1.05, 8, 4.5, ['5b7fa6', '6387ad', '557a9f'], edge='c9d2da')
    s.board(272, 22, lift=1.5)
    s.masts((40, 140, 225, 318), 32)
    s.gate(182, 26)
    s.save('nonsan-stadium')
