"""Uijeongbu Stadium: oval bowl under a ring of dark roof panels with a white front edge, on a raised brown walk.

Rings, turn, the two slits in the roof and seat colours follow the satellite
picture. Heights, facade and masts are estimates. See gyeonggi_stadium_kit.py.
"""
from gyeonggi_stadium_kit import Stadium

TEAL, PLUM = ['7fb0a2', '8bbbad', '74a596'], ['6a6784', '75728f', '605d78']


def stadium():
    rim = lambda d: 15
    seats = lambda d, r: PLUM if r > 3 and (d < 60 or d > 300) else TEAL
    # turned frame: pitch centre (15, 3.8) and the ring centre (11.5, 4.4)
    return Stadium(48.3, (15, 3.8), (13.5, 4, 57, 95, 2.4), (11.5, 4.4, 104, 118, 2), 2.9, rim, seats, 1979)


SKIRT = (11.5, 3, 126, 140, 2)

if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands()
    s.deck(SKIRT, 4.2, '8a7566')
    s.facade(levels=(4.2, 8.8), closed=.25)
    SLATE = ['6b7079', '646973', '737882']
    s.roof(-63, 63, 26, .2, 1, 6, 4.2, SLATE, edge='e9ebea')
    s.roof(67, 293, 46, .2, 1, 6, 4.2, SLATE, edge='e9ebea')
    s.ground('6fa08c')
    s.board(90, 20, lift=9)
    s.masts((40, 140, 220, 320), 40)
    s.gate(180, 30, high=9)
    s.save('uijeongbu-stadium')
