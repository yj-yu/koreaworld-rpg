"""Ajou University Hospital, main building in Woncheon-dong, Suwon.

Run build-bespoke.mjs hospital-ajou-suwon. Metres, front toward -Y (south).
One straight ward slab stands on the north half of a wide podium on the campus
hill. The clinical trial centre is the lower wing in the northeast. The podium
follows the mapped outline. Tower plan, blue helipad, roofs, the single storey
front hall and the ribbed walk follow a satellite picture. Storeys, heights,
cladding and windows are estimates.
"""
from civic_block_kit import Bay, Block, bays, rect, shade, solid

BASE, POD, ROOF, STEP, ARM = -14, 17.6, 60, 3.86, 21.6
CREAM, CLAY, PALE = 'd9ccba', 'b0917b', 'e4ddd0'
WEST = [(-53.6, -47), (-13.5, -47), (-13.5, 39.3), (-53.6, 39.3)]
MID = [(-13.5, -37), (52, -37), (52, 18.9), (-7.3, 18.9), (-7.3, 39.3), (-13.5, 39.3)]
NORTH = [(-7.3, 18.9), (54.4, 18.9), (54.4, 49), (-7.3, 49)]
EAST = [(54.4, 16.2), (82, 16.2), (82, 49), (54.4, 49)]
# One straight ward slab behind the south podium roof.
WARD = [(-41, 5), (45, 5), (45, 31), (-41, 31)]
TILE, SHEET, STEEL = 'b3a192', 'd9dddd', 'c9cdcd'
k = Block('Ajou hospital', 1994)


def helipad(x, y, w, z):
    """Raised blue deck with a white border and a plain cross."""
    for u in (-9, 0, 9):
        for v in (-9, 0, 9):
            k.skin.box(STEEL, x+u, y+v, .5, .5, ROOF, z-.7)
    k.skin.box('8d979c', x, y, w, w, z-.7, z)
    def sheet(color, u, v, a, b, h):
        k.skin.face(color, [(*p, z+h) for p in rect(x+u, y+v, a, b)])
    for r in (-w/2+.4, w/2-.4):
        sheet('f0f1ef', 0, r, w, .8, .03)
        sheet('f0f1ef', r, 0, .8, w-1.6, .03)
    sheet('2f78a8', 0, 0, w-1.4, w-1.4, .08)
    for r in (-7.4, 7.4):                             # square touchdown line
        sheet('f0f1ef', 0, r, 15.2, .4, .13)
        sheet('f0f1ef', r, 0, .4, 14.4, .13)
    for q in ([(-1.5, -4.8), (1.5, -4.8), (1.5, 4.8), (-1.5, 4.8)], [(-4.8, -1.5), (-1.5, -1.5), (-1.5, 1.5), (-4.8, 1.5)],
              [(1.5, -1.5), (4.8, -1.5), (4.8, 1.5), (1.5, 1.5)]):
        k.skin.face('f4f5f3', [(x+u, y+v, z+.14) for u, v in q])
    edge = rect(x, y, w+2.4, w+2.4)
    for p, q in zip(edge, edge[1:]+edge[:1]):       # safety net frame
        k.skin.wall(p, q, z-.35, z-.2, STEEL, STEEL)
        k.skin.wall(q, p, z-.35, z-.2, STEEL, STEEL)
    for u in (-1, 1):
        for v in (-1, 1):
            k.lamp.box('d8e6d0', x+u*w/2, y+v*w/2, .3, .3, z, z+.25)


def wards():
    for i, bay in enumerate(bays(WARD)):
        if i % 2:
            k.punched(bay, POD, 11, 42.4/11, .8, 3, 3.7, 1.7, CREAM, .25, .35, None)
            for u in (0, bay.width-1.2):
                bay.ledge(k.skin, PALE, u, 1.2, POD, ROOF+1.2, .4)
            continue
        if i:
            k.ribbon(bay, POD, 11, 42.4/11, 1, 2.8, 4.3, CREAM, None, .22, 1.6)
        else:
            k.punched(bay, POD, 11, 42.4/11, 1, 2.8, 4.3, 3, CREAM, .25, .3, None, None)
        for f in range(11):
            z = POD+f*42.4/11
            bay.panel(k.skin, CLAY, 0, bay.width, z+.42, z+.86, .05)
    k.crown(WARD, ROOF, 1.2, PALE, TILE)
    # Long balcony ledge on the south side, green plant rooms, lift overrun.
    k.skin.box(PALE, 2, 4.3, 86, 1.4, ROOF-.5, ROOF+.3)
    for x, y, w, d in ((-25.5, 16.5, 21, 12), (24.5, 17.5, 15, 13)):
        solid(k.skin, CREAM, rect(x, y, w, d), ROOF, ROOF+4.4)
        k.crown(rect(x, y, w, d), ROOF+4.4, .7, PALE, '5fa868')
    for i in range(6):
        k.skin.box('c6cecb', 17+i*2.6, 25.4, .12, 3, ROOF+4.4, ROOF+6)
    k.skin.box('8f9a9c', 36, 14, 6, 9, ROOF, ROOF+3)
    k.skin.box('5a6468', 36, 14, 5, 8, ROOF+3, ROOF+3.1)
    k.coolers(-37, 27, 8, 3, ROOF)
    k.coolers(17, 28, 6, 3.2, ROOF)
    helipad(1.5, 18, 27, ROOF+7.5)


def low_blocks():
    for i, bay in enumerate(bays(WEST)):
        if i == 1:
            bay = Bay(bay.at(0, 0)[:2], bay.at(10, 0)[:2])
        k.ribbon(bay, 0, 4, 4.4, 1, 3.1, 4.4, CREAM, PALE, .28, 1.4)
        if i != 1:
            k.ribbon(bay, -8.8, 2, 4.4, 1.4, 3, 8, CLAY, None, .1, 3)
        for h in (4.4, 8.8, 13.2):
            bay.panel(k.skin, CLAY, 0, bay.width, h-.14, h+.14, .06)
    for i, bay in enumerate(bays(MID)):
        if i == 0:
            for a, b in ((0, 19), (47, bay.width)):
                k.ribbon(Bay(bay.at(a, 0)[:2], bay.at(b, 0)[:2]), 0, 4, 4.4, 1, 3.1, 4.4, CREAM, PALE, .28)
            hall = Bay(bay.at(19, 0)[:2], bay.at(47, 0)[:2])
            k.curtain(hall, 0, POD, 4.4, 1.55, .5, cap=.24)
            k.doors(hall, 5, 6)
            k.doors(hall, 17, 6)
            for u in (0, 26.8):
                hall.ledge(k.skin, CLAY, u, 1.2, BASE, POD+1.4, .9)
        elif i == 1:
            k.ribbon(bay, 0, 4, 4.4, 1, 3.1, 4.4, CREAM, PALE, .28)
            k.ribbon(bay, -8.8, 2, 4.4, 1.4, 3, 8, CLAY, None, .1, 3)
    for i, bay in enumerate(bays(NORTH)):
        if i in (2, 3):
            k.ribbon(bay, 0, 4, 4.4, 1, 3.1, 4.4, CREAM, PALE, .25)
            k.ribbon(bay, -8.8, 2, 4.4, 1.4, 3, 8, CLAY, None, .1, 3)
    # The trial centre has plain light panels and tall windows.
    for i, bay in enumerate(bays(EAST)):
        k.punched(bay, -8.4, 7, 30/7, .9, 3.2, 5.4, 2.6, 'd6d5cf', .25, .25, 'a9aeae', None)
    for plan in (WEST, MID, NORTH, EAST):
        for bay in bays(plan):
            bay.panel(k.skin, '9c968b', 0, bay.width, BASE, -8.4 if plan is EAST else -8.8 if bay.width < 100 else 0)
    Bay((52, 18.9), (54.4, 18.9)).panel(k.skin, CREAM, 0, 2.4, BASE, POD)
    Bay((-7.3, 39.3), (-13.5, 39.3)).panel(k.skin, CREAM, 0, 6.2, BASE, POD)
    front = bays(MID)[0]
    front.panel(k.skin, '9c968b', 0, front.width, -9, 0)
    for plan in (WEST, MID, NORTH):
        k.crown(plan, POD, 1.1, PALE, TILE)
    k.crown(EAST, ARM, 1, 'eceded', 'dfe2e3')
    podium_roof()


def podium_roof():
    sk, z = k.skin, POD+.05
    for x0, x1, y0, y1, step in ((-52, -16, -45, -27, 6), (6, 34, -35.6, -20, 5.6)):   # paving joints
        for i in range(1, round((x1-x0)/step)):
            sk.box('c4b4a6', x0+i*step, (y0+y1)/2, .16, y1-y0, z, z+.02)
        for i in range(1, round((y1-y0)/step)):
            sk.box('c4b4a6', (x0+x1)/2, y0+i*step, x1-x0, .16, z, z+.02)
    # Glazed light wells, a white machine room, the ribbed hall roof.
    solid(sk, '8c8378', rect(-33.5, -14.5, 11.4, 19.6), POD, POD+1.6)
    for i in range(9):
        (k.lamp if i % 4 == 3 else k.glass).box('566a72' if i > 3 else '4b4540', -33.5, -23.3+2.15*i, 11.4, 1.9, POD+1.6, POD+1.8)
        sk.box('8c8378', -33.5, -24.35+2.15*i+(.02 if i else -.0), 11.4, .28, POD+1.6, POD+1.72)
    solid(sk, 'e9ebea', rect(-18, -15.5, 8, 17), POD, POD+3.2)
    solid(sk, '7b6a5c', rect(-8.3, -15.5, 3.2, 16), POD, POD+.8)
    for i in range(7):
        sk.box('a79582', -8.3, -22.4+2.3*i, 3.3, .5, POD+.8, POD+1)
    solid(sk, 'a08f80', rect(21.5, -11, 33, 14), POD, POD+1.3)
    for i in range(8):
        sk.box('d5cabd', 6+i*4.43, -11, .4, 14, POD+1.3, POD+1.55)
    sk.box('8d6b5c', 21.5, -4.6, 13, 3, POD+1.3, POD+2.4)
    sk.box('927f70', -47.5, -8, 8, 14, POD, POD+3)
    for x, y, n in ((36, -34, 5), (36, -30.5, 5), (42, -26, 3), (41, -18, 3), (41, -11, 3), (41, -4, 3)):
        k.coolers(x, y, n, 3, POD)
    solid(sk, '9d9181', rect(48, 21, 6.6, 34), POD, POD+5)
    # Frame beams over the white roof of the trial centre.
    for y in (18.4, 46.8):
        sk.box('f1f2f1', 68.2, y, 27.4, .9, ARM+2.6, ARM+3.2)
        for x in (55.2, 64, 73, 81):
            sk.box('f1f2f1', x, y, .6, .9, ARM, ARM+2.6)
    solid(sk, 'e6e8e8', rect(59.5, 29.5, 8, 11), ARM, ARM+2.2)


def arrival():
    """Long single storey front hall round the corner and the ribbed walk to the road."""
    hall = [(2, -47.5), (62, -47.5), (62, -16.5), (52, -16.5), (52, -37), (2, -37)]
    for i, bay in enumerate(bays(hall)):
        if i in (3, 4):
            continue
        k.curtain(bay, 0, 4.6, 4.6, 3, .4, 'c5cbcc', '8f9a9e', .16)
        bay.panel(k.skin, '9c968b', 0, bay.width, BASE, 0)
        bay.ledge(k.skin, SHEET, 0, bay.width, 4.4, 5, .8)
    k.skin.face(SHEET, [(2, -47.5, 5), (62, -47.5, 5), (62, -37, 5), (2, -37, 5)])
    k.skin.face(SHEET, [(52, -37, 5), (62, -37, 5), (62, -16.5, 5), (52, -16.5, 5)])
    for i in range(1, 20):
        k.skin.box('bfc6c7', 2+i*3, -42.2, .12, 10.4, 5, 5.12)
    for i in range(1, 7):
        k.skin.box('bfc6c7', 57, -37+i*3, 9.8, .12, 5, 5.12)
    front = bays(hall)[0]
    for u in (18, 41):                                # porches with small white roofs
        k.doors(front, u, 3.4, 2.7)
        for e in (u-.18, u+3.42):
            front.ledge(k.skin, '4b5458', e, .16, 0, 2.7, .37)
        front.ledge(k.skin, 'eef0f0', u-.6, 4.6, 3, 3.3, 3)
    k.skin.box('d3d8d8', 62, -2, 8.6, 28, 4.2, 4.6)     # open roof beside the drive
    for y in (-14, -5, 4, 11):
        for x in (58.6, 65.4):
            k.skin.box(STEEL, x, y, .35, .35, BASE, 4.2)
    # Covered walk: steel frames with dark panels between them.
    x, w = -7.5, 12
    for i in range(10):
        y = -66.6+i*3.05
        k.skin.box('d6d3cb', x, y, w, .9, 5.2, 6)
        for s in (-1, 1):
            k.skin.box('d6d3cb', x+s*(w/2-.4), y, .5, .6, BASE, 5.2)
        if i < 9:
            k.glass.box('4d4640', x, y+1.52, w-1, 2.1, 5.5, 5.62)
            k.lamp.box('e8d9b2', x, y+1.52, 2.4, .3, 5.38, 5.48)
    for s in (-1, 1):
        k.skin.box(PALE, x+s*(w/2-.1), -52.8, .5, 28.4, 5.05, 6.15)
    k.skin.box('a8a398', x, -43.5, 14, 12, BASE, .02)
    k.steps(x, -49.5, 11, 6, .15, .4, -3)


wards()
low_blocks()
arrival()
k.save('hospital-ajou-suwon')
