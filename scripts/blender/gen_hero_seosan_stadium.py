"""Seosan Stadium: grass terraces in a ring of earth, an orange roof with blue seats beside it on the west side.

Rings, turn, seat colours and the place of the roof follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Stadium

GRASS = ['7f7a4c', '787448', '868152']
BLUE = ['7d9bb4', '738faa', '87a5bd']


def stadium():
    rim = lambda d: 9.6
    seats = lambda d, r: BLUE if 146 < d < 222 else GRASS
    s = Stadium(16, (7.6, 1), (8.9, 1.1, 64.8, 93, 2.41), (2.7, 3.7, 90, 113, 2), 1.6, rim, seats, 2002)
    s.rows = 5
    return s


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=.8)
    s.bank(8)
    s.ground('4a706c', 'b56248', 'dbc3b8')
    s.roof(158, 206, 11, .2, 1.02, 8, 4.5, ['e0805c', 'd97752', 'e68a67'], edge='e9d9cf')
    s.board(92, 18, lift=1.2, tall=6.5)
    s.masts((40, 140, 228, 318), 32, 1.1)
    s.save('seosan-stadium')
