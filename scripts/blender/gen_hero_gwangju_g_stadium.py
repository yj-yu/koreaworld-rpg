"""Gwangju G-Stadium (Gyeonggi): an athletics bowl wider than long under two crescent roofs, solar panels on the western one.

Rings, turn, roof edges and the panel fields follow the satellite picture.
Heights, facade and roof structure are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

GREY = ['8e979d', '99a2a7', '848d94']


def stadium():
    rim = lambda d: 10+8.5*abs(cos(radians(d)))**1.5
    seats = lambda d, r: GREY if r % 6 else ['b9bfc1']
    s = Stadium(14.8, (-3.9, 3.4), (-3.9, 3.4, 55, 94, 2.5), (-7.8, 6.2, 119, 106.5, 2), 4.2, rim, seats, 2026)
    s.rows = 8
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(deck=.72)
    s.facade(levels=(0, 5, 10), closed=.2)
    SILVER = ['c3c8ca', 'bcc2c5', 'c9cdce']
    s.roof(122, 235, 20, .1, .86, 9.5, 4.5, SILVER, edge='eceeec', taper=.35, panels=(4, 15))
    s.roof(-56, 57, 20, .12, .97, 9.5, 4.5, SILVER, edge='eceeec', taper=.35)
    s.ground('b8604c')
    s.board(92, 20)
    s.gate(180, 34)
    s.gate(0, 24)
    s.save('gwangju-g-stadium')
