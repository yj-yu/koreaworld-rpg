"""Aqua Planet Ilsan, Goyang. Metres, +X east, Blender +Y north.

Run node scripts/regional-landmarks/build-bespoke.mjs goyang-aquaplanet.
A 2014 report describes a cruise ship: a streamlined hull, a curtain wall
like rolling waves and an outdoor deck on the second floor. The curved
outline comes from the map. The open leaf shaped roof frame with its six
openings and the terraces below follow a satellite picture. Heights, bands
and doors are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/goyang-aquaplanet.glb'
# Map outline from the bow in the southwest, counterclockwise, centred.
HULL = [(-60.9, -46), (-57.6, -45.9), (-29.8, -37.8), (-8.5, -32), (-.2, -28.3), (12.9, -21.6),
        (26.8, -12.4), (39.9, -.7), (55.2, 20.2), (60.3, 27.3), (62.2, 33.4), (61.5, 38.2),
        (57.3, 41.6), (48.9, 45.2), (42, 46.2), (31.5, 46.6), (17.4, 45.7), (.3, 41.3),
        (-17.3, 32.8), (-30.7, 22.6), (-41.6, 9.3), (-49.2, -2.3), (-57.7, -21), (-60.6, -31.3), (-62.7, -39.4)]
N = 104
BASE, DECK, EAVE = -4, 5.4, 17.4
WHITE, COOL, SHADE = 'eceeed', 'c3cacd', '7c878d'
NAVY, SEA = '27485f', '4e86a3'


def smooth(plan, count):
    """Even stations along a rounded copy of the outline, with normals."""
    for _ in range(3):
        plan = [((3*a[0]+b[0])/4, (3*a[1]+b[1])/4) if k == 0 else ((a[0]+3*b[0])/4, (a[1]+3*b[1])/4)
                for a, b in zip(plan, plan[1:]+plan[:1]) for k in (0, 1)]
    run = [0]
    for a, b in zip(plan, plan[1:]+plan[:1]):
        run.append(run[-1]+hypot(b[0]-a[0], b[1]-a[1]))
    pts, j = [], 0
    for i in range(count):
        s = run[-1]*i/count
        while run[j+1] < s:
            j += 1
        t = (s-run[j])/(run[j+1]-run[j])
        a, b = plan[j], plan[(j+1) % len(plan)]
        pts.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
    normals = []
    for i in range(count):
        (ax, ay), (bx, by) = pts[i-2], pts[(i+2) % count]
        d = hypot(bx-ax, by-ay)
        normals.append(((by-ay)/d, (ax-bx)/d))
    return pts, normals


PTS, NORMALS = smooth(HULL, N)


def along(i):
    """0 at the stern in the northeast, 1 at the bow in the southwest."""
    x, y = PTS[i % N]
    return max(0, min(1, .5-(x*.8+y*.6)/145))


def south(i):
    """Share of the wide deck: the long side towards the street."""
    return max(0, min(1, (NORMALS[i % N][1]*-1+.25)/.9)) * (1-along(i)**5)


def body(i):
    return .8 + 7.6*south(i)


def at(i, inset, h):
    (x, y), (u, v) = PTS[i % N], NORMALS[i % N]
    return x-u*inset, y-v*inset, h


def strip(mat, color, low, high):
    """Quad ring. low and high map a station to (inset, height)."""
    for i in range(N):
        mat.face(color(i) if callable(color) else color,
                 [at(i, *low(i)), at(i+1, *low(i+1)), at(i+1, *high(i+1)), at(i, *high(i))])


def sheer(i):
    """The eave climbs from stern to bow."""
    return EAVE + 2.4*along(i)**2


def crest(k, i):
    """Rolling belt k of four between the deck and the eave."""
    t = (k+1)/5
    s = 2*pi*i/N
    swell = 1.15*sin(5*s+k*1.15) + .5*sin(9*s-k*.8)
    return DECK+.6 + (sheer(i)-DECK-.6)*t + swell*(1 if k < 4 else 0)


def flare(i, h):
    """The wall leans out as it rises, most at the bow."""
    t = (h-DECK)/(sheer(i)-DECK)
    return body(i) - (.4+1.1*along(i))*t + 1.2*along(i)


def ground_floor():
    wall = lambda i: 3.1+1.2*south(i)
    strip(stone, '59636a', lambda i: (wall(i)-.35, BASE), lambda i: (wall(i)-.35, .35))
    strip(stone, '7a858b', lambda i: (wall(i)-.35, .35), lambda i: (wall(i), .35))
    rng = Random(41)
    street = lambda i: south(i) > .55
    for i in range(N):
        w = wall(i), wall(i+1)
        quad = lambda a, b, d=0: [at(i, w[0]-d, a), at(i+1, w[1]-d, a), at(i+1, w[1]-d, b), at(i, w[0]-d, b)]
        if street(i):
            lit = rng.random() < .55
            (glow if lit else glass).face(['8fa7ad']*2+['3b5a69']*2 if lit else ['4c7387']*2+['22394a']*2, quad(.35, 4.6))
        else:
            # Panelled service side with a high window here and there.
            stone.face(['8d999f']*2+['6d797f']*2, quad(.35, 4.6))
            if i % 4 == 1:
                glass.face('2f4c5e', quad(2.6, 3.8, .04))
        stone.face('3b464d', quad(4.6, DECK-.35))
        a, b = at(i, w[0]-.12, 0)[:2], at(i, w[0], 0)[:2]
        if i % 2 == 0:
            post = Bay(a, at(i+1, w[1]-.12, 0)[:2])
            post.ledge(stone, COOL, 0, .13, .35, 4.6, .1)
    # Round columns carry the deck edge on the street side.
    for i in range(0, N, 3):
        if street(i):
            x, y, _ = at(i, 1.5, 0)
            solid(stone, 'd3d8d9', [(x+.34*cos(k*pi/4), y+.34*sin(k*pi/4)) for k in range(8)], BASE, DECK-.35)


def deck():
    strip(stone, ['626d73']*2+['8b979c']*2, lambda i: (4.5, DECK-.35), lambda i: (.12, DECK-.35))
    strip(stone, [COOL]*2+[WHITE]*2, lambda i: (.12, DECK-.35), lambda i: (-.25, DECK+.5))
    strip(stone, WHITE, lambda i: (-.25, DECK+.5), lambda i: (.1, DECK+.5))
    # Teak boards in two tones, laid along the hull.
    rng = Random(7)
    tones = [rng.choice(['a08468', '94795e', 'aa8f73', '8d745b']) for _ in range(N)]
    for lane in range(3):
        strip(stone, lambda i, n=lane: tones[(i*7+n*31) % N],
              lambda i, n=lane: (.1+(body(i)+1.3)*n/3, DECK+.02), lambda i, n=lane: (.1+(body(i)+1.3)*(n+1)/3, DECK+.02))
    # Ship rail: glass below three thin bars.
    for i in range(N):
        if south(i) < .12:
            continue
        p = lambda k, h: at(i+k, .22, h)
        for bar in (.98, 1.3, 1.62):
            stone.face('dfe3e4', [p(0, DECK+bar-.05), p(1, DECK+bar-.05), p(1, DECK+bar), p(0, DECK+bar)])
            stone.face('9fa9ad', [p(1, DECK+bar-.05), p(0, DECK+bar-.05), p(0, DECK+bar), p(1, DECK+bar)])
        x, y, _ = p(0, 0)
        solid(stone, WHITE, rect(x, y, .09, .09), DECK+.4, DECK+1.66)
        if i % 3 == 0:
            glow.face('e8d8b0', [at(i, .1, DECK+.55), at(i+1, .1, DECK+.55), at(i+1, .1, DECK+.63), at(i, .1, DECK+.63)])


def curtain_wall():
    rng = Random(2014)
    tints = [SEA, '447890', '5a93ad', '3c6d88', '6a9db3']
    edges = [lambda i: DECK+.02] + [lambda i, k=k: crest(k, i) for k in range(4)] + [lambda i: sheer(i)-.9]
    # Glass between the rolling belts. Deep blue at the foot, sky at the top.
    for k in range(6-1):
        lo, hi = edges[k], edges[k+1]
        for i in range(N):
            a, b, c, d = lo(i), lo(i+1), hi(i+1), hi(i)
            quad = [at(i, flare(i, a), a), at(i+1, flare(i+1, b), b), at(i+1, flare(i+1, c), c), at(i, flare(i, d), d)]
            lit = rng.random() < (.42 if k == 0 and south(i) > .4 else .09)
            tint = rng.choice(tints)
            if k and south(i) < .05 and along(i) < .62:
                # Tank halls on the north side sit behind white panels.
                stone.face(rng.choice(['d5dadb', 'cdd4d6', 'dadedf']), quad)
            else:
                (glow if lit else glass).face([NAVY]*2+[tint]*2, quad)
    for i in range(0, N):
        # Slim standing mullions follow the lean of the glass.
        if south(i) < .05 and along(i) < .62 and i % 3:
            continue
        top = sheer(i)-.9
        a, b = at(i, flare(i, DECK)-.16, DECK), at(i, flare(i, top)-.16, top)
        a0, b0 = at(i, flare(i, DECK), DECK), at(i, flare(i, top), top)
        u, v = NORMALS[i]
        t = (-v*.045, u*.045)
        off = lambda p, s: (p[0]+t[0]*s, p[1]+t[1]*s, p[2])
        stone.face(COOL, [off(a, -1), off(a, 1), off(b, 1), off(b, -1)])
        stone.face('93a0a6', [off(a, 1), off(a0, 1), off(b0, 1), off(b, 1)])
        stone.face('93a0a6', [off(a0, -1), off(a, -1), off(b, -1), off(b0, -1)])
    # White belts stand out like foam lines. Each swells where it crests.
    for k in range(4):
        depth = lambda i, n=k: .42+.3*sin(2*pi*i*5/N+n*1.15)**2
        half = lambda i, n=k: .26+.24*sin(2*pi*i*5/N/2+n)**2
        lo = lambda i, n=k: crest(n, i)-half(i)
        hi = lambda i, n=k: crest(n, i)+half(i)
        strip(stone, [SHADE]*2+[COOL]*2, lambda i: (flare(i, lo(i)), lo(i)), lambda i: (flare(i, lo(i))-depth(i), lo(i)))
        strip(stone, WHITE, lambda i: (flare(i, lo(i))-depth(i), lo(i)), lambda i: (flare(i, hi(i))-depth(i), hi(i)))
        strip(stone, WHITE, lambda i: (flare(i, hi(i))-depth(i), hi(i)), lambda i: (flare(i, hi(i)), hi(i)))


def brim(i):
    """Outer edge of the roof visor over the street deck."""
    return -.1 + 2.6*south(i)


# Openings of the roof frame in metres from the map centre, x east, y north.
OPEN = [
    [(-3, 31.95), (0, 33.9), (35.2, 34.95), (38.25, 31.95), (36.75, 27.45), (24.75, 7.95), (21.75, 6), (18, 8.7), (0, 27.45)],
    [(-39, 4.95), (-37.5, 7.2), (-28.5, 19.2), (-18, 27.45), (-10.5, 29.7), (-6, 27.45), (2.25, 17.7), (3, 14.7), (0, 13.5), (-15, 10.2), (-36, 3.45)],
    [(-49.5, -16.05), (-48, -10.05), (-41.2, -2.55), (-15, 7.95), (3, 12), (7.8, 9.45), (15, -3.3), (14.25, -6.3), (-15, -21.3), (-27, -26.1), (-30.75, -26.1), (-46.5, -21.3)],
    [(18, -12.3), (18.75, -9.3), (30, 5.7), (39.75, 25.2), (42.75, 26.4), (44.25, 22.2), (41.25, 11.7), (33, -.3), (21, -10.8)],
    [(-21.75, -28.05), (-15, -23.55), (-1.5, -17.55), (9.75, -11.1), (12.3, -11.1), (10.5, -15.3), (4.5, -20.55), (-9, -26.55), (-18, -29.1)],
    [(-56.25, -33.3), (-55.5, -27.3), (-52.5, -24.6), (-45, -26.55), (-27, -31.05), (-27.3, -32.25), (-45, -37.05), (-52.5, -37.8)]]
YARD = 12.6


def rounded(plan, times=2):
    for _ in range(times):
        plan = [((3*a[0]+b[0])/4, (3*a[1]+b[1])/4) if k == 0 else ((a[0]+3*b[0])/4, (a[1]+3*b[1])/4)
                for a, b in zip(plan, plan[1:]+plan[:1]) for k in (0, 1)]
    return plan


def crown(x, y):
    """Top of the roof frame. It rises a little to the southwest tip."""
    return EAVE+1.1 + 2.4*max(0, min(1, .5-(x*.8+y*.6)/145))**2


def fill(mat, color, loops, height, up=True):
    """Flat or gently sloping sheet with holes."""
    pts = [p for loop in loops for p in loop]
    for t in tessellate_polygon([[Vector((*p, 0)) for p in loop] for loop in loops]):
        a, b, c = (pts[k] for k in t)
        turn = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(turn) > 1e-6:
            tri = [a, b, c] if (turn > 0) == up else [c, b, a]
            mat.face(color, [(*p, height(*p)) for p in tri])


def roof():
    lip, holes = .75, [rounded(h) for h in OPEN]
    low = lambda i: sheer(i)-.9
    edge = [at(i, brim(i)-.1, 0)[:2] for i in range(N)]
    # Soffit over the wall and a thick pale fascia around the leaf.
    strip(stone, ['8b969b']*2+['b9c1c4']*2, lambda i: (flare(i, low(i)), low(i)), lambda i: (brim(i)+.6, low(i)+.2))
    strip(stone, [SHADE]*2+[COOL]*2, lambda i: (brim(i)+.6, low(i)+.2), lambda i: (brim(i)-.1, low(i)+.65))
    ring = lambda drop, inset=0: [(*at(i, brim(i)-.1+inset, 0)[:2], crown(*edge[i])-drop) for i in range(N)]
    top, foot = ring(0), [(*edge[i], low(i)+.65) for i in range(N)]
    for i in range(N):
        k = (i+1) % N
        stone.face(['c3ccd0']*2+['e2e7e8']*2, [foot[i], foot[k], top[k], top[i]])
    fill(stone, 'b4c1c6', [edge]+holes, crown)
    fill(stone, '77838a', [edge]+holes, lambda x, y: crown(x, y)-1.5, up=False)
    # Raised kerb and deep reveal around every opening.
    for h in holes:
        if sum(a[0]*b[1]-a[1]*b[0] for a, b in zip(h, h[1:]+h[:1])) > 0:
            h = h[::-1]
        for a, b in zip(h, h[1:]+h[:1]):
            z = lambda p, d: (*p, crown(*p)+d)
            stone.face(['7f8b91']*2+['a9b5ba']*2, [z(a, -1.5), z(b, -1.5), z(b, .16), z(a, .16)])
            d = hypot(b[0]-a[0], b[1]-a[1])
            u, v = (b[1]-a[1])/d*-.35, (b[0]-a[0])/d*.35
            o, q = (a[0]+u, a[1]+v), (b[0]+u, b[1]+v)
            stone.face('dfe5e6', [z(a, .16), z(b, .16), z(q, .16), z(o, .16)])
            stone.face('93a0a6', [z(o, .16), z(q, .16), z(q, 0), z(o, 0)])
    # Joint lines of the metal sheets follow the rim.
    for inset in (2.6, 5.2):
        for i in range(N):
            if south(i) > .02 and inset > 3:
                continue
            a, b, c, d = at(i, brim(i)+inset, 0), at(i+1, brim(i+1)+inset, 0), at(i+1, brim(i+1)+inset+.09, 0), at(i, brim(i)+inset+.09, 0)
            stone.face('95a3a9', [(p[0], p[1], crown(p[0], p[1])+.02) for p in (a, b, c, d)])
    # Cove light beneath the brim.
    for i in range(N):
        if south(i) > .15 and i % 2 == 0:
            f = lambda k, d: at(i+k, brim(i+k)+.9+d, low(i+k)+.17)
            glow.face('d9e2dc', [f(0, .5), f(1, .5), f(1, .25), f(0, .25)])
    yard()


def yard():
    """Open terraces below the frame: animal yard, seating, pool roofs, rooms."""
    inner = [at(i, body(i)+1.6, 0)[:2] for i in range(N)]
    fill(stone, '59636a', [inner], lambda x, y: YARD)
    for i in range(N):
        a, b = inner[i], inner[(i+1) % N]
        stone.face(['868f94']*2+['a7afb2']*2, [(*b, YARD), (*a, YARD), (*a, crown(*a)-1.4), (*b, crown(*b)-1.4)])
        if i % 2 == 0:
            w = Bay(b, a)
            (glow if i % 6 == 0 else glass).face(['3a5768']*2+['58819a']*2, [w.at(.3, YARD+.4, .05), w.at(w.width-.2, YARD+.4, .05), w.at(w.width-.2, YARD+3.6, .05), w.at(.3, YARD+3.6, .05)])
    # Sandy yard in the large opening, split by paths and low walls.
    sand = [(-40, -3), (-15, 6.6), (2.5, 10.4), (7, 8), (12.8, -2.2), (-10, -17.5), (-16, -12.5), (-24, -9.5), (-36, -8.6)]
    fill(stone, 'b49468', [rounded(sand, 1)], lambda x, y: YARD+.25)
    for plan, tone in [([(-34, -4.4), (-20, .6), (-21, -4.6), (-30, -6.8)], 'c5a97c'), ([(-11.4, .6), (-1.4, 3.6), (1.6, -6), (-9.4, -10.6)], 'a78558'),
                       ([(3, 6.6), (6.4, 6.4), (9.4, 1.2), (4.6, -1.6), (1.6, 3)], 'bfa072')]:
        fill(stone, tone, [plan], lambda x, y: YARD+.3)
        for a, b in zip(plan, plan[1:]+plan[:1]):
            rail(a, b, YARD+.3, .7, 'cfc6b4')
    rng = Random(9)
    for _ in range(9):
        x, y, q = rng.uniform(-9, 0), rng.uniform(-6, 2), rng.uniform(.5, 1.1)
        solid(stone, rng.choice(['8d7a60', '7c8a5a', '9b8a70']), [(x+q*cos(k*pi/3), y+q*sin(k*pi/3)) for k in range(6)], YARD+.3, YARD+.5+q)
    # Curved white wall and the glazed pool roofs beside the yard.
    arc = [(-38+27*t, -9.4-9*t*t-1.2*sin(pi*t)*-1) for t in [k/12 for k in range(13)]]
    for a, b in zip(arc, arc[1:]):
        rail(a, b, YARD, 1.9, 'dde1e0', .35)
    pane(glass, (-41, -13), (11, 7), -.32, YARD+.9, 6)
    pane(glass, (-28.5, -17.5), (10, 5), -.32, YARD+.7, 5)
    pane(glass, (-13, 20.6), (17, 5.4), .2, YARD+2.6, 8)
    pane(glass, (9.5, 26.5), (9, 7), .5, YARD+2.4, 5)
    box((-31, 12.4), (6.5, 6), .7, YARD, YARD+2.8, 'b9b5a8')
    box((12.4, -3.4), (4.4, 3), .55, YARD, YARD+3.1, 'eceeed')
    box((22, 17), (6, 5), -.5, YARD, YARD+2.4, '4a545b')
    box((-51.5, -31.5), (4.5, 3.4), .8, YARD, YARD+2.6, 'd8dad6')
    # White ramp and the steps in the northern opening.
    c, s = cos(-1.03), sin(-1.03)
    turn = lambda x, y, u, v: (x+u*c-v*s, y+u*s+v*c)
    ramp = [turn(31, 24.5, u, v) for u, v in ((-8.5, -2.4), (8.5, -2.4), (8.5, 2.4), (-8.5, 2.4))]
    stone.face('c6cdce', [(*p, YARD+h) for p, h in zip(ramp, (3.4, .3, .3, 3.4))])
    for k in range(8):
        box((26.5-.55*k*s*-1, 9.5+.55*k*c*-1), (5, .6), .9, YARD, YARD+.3+.22*k, 'a9b0b0')
    # Slender columns carry the frame where the ribs meet.
    for x, y in [(8, 15), (20.5, .5), (-3.2, 23), (-41, -1), (-50.5, -23.4), (42, 31)]:
        solid(stone, 'dfe4e5', [(x+.3*cos(k*pi/4), y+.3*sin(k*pi/4)) for k in range(8)], YARD, crown(x, y)-1.45)


def rail(a, b, z, h, tone, t=.18):
    d = hypot(b[0]-a[0], b[1]-a[1])
    u, v = -(b[1]-a[1])/d*t/2, (b[0]-a[0])/d*t/2
    solid(stone, tone, [(a[0]-u, a[1]-v), (b[0]-u, b[1]-v), (b[0]+u, b[1]+v), (a[0]+u, a[1]+v)], z, z+h)


def box(c, size, turn, lo, hi, tone):
    solid(stone, tone, [(c[0]+x*cos(turn)-y*sin(turn), c[1]+x*sin(turn)+y*cos(turn)) for x, y in rect(0, 0, *size)], lo, hi)


def pane(mat, c, size, turn, z, n):
    """Glazed roof light with pale bars on a low kerb."""
    box(c, size, turn, YARD, z, '9aa5aa')
    at_ = lambda x, y, h: (c[0]+x*cos(turn)-y*sin(turn), c[1]+x*sin(turn)+y*cos(turn), h)
    w, d = size[0]/2-.25, size[1]/2-.25
    mat.face(['3d6176', '3d6176', '6b98ad', '6b98ad'], [at_(-w, -d, z+.03), at_(w, -d, z+.03), at_(w, d, z+.03), at_(-w, d, z+.03)])
    for k in range(1, n):
        x = -w+2*w*k/n
        stone.face('dfe4e5', [at_(x-.07, -d, z+.05), at_(x+.07, -d, z+.05), at_(x+.07, d, z+.05), at_(x-.07, d, z+.05)])


def entrance():
    """Street door: a wide glazed portal, steps and a thin white hood."""
    i = min(range(N), key=lambda k: hypot(PTS[k][0]-8, PTS[k][1]+24))
    a, b = at(i-3, 4.1, 0)[:2], at(i+3, 4.1, 0)[:2]
    bay = Bay(a, b)
    w = bay.width
    bay.ledge(stone, 'a4abad', -1, w+2, BASE, .12, 6.4)
    bay.ledge(stone, WHITE, -1.2, .8, .1, 4.7, 1.4)
    bay.ledge(stone, WHITE, w+.4, .8, .1, 4.7, 1.4)
    bay.ledge(stone, WHITE, -1.2, w+2.4, 3.95, 4.72, 1.4)
    n = 8
    for k in range(n):
        x = w*k/n
        glow.face(['b9b9a4']*2+['6d8a93']*2, [bay.at(x, .14, .75), bay.at(x+w/n, .14, .75), bay.at(x+w/n, 3.95, .75), bay.at(x, 3.95, .75)])
        bay.ledge(stone, '55626a', x-.04, .09, .14, 3.95, .86)
        if 1 < k < 6:
            bay.ledge(stone, 'dfe3e4', x+(w/n-.22 if k % 2 == 0 else .14), .06, .95, 1.75, .92)
    bay.ledge(stone, '55626a', 0, w, 2.55, 2.66, .85)
    # The visor passes over the deck and marks the door from the street.
    front = bay.at(-2.5, 0, 5.4), bay.at(w+2.5, 0, 5.4)
    hood = Bay(front[0][:2], front[1][:2])
    hood.ledge(stone, WHITE, 0, hood.width, 4.75, 5.12, 2.6)
    hood.panel(glow, 'dfe7e2', .4, hood.width-.8, 4.84, 4.98, 2.63)
    for x in (.5, hood.width-.5):
        p = hood.at(x, 0, 2)
        solid(stone, 'd3d8d9', rect(p[0], p[1], .22, .22), BASE, 4.8)


def build():
    global stone, glass, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('White aluminium hull and deck', .52, .08)
    glass = Finish('Sea blue curtain wall', .24, .25)
    glow = Finish('Hall glow and cove light', .35, .1, (.42, .4, .32))
    ground_floor()
    deck()
    curtain_wall()
    roof()
    entrance()
    for finish in (stone, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
