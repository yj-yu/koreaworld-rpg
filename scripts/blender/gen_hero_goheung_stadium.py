"""Goheung Stadium: a slim ring of pale and deep blue seats, a white roof on the northwest side and a dry grass pitch.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

SKY, SEA = ['a3bfcd', '99b6c5', 'adc7d4'], ['567f9c', '4d7693', '6089a5']


def stadium():
    rim = lambda d: 8.8+.9*cos(radians(2*d))
    seats = lambda d, r: SKY if 57 < d < 255 else SEA
    s = Stadium(-45, (1.4, 5.7), (1.7, 6, 68.9, 97, 2.13), (-1.4, 5.9, 81.5, 105.5, 2.05), 1.8, rim, seats, 2005)
    s.rows = 5
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1)
    s.facade(levels=(0,), closed=.5)
    s.ground('93a273', 'bf6f64', 'dfcac3', ('98905f', '9e9665'), '9aa06e')
    s.roof(163, 198, 8, .02, 1.04, 7.5, 5, ['e4e6e6', 'dcdfdf', 'eaecec'])
    s.board(272, 16, lift=1.5, tall=6.5)
    s.masts((40, 140, 222, 318), 32, 1.1)
    s.gate(180, 24)
    s.save('goheung-stadium')
