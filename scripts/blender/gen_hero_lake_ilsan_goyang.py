"""Wolpajeong, the octagonal two-storey pavilion on Dalmaji island, Ilsan Lake Park.

Metres, centre of the octagon. A stone terrace carries eight round columns,
the upper floor has a balcony with a carved rail, and two curved tile roofs
end in a finial. Colours follow painted timber in general, without a copy
of a real pattern. Heights, column spacing and roof curve are estimates.
"""
from math import cos, pi, sin, tan
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_peace_paju_odusan import circle, edges, export, ring, start

RED, GREEN, TEAL, TILE, RIDGE = '7d3a2c', '3f6654', '51786a', '4a4f52', '3b4043'
GRANITE, PALE, OCHRE, WHITE = 'b3ada1', 'c9c4b8', 'b08a4c', 'd9d3c2'
SIDES = 8


def octagon(r, turn=.5):
    return circle((0, 0), r, SIDES, turn)


def between(p, q, t):
    return tuple(a+(b-a)*t for a, b in zip(p, q))


def beam(mat, color, a, b, w, h, sides=(0, 1, 2, 3), ends=True):
    """Square bar whose top runs from a to b. Sides are top, right, bottom, left."""
    dx, dy = b[0]-a[0], b[1]-a[1]
    d = (dx*dx+dy*dy)**.5 or 1
    u, v = -dy/d*w/2, dx/d*w/2
    p = [[(e[0]+s*u, e[1]+s*v, e[2]-k) for s, k in ((-1, 0), (1, 0), (1, h), (-1, h))] for e in (a, b)]
    for i in sides:
        j = (i+1) % 4
        mat.face(color, [p[0][i], p[1][i], p[1][j], p[0][j]][::-1])
    if ends:
        mat.face(color, p[0])
        mat.face(color, p[1][::-1])


def terrace():
    for r, lo, hi, c in ((6.5, -2.5, .22, 'a29c90'), (6.15, .2, .44, GRANITE), (5.8, .4, .66, PALE)):
        solid(stone, c, octagon(r), lo, hi)
    for bay in edges(octagon(5.8)):
        for k in range(1, 5):
            bay.panel(stone, '8d877c', k*bay.width/5-.01, .025, .42, .66, .01)
    for i in range(6):
        a = octagon(5.6-.8*i)
        b = octagon(5.57-.8*i)
        for k in range(8):
            stone.face('8f897d', [(*a[k-1], .665), (*a[k], .665), (*b[k], .665), (*b[k-1], .665)])


def storey(r, z, top, rail, lattice):
    """Columns, tie beams, brackets and the balcony of one floor."""
    posts = octagon(r)
    for x, y in posts:
        solid(stone, PALE, circle((x, y), .33, 8), z, z+.2)
        solid(paint, RED, circle((x, y), .19, 8), z+.18, top-.5)
        solid(paint, GREEN, circle((x, y), .205, 8), top-.95, top-.5)
        for k, s in ((0, .5), (1, .74), (2, .98)):
            paint.box((TEAL, OCHRE, GREEN)[k], x, y, s, s, top-.5+.16*k, top-.36+.16*k)
    for a, b in zip(posts, posts[1:]+posts[:1]):
        beam(paint, GREEN, (*a, top-.5), (*b, top-.5), .2, .3)
        beam(paint, OCHRE, (*a, top-.8), (*b, top-.8), .12, .06)
        beam(paint, TEAL, (*a, top-.05), (*b, top-.05), .24, .22)
        for t in (.25, .5, .75):
            x, y = between(a, b, t)
            paint.box(OCHRE, x, y, .34, .34, top-.5, top-.27)
        # Bracket wings beside each column.
        for t in (.1, .9):
            x, y = between(a, b, t)
            paint.box(TEAL, x, y, .2, .2, top-1.05, top-.8)
        if lattice:
            # Folding lattice screens left open in the middle bay.
            for s in (.08, .92):
                p, q = between(a, b, s), between(a, b, .3 if s < .5 else .7)
                beam(paint, GREEN, (*p, z+1), (*q, z+1), .07, .8)
                for k in range(4):
                    x, y = between(p, q, k/3)
                    paint.box(GREEN, x, y, .05, .05, z+1, top-.85)
                for k in range(3):
                    h = z+1.35+.42*k
                    beam(paint, GREEN, (*p, h), (*q, h), .045, .045, ends=False)
    if rail:
        ringp = octagon(rail)
        for a, b in zip(ringp, ringp[1:]+ringp[:1]):
            for h, w in ((.92, .1), (.62, .06), (.2, .07)):
                beam(paint, RED, (*a, z+h), (*b, z+h), w, w, ends=False)
            for k in range(9):
                x, y = between(a, b, k/9)
                paint.box(RED if k else GREEN, x, y, .06 if k else .13, .06 if k else .13, z, z+(.62 if k else 1.08))
            for k in range(5):
                x, y = between(a, b, (k+.5)/5)
                paint.box(OCHRE, x, y, .18, .18, z+.63, z+.84)


def floor(r, z):
    """Timber floor with joists over the open ground storey."""
    solid(paint, '6d4a37', octagon(r), z-.14, z, bottom=True)
    ring(paint, GREEN, octagon(r+.03), octagon(r-.25), z-.42, z-.1)
    for i in range(-3, 4):
        w = 2*(r*cos(pi/8)-.3-max(0, abs(i)*1.1-1.7))
        if w > 1:
            paint.box('5f7468', 0, 1.1*i, w, .16, z-.34, z-.14)
    for k in range(8):
        a, b = octagon(r)[k-1], octagon(r)[k]
        for j in range(5):
            x, y = between(a, b, (j+.5)/5)
            paint.box(WHITE, x, y, .1, .1, z-.36, z-.26)


def tiled_roof(eave, neck, z, rise, lift, rows):
    """Octagonal roof with a concave slope and corners that sweep up."""
    m, n = 5, rows
    tan8 = tan(pi/8)
    ap0, ap1 = eave*cos(pi/8), neck*cos(pi/8)

    def at(side, t, s):
        # t runs from -1 to 1 along the eave, s from 0 at the eave to 1.
        ap = ap0+(ap1-ap0)*s+.22*(1-s)*t*t
        h = z+rise*(.52*s+.48*s**2.3)+lift*abs(t)**3*(1-s)**2
        a = 2*pi*side/8
        x, y = ap, ap*tan8*t
        return x*cos(a)-y*sin(a), x*sin(a)+y*cos(a), h

    for side in range(8):
        for i in range(n):
            for j in range(m):
                t0, t1, s0, s1 = 2*i/n-1, 2*(i+1)/n-1, j/m, (j+1)/m
                p = [at(side, t0, s0), at(side, t1, s0), at(side, t1, s1), at(side, t0, s1)]
                stone.face(TILE, p)
                if j < 3:
                    q = [(x, y, h-.2) for x, y, h in p]
                    paint.face('6b4f3b' if (i+j) % 2 else '5b7466', q[::-1])
            # Cover tile rows as raised ribs, flat topped.
            t = (2*i+1)/n-1
            for j in range(m):
                a, b = at(side, t, j/m), at(side, t, (j+1)/m)
                beam(stone, '565c5f', (a[0], a[1], a[2]+.07), (b[0], b[1], b[2]+.07), .1, .08, (0, 1, 3), j == 0)
            a, b = at(side, 2*i/n-1, 0), at(side, 2*(i+1)/n-1, 0)
            stone.face(RIDGE, [(*a[:2], a[2]-.2), (*b[:2], b[2]-.2), b, a])
            # Painted rafter ends below the eave.
            c = at(side, t, .07)
            d = at(side, t, .5)
            beam(paint, GREEN, (c[0], c[1], c[2]-.2), (d[0], d[1], d[2]-.2), .11, .13, (1, 2, 3))
        for j in range(m):
            a, b = at(side, 1, j/m), at(side, 1, (j+1)/m)
            beam(stone, RIDGE, (a[0], a[1], a[2]+.24), (b[0], b[1], b[2]+.24), .24, .3, (0, 1, 3), j == 0)
            if j < 3:
                beam(paint, GREEN, (a[0], a[1], a[2]-.12), (b[0], b[1], b[2]-.12), .22, .3, (1, 2, 3))
        a = at(side, 1, 0)
        stone.box('6b7173', a[0], a[1], .25, .25, a[2]+.1, a[2]+.36)


def lamps():
    for x, y in octagon(2.3):
        glow.box('f1dcb0', x, y, .3, .3, 3.5, 3.9)
    for x, y in octagon(1.6):
        glow.box('f1dcb0', x, y, .26, .26, 7.0, 7.36)
    ring(glow, 'e8d2a2', octagon(4.45), octagon(4.3), 3.98, 4.04)


def build():
    terrace()
    storey(4.6, .66, 4.15, 0, False)
    # Low bench rails between the ground columns, open on two sides.
    posts = octagon(4.6)
    for k in range(8):
        if k % 4 == 1:
            continue
        a, b = posts[k], posts[(k+1) % 8]
        beam(paint, RED, (*a, 1.12), (*b, 1.12), .4, .08)
        for t in (.33, .67):
            paint.box(RED, *between(a, b, t), .1, .1, .66, 1.05)
    tiled_roof(6.35, 4.35, 4.12, .95, .42, 9)
    floor(4.35, 5.2)
    # Stair inside, along the north side.
    for i in range(15):
        paint.box('6d4a37', -1.9+.26*i, 2.4, .27, 1, .66+.3*(i+1)-.1, .66+.3*(i+1))
    for y in (1.92, 2.88):
        beam(paint, RED, (-2.1, y, .72), (1.85, y, 5.1), .07, .24)
    storey(3.45, 5.2, 8.0, 4.15, True)
    solid(paint, '5d4434', octagon(3.6), 7.95, 8.05, bottom=True)
    tiled_roof(5.35, .35, 8.0, 2.9, .5, 9)
    for r, lo, hi, c in ((.5, 10.7, 11.05, RIDGE), (.34, 11.05, 11.25, '8f9494'), (.44, 11.25, 11.6, TILE), (.2, 11.6, 11.95, '8f9494')):
        solid(stone, c, circle((0, 0), r, 10), lo, hi)
    lamps()


if __name__ == '__main__':
    start()
    mats = stone, paint, glow = kit.finishes('Granite and roof tiles')
    paint.mat.name = 'Painted timber'
    paint.mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .72
    paint.mat.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0
    build()
    export('lake-ilsan-goyang', mats)
