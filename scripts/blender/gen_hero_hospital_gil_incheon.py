"""Gachon University Gil Medical Center, main building in Guwol-dong.

Run build-bespoke.mjs hospital-gil-incheon. Metres, front toward -Y (south).
A ward slab of six storeys on a base of 80 by 42 m, with a lower entrance hall in
front. The hall opens like a fan and its glass front bows inward around the
forecourt. The base follows the mapped outline. The slab, storey counts, green
roofs, cooler banks, hall roof and porch follow a satellite picture. Cladding,
windows and exact heights are estimates.
"""
from civic_block_kit import Block, bays, rect, shade, solid

BASE, POD, STEP, HALL = -3, 13.2, 3.9, 12.6
ROOF = POD+6*STEP
WHITE, GREY, BLUE, STONE, GREEN = 'e2e1db', 'c3c6c4', '8f9da3', 'bdb8ad', '8fc083'
WARD = [(-36.5, -15), (33.5, -15), (33.5, 12.6), (-36.5, 12.6)]
PODIUM = [(-40, -20.6), (40, -21.6), (40, 21), (-40, 21)]
FAN = [(-31.8, -30), (-24.6, -46.8), (-17.6, -43.6), (-11.4, -42.3), (-3.6, -42.1), (4.6, -43.3), (13.5, -46.4),
       (21.3, -30.8), (4, -20.9), (-14.4, -20.9)]
k = Block('Gil hospital', 1987)


def wards():
    for i, bay in enumerate(bays(WARD)):
        if i % 2:
            # End walls with small separate windows.
            k.punched(bay, POD, 6, STEP, 1, 2.6, 3.4, 1.5, GREY, .22, .22, None, None)
        else:
            k.punched(bay, POD, 6, STEP, .95, 2.75, 3.6, 2.5, WHITE, .24, .28)
            for f in range(6):
                bay.panel(k.skin, BLUE, 0, bay.width, POD+f*STEP+.1, POD+f*STEP+.34, .05)
    k.crown(WARD, ROOF, 1.2, 'eceee6', GREEN, .25, .6)
    sk = k.skin
    # Raised plant floor: green deck in the east, open pipework in the west.
    deck = rect(11.5, -1, 34, 9.4)
    solid(sk, WHITE, deck, ROOF, ROOF+3.6)
    k.crown(deck, ROOF+3.6, .7, 'eceee6', 'a8d397')
    for bay in bays(deck):
        for h in range(4):
            bay.panel(sk, '7e8486', 1, bay.width-2, ROOF+1+.5*h, ROOF+1.2+.5*h, .04)
    sk.box('6f8a68', 0, -1, .5, 8.4, ROOF+3.65, ROOF+3.7)
    sk.box('8b918c', -16, -1, 20, 9, ROOF, ROOF+.4)
    for i, (x, y, w, d, h) in enumerate(((-23, 1, 4, 4, 2.6), (-18, -2, 3, 5, 2), (-13.5, 1.5, 4, 3, 3), (-9, -2.5, 3.4, 3.4, 2.2))):
        sk.box('c5c1b6' if i % 2 else 'a9aeae', x, y, w, d, ROOF+.4, ROOF+h)
    for i in range(4):
        sk.box('d2cfc4', -16, -4.8+i*2.3, 19, .35, ROOF+2.2, ROOF+2.55)
    # Two long banks of coolers on the south side of the roof.
    for y in (-8.4, -12.2):
        sk.box('6f7472', -.5, y, 57, 2.5, ROOF, ROOF+.7)
        for i in range(19):
            sk.box('d3cbc0', -27.5+3*i, y, 2.5, 2.2, ROOF+.7, ROOF+2.2)
            sk.box('5a5f5e', -27.5+3*i, y, 1.5, 1.3, ROOF+2.2, ROOF+2.26)
    solid(sk, WHITE, rect(27, 7.6, 9, 9), ROOF, ROOF+2.8)
    sk.box(shade(GREEN, 1.1), 27, 7.6, 9, 9, ROOF+2.8, ROOF+2.85)


def podium():
    for i, bay in enumerate(bays(PODIUM)):
        # Three storeys with long window bands.
        k.ribbon(bay, 0, 3, 4.4, 1.1, 3.1, 4, STONE, None, .3, 1.6, .35)
        for h in (4.4, 8.8):
            bay.ledge(k.skin, WHITE, 0, bay.width, h-.12, h+.12, .25)
    k.foot(PODIUM, BASE, .3)
    k.crown(PODIUM, POD, .9, 'e6ebdc', '86a87f')
    k.coolers(-20, 16.6, 6, 5, POD)
    east = bays(PODIUM)[1]
    k.doors(east, 18, 6)
    east.ledge(k.skin, WHITE, 16, 10, 3.4, 3.8, 3.2)
    north = bays(PODIUM)[2]
    k.doors(north, 36, 7)
    north.ledge(k.skin, WHITE, 33.5, 12, 3.4, 3.8, 3)


def hall():
    sides = bays(FAN)
    for i, bay in enumerate(sides[:8]):
        if 1 <= i <= 5:
            # Bowed glass front of the lobby.
            k.curtain(bay, 0, HALL, 4.2, 1.55, .5, cap=.22)
            bay.ledge(k.skin, WHITE, 0, bay.width, HALL-1, HALL+1, .5)
        elif i in (0, 6):
            k.ribbon(bay, 0, 3, 4.2, 1, 3.5, 3, WHITE, None, .35, 2)
        else:
            k.ribbon(bay, 0, 3, 4.2, 1, 3.5, 3, WHITE, None, .3, .8)
    k.foot(FAN[:8], BASE, .3)
    k.crown(FAN, HALL, .8, 'f0f1ef', 'c3c8c9')
    # Short upstands spread like the ribs of a fan, and a white machine room.
    for i in range(7):
        x0, y0, x1, y1 = -5+i*4.6-14.6, -33.6, -5+i*5.1-13.2, -40.6
        if i > 5:
            y0, y1 = -34.5, -42
        for s in (-1, 1):
            q = [(x0+s*.12, y0), (x1+s*.12, y1)]
            k.skin.wall(*(q if s < 0 else q[::-1]), HALL, HALL+.7, '8b9294', 'a3aaac')
        k.skin.face('e2e4e3', [(x0-.12, y0, HALL+.7), (x1-.12, y1, HALL+.7), (x1+.12, y1, HALL+.7), (x0+.12, y0, HALL+.7)])
    solid(k.skin, 'eeefed', rect(-17.6, -25.6, 18.6, 9.4), HALL, HALL+3.6)
    k.skin.box('f7f8f6', -17.6, -25.6, 19, 9.8, HALL+3.6, HALL+3.9)
    solid(k.skin, 'dfe0dc', rect(-2.6, -23.4, 11, 4.4), HALL, HALL+2.4)
    k.coolers(-1, -28, 2, 2.6, HALL)
    for i in (1, 5):
        # Portal frames where the front turns the corner.
        x, y = FAN[i] if i == 1 else FAN[6]
        k.skin.box(STONE, x, y+.8, 1.5, 1.5, BASE, HALL+1.8)
    for i, u in ((2, .6), (3, 1.4), (4, 1.2)):
        k.doors(sides[i], u, sides[i].width-2*u, 2.8)
        for e in (u-.18, sides[i].width-u+.02):
            sides[i].ledge(k.skin, '4b5458', e, .16, 0, 2.8, .37)
    # Narrow glass porch from the doors to the drive.
    for y in (-44.2, -47.4, -50.6):
        for x in (-8.4, -.6):
            k.skin.box('c9cdcc', x, y, .3, .3, BASE, 3.9)
        k.skin.box('d5d9d8', -4.5, y, 8.6, .3, 3.9, 4.2)
    for i in range(6):
        k.glass.box('8faea4', -7.85+i*1.34, -47.4, 1.24, 8.4, 4.2, 4.28)
    for y in (-45.8, -49):
        k.lamp.box('efe2bf', -4.5, y, 3, .3, 3.95, 4.1)
    k.skin.box('aaa69b', -4.5, -46.5, 27, 12, BASE, .02)
    for x in (-23.4, 13):
        k.skin.box(STONE, x, -50, 6, 2.4, BASE, .55)
        k.skin.box('62734c', x, -50, 5.5, 1.9, .5, 1.05)


wards()
podium()
hall()
k.save('hospital-gil-incheon')
