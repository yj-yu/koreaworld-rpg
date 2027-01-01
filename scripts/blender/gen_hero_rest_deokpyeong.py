"""Deokpyeong Eco Service Area, Icheon. Metres, front (south) toward -Y.

Plan and roofs follow a satellite picture (about half a metre per pixel): a
113 m bar along the expressway car park, a second long bar turned 45 degrees
up the slope for the upper car park, a deck and a glazed passage between the
two, roof terraces at the west end and a comb-shaped east end. Board-marked
concrete, dark glass and timber louvres are the known character; storey
rhythm and heights are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rest_area_kit import Site, fresh

CONC, SEAM, WOOD, DARK, SLAB, ROOF, BLUE = 'aeaca5', '96948d', 'a27a4f', '4a4d4c', 'd6d5cf', '6c7a6b', '4f79ad'
SLATS = ['a47c50', '94703f', 'b1885a', '8c6a45', 'a98455']
DECK = 'c1b299'


def flat_roof(s, x0, x1, d0, d1, h, seams=()):
    """Grey-green field inside a pale concrete kerb."""
    s.box(s.stone, SLAB, x0, x1, d0, d1, h-.35, h)
    for a, b, c, d in ((x0, x1, d1-.45, d1), (x0, x1, d0, d0+.45), (x0, x0+.45, d0, d1), (x1-.45, x1, d0, d1)):
        s.box(s.stone, SLAB, a, b, c, d, h, h+.3)
    s.top(ROOF, x0+.45, x1-.45, d0+.45, d1-.45, h+.05)
    for x in seams:
        s.top('5c695d', x-.12, x+.12, d0+.45, d1-.45, h+.07)


def louvred(s, f, a, b, lo, hi, doors=()):
    """Glazed shop storey under a timber-louvred one."""
    s.shopfront(f, a, b, lo, lo+4.2, 2.35, .55, doors=doors, frame=DARK)
    f.ledge(s.stone, SLAB, a-.3, b-a+.6, lo+4.25, lo+4.6, 1.05)
    f.panel(s.stone, '5d4c3a', a, b-a, lo+4.6, hi, .03)
    s.shopfront(f, a, b, lo+5, hi-.1, 3.1, .35, rail=2.9, frame=DARK)
    s.fins(f, a, b, lo+4.6, hi+.05, .9, .7, SLATS, .1)


def front_bar(s):
    top = 9
    s.box(s.stone, CONC, -54, -33.6, 34.4, 54.6, s.base, top-.35)
    s.box(s.stone, CONC, -8, 58.6, 35, 54.6, s.base, top-.35)
    s.box(s.stone, CONC, -33.6, -8, 34.4, 54.6, s.base, 6.6)
    f = s.side(-54, 58.6, 34.4, 54.6, 'S')
    for k, (a, b) in enumerate(((.8, 36), (43, 78), (85, 112))):
        louvred(s, f, a, b, 0, 8.4, (3, 4, 10, 11) if k < 2 else (2, 3, 8, 9))
    # Two tall passages through the bar lead to the garden.
    for a, b in ((36, 43), (78, 85)):
        for x in (a-54, b-54.7):
            s.box(s.stone, CONC, x, x+.7, 54.6, 58, s.base, 9.3)
            for h in (2.4, 4.8, 7.2):
                s.box(s.stone, SEAM, x-.01, x+.71, 57.98, 58.02, h, h+.05)
        s.shopfront(f, a+.7, b-.7, 0, 8.6, 1.4, .9, doors=(1, 2), rail=2.7, frame=DARK)
        s.canopy(a-53.3, b-54.7, 54.6, 59, 3.2, 3.42, DARK, WOOD, 2.8)
    # Roof fields either side of the open roof terrace.
    flat_roof(s, -54.6, -33.4, 34, 55.8, top)
    flat_roof(s, -8, 59, 34.6, 55.8, top, (-5,))
    flat_roof(s, -33.4, -8, 50.4, 55.8, top)
    s.top(DECK, -33.4, -8, 34.6, 50.4, 6.65)
    for a, b, c, d in ((-33.8, -33.4, 34, 50.8), (-8, -7.6, 34, 50.8), (-33.4, -8, 50.4, 50.8)):
        s.box(s.stone, CONC, a, b, c, d, 6.2, top+.4)
    for i in range(9):
        s.box(s.stone, SLAB, -32+1.5*i, -31.8+1.5*i, 35.6, 39, 9.4, 9.6)
    for d in (35.7, 38.6):
        s.box(s.stone, SLAB, -32.2, -19.6, d, d+.2, 9.2, 9.4)
        for x in (-32, -26, -20):
            s.box(s.stone, SLAB, x, x+.2, d, d+.2, 6.6, 9.2)
    for i in range(4):
        s.table(-17+2.6*i, 45, h=6.65)
    s.plant(-29.5, 44, 6.6, 3, 2)
    s.railing(-33, -8.4, 34.8, 6.65)
    n = s.side(-54, 58.6, 34.4, 54.6, 'N')
    s.windows(n, 2, 64, 5, 6.8, 13, 2.4, .3, SEAM)
    s.joints(n, 0, 66, 0, 8.4, 4, SEAM, rows=(4.2,))
    # Lamps in the overhang.
    s.box(s.stone, WOOD, -54, 58.6, 54.8, 55.7, 8.58, 8.64)
    for i in range(18):
        s.box(s.glow, 'efdcb4', -52+6.2*i, -51.1+6.2*i, 55.2, 55.4, 8.52, 8.58)
    # Low link and the green metal store at the west.
    s.mass(CONC, -67, -54.6, 50.6, 59.6, 4.6, roof=ROOF, lip=.2, cap=SLAB)
    s.shopfront(s.side(-67, -54.6, 50.6, 59.6, 'S'), .6, 11.8, 0, 3.7, 2.2, .5, doors=(1, 2), frame=DARK)
    s.box(s.stone, 'a9b0ab', -89.5, -68.4, 47.6, 59.4, s.base, 3.6)
    s.sheet(s.stone, ['4f9a90', '478f86'], -90, -68, [(60, 3.6), (53.5, 4.6), (47, 3.6)], 14, '3f7f78', .07)
    s.windows(s.side(-89.5, -68.4, 47.6, 59.4, 'S'), 1, 20, 1.2, 2.8, 5, 2.4, .4)


def terraces(s):
    """West roof terrace level with the upper car park."""
    plan = [(-83, 30), (-83, 36.8), (-67.4, 36.8), (-67.4, 50.4), (-54.6, 50.4), (-54.6, 34.2), (-33.6, 34.2), (-41, 21.6), (-55, 7.8), (-60, 6)]
    s.prism(CONC, plan[::-1], s.base, 5.6, DECK)
    for p, q in zip(plan, plan[1:]):
        if p in (plan[0], plan[1], plan[2], plan[3]):
            b = s.edge(p, q)
            s.joints(b, 0, b.width, 0, 5.4, 3, SEAM, rows=(2.7,))
            b.ledge(s.stone, SLAB, 0, b.width, 5.5, 6.2, .15)
    s.shopfront(s.edge(plan[1], plan[2]), 1, 14.6, .4, 4.4, 2.3, .5, frame=DARK)
    b = s.edge(plan[9], plan[0])
    b.ledge(s.stone, SLAB, 0, b.width, 5.5, 6.5, .2)
    s.joints(b, 0, b.width, 0, 5.4, 3, SEAM, rows=(2.7,))
    for i in range(5):
        s.planter(-80+5.4*i, -76.6+5.4*i, 32 if i < 2 else 25, 33.6 if i < 2 else 26.6, h=5.6)
    for i in range(4):
        s.table(-63+3*i, 41, h=5.6)
    s.box(s.stone, CONC, -46, -42.6, 24, 27.4, 5.5, 8.2)
    s.shopfront(s.side(-46, -42.6, 24, 27.4, 'W'), .5, 2.9, 5.6, 7.7, 1.2, .8, doors=(0,), rail=2, frame=DARK)


def upper_bar(s):
    """Local frame: x runs up the slope to the north-east, d faces south-east."""
    u = s.turned(-55.4, 8.6, -43.3)
    lo, hi = 2, 10.4
    u.box(u.stone, CONC, .6, 74, .6, 18.6, s.base, hi-.35)
    flat_roof(u, 0, 74.6, 0, 19.4, hi, (18, 37, 56))
    f = u.side(.6, 74, .6, 18.6, 'S')
    u.shopfront(f, 27, 72, lo, lo+4, 2.4, .55, doors=(4, 5, 12, 13), frame=DARK)
    f.ledge(u.stone, SLAB, 27, 45.6, lo+4.1, lo+4.5, 1.4)
    f.panel(u.stone, '5d4c3a', 1, 71.4, lo+4.5, hi-.4, .03)
    u.shopfront(f, 1, 72, lo+4.8, hi-.5, 3.1, .3, rail=2.9, frame=DARK)
    u.fins(f, 1, 72, lo+4.5, hi-.35, .9, .6, SLATS, .1)
    n = u.side(.6, 74, .6, 18.6, 'N')
    u.shopfront(n, 14, 72, 0, 4, 2.4, .6, doors=(5, 6, 12, 13, 19), frame=DARK)
    u.windows(n, 2, 72, 5.4, 7.6, 18, 2.8, .3, SEAM)
    u.joints(n, 0, 73.4, 0, hi-.4, 4.1, SEAM, rows=(4.6, 8.4))
    w = u.side(.6, 74, .6, 18.6, 'W')
    u.joints(w, 0, 18, 5.6, hi-.4, 3, SEAM, rows=(8,))
    u.windows(w, 3, 15, 6.6, 8.8, 4, 2, .4, SEAM)
    # Blue glass canopy over the upper walk.
    u.sheet(u.glass, ['5d86b8', '557db0', '658ec0'], 3.4, 46, [(-.2, 4.9), (-4.6, 4.4)], 14, 'a9bccb', .1)
    u.posts([4.4+6.8*i for i in range(7)], -4.2, -1.5, 4.4, .18, DARK)
    u.deck(3, 76, -6.4, 0, color='a88a67', edge='77736a', joint='846746', lines=4)
    # Porch over the upper entrance.
    u.box(u.stone, BLUE, 65, 76, -14, -5.6, 4.1, 4.4)
    u.posts([65.6, 75.4], -13.4, -1.5, 4.1, .24, DARK)
    u.posts([65.6, 75.4], -6.2, -1.5, 4.1, .24, DARK)


def north_block(s):
    """Beige court block beyond a glazed joint."""
    u = s.turned(-55.4, 8.6, -43.3)
    for x in (75.4, 77.6):
        u.box(u.stone, SLAB, x, x+.5, -1, 20.4, s.base, 10.9)
    u.box(u.glass, '6b87a3', 75.9, 77.6, -.4, 19.8, s.base, 9.4)
    top = 7.4
    u.mass(CONC, 78.2, 104.6, -4.8, 2.4, top, roof=DECK, cap=SLAB)
    u.mass(CONC, 82, 102, 8.6, 18.8, top, roof=DECK, cap=SLAB)
    u.mass(CONC, 78.2, 82, 2.4, 18.8, top, roof=DECK, cap=SLAB)
    u.top('8a8478', 82, 102, 2.4, 8.6, 1.6)
    u.box(u.stone, CONC, 101, 102, 2.4, 8.6, s.base, 4.4)
    f = u.side(78.2, 102, -4.8, 18.8, 'S')
    u.shopfront(f, 2, 22, 2.4, 6, 2.4, .5, doors=(2, 3), frame=DARK)
    n = u.side(78.2, 104.6, -4.8, 2.4, 'N')
    u.shopfront(n, 2, 24.6, 0, 3.8, 2.4, .5, doors=(3, 4), frame=DARK)
    u.fins(n, 2, 24.6, 4.2, 6.6, .9, .4, SLATS, .1)
    u.joints(u.side(78.2, 102, -4.8, 18.8, 'E'), 0, 10, 0, 7, 3, SEAM, rows=(3.6,))
    u.windows(u.side(82, 102, 2.4, 8.6, 'S'), .6, 19, 3, 5.4, 6, 2.2, .5, SEAM)
    u.windows(u.side(82, 102, 8.6, 18.8, 'N'), 1, 19, 3, 5.4, 6, 2.2, .5, SEAM)
    u.box(u.stone, BLUE, 85, 99, -9.4, -5.2, 3.7, 3.95)
    u.posts([85.6, 92, 98.4], -9, -1.5, 3.7, .2, DARK)


def passage(s):
    """Deck between the bars, a long white canopy and a blue glass roof."""
    u = s.turned(-19.6, 1.6, 45)
    # Local d faces south-west, so the canopy is on the garden side.
    u.mass(CONC, 0, 40, .4, 14.6, 6.2, roof=DECK, lip=.2, cap=SLAB)
    n = u.side(0, 40, .4, 14.6, 'N')
    u.shopfront(n, 1, 38, 1.4, 5.6, 2.4, .6, doors=(3, 4, 10, 11), frame=DARK)
    u.box(u.stone, 'f1f1ed', -.4, 38.6, -2.6, 1.6, 6.9, 7.15)
    u.posts([1+6*i for i in range(7)], -2.1, s.base, 6.9, .2, DARK)
    u.box(u.stone, SLAB, 0, 39, 9.6, 10.2, 6.1, 7)
    u.box(u.stone, CONC, 8, 39, 10.8, 11.3, 6.1, 7)
    for i in range(5):
        u.planter(4+6.6*i, 8+6.6*i, 3.4, 4.8, h=6.1)
    for i in range(4):
        u.table(7+6.6*i, 7.2, h=6.1)
    # The blue roof covers the ramp on the west side.
    u.sheet(u.glass, ['4f79ad', '4a72a5'], 3, 26.6, [(24, 6.8), (15.6, 7.4)], 10, 'a9bccb', .1)
    u.box(u.stone, CONC, 3.4, 27, 14.6, 23.6, s.base, 5.8)
    u.posts([3.6+4.5*i for i in range(6)], 23.6, 5.6, 6.8, .16, SLAB)


def east_end(s):
    """Concrete comb: a spine and three arms round two small yards."""
    s.box(s.stone, SLAB, 59.2, 60, 23.6, 58, s.base, 9.6)
    s.mass(CONC, 60.6, 66.4, 25.4, 58.6, 5.4, roof=DECK, lip=.3, cap=SLAB)
    for a, b in ((25.4, 31), (37.6, 47.6), (53.4, 58.6)):
        s.mass(CONC, 66.4, 83.6, a, b, 5.4, roof=DECK, lip=.3, cap=SLAB)
        s.windows(s.side(66.4, 83.6, a, b, 'E'), .6, b-a-.6, 1.4, 3.6, max(1, round((b-a)/2.6)), 1.7, .4, SEAM)
    for a, b in ((31, 37.6), (47.6, 53.4)):
        s.box(s.stone, '8f8b80', 66.4, 83.6, a, b, s.base, .1)
        s.box(s.stone, SLAB, 82.8, 83.6, a, b, 4.9, 5.4)
        s.box(s.stone, WHITE, 76.6, 80, a+.8, a+4.6, 0, 3.6)
    f = s.side(60.6, 83.6, 25.4, 58.6, 'S')
    s.shopfront(f, 1, 22, 0, 3.9, 2.3, .5, doors=(3, 4), frame=DARK)
    f.ledge(s.stone, SLAB, 0, 23, 4.05, 4.4, 1.2)
    s.box(s.stone, CONC, 52.4, 59.2, 23.4, 34.6, s.base, 6.6)
    for i in range(3):
        s.box(s.stone, SLAB, 52+1.8*i, 52.4+1.8*i, 23, 34.6, 6.6, 7.4)
    # Blue porch and pale canopy at the kerb.
    s.box(s.stone, BLUE, 47, 59.6, 59.8, 66.6, 3.7, 3.95)
    s.posts([47.6, 53.3, 59], 66, s.base, 3.7, .22, DARK)
    s.posts([47.6, 59], 60.4, s.base, 3.7, .22, DARK)
    s.sheet(s.stone, ['c5d2de', 'b9c8d6'], 61.4, 83, [(66, 3.2), (60.6, 3.5)], 11, 'e6ebee', .1)
    s.posts([62, 69, 75.6, 82.4], 65.4, s.base, 3.2, .18, DARK)


def forecourt(s):
    # Boarded deck in front, split by the two passages.
    wood = dict(color='a88a67', edge='77736a', joint='846746', lines=2)
    s.deck(-54.6, 60.4, 54.4, 62.4, **wood)
    s.steps(-19, -10, 62.4, 3.3)
    s.steps(24, 34, 62.4, 1.82)
    s.railing(-54.2, -19.6, 62.2)
    s.railing(-9.4, 23.4, 62.2)
    s.railing(34.6, 46.6, 62.2)
    for i in range(5):
        s.table(-43+4.2*i, 60.4)
    for i in range(3):
        s.table(36+4*i, 60.4)
    for x in (-7, 1, 9, 17):
        s.planter(x, x+5, 60.2, 61.8, wall=CONC)
    # Red kiosk on the walk.
    s.box(s.stone, 'c9756a', 30, 37.4, 57.2, 59.8, 0, 2.7)
    s.box(s.glow, 'e6d2a8', 30.6, 36.8, 59.8, 59.84, 1.1, 2.3)
    s.box(s.stone, 'd98b80', 29.6, 37.8, 57, 60.4, 2.7, 2.9)
    s.vending(50, 56, 4)
    for x in (-24, 20, 44):
        s.bins(x, 59.4)


WHITE = 'e6e7e2'

if __name__ == '__main__':
    fresh()
    s = Site(2007, base=-7)
    front_bar(s)
    terraces(s)
    upper_bar(s)
    north_block(s)
    passage(s)
    east_end(s)
    forecourt(s)
    s.save('rest-deokpyeong')
