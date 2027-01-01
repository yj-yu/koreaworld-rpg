"""Soil layer hall of the Jeongok-ri Palaeolithic site, Yeoncheon.

Metres, true orientation, plans listed as (x east, z south). The plan and the
roof colours follow a look at a satellite picture: a round slate-grey roof on
the south, a green flat roof in two steps, a dark curved wing on the west and
a pale court on the north. Walls, heights, entrance and windows are estimates,
no photograph was at hand. The round hall wears the layers of the site as
plain bands: basalt, river sand and clay.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import Bay, rect, solid
from gen_hero_peace_paju_odusan import ccw, circle, edges, export, offset, ring, start
from site_frame_kit import beam

MAIN = [(-10.2, -3.4), (14.5, -5.2), (14.6, .8), (9.2, 1.7), (-3.8, 3.2), (-9.6, 3.9)]
NORTH = [(-8.3, -8.3), (5.6, -9.3), (6, -4.6), (-8, -3.6)]
OUTER = [(-4.8, -19.4), (-7.6, -18.6), (-10.4, -17.4), (-12.8, -15.9), (-15, -14), (-16.7, -12), (-17.9, -9.9), (-17.4, -6), (-16.9, -2), (-16.5, 2), (-16, 5.6)]
INNER = [(-3.2, -9), (-5.8, -8.6), (-8.4, -8.3), (-8.4, -7), (-8.3, -6), (-8.3, -5), (-8.2, -3.8), (-10.3, -3.3), (-10.1, 0), (-9.9, 3), (-9.8, 5.2)]
WING = OUTER+INNER[::-1]
PIT, RADIUS = (3.6, -7), 6.9
GREEN, PARAPET, NAVY = '5f9880', 'd3d3c8', '26323f'
WALL, CONC, METAL, EARTH, DARK = 'b8a98f', 'aca79b', '6b6f6c', '8a6748', '3a4144'
TINTS = ['566b70', '4c6167', '63787c']
rng = Random(1978)


def shade(c, k=.06):
    f = 1+rng.uniform(-k, k)
    return bytes(min(255, round(v*f)) for v in bytes.fromhex(c)).hex()


def flat(shape, top):
    """Plain hall with a green roof behind a pale parapet."""
    plan = ccw(shape)
    solid(stone, CONC, offset(plan, .12), -2.5, .45)
    solid(stone, WALL, plan, .45, top-.3)
    for bay in edges(plan):
        if bay.width < 4:
            continue
        n = round(bay.width/1.2)
        for i in range(1, n):
            bay.panel(stone, '9d8f77', bay.width*i/n, .03, .45, top-.3, .012)
        bay.panel(stone, '9d8f77', 0, bay.width, 2.35, 2.38, .012)
    ring(trim, PARAPET, offset(plan, .12), offset(plan, -.22), top-.35, top+.35)
    solid(trim, GREEN, offset(plan, -.2), top-.3, top)
    for bay in edges(offset(plan, -.22)):
        # Lap seams of the roof coat along the long sides.
        if bay.width > 10 and bay.out.y > 0:
            for k in (1.2, 2.4, 3.6):
                if k > 4 or top < 4 and k > 3:
                    continue
                trim.face('548a73', [bay.at(.3, top+.02, -k), bay.at(bay.width-.3, top+.02, -k), bay.at(bay.width-.3, top+.02, -k-.07), bay.at(.3, top+.02, -k-.07)][::-1 if bay.out.y < 0 else 1])
    return plan


def main_hall():
    main = flat(MAIN, 4.6)
    plan = flat(NORTH, 3.9)
    trim.box('dfe2df', 1.1, 7.9, 1.7, 1.4, 3.9, 4.7)
    trim.box('8d9492', 1.1, 7.9, 1.2, .9, 4.7, 4.76)
    for x, y in ((-7.4, -1.4), (-7.2, 1.6)):
        trim.box('c3ccc6', x, y, 2.4, 1.6, 4.6, 5)
    # Low stone terrace beside the round hall.
    solid(stone, 'b9ab98', ccw([(9.6, 1.4), (15.6, .7), (16, 4.8), (10.6, 5.2)]), -2.5, .3)
    north = max((e for e in edges(plan) if e.out.y > .8), key=lambda e: e.width)
    east = max((e for e in edges(main) if e.out.x > .8), key=lambda e: e.width)
    # Entrance in the north wall: glass doors behind a timber framed porch.
    m = 4.7
    north.panel(trim, DARK, m-3.2, 6.4, .3, 3.7, .02)
    for k in range(4):
        u = m-3.1+1.56*k
        mat = glow if k in (1, 2) else trim
        mat.face(['93998a' if k in (1, 2) else '5a6f74']*2+['3e5055']*2, [north.at(a, z, .05) for a, z in ((u, .35), (u+1.46, .35), (u+1.46, 2.75), (u, 2.75))])
        north.panel(trim, '4c6167', u, 1.46, 2.85, 3.6, .05)
        north.ledge(trim, '777c78', u-.08, .08, .3, 3.7, .12)
    north.ledge(stone, '9c968a', m-4.4, 8.8, -2, .3, 1.8)
    north.ledge(stone, 'a7a195', m-3.4, 6.8, -2, .15, 2.15)
    for u in (m-4.1, m-1.5, m+1.3, m+3.9):
        x, y, _ = north.at(u, 0, 1.5)
        solid(stone, '6b4d35', circle((x, y), .13, 8), .3, 3.62)
    north.ledge(stone, '7a5a3f', m-4.5, 9, 3.62, 3.82, 1.8)
    north.ledge(trim, METAL, m-4.6, 9.2, 3.82, 3.92, 1.9)
    for u in (m-2, m+1.2):
        p = [north.at(a, 3.6, d) for a, d in ((u, .7), (u+.8, .7), (u+.8, 1.2), (u, 1.2))]
        glow.face('f1dfb6', p[::-1] if north.out.y > 0 else p)
    # Strip window beside the door, and a row on the east wall.
    for bay, u, w in ((north, 9.7, 3.6), (east, .8, 4.4)):
        bay.panel(trim, DARK, u, w, 1.5, 3.3, .02)
        n = round(w/1.3)
        for k in range(n):
            bay.panel(glow if rng.random() < .25 else trim, [rng.choice(TINTS)]*2+['37484d']*2, u+w*k/n+.04, w/n-.08, 1.56, 3.24, .04)
        bay.ledge(stone, CONC, u-.15, w+.3, 1.36, 1.5, .16)
        bay.ledge(stone, CONC, u-.15, w+.3, 3.3, 3.44, .22)


def wing():
    """Curved wing whose roof climbs to the northwest."""
    plan = ccw(WING)
    top = lambda p: 5+max(0, min(1, (hypot(p[0]+7, p[1]+6)-4)/20))*2.4
    solid(stone, CONC, offset(plan, .1), -3, .45)
    for bay in edges(plan):
        a, b = tuple(bay.start), tuple(bay.at(bay.width, 0)[:2])
        n = max(1, round(bay.width/1.1))
        for i in range(n):
            p, q = [tuple(a[k]+(b[k]-a[k])*t for k in (0, 1)) for t in (i/n, (i+1)/n)]
            stone.face(shade('8f745a', .09), [(*p, .45), (*q, .45), (*q, top(q)), (*p, top(p))])
            # Raised board joints, as on rammed earth formwork.
            c = Bay(p, q)
            stone.face('705a45', [c.at(0, .45, .03), c.at(.09, .45, .03), c.at(.09, top(p), .03), c.at(0, top(p), .03)])
        for z in (1.5, 2.6, 3.7, 4.7):
            bay.panel(stone, '7a624b', 0, bay.width, z, z+.04, .02)
    # Dark folded metal roof, laid in strips across the curve.
    o = [(x-.5 if x < -5 else x, -y+(.45 if y < -9 else 0)) for x, y in OUTER]
    n = [(x, -y) for x, y in INNER]
    for a, b, q, p in zip(o, o[1:], n[1:], n):
        for k in range(3):
            s, t = k/3, (k+1)/3
            m = lambda u, v, f: (u[0]+(v[0]-u[0])*f, u[1]+(v[1]-u[1])*f)
            a1, b1, p1, q1 = m(a, b, s), m(a, b, t), m(p, q, s), m(p, q, t)
            trim.face(shade(NAVY, .05), [(*a1, top(a1)+.25), (*b1, top(b1)+.25), (*q1, top(q1)+.25), (*p1, top(p1)+.25)])
            beam(trim, '35424f', (*a1, top(a1)+.28), (*p1, top(p1)+.28), .07, .07, (0, 1, 3), False)
        trim.face('303b46', [(*b, top(b)+.25), (*a, top(a)+.25), (*a, top(a)-.2), (*b, top(b)-.2)])
        trim.face(DARK, [(*a, top(a)-.2), (*p, top(p)-.05), (*q, top(q)-.05), (*b, top(b)-.2)])
        trim.face('303b46', [(*p, top(p)+.25), (*q, top(q)+.25), (*q, top(q)-.05), (*p, top(p)-.05)])
    for a, p, f in ((o[0], n[0], -1), (o[-1], n[-1], 1)):
        trim.face('303b46', [(*a, top(a)+.25), (*p, top(p)+.25), (*p, top(p)-.1), (*a, top(a)-.1)][::f])
    # Tall slots of light in the curved wall.
    for bay in edges(plan):
        if 2.4 < bay.width < 3.6:
            bay.panel(trim, DARK, bay.width/2-.3, .6, 1.1, 5, .03)
            bay.panel(glow, 'c9b78f', bay.width/2-.22, .44, 1.2, 4.9, .05)


def pit_hall():
    """Round hall over the preserved pit."""
    n = 32
    bands = [(-2.5, .55, '55575a'), (.55, 1.25, '9b8f78'), (1.25, 2.1, 'a88a62'), (2.1, 3.1, '93704f'), (3.1, 4.1, '815f45'), (4.1, 5, '705642')]
    plan = circle(PIT, RADIUS, n)
    wave = lambda i, k: 0 if k in (0, len(bands)) else .13*sin(2*pi*i*(2+k % 3)/n+k*1.7)
    for k, (lo, hi, c) in enumerate(bands):
        for i in range(n):
            a, b = plan[i], plan[(i+1) % n]
            stone.face(shade(c, .05), [(*a, lo+wave(i, k)), (*b, lo+wave(i+1, k)), (*b, hi+wave(i+1, k+1)), (*a, hi+wave(i, k+1))])
    # Clerestory, eave and a low cone with a lantern for daylight.
    glass = circle(PIT, RADIUS-.35, n)
    for i, bay in enumerate(edges(glass)):
        bay.panel(glow if i % 5 == 0 else trim, rng.choice(TINTS), 0, bay.width, 5, 5.75, 0)
        bay.panel(trim, '777c78', 0, .08, 5, 5.75, .04)
    ring(stone, CONC, circle(PIT, RADIUS+.12, n), glass, 4.95, 5.1, False)
    ring(trim, METAL, circle(PIT, RADIUS+.9, n), circle(PIT, RADIUS-.6, n), 5.75, 6)
    rim, neck = circle(PIT, RADIUS+.9, n), circle(PIT, 1.5, n)
    for i in range(n):
        j = (i+1) % n
        trim.face('626a6e' if i % 2 else '697175', [(*rim[i], 6), (*rim[j], 6), (*neck[j], 7.1), (*neck[i], 7.1)])
        if i % 2 == 0:
            beam(trim, '5d6260', (*rim[i], 6.06), (*neck[i], 7.16), .07, .08, (0, 1, 3), False)
    solid(trim, '5c6468', circle(PIT, 1.55, 16), 7, 7.2)


def yard():
    """Pale court in front of the door with low planting along the wall."""
    plan = ccw([(-3.1, -9), (-4.4, -17.4), (.8, -18.4), (2.4, -24.4), (13, -24.4), (15.4, -18), (16.4, -14), (13, -12.6), (6.4, -9.4)])
    solid(stone, 'b9a58d', plan, -2.5, .06)
    for x, y in ((-2.4, 11.6), (5.2, 11.9), (6.6, 12.4), (8, 12.6), (9.6, 12.9), (11.2, 13.1), (12.6, 13.4)):
        for k in range(3):
            q = circle((x+rng.uniform(-.4, .4), y+rng.uniform(-.3, .3)), rng.uniform(.4, .62), 6, k)
            h = rng.uniform(.45, .85)
            for a, b in zip(q, q[1:]+q[:1]):
                stone.face(shade('5b6438', .12), [(*a, 0), (*b, 0), (x, y, h+.1)])
    for x, y in ((-1.8, 14.2), (13.4, 15.4)):
        trim.box('4c504e', x, y, .16, .16, 0, .75)
        glow.box('f1dfb6', x, y, .2, .2, .75, .95)


if __name__ == '__main__':
    start()
    mats = stone, trim, glow = kit.finishes('Earth walls')
    main_hall()
    wing()
    pit_hall()
    yard()
    export('ancient-yeoncheon-jeongokri', mats)
