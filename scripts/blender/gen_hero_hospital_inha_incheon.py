"""Inha University Hospital, Sinheung-dong. Run build-bespoke.mjs hospital-inha-incheon.

Metres, front toward -Y (south-southwest). A T-shaped ward tower of 16 storeys
rises out of a square podium. Its stem points at the way in. The ground falls
away behind, so the service storeys show on the north and east sides. The
podium follows the open map outline. The slim T, green helipad, low front wings
with brown roofs and the blue glass vault follow a satellite picture. Cladding,
bays, storey heights and roof plant are estimates.
"""
from math import cos, pi, sin

from civic_block_kit import Bay, Block, bays, rect, shade, solid

BASE, POD, ROOF, STEP = -19.5, 18.4, 68.8, 4.2
IVORY, SAND, GREY = 'dedad0', 'c8bda9', 'b3b5b2'
PODIUM = [(-40.7, -40.5), (40.7, -40.5), (40.7, 40.5), (-40.7, 40.5)]
WARD = [(-13, -37), (15, -37), (15, -11), (41.5, -11), (41.5, 8.5), (-43, 8.5), (-43, -2), (-39, -2), (-39, -11), (-13, -11)]
GREEN, TIMBER, TILE = '55a765', '8a7762', 'c9bfb0'
k = Block('Inha hospital', 1996)


def sheet(color, x, y, w, d, z):
    k.skin.face(color, [(*p, z) for p in rect(x, y, w, d)])


def helipad(z):
    """Green deck over the whole stem, with a ring and an H."""
    deck = rect(1, -14.3, 27, 44)
    solid(k.skin, 'e3e4de', deck, ROOF, z)
    k.crown(deck, z+.02, .25, 'e8eae4', GREEN, 0, .3)
    x, y, w = 6.5, -5.5, 'e9eee6'
    for u, v, a, b in ((0, 5.2, 10.8, .5), (0, -5.2, 10.8, .5), (5.2, 0, .5, 10), (-5.2, 0, .5, 10), (-1.3, 0, .6, 4.4), (1.3, 0, .6, 4.4), (0, 0, 2, .6)):
        sheet(w, x+u, y+v, a, b, z+.13)
    for i in range(20):
        t, q = i*pi/10, (i+1)*pi/10
        k.skin.face(w, [(x+r*cos(h), y+r*sin(h), z+.13) for r, h in ((3.6, t), (4.1, t), (4.1, q), (3.6, q))])
    room = rect(4.5, -21.5, 16, 11)
    solid(k.skin, IVORY, room, z, z+3.8)
    k.crown(room, z+3.8, .8, 'eeefe9', GREEN)
    for bay in bays(room):
        bay.panel(k.glass, '4d6470', 1.2, bay.width-2.4, z+1.4, z+2.6, .04)
    for u in (-12.4, 14.4):
        for v in (-36, 8):
            k.lamp.box('cfe6c8', u, v, .3, .3, z, z+.5)
    k.skin.box('c3c8c8', -10, -32, .2, .2, z, z+6)


def tower():
    # The west end stands free of the podium, down to the ground.
    solid(k.skin, SAND, [(-43, -11), (-40.7, -11), (-40.7, 8.5), (-43, 8.5)], BASE, POD)
    for i, bay in enumerate(bays(WARD)):
        w = bay.width
        if i == 0:
            # South end of the stem: glazed day rooms between solid white piers.
            for u in (0, w-6.4):
                bay.panel(k.skin, 'eceae3', u, 6.4, POD, ROOF)
                bay.ledge(k.skin, 'eceae3', u if u else w-1, 1, POD, ROOF+1.5, .6)
            k.curtain(Bay(bay.at(6.4, 0)[:2], bay.at(w-6.4, 0)[:2]), POD, ROOF, STEP, 1.52, lit=.3, cap=.2)
        elif i in (1, 9):
            # Long sides of the stem: five wide bays between upright piers.
            k.punched(bay, POD, 12, STEP, .95, 2.95, w/5, w/5-.9, IVORY, .24, .3, None, 'c9cccb')
            for j in range(6):
                bay.ledge(k.skin, 'e9e6dd', min(max(0, j*w/5-.35), w-.7), .7, POD, ROOF+1, .45)
        elif w < 5:
            bay.panel(k.skin, IVORY, 0, w, POD, ROOF)
        elif i in (3, 5, 7):
            # Gable ends with a stack of rounded balconies.
            k.punched(bay, POD, 12, STEP, .5, 2.8, w/2, 2.6, IVORY, .25, .3, None, None)
            for f in range(12):
                z = POD+f*STEP
                arc = [bay.at(w/2-3+6*j/6, 0, .3+1.5*sin(pi*j/6))[:2] for j in range(7)]
                solid(k.skin, 'e9e6dd', arc, z-.15, z+1, bottom=True)
        else:
            k.ribbon(bay, POD, 12, STEP, sill=.95, head=2.9, module=3.4, wall=IVORY, ends=1.6, lit=.24)
            for f in range(12):
                bay.panel(k.skin, SAND, 1.6, w-3.2, POD+f*STEP-.1, POD+f*STEP+.28, .05)
    k.crown(WARD, ROOF, 1.5, IVORY, 'a9aaa5')
    helipad(ROOF+3)
    for s, x in ((-1, -26.5), (1, 28)):             # plant on both wings
        k.plant(x-s*7, 4, 9, 6, ROOF, 2.8)
        k.coolers(x-3, -1.5, 5, 3, ROOF)
        k.skin.box(IVORY, x, -6.5, 22, .4, ROOF, ROOF+2.2)
        k.skin.box('7c8282', x+s*6, 4, 9, 5, ROOF, ROOF+.8)


def podium():
    for i, bay in enumerate(bays(PODIUM)):
        if i == 0:
            for a, b in ((0, 24), (56, bay.width)):
                k.ribbon(Bay(bay.at(a, 0)[:2], bay.at(b, 0)[:2]), 4.6, 3, 4.6, 1, 3.2, 3.6, SAND, IVORY, .3)
                part = Bay(bay.at(a, 0)[:2], bay.at(b, 0)[:2])
                k.punched(part, 0, 1, 4.6, .6, 3.5, 4, 3.2, GREY, .4)
            # Lobby glass behind the porch.
            hall = Bay(bay.at(24, 0)[:2], bay.at(56, 0)[:2])
            k.curtain(hall, 4.6, POD, 4.6, 1.6, lit=.45, cap=.24)
            k.curtain(hall, 0, 4.6, 4.6, 2, lit=.8)
            for u in (23.7, 55.3):
                bay.ledge(k.skin, IVORY, u, 1, 0, POD+1, .8)
            k.doors(hall, 5, 5.5)
            k.doors(hall, 14, 5.5)
            for e in (4.82, 10.52, 13.82, 19.52):
                hall.ledge(k.skin, '4b5458', e, .16, 0, 2.7, .37)
        else:
            k.ribbon(bay, 0, 4, 4.6, 1, 3.2, 3.6, SAND, IVORY, .26)
            if i in (1, 2):
                # Service storeys on the falling ground.
                k.ribbon(bay, -13.8, 3, 4.6, 1.6, 3.2, 4.5, GREY, None, .12, 3)
                bay.panel(k.skin, GREY, 0, bay.width, BASE, -13.8)
                bay.ledge(k.skin, IVORY, 0, bay.width, -.2, .25, .3)
            else:
                bay.panel(k.skin, GREY, 0, bay.width, BASE, 0)
        if i == 0:
            bay.panel(k.skin, GREY, 0, bay.width, BASE, 0)
    k.crown(PODIUM, POD, 1.1, IVORY, TILE)
    # Roof garden west of the stem, machine sheds and coolers behind the bar.
    for x, y, w, d in ((-29, -24, 9, 16), (-20, -31, 7, 5), (-33, -14.5, 6, 4)):
        k.skin.box('6b7a50', x, y, w, d, POD+.05, POD+.6)
    ring = [(-34+4*cos(i*pi/6), -13+4*sin(i*pi/6)) for i in range(12)]
    solid(k.skin, 'ded8cb', ring, POD, POD+.9)
    for i in range(9):
        x, y, h = -32+3*(i % 3), -30+5.5*(i//3), 2+.5*(i % 4)
        hexa = [(x+1.4*cos(j*pi/3), y+1.4*sin(j*pi/3)) for j in range(6)]
        for p, q in zip(hexa, hexa[1:]+hexa[:1]):
            k.skin.face('5a6d42' if i % 2 else '687a4c', [(*p, POD+.6), (*q, POD+.6), (x, y, POD+.6+h)])
    for x, y, w, d, h in ((30, 32, 12, 9, 2.6), (12, 24, 16, 8, 1.4), (-14, 26, 20, 12, 1.4), (30, -29, 14, 6, .9)):
        solid(k.skin, GREY, rect(x, y, w, d), POD, POD+h)
        k.skin.box('8d918f', x, y, w, d, POD+h, POD+h+.05)
    k.coolers(-34, 34, 5, 4, POD)
    k.coolers(22, 18, 5, 4, POD)
    # Rear service door and emergency porch on the lower ground.
    back = bays(PODIUM)[2]
    k.doors(back, 30, 8, 3, -13.8)
    back.ledge(k.skin, IVORY, 27, 14, -10.2, -9.7, 4)


def wing(x0, x1):
    """Low front wing with a timber brown roof and a gently bowed white front."""
    n = 6
    front = [(x0+(x1-x0)*i/n, -53.4-1.8*sin(pi*(i+.5)/(n+1))) for i in range(n+1)]
    plan = front+[(x1, -40.5), (x0, -40.5)]
    for i, bay in enumerate(bays(plan)):
        if i == n+1:
            continue
        k.curtain(bay, 0, 8.4, 4.2, 1.7, .3, 'c5cbcc', 'b9b0a2', .14)
        bay.panel(k.skin, GREY, 0, bay.width, BASE+8, 0)
        bay.ledge(k.skin, 'f0efea', 0, bay.width, 8.2, 9.3, .7)
    k.skin.face(TIMBER, [(*p, 9.05) for p in plan])
    for i in range(1, 9):
        x = x0+(x1-x0)*i/9
        k.skin.box('76654f', x, -47, .12, 12.6, 9.05, 9.15)


def porch():
    wing(-34.5, -14)
    wing(24.5, 45)
    # Blue glass vault over the way in.
    n, x, w = 8, 4.4, 5.6
    arc = [(x-w*cos(pi*i/n), 5+2.8*sin(pi*i/n)) for i in range(n+1)]
    for i, ((a, h), (b, g)) in enumerate(zip(arc, arc[1:])):
        k.glass.face('6d97b4' if i % 2 else '7fa6bf', [(a, -52, h), (b, -52, g), (b, -39.5, g), (a, -39.5, h)])
        k.glass.face('5b7f98', [(a, -52, h-.08), (a, -39.5, h-.08), (b, -39.5, g-.08), (b, -52, g-.08)])
    for j in range(5):
        y = -52+j*3.1
        for (a, h), (b, g) in zip(arc, arc[1:]):
            k.skin.face('eceeed', [(a, y-.12, h+.06), (b, y-.12, g+.06), (b, y+.12, g+.06), (a, y+.12, h+.06)])
        for s in (-1, 1):
            k.skin.box('dfe2e1', x+s*w, y, .3, .3, -8, 5)
        k.lamp.box('efe2bf', x, y+1, 2, .3, 7.4, 7.5)
    # Terrace with brown paving, low roofs beside the vault, planters.
    k.skin.box('a08468', 5, -50, 78, 19, BASE+8, .02)
    for x0, x1 in ((-13.6, -2.4), (12, 24)):
        k.canopy((x0+x1)/2, -44, x1-x0, 6.6, 4, .5, [(x0+1, -46.6), (x1-1, -46.6)], 'eeede8', -8, .4)
    for x in (-6, 16):
        k.skin.box(GREY, x, -57, 12, 1.6, -8, .6)
        k.skin.box('6b7a50', x, -57, 11.4, 1.1, .6, 1.2)


tower()
podium()
porch()
k.save('hospital-inha-incheon')
