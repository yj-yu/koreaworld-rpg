"""Gapyeong Service Area, Chuncheon direction. Metres, front (west) toward -Y.

Plan and roofs follow a satellite picture: a north half with green roof decks
in two steps, a south half of pale panels with a barrel vault along it, a white
flat strip over the whole front and a skewed kiosk at the south end. Heights
come from shadow lengths; shopfronts, cladding and signs are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rest_area_kit import Site, fresh

WHITE, PANEL, GREEN, DARK, WOOD = 'e9eae5', 'd5d6d0', '3f8a50', '50595a', 'a77f55'


def parapet(s, x0, x1, d0, d1, h):
    """White post and rail edge round a green deck."""
    for a, b, c, d in ((x0, x1, d1-.12, d1), (x0, x1, d0, d0+.12), (x0, x0+.12, d0, d1), (x1-.12, x1, d0, d1)):
        s.box(s.stone, WHITE, a, b, c, d, h-.2, h+.3)
        s.box(s.stone, WHITE, a, b, c, d, h+.85, h+.95)
        n = max(1, round(max(b-a, d-c)/2.5))
        for i in range(n+1):
            x, y = a+(b-a-.12)*i/n, c+(d-c-.12)*i/n
            s.box(s.stone, WHITE, x, x+.12, y, y+.12, h+.3, h+.85)


def north_half(s):
    s.mass(PANEL, -74, 5.6, -11, 6, 8, roof=GREEN, lip=.2)
    s.mass(PANEL, -60, 5.6, -21, -11, 8, roof=GREEN, lip=.2)
    s.mass(PANEL, -59.5, -8.6, -22.2, -6.2, 11.4, lo=7, roof='46925a', lip=.2)
    parapet(s, -74, 5.6, -11, 5.8, 8)
    parapet(s, -59.5, -8.6, -22.2, -6.2, 11.4)
    u = s.side(-59.5, -8.6, -22.2, -6.2, 'S')
    s.shopfront(u, 2, 49, 8, 10.6, 2.6, .35, doors=(4, 12), rail=2.2)
    s.windows(s.side(-59.5, -8.6, -22.2, -6.2, 'W'), 1.5, 14.5, 8.8, 10.3, 4, 2)
    for lo in (1.4, 5):
        s.windows(s.side(-60, 5.6, -21, -11, 'N'), 2, 63, lo, lo+1.7, 15, 2, .25)
    w = s.side(-74, 5.6, -11, 6, 'W')
    s.windows(w, 1, 16, 5, 6.7, 5, 2)
    s.shopfront(w, 1, 9, 0, 3.6, 2.6, .5, doors=(1,))
    s.plant(-50, -17, 11.2, 3)
    s.plant(-20, -18, 11.2, 3)
    s.box(s.stone, 'c3b9a6', -38, -32, -10.4, -7, 11.2, 13.4)
    s.box(s.stone, WHITE, -38.2, -31.8, -10.6, -6.8, 13.4, 13.6)
    s.plant(-24, -8.2, 11.2, 4, 2)
    for i in range(6):
        s.box(s.stone, 'c9cbc6', -72.6, -70.6, -9+1.4*i, -8.2+1.4*i, 7.8, 8.6)


def south_half(s):
    s.mass(PANEL, 5.6, 61.4, -23, -7, 8.6, roof='d2d1c9', lip=.15, cap=WHITE)
    s.mass(PANEL, 5.6, 61.4, -7, 12.4, 6.6, roof='d2d1c9', lip=.15, cap=WHITE)
    for x in (22, 37, 52):
        s.box(s.stone, 'a9aaa3', x, x+.14, -22.6, -7, 8.45, 8.56)
        s.box(s.stone, 'a9aaa3', x, x+.14, 2, 12, 6.45, 6.56)
    # Barrel vault with a glazed end.
    arc = [(-2.4+4.6*cos(pi*i/10), 7.7+3.3*sin(pi*i/10)) for i in range(11)]
    s.sheet(s.stone, ['c3c6c2', 'bcc0bc'], 6, 62, arc, 18, 'aeb3af', .08)
    for x, r in ((61.4, 1), (6.4, 0)):
        s.gable(['5b747c']*2+['8ba0a5']*11, x, arc, 6.4, r, s.glass)
    s.box(s.stone, 'b9bcb7', 6, 62, 2.05, 2.35, 6.4, 7.75)
    for lo in (1.4, 5):
        s.windows(s.side(5.6, 61.4, -23, -7, 'N'), 2, 54, lo, lo+1.6, 12, 2, .25)
    e = s.side(5.6, 61.4, -23, 12.4, 'E')
    s.shopfront(e, 1, 9, 0, 3.6, 2.6, .6, doors=(1,))
    s.windows(e, 20, 34.6, 5, 6.8, 5, 1.8)
    s.duct(45, 51.5, 7.6, 6.45, 1.2)
    s.box(s.stone, '8b8f8b', 50.4, 51.6, 4, 8.2, 6.7, 7.5)
    s.plant(28, -15, 8.4, 3)
    s.box(s.stone, '6f7674', 48, 48.5, -20, -15, 8.4, 9)
    # Low grey hall at the south end and stores on the service road.
    s.mass('b3b8b6', 61.4, 76, 2, 12.6, 4.6, roof='8f9998', lip=.2)
    s.shopfront(s.side(61.4, 76, 2, 12.6, 'S'), .5, 14, 0, 3.6, 2.25, .5, doors=(2, 3))
    s.windows(s.side(61.4, 76, 2, 12.6, 'E'), 1, 9.6, 1.2, 3, 3, 2)
    for a, b in ((10, 14), (20, 25), (33, 56)):
        s.box(s.stone, WHITE, a, b, -28.4 if b < 30 else -25.4, -23, s.base, 3.2)


def front_strip(s):
    """Two-storey white front under one flat roof, with bays and a portal."""
    s.mass(WHITE, -76, 60.6, 6, 13, 7.2, roof='d9d8d0', lip=.15, cap='f2f3ef')
    f = s.side(-76, 60.6, 6, 13, 'S')
    s.shopfront(f, .8, 136, 0, 4, 3, .6, doors=(3, 4, 11, 12, 20, 21, 29, 30, 38, 39), rail=2.6)
    f.ledge(s.stone, DARK, 0, 136.6, 4, 4.25, 2.4)
    for i in range(22):
        f.ledge(s.glow, 'efdcb4', 2.4+6.2*i, 1.3, 3.94, 4, 1.4)
        f.ledge(s.stone, ['7c8785', '9a7d5c', '6d7f70', '8c8a80'][i*3 % 4], 1.2+6.2*i, 4.4, 4.35, 5, .35)
    for a, b in ((4, 58), (70, 132)):
        s.shopfront(f, a, b, 5.25, 6.7, 3, .3, rail=2, frame='8f9695')
    s.fins(f, 59, 69, 4.4, 7.1, .7, .3, ['b08f69', 'a3835f', '967654'], .16)
    s.box(s.stone, '55605f', -60.2, -58.6, 6, 12.8, 7, 7.6)
    # Entrance hall that steps out at the south end.
    s.mass(PANEL, 41.6, 60, 13, 17.4, 4.8, roof='a5aeb0', lip=.15)
    p = s.side(41.6, 60, 13, 17.4, 'S')
    s.shopfront(p, .4, 18, 0, 4.1, 2.2, .7, doors=(2, 3, 5), rail=2.6)
    s.box(s.stone, '8a86a6', 50.6, 55.6, 13.4, 17, 4.7, 4.95)


def kiosk(s):
    k = s.turned(66.5, -15, 66)
    k.mass('9aa09c', 0, 19, 1.2, 6, 3.4, roof='77807d', lip=.1)
    for i in range(6):
        k.box(k.stone, 'f0f1ed' if i % 2 else 'dfe1dc', .2+3.1*i, 3.1+3.1*i, -2, 1.2, k.base, 3.6)
    s.box(s.stone, WHITE, 63, 69, -2.2, -.6, s.base, 3)


def forecourt(s):
    s.deck(-76, 76, 12.4, 18.6, color='b9a08c', edge='8a867d', joint='a08a78')
    s.steps(-48, -40, 18.6, 1.49)
    s.steps(-2, 6, 18.6, .99)
    s.steps(38, 41.4, 18.6, .99)
    s.railing(-75.6, -48.6, 18.4)
    s.railing(-39.4, -2.6, 18.4)
    # Round food stalls and parasols on the walk.
    for i in range(5):
        x = -67+2.4*i
        s.box(s.stone, 'd9c98f', x-.9, x+.9, 15, 16.8, 0, 2.3)
        s.hip('e6dcae', x-.9, x+.9, 15, 16.8, 2.3, 3, .2, 'cfc38f')
    for x, c in ((-24.5, 'c07a63'), (-8, 'd0a24e'), (-4, 'd0a24e')):
        s.box(s.stone, WHITE, x-1.2, x+1.2, 14.6, 17, 0, 2.4)
        s.hip(c, x-1.2, x+1.2, 14.6, 17, 2.4, 3.4, .3)
    for i in range(4):
        s.table(-20+3*i, 16.2)
    for i in range(6):
        s.table(9+3.2*i, 16.2, 'b5704f' if i % 2 else '6f8a78')
    s.vending(30, 14, 5)
    for x in (-52, 7, 36.4):
        s.bins(x, 17.8)
    for x in (62, 69):
        s.planter(x, x+5, 16.6, 18)


if __name__ == '__main__':
    fresh()
    s = Site(2009, base=-6)
    north_half(s)
    south_half(s)
    front_strip(s)
    kiosk(s)
    forecourt(s)
    s.save('rest-gapyeong')
