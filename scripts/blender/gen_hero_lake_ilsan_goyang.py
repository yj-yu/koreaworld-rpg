"""Wolpajeong, the octagonal pavilion on Dalmaji island, Ilsan Lake Park.

Metres, centre of the octagon. After a tourism photo: eight pale stone posts
lift a wide timber deck with a red skirt and railing, eight red columns with
painted brackets carry one broad tiled roof, and a white finial with a rod
stands on top. An open stair climbs the west side. The roof is about 13 m
wide in the satellite picture; the heights are estimates from the photo.
"""
from math import cos, pi, sin, tan
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import solid
from gen_hero_peace_paju_odusan import circle, edges, export, start

RED, GREEN, TEAL, TILE, RIDGE = '6e2c2a', '357055', '4f8a78', '4d4b49', '3d3a38'
OCHRE, WHITE = 'b8874a', 'd9d3c2'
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


DECK, POSTS, EDGE, EAVE = 3.0, 4.1, 5.6, 6.95


def undercroft():
    solid(stone, 'b9b2a4', octagon(6.45), -2.5, .14)
    for r in (6.2, 4.9, 3.4, 2):
        q, t = octagon(r), octagon(r-.03)
        for k in range(8):
            stone.face('8f897d', [(*q[k-1], .145), (*q[k], .145), (*t[k], .145), (*t[k-1], .145)])
    for x, y in octagon(POSTS):
        solid(stone, 'b7b0a2', circle((x, y), .42, 8), .1, .3)
        solid(stone, 'ddd7c9', circle((x, y), .29, 10), .3, DECK-.42)
        solid(stone, 'c9c2b3', circle((x, y), .36, 8), DECK-.5, DECK-.38)
    # Deck underside: rings of small painted panels between joists.
    solid(paint, '6d4a37', octagon(EDGE-.1), DECK-.1, DECK, bottom=True)
    radii = [1.1, 2.1, 3.1, 4.1, 4.85, 5.5]
    for i, (r0, r1) in enumerate(zip(radii, radii[1:])):
        for a0, a1, b0, b1 in zip(octagon(r0), octagon(r0)[1:]+octagon(r0)[:1], octagon(r1), octagon(r1)[1:]+octagon(r1)[:1]):
            n = i+2
            for k in range(n):
                q = [between(b0, b1, k/n), between(b0, b1, (k+.9)/n), between(a0, a1, (k+.9)/n), between(a0, a1, k/n)]
                paint.face(('5d8a63', '8a8a4e', '4c7a62')[(i+k) % 3], [(*c, DECK-.115) for c in reversed(q)])
    for x, y in octagon(1):
        beam(paint, GREEN, (x, y, DECK-.1), (x*5.4, y*5.4, DECK-.1), .22, .26)


def balcony():
    """Tall red skirt, turned balusters that lean out and two rails."""
    lo, hi = DECK-.45, DECK+.42
    for bay in edges(octagon(EDGE)):
        w, n = bay.width, 9
        bay.panel(paint, RED, 0, w, lo, hi)
        inner = [bay.at(x, 0, -.08)[:2] for x in (w, 0)]
        paint.face('6b3027', [(*inner[0], DECK), (*inner[1], DECK), (*inner[1], hi), (*inner[0], hi)])
        paint.face('8a4436', [bay.at(0, hi), bay.at(w, hi), (*inner[0], hi), (*inner[1], hi)])
        bay.ledge(paint, '8a4436', 0, w, lo, lo+.12, .06)
        bay.ledge(paint, '6b3027', 0, w, DECK+.02, DECK+.08, .04)
        for k in range(n):
            x = (k+.5)*w/n
            # Oval openings show as light panels edged in green.
            bay.panel(paint, '3f7a5c', x-.2, .4, DECK+.15, DECK+.35, .012)
            bay.panel(paint, 'c7d3cc', x-.15, .3, DECK+.19, DECK+.31, .02)
            bay.panel(paint, '61291f', x-.24, .48, lo+.17, DECK-.03, .012)
        for k in range(n+1):
            x = min(max(k*w/n, .04), w-.04)
            a, b, c = bay.at(x, lo+.08, .05), bay.at(x, hi, .13), bay.at(x, DECK+1, .24)
            for p, q in ((a, b), (b, c)):
                beam(paint, '8a4436', p, q, .075, .075, (0, 1, 2, 3), False)
                m = bay.u*.045
                paint.face('7a382b', [(p[0]-m.x, p[1]-m.y, p[2]), (p[0]+m.x, p[1]+m.y, p[2]), (q[0]+m.x, q[1]+m.y, q[2]), (q[0]-m.x, q[1]-m.y, q[2])])
        for h, d, t in ((DECK+1.07, .25, .1), (DECK+.74, .19, .06)):
            beam(paint, '8a4436', bay.at(-.08, h, d), bay.at(w+.08, h, d), t, t)


def frame():
    """Columns with painted heads, tie beams and winged brackets."""
    top = 6.0
    posts = octagon(POSTS)
    for x, y in posts:
        solid(paint, RED, circle((x, y), .2, 10), DECK, top-.42)
        for lo, hi, c in ((top-.42, top-.36, WHITE), (top-.36, top-.2, '5f8f9a'), (top-.2, top-.14, OCHRE), (top-.14, top+.1, GREEN)):
            solid(paint, c, circle((x, y), .212, 10), lo, hi)
        r = (x*x+y*y)**.5
        ux, uy = x/r, y/r
        # Three stacked arms step out under the eave.
        for k in range(3):
            c = (GREEN, 'a9643c', TEAL)[k]
            reach = .45+.33*k
            z = top+.3+.24*k
            beam(paint, c, (x-ux*reach, y-uy*reach, z), (x+ux*reach, y+uy*reach, z), .15, .2)
            tip = (x+ux*(reach+.22), y+uy*(reach+.22), z+.14)
            beam(paint, OCHRE, (x+ux*reach, y+uy*reach, z), tip, .1, .1)
            beam(paint, WHITE, tip, (x+ux*(reach+.34), y+uy*(reach+.34), z+.06), .07, .07)
    for a, b in zip(posts, posts[1:]+posts[:1]):
        beam(paint, GREEN, (*a, top+.02), (*b, top+.02), .2, .3)
        beam(paint, OCHRE, (*a, top-.27), (*b, top-.27), .12, .05)
        beam(paint, 'a9643c', (*a, top+.1), (*b, top+.1), .22, .08)
        beam(paint, TEAL, (*a, top+.52), (*b, top+.52), .2, .3)
        beam(paint, OCHRE, (*a, top+.6), (*b, top+.6), .24, .08)
        beam(paint, GREEN, (*a, top+.86), (*b, top+.86), .22, .24)
        # Carved wings on both sides of every column.
        for t, u in ((.045, .2), (.955, .8)):
            p, q, m = between(a, b, t), between(a, b, u), between(a, b, (t+u)/2)
            beam(paint, 'a9643c', (*p, top-.42), (*m, top-.28), .1, .14)
            beam(paint, OCHRE, (*m, top-.28), (*q, top-.24), .08, .08)
        for t in (.25, .5, .75):
            x, y = between(a, b, t)
            paint.box(OCHRE if t == .5 else 'a9643c', x, y, .22, .24, top+.1, top+.36)
    # Painted ceiling, seen from below, with beams towards the middle.
    r = octagon(POSTS-.1)
    paint.face('4f7f63', [(*q, top+.84) for q in reversed(r)])
    for x, y in r:
        beam(paint, 'a9643c', (x, y, top+.78), (0, 0, top+.78), .2, .24, (1, 2, 3), False)
    for rr, c in ((2.6, OCHRE), (1.4, TEAL)):
        q = octagon(rr)
        for a, b in zip(q, q[1:]+q[:1]):
            beam(paint, c, (*a, top+.62), (*b, top+.62), .16, .12, (1, 2, 3), False)


def stair():
    """Open timber stair beside the west edge of the deck."""
    n, x0, x1 = 15, -6.95, -5.7
    y0, run = -3.6, .3
    for i in range(n):
        h = .14+(DECK-.14)*(i+1)/n
        paint.box('7d4b38', (x0+x1)/2, y0+(i+.5)*run, x1-x0, run+.03, h-.07, h)
    end = y0+n*run
    solid(paint, '7d4b38', [(x0, end), (-5.0, end), (-5.0, end+1.3), (x0, end+1.3)], DECK-.16, DECK+.02, bottom=True)
    for x in (x0, x1):
        beam(paint, RED, (x, y0, .3), (x, end, DECK), .08, .3)
        for lift in (.5, .95):
            beam(paint, '8a4436', (x, y0, .24+lift), (x, end, DECK+lift+.05), .07, .07)
        for i in range(0, n+1, 3):
            z = .14+(DECK-.14)*i/n
            paint.box('8a4436', x, y0+i*run, .07, .07, z, z+1.1)
    for lift in (.55, 1.05):
        beam(paint, '8a4436', (x0, end, DECK+lift), (x0, end+1.3, DECK+lift), .07, .07)
        beam(paint, '8a4436', (x0, end+1.3, DECK+lift), (-5.3, end+1.3, DECK+lift), .07, .07)
    for y in (end+.1, end+1.2):
        stone.box('ddd7c9', x0+.12, y, .24, .24, -.5, DECK-.16)


def tiled_roof(eave, neck, z, rise, lift, rows):
    """Octagonal roof with a concave slope and corners that sweep up."""
    m, n = 4, rows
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
                if j < 4:
                    q = [(x, y, h-.2) for x, y, h in p]
                    paint.face('8a5638' if (i+j) % 2 else '4a7a5c', q[::-1])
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
            e = at(side, t, .045)
            paint.face(WHITE, [(e[0]+u*sin(2*pi*side/8), e[1]-u*cos(2*pi*side/8), e[2]+h) for u, h in ((-.05, -.33), (.05, -.33), (.05, -.22), (-.05, -.22))][::-1])
        for j in (2, 3):
            stone.face(TILE, [(x, y, h-.17) for x, y, h in (at(side, -1, j/m), at(side, 1, j/m), at(side, 1, (j+1)/m), at(side, -1, (j+1)/m))])
        for j in range(m):
            a, b = at(side, 1, j/m), at(side, 1, (j+1)/m)
            beam(stone, RIDGE, (a[0], a[1], a[2]+.24), (b[0], b[1], b[2]+.24), .24, .3, (0, 1, 3), j == 0)
            if j < 3:
                beam(paint, GREEN, (a[0], a[1], a[2]-.12), (b[0], b[1], b[2]-.12), .22, .3, (1, 2, 3))
        a = at(side, 1, 0)
        stone.box('6b7173', a[0], a[1], .25, .25, a[2]+.1, a[2]+.36)


def build():
    undercroft()
    balcony()
    frame()
    stair()
    tiled_roof(6.75, .4, EAVE, 2.5, .62, 11)
    for r, lo, hi, c in ((.62, 9.35, 9.62, RIDGE), (.42, 9.62, 9.8, 'd9d8d0'), (.3, 9.8, 10.05, 'e6e5de'), (.38, 10.05, 10.35, 'e6e5de'),
                         (.2, 10.35, 10.6, 'd9d8d0'), (.12, 10.6, 10.95, 'e6e5de'), (.03, 10.95, 11.95, '9a9f9f')):
        solid(stone, c, circle((0, 0), r, 10), lo, hi)
    # Warm lights under the ceiling and along the posts below.
    for x, y in octagon(2.6):
        glow.box('f1dcb0', x, y, .24, .24, 6.36, 6.5)
    for x, y in octagon(4.85):
        glow.box('f1dcb0', x, y, .2, .2, .14, .24)


if __name__ == '__main__':
    start()
    mats = stone, paint, glow = kit.finishes('Granite and roof tiles')
    paint.mat.name = 'Painted timber'
    paint.mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .72
    paint.mat.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0
    build()
    export('lake-ilsan-goyang', mats)
