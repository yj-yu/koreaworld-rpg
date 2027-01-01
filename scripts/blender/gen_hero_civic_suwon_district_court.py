"""Suwon Court Complex, Ha-dong, Gwanggyo. Run build-bespoke.mjs civic-suwon-district-court.

Metres, front toward -Y (south-southeast). A satellite picture shows one long
office tower behind the front, over two low court wings that run north around
an open yard. Plan, roof gardens, helipad, coolers and the glass lids on the
forecourt follow that picture. Storey heights, fins, stone and doors are
estimates. 19 storeys are published.
"""
from math import cos, pi, sin

from civic_block_kit import Bay, Block, bays, rect, shade, solid

BASE, FLOOR, LOW, STEP, TOP = -6, 4.5, 27, 3.77, 76
STONE, FIN, WARM, EDGE = 'd5d3cc', 'e9e8e3', 'cdc6b8', 'e6e4dc'
LAWN, SEDUM, DECK = '7d8a58', '8a7a5a', '9b9d98'
PODIUM = [(-68, -38.5), (14.2, -37.2), (14.2, -51.4), (50, -55.4), (50.6, 40.8), (14, 40.9), (14, -6.5),
          (-48.5, -6.5), (-48.5, 28.5), (-68, 28.5)]
TOWER = [(-65, -34.6), (26, -34.6), (26, -6.4), (-65, -6.4)]
k = Block('Suwon court', 2019)


def low():
    front, notch, nose, east, north, yard_e, yard, yard_w, end, west = bays(PODIUM)
    # Tall glazed hall under the tower, held by stone frames.
    w = front.width
    for a, b in ((0, 6), (w-4, w)):
        front.panel(k.skin, WARM, a, b-a, 0, LOW)
    k.curtain(front, 0, 24, 4, 2.6, .45, cap=.16, mull='c5ccca', x0=6, x1=w-4)
    front.panel(k.skin, WARM, 6, w-10, 24, LOW)
    for j in range(13):
        front.ledge(k.skin, FIN, 6+j*(w-10.8)/12, .8, 0, 25, 1.1)
    front.ledge(k.skin, EDGE, 0, w, 25, 26.2, 1.4)
    for bay in (nose, east, north, west, end):
        k.punched(bay, 0, 6, FLOOR, 1, 3.5, 5, 2.4, WARM, .22, .4, 'b7ab99', None)
        for h in (FLOOR, LOW-FLOOR):
            bay.panel(k.skin, shade(WARM, .75), 0, bay.width, h-.08, h+.08, .05)
    for bay in (yard_e, yard, yard_w):
        k.ribbon(bay, 0, 6, FLOOR, 1.1, 3.3, 3.4, STONE, None, .25, 1.5, .2)
    notch.panel(k.skin, WARM, 0, notch.width, 0, LOW)
    k.foot(PODIUM, BASE, .2, '7f7d76')
    at = len(k.skin.faces)
    k.crown(PODIUM, LOW, 1.2, EDGE, DECK)
    del k.skin.faces[at]  # the bent roof is laid in straight pieces instead
    for piece in ([(-68, -6.5), (-48.5, -6.5), (-48.5, 28.5), (-68, 28.5)], [(-68, -38.5), (-41, -38.1), (-41, -6.5), (-68, -6.5)],
                  [(-41, -38.1), (14.2, -37.2), (14, -6.5), (-41, -6.5)], [(14.2, -51.4), (50, -55.4), (50.2, -34.6), (14.2, -34.6)],
                  [(14.2, -34.6), (50.2, -34.6), (50.4, -6.4), (14, -6.4)], [(14, -6.4), (50.4, -6.4), (50.6, 40.8), (14, 40.9)]):
        k.skin.face(DECK, [(*p, LOW+.05) for p in piece])
    # Roof gardens and decks of both wings.
    for color, x, y, w, d in ((SEDUM, -58.2, 11, 17, 32), (LAWN, 32, -43.8, 32, 13), (SEDUM, 32, 20, 32, 36)):
        solid(k.skin, color, rect(x, y, w, d), LOW, LOW+.35)
    for x, y, w, d in ((-58, 7, .8, 24), (24, -46, .7, 12), (36, -44, 20, .7), (30, 18, .8, 30)):
        k.skin.box('8e5f43', x, y, w, d, LOW, LOW+.42)
    k.skin.box('dcd8cb', -59, 14, 4, 4.5, LOW, LOW+3.2)
    k.skin.box('5a5f60', 32, -14, 33, 26, LOW, LOW+.5)
    for j in range(8):
        for i in range(2):
            (k.lamp if (i+j) % 5 == 0 else k.glass).box('55656c', 24+14*i, -24.5+3.1*j, 11, 1.5, LOW+.5, LOW+1.3)


def tower():
    front, east, back, west = bays(TOWER)
    floors = 13
    for bay in (front, back):
        w = bay.width
        k.curtain(bay, LOW, LOW+floors*STEP, STEP, 4.33, .2, mull='9fb0ae', spandrel='6f8b8c', cap=.1, x0=2, x1=w-2)
        n = 40
        for j in range(n+1):
            bay.ledge(k.skin, FIN, 2+j*(w-4.3)/n, .3, LOW, TOP+1.8, .6)
        for u in (0, w-2):
            bay.panel(k.skin, STONE, u, 2, LOW, TOP)
    for bay in (east, west):
        w = bay.width
        for a, b in ((0, 10.6), (17.6, w)):
            k.punched(Bay(bay.at(a, 0)[:2], bay.at(b, 0)[:2]), LOW, floors, STEP, .9, 2.8, 5.3, 1.5, STONE, .2, .3, cross=None)
        k.curtain(bay, LOW, LOW+floors*STEP, STEP, 1.75, .3, cap=.2, x0=10.6, x1=17.6)
        for u in (10.2, 17.4):
            bay.ledge(k.skin, FIN, u, .5, LOW, TOP+1.8, .8)
    k.crown(TOWER, TOP, 1.8, EDGE, DECK, t=.6)


def roof():
    sk = k.skin
    # Row of square openings behind the front roof edge.
    sk.box('3c4346', -19.5, -32.4, 88, 2.4, TOP, TOP+.3)
    for j in range(36):
        sk.box('d9d8d1', -62.4+2.45*j, -32.4, .9, 2.4, TOP+.25, TOP+1.5)
    for y in (-33.7, -31):
        sk.box('d9d8d1', -19.5, y, 88, .35, TOP+.25, TOP+1.5)
    for x, w, y, d in ((-58, 11, -28.8, 3.4), (-37, 24, -10, 4), (11.8, 25, -18.5, 21)):
        solid(sk, LAWN, rect(x, y, w, d), TOP, TOP+.35)
    sk.box('8e5f43', 11, -14.5, 17, .7, TOP, TOP+.42)
    sk.box('8e5f43', 1.4, -20, .7, 13, TOP, TOP+.42)
    for x, y in ((14, -12.4), (3, -28.6)):
        sk.box('6f6a5e', x, y, 3.2, 2.6, TOP, TOP+2.4)
    # White machine house in the west, two cooler yards, then the helipad.
    k.plant(-58, -19, 12, 13, TOP, 5.2, 'e4e4df')
    sk.box('c4c8c7', -53.5, -23.5, 3, 4, TOP+5.2, TOP+6.2)
    for x in (-42, -31.6):
        sk.box('a3a7a5', x, -22, 8, 13.6, TOP, TOP+.8)
        for i in range(2):
            for j in range(4):
                a, b = x-1.9+3.8*i, -27+3.3*j
                sk.box('b9bebd', a, b, 3, 2.8, TOP+.8, TOP+3.2)
                sk.face('3f474a', [(a+1.15*cos(t*pi/4), b+1.15*sin(t*pi/4), TOP+3.26) for t in range(8)])
    z = TOP+4.2
    for px in (-19, -11.2, -3.4):
        for py in (-26, -14):
            sk.box('b9bcb8', px, py, .7, .7, TOP, z)
    sk.box('eeeeea', -11.2, -20, 18, 14.6, z, z+.5)
    k.lamp.box('d8c9a2', -11.2, -27.4, 17.6, .12, z+.1, z+.4)
    z += .53
    for r, color in ((5.6, 'b5b8b6'), (5.2, 'f2f2ee')):
        z += .02
        sk.face(color, [(-11.2+r*cos(t*pi/12), -20+r*sin(t*pi/12), z) for t in range(24)])
    for x, y, w, d in ((-12.5, -20, .6, 4.2), (-9.9, -20, .6, 4.2), (-11.2, -20, 2.2, .6)):
        sk.box('8f9593', x, y, w, d, z-.01, z+.03)


def yard():
    front = bays(PODIUM)[0]
    c = 54
    k.doors(front, c-8, 5, 3, 0, .4)
    k.doors(front, c+3, 5, 3, 0, .4)
    x = front.at(c, 0)[0]
    k.skin.box('a7a49b', x, -42, 40, 10, BASE, .02)
    k.canopy(x, -42.5, 26, 7.6, 6, .8, [(x+u, -45.2) for u in (-11, -3.8, 3.8, 11)], FIN, BASE, .8, STONE)
    k.lamp.box('d8c9a2', x, -46.32, 24, .06, 6.25, 6.4)
    k.steps(x, -47, 30, 5, .16, .4, BASE)
    # Glass lids over the lower floor, with stone rims.
    for lx, ly, w, d in ((-36.5, -44.5, 6.6, 9.4), (6.6, -43, 6, 7.4)):
        k.skin.box('c9c5b9', lx, ly, w, d, BASE, .55)
        for i in range(2):
            for j in range(3):
                (k.lamp if (i+j) % 3 == 0 else k.glass).box('87a5a6', lx-w/4+.05+i*(w/2-.1), ly-d/3+j*d/3, w/2-.5, d/3-.4, .5, .72)
    for j in range(3):
        k.skin.box('d5d8d8', x+18+2*j, -46, .16, .16, BASE, 12)
    for x, s in ((-58, 0), (30, 1)):
        k.doors(bays(PODIUM)[8 if not s else 4], 8 if not s else 14, 4, 2.7)


low()
tower()
roof()
yard()
k.save('civic-suwon-district-court')
