"""Chain of four hexagonal glasshouses of Hantaek Botanical Garden.

Metres, true orientation, plans listed as (x east, z south). Four six-sided
glass pyramids that share their edges, a lean-to at the north end, a wedge on
the southwest and a ribbed rectangular house beside them follow a look at a
satellite picture. Eave and ridge heights, glazing bars, plinths, doors and
steps are estimates. The slope falls about four metres to the southwest.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_forest_kit import Bay, bar, courses, finish, finishes, rng, tint

BASE, FLOOR, EAVE, TOP = -3.6, .9, 4.2, 8
FRAME, STONE, CAP, STEEL = 'dfe3e1', '8d8778', 'b9b3a5', '7f8a8c'
wall, glass, glow = finishes((.72, .6, .34), 'Frame and masonry', 'Greenhouse glass')
SKY = ['a9c3c4', '9cb9bb', 'b5cccb', '93b1b3']
LEAF = ['6d8b78', '5f7f6b', '7a9782', '688672']
# Corners shared by neighbours, north to south.
A, B = (10.5, -20.6), (17.5, -17.8)
C, D = (4.5, -7.6), (12.1, -4.6)
E, F = (6.5, 8.8), (13.5, 3.6)
HOUSES = [
    [(9.4, -28.6), (16.4, -33.6), (23.5, -31), (24.4, -23), B, A],
    [(3.5, -15.6), A, B, (18.8, -9.6), D, C],
    [(-2, -2.3), C, D, F, E, (-.9, 5.2)],
    [E, F, (21.6, 5.7), (22.5, 14.4), (16, 19.4), (7.6, 15.6)],
]


def mix(a, b, t):
    p, q = bytes.fromhex(a), bytes.fromhex(b)
    return bytes(round(x+(y-x)*t) for x, y in zip(p, q)).hex()


def pane(bay, x, w, lo, hi, z0, z1, lit=0):
    """One sheet. Planting shows through the lower part, sky in the upper."""
    leaf, sky = rng.choice(LEAF), rng.choice(SKY)
    low, high = (mix(leaf, sky, min(1, max(0, (z-z0)/(z1-z0)))) for z in (lo, hi))
    (glow if rng.random() < lit else glass).face([low, low, high, high],
        [bay.at(a, h, .02) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])


def strut(mat, color, p, q, u, w, up=.05):
    """Thin raised bar lying on a slope between two points, w wide along u."""
    a, b = [tuple(c+s*w/2*d for c, d in zip(r, u)) for r in (p,) for s in (-1, 1)]
    c, e = [tuple(c+s*w/2*d for c, d in zip(r, u)) for r in (q,) for s in (1, -1)]
    mat.face(color, [(x, y, z+up) for x, y, z in (a, b, c, e)])


def flip(p):
    return p[0], -p[1]


def ground(plan, top, cap=True):
    """Stone plinth under a plan given clockwise as seen from above."""
    pts = [flip(p) for p in plan][::-1]
    for a, b in zip(pts, pts[1:]+pts[:1]):
        bay = Bay(a, b)
        bay.panel(wall, STONE, 0, bay.width, BASE, top)
        courses(wall, STONE, bay, 0, bay.width, -1.4, top-.1, .36, .9, .03, .14)
        if cap:
            bay.ledge(wall, CAP, -.05, bay.width+.1, top-.1, top, .12)


def glazed(a, b, za, zb, sill, step=1.25, lit=.16, door=False):
    """Glass wall between two corners whose top may slope from za to zb."""
    bay = Bay(flip(a), flip(b))
    n = max(2, round(bay.width/step))
    w = bay.width/n
    top = lambda u: za+(zb-za)*u/bay.width
    for i in range(n):
        u, v = i*w, (i+1)*w
        leaf, sky = rng.choice(LEAF), rng.choice(SKY)
        mid = sill+1.7
        q = [bay.at(u, sill, .02), bay.at(v, sill, .02), bay.at(v, mid, .02), bay.at(u, mid, .02)]
        (glow if rng.random() < lit else glass).face([mix(leaf, sky, .1)]*2+[mix(leaf, sky, .5)]*2, q)
        q = [bay.at(u, mid, .02), bay.at(v, mid, .02), bay.at(v, top(v), .02), bay.at(u, top(u), .02)]
        glass.face([mix(leaf, sky, .5)]*2+[mix(leaf, sky, .85)]*2, q)
    for i in range(n+1):
        u = min(max(.05, i*w), bay.width-.05)
        bay.ledge(wall, FRAME, u-.045, .09, sill, top(u), .1)
    bay.panel(wall, FRAME, 0, bay.width, sill+1.65, sill+1.75, .07)
    bar(wall, FRAME, [bay.at(0, za-.08, .05), bay.at(bay.width, zb-.08, .05)], .2, .18)
    if door:
        m = bay.width/2
        bay.panel(wall, FRAME, m-1.15, 2.3, FLOOR, FLOOR+2.35, .13)
        for k in (0, 1):
            bay.panel(glow, 'b9ad82', m-1.04+1.07*k, 1, FLOOR+.12, FLOOR+2.2, .15)
        bay.panel(wall, STEEL, m-.16, .05, FLOOR+.8, FLOOR+1.5, .19)
        bay.panel(wall, STEEL, m+.12, .05, FLOOR+.8, FLOOR+1.5, .19)
        for i in range(5):
            bay.ledge(wall, CAP, m-1.6, 3.2, BASE, FLOOR-.17*i, .9+.34*i)


def slope(corners, rows=4, cols=6, sun=0.0):
    """Glazed roof plane from two eave corners up to one or two top corners."""
    a, b = corners[:2]
    c, d = (corners[2], corners[2]) if len(corners) == 3 else corners[2:]
    lerp = lambda p, q, t: tuple(x+(y-x)*t for x, y in zip(p, q))
    pt = lambda i, j: lerp(lerp(a, b, i/cols), lerp(d, c, i/cols), j/rows)
    for j in range(rows):
        for i in range(cols):
            q = [pt(i, j), pt(i+1, j), pt(i+1, j+1), pt(i, j+1)]
            if q[2] == q[3]:
                q = q[:3]
            tone = mix(rng.choice(LEAF), rng.choice(SKY), min(1, .3+.12*j+sun+rng.uniform(-.08, .08)))
            glass.face(tone, q)
    for j in range(1, rows):
        bar(wall, FRAME, [pt(0, j), pt(cols, j)], .06, .07)
    for i in range(1, cols):
        # Bars stop short of the tip where they would crowd together.
        end = rows if len(corners) == 4 else rows-1
        p, q = pt(i, 0), pt(i, end)
        bar(wall, FRAME, [p, q], .05, .06)


def hexagon(k, plan):
    cx, cz = (sum(p[i] for p in plan)/6 for i in (0, 1))
    tip = (cx, -cz, TOP)
    ground(plan, FLOOR+.5)
    shared = {frozenset(e) for e in ((A, B), (C, D), (E, F))}
    for a, b in zip(plan, plan[1:]+plan[:1]):
        # Outside corners run clockwise on the map, so walls take them reversed.
        if frozenset((a, b)) not in shared:
            glazed(b, a, EAVE, EAVE, FLOOR+.5)
        p, q = (*flip(b), EAVE), (*flip(a), EAVE)
        south = ((a[1]+b[1])/2-cz)/8
        slope((p, q, tip), 4, 5, sun=.18*south)
        bar(wall, FRAME, [q, tip], .2, .16)
        bar(wall, 'c9cfcd', [p, q], .2, .16)
    # Vent cap on the tip.
    ring = [(cx+.55*cos(pi*i/3), -cz+.55*sin(pi*i/3)) for i in range(6)]
    for a, b in zip(ring, ring[1:]+ring[:1]):
        Bay(a, b).panel(wall, FRAME, 0, .55, TOP-.3, TOP+.2)
        wall.face('eef0ee', [(*a, TOP+.2), (*b, TOP+.2), (cx, -cz, TOP+.5)])


def lean_to():
    """Pale lean-to against the west side of the north house."""
    p, q, r, s = (1.6, -31.8), (9.4, -28.6), A, (2.4, -23.6)
    ground([p, q, r, s], FLOOR+.5)
    low = 3.2
    glazed(q, p, EAVE, low, FLOOR+.5)
    glazed(p, s, low, low, FLOOR+.5)
    glazed(s, r, low, EAVE, FLOOR+.5)
    slope(((*flip(p), low), (*flip(s), low), (*flip(r), EAVE), (*flip(q), EAVE)), 5, 6, .35)


def wedge():
    """Four-cornered porch house in the angle of the two southern houses."""
    p, q, r, s = (-.9, 5.2), E, (7.6, 15.6), (-7.2, 10)
    ground([p, q, r, s], FLOOR)
    low = 3.5
    glazed(p, s, EAVE, low, FLOOR)
    glazed(s, r, low, EAVE, FLOOR, door=True)
    slope(((*flip(s), low), (*flip(r), EAVE), (*flip(q), EAVE), (*flip(p), EAVE)), 5, 9, .25)


def ribbed():
    """Rectangular house under close white rafters, set at an angle."""
    ox, oy, ux, uy = -19, -6.6, .777, -.63
    at = lambda u, v, z: (ox+ux*u+uy*v, oy+uy*u-ux*v, z)
    w, d, floor, eave, ridge = 24.6, 16.4, -.6, 2.3, 3.7
    corner = [at(0, 0, 0), at(w, 0, 0), at(w, d, 0), at(0, d, 0)]
    plan = [(p[0], -p[1]) for p in corner]
    ground(plan, floor+.3)
    glazed(plan[1], plan[0], eave, eave, floor+.3, 1.6, .1)
    glazed(plan[3], plan[2], eave, eave, floor+.3, 1.6, .1)
    m = ((plan[0][0]+plan[3][0])/2, (plan[0][1]+plan[3][1])/2), ((plan[1][0]+plan[2][0])/2, (plan[1][1]+plan[2][1])/2)
    glazed(plan[0], m[0], eave, ridge, floor+.3, 1.4, .1)
    glazed(m[0], plan[3], ridge, eave, floor+.3, 1.4, .1)
    glazed(plan[2], m[1], eave, ridge, floor+.3, 1.4, .1)
    glazed(m[1], plan[1], ridge, eave, floor+.3, 1.4, .1)
    gap = 4.6
    for v0, z0, v1, z1 in ((-.3, eave, d/2, ridge), (d+.3, eave, d/2, ridge)):
        for a, b in ((-.2, gap-.2), (gap+.2, w+.2)):
            n = round((b-a)/2.4)
            for i in range(n):
                u, x = a+(b-a)*i/n, a+(b-a)*(i+1)/n
                q = [at(u, v0, z0), at(x, v0, z0), at(x, v1, z1), at(u, v1, z1)]
                glass.face(mix(rng.choice(LEAF), rng.choice(SKY), rng.uniform(.5, .8)), q if v0 > v1 else q[::-1])
            n = round((b-a)/.72)
            for i in range(n+1):
                u = a+(b-a)*i/n
                bar(wall, FRAME, [at(u, v0, z0+.04), at(u, v1, z1+.04)], .2, .08)
        # Dark gutter between the two bays.
        q = [at(gap-.25, v0, z0-.1), at(gap+.25, v0, z0-.1), at(gap+.25, v1, z1-.1), at(gap-.25, v1, z1-.1)]
        wall.face('56605e', q if v0 > v1 else q[::-1])
    bar(wall, FRAME, [at(-.2, d/2, ridge+.03), at(w+.2, d/2, ridge+.03)], .24, .14)


def bed():
    # Low walled nursery bed west of the third house.
    plan = [(-12.6, 1.5), (-2.4, .4), (-1.4, 5), (-7.6, 8.6), (-12.8, 6)]
    ground(plan, .35)
    wall.face('6b6a52', [(*flip(p), .3) for p in plan][::-1])


for k, plan in enumerate(HOUSES):
    hexagon(k, plan)
lean_to()
wedge()
ribbed()
bed()
finish('arboretum-hantaek', wall, glass, glow)
