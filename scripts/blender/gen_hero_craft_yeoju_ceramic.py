"""Bandal Museum of Yeoju Ceramic World. Metres, entrance side toward -Y.

A drum of about 45 m across cut by two chords. The south crescent is a glass
hall under a glass roof, the middle has two timber roof decks on both sides of
a gabled skylight between white curved roofs, and the north segment is an open
court behind a thin round wall with a bridge to the hill. The plan and the
roof follow a satellite picture. Levels, walls and lights are estimates.
"""
from math import asin, atan2, cos, pi, sin

from gyeonggi_places_kit import Bay, Random, begin, edges, finish, glazing, quad, rail, shade, shelf, solid

R, NORTH, SOUTH, WEST, EAST = 22.6, 12, -10.8, -15.7, 16.6
BASE, F1, DECK, TOP = -4, 4.4, 8.4, 10.6
WALL, JOINT, WHITE, ROOF, FRAME = 'd2cfc6', 'aaa79f', 'eceae4', 'd9dbd4', '4f585b'
TIMBER, STEEL, FLOOR = '9a7355', 'f0f0ec', '596463'
TINTS = ['4d7f7d', '5a8f8b', '47746f', '68a09a']
rng = Random(2001)


def arc(r, a0, a1, step=.105):
    n = max(1, round(abs(a1-a0)/step))
    return [(r*cos(a0+(a1-a0)*i/n), r*sin(a0+(a1-a0)*i/n)) for i in range(n+1)]


def angle(y, left=False):
    a = asin(y/R)
    return pi-a if left else a


def flat(color, x0, x1, y0, y1, z, step=2.2, other=None):
    """Level roof or floor laid in small tiles."""
    n, m = max(1, round((x1-x0)/step)), max(1, round((y1-y0)/step))
    dx, dy = (x1-x0)/n, (y1-y0)/m
    for i in range(n):
        for j in range(m):
            a, b = x0+i*dx, y0+j*dy
            walls.face(other if other and i % 2 else color, [(a, b, z), (a+dx, b, z), (a+dx, b+dy, z), (a, b+dy, z)])


def drum(a0, a1, lo, hi, windows=True):
    """Round wall in large pale panels."""
    p = arc(R, a0, a1)
    for i, (a, b) in enumerate(zip(p, p[1:])):
        bay = Bay(a, b)
        w = bay.width
        quad(walls, '8d8981', bay, 0, w, BASE, .3)
        quad(walls, shade(WALL, 1 if i % 3 else .97), bay, 0, w, .3, hi)
        for z in (2.3, F1, 6.4, DECK):
            if z < hi-.3:
                quad(walls, JOINT, bay, 0, w, z-.025, z+.025, .012)
        quad(walls, JOINT, bay, 0, .05, .3, hi, .012)
        if windows and i % 3 == 1:
            on = rng.random() < .35
            quad(walls, FRAME, bay, w/2-.5, 1, F1+.9, F1+3.1, .02)
            quad(glow if on else glass, 'a28c66' if on else rng.choice(TINTS), bay, w/2-.42, .84, F1+.98, F1+3.02, .035)


def wing(s):
    """Raised white roof between the round wall and the middle zone."""
    x = EAST if s > 0 else WEST
    if s > 0:
        a0, a1 = angle(SOUTH), angle(NORTH)
    else:
        a0, a1 = angle(NORTH, True), angle(SOUTH, True)
    drum(a0, a1, BASE, TOP)
    p = arc(R+.25, a0, a1)
    for a, b in zip(p, p[1:]):
        # The roof falls a little toward the round edge.
        q = [(x, a[1], TOP+.7), (*a, TOP), (*b, TOP), (x, b[1], TOP+.7)]
        walls.face(ROOF, q)
        bay = Bay(a, b)
        quad(walls, WHITE, bay, 0, bay.width, TOP-.45, TOP)
        walls.face('97948c', [bay.at(0, TOP-.45, -.25), bay.at(bay.width, TOP-.45, -.25), bay.at(bay.width, TOP-.45), bay.at(0, TOP-.45)])
    ys = [SOUTH+(NORTH-SOUTH)*i/8 for i in range(9)]
    for a, b in zip(ys, ys[1:]):
        q = [(x, a, DECK-.3), (x, a, TOP+.7), (x, b, TOP+.7), (x, b, DECK-.3)]
        walls.face('c3c5bf', q if s > 0 else q[::-1])
    for y, t in ((SOUTH, 1), (NORTH, -1)):
        e = s*(R*R-y*y)**.5
        q = [(x, y), (e, y)] if s*t > 0 else [(e, y), (x, y)]
        bay = Bay(*q)
        quad(walls, WALL, bay, 0, bay.width, BASE, TOP+.35)


def middle():
    # Lower grey roof round the two timber decks.
    flat(FLOOR, WEST, EAST, SOUTH, -4.3, DECK)
    flat(FLOOR, 13.2, EAST, -4.3, NORTH, DECK)
    flat(FLOOR, -4.7, 2.5, -4.3, NORTH, DECK)
    for x0, x1 in ((WEST+.1, -4.9), (2.6, 13.2)):
        flat(TIMBER, x0, x1, -4.3, NORTH-.25, DECK+.3, 1.9, shade(TIMBER, 1.05))
        bay = Bay((x0, -4.3), (x1, -4.3))
        quad(walls, shade(TIMBER, .7), bay, 0, x1-x0, DECK, DECK+.3)
        rail(walls, bay, .1, x1-x0-.1, DECK+.3, -.05, STEEL, 2.1, bars=2)
        for x, d in ((x0, -1), (x1, 1)):
            q = [(x, -4.3, DECK), (x, NORTH-.25, DECK), (x, NORTH-.25, DECK+.3), (x, -4.3, DECK+.3)]
            walls.face(shade(TIMBER, .7), q if d > 0 else q[::-1])
    # Gabled skylight in a white steel frame.
    x0, x1, y0, y1, lo, hi, n = -4.4, 1.9, -8, 8.6, DECK+1, DECK+3, 8
    xm, dy = (x0+x1)/2, (y1-y0)/8
    for x, s in ((x0, -1), (x1, 1)):
        bay = Bay((x, y0), (x, y1)) if s > 0 else Bay((x, y1), (x, y0))
        quad(walls, 'c9ccc6', bay, 0, y1-y0, DECK, lo-.05)
        quad(walls, STEEL, bay, 0, y1-y0, lo-.25, lo+.08, .1)
        for i in range(n):
            a, b = y0+i*dy, y0+(i+1)*dy
            q = [(x, a, lo), (x, b, lo), (xm, b, hi), (xm, a, hi)]
            c = rng.choice(['6fa3ab', '7db0b6', '8dbcc0'])
            (glow if i % 4 == 1 else glass).face('a8b7a4' if i % 4 == 1 else c, q if s > 0 else q[::-1])
        for i in range(n+1):
            a = y0+i*dy
            q = [(x, a-.09, lo+.07), (x, a+.09, lo+.07), (xm, a+.09, hi+.07), (xm, a-.09, hi+.07)]
            walls.face(STEEL, q if s > 0 else q[::-1])
    walls.box(STEEL, xm, (y0+y1)/2, .3, y1-y0+.2, hi, hi+.14)
    for y, s in ((y0, -1), (y1, 1)):
        for mat, c, d, k in ((glass, TINTS[0], 0, 1), ):
            q = [(x0, y, DECK), (x1, y, DECK), (x1, y, lo), (xm, y, hi), (x0, y, lo)]
            mat.face(c, q if s < 0 else q[::-1])
    # White edge beam above the court side, with a wall of windows below.
    bay = Bay((EAST, NORTH), (WEST, NORTH))
    quad(walls, WALL, bay, 0, bay.width, BASE, F1)
    glazing((walls, glass, glow), bay, 0, bay.width, F1+.1, DECK-.6, 2.7, TINTS, rng, .3, FRAME, d=.02)
    shelf(walls, WHITE, bay, 0, bay.width, DECK-.6, DECK+.55, .25, -.25)
    q = [bay.at(a, h, -.25) for a, h in ((bay.width, DECK), (0, DECK), (0, DECK+.55), (bay.width, DECK+.55))]
    walls.face(WHITE, q)


def hall():
    """Glass crescent on the entrance side."""
    a0, a1 = angle(SOUTH, True), 2*pi+angle(SOUTH)
    p = arc(R-.15, a0, a1, .1)
    door = min(range(len(p)-1), key=lambda i: abs((p[i][0]+p[i+1][0])/2+7))
    for i, (a, b) in enumerate(zip(p, p[1:])):
        bay = Bay(a, b)
        w = bay.width
        quad(walls, '8d8981', bay, 0, w, BASE, .12)
        glazing((walls, glass, glow), bay, 0, w, .12, F1-.35, w/2, TINTS, rng, .5, STEEL, d=0, mid=2.6)
        glazing((walls, glass, glow), bay, 0, w, F1+.1, 8.3, w/2, TINTS, rng, .28, STEEL, d=0, mid=1.1)
        shelf(walls, WHITE, bay, 0, w, F1-.35, F1+.1, .18)
        shelf(walls, STEEL, bay, 0, w, 8.3, 8.85, .4, -.3)
        if abs(i-door) <= 1:
            quad(walls, FRAME, bay, 0, w, .12, 3.05, .08)
            quad(glow, 'b9a377', bay, .1, w/2-.15, .2, 2.95, .1)
            quad(glow, 'b9a377', bay, w/2+.05, w/2-.15, .2, 2.95, .1)
    c = Bay(p[door], p[door+1])
    m = c.at(c.width/2, 0, 0)
    ux, uy = c.out.x, c.out.y
    tx, ty = -uy, ux
    at = lambda u, v: (m[0]+tx*u+ux*v, m[1]+ty*u+uy*v)
    solid(walls, WHITE, [at(-3.2, 0), at(-3.2, 3.2), at(3.2, 3.2), at(3.2, 0)][::-1] if (tx*uy-ty*ux) > 0 else [at(-3.2, 0), at(-3.2, 3.2), at(3.2, 3.2), at(3.2, 0)], 3.25, 3.6, bottom=True)
    for u in (-2.9, 2.9):
        x, y = at(u, 2.9)
        walls.box(STEEL, x, y, .16, .16, 0, 3.26)
    for u in (-1.6, 1.6):
        x, y = at(u, 1.6)
        glow.box('f2e4bd', x, y, .4, .4, 3.19, 3.26)
    # Entrance path over the slope.
    for k in range(6):
        x, y = m[0], m[1]-.4-1.1*k
        walls.box('b5b0a6' if k % 2 else 'bdb8ae', x, y, 3.6, 1.1, BASE, .06-.05*k)
    # Glass roof: panes in rows along the chord, falling to the round edge.
    lo, hi, rows = 8.85, 10.3, 5
    z = lambda y: lo+(hi-lo)*(y+R)/(SOUTH+R)
    half = lambda y: max(0, (R-.1)**2-y*y)**.5
    ys = [-R+.12+(SOUTH+R-.12)*(i/rows)**.8 for i in range(rows+1)]
    pane = 2.05
    n = 10
    rim = lambda x: -max(0, (R-.1)**2-x*x)**.5
    for y0, y1 in zip(ys, ys[1:]):
        for i in range(-n, n):
            u0, u1 = max(-half(y1), i*pane), min(half(y1), (i+1)*pane)
            if u1-u0 < .05:
                continue
            q = [(u, max(y, rim(u))) for u, y in ((u0, y0), (u1, y0), (u1, y1), (u0, y1))]
            q = [p for j, p in enumerate(q) if abs(p[0]-q[j-1][0])+abs(p[1]-q[j-1][1]) > .02]
            on = rng.random() < .12
            (glow if on else glass).face('8fae97' if on else rng.choice(['4f9088', '5b9c93', '66a89d', '4a877f']),
                                         [(x, y, z(y)) for x, y in q])
        walls.face(STEEL, [(-half(y1), y1-.09, z(y1)+.05), (half(y1), y1-.09, z(y1)+.05), (half(y1), y1+.05, z(y1)+.05), (-half(y1), y1+.05, z(y1)+.05)])
    for i in range(-n+1, n):
        x = i*pane
        y = -((R-.1)**2-x*x)**.5
        if y < SOUTH-.2:
            walls.face(STEEL, [(x-.06, y, z(y)+.05), (x+.06, y, z(y)+.05), (x+.06, SOUTH, hi+.05), (x-.06, SOUTH, hi+.05)])
    for a, b in zip(p, p[1:]):
        if max(z(a[1]), z(b[1])) > lo+.05:
            walls.face(STEEL, [(*a, lo-.1), (*b, lo-.1), (*b, z(b[1])+.06), (*a, z(a[1])+.06)])
    # White beam between the glass roof and the roof terrace.
    e = half(SOUTH)
    walls.box(STEEL, 0, SOUTH+.2, 2*e, .7, DECK-.2, hi+.35)


def court():
    """Open court at the back, with cross deck, bridge and round screen wall."""
    a0, a1 = angle(NORTH), angle(NORTH, True)
    floor = arc(R-.4, a0, a1)
    for (xa, ya), (xb, yb) in zip(floor, floor[1:]):
        walls.face('56605f', [(xa, NORTH, .6), (xa, ya, .6), (xb, yb, .6), (xb, NORTH, .6)])
    outer, inner = arc(R, a0, a1), arc(R-.35, a0, a1)
    n = len(outer)-1
    for i in range(n):
        a, b, c, d = outer[i], outer[i+1], inner[i+1], inner[i]
        gap = .1 < (a[0]+b[0])/2 < 4.1
        top = F1 if gap else F1+1.5
        bay = Bay(a, b)
        quad(walls, '8d8981', bay, 0, bay.width, BASE, .3)
        quad(walls, WALL, bay, 0, bay.width, .3, top)
        quad(walls, JOINT, bay, 0, .05, .3, top, .012)
        walls.face(shade(WALL, .9), [(*c, .6), (*d, .6), (*d, top), (*c, top)])
        walls.face(WHITE, [(*a, top), (*b, top), (*c, top), (*d, top)])
    # Bridge to the hill.
    x0, x1 = .4, 3.6
    solid(walls, 'dfe1dc', [(x0, 14.6), (x1, 14.6), (x1, R+3.6), (x0, R+3.6)], F1-.35, F1+.05, bottom=True)
    rail(walls, Bay((x1, 14.6), (x1, R+3.5)), 0, R-11.1, F1+.05, -.08, STEEL, 1.9, bars=3)
    rail(walls, Bay((x0, R+3.5), (x0, 14.6)), 0, R-11.1, F1+.05, -.08, STEEL, 1.9, bars=3)
    solid(walls, '9d9a92', [(x0+.3, R+2.6), (x1-.3, R+2.6), (x1-.3, R+3.6), (x0+.3, R+3.6)], BASE, F1-.35)
    # Timber cross deck at the same level and two stair landings.
    for (a, b, c, d) in ((-7.4, 6.4, 12, 14.6), (-7.2, -2.6, 18.2, 21), (3.6, 6.4, 17.8, 20.6)):
        flat(TIMBER, a, b, c, d, F1, 1.7, shade(TIMBER, 1.06))
        for bay in edges([(a, c), (b, c), (b, d), (a, d)]):
            quad(walls, shade(TIMBER, .6), bay, 0, bay.width, F1-.35, F1)
    walls.face(TIMBER, [(-7.2, 14.6, F1), (-4.6, 14.6, F1), (-4.6, 18.2, F1), (-7.2, 18.2, F1)])
    rail(walls, Bay((-7.3, 21), (-7.3, 12.3)), 0, 8.7, F1, 0, STEEL, 1.8, bars=3)
    rail(walls, Bay((6.4, 12.3), (6.4, 20.4)), 0, 8.1, F1, 0, STEEL, 1.8, bars=3)
    for x in (-6.8, -3, 6.2):
        walls.box(STEEL, x, 14.2, .22, .22, .6, F1-.3)
    for x in (-12, 12):
        glow.box('f3e3b8', x, 12.1, .3, .16, 3, 3.3)


walls, glass, glow = begin()
wing(1)
wing(-1)
middle()
hall()
court()
finish('craft-yeoju-ceramic', walls, glass, glow)
