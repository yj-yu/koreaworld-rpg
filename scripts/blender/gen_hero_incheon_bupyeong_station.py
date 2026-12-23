"""Bupyeong Station: shopping building, halls over the tracks and platforms.

Metres, plan points (x, z) with x east and z south, so Blender y = -z. Roofs,
the blue ridge roof, round east end, track deck and platform covers follow
the satellite picture. Heights come from shadows and storey counts of the
neighbours. Facades, doors, columns and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import CHALK, GREY, PALE, WHITE, Site

BASE = -5
OX, OZ = 10, 0
BLUE, SKYB, SAND, PINK = '8fb4bd', '9db8cc', 'bfb294', 'b08a86'
UX, UZ = .9974, .0718


def G(u, v):
    """Building grid, u along the tracks to the east, v toward the south."""
    return (-42.8-OX+u*UX-v*UZ, -58.6-OZ+u*UZ+v*UX)


def Q(u0, u1, v0, v1):
    return [G(u0, v0), G(u1, v0), G(u1, v1), G(u0, v1)]


def face(k, mat, color, pts):
    mat.face(color, [(G(u, v)[0], -G(u, v)[1], h) for u, v, h in pts])


def panels(k, b, lo, hi, module=3.4, step=4.2, joint='a7adae'):
    for i in range(1, round(b.width/module)):
        b.panel(k.s, joint, i*b.width/round(b.width/module), .07, lo, hi, .03)
    for i in range(1, int((hi-lo)/step)+1):
        if lo+i*step < hi:
            b.panel(k.s, joint, 0, b.width, lo+i*step, lo+i*step+.07, .03)


def main(k):
    top = 30
    bays = k.mass(k.s, CHALK, Q(0, 66, 0, 18), BASE, top)
    for b in bays:
        north = b.out.y > .9
        panels(k, b, 6, top-1)
        b.ledge(k.s, WHITE, 0, b.width, top-1.4, top+1.3, .35)
        if north:
            # Shop front, stepped glass bays and strip windows on the plaza.
            k.glazing(b, 1, b.width-1, .2, 4.8, 26, 2, .6, depth=.06)
            k.glazing(b, 22, 44, 7, 27, 9, 5, .42, depth=.25, w=.16)
            for u in (21, 44):
                b.ledge(k.s, WHITE, u, 1, 5, 29.4, 1.1)
            b.ledge(k.s, WHITE, 21, 24, 27, 28.4, 1.1)
            for f in range(4):
                for u0, u1 in ((2.4, 19.6), (46.4, 63.6)):
                    k.glazing(b, u0, u1, 8+f*5, 10.4+f*5, 7, 1, .38, depth=.06)
                    b.ledge(k.s, PALE, u0-.2, u1-u0+.4, 10.4+f*5, 10.7+f*5, .35)
            b.ledge(k.s, WHITE, 0, b.width, 5, 5.9, 3.6)
            b.panel(k.l, 'efe2c2', .5, b.width-1, 5.15, 5.7, 3.63)
            b.panel(k.l, 'efe2c2', .5, b.width-1, 4.8, 4.97, .12)
            for u in range(5, 66, 14):
                x, y, _ = b.at(u, 0, 3.1)
                k.box(k.s, PALE, x-.3, x+.3, -y-.3, -y+.3, BASE, 5, False)
        elif b.width > 30:
            for f in range(3):
                k.glazing(b, 3, b.width-3, 16.5+f*4.2, 18.8+f*4.2, 18, 1, .3, depth=.06)
    # Blue ridge roof inside the white rim.
    a, r, c = 1.4, 9.8, 16.6
    face(k, k.s, BLUE, [(1.4, r, top+2.6), (64.6, r, top+2.6), (64.6, a, top+.6), (1.4, a, top+.6)][::-1])
    face(k, k.s, 'a9ccd2', [(1.4, c, top+.6), (64.6, c, top+.6), (64.6, r, top+2.6), (1.4, r, top+2.6)])
    for u in (1.4, 64.6):
        pts = [(u, a, top), (u, c, top), (u, c, top+.6), (u, r, top+2.6), (u, a, top+.6)]
        face(k, k.s, PALE, pts if u < 9 else pts[::-1])
    for i in range(1, 16):
        u = 1.4+i*3.95
        for v0, v1, h0, h1 in ((a, r, .64, 2.64), (r, c, 2.64, .64)):
            face(k, k.s, '7fa5ae', [(u, v1, top+h1), (u+.12, v1, top+h1), (u+.12, v0, top+h0), (u, v0, top+h0)])


def west(k):
    # Lower wing with a sunken roof terrace and the small white framed house.
    for b in k.mass(k.s, 'c9c3b8', Q(-33.5, 0, -3, 23.5), BASE, 13):
        if b.width > 20:
            k.glazing(b, .8, b.width-.8, .2, 4.6, round(b.width/2.6), 2, .5, depth=.05)
            for h in (6.4, 9.8):
                k.glazing(b, 1.5, b.width-1.5, h, h+2, round(b.width/3), 1, .35, depth=.05)
        b.ledge(k.s, PINK if b.out.y > .9 else PALE, 0, b.width, 12.4, 14.2, .25)
    k.mass(k.s, '3d4a55', Q(-32.6, -8, -2, 22.6), 13, 13.1)
    k.mass(k.s, '34506e', Q(-31, -22, 0, 15), 13.1, 13.3)
    k.mass(k.s, 'a9aeb0', Q(-7.5, 0, -2.4, 18), 13, 26)
    for b in k.mass(k.s, WHITE, Q(-10, -.6, 18.4, 31), BASE, 22):
        panels(k, b, 8, 21)
    k.mass(k.s, 'a3bdc4', Q(-9, -1.6, 19.4, 30), 22, 22.06)
    for b in k.mass(k.s, PALE, Q(-44, -2, 26, 36.5), 6.4, 11):
        k.glazing(b, .8, b.width-.8, 7.6, 9.8, max(2, round(b.width/3)), 1, .35, depth=.05)
    for u, w in ((-38, 5), (-27, 7), (-14, 6)):
        k.mass(k.s, GREY, Q(u, u+w, 28.5, 33.5), 11, 12.8)


def terrace(k):
    """Southern roofs of the shopping block with plant and a garden."""
    for b in k.mass(k.s, CHALK, Q(0, 86.5, 18, 39.5), BASE, 23):
        if b.out.x > .9 or b.out.y < -.9:
            for f in range(3):
                k.glazing(b, 2, b.width-2, 9.5+f*4.4, 12+f*4.4, round(b.width/3.4), 1, .3, depth=.06)
        panels(k, b, 4, 22.5, 4.3)
        b.ledge(k.s, WHITE, 0, b.width, 22, 24.1, .25)
    k.flat(k.s, '8f8b82', Q(.5, 38, 18.5, 39), 23.05)
    k.flat(k.s, 'a3977b', Q(39.5, 86, 18.5, 39), 23.05)
    k.mass(k.s, WHITE, Q(38, 39.4, 18.5, 39), 23, 25)
    rng = k.rng
    for i in range(20):
        u, v = 1.5+rng.random()*32, 20+rng.random()*15
        c = rng.choice(['c7c9c6', 'b3b6b4', '9a5f52', 'd8d9d5', '7c8284', '8f5a50'])
        k.mass(k.s, c, Q(u, u+rng.uniform(1.2, 3.6), v, v+rng.uniform(1, 2.6)), 23, 23+rng.uniform(.8, 2.2))
    k.mass(k.s, WHITE, Q(20, 23, 27, 37), 23, 26)
    for q, h in (((70, 80, 25, 30), 1.2), ((69, 78, 33, 37.5), 1.6), ((80, 84, 24, 37), .8)):
        k.mass(k.s, 'b8ad95', Q(*q), 23, 23+h)
    # Round east end: a vault that closes in a quarter of a dome.
    lo, hi, mid, rad, start = 16, 27.5, 9.5, 10.5, 66
    k_pts = []
    for u, c in [(start, 1)]+[(start+10+10.5*sin(i*pi/16), cos(i*pi/16)) for i in range(9)]:
        k_pts.append([(u, mid+rad*cos(pi*j/10)*c, lo+(hi-lo)*sin(pi*j/10)*c) for j in range(11)])
    for a, b in zip(k_pts, k_pts[1:]):
        for j in range(10):
            c = ['b8a98a', 'c4b698', 'cbbfa4', 'a9b0ab', '8ea3a3'][min(4, j//2)]
            face(k, k.s, c, [a[j], b[j], b[j+1], a[j+1]])
    drum = [G(start, mid-rad), G(start+10, mid-rad)]+[G(start+10+10.5*sin(pi*j/12), mid-rad*cos(pi*j/12)) for j in range(1, 12)]+[
        G(start+10, mid+rad), G(start, mid+rad)]
    for b in k.mass(k.s, CHALK, drum, BASE, lo):
        if b.width < .5 or b.out.x < -.9:
            continue
        n = max(1, round(b.width/2.6))
        k.glazing(b, 0, b.width, .2, 4.6, n, 2, .55, depth=.05)
        k.glazing(b, 0, b.width, 6, 14.6, n, 3, .4, depth=.05)
        b.ledge(k.s, WHITE, 0, b.width, 4.7, 5.7, .5)
        b.ledge(k.s, WHITE, 0, b.width, 14.7, 16.2, .5)


def decks(k):
    """Halls on columns above the tracks."""
    lo = 7
    for b in k.mass(k.s, PALE, Q(-7.5, 28, 39.5, 86), lo, 24):
        for f in range(3):
            k.glazing(b, 2, b.width-2, lo+2+f*5, lo+4.6+f*5, round(b.width/3.2), 1, .3, depth=.05)
        panels(k, b, lo, 23, 4.6, 5)
        b.ledge(k.s, WHITE, 0, b.width, 23.2, 25, .25)
    k.flat(k.s, 'd4d0c4', Q(-1.5, 27.5, 40, 85.5), 24.05)
    k.mass(k.s, 'a6aaab', Q(-7.3, -1.5, 39.7, 85.8), 24, 24.6)
    k.mass(k.s, '8c9690', Q(-1, 13, 52, 74), 24, 24.5)
    for q, h in (((15, 19, 43, 47), 1.6), ((22, 27, 42, 50), 2), ((22, 27, 58, 68), 2.3), ((15, 21, 62, 68), 1.2), ((8, 13, 70, 75), 1.5),
                 ((0, 26, 76.5, 77.5), 1.2), ((14, 14.8, 40, 77), 1)):
        k.mass(k.s, 'e2dfd5' if h > 1.4 else 'bfbdb4', Q(*q), 24, 24+h)
    # Pale blue concourse roof, low toward the platforms.
    for b in k.mass(k.s, CHALK, Q(29, 55, 39.5, 91), lo, 14):
        if b.out.x > .9:
            k.glazing(b, .8, b.width-.8, lo+1.4, 13.2, 20, 2, .5, depth=.05)
            b.panel(k.l, 'efe2c2', .5, b.width-1, lo+.9, lo+1.2, .06)
    n = 9
    for i in range(n):
        v0, v1 = 39.4+i*5.75, 39.4+(i+1)*5.75
        c = SKYB if i % 2 else 'a4bed0'
        face(k, k.s, c, [(28.6, v1, 17), (57, v1, 14.4), (57, v0, 14.4), (28.6, v0, 17)])
    face(k, k.s, PALE, [(57, 39.4, 13.8), (57, 91.2, 13.8), (57, 91.2, 14.4), (57, 39.4, 14.4)][::-1])
    face(k, k.s, WHITE, [(28.6, 91.2, 13.8), (57, 91.2, 13.8), (57, 91.2, 14.4), (28.6, 91.2, 17)])
    face(k, k.s, GREY, [(55, 39.4, 13.8), (57, 39.4, 13.8), (57, 91.2, 13.8), (55, 91.2, 13.8)])
    for u in (-5, 6, 17, 27, 36, 46, 54.4):
        for v in (47.5, 64.6, 82):
            k.mass(k.s, 'a3a5a3', Q(u-.55, u+.55, v-.55, v+.55), BASE, lo, False)
    for v in (52, 60, 69, 77):
        for u in (2, 14, 32, 44):
            k.mass(k.l, 'e9e2cc', Q(u, u+6, v-.12, v+.12), lo-.2, lo-.05)


def platforms(k):
    for v in (56, 73.5):
        k.mass(k.s, 'b3b0a8', Q(-8, 236, v-4, v+4), BASE, 1.1)
        for s in (-1, 1):
            face(k, k.s, 'd8c26a', stripe(-8, 236, v+s*3.2, .3, 1.13))
        # Winged cover with a central gutter.
        for i in range(12):
            u0, u1 = 57+i*15, 57+(i+1)*15-.1
            c = ['8a8fae', '8186a8', '9094b0'][i % 3]
            face(k, k.s, c, [(u0, v, 4.9), (u1, v, 4.9), (u1, v-4.3, 5.6), (u0, v-4.3, 5.6)])
            face(k, k.s, c, [(u0, v+4.3, 5.6), (u1, v+4.3, 5.6), (u1, v, 4.9), (u0, v, 4.9)])
            face(k, k.s, 'c5c8cb', [(u0, v-4.3, 5.5), (u1, v-4.3, 5.5), (u1, v, 4.8), (u0, v, 4.8)])
            face(k, k.s, 'c5c8cb', [(u0, v, 4.8), (u1, v, 4.8), (u1, v+4.3, 5.5), (u0, v+4.3, 5.5)])
            k.mass(k.s, 'cfd2d6', Q(u0, u1, v-.35, v+.35), 4.86, 5.05)
            k.mass(k.s, PALE, Q(u0+7, u0+7.4, v-.2, v+.2), 1.1, 4.8, False)
            k.mass(k.l, 'efe9d6', Q(u0+2, u0+6, v+1.4, v+1.6), 4.85, 4.95)
            if i % 3 == 1:
                k.mass(k.s, '7d6a55', Q(u0+9, u0+12, v-.3, v+.3), 1.5, 1.62)
                k.mass(k.s, GREY, Q(u0+9.2, u0+11.8, v-.1, v+.1), 1.1, 1.5, False)


def stripe(u0, u1, v, w, h):
    return [(u0, v+w/2, h), (u1, v+w/2, h), (u1, v-w/2, h), (u0, v-w/2, h)]


def south(k):
    for b in k.mass(k.s, 'cbbfa6', Q(25, 105, 90.5, 116), BASE, 14):
        n = round(b.width/3)
        k.glazing(b, 1, b.width-1, .2, 4.4, n, 1, .45, depth=.05)
        k.glazing(b, 1, b.width-1, 6.8, 9, n, 1, .3, depth=.05)
        k.glazing(b, 1, b.width-1, 10.6, 12.6, n, 1, .3, depth=.05)
        b.ledge(k.s, WHITE, 0, b.width, 5, 5.6, 1.4 if b.out.y < -.9 else .3)
        b.ledge(k.s, 'e2dac6', 0, b.width, 13.2, 15, .3)
    k.flat(k.s, 'b3a686', Q(56, 104.4, 91, 115.4), 14.05)
    for i in range(16):
        k.mass(k.s, 'd2c7ab', Q(66+i*1.7, 67+i*1.7, 91.5, 94), 14, 14.9)
    for q, h in (((74, 82, 104, 106.5), 1.5), ((74, 76, 100, 104), 2.2), ((96, 104, 92, 98), 2.6), ((84, 90, 110, 112), .9)):
        k.mass(k.s, 'd9d3c4', Q(*q), 14, 14+h)
    for b in k.mass(k.s, 'c3c6c5', Q(30, 45, 92, 116.2), 14, 25):
        panels(k, b, 14, 25, 3, 3.6)
        k.glazing(b, 1.5, b.width-1.5, 16, 23, max(3, round(b.width/3)), 3, .35, depth=.06)
        b.ledge(k.s, WHITE, 0, b.width, 24.4, 25.8, .2)
    for b in k.mass(k.s, WHITE, Q(45.5, 52, 93, 106), 14, 22):
        k.glazing(b, .8, b.width-.8, 15, 20.6, 3, 2, .4, depth=.05)
    k.mass(k.s, 'cdbf9f', Q(46.6, 51, 94.2, 104.8), 22, 22.06)
    # Half round glass bay over the stairs.
    c = [(51+4.2*cos(pi*j/8), 91.5-3.6*sin(pi*j/8)) for j in range(9)]
    for b in k.mass(k.s, PALE, [G(*p) for p in c], 14, 19):
        if b.width < 3:
            k.glazing(b, 0, b.width, 14.4, 18.4, 1, 3, .4, depth=.05)
    k.mass(k.g, '6e98a3', [G(*p) for p in c], 19, 19.4)


if __name__ == '__main__':
    k = Site('Bupyeong station', 1899, (.8, .68, .46))
    main(k)
    west(k)
    terrace(k)
    decks(k)
    platforms(k)
    south(k)
    k.save('incheon-bupyeong-station')
