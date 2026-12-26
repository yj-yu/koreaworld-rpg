"""Yangyang Stadium: low pastel seats along a blue green apron and a large white roof over the main stand on the west side.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Stadium

MINT, PINK, CREAM, SKY = ['a9d0ca', '9fc7c1'], ['dcc3c6', 'd3b9bc'], ['e2ddb4', 'd9d4aa'], ['b9cbe4', 'afc2db']


def stadium():
    rim = lambda d: 6.4
    seats = lambda d, r: CREAM if d < 5 or d > 318 else SKY if d < 58 else PINK if d < 92 else MINT if d < 128 else CREAM if d < 160 else SKY if d < 232 else PINK if d < 275 else MINT
    s = Stadium(-5, (17.3, -2.5), (17.2, -1.8, 59.3, 93, 3), (16.8, -1.1, 67.4, 101.5, 2.8), 1.6, rim, seats, 2006)
    s.rows = 4
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=.9)
    s.facade(levels=(0,), closed=.7, fins=False)
    s.ground('3f7e80', 'cc6a50', 'e2cbc2')
    s.board(274, 16, lift=1.2, tall=6)
    s.masts((40, 140, 222, 318), 32, 1.12)
    s.gate(178, 54, 21, 11.5, 'c9c7bf')
    s.save('yangyang-stadium')
