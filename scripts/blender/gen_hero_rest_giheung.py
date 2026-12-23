"""Giheung Service Area, Busan direction, Yongin. Metres, front (east) toward -Y.

Plan and roofs follow a satellite picture: a long hall under a blue metal roof
with a beige flat-roofed block behind it, a glass atrium with louvred roof and
a pale wing with a slanting glass front and two roof wells. Heights come from
shadow lengths; storey rhythm, cladding and shopfronts are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rest_area_kit import Site, fresh

PANEL, DARK, TRIM, BEIGE, BLUE = 'd9dad5', '56605f', 'f0f1ed', 'd3cbbb', '4f7fb6'
TEAL = ['56807f', '628c8a', '4c7475', '6b9693']


def blue_hall(s):
    s.mass(PANEL, -53, 17.6, -3.4, 11.4, 7.4, lip=.1)
    s.sheet(s.stone, [BLUE, '4a79af', '5485bc'], -53, 17.8, [(12.4, 7.5), (-3.6, 9.2)], 36, '44719f', .07)
    s.sheet(s.stone, [BLUE, '4a79af'], -59.5, -53, [(2.6, 8.55), (-3.6, 9.2)], 3, '44719f', .07)
    s.box(s.stone, PANEL, -59.3, -53, -3.5, 2.6, s.base, 8.5)
    s.box(s.stone, TRIM, -53, 17.8, 12.2, 12.6, 6.8, 7.7)
    s.gable(PANEL, 17.5, [(11.4, 7.5), (-3.4, 9)], 7, 1)
    s.box(s.stone, PANEL, -53, 17.6, -3.6, -3.3, 7, 9.05)
    s.windows(s.side(-53, 17.6, -3.6, 11.4, 'N'), 2, 68, 7.4, 8.6, 17, 2.2)
    f = s.side(-53, 17.6, -3.4, 11.4, 'S')
    s.shopfront(f, .5, 70.1, 0, 4.1, 2.4, .6, doors=(3, 4, 12, 13, 21, 22, 27), rail=2.6)
    f.ledge(s.stone, TRIM, 0, 70.6, 4.1, 4.9, .3)
    for i in range(12):
        f.ledge(s.stone, ['7c8785', '8f7457', '6b7d88'][i*5 % 3], 1+5.8*i, 4.5, 4.2, 4.8, .42)
    s.shopfront(f, .5, 70.1, 5.2, 6.8, 2.4, .25, rail=2, frame='8f9695')
    # Pale south end block with its parapet.
    s.mass(BEIGE, -63, -53, 2.6, 12, 8.6, roof='dcd6c8', cap=TRIM)
    b = s.side(-63, -53, 2.6, 12, 'S')
    s.shopfront(b, 1, 9, 0, 3.6, 2.6, .5, doors=(1,))
    s.windows(b, .8, 9.2, 5.2, 7, 3, 2)
    w = s.side(-63, -53, 2.6, 12, 'W')
    s.windows(w, .8, 8.6, 5.2, 7, 3, 1.8)
    s.mass(BEIGE, -65, -61.4, -12.6, 0, 5.4, roof='c4bcab')


def rear_block(s):
    s.mass(BEIGE, -59, 12.6, -19, -6, 7.6, roof='d4ccbb', cap='e0dacd')
    s.mass(BEIGE, -33, -14.2, -20.4, -14.4, 10.2, lo=6.6, roof='d9d2c3', cap='e6e1d6')
    s.mass(BEIGE, 5.4, 12.6, -20, -13, 9.4, lo=s.base, roof='d9d2c3')
    s.mass(BEIGE, -58.6, -52.6, -20, -14.6, 9.4, lo=6.6, roof='d9d2c3')
    s.box(s.stone, BEIGE, -53, 12.6, -6, -3.3, s.base, 5.6)
    s.top('6f6f69', -53, 12.6, -6, -3.6, 5.62)
    s.windows(s.side(-59, 5.4, -19, -6, 'N'), 2, 62, 4.6, 6, 14, 1.8)
    s.windows(s.side(-59, 5.4, -19, -6, 'N'), 2, 62, 1.2, 2.8, 14, 1.8)
    s.windows(s.side(-59, 12.6, -19, -6, 'W'), 1, 12, 4.6, 6.2, 4, 2)
    s.plant(-32, -9.6, 7, 3, 2.2)
    s.plant(-20, -9.6, 7, 2, 2.2)
    s.plant(3.5, -10, 7, 2, 2)
    s.plant(-49, -10, 7, 2, 2.4)
    s.duct(-44, -34, -12.6, 7)
    for x in (-10, -4):
        s.box(s.stone, 'c1baa9', x, x+1.4, -17, -15.6, 6.9, 8.4)
    s.box(s.stone, 'a8a89f', 12.6, 17.6, -9, -3.4, s.base, 4.2)
    # Blue lean-to against the slope behind.
    s.box(s.stone, BEIGE, -52, -41.6, -23, -19, s.base, 3)
    s.sheet(s.stone, [BLUE], -52.4, -41.4, [(-19, 3.8), (-23.4, 3)], 5, '44719f', .07)


def atrium(s):
    """Glass street between the two buildings, louvres over the front half."""
    s.mass(PANEL, 17.6, 29.6, -12.6, 11.6, 8.2, lip=.1, roof='4c6262')
    s.sheet(s.glass, TEAL, 17.8, 29.4, [(12.6, 8.4), (0, 10.4)], 6, 'c3cfcd', .09)
    s.sheet(s.glass, [TEAL[2], '456a6b', TEAL[0]], 17.8, 29.4, [(0, 10.4), (-12.8, 8.6)], 6, '7d9391', .09)
    for i in range(9):
        d = 1.2+1.3*i
        h = 10.4-2*d/12.6
        s.box(s.stone, 'dfe4e1', 17.9, 29.3, d-.09, d+.09, h+.1, h+.34)
    for k, x in (('E', 29.5), ('W', 17.7)):
        s.gable(['5d7f80']*2+['7fa09f']*3, x, [(12, 8.4), (0, 10.3), (-12.4, 8.6)], 7.4, k == 'E', s.glass)
    f = s.side(17.6, 29.6, -12.6, 11.6, 'S')
    s.shopfront(f, .15, 11.85, 0, 8, 1.95, .8, doors=(2, 3), rail=2.7)
    for h in (4.2, 6.1):
        f.ledge(s.glass, 'c3cfcd', 0, 12, h, h+.1, .2)
    f.ledge(s.stone, TRIM, 0, 12, 8, 8.5, .9)
    f.ledge(s.stone, DARK, 2.4, 7.2, 3, 3.24, 2.6)
    f.ledge(s.glow, 'efdcb4', 4, 4, 2.95, 3, 1.6)
    s.shopfront(s.side(17.6, 29.6, -12.6, 11.6, 'N'), .3, 11.7, 0, 7.6, 2.3, .4, doors=(2,), rail=2.7)


def north_wing(s):
    top = 6.4
    s.mass(PANEL, 29.6, 61, 0, 9, top, roof='d7d4ca')
    s.mass(PANEL, 42.4, 51, -9.4, 0, top, roof='d7d4ca')
    s.mass(PANEL, 29.6, 32.4, -8, 0, top, roof='d7d4ca')
    s.mass(PANEL, 59.8, 61.2, -9.6, 0, top, roof='d7d4ca')
    for a, b in ((32.4, 42.4), (51, 59.8)):
        # Roof well with white screen frames round a sunk plant deck.
        s.mass('c4c6c1', a, b, -10.6, 0, 4.4, roof='6d7472', lip=.2)
        for x in (a+.2, (a+b)/2, b-.4):
            s.box(s.stone, TRIM, x, x+.24, -10.6, -.3, 6.3, 6.6)
        for k in range(8):
            d = -10.4+1.36*k
            s.box(s.stone, TRIM, a+.4, (a+b)/2-1.4, d, d+.16, 6.35, 6.55)
        for x in (a+.2, b-.4):
            for d in (-10.5, -5.4):
                s.box(s.stone, TRIM, x, x+.24, d, d+.24, 4.2, 6.4)
        s.plant((a+b)/2+.3, -6, 4.2, 1, 3.4)
    # Pale raised roof, then glass sloping down to the walk.
    s.box(s.stone, 'c9c7bd', 34, 56, 2.4, 9, top-.2, 8)
    s.sheet(s.stone, ['e2dfd5', 'dbd8ce'], 33.6, 56.4, [(9.2, 7.7), (2, 8.6)], 8, 'c8c5ba', .06)
    s.sheet(s.glass, TEAL, 30, 61, [(13, 4.2), (9, 7)], 16, 'c3cfcd', .08)
    s.box(s.stone, 'c9c7bd', 29.6, 61, 8.6, 9.1, 6, 7)
    s.mass(PANEL, 29.8, 61, 9, 12.4, 4.1, lip=.05)
    s.gable(TEAL[0], 60.8, [(12.8, 4.2), (9, 6.9)], 4, 1, s.glass)
    f = s.side(29.8, 61, 9, 12.4, 'S')
    s.shopfront(f, .3, 30.9, 0, 3.8, 2.35, .6, doors=(2, 3, 9, 10), rail=2.5)
    f.ledge(s.stone, TRIM, 0, 31.2, 3.75, 4.15, .7)
    e = s.side(29.6, 61.2, -9.6, 12, 'E')
    s.windows(e, 4, 20, 1.6, 3.2, 5, 2, .4)
    s.windows(s.side(29.6, 61.2, -10.6, 9, 'N'), 1, 30, 1.7, 3.2, 9, 1.8)


def forecourt(s):
    ochre = dict(color='b9a35f', edge='8a867d', joint='a08c50')
    s.deck(-63.5, 29.8, 11.4, 17.4, **ochre)
    s.deck(29.8, 63, 12.4, 17.4, **ochre)
    s.steps(-52, -44, 17.4, .99)
    s.steps(4.5, 12.5, 17.4, 1.49)
    s.steps(52, 60, 17.4, 2.31)
    s.railing(-63, -52.6, 17.2)
    s.railing(13.2, 51.4, 17.2)
    for i in range(6):
        s.table(-38+3.8*i, 15.2, '7f9a9a' if i % 2 else None)
    for x in (-10, 34):
        s.vending(x, 12.6 if x < 0 else 13.8, 4)
    for x in (-42, 2, 48):
        s.bins(x, 16.4)
    for x in (-32, -6, 15, 21, 40):
        s.planter(x, x+4, 15.9, 17)
    for x in (-32, -6):
        s.canopy(x, x+8, 11.4, 14.6, 3.05, 3.2, TRIM)


if __name__ == '__main__':
    fresh()
    s = Site(1987, base=-4.6)
    blue_hall(s)
    rear_block(s)
    atrium(s)
    north_wing(s)
    forecourt(s)
    s.save('rest-giheung')
