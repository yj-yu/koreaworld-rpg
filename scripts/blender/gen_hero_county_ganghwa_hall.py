"""Ganghwa County Office, Ganghwa-eup. Run build-bespoke.mjs county-ganghwa-hall.

Metres, front toward -Y (southwest, over the car park). Four full storeys and
a set back fifth. The plan of the roofs follows a satellite picture: a green
block and a small blue roof in the northwest, one long blue metal roof and a
grey flat end in the southeast. Walls, windows, porch and heights are estimates.
"""
from civic_block_kit import Bay, Block, bays, rect, shade, solid

BASE, STEP, EAVE, TOP = -3.5, 3.7, 14.8, 18.7
TILE, STONE, PALE = 'd6d0c3', 'b9b4a8', 'e9e6dd'
GREEN, BLUE, GREY = '83b59d', '3f74ad', '8d8f8c'
# Main body, with the end recessed in the northwest and the rear wing on the north side.
SLAB = [(-34, -6.5), (-31, -6.5), (-31, -10), (42, -10), (42, 11.4), (-10, 11.4), (-10, 13.6), (-28.6, 13.6),
        (-28.6, 5.6), (-34, 5.6)]
k = Block('Ganghwa county office', 394)


def part(bay, a, b):
    return Bay(bay.at(a, 0)[:2], bay.at(b, 0)[:2])


def slab():
    nook, cheek, front, east, back, step, wing, inner, corner, west = bays(SLAB)
    # The door hall stands near the middle of the front.
    runs = [(3, 28.6), (44.4, 70)]
    for a, b in runs:
        run = part(front, a, b)
        k.ribbon(run, STEP, 3, STEP, .95, 2.75, 1.6, TILE, None, .3, .5, .25, 'e2e0d8')
        k.punched(run, 0, 1, STEP, .8, 2.9, 3.66, 2.9, STONE, .35, .3)
        for f in range(1, 4):
            run.ledge(k.skin, PALE, 0, b-a, f*STEP+2.82, f*STEP+2.98, .5)
        for i in range(8):
            run.ledge(k.skin, PALE, min(max(0, i*(b-a)/7-.25), b-a-.5), .5, 0, EAVE, .3)
    for a in (0, 70):
        end = part(front, a, a+3)
        end.panel(k.skin, STONE, 0, 3, 0, EAVE)
        for f in range(4):
            k.pane(end, 1, 1, f*STEP+1, f*STEP+2.9, .03, .4, 0)
            end.panel(k.skin, PALE, .85, 1.3, f*STEP+.8, f*STEP+1, .07)
    # Long rear side with even window bands.
    for bay in (back, wing, west, nook, corner):
        k.ribbon(bay, 0, 4, STEP, 1, 2.6, 1.9, TILE, None, .25, .5, .2, 'cfccc2')
        for f in range(1, 5):
            bay.panel(k.skin, shade(TILE, .86), 0, bay.width, f*STEP-.12, f*STEP+.04, .04)
    for bay in (cheek, step, inner):
        bay.panel(k.skin, TILE, 0, bay.width, 0, EAVE)
    for u, w in ((0, 8.9), (12.5, 8.9)):
        east.panel(k.skin, TILE, u, w, 0, EAVE)
    k.ribbon(part(east, 8.9, 12.5), 0, 4, STEP, 1, 2.7, 1.8, TILE, None, .4, .4)
    for bay, u in ((east, 9.5), (back, 20), (west, 4.8)):
        k.doors(bay, u, 2.2, 2.4, 0, .15)
        bay.ledge(k.skin, STONE, u-.9, 4, 2.9, 3.1, 1.5)
    k.foot(SLAB, BASE, .35)
    k.crown(SLAB, EAVE, .9, PALE, GREY)
    # Broad white coping toward the car park.
    front.ledge(k.skin, 'f1efe9', -.1, front.width+.2, EAVE+.1, EAVE+1.05, .3)


def upper(plan, top, roof, wall=TILE):
    """Set back fifth floor with windows on its long sides."""
    for bay in bays(plan):
        if bay.width > 8:
            k.ribbon(bay, EAVE, 1, top-EAVE, 1, 2.6, 1.9, wall, None, .2, .6, .18)
        else:
            bay.panel(k.skin, wall, 0, bay.width, EAVE, top)
    if roof:
        k.crown(plan, top, .7, 'dfe2da', roof)


def metal(x0, x1, y0, y1, lo, rise, n):
    """Blue seamed roof with a low ridge along the building."""
    a, b, c, d = x0-.5, x1+.5, y0-.5, y1+.5
    m = (c+d)/2
    sk = k.skin
    sk.face(shade(BLUE, 1.08), [(a, c, lo), (b, c, lo), (b, m, lo+rise), (a, m, lo+rise)])
    sk.face(BLUE, [(b, d, lo), (a, d, lo), (a, m, lo+rise), (b, m, lo+rise)])
    for x, q in ((a, [(a, d, lo), (a, c, lo), (a, m, lo+rise)]), (b, [(b, c, lo), (b, d, lo), (b, m, lo+rise)])):
        sk.face(TILE, q)
    for i in range(n+1):
        x = a+(b-a-.12)*i/n
        for y in (c, d):
            q = [(x, y, lo+.09), (x+.12, y, lo+.09), (x+.12, m, lo+rise+.09), (x, m, lo+rise+.09)]
            sk.face(shade(BLUE, 1.3), q if y == c else q[::-1])
    e = bays([(a, c), (b, c), (b, d), (a, d)])
    for bay in e:
        bay.panel(sk, PALE, 0, bay.width, lo-.35, lo, .02)
    sk.face(shade(PALE, .6), [(a, d, lo-.35), (b, d, lo-.35), (b, c, lo-.35), (a, c, lo-.35)])


def roofs():
    upper([(-28, -8), (-8.2, -8), (-8.2, 5.4), (-28, 5.4)], TOP, GREEN)
    k.plant(-14.6, -5.6, 5, 3, TOP, 3, 'dbd9d1')
    metal(-28, -10.6, 7.2, 13, EAVE+1.15, .7, 22)
    upper(rect(13, -2.4, 35, 12.4), TOP-.4, None)
    metal(-4.5, 30.5, -8.6, 3.8, TOP-.4, .9, 44)
    # Stair head between the blocks, water tank and the row of machines behind.
    solid(k.skin, 'e4e2da', rect(-3.4, 5.6, 3.6, 3.4), EAVE, TOP+1.6)
    Bay((-1.6, 3.9), (-1.6, 7.3)).panel(k.skin, '6d7478', 1.1, 1, EAVE+.1, EAVE+2.2, .04)
    k.skin.box('b8c4cc', -6.6, 3.6, 2.6, 2.6, EAVE, EAVE+2.6)
    k.coolers(3, 7, 5, 2.4, EAVE)
    k.coolers(4.2, 9.4, 4, 2.4, EAVE)
    k.plant(22, 7.4, 9, 3, EAVE, 1.8, 'b9bcba')
    k.coolers(-32.6, -4, 3, 3, EAVE, 'y')
    for y in (-6, 0, 6):
        k.skin.box('a9aaa6', 36.3, y, 11, .12, EAVE, EAVE+.12)


def door_hall():
    """Glazed bay over the main door with a porch above the drive."""
    front = part(bays(SLAB)[2], 28.6, 44.4)
    w = front.width
    for u in (0, w-1.2):
        front.ledge(k.skin, STONE, u, 1.2, 0, EAVE, .9)
    k.curtain(front, 4, 14, 3.4, 1.7, .4, cap=.16, x0=1.2, x1=w-1.2)
    front.panel(k.skin, PALE, 1.2, w-2.4, 14, EAVE, .3)
    k.curtain(front, 0, 4, 4, 1.7, .7, x0=1.2, x1=w-1.2)
    for i in range(1, 4):
        front.ledge(k.skin, PALE, i*w/4-.2, .4, 4, 14, .6)
    k.doors(front, w/2-3, 6, 2.6, 0, .3)
    x = front.at(w/2, 0)[0]
    k.canopy(x, -13, 14, 6, 3.7, .6, [(x-6.2, -15.3), (x+6.2, -15.3)], 'dbd7cc', BASE, .7, STONE)
    k.skin.box('aaa69b', x, -13, 16, 6, BASE, .02)
    k.steps(x, -16, 12, 3, .15, .36, BASE)
    # Low planters and flag poles beside the porch.
    for a, b in ((-28, -4), (15, 38)):
        k.skin.box(STONE, (a+b)/2, -11.6, b-a, 1.5, BASE, .5)
        k.skin.box('5f7049', (a+b)/2, -11.6, b-a-.4, 1.1, .45, 1.05)
    for i in range(3):
        k.skin.box('d9dcdc', x-13+1.8*i, -14, .13, .13, BASE, 9.5+(i == 1)*.8)
    k.skin.box(STONE, x-11.2, -14, 5.4, 1.4, BASE, .35)


slab()
roofs()
door_hall()
k.save('county-ganghwa-hall')
