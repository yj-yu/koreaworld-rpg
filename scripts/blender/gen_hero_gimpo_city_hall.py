"""Gimpo City Hall: three linked office blocks and a gabled annex on a hillside.

Metres, plan points are (x, z), x east and z south. The blocks share a frame
(u, v) with v toward the hill. The plan follows public map outlines. The green
roofs, red roofed penthouse, deep upright fins, planted west roof and the pale
stair block of the annex follow aerial views. Heights, storeys, windows, the
entrance side and lighting are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_hwaseong_city_hall import pane

CREAM, SHADE, JOINT, FRAME, STONE = 'e4dfd2', 'cfc9bb', 'b9b3a5', '8c9496', 'a9a59b'
GREEN, TEAL, RED, DARKRED, GREY = '4f9c7d', '66aa9c', 'b2604d', '9c5042', '8d9292'
C, D = .867, .498
BASE, GROUND, RISE, TOP = -6, -1.2, 3.9, 19.6


def uv(*pts):
    return [(u*C-v*D, u*D+v*C) for u, v in pts]


def rect(u0, u1, v0, v1):
    return uv((u0, v0), (u1, v0), (u1, v1), (u0, v1))


def wall(k, pts, lo, hi, color=CREAM, top=GREY, cap=.35):
    """Mass with a pale coping that stands above the roof inside it."""
    faces = k.mass(k.s, color, pts, lo, hi)
    ring = [(x, -z, hi+.03) for x, z in pts]
    if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(ring, ring[1:]+ring[:1])) < 0:
        ring.reverse()
    k.s.face(top, ring)
    for b in faces:
        b.ledge(k.s, 'e8e7e1', 0, b.width, hi-.35, hi+.75, cap)
    return faces


def cells(k, bay, color, u0, u1, n, floors, first, rise, top=None):
    """Wall skin in bay sized panels, so no part is culled behind the windows."""
    du = (u1-u0)/n
    if 0 < u0 < .5 and top:
        for a, w in ((0, u0), (u1, bay.width-u1)):
            bay.panel(k.s, color, a, w, first, top, .012)
    if top:
        for i in range(n):
            bay.panel(k.s, color, u0+i*du, du, first+floors*rise, top, .012)
    for f in range(floors):
        for i in range(n):
            bay.panel(k.s, color, u0+i*du, du, first+f*rise, first+(f+1)*rise, .012)


def facade(k, bay, u0, u1, mod=3.25, fin=1.0, floors=5, first=GROUND, rise=RISE, lit=.25):
    """Upright fins from ground to cornice with paired windows between them."""
    n = max(1, round((u1-u0)/mod))
    du = (u1-u0)/n
    cells(k, bay, CREAM, u0, u1, n, floors, first, rise, TOP)
    for f in range(floors):
        lo = first+f*rise
        for i in range(n):
            a = u0+i*du
            for j in range(2):
                pane(k, bay, a+.3+j*(du-.6)/2, (du-.6)/2, lo+1.0, lo+3.0, .04, lit)
            bay.panel(k.s, 'c9ccca', a+du/2-.05, .1, lo+1.0, lo+3.0, .09)
            bay.panel(k.s, 'c9ccca', a+.3, du-.6, lo+2.35, lo+2.43, .08)
        bay.ledge(k.s, SHADE, u0, u1-u0, lo+.82, lo+1.0, .22)
        if f:
            bay.panel(k.s, JOINT, u0, u1-u0, lo-.04, lo+.04, .02)
    if fin:
        for i in range(n+1):
            bay.ledge(k.s, CREAM, min(max(u0+i*du-.16, 0), bay.width-.32), .32, BASE, first+floors*rise-.5, fin)


def small(k, bay, us, floors=5, w=1.3, h=1.4, top=TOP):
    cells(k, bay, CREAM, 0, bay.width, len(us), floors, GROUND, RISE, top)
    for f in range(floors):
        lo = GROUND+f*RISE+1.2
        for u in us:
            pane(k, bay, u, w, lo, lo+h, .03, .2)
            bay.ledge(k.s, SHADE, u-.12, w+.24, lo-.14, lo, .16)
            bay.ledge(k.s, SHADE, u-.12, w+.24, lo+h, lo+h+.12, .16)


def block(k, pts, roof, long_sides, hi=TOP, fin=1.0):
    for i, b in enumerate(wall(k, uv(*pts), BASE, hi, CREAM, roof, .3)):
        if b.width > long_sides:
            facade(k, b, .3, b.width-.3, fin=fin)
        elif b.width > 14:
            small(k, b, (b.width*.28, b.width*.5-.65, b.width*.72-1.3))
        elif b.width > 6:
            small(k, b, (b.width/2-.65,))
        b.panel(k.s, STONE, 0, b.width, BASE, GROUND+.7, .06)


def gable(k, pts, lo, rise, color, over=.5):
    """Low gable over a quad. Points 0 to 1 and 3 to 2 are the eaves."""
    (a, b, c, d) = [(x, -z) for x, z in pts]
    m, n = [((p[0]+q[0])/2, (p[1]+q[1])/2, lo+rise) for p, q in ((a, d), (b, c))]
    a, b, c, d = [(*p, lo) for p in (a, b, c, d)]
    k.s.face(color, [m, n, b, a])
    k.s.face(DARKRED if color == RED else color, [d, c, n, m])
    k.s.face(CREAM, [d, m, a])
    k.s.face(CREAM, [b, n, c])


def main_block(k):
    block(k, [(-36.7, -13.7), (21.5, -13.7), (21.5, 8.2), (-37.6, 8.2)], GREEN, 30)
    # Teal field of the east half and the narrow gutter strip along the front.
    k.mass(k.s, TEAL, rect(3, 21, -13, 7.4), TOP, TOP+.08)
    k.mass(k.s, 'c8c6bb', rect(-36, 21, -10.6, -10.3), TOP, TOP+.35)
    # Penthouse under a low red gable.
    p = rect(-13, 4, -7.6, 6.4)
    for b in k.mass(k.s, CREAM, p, TOP, TOP+3.1):
        n = round(b.width/3.4)
        for i in range(n):
            pane(k, b, i*b.width/n+.8, 1.7, TOP+1, TOP+2.3, .03, .1)
    gable(k, rect(-13.5, 4.5, -8.1, 6.9), TOP+3.05, 1.3, RED)
    k.mass(k.s, SHADE, rect(-13.5, 4.5, -8.1, 6.9), TOP+2.85, TOP+3.05)
    k.mass(k.s, 'd9d8cf', rect(-18.4, -14.4, -4.5, 1), TOP, TOP+2.2)
    for i in range(4):
        k.mass(k.s, GREY, rect(-31+i*2, -29.6+i*2, 2.4, 4), TOP, TOP+1.3)
    for u, v in ((8, -9), (12, -8.6), (17, -3)):
        k.mass(k.s, 'cfd2cc', rect(u, u+1.4, v, v+1), TOP, TOP+1)
    # Upright bay that carries the crest at the middle of the front.
    k.mass(k.s, CREAM, rect(-9.2, -1.2, -14.9, -13.5), BASE, TOP+2)
    b = k.edge(*uv((-1.2, -14.9), (-9.2, -14.9)))
    k.glazing(b, 1.1, 6.9, 5.2, TOP-1.6, 4, 7, .3, 'c9ccca', .05)
    for u in (.35, 7.05):
        b.ledge(k.s, CREAM, u, .6, 5, TOP-1, .35)
    b.ledge(k.s, SHADE, 0, 8, TOP-1.4, TOP-1.1, .3)


def porch(k):
    """Drive-in porch on four columns, with broad steps."""
    k.mass(k.s, CREAM, rect(-14, 3.6, -22.6, -13.6), 3.3, 4.5)
    k.mass(k.s, SHADE, rect(-13.4, 3, -22, -13.8), 4.5, 4.55)
    for i in range(3):
        k.mass(k.l, 'f0e4c8', rect(-11.8+i*5.2, -9+i*5.2, -18.6, -17.4), 3.24, 3.32)
    for u in (-12.8, 2.0):
        for v in (-21.8, -15.6):
            k.mass(k.s, CREAM, rect(u-.1, u+.7, v, v+.8), BASE, 3.3)
            k.mass(k.s, STONE, rect(u-.25, u+.85, v-.15, v+.95), BASE, GROUND+.5)
    for i in range(6):
        k.mass(k.s, 'bdb9ae', rect(-11-i*.36, .6+i*.36, -18.2-i*.36, -13.6), BASE, GROUND+.1-i*.15)
    door = k.edge(*uv((-.4, -14.95), (-10, -14.95)))
    k.mass(k.g, '35444a', rect(-10, -.4, -14.93, -13.6), BASE, 3.3)
    for i in range(5):
        door.panel(k.l, 'aaa38e', i*1.92+.08, 1.76, GROUND+.12, 1.5, .03)
        for a in (i*1.92, i*1.92+.92):
            door.ledge(k.s, 'c9ccca', a, .08, GROUND+.1, 3.3, .1)
    door.ledge(k.s, 'c9ccca', 0, door.width, 1.5, 1.64, .12)


def east_block(k):
    block(k, [(31.3, -13.8), (54, -13.8), (53.8, 20.6), (31.2, 20.6)], GREEN, 30)
    k.mass(k.s, TEAL, rect(44.4, 50.6, -6, 13.4), TOP, TOP+2.6)
    k.mass(k.s, CREAM, rect(44, 51, -6.4, 13.8), TOP+2.6, TOP+2.85)
    k.mass(k.s, TEAL, rect(44.3, 50.7, -6.1, 13.5), TOP+2.85, TOP+2.92)
    b = k.edge(*uv((44.36, -6), (44.36, 13.4)))
    for i in range(6):
        pane(k, b, 1+i*3.1, 1.8, TOP+.9, TOP+2.1, .04, .1)
    k.mass(k.s, 'd9d8cf', rect(46, 51.6, 14.4, 18.8), TOP, TOP+3)
    k.mass(k.s, GREY, rect(34, 36.4, 15, 17.4), TOP, TOP+1.4)


def west_block(k):
    block(k, [(-67.1, -13.7), (-50.9, -13.7), (-50.9, -4.5), (-47.6, -4.5), (-47.7, 19.8), (-53, 23.2), (-60.3, 23.2), (-60.3, 19.9), (-67.1, 19.9)], STONE, 24)
    # Planted roof: beds, decking and a pale stair head.
    for a in ((-66, -56.4, -12.6, -9.4), (-51.8, -48.6, -3.2, 18.6), (-65.8, -62.4, 6, 18.8), (-58.8, -53.4, 14, 21.6)):
        k.mass(k.s, 'c5beae', rect(*a), TOP, TOP+.55)
        k.mass(k.s, '5a6b47', rect(a[0]+.25, a[1]-.25, a[2]+.25, a[3]-.25), TOP+.55, TOP+.75)
    k.mass(k.s, '9b7f61', rect(-61.6, -52.8, -2, 12.6), TOP, TOP+.12)
    k.mass(k.s, 'dedbd0', rect(-66, -56, -8.4, -3.6), TOP, TOP+2.7)
    b = k.edge(*uv((-66, -3.6), (-56, -3.6)))
    for i in range(3):
        pane(k, b, 1+i*3, 2, TOP+.3, TOP+2.2, .03, .2)
    # Open pergola over the deck.
    for u in (-61, -57.2, -53.4):
        for v in (1, 9):
            k.mass(k.s, '7c6a55', rect(u, u+.2, v, v+.2), TOP, TOP+2.4)
        k.mass(k.s, '7c6a55', rect(u, u+.2, .4, 9.8), TOP+2.4, TOP+2.6)
    for i in range(9):
        k.mass(k.s, '8b7860', rect(-61.4, -52.8, .6+i*1.1, .72+i*1.1), TOP+2.6, TOP+2.72)


def links(k):
    """Glazed bridges between the blocks, with a concrete frame above."""
    for u0, u1, v0, v1 in ((-47.7, -36.8, -3, 5.4), (21.4, 31.3, -1.2, 3.8)):
        k.mass(k.s, SHADE, rect(u0, u1, v0, v1), BASE, 7)
        k.mass(k.s, GREY, rect(u0+.1, u1-.1, v0, v1-.4), 7, 7.1)
        b = k.edge(*uv((u0, v1), (u1, v1)))
        for lo in (GROUND+.9, GROUND+.9+RISE):
            k.glazing(b, .5, b.width-.5, lo, lo+2.2, 5, 1, .3, 'c9ccca', .04)
    for u0, u1, v0, v1 in ((-51, -35.8, -4.5, -3), (21.4, 31.4, -4.4, -1.2)):
        for b in k.mass(k.s, CREAM, rect(u0, u1, v0, v1), BASE, TOP):
            if b.width > 8:
                for f in range(5):
                    lo = GROUND+f*RISE
                    k.glazing(b, 1.2, b.width-1.2, lo+.9, lo+3.1, 5, 1, .3, 'c9ccca', .04)
    for u0, u1, v1 in ((-47.7, -37, 5.2), (21.4, 31.3, 3.4)):
        k.mass(k.s, CREAM, rect(u0, u1, v1-.7, v1), TOP-1.3, TOP)
    stair = k.mass(k.s, CREAM, rect(27.6, 31.7, -9.1, -4.2), BASE, TOP+1.6)
    small(k, stair[0], (1.2,), top=TOP+1.6)
    small(k, stair[2], (1.2,), top=TOP+1.6)


def annex(k):
    """Two storeys on the slope behind: pale stair block and a red gable."""
    floor = 6.8
    hi = 14.8
    quad = [(-7.6, 20.2), (31.6, 47), (23.6, 55.8), (-12.8, 32.6)]
    for b in k.mass(k.s, CREAM, quad, 0, hi):
        if b.width > 30:
            for f in range(2):
                lo = floor+f*RISE
                n = round(b.width/3.3)
                cells(k, b, CREAM, 0, b.width, n, 1, lo, RISE)
                for i in range(n):
                    du = b.width/n
                    pane(k, b, i*du+.45, du-.9, lo+1, lo+2.9, .03)
                    b.panel(k.s, 'c9ccca', i*du+du/2-.05, .1, lo+1, lo+2.9, .08)
                    b.ledge(k.s, CREAM, i*du, .3, 1, hi, .4)
                b.ledge(k.s, SHADE, 0, b.width, lo+.8, lo+1, .3)
        b.ledge(k.s, SHADE, 0, b.width, hi-.35, hi, .55)
    gable(k, [(-7.9, 19.4), (32.6, 47), (23.8, 56.8), (-13.6, 33)], hi, 2.5, RED)
    big = [(-23.5, 12.1), (-12.2, 18.5), (-18.4, 27.4), (-30.6, 19.4)]
    low = [(-12.4, 18.2), (-7.8, 24.6), (-13.4, 32.2), (-25, 23.6), (-18.6, 27.2)]
    for pts, top in ((low, 14.4), (big, 17.6)):
        for b in wall(k, pts, 0, top, 'ece7d9', 'd8d2c3', .15):
            if b.width > 8:
                for i in range(3):
                    lo = 7+i*3.4
                    if lo+1.6 < top:
                        for u in (b.width*.3-.6, b.width*.7-.6):
                            pane(k, b, u, 1.2, lo, lo+1.5, .03, .2)
                            b.ledge(k.s, SHADE, u-.1, 1.4, lo-.14, lo, .14)


if __name__ == '__main__':
    k = Kit('City hall', 1987, (.76, .6, .38))
    main_block(k)
    porch(k)
    east_block(k)
    west_block(k)
    links(k)
    annex(k)
    k.save('gimpo-city-hall')
