"""Gwanggyo Business Center, Gwanggyo Techno Valley. Metres, street side -Y (northwest).

A slim fifteen-storey slab of 56.4 by 24.1 m along the southeast side of the
mapped plot, with a low front wing of two storeys toward the main road. The
split into slab and wing, the grey end wall, the white bands of the long side,
the cream roof with its long pale plant room, the row of four fan units and
the pipe frames follow a satellite picture. The front side, the entrance, the
ground floor and window tints are estimates.
"""
from math import cos, pi, sin
from gyeonggi_places_kit import (Random, begin, cap, edges, fin, finish, glazing, quad, rail, rect, shade,
                                 shelf, solid, tree)

BASE, F1, STEP, ROOF, TOP, LOW = -4, 5.4, 4, 61.4, 66, 9.4
WHITE, GREY, DARK, STONE, TERRA, CREAM = 'e4e6e4', '8f979b', '3f474b', 'a9a59b', 'b5694e', 'd6cdb2'
TINTS = ['4f6d7e', '5b7a8b', '466373', '66869a', '557387']
rng = Random(2014)
SLAB = [(-28.2, -2.9), (28.2, -2.9), (28.2, 21.2), (-28.2, 21.2)]
WING = [(-28.2, -21.2), (20, -21.2), (20, -2.9), (-28.2, -2.9)]


def long_side(bay, floors, lit):
    """Window ribbons behind white sun shades that run the whole length."""
    w = bay.width
    n = round(w/3)
    for f in floors:
        z = F1+f*STEP
        lo, hi = z+.95, z+STEP-.3
        for i in range(n):
            c = rng.choice(TINTS)
            on = rng.random() < lit
            quad(glow if on else glass, ['a18d69' if on else shade(c, .7)]*2+[c]*2, bay, i*w/n, w/n, lo, hi, .02)
            quad(walls, '6d787d', bay, i*w/n-.04, .08, lo, hi, .06)
        quad(walls, 'b9bfc0', bay, 0, w, z, lo, .04)
        shelf(walls, WHITE, bay, 0, w, z-.16, z+.2, .85)
        quad(walls, 'c9cecf', bay, 0, w, lo+1.55, lo+1.63, .07)
    shelf(walls, WHITE, bay, 0, w, ROOF-.2, ROOF+.3, .85)


def end_wall(bay, window):
    """Grey metal sheet with fine joints and one upright strip of windows."""
    w = bay.width
    a, b = window
    for u0, u1 in ((0, a), (b, w)):
        n = max(1, round((u1-u0)/3))
        for i in range(n):
            quad(walls, shade(GREY, 1+.05*((i*3) % 4-1.5)), bay, u0+(u1-u0)*i/n, (u1-u0)/n, F1-.3, ROOF+.3, .03)
            if i:
                quad(walls, '747c80', bay, u0+(u1-u0)*i/n-.03, .06, F1-.3, ROOF+.3, .045)
    for f in range(14):
        z = F1+f*STEP
        on = rng.random() < .2
        c = rng.choice(TINTS)
        quad(walls, '747c80', bay, a, b-a, z-.3, z+.9, .03)
        quad(glow if on else glass, ['a18d69' if on else shade(c, .7)]*2+[c]*2, bay, a, b-a, z+.9, z+STEP-.3, 0)
        quad(walls, '5d676b', bay, (a+b)/2-.05, .1, z+.9, z+STEP-.3, .04)
        for u0, u1 in ((0, a), (b, w)):
            quad(walls, '7b8387', bay, u0, u1-u0, z-.05, z+.03, .05)
    for u in (a, b-.25):
        fin(walls, WHITE, bay, u, .25, F1, ROOF, .3)


def tower():
    front, end_s, back, end_n = edges(SLAB)
    solid(walls, '788085', SLAB, F1-.3, ROOF)
    long_side(front, range(1, 14), .2)
    long_side(back, range(14), .16)
    end_wall(end_s, (10, 14))
    end_wall(end_n, (9, 12))
    # White frames close the ends of the ribbons.
    for bay, lo in ((front, LOW), (back, F1-.3)):
        for u in (0, bay.width-.7):
            fin(walls, WHITE, bay, u, .7, lo, ROOF+.3, .9)
    cap(walls, SLAB, ROOF+.3, CREAM, 1.2, WHITE, .5)


def ground():
    quad_ = quad
    for bay, lit in zip(edges(SLAB), (.5, .3, .35, .3)):
        w = bay.width
        quad_(walls, STONE, bay, 0, w, BASE, .3, .12)
        glazing((walls, glass, glow), bay, 0, w, .3, 3.9, 3.1, TINTS, rng, lit, '7f8a8c', d=.03, mid=2.6)
        quad_(walls, '676f71', bay, 0, w, 3.9, F1-.3, .06)
        shelf(walls, WHITE, bay, 0, w, F1-.5, F1-.16, .6)
        n = round(w/6)
        for i in range(n+1):
            fin(walls, STONE, bay, min(max(w*i/n-.45, 0), w-.9), .9, BASE, F1-.5, .45)
    # A terracotta strip of paving and low wall marks the foot of the long rear side.
    back = edges(SLAB)[2]
    shelf(walls, TERRA, back, 0, back.width, BASE, .35, 1.5)
    for u in (18, 30):
        quad_(walls, DARK, back, u, 5.2, .1, 3.6, .5)
        for i in range(7):
            quad_(walls, '6c7476', back, u+.1, 5, .2+.48*i, .6+.48*i, .53)


def wing():
    """Two-storey front wing: stone frame, tall glass, planted roof."""
    solid(walls, STONE, WING, BASE, LOW)
    front, side_s, _, side_n = edges(WING)
    for k, bay in enumerate((front, side_s, side_n)):
        w = bay.width
        glazing((walls, glass, glow), bay, .8, w-.8, .3, 4.2, 2.6, TINTS, rng, .7 if k == 0 else .3, '8a9496', d=.03, mid=2.7)
        glazing((walls, glass, glow), bay, .8, w-.8, 5, 8.2, 2.6, TINTS, rng, .35, '8a9496', d=.03)
        shelf(walls, WHITE, bay, 0, w, 4.3, 4.8, .7)
        shelf(walls, WHITE, bay, 0, w, 8.4, LOW+.2, .7)
        n = round(w/7.6)
        for i in range(n+1):
            fin(walls, WHITE, bay, min(max(w*i/n-.3, 0), w-.6), .6, BASE, 8.4, .6)
    cap(walls, WING, LOW+.2, '8a8e88', .8, WHITE, .4)
    for x, w in ((-19, 14), (-1, 14), (13, 8)):
        walls.box('b9b4a6', x, -12.4, w, 10, LOW+.2, LOW+.55)
        walls.box(rng.choice(['64753f', '6d7e47']), x, -12.4, w-.5, 9.5, LOW+.55, LOW+.68)
        for _ in range(4):
            r = rng.uniform(.5, .8)
            walls.box(rng.choice(['566a38', '71834a']), x+rng.uniform(-.4, .4)*w, -12.4+rng.uniform(-3.8, 3.8), 2*r, 1.7*r, LOW+.6, LOW+1.1+r*.5)
    # Entrance porch.
    y, x = -21.2, -4
    walls.box(WHITE, x, y-3, 14, 6.4, 4.3, 4.8)
    walls.box('8a6f52', x, y-3, 13.6, 6, 4.22, 4.32)
    for i in range(3):
        glow.box('f3e6c2', x, y-1.4-1.7*i, 11, .16, 4.16, 4.23)
    for s in (-1, 1):
        walls.box('cfd3d2', x+6.2*s, y-5.4, .45, .45, BASE, 4.25)
    walls.box(DARK, x, y-.35, 8.6, .7, .05, 3.6)
    for i in range(4):
        u = x-3.15+2.1*i
        glow.box('b9a57c', u, y-.72, 1.95, .06, .12, 3.4)
        walls.box('d9dcda', u+(.8 if i % 2 == 0 else -.8), y-.78, .05, .06, .85, 1.85)
    walls.box('b1ada3', x, y-3.4, 16, 6.8, BASE, .05)
    for i in range(5):
        walls.box('bab6ac' if i % 2 else 'a7a399', x, y-6.95-.34*i, 16, .36, BASE, -.1-.15*i)


def rooftop():
    z = ROOF+.3
    # Long pale plant room on the southeast edge.
    room = [(-11, 11.4), (15, 11.4), (15, 20.4), (-11, 20.4)]
    solid(walls, 'c3cbce', room, z, TOP-.3)
    solid(walls, 'dfe5e7', [(-11.4, 11), (15.4, 11), (15.4, 20.8), (-11.4, 20.8)], TOP-.3, TOP, bottom=True)
    bay = edges(room)[0]
    for u in (2, 9, 16):
        for i in range(6):
            quad(walls, '7e888b', bay, u, 5, z+.8+.42*i, z+1+.42*i, .03)
    quad(walls, DARK, bay, 22.4, 1.1, z+.1, z+2.2, .03)
    for x in (-6, 2, 9):
        walls.box('aeb6b8', x, 15.6, 1.2, 1.2, TOP, TOP+.03)
    # Four fan units in a frame at the northeast end, one more by the front edge.
    for y, x in ((7.6, -22.6), (10.6, -22.6), (13.6, -22.6), (16.6, -22.6), (.6, -21.5)):
        walls.box('aeb5b5', x, y, 3.2, 2.7, z+.3, z+2.6)
        for r, h, c in ((1.2, 2.75, '6b7477'), (.95, 2.78, '32393c')):
            walls.face(c, [(x+r*cos(pi*i/6), y+r*sin(pi*i/6), z+h) for i in range(12)])
        for i in range(12):
            a, b = pi*i/6, pi*(i+1)/6
            walls.face('8c9598', [(x+1.2*cos(a), y+1.2*sin(a), z+2.6), (x+1.2*cos(b), y+1.2*sin(b), z+2.6), (x+1.2*cos(b), y+1.2*sin(b), z+2.75), (x+1.2*cos(a), y+1.2*sin(a), z+2.75)])
    for y in (5.6, 18.6):
        walls.box('dfe2df', -22.6, y, 4.6, .25, z, z+3.3)
    for x in (-24.9, -20.3):
        walls.box('dfe2df', x, 12.1, .25, 13.2, z+3, z+3.3)
    # Pipe racks, tanks and air units across the cream deck.
    for x, y, w, d, h in ((-13, 3, 6, 3.4, 2.2), (-3, 5.5, 7.5, 2.6, 1.9), (6, 2, 5, 3, 2.4), (15, 5, 6.5, 3, 2), (22.5, 2.4, 4, 4, 2.4), (-14, 8.6, 3, 3, 2.6)):
        walls.box(rng.choice(['b3b8b6', 'a3aaab', 'c1c4bf']), x, y, w, d, z+.25, z+h)
        for i in range(3):
            walls.box('5b6467', x-w/2+w*(i+.5)/3, y, w/4, d*.6, z+h, z+h+.05)
        walls.box('767d7c', x, y, w+.4, d+.4, z, z+.25)
    for a, b, y, h in ((-18, 20, 7.4, 1.3), (-10, 24, 9.4, 1.6), (-18, 10, -.6, .9)):
        walls.box('9aa2a3', (a+b)/2, y, b-a, .3, z+h, z+h+.3)
        walls.box('b9bdb8', (a+b)/2, y+.45, b-a, .22, z+h, z+h+.22)
        for i in range(6):
            walls.box('7d8586', a+(b-a)*(i+.5)/6, y+.2, .14, 1, z, z+h)
    for x in (1, 11, 19, 25):
        for y in (.5, 8.4):
            walls.box('8b9394', x, y, .12, .12, z, z+2.9)
        walls.box('8b9394', x, 4.4, .12, 8, z+2.8, z+2.92)
    for x in (-27.4, 27.4):
        for y in (0, 10, 20):
            glow.box('e8a08a', x, y, .22, .22, ROOF+1.5, ROOF+1.8)


walls, glass, glow = begin()
ground()
tower()
wing()
rooftop()
finish('tech-suwon-gwanggyo', walls, glass, glow)
