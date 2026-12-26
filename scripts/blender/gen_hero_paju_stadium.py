"""Paju Stadium: open oval bowl in a hollow, seats coloured by side with PAJU CITY written in the eastern ones.

Rings, seat colours, the lettering and the white hall at the south end follow
the satellite picture. Heights, facade and masts are estimates. See
gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Stadium

LIME, BLUE = ['86cf5c', '79c152', '93d66b'], ['7f98a4', '88a0ab', '77909c']
FOREST, OCHRE, CREAM = ['315a45', '2b513e', '3a654e'], ['c8a450', 'bb984a', 'd3b05e'], ['dcd9cf', 'd3d0c6']


def stadium():
    rim = lambda d: 16.5
    def seats(d, r):
        if r < 2 and 60 < d < 250:
            return CREAM
        return BLUE if d < 58 or d > 318 else LIME if d < 132 else FOREST if d < 222 else OCHRE
    s = Stadium(0, (-14, 2.3), (-13, 3, 65, 101, 2.6), (-11.8, 4.5, 97, 124, 2.15), 4, rim, seats, 2002)
    s.rows = 8
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands()
    s.write('PAJU CITY', -5, 1.3, '1d2a33')
    s.facade(levels=(0, 5, 10))
    s.ground('3f7f69', '94707a', 'cfc3c6')
    s.board(265, 24, lift=2.4)
    s.masts((38, 142, 218, 322), 38)
    s.gate(270, 40, high=6)
    s.gate(182, 26)
    s.save('paju-stadium')
