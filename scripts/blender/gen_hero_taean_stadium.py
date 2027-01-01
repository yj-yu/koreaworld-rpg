"""Taean Stadium: dark planted terraces with pale stairs round a red track and a white tent roof over the main stand.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Stadium

GREEN, STONE = ['59603f', '525939', '616847'], ['c9c3ae', 'bfb9a4']


def stadium():
    rim = lambda d: 7.6
    seats = lambda d, r: STONE if 146 < d < 210 else GREEN
    s = Stadium(25.8, (4, 1.4), (6.6, 1.2, 58.5, 93.3, 3), (5.2, 1.9, 74, 105.8, 2.3), 1.5, rim, seats, 2004)
    s.rows = 4
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=.8)
    s.bank(5, ('6e7152', '686b4d', '747757'))
    s.ground('6fa05a', 'd2553a', 'e4c4b8')
    s.pleats(150, 206, 8, -.05, 15, ('f3f3f0', 'e6e7e4'), 4, 1.6)
    s.masts((40, 128, 222, 318), 32, 1.1)
    s.save('taean-stadium')
