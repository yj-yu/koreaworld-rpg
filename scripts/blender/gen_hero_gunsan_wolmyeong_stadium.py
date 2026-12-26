"""Wolmyeong Stadium in Gunsan: a slim pale ring of seats and a pleated grey canopy on the southwest side.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

PALE, GREEN, TAN = ['bcc6bd', 'b3beb5', 'c5cec6'], ['8fae97', '87a68f', '9ab8a2'], ['c9bfa8', 'c0b69f', 'd1c8b2']


def stadium():
    rim = lambda d: 8.6+.8*cos(radians(2*d))
    seats = lambda d, r: PALE if d < 118 or d > 330 else GREEN if d < 146 or d > 262 else TAN
    s = Stadium(29.6, (4.1, -6.9), (2.6, -6.8, 60.3, 93.4, 2.5), (3.1, -6.1, 77.6, 103.2, 2.19), 1.8, rim, seats, 1988)
    s.rows = 5
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1)
    s.facade(levels=(0,), closed=.5)
    s.ground('4f9068', 'b4605a', 'dcc3bd')
    s.pleats(166, 211, 10, .1, 15.5, ('aeb4b5', '999fa1'), 3, .9)
    s.masts((40, 140, 222, 318), 32, 1.1)
    s.gate(188, 26)
    s.save('gunsan-wolmyeong-stadium')
