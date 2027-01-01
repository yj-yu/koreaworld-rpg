"""Uiwang City Hall: main building, council, service hall and new annex.

Metres, turned by meta.ry, main front to local east. The two bars with the
raised middle block, open court, roof terrace, half round south end, the
council with its ring drum, links, solar decks and green or white roofs
follow map outlines and an aerial view. No street photo was found, so walls,
storeys, windows and doors are plain estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gwangmyeong_city_hall import panes, rim, sides
from gen_hero_siheung_city_hall import circle, ring, solar
from gen_hero_suwon_station import Kit, flat

WALL, TRIM, JOINT, GREEN, GREY, FOOT, WHITE = 'cdc8bb', 'e2e0d8', 'a5a094', '79a98a', '9da2a2', '9b968a', 'd9d8d1'
TINT = ('4c605f', '586d6b', '455755', '647875')
FL = 3.9


def skin(k, b, base, ground, floors, top, bay=6, step=1.8, skip=(), piers=True, low=.7):
    """Tiled wall with window bands. Glass sits behind bands and piers."""
    n = max(1, round((b.width-.8)/bay))
    du = (b.width-.8)/n
    b.ledge(k.s, FOOT, 0, b.width, base, ground, .3)
    for f in range(floors):
        lo = ground+f*FL
        for i in range(n):
            if (f, i) in skip:
                continue
            panes(k, b, i*du+.8, (i+1)*du, lo+1, lo+3, step, .2, .03, TINT)
        b.ledge(k.s, WALL, 0, b.width, lo+3, lo+FL+1 if f+1 < floors else top, .26)
        b.ledge(k.s, TRIM, 0, b.width, lo+.9, lo+1.02, .36)
        b.panel(k.s, JOINT, 0, b.width, lo+3.42, lo+3.45, .275)
    if skip:
        for i in range(n):
            if (0, i) not in skip:
                b.ledge(k.s, WALL, i*du, du+.8, ground, ground+1, .26)
    else:
        b.ledge(k.s, WALL, 0, b.width, ground, ground+1, .26)
    for i in range(n+1):
        b.ledge(k.s, WALL, i*du, .8, ground, top, .34)
        b.panel(k.s, JOINT, i*du+.385, .03, ground, top-.5, .352)
    rim(k, b, top, low, .42, TRIM)


def posts(k, x0, x1, z0, z1, base, top, which='abcd'):
    for c, x, z in (('a', x0-.45, z0-.45), ('b', x1-.4, z0-.45), ('c', x1-.4, z1-.4), ('d', x0-.45, z1-.4)):
        if c in which:
            k.box(k.s, WALL, x, x+.85, z, z+.85, base, top+.03, False)


def block(k, x0, x1, z0, z1, base, ground, floors, top, roof, faces='seNw', bay=6, step=1.8):
    k.box(k.g, TINT[2], x0, x1, z0, z1, base, top-.05)
    flat(k, roof, x0, x1, z0, z1, top)
    for name, (a, b) in zip('senw', sides(x0, x1, z0, z1)):
        if name in faces.lower():
            skin(k, k.edge(a, b), base, ground, floors, top, bay, step)
        else:
            k.edge(a, b).panel(k.s, WALL, 0, abs(a[0]-b[0])+abs(a[1]-b[1]), base, top, .02)
            rim(k, k.edge(a, b), top, .7, .1, TRIM)


def plant(k, items, h):
    for x, z, w, d, e in items:
        k.box(k.s, GREY, x, x+w, z, z+d, h, h+e)
        k.box(k.g, '3a4245', x+.2, x+w-.2, z+.2, z+d-.2, h+e, h+e+.04)


def main_hall(k):
    B = -6
    # West bar along the hill, with a raised part at its south end.
    block(k, -34.2, -19, -30.4, 48.9, B, 1.2, 3, 13.4, GREEN, 'nw', 6.4, 2.1)
    k.edge((-19, -15.5), (-19, -30.4)).ledge(k.s, WALL, 0, 14.9, B, 13.4, .02)
    c = k.edge((-19, -15.5), (-19, -30.4))
    posts(k, -34.2, -19, -30.4, 48.9, B, 14.1, 'abd')
    for f in range(3):
        panes(k, c, 1, 13.9, 2.2+f*FL, 4.4+f*FL, 1.9, .3, .05, TINT)
    k.box(k.s, WALL, -33.6, -19.4, 26, 48.3, 13.4, 16.4)
    flat(k, GREEN, -33.6, -19.4, 26, 48.3, 16.42)
    for a, b in sides(-33.6, -19.4, 26, 48.3):
        rim(k, k.edge(a, b), 16.4, .5, .15, TRIM)
    s = k.edge((-34.2, 48.9), (-24.4, 48.9))
    for f in range(3):
        panes(k, s, 1, 8.6, 2.2+f*FL, 4.2+f*FL, 1.9, .25, .05, TINT)
    for z in range(-26, 24, 5):
        k.box(k.s, '6d9a7d', -30.5, -29.9, z, z+3, 13.4, 13.75)
    # Raised middle block, its roof split into bays by white beams.
    k.box(k.s, WALL, -19, -6, -15.5, 28.2, B, 17.4)
    flat(k, '6f9f82', -18.6, -6.4, -15, 27.8, 17.42)
    for a, b in sides(-19, -6, -15.5, 28.2):
        e = k.edge(a, b)
        e.panel(k.s, WALL, 0, e.width, 9, 17.4, .012)
        rim(k, e, 17.4, .7, .2, TRIM)
        n = round(e.width/5)
        for i in range(n):
            panes(k, e, (i+.1)*e.width/n, (i+.9)*e.width/n, 14, 16.4, 1.6, .15, .04, TINT)
        e.ledge(k.s, TRIM, 0, e.width, 13.7, 13.9, .15)
    for z in (-10, 2.4, 14.4, 26):
        k.box(k.s, TRIM, -14.6, -6.3, z, z+.4, 17.4, 18.7)
    for x in (-14.6, -7):
        k.box(k.s, TRIM, x, x+.4, -10, 26.4, 17.4, 18.7)
    k.box(k.g, '4f7a68', -14, -7.2, 2.9, 14.2, 17.5, 17.6)
    plant(k, ((-18, -12, 2.2, 3, 1.4), (-18, -4, 2, 2, 1.2), (-17.8, 8, 2, 4, 1.5), (-17.8, 20, 2.2, 2, 1.1)), 17.42)
    # East bar: two end blocks and the terrace between them.
    k.box(k.s, WALL, -11, 2.4, -36.4, -20, B, 12.9)
    k.box(k.s, WALL, -11, 2.4, 29, 47.3, B, 12.9)
    k.box(k.s, WALL, -11, 2.4, -20, 29, B, 8.9)
    flat(k, 'b19a80', -6, 2, -20, 29, 8.93)
    for z0, z1 in ((-36.4, -20), (29, 47.3)):
        flat(k, GREEN, -10.8, 2.2, z0+.2, z1-.2, 12.93)
        for a, b in sides(-11, 2.4, z0, z1):
            rim(k, k.edge(a, b), 12.9, .7, .15, TRIM)
        # Raised glazed ridge on the roof.
        a, b = z0+4.4, z1-4.4
        for p, q, h, g, t in ((a, (a+b)/2, 12.95, 14.5, '5d8a78'), ((a+b)/2, b, 14.5, 12.95, '6b9886')):
            k.g.face(t, [(-9.6, -q, g), (1, -q, g), (1, -p, h), (-9.6, -p, h)])
        m = (a+b)/2
        k.g.face('547d6c', [(1, -b, 12.95), (1, -a, 12.95), (1, -m, 14.5)])
        k.g.face('547d6c', [(-9.6, -a, 12.95), (-9.6, -b, 12.95), (-9.6, -m, 14.5)])
    for z in (-15, -7.6, .4, 8.4, 16.4, 23.6):
        k.box(k.s, '8f8674', -3.4, -.6, z, z+2.8, 8.93, 9.45)
        k.mass(k.s, '5e7349', circle(-2, z+1.4, 1.15, 9), 9.45, 10.9)
        k.mass(k.s, '6b8154', circle(-2, z+1.4, .75, 8), 10.9, 11.7)
    k.box(k.s, 'cfccc3', -19, -11, 29, 48, B, 10.6)
    k.box(k.s, 'b9bcc6', -18.6, -11.4, 32.6, 46, 10.6, 11)
    front(k, B)
    # North face, court wall and the half round south end.
    n = k.edge((2.4, -36.4), (-11, -36.4))
    skin(k, n, -9, -2.7, 4, 12.9, 6.3)
    w = k.edge((-11, -36.4), (-11, -20))
    for f in range(3):
        panes(k, w, 1, 15.4, 2.2+f*FL, 4.2+f*FL, 1.9, .3, .05, TINT)
    for i in range(8):
        k.box(k.s, TRIM, -18.9, -11.1, -33+i*2.2, -32.8+i*2.2, 12.6, 12.9)
    cx, cz, r, h = -12.4, 47.6, 11.8, 8.9
    arc = [(cx+r*cos(pi*i/18), cz+r*sin(pi*i/18)) for i in range(19)]
    k.mass(k.g, TINT[1], arc, B, h-.05)
    k.mass(k.s, '69b08f', arc, h-.05, h)
    for a, b in zip(arc, arc[1:]):
        e = k.edge(b, a)
        e.ledge(k.s, FOOT, 0, e.width, B, 1.2, .25)
        for f in range(2):
            lo = 1.2+f*FL
            panes(k, e, .08, e.width-.08, lo+.6, lo+3, 1.1, .3, .04, TINT)
            e.ledge(k.s, WALL, 0, e.width, lo+3, lo+FL+.6 if f == 0 else h, .25)
        e.ledge(k.s, WALL, 0, e.width, 1.2, 1.8, .25)
        e.ledge(k.s, TRIM, 0, .2, 1.8, h, .3)
        rim(k, e, h, .8, .35, TRIM)


def front(k, B):
    """East front with the entrance under the terrace."""
    x = 2.4
    e = k.edge((x, 47.3), (x, -36.4))
    G = .3
    n = 14
    du = e.width/n
    e.ledge(k.s, FOOT, 0, e.width, B, G, .35)
    for i in range(n):
        top = 12.9 if i < 3 or i > 10 else 8.9
        for f in range(3 if top > 9 else 2):
            lo = G+f*FL
            if f == 0 and 6 <= i <= 8:
                continue
            panes(k, e, i*du+.8, (i+1)*du, lo+.9, lo+3.1, 1.75, .2, .04, TINT)
            e.panel(k.s, 'd3d8d5', i*du+.8, du-.8, lo+2.5, lo+2.56, .09)
        e.ledge(k.s, WALL, i*du, .8, G, top, .5)
        for h in (G+1.9, G+5.8, G+9.7):
            if h < top:
                e.panel(k.s, JOINT, i*du, .8, h, h+.03, .512)
    e.ledge(k.s, WALL, e.width-.8, .8, G, 12.9, .5)
    for u0, u1, h in ((0, 6*du, G+.9), (9*du, e.width, G+.9)):
        e.ledge(k.s, WALL, u0, u1-u0, G, h, .3)
    e.ledge(k.s, WALL, 0, e.width, G+3.1, G+4.8, .3)
    e.panel(k.s, JOINT, 0, e.width, G+3.95, G+3.98, .312)
    e.ledge(k.s, WALL, 0, e.width, G+7, 9, .3)
    e.panel(k.s, JOINT, 0, e.width, G+7.9, G+7.93, .312)
    for u0, u1 in ((0, 18.3), (67.3, e.width)):
        e.ledge(k.s, WALL, u0, u1-u0, G+10.9, 12.9, .3)
        e.ledge(k.s, TRIM, u0, u1-u0, 12.7, 13.6, .55)
    # White edge wall of the terrace with a rail.
    e.ledge(k.s, TRIM, 18.3, 49, 8.8, 9.7, .55)
    e.ledge(k.s, 'c9ccca', 18.3, 49, 10.1, 10.17, .2)
    for i in range(25):
        e.ledge(k.s, 'c9ccca', 18.3+i*2.03, .06, 9.7, 10.1, .2)
    # Entrance bays with a flat canopy on four posts.
    a, c = 6*du, 9*du
    z0, z1 = 47.3-c, 47.3-a
    k.box(k.s, TRIM, x+.3, x+6.2, z0-.6, z1+.6, 3.7, 4.4)
    k.box(k.s, 'b4b9b4', x+.6, x+5.9, z0-.2, z1+.2, 4.4, 4.43)
    for z in (z0, z0+(z1-z0)/3, z1-(z1-z0)/3, z1):
        k.mass(k.s, TRIM, circle(x+5.3, z, .3, 12), B, 3.7, False)
    for z in range(3):
        k.box(k.l, 'efe3c8', x+2.6, x+3.6, z0+2.6+z*5.8, z0+3.2+z*5.8, 3.62, 3.7)
    k.box(k.s, 'b3aea2', x, x+6.6, z0-1.2, z1+1.2, B, G)
    k.box(k.s, 'bfbaae', x, x+7, z0-1.6, z1+1.6, B, G-.15)
    m = 12
    w = (c-a-.8)/m
    for i in range(m):
        u = a+.8+i*w
        door = 4 <= i < 8
        panes(k, e, u, u+w, G+(2.55 if door else .15), G+3.1, w, .4, .06, TINT)
        if door:
            e.panel(k.l, '8f8a76', u+.05, w-.1, G+.03, G+2.45, .08)
            e.ledge(k.s, 'd3d6d4', u+(w-.2 if i % 2 == 0 else .15), .05, G+.8, G+1.7, .18)
        e.ledge(k.s, 'd3d8d5', u, .07, G, G+3.1, .13)


def council(k):
    x0, x1, z0, z1, B, h = 10.8, 42.3, -50.8, -19.8, -11, 12.8
    block(k, x0, x1, z0, z1, B, -3, 4, h, GREEN, 'senw', 6.1)
    posts(k, x0, x1, z0, z1, B, h+.7)
    x, z = 27.6, -35
    k.mass(k.s, WALL, circle(x, z, 12.7, 40), h, h+2.4)
    ring(k, circle(x, z, 13, 40), circle(x+.3, z, 11.9, 40), h+2.2, h+4, TRIM, '6f9f82', h+2.45)
    # Solar rows cut to the round roof.
    for i in range(8):
        a = z-8.2+i*2.05
        w = (10.6**2-max(abs(a-z), abs(a+1.7-z))**2)**.5
        solar(k, x+.3-w, x+.3+w, a, a+1.95, h+3, 1, max(2, round(w/2.6)), .4, False)
    # Porch to the square in the south.
    k.box(k.s, TRIM, 21, 32, z1, z1+4, .3, .9)
    k.box(k.s, 'b3aea2', 20.6, 32.4, z1, z1+4.6, B, -2.9)
    for x in (21.6, 31.4):
        k.box(k.s, WALL, x-.3, x+.3, z1+3, z1+3.6, B, .3)
    s = k.edge((23.4, z1), (29.6, z1))
    for i in range(4):
        s.panel(k.l, '8f8a76', i*1.55+.05, 1.45, -2.85, -.4, .38)
        s.ledge(k.s, 'd3d8d5', i*1.55, .07, -2.9, -.2, .44)
    k.box(k.l, 'efe3c8', 26, 27.4, z1+1.6, z1+2.4, .22, .3)


def link(k, x0, x1, z0, z1, lo, hi):
    """Closed footbridge."""
    k.box(k.g, TINT[0], x0, x1, z0, z1, lo, hi)
    for b in (k.edge((x0, z1), (x1, z1)), k.edge((x1, z0), (x0, z0))):
        b.ledge(k.s, WALL, 0, b.width, lo-.2, lo+.9, .12)
        b.ledge(k.s, TRIM, 0, b.width, hi-.35, hi+.3, .16)
        panes(k, b, .1, b.width-.1, lo+.9, hi-.35, 1.7, .3, .04, TINT)
    flat(k, '9fb5a8', x0, x1, z0, z1, hi+.02)


def service_hall(k):
    x0, x1, B = 10.9, 41.2, -7
    # North part under a white roof and a solar deck, lower green part behind.
    k.box(k.g, TINT[2], x0, x1, 26.1, 66.4, B, 14.9)
    flat(k, WHITE, x0, x1, 26.1, 66.4, 14.93)
    k.box(k.g, TINT[2], x0, x1, 66.4, 92.2, B, 7)
    k.box(k.s, WALL, 7.1, x0, 77.7, 90.4, B, 6.2)
    flat(k, '6fb292', x0, x1, 66.4, 92.2, 7.03)
    G = -2.2
    for a, b, floors, top in (((x1, 66.4), (x1, 26.1), 4, 14.9), ((x1, 26.1), (x0, 26.1), 4, 14.9), ((x0, 26.1), (x0, 66.4), 4, 14.9),
                              ((x0, 92.2), (x1, 92.2), 2, 7), ((x1, 92.2), (x1, 66.4), 2, 7), ((x0, 66.4), (x0, 77.7), 2, 7)):
        skin(k, k.edge(a, b), B, G, floors, top, 6.6, 2.6)
    s = k.edge((x0, 66.4), (x1, 66.4))
    s.panel(k.s, WALL, 0, s.width, 7, 14.95, .02)
    panes(k, s, 2, s.width-2, 9.2, 11.4, 2.2, .2, .05, TINT)
    rim(k, s, 14.9, .7, .2, TRIM)
    posts(k, x0, x1, 26.1, 66.4, B, 15.6, 'ab')
    posts(k, x0, x1, 66.4, 92.2, B, 7.7, 'cd')
    solar(k, 12.4, 39.8, 50, 65, 16.2, 5, 7, .7)
    for x in (17, 23, 29, 35):
        flat(k, 'c3c3bc', x, x+.06, 26.8, 49.4, 14.95)
    for z in (32, 38, 44):
        flat(k, 'c3c3bc', 11.4, 40.8, z, z+.06, 14.95)
    plant(k, ((31, 40, 2.4, 1.8, 1.3), (33, 36.6, 1.8, 2.6, 1.5), (20, 36, 1.4, 1.4, .9)), 14.95)
    plant(k, ((32, 80, 3.6, 2.4, 1.5), (34, 84, 2.4, 3, 1.3), (17, 74, 2, 2, 1.1)), 7.03)
    # Stepped white wall and door canopy on the lane beside the main hall.
    for a, b in ((27, 34), (34, 41), (41, 49)):
        d = 9.6 if a != 34 else 8.9
        k.box(k.s, TRIM, d, d+.35, a, b, B, 4.4)
        k.box(k.s, '8ab49c', d, x0-.4, a, b, 3.9, 4.15)
    n = k.edge((33, 26.1), (25, 26.1))
    k.box(k.s, TRIM, 24, 34, 22.6, 26.1, 1.2, 1.7)
    k.box(k.s, 'b3aea2', 24, 34, 22, 26.1, B, -2.1)
    for x in (24.6, 33.4):
        k.box(k.s, WALL, x-.25, x+.25, 22.9, 23.4, B, 1.2)
    for i in range(5):
        n.panel(k.l, '8f8a76', i*1.6+.05, 1.5, -2.05, .4, .4)
        n.ledge(k.s, 'd3d8d5', i*1.6, .07, -2.1, .6, .46)


def new_annex(k):
    B = -19.5
    k.box(k.g, TINT[1], -34, -.8, -91.5, -47.4, B, 11.9)
    k.box(k.s, WALL, -34, -22.9, -47.4, -43, B, 11.9)
    k.box(k.s, WALL, -15.2, -.8, -47.4, -44, B, 11.9)
    k.box(k.g, TINT[1], -.8, 34.4, -85.7, -57.4, B, 9.2)
    for q in ((-34, -.8, -91.5, -47.4), (-34, -22.9, -47.4, -43), (-15.2, -.8, -47.4, -44)):
        flat(k, WHITE, *q, 11.95)
    flat(k, WHITE, -.8, 34.4, -85.7, -57.4, 9.23)
    for a, b, floors, top in (((-34, -91.5), (-34, -43), 5, 11.9), ((-.8, -91.5), (-34, -91.5), 6, 11.9),
                              ((34.4, -57.4), (34.4, -85.7), 5, 9.2), ((34.4, -85.7), (-.8, -85.7), 5, 9.2)):
        skin(k, k.edge(a, b), B, top-floors*FL-.1, floors, top, 7.6, 2.4)
    posts(k, -34, -.8, -91.5, -43, B, 12.6, 'abd')
    posts(k, -.8, 34.4, -85.7, -57.4, B, 9.9, 'bc')
    s = k.edge((-.8, -57.4), (34.4, -57.4))
    skin(k, s, B, 9.2-3*FL-.1, 3, 9.2, 7)
    for a, b in (((-34, -43), (-22.9, -43)), ((-15.2, -44), (-.8, -44)), ((-.8, -44), (-.8, -57.4))):
        e = k.edge(a, b)
        rim(k, e, 11.9, .7, .2, TRIM)
        for f in range(2):
            panes(k, e, .9, e.width-.9, 4.6+f*FL, 6.8+f*FL, 1.9, .2, .04, TINT)
    rim(k, k.edge((-.8, -57.4), (-.8, -91.5)), 11.9, .7, .1, TRIM)
    k.edge((-.8, -57.4), (-.8, -85.7)).panel(k.s, WALL, 0, 28.3, 9.2, 11.95, .02)
    k.edge((-.8, -85.7), (-.8, -91.5)).panel(k.s, WALL, 0, 5.8, B, 11.95, .02)
    # Stepped solar deck, white pads, sunk court and roof rooms.
    solar(k, -33, -9.6, -90.4, -74.6, 13.2, 5, 5, .7)
    solar(k, -33, -7, -74, -60.6, 13.2, 4, 5, .7)
    solar(k, -33, -4.6, -60, -49.6, 13.2, 3, 6, .7)
    k.box(k.s, 'e6e5df', -32.6, -24, -47, -43.6, 11.95, 12.5)
    k.box(k.s, 'e6e5df', -13.6, -2, -48.6, -45, 11.95, 12.5)
    k.box(k.s, 'e6e5df', 5.4, 16, -72.4, -65.6, 9.23, 12.2)
    k.box(k.s, '5f7d74', 2.2, 10, -83, -74, 9.23, 11)
    k.box(k.s, WALL, .4, 11.4, -64, -58, 9.23, 11.6)
    k.box(k.s, GREEN, 1.4, 9.6, -63, -59, 11.6, 11.65)
    plant(k, ((20, -70, 2.4, 2, 1.4), (25, -66, 2, 3, 1.2), (28, -80, 3, 2, 1.5)), 9.23)
    k.box(k.s, 'c9c8c0', 13, 15.6, -57.4, -50.8, B, 3.4)


if __name__ == '__main__':
    k = Kit('City hall', 1981, (.76, .6, .38))
    main_hall(k)
    council(k)
    link(k, 2.9, 10.4, -32.6, -29.6, 4.4, 7.6)
    link(k, 2.9, 10.5, 29.6, 32.2, 4.8, 8)
    service_hall(k)
    new_annex(k)
    k.save('uiwang-city-hall')
