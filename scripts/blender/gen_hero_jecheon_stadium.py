"""Jecheon Stadium: a pastel colour on each side of the ring and a white framed canopy over the green main stand.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, radians

from gyeonggi_stadium_kit import Stadium

SKY, MINT = ['a9c1d6', '9fb8cf', 'b4cadc'], ['b4c29d', 'aab993', 'becba9']
BLUE, CREAM, GREEN = ['4f7b9a', '477290', '5985a4'], ['d6b886', 'cbad7c', 'dec294'], ['4a8a62', '427f59', '54956c']


def stadium():
    rim = lambda d: 10.8+1*cos(radians(2*d))
    seats = lambda d, r: MINT if d < 63 or d > 306 else SKY if d < 128 else CREAM if d < 164 else GREEN if d < 200 else CREAM if d < 238 else BLUE
    s = Stadium(18.4, (-10.8, 5.7), (-14.1, 6.6, 60.5, 93.2, 2.65), (-16.7, 6.6, 79.2, 112.1, 2.31), 1.8, rim, seats, 1981)
    s.rows = 6
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1)
    s.facade(levels=(0, 4.4), closed=.5)
    s.ground('8a9a6c', 'bb5f4d', 'dcc4bb')
    s.pleats(168, 198, 7, .2, 18.5, slope=4, fold=.8)
    s.board(268, 20, lift=1.5)
    s.masts((40, 140, 222, 318), 32, 1.08)
    s.gate(182, 24)
    s.save('jecheon-stadium')
