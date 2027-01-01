"""Bucheon Velodrome: sage green banked track, folded white roof over the finish straight, grey blue terrace on the hill side.

Bands, terraces, roof place and colours follow the satellite picture. Banking,
heights and masts are estimates. See velodrome_kit.py.
"""
from velodrome_kit import Velodrome, F

GREY, BLUE = ['c9c7c0', 'c2c0b8', 'cfcdc6'], ['98a7ad', '8c9ba2', 'a5b2b6']
WEST = [(-36, -36), (-28, -43), (-10, -50.5), (8, -53), (47, -53), (60, -51.5), (75, -46), (88, -36)]
EAST = [(-41, 47), (-30, 59), (-10, 65.5), (20, 68.5), (40, 68), (55, 65), (70, 60), (84, 52), (90, 45)]
HUTS = [(-19.5, 14, 5.5, 14, F+3.4), (60, 48, 8, 9, 14)]


def velodrome():
    v = Velodrome(0, (1.5, 25.5), 25, (28.5, 53.5), (34, 60), (45.5, 72.5), seed=1981)
    v.rows = lambda y, r: BLUE if r % 4 < 3 else GREY
    return v


def terraces(v):
    v.terrace(WEST, 8.6, 6, lambda y, r: GREY)
    v.terrace(EAST, 10.5, 9, v.rows)


def site():
    v = velodrome()
    v.mats, v.stone, v.steel = [], Mute(), Mute()
    terraces(v)
    return v.site(HUTS)


class Mute:
    def face(self, *a):
        pass


if __name__ == '__main__':
    v = velodrome()
    v.begin()
    v.track(['93b593', '8fb190', '97b897'], '7a5747', lines=(('2f3436', .05), ('b0463a', .2), ('e0ddd0', .45)))
    v.infield('ab8d62')
    v.loop('7d5a4a', 0, 28, 14.5, 48, 4.6)
    v.loop('d9d6cd', 0, 1, 9.5, 20.5, 2.2, up=.2, fill='8d7a4e')
    terraces(v)
    v.shelter(-53, -38.5, 8.5, 47, 13.2, 7, ('eeece5', 'dcdad3'))
    v.house(*HUTS[0], '9aa9b2', '6d9cc0')
    v.house(*HUTS[1], 'cfccc3', 'dedcd4')
    v.board(2, -52)
    v.masts(((-49, -18), (-46, 82), (56, 78), (57, -36)))
    v.save('bucheon-velodrome')
