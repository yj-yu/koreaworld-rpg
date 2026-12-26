"""Songam main stadium in Chuncheon: oval bowl with a coloured side each and a pleated white roof on the west side.

Rings, seat colours, the lettering, the roof with its eleven sheets and the
temporary rows on the track follow the satellite picture. Heights, facade and
masts are estimates. See gyeonggi_stadium_kit.py.
"""
from math import cos, pi, radians

from gyeonggi_stadium_kit import Placed, Stadium

ORANGE, GREEN = ['d2894f', 'c97f47', 'da935a'], ['6d9f52', '649549', '78a95d']
BLUE, YELLOW = ['5273a8', '4a699c', '5b7db2'], ['b59d4a', 'aa9342', 'bfa855']


def stadium():
    # The southern stand is only 12 m deep and stays low.
    rim = lambda d: 15.8-4.6*max(0, cos(radians(d-270)))**3
    seats = lambda d, r: BLUE if d < 46 or d > 312 else GREEN if d < 131 else ORANGE if d < 232 else YELLOW
    s = Stadium(0, (8, -5), (8, -4.5, 71, 92.5, 2.6), (0, -.5, 97.5, 108.5, 2.2), 2.4, rim, seats, 2009)
    s.rows = 7
    return s


def rows(s, x, y, turn, width, n, colors, rise=.55, blocks=8, high=.6):
    """Temporary rows on a steel frame, front edge at (x, y), rising along local +y."""
    stone, steel, _ = [Placed(m, turn, x, y) for m in s.mats]
    for r in range(n):
        w = width(r)
        h = s.FIELD+high+rise*r
        for b in range(blocks):
            u0, u1 = -w/2+w*b/blocks, -w/2+w*(b+1)/blocks
            stone.face(colors(u0+w/blocks/2, r), [(u0+.35, r*.95, h), (u1, r*.95, h), (u1, (r+1)*.95, h), (u0+.35, (r+1)*.95, h)])
            stone.face('8e9294', [(u0, r*.95, h), (u0+.35, r*.95, h), (u0+.35, (r+1)*.95, h), (u0, (r+1)*.95, h)])
        stone.face('767c80', [(-w/2, r*.95, h-(rise if r else high)), (w/2, r*.95, h-(rise if r else high)), (w/2, r*.95, h), (-w/2, r*.95, h)])
        if r+1 == n or width(r+1) < w-.1:
            back = (r+1)*.95
            stone.face('6a7074', [(w/2, back, s.FIELD), (-w/2, back, s.FIELD), (-w/2, back, h), (w/2, back, h)])
        for e in (-1, 1):
            q = [(e*w/2, r*.95, s.FIELD), (e*w/2, (r+1)*.95, s.FIELD), (e*w/2, (r+1)*.95, h), (e*w/2, r*.95, h)]
            stone.face('6a7074', q if e > 0 else q[::-1])


# Boxes round both temporary stands, x east and y north: x0, x1, y0, y1, height over the field
EXTRA = ((48.6, 56.2, -62, 50, 4.6), (-21, 36, 52.5, 73, 5), )

if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.stands(wall=1.1)
    s.write('CHUN CHEON', 0, .62, 'e3e6e8')
    s.facade(levels=(0, 5), closed=.3)
    s.ground('4f7a66', 'a25d52', 'd6c6bf')
    s.pleats(153, 209, 11, .46, 24.5)
    blue = lambda u, r: s.rng.choice(ORANGE if -9 < u < 13 else BLUE)
    rows(s, 48.6, -6, -pi/2, lambda r: 112, 8, blue, blocks=14)
    grey = lambda u, r: ['a4a7a7', '9b9e9e', 'adb0b0'][r % 3]
    rows(s, 7.5, 52.8, 0, lambda r: 57 if r < 6 else 46 if r < 13 else 24, 21, grey, .26, 8)
    s.board(270, 22, lift=2.5)
    s.masts((40, 140, 222, 318), 36, 1.07)
    s.gate(182, 34)
    s.save('chuncheon-songam-stadium')
