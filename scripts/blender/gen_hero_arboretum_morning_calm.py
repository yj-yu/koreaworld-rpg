"""Seohwayeon, the pond garden with an octagonal pavilion at Morning Calm.

Metres, front toward -Y (south). The pond sits on the dark open water that
shows between two dark roofed buildings in the satellite picture. The garden is
described with a pond and an eight sided pavilion. Pond outline, place and size
of the pavilion, bridge, boulder bank and cascade are estimates, fitted to
ground that falls about two metres to the east.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_forest_kit import Bay, at, bar, blob, block, finish, finishes, rng, tint, tube

RED, GREEN, OCHRE = '7a382c', '47705d', 'b27a48'
TILE, TILE_LIT, MORTAR = '43484c', '5d6367', 'cbc6b9'
GRANITE = 'aaa498'
wood, water, glow = finishes((.75, .52, .26), 'Timber, tile and stone', 'Pond water', 'Lantern and paper door glow')
WATER, DECK, PX, PY = .4, 1.35, 7, 2.6


def shore(k, t):
    """Outline of the pond at angle t, scaled by k."""
    r = 1+.05*sin(2*t+.6)+.05*sin(3*t+2)
    return (11.8*k*r*cos(t), 10.6*k*r*sin(t))


def slope(x, y):
    """Ground height, falling to the east."""
    return .1-.075*x-(.05*(y+4) if y < -4 else 0)


def pond():
    n = 40
    ring = [2*pi*i/n for i in range(n)]
    tones = ['2f4a47', '3c5c57', '53766d']
    ks = [0, .45, .8, 1.02]
    for j, (a, b) in enumerate(zip(ks, ks[1:])):
        for s, t in zip(ring, ring[1:]+ring[:1]):
            pts = [(*shore(b, s), WATER), (*shore(b, t), WATER), (*shore(a, t), WATER), (*shore(a, s), WATER)]
            c0, c1 = tones[max(0, j-1)], tones[j]
            water.face([c1, c1, c0, c0] if a else [c1]*3, pts if a else pts[:3])
    # Earth bank behind the boulders, and the boulders in two uneven courses.
    for s, t in zip(ring, ring[1:]+ring[:1]):
        a, b, c, d = shore(1.02, s), shore(1.02, t), shore(1.13, t), shore(1.13, s)
        wood.face('6f7356', [(*a, WATER+.12), (*d, WATER+.1), (*c, WATER+.1), (*b, WATER+.12)])
        e, f = shore(1.2, s), shore(1.2, t)
        wood.face('6a6e53', [(*e, slope(*e)-1), (*f, slope(*f)-1), (*c, WATER+.1), (*d, WATER+.1)])
    count = 46
    for i in range(count):
        t = 2*pi*(i+rng.uniform(-.3, .3))/count
        x, y = shore(rng.uniform(1.0, 1.05), t)
        if abs(x-PX) < 1.5 and y > PY:
            continue
        r = rng.uniform(.45, .85)
        blob(wood, tint(rng.choice(['8d897f', '7d7a72', '9b968a']), .06), x, y, WATER+.05, r, r*.8, r*rng.uniform(.6, .95), 6, 4)
    for i in range(24):
        t = -pi/2+pi*(i+rng.uniform(-.3, .3))/24
        x, y = shore(rng.uniform(1.13, 1.18), t)
        r = rng.uniform(.6, 1)
        blob(wood, tint(rng.choice(['86827a', '77746c', '948f84']), .06), x, y, (WATER+slope(x, y))/2-.1, r, r*.8, r*.85, 6, 4)
    # Water lily leaves.
    for cx, cy, m in ((-7.5, -7.2, 13), (-4, -3.2, 8), (8.6, -6.6, 8)):
        for _ in range(m):
            x, y, r = cx+rng.gauss(0, 1.1), cy+rng.gauss(0, .7), rng.uniform(.22, .42)
            turn = rng.uniform(0, 6)
            pts = [(x, y, WATER+.03)]+[(x+r*cos(turn+k*.72), y+r*sin(turn+k*.72), WATER+.03) for k in range(9)]
            wood.face(tint('5f7d4f', .12), pts)
            if rng.random() < .3:
                blob(wood, 'd9b9c2', x, y, WATER+.13, .1, .1, .12, 5, 3)


def cascade():
    """Stacked rocks with a thin fall at the uphill left corner."""
    at(-1, 6)
    for x, y, z, r in [(-9.2, .4, .7, 1.1), (-7.2, 1.0, .8, 1.2), (-8.4, 1.5, 1.6, 1.1), (-10.2, 1.4, .9, 1.0),
                       (-6.2, .5, .5, .8), (-9.6, 2.4, 1.6, 1.1), (-7.1, 2.3, 1.5, 1.0), (-10.8, .2, .4, .8)]:
        blob(wood, tint('85817a', .1), x, y, z, r, r*.85, r*.85, 7, 4)
    lip = [(-8.75, .62, 1.85), (-8.65, -.45, 1.6), (-8.6, -.72, 1.1), (-8.55, -.95, WATER+.05)]
    for (x, y, z), (u, v, w) in zip(lip, lip[1:]):
        for k, tone in ((-.32, 'c6d6d4'), (0, 'dfe8e6'), (.32, 'bccfcd')):
            water.face(tone, [(u+k-.17, v, w), (u+k+.17, v, w), (x+k+.17, y, z), (x+k-.17, y, z)])
    at()


def ring8(r, turn=pi/8):
    return [(r*cos(turn+pi*i/4), r*sin(turn+pi*i/4)) for i in range(8)]


def pavilion():
    """Eight posts, raised floor with railing, and a tiled roof with lifted corners."""
    at(PX, PY)
    r, eave = 2.75, DECK+2.95
    posts = ring8(r)
    for x, y in posts:
        # Tapered granite legs stand in the water.
        tube(wood, GRANITE, [(x, y, -1.6), (x, y, DECK-.42)], [(.27, .27), (.21, .21)], 8, False)
        tube(wood, RED, [(x, y, DECK-.1), (x, y, eave)], [(.15, .15), (.135, .135)], 10, False)
        k = 1.06
        tube(wood, GREEN, [(x, y, eave-.5), (x, y, eave-.3), (x*k, y*k, eave)], [(.15, .15), (.19, .19), (.24, .24)], 8, False)
    outer = ring8(3.3)
    for a, b in zip(outer, outer[1:]+outer[:1]):
        bay = Bay(a, b)
        bay.panel(wood, RED, 0, bay.width, DECK-.4, DECK)
        bay.panel(wood, OCHRE, 0, bay.width, DECK-.07, DECK, .02)
    wood.face('5a4433', [(*p, DECK-.4) for p in outer[::-1]])
    # Boards cut to the octagon.
    n = 20
    e = 3.3*cos(pi/8)
    half = lambda y: min(e, e*2**.5-abs(y))
    for i in range(n):
        a, b = -e+2*e*i/n+.01, -e+2*e*(i+1)/n-.01
        wood.face(tint('9a7347', .1), [(-half(a), a, DECK+.01), (half(a), a, DECK+.01), (half(b), b, DECK+.01), (-half(b), b, DECK+.01)])
    # Railing with short balusters and a leaning seat rail. One side is open to the bridge.
    rail = ring8(3.12)
    for i, (a, b) in enumerate(zip(rail, rail[1:]+rail[:1])):
        if i == 1:
            continue
        bar(wood, RED, [(*a, DECK+.12), (*b, DECK+.12)], .1, .1)
        bar(wood, GREEN, [(*a, DECK+.42), (*b, DECK+.42)], .09, .08)
        bar(wood, RED, [(*a, DECK+.86), (*b, DECK+.86)], .14, .1)
        for j in range(7):
            t = j/6
            x, y = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
            wood.box(RED if j in (0, 6) else GREEN, x, y, .09, .09, DECK, DECK+.88)
    # Beams, brackets and the hanging fretwork below them.
    for i, (a, b) in enumerate(zip(posts, posts[1:]+posts[:1])):
        bar(wood, GREEN, [(*a, eave-.3), (*b, eave-.3)], .16, .3)
        bar(wood, OCHRE, [(*a, eave), (*b, eave)], .22, .18)
        bay = Bay(a, b)
        for u in (.35, .5, .65):
            x, y, _ = bay.at(bay.width*u, 0, .1)
            wood.box('c9b487' if u == .5 else RED, x, y, .2, .2, eave-.02, eave+.2)
        glow.box('e8cf9b', *bay.at(bay.width/2, 0, -.35)[:2], .22, .22, eave-.72, eave-.42)
    # Roof: eight curved faces with ribs, hips and a stone finial.
    R, rise, rows = 4.45, 2.5, 7

    def spot(i, v, t, up=0):
        """v from -1 to 1 along the eave of face i, t from the eave to the top."""
        mid = pi/4*i+pi/4
        reach = R*cos(pi/8)*(1-t)
        side = v*reach*.41421
        z = eave+.05+rise*(.55*t+.45*t*t)+.42*abs(v)**2.6*(1-t)**2+up
        return (reach*cos(mid)-side*sin(mid), reach*sin(mid)+side*cos(mid), z)
    for i in range(8):
        for j in range(rows):
            s, t = j/rows, (j+1)/rows
            for k in range(6):
                u, v = -1+k/3, -1+(k+1)/3
                q = [spot(i, u, s), spot(i, v, s), spot(i, v, t), spot(i, u, t)]
                wood.face(tint(TILE, .07), q if j < rows-1 else q[:3])
        for k in range(6):
            u, v = -1+k/3, -1+(k+1)/3
            p, q = spot(i, u, 0), spot(i, v, 0)
            wood.face('6b4a37', [(*p[:2], p[2]-.18), (*q[:2], q[2]-.18), q, p])
            a, b = spot(i, u, .33), spot(i, v, .33)
            wood.face(GREEN, [(*q[:2], q[2]-.18), (*p[:2], p[2]-.18), (*a[:2], eave+.16), (*b[:2], eave+.16)])
        # Rafters under the eave and rows of round tile above.
        for k in range(9):
            v = -.92+1.84*k/8
            p, q = spot(i, v, .02), spot(i, v, .33)
            bar(wood, OCHRE, [(p[0], p[1], p[2]-.28), (q[0], q[1], eave+.04)], .09, .1)
        for k in range(9):
            side = (k-4)/4.5
            stop = 1-abs(side)
            ts = [0]+[t/rows for t in range(1, rows) if t/rows < stop-.06]+[stop]
            path = [spot(i, side/(1-t) if t < 1 else 0, t) for t in ts]
            mid = pi/4*i+pi/4
            du, dv = -sin(mid)*.075, cos(mid)*.075
            for p, q in zip(path, path[1:]):
                wood.face(TILE_LIT, [(p[0], p[1], p[2]+.1), (p[0]+du, p[1]+dv, p[2]), (q[0]+du, q[1]+dv, q[2]), (q[0], q[1], q[2]+.1)])
                wood.face(TILE, [(p[0]-du, p[1]-dv, p[2]), (p[0], p[1], p[2]+.1), (q[0], q[1], q[2]+.1), (q[0]-du, q[1]-dv, q[2])])
        hip = [spot(i, 1, t) for t in (0, .15, .32, .5, .7, .97)]
        bar(wood, MORTAR, hip, .24, .2)
        bar(wood, TILE, [(x, y, z+.2) for x, y, z in hip], .28, .08)
    top = eave+.05+rise
    tube(wood, '8f8a80', [(0, 0, top-.1), (0, 0, top+.12), (0, 0, top+.2), (0, 0, top+.42), (0, 0, top+.62), (0, 0, top+.8)],
         [(.42, .42), (.36, .36), (.2, .2), (.33, .33), (.24, .24), (.03, .03)], 10)
    at()
    return top+.8


def bridge():
    """Low arched timber bridge from the uphill bank to the pavilion."""
    y0, y1, w = PY+3.05, 10.3, .95
    n = 14
    arch = lambda t: DECK+(.62-DECK)*t+.42*sin(pi*t)
    pts = [(y0+(y1-y0)*i/n, arch(i/n)) for i in range(n+1)]
    for (a, z), (b, t) in zip(pts, pts[1:]):
        for k in (0, 1):
            p, q = a+(b-a)*k/2+.012, a+(b-a)*(k+1)/2-.012
            e, f = z+(t-z)*k/2, z+(t-z)*(k+1)/2
            wood.face(tint('97714a', .1), [(PX-w, p, e), (PX+w, p, e), (PX+w, q, f), (PX-w, q, f)])
        wood.face('4d3d2f', [(PX-w, b, t-.12), (PX+w, b, t-.12), (PX+w, a, z-.12), (PX-w, a, z-.12)])
    for s in (-1, 1):
        x = PX+s*w
        bar(wood, RED, [(x, y, z-.3) for y, z in pts], .16, .32)
        rail = [(x, y, z+.82) for y, z in pts]
        bar(wood, RED, rail, .11, .09)
        bar(wood, GREEN, [(a, b, c-.38) for a, b, c in rail], .07, .06)
        for i in range(0, n+1, 2):
            y, z = pts[i]
            wood.box(RED, x, y, .11, .11, z, z+(1.02 if i in (0, n) else .86))
    for i in (5, 9):
        y, z = pts[i]
        for s in (-.7, .7):
            tube(wood, GRANITE, [(PX+s, y, -.8), (PX+s, y, z-.28)], [(.16, .16), (.13, .13)], 7, False)
    for i in range(4):
        block(wood, tint(GRANITE), PX-1.3, PX+1.3, y1-.05, y1+1.1+.4*i, -1.5, .62-.26*i)


def garden():
    # Stone lantern, stepping stones and clipped azaleas on the uphill bank.
    x, y = 2.4, 12.6
    z = slope(x, y)
    for w, lo, hi in ((.95, -.5, .18), (.6, .18, .34), (.26, .34, 1.12), (.66, 1.12, 1.3), (.42, 1.3, 1.78)):
        wood.box(tint(GRANITE, .05), x, y, w, w, z+lo, z+hi)
    for dx, dy in ((0, -.215), (.215, 0), (0, .215), (-.215, 0)):
        glow.box('e9cc94', x+dx, y+dy, .2 if dx == 0 else .02, .2 if dy == 0 else .02, z+1.4, z+1.68)
    hat = [(x+s*.5, y+t*.5, z+1.78) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for a, b in zip(hat, hat[1:]+hat[:1]):
        wood.face(tint(GRANITE), [a, b, (b[0], b[1], b[2]+.1), (a[0], a[1], a[2]+.1)])
        wood.face(tint('b3ada1'), [(a[0], a[1], a[2]+.1), (b[0], b[1], b[2]+.1), (x, y, z+2.25)])
    wood.face('7f7a70', hat[::-1])
    tube(wood, GRANITE, [(x, y, z+2.15), (x, y, z+2.32), (x, y, z+2.45)], [(.09, .09), (.13, .13), (.02, .02)], 6, False)
    for i in range(7):
        a, b = 6.4-1.25*i, 13.6+.25*sin(i*1.4)
        tube(wood, tint('96918a'), [(a, b, slope(a, b)-.5), (a, b, slope(a, b)+.16)], [(.5, .4), (.46, .37)], 7)
    for x, y, r in [(10.6, 9, .7), (11.6, 8, .6), (4.2, 12.4, .55), (-4.4, 12.4, .7), (-5.6, 11.9, .55), (-13.6, 3, .8), (-13.8, -1, .6), (13.6, 4.6, .55), (-9, -11.4, .8), (4, -13, .7)]:
        blob(wood, tint('566b42', .12), x, y, slope(x, y)+.28, r, r, r*.75, 8, 4)


pond()
cascade()
top = pavilion()
bridge()
garden()
finish('arboretum-morning-calm', wood, water, glow)
