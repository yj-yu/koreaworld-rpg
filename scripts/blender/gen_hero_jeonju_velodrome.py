"""Jeonju Velodrome: grey track with a mint band along its foot, white terraces on both straights and a small main stand.

Bands, terraces, the stand and the colours follow the satellite picture. Banking,
heights and masts are estimates. See velodrome_kit.py.
"""
from gen_hero_bucheon_velodrome import Mute
from velodrome_kit import Velodrome, F

WHITE, NAVY = ['d2d4da', 'cacdd4', 'd8dadf'], ['6770a8', '5d669d', '737cb2']
WEST = [(-46, -44), (-40, -51), (-30, -56), (-12, -61), (0, -63), (22, -62.5), (40, -58.5), (50, -51), (53, -41)]
EAST = [(-47, 44), (-40, 48), (-28, 53), (-10, 57.5), (10, 58), (28, 55), (42, 51), (53, 42)]
HUTS = [(-28, -10, 5, 6, F+3.2), (0, 40.5, 40, 3, F+3)]


def velodrome():
    return Velodrome(25, (0, 1.5), 22, (30.5, 61), (32, 62.8), (45, 75), low=1.4, high=4.8, seed=1991)


def terraces(v):
    v.terrace(WEST, 6.4, 5, lambda y, r: NAVY if -20 < y < 24 and r < 4 else WHITE)
    v.terrace(EAST, 6, 5, lambda y, r: WHITE)


def site():
    v = velodrome()
    v.mats, v.stone, v.steel = [], Mute(), Mute()
    terraces(v)
    return v.site(HUTS)


if __name__ == '__main__':
    v = velodrome()
    v.begin()
    v.track(['a4aaa9', 'a0a6a5', 'a8aead'], '5f6664', inside='9ccfc5', lines=(('2f3436', .06), ('b0463a', .2), ('4a6fa8', .45)))
    v.infield('77736c')
    v.loop('9ccfc5', 3, -22, 10, 19.5, 3, fill='77736c')
    v.loop('c2c0b8', 3, -14, 22, 41, .25)
    terraces(v)
    v.shelter(-64, -52, -11, 17, 11, 6, ('6f6d66', '7b7972'), fold=.4)
    v.house(*HUTS[0], '8f97b0', '5c648c')
    v.house(*HUTS[1], 'a9afb6', '9aa3ac')
    v.masts(((-54, -40), (-50, 56), (47, 50), (48, -48)))
    v.save('jeonju-velodrome')
