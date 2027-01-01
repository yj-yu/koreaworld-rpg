"""Anseong Service Area, Seoul direction. Metres, front (south-west) toward -Y.

Plan and roofs follow a satellite picture: a slate-coloured food hall forward
at the north end, a glazed hall behind it, then a long low row whose back roof
carries brown hipped rooms, with a brown skirt roof, a shop strip and a white
canopy along the walk. Heights come from shadow lengths. Fronts are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rest_area_kit import Site, fresh

WHITE, BEIGE, SLATE, BROWN, DARK = 'e4e5e0', 'c9c4b8', '5f6b68', '6e5a50', '4a5254'


def food_hall(s):
    """Three slate roofs side by side, seams running to the front."""
    s.mass(BEIGE, -60.5, -30, 0, 20, 6.4, roof=SLATE, lip=.1, cap=DARK)
    s.mass(BEIGE, -71, -60.5, 5, 19.5, 5.2, roof='8a938f', lip=.1, cap=DARK)
    s.sheet(s.stone, [SLATE, '66726f'], -61, -39, [(20.6, 6.35), (5.5, 7.6)], 11, DARK, .1)
    s.sheet(s.stone, ['3d4a4c', '445255'], -39, -29.6, [(20.6, 6.35), (5.5, 7.6)], 5, DARK, .1)
    s.sheet(s.stone, ['87918c', '7f8a85'], -71.5, -61, [(20.2, 5.2), (5, 5.9)], 5, '6f7975', .1)
    for x, w in ((-61, 0), (-29.6, 1)):
        s.gable('b9b4a7', x+(.35 if not w else -.35), [(20, 6.4), (5.5, 7.5)], 6.2, w)
    s.box(s.stone, BEIGE, -60.5, -30, 5.2, 5.5, 6.2, 7.5)
    s.box(s.stone, 'b5b2a6', -68, -64, -13, 5, s.base, 5)
    s.box(s.stone, '9ea39d', -68.2, -63.8, -13.2, 5.2, 5, 5.2)
    f = s.side(-60.5, -30, 0, 20, 'S')
    s.shopfront(f, .6, 29.9, 0, 5, 2.44, .6, doors=(3, 4, 8, 9), rail=2.7)
    f.ledge(s.stone, DARK, 0, 30.5, 5, 6.3, .5)
    g = s.side(-71, -60.5, 5, 19.5, 'S')
    s.shopfront(g, .6, 9.9, 0, 4, 2.3, .5, doors=(1,))
    for k in 'EW':
        b = s.side(-71 if k == 'W' else -60.5, -30, 5, 19.5, k)
        s.windows(b, 1.5, 13, 1.1, 3.6, 5, 1.7, .4)
    s.canopy(-58, -33, 20, 23.4, 3.7, 3.95, WHITE)
    s.posts([-57+5.75*i for i in range(5)], 22.8, 0, 3.7, .2, DARK)


def glass_hall(s):
    """Solar panels and a ribbed glass roof over the hall behind."""
    s.mass(BEIGE, -57, -21, -14, .2, 7, lip=.3, roof='a9aca6')
    s.mass(BEIGE, -53.5, -46.5, -19, -14, 5.2)
    for a, b in ((-13.4, -7.6), (-6.4, -.8)):
        s.sheet(s.glass, ['3f5a70', '486580', '3a5368'], -56.6, -47.2, [(b, 7.1), (a, 8)], 8, 'aab6bd', .07)
    s.box(s.stone, WHITE, -57, -47, -7.4, -6.6, 7, 7.5)
    s.sheet(s.glass, ['5b7f93', '6a8ea1', '54778b', '6385a0'], -46.4, -21.2, [(0, 7.3), (-6.8, 8.7), (-13.6, 7.3)], 21, 'b7c4c9', .06)
    for i in range(8):
        x = -46.4+3.56*i
        for a, b in (((0, 7.5), (-6.8, 8.9)), ((-6.8, 8.9), (-13.6, 7.5))):
            s.stone.face('f0f1ee', [s.pt(*p) for p in [(x, a[0], a[1]), (x+.28, a[0], a[1]), (x+.28, b[0], b[1]), (x, b[0], b[1])]])
        s.box(s.stone, 'f0f1ee', x, x+.28, -.1, .3, 6.8, 7.6)
    for k in 'EW':
        b = s.side(-57, -21, -14, .2, k)
        s.windows(b, 1, 13, 4, 6, 5, 1.8, .3)


def row(s):
    """Long shop row: skirt roof, flat strip and the rooms behind."""
    s.mass(BEIGE, -30, 76.5, 0, 10, 4.9, roof='bcb6a8', lip=.15)
    s.mass(BEIGE, -21, 74, -12.4, 1, 6.6, roof='d9d6cb', lip=.45, cap='e6e4dc')
    # Brown skirt roof with white frames.
    s.sheet(s.stone, ['5b4d47', '64544d', '554843'], -61, -20, [(5.2, 7.5), (.2, 8.3)], 14, '4b403c', .08)
    s.sheet(s.stone, ['5b4d47', '64544d', '554843'], -20, 76.4, [(5.1, 5.2), (.8, 7.1)], 32, 'a59f95', .13)
    s.gable(BROWN, 76.2, [(5.1, 5.1), (.8, 7)], 4.7, 1)
    # Dark panels on the strip.
    for x in (-18, -11, -4, 5, 14, 22, 31, 38):
        s.box(s.glass, '414b4d', x, x+3, 6, 9.4, 4.7, 5.05)
    f = s.side(-30, 76.5, 0, 10, 'S')
    s.shopfront(f, .3, 106.2, 0, 3.5, 3.03, .62, doors=(3, 4, 10, 11, 17, 18, 24, 25, 31, 32), rail=2.5)
    f.ledge(s.stone, 'd6d3c8', 0, 106.5, 3.5, 4.95, .18)
    for i in range(18):
        f.ledge(s.stone, ['8c8a80', '9a7d5c', '77827f'][i*7 % 3], 1+5.9*i, 4.4, 3.75, 4.6, .3)
    e = s.side(-30, 76.5, 0, 10, 'E')
    s.windows(e, 1, 9, 1.2, 3, 3, 1.8)
    n = s.side(-21, 74, -12.4, 1, 'N')
    s.windows(n, 2, 93, 3.7, 5, 20, 1.8)
    # White canopy, open for a stretch in the middle.
    for a, b in ((-30, 1.5), (22.5, 77)):
        k = round((b-a)/3)
        s.sheet(s.stone, ['f3f3ef', 'eceee9'], a, b, [(14.3, 3.6), (12.2, 3.95), (10, 3.75)], k, 'c6c9c4', .1)
        s.posts([a+.4+(b-a-.8)*i/(k//2) for i in range(k//2+1)], 13.9, 0, 3.55, .16, 'c9ccc8')
        for i in range(k//2):
            s.box(s.glow, 'efdcb4', a+2+6.05*i, a+3.3+6.05*i, 11.9, 12.1, 3.55, 3.62)
    s.box(s.stone, 'b9b6aa', 1.5, 22.5, 10, 13.6, 3.5, 3.72)
    s.posts([3+6*i for i in range(4)], 13.2, 0, 3.5, .16, 'c9ccc8')


def roof_rooms(s):
    s.mass('b7a99b', -13, -4.2, -14, -6.6, 9.6, lo=6, roof='7d6256', cap='8a6c5f', lip=.2)
    s.mass('b7a99b', .8, 9, -13.4, -5, 10, lo=6, roof='8b6a5c', cap='8a6c5f', lip=.2)
    s.box(s.stone, '8a6c5f', 1.5, 6.5, -5, .4, 6, 7.6)
    s.mass('b9ada0', 26, 41.5, -7.5, 1.8, 10.2, lo=6, lip=.1)
    s.hip('8a6152', 26, 41.5, -7.5, 1.8, 10.2, 12.4, .6, '74524a')
    for b, n in ((s.side(26, 41.5, -7.5, 1.8, 'S'), 5), (s.side(26, 41.5, -7.5, 1.8, 'W'), 3)):
        s.windows(b, .8, b.width-.8, 7.6, 9.4, n, 1.8, .5)
    s.box(s.stone, 'e9e9e4', 25.4, 42.6, 2.2, 2.5, 6.6, 7.3)
    s.box(s.stone, WHITE, 50.5, 54, -13, -6.5, 6, 8.3)
    s.hip(BROWN, 54.4, 59, -18, -8, 5, 7.4, .3)
    s.box(s.stone, BEIGE, 54.4, 59, -18, -8, s.base, 5)
    # Rear sheds with ribbed roofs.
    s.mass('b9b7ab', 59, 73, -17.6, -12, 4.6, roof='c9c8b6', lip=.1)
    s.box(s.stone, '55705c', 59, 71, -12, -8.6, s.base, 4.4)
    # Brown end frame.
    s.sheet(s.stone, ['7b5b4e'], 71, 76.2, [(5, 5.3), (-8.4, 7.2)], 4, 'e4e2da', .14)
    for x, d, n in ((10.5, -10, 2), (43.5, -9.5, 2), (60, -5, 3)):
        s.plant(x, d, 6.15, n, 2)
    s.duct(12, 24, -4.5, 6.15)
    s.box(s.stone, WHITE, 64, 65, -8, 0, 6.1, 7)


def forecourt(s):
    s.deck(-73, -30, 19.4, 24.4)
    s.deck(-30, 78, 10, 16.4)
    s.steps(-52, -44, 24.4, 1.16)
    s.steps(-4, 4, 16.4, .66)
    s.steps(30, 38, 16.4, .66)
    s.railing(-72.6, -52.6, 24.2)
    s.railing(-43.4, -30.4, 24.2)
    for i in range(6):
        s.table(8.5+2.6*i, 15 if i % 2 else 12, 'b5704f' if i % 3 == 0 else None)
    s.vending(46, 11, 6)
    s.vending(-29, 11, 4)
    for x in (9, 58, 70):
        s.bins(x, 15.6)
    for x in (-24, -16, 42, 62):
        s.planter(x, x+4.4, 14.9, 16.1)


if __name__ == '__main__':
    fresh()
    s = Site(1970, base=-4.2)
    food_hall(s)
    glass_hall(s)
    row(s)
    roof_rooms(s)
    forecourt(s)
    s.save('rest-anseong')
