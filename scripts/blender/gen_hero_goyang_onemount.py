"""Onemount, Goyang: faceted hall, white disc, roof top water park and malls.

Metres, plan points are (x, z), x east and z south, ground at 0. Plans, roof
shapes and roof colours follow aerial views. The slide towers, pools, timber
bridge and red paving of the roof deck follow public tourism photographs taken
on the deck. All heights, street walls, windows and lighting are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_hwaseong_city_hall import oval, pane

SAND, STONE, PALE, WHITE, SHADE, JOINT = 'cdbfa4', 'b3a994', 'd8d5cc', 'e9e9e5', 'bfbfba', '9da2a3'
MOSS, BROWN, TILE, GREY, STEEL, DARK = '7d7c69', '6b4f3e', 'b5714b', '9a9b96', '8b9496', '39444a'
PAVE, POOL, SHALLOW, ROCK, WOOD, GRASS = 'a8685a', '3f8fbf', '7db9d2', 'c9b48c', '6f5139', '5d8a52'
RED, YELLOW, BLUE = 'b8393a', 'd9ac3c', '35569c'
BASE, RIDGE, EAVE, DECK, MALL, DISC = -7, 36, 26.5, 17, 16, 27.5


def face(k, color, pts, out=None, mat=None):
    """Polygon given as (x, z, height). It looks up, or away from the point out."""
    p = [(x, -z, h) for x, z, h in pts]
    n = [0, 0, 0]
    for a, b in zip(p, p[1:]+p[:1]):
        for i in range(3):
            n[i] += a[(i+1) % 3]*b[(i+2) % 3]-a[(i+2) % 3]*b[(i+1) % 3]
    m = [sum(q[i] for q in p)/len(p) for i in range(3)]
    side = n[2] if out is None else sum(n[i]*(m[i]-(out[0], -out[1], out[2])[i]) for i in range(3))
    (mat or k.s).face(color, p if side > 0 else p[::-1])


def mix(a, b, t):
    return tuple(p+(q-p)*t for p, q in zip(a, b))


def shops(k, pts, hi, tone, roof, floors=3, mod=8.5, skip=(), lit=.3, rail=True):
    """Street block: tall shop windows, then window bands between piers."""
    faces = k.mass(k.s, tone, pts, BASE, hi)
    ring = [(x, z, hi+.03) for x, z in pts]
    face(k, roof, ring)
    rise = hi/floors
    for e, b in enumerate(faces):
        n = max(1, round(b.width/mod))
        du = b.width/n
        b.panel(k.s, STONE, 0, b.width, BASE, .5, .05)
        if rail:
            b.ledge(k.s, PALE, 0, b.width, hi-.5, hi+1, .3)
        if b.width < 3 or e in skip:
            b.panel(k.s, tone, 0, b.width, .5, hi, .05)
            continue
        for f in range(floors):
            lo = f*rise
            foot, head = lo+(.5 if f == 0 else 1.1), lo+rise-.9
            for i in range(n):
                blind = f and k.rng.random() < .22
                if blind:
                    b.panel(k.s, k.rng.choice([PALE, 'a98d70', '8f8a80', SAND]), i*du, du, foot, head, .05)
                else:
                    m = 2 if f == 0 else 1
                    for j in range(m):
                        pane(k, b, (i+j/m)*du, du/m, foot, head, .05, .55 if f == 0 else lit)
                    b.panel(k.s, JOINT, (i+.5)*du-.05, .1, foot, head, .09)
            b.panel(k.s, tone, 0, b.width, head, min(lo+rise+1.1, hi), .07)
            if f == 0:
                b.ledge(k.s, 'a89a80', 0, b.width, head, head+.3, .9)
        for i in range(n+1):
            b.panel(k.s, tone, min(max(i*du-.4, 0), b.width-.8), .8, .5, hi-.4, .14)
    return faces


def hall(k):
    """Hall with a high tilted roof, a ribbed glass slope and a folded front."""
    a, b, c, d = (26.3, -159.8), (53.4, -160.9), (108.2, -129.4), (103.2, -101.3)
    e, f, g, r = (77.2, -78.1), (68.5, -79.6), (18.7, -133.8), (39.3, -134.9)
    mid = (62, -118, 10)
    lift = lambda p, h: (*p, h)
    roof = [lift(p, RIDGE) for p in (b, c, d, e, r)]
    face(k, MOSS, roof)
    # Street walls in panels, with a tall glazed foot.
    heights = {a: EAVE, b: RIDGE, c: RIDGE, d: RIDGE, e: RIDGE, f: EAVE, g: EAVE}
    ring = [a, b, c, d, e, f, g]
    for p, q in zip(ring, ring[1:]+ring[:1]):
        length = hypot(q[0]-p[0], q[1]-p[1])
        n = max(1, round(length/7.5))
        for i in range(n):
            s, t = mix(p, q, i/n), mix(p, q, (i+1)/n)
            h0, h1 = heights[p]+(heights[q]-heights[p])*i/n, heights[p]+(heights[q]-heights[p])*(i+1)/n
            tone = k.rng.choice(['aeb2b1', 'b4b7b5', 'a7acab'])
            face(k, STONE, [(*s, BASE), (*t, BASE), (*t, .6), (*s, .6)], mid)
            face(k, tone, [(*s, 9), (*t, 9), (*t, h1), (*s, h0)], mid)
            u, v = mix(s, t, .5), t
            for x0, x1 in ((s, u), (u, v)):
                on = k.rng.random() < .4
                face(k, '9a9b8b' if on else '4a656f', [(*x0, .6), (*x1, .6), (*x1, 9), (*x0, 9)], mid, k.l if on else k.g)
            out = Out(s, t, mid)
            for h in (4.8, 9):
                out.panel(k.s, WHITE, 0, out.width, h, h+.25, .12)
            for h in (15, 21):
                out.panel(k.s, JOINT, 0, out.width, h, h+.1, .03)
            out.panel(k.s, 'c9cccb', -.12, .24, .6, min(h0, h1), .16)
        w = Out(p, q, mid)
        if heights[p] == heights[q]:
            w.ledge(k.s, WHITE, 0, w.width, heights[p]-.6, heights[p]+.35, .35)
    # Upright strip windows of the long street side.
    w = Out(b, c, mid)
    for i in range(9):
        pane(k, w, 4+i*6.6, 2.2, 11, 32-i*.9, .05, .3)
        for u in (3.86, 6.2):
            w.panel(k.s, WHITE, u+i*6.6, .14, 11, 32-i*.9, .1)
    # Glass slope with white ribs toward the disc.
    n = 14
    for i in range(n):
        p0, p1, q0, q1 = mix(g, f, i/n), mix(g, f, (i+1)/n), mix(r, e, i/n), mix(r, e, (i+1)/n)
        lit = k.rng.random() < .3
        face(k, 'c3cccb' if not lit else 'cfcfc2', [(*p0, EAVE), (*p1, EAVE), (*q1, RIDGE), (*q0, RIDGE)], None, k.l if lit else k.g)
        o = mix(p0, p1, .09)
        s = mix(q0, q1, .09)
        face(k, WHITE, [(*p0, EAVE+.2), (*o, EAVE+.2), (*s, RIDGE+.2), (*q0, RIDGE+.2)])
        face(k, DARK, [(*o, EAVE+.06), (*mix(p0, p1, .16), EAVE+.06), (*mix(q0, q1, .16), RIDGE+.06), (*s, RIDGE+.06)])
    face(k, 'aeb2b1', [(*f, EAVE), (*e, RIDGE), (*e, EAVE)], mid)
    # Folded front toward the crossing, with a dark media panel.
    face(k, '8e9a9b', [(*a, EAVE), (*b, RIDGE), (*r, RIDGE), (*g, EAVE)])
    quad = lambda s, t, h: (*mix(mix(a, g, s), mix(b, r, s), t), EAVE+(RIDGE-EAVE)*t+h)
    face(k, '4b4860', [quad(.22, .3, .12), quad(.72, .3, .12), quad(.72, .92, .12), quad(.22, .92, .12)])
    for i in range(1, 6):
        s = .22+i*.0833
        face(k, '65627a', [quad(s, .3, .18), quad(s+.006, .3, .18), quad(s+.006, .92, .18), quad(s, .92, .18)])
    for i in range(5):
        t = .05+i*.05
        face(k, 'c9d0d0', [quad(.02, t, .1), quad(.98, t, .1), quad(.98, t+.018, .1), quad(.02, t+.018, .1)])
    led = [(26.3, -160.8), (18.4, -134.4), (13.9, -135.9), (22.3, -161.2)]
    for w in k.mass(k.s, '6f6d7c', led, 9, 24):
        m = max(1, round(w.width/4.6))
        for i in range(m):
            for j in range(3):
                w.panel(k.g, k.rng.choice(['47435c', '504a66', '3f3f55']), i*w.width/m+.06, w.width/m-.12, 9.4+j*4.8, 14.1+j*4.8, .04)
        w.ledge(k.s, WHITE, 0, w.width, 23.7, 24.3, .2)
        w.ledge(k.s, WHITE, 0, w.width, 8.8, 9.3, .2)
    for x, z in ((24, -159.4), (21.6, -152), (19, -143.6), (16.8, -136.6)):
        k.mass(k.s, WHITE, oval(x, z, .45, .45, 10), BASE, 9)
    # Roof lights along the slope of the deck and a white edge.
    for p, q in (((73.9, -146.8), (53.4, -120.8)), ((90.2, -137), (64.2, -105.6)), ((103.4, -127), (73.9, -90.4)), ((79.4, -144), (68.5, -128)), ((84, -142), (73, -124)), ((95.6, -134.4), (83.7, -118)), ((99.6, -131.6), (88, -114.6))):
        ln = hypot(q[0]-p[0], q[1]-p[1])
        x, z = (q[1]-p[1])/ln*.95, -(q[0]-p[0])/ln*.95
        box = [(p[0]-x, p[1]-z), (q[0]-x, q[1]-z), (q[0]+x, q[1]+z), (p[0]+x, p[1]+z)]
        k.mass(k.s, SHADE, box, RIDGE, RIDGE+.7)
        face(k, '303a3f', [(*mix(v, mix(p, q, .5), .02), RIDGE+.74) for v in box], None, k.g)
        for i in range(1, 6):
            u = mix(p, q, i/6)
            face(k, STEEL, [(u[0]-x, u[1]-z, RIDGE+.8), (u[0]+x, u[1]+z, RIDGE+.8), (u[0]+x+.12, u[1]+z+.16, RIDGE+.8), (u[0]-x+.12, u[1]-z+.16, RIDGE+.8)])
    for p, q in ((b, c), (c, d), (d, e)):
        w = Out(p, q, mid)
        w.ledge(k.s, WHITE, 0, w.width, RIDGE-.3, RIDGE+.8, .2)


def Out(p, q, mid):
    """Wall between two points that faces away from the middle."""
    b = Kit.edge(p, q)
    return b if (p[0]-mid[0])*b.out.x+(-p[1]+mid[1])*b.out.y > 0 else Kit.edge(q, p)


def disc(k):
    """White disc on a glazed drum, with a leaf shaped roof light."""
    x, z, n = 40.6, -73.5, 30
    ring = lambda r, h, sq=.94: [(x+r*cos(2*pi*i/n), z+r*sq*sin(2*pi*i/n), h) for i in range(n)]
    for b in k.mass(k.s, SHADE, [(p[0], p[1]) for p in ring(14, 0)][::2], BASE, 21):
        for lo, hi in ((.5, 6.6), (7.4, 13.4), (14.2, 20.4)):
            pane(k, b, .15, b.width-.3, lo, hi, .05, .4)
        for h in (6.6, 13.4):
            b.panel(k.s, WHITE, 0, b.width, h, h+.8, .1)
        b.panel(k.s, WHITE, -.12, .24, .5, 20.6, .14)
    steps = [(13.6, 20.6, SHADE), (19.5, 22.4, 'cfd1ce'), (22.4, 24.6, WHITE), (22.9, 26.4, WHITE), (22.6, DISC, 'f2f2ef')]
    for (r0, h0, c0), (r1, h1, c1) in zip(steps, steps[1:]):
        p, q = ring(r0, h0), ring(r1, h1)
        for i in range(n):
            j = (i+1) % n
            face(k, c1, [p[i], p[j], q[j], q[i]], (x, z, 40 if r1 > r0 and r1 < 22.6 else 26))
    tops = [(22.6, DISC), (21.2, DISC), (21.2, DISC-.5), (14, DISC+1.1), (5, DISC+1.9)]
    for (r0, h0), (r1, h1) in zip(tops, tops[1:]):
        p, q = ring(r0, h0), ring(r1, h1)
        for i in range(n):
            j = (i+1) % n
            face(k, 'f0f0ec' if r0 != r1 else SHADE, [p[i], p[j], q[j], q[i]], (x, z, 0) if r0 != r1 else (x+40*cos(2*pi*i/n), z+40*sin(2*pi*i/n), DISC))
    face(k, 'f4f4f1', ring(5, DISC+1.9))
    for i in range(0, n, 3):
        p, q = ring(22.2, DISC)[i], ring(22.2, DISC)[(i+3) % n]
        Out(p[:2], q[:2], (x, z)).panel(k.s, 'c7cbca', 0, 13.4, DISC+.75, DISC+.85, 0)
        k.mass(k.s, 'c7cbca', [(p[0]-.05, p[1]-.05), (p[0]+.05, p[1]-.05), (p[0]+.05, p[1]+.05), (p[0]-.05, p[1]+.05)], DISC, DISC+.8)
    leaf = [(25.5, -69.2), (30, -73), (38, -76.4), (46, -78.9), (52, -79.2), (56, -76.8), (56.4, -73), (54, -69.8), (49, -68.4), (38, -67.9), (29, -67.8)]
    k.mass(k.s, 'dfe3e2', leaf, DISC-.2, DISC+2.15)
    inner = [mix(p, (42, -73), .06) for p in leaf]
    face(k, '6b8488', [(*p, DISC+2.2) for p in inner], None, k.g)
    for i in range(9):
        u = 29.5+i*3
        k.mass(k.s, WHITE, [(u, -68.2), (u+.35, -68.2), (u+1.0, -73-min(i, 6)*.95), (u+.65, -73-min(i, 6)*.95)], DISC+2.15, DISC+2.45)


def west_base(k):
    """Brown roofed blocks along the road below the disc."""
    shops(k, [(24.1, -127.3), (39.3, -107.8), (30.6, -92.6), (19.8, -92.2), (.3, -101.3), (5.7, -115.4)], 18.5, SAND, BROWN, 3)
    shops(k, [(-5.2, -90.4), (15, -78.5), (14.3, -68.8), (-6.2, -53.6), (-19.7, -65.9)], 18.5, SAND, BROWN, 3)
    shops(k, [(2.4, -100.2), (19.8, -91.5), (11.1, -77), (-4.5, -85)], 20.5, STONE, '707a72', 3)
    for i in range(4):
        a, b = mix((3.4, -98.6), (-2.9, -86), i/3.6+.04), mix((18.6, -91), (11.4, -78.6), i/3.6+.04)
        k.mass(k.s, STEEL, [a, b, (b[0]-.3, b[1]+.5), (a[0]-.3, a[1]+.5)], 20.6, 21.3)
    # Glazed foyer between the blocks, the disc and the hall.
    foyer = [(30.6, -92.6), (39, -107), (66, -80.4), (60, -56), (24, -56), (14.6, -70), (15, -78.5)]
    shops(k, foyer, 13.5, WHITE, GREY, 3, 6, lit=.45)
    for p, q in (((24.1, -127.3), (5.7, -115.4)), ((-5.2, -90.4), (-19.7, -65.9))):
        w = Out(p, q, (20, -90))
        for i in range(5):
            w.ledge(k.s, 'a98d70', 1.5+i*w.width/5, .6, .5, 17.6, .7)


def tube(k, path, r, color, sides=4, alt=None, every=4):
    """Closed slide tube along a list of (x, z, height)."""
    rings = []
    for i, p in enumerate(path):
        a, b = path[max(i-1, 0)], path[min(i+1, len(path)-1)]
        dx, dz = b[0]-a[0], b[1]-a[1]
        n = hypot(dx, dz) or 1
        rings.append([(p[0]-dz/n*r*cos(t), p[1]+dx/n*r*cos(t), p[2]+r*sin(t)) for t in [2*pi*j/sides+.3 for j in range(sides)]])
    for i, (a, b) in enumerate(zip(rings, rings[1:])):
        m = mix(path[i], path[i+1], .5)
        for j in range(sides):
            q = (j+1) % sides
            face(k, alt if alt and (i//every) % 2 else color, [a[j], a[q], b[q], b[j]], m)


def helix(x, z, r, h0, h1, turns, start, n):
    return [(x+r*cos(start+2*pi*turns*i/n), z+r*sin(start+2*pi*turns*i/n), h0+(h1-h0)*i/n) for i in range(n+1)]


def deck(k):
    """Water park on the roof: paving, pools, rocks, slides and a bridge."""
    plan = [(88, -68.8), (104.3, -88.3), (125.9, -75.3), (117.3, -49.3), (56.6, 51.5), (24.1, 32), (54.4, -29.8), (56, -43), (80, -66)]
    shops(k, plan, DECK, SAND, PAVE, 3, 10)
    lay = lambda color, pts, h=.12, rim=None: (rim and k.mass(k.s, rim, [mix(p, (sum(q[0] for q in pts)/len(pts), sum(q[1] for q in pts)/len(pts)), -.1) for p in pts], DECK, DECK+h+.12), k.mass(k.g if color in (POOL, SHALLOW) else k.s, color, pts, DECK, DECK+h+.2))
    lay(POOL, [(80.4, -14.2), (90.4, -10.6), (99, -28), (103, -43.4), (96.4, -44), (91, -31), (82, -21.6)], .1, ROCK)
    lay(SHALLOW, [(74.6, -17.6), (81, -21), (89, -16), (90.4, -8.4), (84, -4.6), (76.4, -8)], .2, ROCK)
    lay(POOL, [(58.8, -18.6), (64.4, -17), (62, -8), (55.6, 2.4), (48.6, -2)], .1, ROCK)
    lay(SHALLOW, [(110, -71), (117.6, -70), (119, -62), (112, -59), (107.4, -64)], .1, ROCK)
    lay(ROCK, [(58, -40.4), (66, -41), (80.4, -34.1), (74, -28), (66, -27.4), (60, -20.6), (55.6, -24)], .5)
    for x, z, r, h in ((63, -35, 3.4, 3), (69.4, -33, 2.6, 2.1), (60, -27, 2.4, 2.6), (98.6, -36, 1.6, 1.8), (89.6, -24, 1.7, 1.3), (106, -53, 2, 2.4)):
        k.mass(k.s, 'bfa67c', [(x+(r+k.rng.uniform(-.5, .5))*cos(2*pi*i/7), z+(r+k.rng.uniform(-.5, .5))*sin(2*pi*i/7)) for i in range(7)], DECK, DECK+h)
        k.mass(k.s, ROCK, oval(x, z, r*.55, r*.5, 6), DECK+h, DECK+h*1.45)
    # Row of parasols, snack huts and palms.
    for x, z, c in ((72, -44, RED), (75, -40, PALE), (92, -52, BLUE), (96, -56, PALE), (68, 6, BLUE)):
        k.mass(k.s, WHITE, oval(x, z, .06, .06, 5), DECK, DECK+2.6)
        for i in range(6):
            p = [(x+1.6*cos(2*pi*j/6), z+1.6*sin(2*pi*j/6), DECK+2.2) for j in (i, i+1)]
            face(k, c, [p[0], p[1], (x, z, DECK+2.9)])
            face(k, SHADE, [p[0], p[1], (x, z, DECK+2.15)], (x, z, 90))
    for x, z in ((84, -34), (76.6, -26), (102, -50), (54, 6), (93, -4)):
        k.mass(k.s, '8a7355', oval(x, z, .2, .2, 6), DECK, DECK+6)
        for i in range(7):
            t = 2*pi*i/7+x
            for side in (.35, -.35):
                m = (x+1.6*cos(t)-side*sin(t), z+1.6*sin(t)+side*cos(t), DECK+6.3)
                face(k, '5f8a4c', [(x, z, DECK+6), m, (x+3.2*cos(t), z+3.2*sin(t), DECK+4.9)])
    for f in k.mass(k.s, '7fb2bd', [(71, -52), (79, -58.4), (82, -54), (74, -47.6)], DECK, DECK+3):
        pane(k, f, .6, f.width-1.2, DECK+1, DECK+2.4, .04, .7)
        f.ledge(k.s, WHITE, 0, f.width, DECK+3, DECK+3.5, .6)
    # Timber bridge over the pools.
    line = [(78, -47), (96, -30), (100.4, -21)]
    for p, q in zip(line, line[1:]):
        ln = hypot(q[0]-p[0], q[1]-p[1])
        x, z = (q[1]-p[1])/ln*1.1, -(q[0]-p[0])/ln*1.1
        k.mass(k.s, WOOD, [(p[0]-x, p[1]-z), (q[0]-x, q[1]-z), (q[0]+x, q[1]+z), (p[0]+x, p[1]+z)], DECK+4, DECK+4.5)
        for s in (-1, 1):
            a, b = (p[0]+s*x, p[1]+s*z), (q[0]+s*x, q[1]+s*z)
            k.mass(k.s, WOOD, [a, b, (b[0]+.08, b[1]+.08), (a[0]+.08, a[1]+.08)], DECK+5.45, DECK+5.6)
            for i in range(int(ln/2.4)+1):
                u = mix(a, b, i*2.4/ln)
                k.mass(k.s, WOOD, [(u[0], u[1]), (u[0]+.1, u[1]), (u[0]+.1, u[1]+.1), (u[0], u[1]+.1)], DECK+4.5, DECK+5.5, False)
        for t in (.1, .55):
            u = mix(p, q, t)
            k.mass(k.s, ROCK, oval(u[0], u[1], .45, .45, 7), DECK, DECK+4)
    slides(k)


def slides(k):
    x, z, top = 58, 38, DECK+17
    for i in range(6):
        a = 2*pi*i/6
        k.mass(k.s, STEEL, oval(x+2*cos(a), z+2*sin(a), .16, .16, 5), DECK, top)
    for h in range(3, 17, 3):
        k.mass(k.s, STEEL, oval(x, z, 2.1, 2.1, 6), DECK+h, DECK+h+.15)
    tube(k, helix(x, z, 3.7, DECK+2, top-.6, 3, .4, 27), .62, RED)
    tube(k, helix(x, z, 3.7, DECK+2, top-.6, 3, .4+pi, 27), .62, YELLOW)
    k.mass(k.s, RED, oval(x, z, 2.7, 2.7, 8), top, top+.4)
    k.mass(k.s, '9c3436', oval(x, z, 1.5, 1.5, 8), top+.4, top+2.2)
    for i in range(8):
        p = [(x+2*cos(2*pi*j/8), z+2*sin(2*pi*j/8), top+2.2) for j in (i, i+1)]
        face(k, RED, [p[0], p[1], (x, z, top+3.6)])
    # Two run-out lanes along the outer edge.
    for (p, q), c in ((((61.4, 34), (80.4, 2)), RED), (((58.6, 32.4), (77.6, .4)), YELLOW)):
        ln = hypot(q[0]-p[0], q[1]-p[1])
        dx, dz = -(q[1]-p[1])/ln*.75, (q[0]-p[0])/ln*.75
        for s in (-1, 1):
            a, b = (p[0]+s*dx, p[1]+s*dz), (q[0]+s*dx, q[1]+s*dz)
            wall = [(*a, DECK), (*b, DECK), (*b, DECK+.8), (*a, DECK+1.9)]
            face(k, c, wall, (*mix(p, q, .5), DECK+1))
            face(k, c, wall, (p[0]+s*dx*90, p[1]+s*dz*90, DECK+1))
        face(k, 'e3d9c4' if c == YELLOW else 'cc6a64', [(p[0]-dx, p[1]-dz, DECK+1.2), (q[0]-dx, q[1]-dz, DECK+.3), (q[0]+dx, q[1]+dz, DECK+.3), (p[0]+dx, p[1]+dz, DECK+1.2)])
    # Timber platform with the blue and yellow tube and its curved ramp.
    x, z = 56, 17
    for dx in (-2.4, 2.4):
        for dz in (-2.4, 2.4):
            k.mass(k.s, WOOD, oval(x+dx, z+dz, .22, .22, 5), DECK, DECK+15.4)
    for h in (4, 8, 12):
        k.mass(k.s, 'a5723c', [(x-3, z-3), (x+3, z-3), (x+3, z+3), (x-3, z+3)], DECK+h, DECK+h+.3)
        for w in k.mass(k.s, WOOD, [(x-3, z-3), (x+3, z-3), (x+3, z+3), (x-3, z+3)], DECK+h+1, DECK+h+1.14, False):
            for i in range(3):
                w.panel(k.s, WOOD, .3+i*2.5, .14, DECK+h+.3, DECK+h+1, 0)
    for a, b in (((-3.6, -3.6), (3.6, -3.6)), ((3.6, -3.6), (3.6, 3.6)), ((3.6, 3.6), (-3.6, 3.6)), ((-3.6, 3.6), (-3.6, -3.6))):
        face(k, '7c5b3c', [(x+a[0], z+a[1], DECK+15.2), (x+b[0], z+b[1], DECK+15.2), (x, z, DECK+17)])
        face(k, WOOD, [(x+a[0], z+a[1], DECK+15.2), (x+b[0], z+b[1], DECK+15.2), (x, z, DECK+15.1)], (x, z, 90))
    path = [(58.8, 15.4, DECK+13), (63, 13, DECK+12.6), (66.4, 9.4, DECK+11.6), (66.8, 5, DECK+10), (64, 1.6, DECK+7.6), (62.4, -1, DECK+4.6), (61.6, -4, DECK+2.2), (60.4, -7, DECK+1.4)]
    fine = [mix(p, q, t) for p, q in zip(path, path[1:]) for t in (0, .5)]+[path[-1]]
    tube(k, fine, 1, BLUE, 6, YELLOW, 1)
    for p in path[1:5]:
        k.mass(k.s, STEEL, oval(p[0], p[1], .16, .16, 5), DECK, p[2]-1)
    arc = [(3+7*t, 9*t*t) for t in (0, .25, .5, .75, 1)]
    for i, ((u0, h0), (u1, h1)) in enumerate(zip(arc, arc[1:])):
        for j in range(4):
            v0, v1 = -5+j*2.5, -2.5+j*2.5
            q = [(59.6-u*.45+v*.9, -8-u*.9-v*.45, DECK+.5+h) for u, v, h in ((u0, v0, h0), (u1, v0, h1), (u1, v1, h1), (u0, v1, h0))]
            tone = YELLOW if j in (1, 2) and i % 2 else BLUE
            face(k, tone, q)
            face(k, '2c4478', [(a, b, c-.08) for a, b, c in q], (61, -9, 60))
    # Red open flume in two loops above the west edge.
    for cx, cz, s, h in ((36.4, 27.6, 0, DECK+9), (43.4, 22.4, pi, DECK+6)):
        tube(k, helix(cx, cz, 3.9, h, h-3.2, 1.05, s, 12), .7, 'b84a3a')
        for i in range(3):
            a = 2*pi*i/3+.5
            k.mass(k.s, STEEL, oval(cx+3.9*cos(a), cz+3.9*sin(a), .18, .18, 5), DECK, h-3)


def entrance_block(k):
    """Water park entrance with clay tile roofs, east of the hall."""
    shops(k, [(119.4, -124.7), (147.6, -110.4), (142.6, -80.4), (125.9, -75.3), (104.3, -98), (111.9, -106.7)], 14.5, 'd9c7a4', GREY, 3)
    k.mass(k.s, STEEL, [(122, -119), (131, -114.4), (128.4, -109.4), (119.4, -114)], 14.5, 17)
    a, b, c, d = (104.8, -106.4), (145.6, -87.2), (142, -79.6), (103.4, -99.4)
    k.mass(k.s, 'd9c7a4', [a, b, c, d], 14, 16.4)
    m, n = mix(a, d, .5), mix(b, c, .5)
    face(k, TILE, [(*a, 16.4), (*b, 16.4), (*n, 18.4), (*m, 18.4)])
    face(k, 'c67f55', [(*d, 16.4), (*c, 16.4), (*n, 18.4), (*m, 18.4)])
    for p, q, r in ((a, d, m), (b, c, n)):
        face(k, 'd9c7a4', [(*p, 16.4), (*q, 16.4), (*r, 18.4)], (124, -93, 16))
    for i in range(1, 12):
        for p, q, r, s in ((a, b, m, n), (d, c, m, n)):
            u, v = mix(p, q, i/12), mix(r, s, i/12)
            face(k, '9d5e3c', [(*u, 16.46), (u[0]+.16, u[1]+.08, 16.46), (v[0]+.16, v[1]+.08, 18.46), (*v, 18.46)])
    strip = [(103.4, -98.6), (107.8, -96), (92.4, -67), (88, -69.9)]
    k.mass(k.s, 'd9c7a4', strip, BASE, 19)
    face(k, TILE, [(x, z, 19+(1.6 if i in (0, 3) else .1)) for i, (x, z) in enumerate(strip)])


def east_bar(k):
    """Long low wing: ribbed vault, metal slope to the lane and roof courts."""
    shops(k, [(29.3, 39.9), (32.3, 42.9), (54.6, 52.6), (2.3, 132.9), (-23.2, 123.9)], 13, SAND, BROWN, 3, 7)
    shops(k, [(22.5, 33.9), (29.3, 39.9), (-23.2, 123.9), (-31.5, 119.4)], 15.6, PALE, GREY, 3, 7.5, (0, 1, 2), rail=False)
    a, b, c, d = (22.3, 33.6), (29.6, 40.2), (-23, 124.2), (-31.8, 119.6)
    n = 5
    prof = [(t/n, 15.7+1.9*sin(pi*t/n)) for t in range(n+1)]
    for i, ((t0, h0), (t1, h1)) in enumerate(zip(prof, prof[1:])):
        face(k, WHITE if i % 2 else 'dcdedb', [(*mix(a, b, t0), h0), (*mix(d, c, t0), h0), (*mix(d, c, t1), h1), (*mix(a, b, t1), h1)])
        p, q = mix(a, b, t1), mix(d, c, t1)
        if i < n-1:
            face(k, 'a9aeac', [(*p, h1+.06), (*q, h1+.06), (q[0]+.35, q[1]+.2, h1+.06), (p[0]+.35, p[1]+.2, h1+.06)])
    for p, q in ((a, b), (d, c)):
        face(k, 'c9ccc9', [(*mix(p, q, t), h) for t, h in prof], (0, 80, 15))
    # Raked seamed metal wall over the glazed arcade of the lane.
    top, foot = [(54.4, -29.8), (24.1, 32), (22.3, 33.6), (-31.8, 119.6)], [(41, -30), (12.6, 27), (9.8, 38.4), (-38.4, 112)]
    for i in range(3):
        steps = max(1, round(hypot(top[i+1][0]-top[i][0], top[i+1][1]-top[i][1])/7))
        for j in range(steps):
            p0, p1 = mix(top[i], top[i+1], j/steps), mix(top[i], top[i+1], (j+1)/steps)
            q0, q1 = mix(foot[i], foot[i+1], j/steps), mix(foot[i], foot[i+1], (j+1)/steps)
            face(k, '8f9896' if j % 2 else '98a19e', [(*q0, 8.4), (*q1, 8.4), (*p1, 15.4), (*p0, 15.4)])
            u, v = mix(q0, q1, .06), mix(p0, p1, .06)
            face(k, '6f7877', [(*q0, 8.5), (*u, 8.5), (*v, 15.5), (*p0, 15.5)])
            w = Out(q0, q1, (60, 60))
            for h0, h1 in ((.3, 4.2), (4.7, 8)):
                pane(k, w, .1, w.width-.2, h0, h1, 0, .6)
            w.panel(k.s, WHITE, 0, w.width, 4.2, 4.7, .02)
            w.panel(k.s, WHITE, 0, w.width, 8, 8.5, .02)
            w.panel(k.s, STONE, 0, w.width, BASE, .3, .02)
            w.panel(k.s, WHITE, 0, .22, .3, 8, .05)
    for t, f in ((top[0], foot[0]), (top[-1], foot[-1])):
        face(k, PALE, [(*f, BASE), (*t, BASE), (*t, 15.4), (*f, 8.4)], (10, 40, 5))
    # Roof courts with low walls and tilted square lights.
    for i in range(7):
        for j in range(2):
            u = mix((33.5, 48.5), (-14.4, 121), (i+.5)/7)
            x, z = u[0]+4+j*8.4, u[1]+2.2+j*4.6
            r = 2.2
            q = [(x-r, z), (x, z-r*.8), (x+r, z), (x, z+r*.8)]
            k.mass(k.s, 'cfcfca', q, 13, 13.9)
            face(k, 'eef0ee', [(p[0], p[1], 14+(1 if m in (0, 1) else 0)) for m, p in enumerate(q)], None, k.l if (i+j) % 4 == 0 else k.g)
            face(k, WHITE, [(*q[0], 13.9), (*q[1], 13.9), (*q[1], 15), (*q[0], 15)], (x, z, 14))
        a = mix((31, 44.6), (-18, 122.4), i/7)
        k.mass(k.s, 'b9a486', [a, (a[0]+19.5, a[1]+9.4), (a[0]+19.2, a[1]+9.9), (a[0]-.3, a[1]+.5)], 13, 15.2)


def west_mall(k):
    """Row of street blocks on the road side of the lane."""
    lane = [(-20.2, -45.6), (-2.2, -31.3), (-10.5, -8.1), (-1.2, -3.4), (-26.2, 36.2), (-27, 36.9), (-41.2, 69.9)]
    a = [(-37.4, -36.6), (-20.2, -45.6), (-2.2, -31.3), (-11, -8.6), (-47.2, -26.1)]
    b = [(-49.4, -20.8), (-10.5, -8.1), (-1.2, -3.4), (-26.2, 36.2), (-47.2, 21.9), (-63.7, 14.4)]
    c = [(-66.7, 13.7), (-33.7, 27.9), (-27, 36.9), (-41.2, 69.9), (-69.7, 64.6), (-92.9, 60.1)]
    d = [(-69.7, 64.6), (-41.2, 69.9), (-32.2, 72.9), (-45.7, 98.4), (-59.2, 110.4), (-84.7, 102.9), (-75.7, 73.6)]
    e = [(-95.9, 65.4), (-75.7, 73.6), (-84.7, 102.9), (-107.2, 125.4), (-123.7, 116.4)]
    for pts, hi, tone, roof in ((a, MALL, SAND, '8b8c84'), (b, MALL-.6, PALE, '777b78'), (c, MALL, 'c4ab8c', '7f7c73'), (d, MALL-1.4, SAND, '7e8a86'), (e, MALL+2, STONE, '7c8276')):
        shops(k, pts, hi, tone, roof)
    lay = lambda color, pts, h0, h1, mat=None: k.mass(mat or k.s, color, pts, h0, h1)
    # Roof gardens, glass roofs, decks, plant and the winding path.
    lay(GRASS, [(-64.6, 17), (-52.4, 21.6), (-68.4, 50.6), (-81.4, 45)], MALL, MALL+.25)
    lay('4f7f4a', [(-37, 47), (-32, 43), (-35, 56), (-42.4, 65), (-47, 62)], MALL, MALL+.25)
    lay('566f45', [(-36.4, -35), (-26, -40.4), (-24, -31), (-34, -24)], MALL, MALL+.6)
    lay('566f45', [(-15, 1.6), (-9.4, 0), (-24, 24), (-30.4, 26)], MALL-.6, MALL)
    glassroof = [(-90.8, 59.6), (-85.4, 51.4), (-71.2, 57.4), (-75.6, 63)]
    lay('5f8a94', glassroof, MALL, MALL+2, k.g)
    for i in range(6):
        p, q = mix(glassroof[0], glassroof[3], i/5), mix(glassroof[1], glassroof[2], i/5)
        k.mass(k.s, WHITE, [p, q, (q[0]+.2, q[1]+.1), (p[0]+.2, p[1]+.1)], MALL+2, MALL+2.2)
    lay('d9dcd9', [(-47.4, -12.6), (-38.4, -9), (-44, 3), (-52, -.6)], MALL-.6, MALL+2)
    lay('8fb0ba', [(-42, 1), (-36, 3.6), (-40, 12), (-46, 9.4)], MALL-.6, MALL+1, k.g)
    lay('b06a4a', [(-60.6, 9.6), (-46.4, 16), (-48.4, 20), (-62.6, 13.4)], MALL-.6, MALL+.2)
    lay('6d7477', [(-19.6, -41.4), (-5.8, -31), (-15.6, -13.6), (-29, -20.6)], MALL, MALL+.8)
    for i in range(5):
        p, q = mix((-19.6, -41.4), (-5.8, -31), i/5+.1), mix((-29, -20.6), (-15.6, -13.6), i/5+.1)
        k.mass(k.s, '8a9193', [p, q, (q[0]+.16, q[1]+.12), (p[0]+.16, p[1]+.12)], MALL+.8, MALL+1)
    k.mass(k.s, WHITE, oval(-31, -26, 1.7, 1.7, 14), MALL, MALL+1.8)
    for x, z in ((-51, 88), (-47, 80), (-62, 96), (-55, 101), (-48, 92), (-63, 78)):
        k.mass(k.s, 'cfd1cd', [(x-1.5, z-1.1), (x+1.5, z-.6), (x+1.1, z+1.6), (x-1.9, z+1.1)], MALL-1.4, MALL+.4+.8*(int(x) % 2))
    path = [(-12, 1), (-17, 9), (-22, 22), (-28, 31), (-34, 41), (-44, 49), (-48, 60)]
    for p, q in zip(path, path[1:]):
        k.mass(k.s, '4f5450', [(p[0]-1, p[1]-.4), (q[0]-1, q[1]-.4), (q[0]+1, q[1]+.4), (p[0]+1, p[1]+.4)], MALL-.6, MALL+.4)
    # Pale canopy over the lane side, held by brackets.
    k.mass(k.s, 'd3d4cf', [(-6.4, -5.4), (.8, -2.2), (-21, 37.6), (-27.4, 35.4)], MALL+1.4, MALL+1.9)
    for i in range(5):
        p = mix((-1.4, -2.4), (-23.4, 35.4), i/4)
        k.mass(k.s, STEEL, [(p[0]-3, p[1]-1.2), (p[0]+3.6, p[1]+1.4), (p[0]+3.5, p[1]+1.6), (p[0]-3.1, p[1]-1)], MALL+1.9, MALL+2.1)
        k.mass(k.s, STEEL, oval(p[0]-1, p[1], .14, .14, 5), MALL-.6, MALL+1.4)
    # South pavilion: brown glass roof and a ribbed green one.
    r1 = [(-101.6, 80), (-94.8, 67.6), (-85.4, 71.4), (-92.6, 87)]
    r2 = [(-103.6, 85), (-91, 91.6), (-88.6, 101), (-107, 121), (-120.4, 114.4)]
    lay('8a5f35', r1, MALL+2, MALL+3.2)
    lay('6d5a3c', [mix(p, (-93.6, 76.6), .1) for p in r1], MALL+3.2, MALL+3.3, k.g)
    lay('767d68', r2, MALL+2, MALL+2.5)
    for i in range(6):
        p, q = mix(r2[0], r2[4], i/6+.06), mix(r2[1], r2[3], i/6+.06)
        k.mass(k.s, 'a6ab98', [p, q, (q[0]-.12, q[1]+.2), (p[0]-.12, p[1]+.2)], MALL+2.5, MALL+2.65)


if __name__ == '__main__':
    k = Kit('Onemount', 2013, (.8, .62, .38))
    hall(k)
    disc(k)
    west_base(k)
    entrance_block(k)
    deck(k)
    east_bar(k)
    west_mall(k)
    k.save('goyang-onemount')
