"""Sorae Port General Fish Market, Incheon.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-soraepogu-market.
Metres. Local +Y points to the north court, the cut corner at -X -Y faces the
main road. The plan follows the mapped outline with its court and cut corner.
Two storeys of stalls and restaurants fill it. A U-shaped third floor under
tan hipped roofs wraps the north court and a roof garden with trees covers the
south half. A covered market lane runs through the ground floor and can be
walked. Roofs, garden and road front follow pictures. Rear walls, bays, lane
and stalls are estimates.
"""
from random import Random

from incheon_coast_kit import (Bay, Finish, beam, bench, export, rect, shade, sheet, sign,
                               sign_width, solid, start, turned, windows)

BASE, F2, ROOF, TOP = -5, 5.2, 11.4, 14.8
LANE = 4.2
WELLS = [(-4, 8)]  # Open light well above the lane, under a glass roof.
PLAN = [(-32.4, -10), (-21.3, -46.4), (30.4, -46.4), (30.4, 43.1), (10.8, 43.1), (10.8, 26.7),
        (-13, 26.7), (-13, 41.8), (-32.4, 41.8)]
PANEL, SILVER, DARK, SEA = 'd6d2c6', 'c3c2ba', '4a565c', '3f7fa6'
TAN, GREEN = 'a4957d', '7fb09a'
TINTS = ['4f86a0', '5d93ab', '447a95', '6a9db2']
FISH = ['c3ccd0', '9fb0b8', 'd08a6a', 'b8543f', 'd9b7a0', '7e8c93', 'e0d6c2', 'a0705a']


def face(i):
    return Bay(PLAN[i], PLAN[(i+1) % len(PLAN)])


def cladding(bay, u0, u1, lo, hi, tone=PANEL):
    """Wall panels with thin joints."""
    bay.panel(wall, tone, u0, u1-u0, lo, hi)
    n = max(1, round((u1-u0)/3))
    for i in range(1, n):
        bay.panel(wall, shade(tone, .8), u0+(u1-u0)*i/n-.03, .06, lo, hi, .012)
    bay.panel(wall, shade(tone, .8), u0, u1-u0, (lo+hi)/2-.03, (lo+hi)/2+.03, .014)


def storeys():
    solid(wall, '8c9092', PLAN, BASE, 0)
    for i in range(len(PLAN)):
        bay, w = face(i), face(i).width
        if i in (1, 5):
            # Leave a gap for the market lane.
            mid = bay.width-(-LANE+13) - LANE if i == 5 else 21.3
            mid = 21.3 if i == 1 else 10.8
            for u0, u1 in ((0, mid-LANE), (mid+LANE, w)):
                front(bay, u0, u1, i)
            bay.panel(wall, SEA, mid-LANE, 2*LANE, 4.6, F2)
        else:
            front(bay, 0, w, i)
        cladding(bay, 0, w, F2, ROOF+1, [PANEL, SILVER][i in (3, 5)])
        if i in (0, 1, 2, 8):
            # Blue framed glazing in long groups below a tall panelled band.
            m = max(1, round(w/12.5))
            for k in range(m):
                u = w*k/m+.7
                e = u+w/m-1.4
                windows(bay, metal, metal, glow, rng, u, e, 5.9, 8.5, 1.75, TINTS, .3, bar=7.7, line='dfe6e6', flat=True)
                for a, b, z0, z1 in ((u-.3, e+.3, 5.55, 5.9), (u-.3, e+.3, 8.5, 8.8), (u-.3, u, 5.9, 8.5), (e, e+.3, 5.9, 8.5)):
                    bay.ledge(wall, SEA, a, b-a, z0, z1, .22)
        elif i in (4, 5, 6):
            for k in range(int(w//5)):
                u = 1.5+5*k
                windows(bay, metal, metal, glow, rng, u, u+3, 6.6, 8.6, 1.5, TINTS, .3)
        bay.ledge(wall, DARK, 0, w, F2-.35, F2+.15, .16)
        bay.ledge(wall, 'c9c5b8', 0, w, ROOF+.75, ROOF+1, .12)
    west = [PLAN[0], PLAN[1], (-3.2, -46.4), (-3.2, 26.7), PLAN[6], PLAN[7], PLAN[8]]
    east = [(3.2, -46.4), *PLAN[2:6], (3.2, 26.7)]
    ends = [-46.4]+[y for well in WELLS for y in well]+[26.7]
    for plan in (west, east, *[rect(0, (a+b)/2, 6.4, b-a) for a, b in zip(ends[::2], ends[1::2])]):
        wall.face('9ea2a0', [(*p, ROOF) for p in plan])
    for i in range(len(PLAN)):
        bay = face(i)
        a, b = bay.at(0, 0, -.28)[:2], bay.at(bay.width, 0, -.28)[:2]
        wall.face('c3c7c5', [(*b, ROOF), (*a, ROOF), (*a, ROOF+1), (*b, ROOF+1)])
        wall.face('c9c5b8', [bay.at(0, ROOF+1, .12), bay.at(bay.width, ROOF+1, .12), (*b, ROOF+1), (*a, ROOF+1)])


def front(bay, u0, u1, i):
    """Ground floor: open shop bays on the streets, service doors behind."""
    n = max(1, round((u1-u0)/6))
    w = (u1-u0)/n
    for k in range(n):
        u = u0+k*w
        bay.ledge(wall, SILVER, u-.3 if k else u, .6 if k else .3, 0, F2-.35, .12)
        if i in (3, 4, 5, 6, 7) and k % 3:
            bay.panel(wall, 'c3c8c6', u+.3, w-.6, 0, F2-.35, .01)
            if k % 3 == 1:
                bay.panel(metal, '7d898d', u+1, w-2, 0, 3.4, .03)
                for z in range(5):
                    bay.panel(metal, '6a767a', u+1, w-2, .4+z*.62, .47+z*.62, .04)
            continue
        bay.panel(metal, ['5a747c']*2+['41565e']*2, u+.3, w-.6, 0, 3.5, .01)
        bay.panel(glow, 'e4d0a2', u+.3, w-.6, 2.75, 3.5, .02)
        bay.panel(wall, rng.choice(['3f7087', 'a65a42', '56786a', '8d8a7e']), u+.3, w-.6, 3.6, 4.7, .03)
        # Tanks and iced trays stand below a short awning.
        for t in range(2):
            v = u+.7+t*(w/2-.35)
            bay.ledge(metal, '7fa5b0', v, w/2-.9, .55, 1.25, .75)
            bay.ledge(wall, '6e7a7d', v, w/2-.9, -.8, .55, .75)
            p = [bay.at(v+a, 1.27, d) for a, d in ((.08, .68), (w/2-1, .68), (w/2-1, .1), (.08, .1))]
            wall.face(rng.choice(FISH), p)
        a = [bay.at(u+.3, 3.05, 1.7), bay.at(u+w-.3, 3.05, 1.7), bay.at(u+w-.3, 3.55, .03), bay.at(u+.3, 3.55, .03)]
        c = rng.choice(['d9b14c', 'd6a838', 'c4604c', 'b9503f', 'd9b14c'] if i < 2 or i == 8 else ['5d8fb5', 'c9cfcd', '5d8fb5', 'c4604c'])
        sheet(wall, c, shade(c, .7), a)
        bay.panel(wall, shade(c, .8), u+.3, w-.6, 2.85, 3.06, 1.7)


def road_front():
    """What marks the corner seen from the road: brace, boards and sign band."""
    bay, south = face(0), face(1)
    w = bay.width
    # Raking blue stair casing from the pavement up to the parapet.
    u0, u1, z0, z1 = 9.5, 22, 3.4, 10.2
    for d, flip in ((.95, 0), (.05, 1)):
        q = [bay.at(u0, z0, d), bay.at(u0+1.3, z0, d), bay.at(u1+1.3, z1, d), bay.at(u1, z1, d)]
        wall.face(SEA, q[::-1] if flip else q)
    wall.face('6ba0c0', [bay.at(u0, z0, .95), bay.at(u1, z1, .95), bay.at(u1, z1, .02), bay.at(u0, z0, .02)])
    wall.face(shade(SEA, .6), [bay.at(u0+1.3, z0, .02), bay.at(u1+1.3, z1, .02), bay.at(u1+1.3, z1, .95), bay.at(u0+1.3, z0, .95)])
    bay.ledge(wall, SEA, u1, 1.3, z1-.3, z1, .95)
    # Blank tenant boards at window height. No names on them.
    for b, u, ww, z, hh, c in ((bay, 1.2, 4.6, 4.55, .85, 'e2bd3b'), (bay, 6.6, 3, 4.55, .85, 'ece9df'), (bay, 24.2, 4, 4.5, .9, 'e2bd3b'),
                               (bay, 29.6, 5.6, 4.5, 1, 'b8453c'), (south, 5, 5.4, 4.5, .9, '2f5f93'), (south, 26.5, 4, 4.5, .8, 'e2bd3b'),
                               (south, 34, 6, 4.5, .8, 'ece9df'), (bay, 1.6, 8.5, 9.4, .9, 'e2bd3b')):
        b.ledge(wall, c, u, ww, z, z+hh, .32)
    # Orange name band that wraps the south corner.
    text = '소래포구종합어시장'
    for b, a, e in ((bay, w-16, w+.12), (south, -.12, 14)):
        b.ledge(wall, 'd9692f', a, e-a, 10, 11.5, .34)
        for z in (9.92, 11.5):
            b.panel(wall, 'a44a1e', a, e-a, z, z+.08, .36)
    sign(glow, 'f6efe0', bay, w-8-sign_width(1, text)/2, 10.22, 1, text, .37)
    sign(glow, 'f6efe0', south, 7-sign_width(1, text)/2, 10.22, 1, text, .37)


def hip(x0, x1, y0, y1, z, pitch=.4):
    """Hipped roof with a thin eave. The long side carries the ridge."""
    a, b = x1-x0, y1-y0
    t = min(a, b)/2
    top = z+t*pitch
    p = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    if a > b:
        r = [(x0+t, (y0+y1)/2, top), (x1-t, (y0+y1)/2, top)]
        parts = [[p[0], p[1], r[1], r[0]], [p[1], p[2], r[1]], [p[2], p[3], r[0], r[1]], [p[3], p[0], r[0]]]
    else:
        r = [((x0+x1)/2, y0+t, top), ((x0+x1)/2, y1-t, top)]
        parts = [[p[0], p[1], r[0]], [p[1], p[2], r[1], r[0]], [p[2], p[3], r[1]], [p[3], p[0], r[0], r[1]]]
    for q, tone in zip(parts, (1, .94, .88, .97)):
        wall.face(shade(TAN, tone), q)


def tree(x, y, z, h, r):
    c = rng.choice(['5a7347', '667f4c', '4f6a43', '77824f'])
    turned(wall, '6b5a48', x, y, [(.13, z), (.1, z+h*.45)], 5)
    turned(wall, c, x, y, [(r*.55, z+h*.3), (r, z+h*.5), (r*.75, z+h*.8), (0, z+h)], 6, rng.random())


def upper_floor():
    """U-shaped floor round the court with three hipped roofs in one."""
    plan = [(-30, 13), (28, 13), (28, 40.7), (13.2, 40.7), (13.2, 24.3), (-15.4, 24.3), (-15.4, 39.4), (-30, 39.4)]
    solid(wall, 'cfd6cc', plan, ROOF, TOP)
    for i in range(len(plan)):
        bay = Bay(plan[i], plan[(i+1) % len(plan)])
        if i in (0, 1, 7):
            windows(bay, metal, metal, glow, rng, 1, bay.width-1, ROOF+.5, ROOF+2.7, 2.6, TINTS, .35, flat=True)
        else:
            for k in range(int(bay.width//6)):
                windows(bay, metal, metal, glow, rng, 1.6+6*k, 4.6+6*k, ROOF+1, ROOF+2.6, 1.5, TINTS, .3, flat=True)
        bay.ledge(wall, GREEN, -.8, bay.width+1.6, TOP-.25, TOP+.1, .85)
    for box in ((-30.6, 28.6, 12.4, 25), (-30.6, -14.8, 12.4, 40), (12.6, 28.6, 12.4, 41.3)):
        hip(*box, TOP+.08)
    # Small gables over the outer walls.
    for x, y, s in ((28.6, 19, 1), (28.6, 33, 1), (-30.6, 18, -1), (-30.6, 32, -1)):
        a, b, c, d = (x, y-2*s, TOP+.1), (x, y+2*s, TOP+.1), (x, y, TOP+1.7), (x-4*s, y, TOP+1.7)
        wall.face('c9cdc0', [a, b, c])
        wall.face(TAN, [b, d, c])
        wall.face(shade(TAN, .9), [a, c, d])
    # Green coated gutter walk between the upper floor and the parapet.
    for x, y, ww, d in ((-31.1, 26, 2, 30), (29.1, 27, 2, 31)):
        wall.box(GREEN, x, y, ww, d, ROOF, ROOF+.06)
    # Plant in the north court edge.
    for k in range(6):
        wall.box('c2c7c5', -9+4*k, 25.6, 2.2, 1.2, ROOF, ROOF+1.3)
        metal.box('6b767a', -9+4*k, 25.6, 1.5, .8, ROOF+1.3, ROOF+1.4)


def garden():
    """Roof garden over the south half: terrace, canopies, paths and trees."""
    soil = [(-22.8, -13), (-16.5, -34), (-15.2, -44.8), (28.6, -44.8), (28.6, -16), (5, -10)]
    solid(wall, '6f6a4a', soil, ROOF, ROOF+.35)
    for x, y, w, d, c in ((-23, 3, 13, 15, 'b7b2a4'), (19, 1, 19, 13, 'bdb7a8'), (7, -29, 3, 28, 'b0a68f'), (-3, -21, 18, 2.4, 'b0a68f'),
                          (20, -33, 14, 2.2, 'b0a68f')):
        wall.box(c, x, y, w, d, ROOF, ROOF+.4)
    # Glass roof over the light well, on thin posts.
    x0, x1, y0, y1, z = -5, 5, -5.2, 9.2, ROOF+3
    for x in (x0, 0, x1):
        for y in (y0, 2, y1):
            if x or y != 2:
                metal.box('8b979b', x, y, .16, .16, ROOF, z)
    sheet(metal, '5f7f8c', '8fa9b2', [(x0, y0, z), (x1, y0, z), (x1, y1, z+.3), (x0, y1, z+.3)])
    for k in range(6):
        t = k/5
        beam(metal, 'c3cccd', (x0+10*t, y0, z+.04), (x0+10*t, y1, z+.34), .09, .1)
        beam(metal, 'c3cccd', (x0, y0+14.4*t, z+.04+.3*t), (x1, y0+14.4*t, z+.04+.3*t), .09, .1)
    # White tent and blue awning on the terrace.
    for box, c in (((6.2, 16, -6.4, .8), 'eceae3'), ((19.2, 30, 3, 8.6), '4f77b0')):
        a, b, c0, d = box
        for x in (a+.2, b-.2):
            for y in (c0+.2, d-.2):
                metal.box('9aa4a6', x, y, .12, .12, ROOF, ROOF+2.4)
        m = (c0+d)/2
        sheet(wall, c, shade(c, .7), [(a, c0, ROOF+2.4), (b, c0, ROOF+2.4), (b, m, ROOF+3.1), (a, m, ROOF+3.1)])
        sheet(wall, shade(c, .93), shade(c, .7), [(a, m, ROOF+3.1), (b, m, ROOF+3.1), (b, d, ROOF+2.4), (a, d, ROOF+2.4)])
    # Red framed arbour and a pale roofed shelter among the trees.
    for k in range(5):
        wall.box('b3615a', 19.6+2*k, -14, .16, 6.4, ROOF+2.5, ROOF+2.66)
        wall.box('b3615a', 23.6, -17+1.5*k, 8.4, .12, ROOF+2.66, ROOF+2.78)
    for x in (19.6, 27.6):
        for y in (-17, -11):
            wall.box('b3615a', x, y, .16, .16, ROOF, ROOF+2.5)
    for y in (-24.4, -27.2):
        wall.box('ddd9cf', 1.5, y, 9, 1.6, ROOF+2.5, ROOF+2.65)
    for x in (-2.5, 5.5):
        for y in (-23.9, -27.7):
            wall.box('8a7a63', x, y, .14, .14, ROOF, ROOF+2.5)
    for x, y in ((14, -31), (24, -31), (-6, -19), (11, -20)):
        bench(wall, x, y, 2, .6, ROOF+.42)
    spots = [(-19, -16), (-17.5, -22), (-15.5, -28), (-14, -34), (-12.5, -40), (-10, -43), (-3, -43), (4, -43), (11, -43), (18, -43), (25, -43),
             (-11, -26), (-7, -33), (-1, -36), (12, -37), (17, -26), (21, -38), (26, -37), (13, -25), (26, -24), (-8, -14), (2, -15), (12, -15), (-13, -18)]
    for x, y in spots:
        tree(x+rng.uniform(-.6, .6), y+rng.uniform(-.5, .5), ROOF+.3, rng.uniform(2.6, 5), rng.uniform(1.2, 2.1))
    # Clipped hedge behind the parapet toward the road and the square.
    for a, b in (((-20.2, -45.2), (28, -45.2)), ((-22, -36), (-28, -16))):
        for k in range(8):
            x, y = a[0]+(b[0]-a[0])*(k+.5)/8, a[1]+(b[1]-a[1])*(k+.5)/8
            wall.box('5f7a4a' if k % 2 else '6b8450', x, y, (5.6 if a[1] == b[1] else 1.3), (1.1 if a[1] == b[1] else 2.4), ROOF+.3, ROOF+1.35+.25*(k % 3))


def lane():
    """Lit market lane between two rows of stalls."""
    y0, y1 = -46.4, 26.7
    L = y1-y0
    wall.face('8f9594', [(-LANE, y0, .02), (LANE, y0, .02), (LANE, y1, .02), (-LANE, y1, .02)])
    wall.face('6f7a7c', [(-.35, y0, .035), (.35, y0, .035), (.35, y1, .035), (-.35, y1, .035)])
    ends = [y0]+[y for well in WELLS for y in well]+[y1]
    parts = [(-LANE, -3.2, y0, y1), (3.2, LANE, y0, y1)]+[(-3.2, 3.2, a, b) for a, b in zip(ends[::2], ends[1::2])]
    for a, b, c, d in parts:
        wall.face('cfd2cf', [(a, d, 4.6), (b, d, 4.6), (b, c, 4.6), (a, c, 4.6)])
    for a, b in WELLS:
        plan = [(-3.2, a), (-3.2, b), (3.2, b), (3.2, a)]
        for i in range(4):
            bay = Bay(plan[i], plan[(i+1) % 4])
            bay.panel(wall, 'e3e5e1', 0, bay.width, 4.6, ROOF+1.1)
            bay.panel(metal, '6a93a0', .4, bay.width-.8, 6.6, 9.4, .02)
            for k in range(1, int(bay.width//2)):
                bay.panel(wall, 'c9cecb', bay.width*k/int(bay.width//2)-.05, .1, 6.6, 9.4, .04)
            out = Bay(plan[(i+1) % 4], plan[i])
            out.panel(wall, PANEL, 0, out.width, ROOF, ROOF+1.1, .2)
            wall.face('eef0ee', [out.at(-.2, ROOF+1.1, .2), out.at(out.width+.2, ROOF+1.1, .2), out.at(out.width, ROOF+1.1), out.at(0, ROOF+1.1)])
    for bay in (Bay((-LANE, y1), (-LANE, y0)), Bay((LANE, y0), (LANE, y1))):
        # These walls look into the lane.
        bay = Bay(bay.at(L, 0)[:2], bay.at(0, 0)[:2])
        for lo, hi in ((0, 1), (1, 2.62), (3.45, 4.6)):
            bay.panel(wall, 'b9bfbd', 0, L, lo, hi)
        n = 17
        w = L/n
        for k in range(n):
            u = k*w
            bay.ledge(wall, 'dfe2df', u, .22, 0, 4.6, .2)
            bay.panel(wall, rng.choice(['3e748c', '8a4f3f', '4f7a6c', 'b08a45', '6b6f86']), u+.3, w-.4, 2.75, 3.5, .5)
            bay.panel(glow, 'ffedca', u+.3, w-.4, 2.6, 2.74, .5)
            q = [bay.at(u+.3, 3.5, .5), bay.at(u+w-.1, 3.5, .5), bay.at(u+w-.1, 3.5, 0), bay.at(u+.3, 3.5, 0)]
            wall.face('9fa5a3', q)
            # Sloping trays of ice with rows of fish, in front of a tank.
            bay.panel(wall, '6b8791', u+.4, w-.6, 0, .75, .9)
            for v, turn in ((u+.4, 0), (u+w-.2, 1)):
                side = [bay.at(v, 0, .15), bay.at(v, 0, .9), bay.at(v, .75, .9), bay.at(v, 1.1, .15)]
                wall.face('5d7882', side[::-1] if turn else side)
            for t in range(3):
                v = u+.4+t*(w-.6)/3
                p = [bay.at(v+.03, .75, .9), bay.at(v+(w-.6)/3-.03, .75, .9), bay.at(v+(w-.6)/3-.03, 1.1, .15), bay.at(v+.03, 1.1, .15)]
                wall.face(rng.choice(['dfe7e9', 'cfdadd']), p)
                c = rng.choice(FISH)
                for s in range(2):
                    f = [bay.at(v+a, .75+b*.35/.75+.02, .9-b) for a, b in ((.12, .12+s*.33), ((w-.6)/3-.12, .12+s*.33), ((w-.6)/3-.12, .34+s*.33), (.12, .34+s*.33))]
                    wall.face(shade(c, rng.uniform(.85, 1.1)), f)
    for k in range(12):
        for x in (-3.6, 3.6):
            glow.box('fff0cf', x, y0+3+k*(L-6)/11, .16, 3.2, 4.42, 4.5)
    # Low steps at both mouths and a sign band above them.
    for k in range(5):
        wall.box(shade('b6b8b4', 1-.03*k), 0, y0-.3-.35*k, 2*LANE, .6+.7*k-.35*k*2+.35, -3, -.01-k*.17)
        wall.box(shade('b6b8b4', 1-.03*k), 0, y1+.3+.35*k, 2*LANE, .95, -3, -.01-k*.17)
    south, north = Bay((-LANE, y0), (LANE, y0)), Bay((LANE, y1), (-LANE, y1))
    for bay in (south, north):
        sign(glow, 'f4f3ea', bay, LANE-sign_width(.62, '소래포구종합어시장')/2, 4.75, .62, '소래포구종합어시장', .2)
        q = [bay.at(-.6, 4.35, 2.6), bay.at(2*LANE+.6, 4.35, 2.6), bay.at(2*LANE+.6, 4.6, .02), bay.at(-.6, 4.6, .02)]
        sheet(metal, '9fb5bc', 'd9ddda', q)


if __name__ == '__main__':
    start()
    rng = Random(2011)
    wall = Finish('Panels, stalls and planting', .76, 0)
    metal = Finish('Glass, tanks and fins', .4, .22)
    glow = Finish('Market light glow', .4, .05, (.8, .6, .35))
    storeys()
    road_front()
    upper_floor()
    garden()
    lane()
    for m in (wall, metal, glow):
        m.build()
    export('incheon-soraepogu-market.glb')
