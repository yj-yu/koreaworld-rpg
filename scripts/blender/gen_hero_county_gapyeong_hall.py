"""Gapyeong County Office, first building. Run build-bespoke.mjs county-gapyeong-hall.

Metres, +X east, +Y north. Three wings bend around a forecourt that opens to
the east, like a wide letter C. Glazed stairs fill the joints between them.
The bent plan is mapped, shortened 4 m at the south lane. The rounded stair
cores, raised middle roof, roof gardens, skylight, ribbed roof and the curved
canopy in the yard follow a satellite picture. Five storeys, cladding, window
bands, porch and all heights are estimates.
"""
from math import atan2, cos, pi, sin

from civic_block_kit import Bay, Block, bays, rect, shade, solid

BASE, STEP, EAVE = -8, 3.8, 19
PALE, WARM, BRICK, STEEL = 'd9d5ca', 'c9bda8', '9a7460', 'a9b0b2'
PLAN = [(-4.7, -31), (2.1, -62.5), (20.3, -58.8), (12.5, -26.2), (10.2, -21.5), (5.7, -23.4), (1.6, -18.2), (5.4, -14.9),
        (-9.3, 4.1), (-6.9, 8.1), (-9.3, 13.5), (-7.1, 40.8), (-4, 41), (-2.1, 45.2), (15.8, 59.6), (12, 65.4),
        (16.3, 65.7), (17, 69.2), (14.7, 71.1), (10.4, 69.2), (6.1, 73.7), (-16.1, 55.6), (-19.9, 55.3),
        (-22.3, 52.3), (-21.6, 48.3), (-28.7, 9.3), (-29.4, 3.6), (-25.6, -.4), (-12.4, -20.4), (-5.2, -24.5)]
LONG, JOINT, TURRET = {0, 2, 7, 13, 20, 24, 27}, {3, 4, 5, 6, 8, 9, 11, 12}, {15, 16, 17, 18}
k = Block('Gapyeong county office', 181)


def wings():
    edges = bays(PLAN)
    for i, bay in enumerate(edges):
        w = bay.width
        bay.panel(k.skin, '98948a', 0, w, BASE, 0)
        if i in LONG:
            # Brick ground floor, then light window bands up to the eaves.
            k.punched(bay, 0, 1, STEP, .85, 2.85, 3.5, 2.4, BRICK, .35, .28)
            k.ribbon(bay, STEP, 4, STEP, .95, 2.75, 3.3, PALE, None, .22, 1.3)
            for f in range(1, 5):
                bay.ledge(k.skin, WARM, 0, w, f*STEP-.16, f*STEP+.14, .22)
            n = round(w/9)
            for j in range(1, n):
                bay.ledge(k.skin, PALE, j*w/n-.3, .6, STEP, EAVE, .3)
        elif i == 1:
            # South gable: solid flanks around a tall window.
            for u, v in ((0, 6.6), (w-6.6, 6.6)):
                bay.panel(k.skin, BRICK, u, v, 0, STEP)
                bay.panel(k.skin, WARM, u, v, STEP, EAVE)
            k.curtain(bay, 0, EAVE, STEP, 1.35, .35, cap=.18, x0=6.6, x1=w-6.6)
            bay.ledge(k.skin, PALE, 0, w, STEP-.16, STEP+.14, .22)
        elif i == 10:
            for a, b in ((0, 6.4), (21, w)):
                part = Bay(bay.at(a, 0)[:2], bay.at(b, 0)[:2])
                k.punched(part, 0, 1, STEP, .85, 2.85, 3.2, 2.2, BRICK, .4, .28)
                k.ribbon(part, STEP, 4, STEP, .95, 2.75, 3, PALE, None, .25, .8)
        elif i in JOINT:
            k.curtain(bay, 0, EAVE, STEP, 1.5, .45, cap=.14)
        else:
            bay.panel(k.skin, BRICK if i in TURRET or i in (14, 19) else WARM, 0, w, 0, EAVE)
            if w > 3.4:
                for f in range(5):
                    k.pane(bay, w/2-.5, 1, f*STEP+1, f*STEP+2.7, .03, .4, 0)
                    bay.ledge(k.skin, STEEL, w/2-.62, 1.24, f*STEP+2.7, f*STEP+2.82, .2)


def entrance():
    """Tall frame, glazed hall and round-ended porch in the hollow of the C."""
    bay = bays(PLAN)[10]
    hall = Bay(bay.at(6.4, 0, 1.6)[:2], bay.at(21, 0, 1.6)[:2])
    k.curtain(hall, 0, STEP, STEP, 1.6, .85)
    k.curtain(hall, STEP, EAVE-.4, STEP, 1.62, .4, cap=.2)
    for u in (0, 13.6):
        solid(k.skin, WARM, [hall.at(u, 0, .5)[:2], hall.at(u+1, 0, .5)[:2], hall.at(u+1, 0, -1.7)[:2], hall.at(u, 0, -1.7)[:2]],
              BASE, EAVE-.4)
    head = [hall.at(0, 0, .5)[:2], hall.at(14.6, 0, .5)[:2], hall.at(14.6, 0, -2.4)[:2], hall.at(0, 0, -2.4)[:2]]
    solid(k.skin, WARM, head, EAVE-.4, EAVE+3.2, bottom=True)
    hall.panel(k.skin, shade(WARM, .85), 1.4, 11.8, EAVE+.4, EAVE+1.5, .52)
    k.doors(hall, 4.2, 6.2, 2.7, 0, .3)
    # Porch slab with a curved nose toward the forecourt.
    nose = [hall.at(7.3+7.6*cos(t), 0, .2+7.4*sin(t))[:2] for t in [pi-pi*i/10 for i in range(11)]]
    nose = nose+[hall.at(14.9, 0, .1)[:2], hall.at(-.3, 0, .1)[:2]]
    solid(k.skin, 'e0dcd2', nose, 4, 4.55, bottom=True)
    solid(k.skin, 'aaa69b', [hall.at(u, 0, d)[:2] for u, d in ((-1, 8.6), (15.6, 8.6), (15.6, -1), (-1, -1))], BASE, .02)
    for u, d in ((2.2, 4.4), (7.3, 6.7), (12.4, 4.4)):
        x, y, _ = hall.at(u, 0, d)
        k.skin.box('cfcabd', x, y, .55, .55, BASE, 4)
    for u, d in ((3.6, 2.6), (7.3, 2.6), (11, 2.6), (5.4, 5), (9.2, 5)):
        x, y, _ = hall.at(u, 0, d)
        k.lamp.box('efe0bb', x, y, .7, .7, 3.92, 3.99)
    for j in range(5):
        hall.panel(k.skin, shade('b3aea3', 1-.06*(j % 2)), -1, 16.6, BASE, -.15*j, 8.6+.36*j+.36)
        k.skin.face('b9b4a9', [hall.at(-1, -.15*j, 8.6+.36*j), hall.at(-1, -.15*j, 8.96+.36*j), hall.at(15.6, -.15*j, 8.96+.36*j),
                               hall.at(15.6, -.15*j, 8.6+.36*j)])
    for u in (-4, -5.8, -7.6):
        x, y, _ = hall.at(u, 0, 7)
        k.skin.box('d9dcdc', x, y, .13, .13, BASE, 10)
    x, y, _ = hall.at(21, 0, 5)
    k.skin.box('a39f95', x, y, 3, 8, BASE, .5)
    k.skin.box('5f7049', x, y, 2.5, 7.5, .45, 1.05)


def tile(color, plan, z, step=2.4):
    """Convex roof piece cut in strips, so covered parts can be dropped alone."""
    lo, hi = min(p[1] for p in plan), max(p[1] for p in plan)
    n = max(1, round((hi-lo)/step))

    def cut(pts, y, keep):
        out = []
        for a, b in zip(pts, pts[1:]+pts[:1]):
            ina, inb = (a[1]-y)*keep >= 0, (b[1]-y)*keep >= 0
            if ina:
                out.append(a)
            if ina != inb:
                t = (y-a[1])/(b[1]-a[1])
                out.append((a[0]+(b[0]-a[0])*t, y))
        return out
    for i in range(n):
        part = cut(cut(plan, lo+(hi-lo)*i/n, 1), lo+(hi-lo)*(i+1)/n, -1)
        if len(part) > 2:
            k.skin.face(color, [(x, y, z) for x, y in part])


def parapet(rise, color, t=.35):
    e, n = bays(PLAN), len(PLAN)
    inner = []
    for i in range(n):
        a, b = e[i-1], e[i]
        m = -t/max(.3, 1+a.out.dot(b.out))
        inner.append((PLAN[i][0]+(a.out.x+b.out.x)*m, PLAN[i][1]+(a.out.y+b.out.y)*m))
    for i in range(n):
        a, b, c, d = PLAN[i], PLAN[(i+1) % n], inner[(i+1) % n], inner[i]
        k.skin.wall(a, b, EAVE, EAVE+rise, color, color)
        k.skin.wall(c, d, EAVE, EAVE+rise, shade(color, .7), shade(color, .85))
        k.skin.face(shade(color, 1.07), [(*p, EAVE+rise) for p in (a, b, c, d)])


def stadium(a, b, r, n=9):
    t = atan2(b[1]-a[1], b[0]-a[0])
    return [(c[0]+r*cos(u), c[1]+r*sin(u)) for c, s in ((b, t-pi/2), (a, t+pi/2)) for u in [s+pi*i/n for i in range(n+1)]]


def core(a, b, r, top, color, barrel=0):
    """Round-ended stair core, taller than the wings."""
    plan = stadium(a, b, r)
    for i, bay in enumerate(bays(plan)):
        w = bay.width
        bay.panel(k.skin, WARM, 0, w, BASE, top)
        if w < 3 and i % 2 == 0:
            for f in range(5):
                k.pane(bay, .15, w-.3, f*STEP+1, f*STEP+2.9, .03, .35, .05)
        bay.panel(k.skin, shade(PALE, 1.04), 0, w, top-.7, top+.35, .12)
        k.skin.face('6d6a63', [bay.at(0, top-.7), bay.at(w, top-.7), bay.at(w, top-.7, .12), bay.at(0, top-.7, .12)][::-1])
    if not barrel:
        k.skin.face(color, [(*p, top+.35) for p in plan])
        ring = stadium(a, b, r-.5)
        k.skin.face(shade(color, .93), [(*p, top+.37) for p in ring])
        return
    t = atan2(b[1]-a[1], b[0]-a[0])
    c, s = cos(t), sin(t)
    at = lambda u, v, z: (a[0]+u*c-v*s, a[1]+u*s+v*c, z)
    length = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
    m = 8
    vs = [-r*cos(pi*i/m) for i in range(m+1)]
    us = lambda v: max(0, r*r-v*v)**.5
    for v0, v1 in zip(vs, vs[1:]):
        z0, z1 = (top+.35+barrel*(1-(v/r)**2) for v in (v0, v1))
        e0, e1 = us(v0), us(v1)
        q = 6
        for j in range(q):
            f0, f1 = j/q, (j+1)/q
            pt = lambda f, e, v, z: at(-e+(length+2*e)*f, v, z)
            k.skin.face(color if j % 2 else shade(color, 1.07), [pt(f0, e0, v0, z0), pt(f1, e0, v0, z0), pt(f1, e1, v1, z1), pt(f0, e1, v1, z1)])


def garden():
    """Planted roof terraces on the west side and on the bent wing."""
    z = EAVE+.32
    tile('7d8264', [(-28.2, 10), (-20.8, 10.2), (-19.2, 41), (-22.4, 43.5)], z)
    for x, y, w, d in ((-26.6, 13.4, 2.6, 4.6), (-23.6, 25.4, 2.4, 5), (-22.4, 32, 2, 4), (-21.4, 38.4, 1.4, 4)):
        solid(k.skin, '66734a', rect(x, y, w, d), z, z+.55)
    solid(k.skin, 'b8b3a6', rect(-23.4, 19, 3, 3.6), z, z+.2)
    solid(k.skin, 'b8b3a6', rect(-22, 28.6, 2, 10), z, z+.12)
    for a, b in (((-20.7, 10.4), (-19.4, 41)), ((-23.6, 21.6), (-22.6, 37))):
        bay = Bay(a, b)
        n = round(bay.width/2.2)
        for i in range(n+1):
            x, y, _ = bay.at(bay.width*i/n, 0)
            k.skin.box('eceae4', x, y, .1, .1, z, z+1.5)
        for h in (.75, 1.42):
            for e, d in ((bay, .05), (Bay(b, a), .05)):
                e.panel(k.skin, 'eceae4', 0, e.width, z+h, z+h+.09, d)
    wing = [(-24.6, -1.4), (-12.4, -19.6), (1.2, -17.6), (4.4, -14.9), (-9.9, 3.4)]
    tile('74704f', wing, z)
    line = ((-18.5, -1.4), (-13.4, -7), (-7.2, -11.1), (-4.6, -15.3))
    for i, (p, q) in enumerate(zip(line, line[1:])):
        bay = Bay(p, q)
        w = bay.width
        solid(k.skin, '9b7b60', [bay.at(-.4, 0, 1)[:2], bay.at(w+.4, 0, 1)[:2], bay.at(w+.4, 0, -1)[:2], bay.at(-.4, 0, -1)[:2]], z, z+.12+.03*i)
    for x, y, r in ((-10.3, -.9, 1.7), (-18.5, -6, 1.4), (-13.4, -15.3, 1.5), (-4, -11, 1.3), (-.8, -15.2, 1.2), (-16, -10.4, 1),
                    (-20.4, -2.6, 1), (-6, -5.2, 1.1), (-10, -14.6, .8), (-1.6, -9.6, .7)):
        solid(k.skin, k.rng.choice(['5c6b42', '6a7449', '7a7448']), [(x+r*cos(pi*i/3), y+r*sin(pi*i/3)) for i in range(6)], z, z+r*1.1)


def south_wing():
    c, s = .978, .21
    at = lambda u, v: (-4.7+u*c+v*s, -31+u*s-v*c)
    box = lambda color, u0, u1, v0, v1, lo, hi: solid(k.skin, color, [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)], lo, hi)
    z = EAVE+.32
    tile('c6c8c3', [(-4.4, -30.6), (12.2, -26.4), (9.9, -21.9), (5.7, -22.9), (-4.9, -24.2)], z)
    tile('c6c8c3', [at(.4, 11.8), at(17.2, 11.8), at(17.2, 0), at(.4, 0)], z)
    tile('70777a', [at(.2, 32), at(17.4, 32), at(17.4, 0), at(.2, 0)], EAVE+.05)
    # Dark square roof light with a pale curb.
    box('dcdcd6', 8, 15.2, .8, 7.4, z, z+.8)
    q = [at(8.3, 7.1), at(14.9, 7.1), at(14.9, 1.1), at(8.3, 1.1)]
    k.glass.face(['41565e', '41565e', '5d747a', '5d747a'], [(*p, z+.84) for p in q])
    for i in range(1, 4):
        q = [at(8.3+1.65*i-.05, 7.1), at(8.3+1.65*i+.05, 7.1), at(8.3+1.65*i+.05, 1.1), at(8.3+1.65*i-.05, 1.1)]
        k.skin.face('9aa2a2', [(*p, z+.88) for p in q])
    tile('80705f', [at(.4, 19.4), at(17.2, 19.4), at(17.2, 11.8), at(.4, 11.8)], z)
    box('d9d8d2', 11.8, 15.8, 11.8, 14.4, z, z+1.7)
    box('c9c9c2', 9, 17, 17.4, 19.2, z, z+.7)
    for i, u in enumerate((3, 5, 7)):
        x, y = at(u, 13.4)
        k.skin.box('6c7a52', x, y, 1.5, 1.3, z, z+.8+.2*(i % 2))
    # Ribbed metal roof at the south end.
    n = 14
    for i in range(n):
        u0, u1 = .5+16.6*i/n, .5+16.6*(i+1)/n
        q = [at(u0, 31.6), at(u1, 31.6), at(u1, 19.4), at(u0, 19.4)]
        k.skin.face('8d9595' if i % 2 else '838b8c', [(*p, z+h) for p, h in zip(q, (.2, .2, 1, 1))])
        q = [at(u1-.09, 31.6), at(u1+.03, 31.6), at(u1+.03, 19.4), at(u1-.09, 19.4)]
        k.skin.face('b4bbba', [(*p, z+h) for p, h in zip(q, (.3, .3, 1.1, 1.1))])
    for u, r in ((.5, 0), (17.1, 1)):
        q = [(*at(u, 19.4), z-.3), (*at(u, 31.6), z-.3), (*at(u, 31.6), z+.2), (*at(u, 19.4), z+1)]
        k.skin.face('7b8384', q[::-1] if r else q)
    q = [at(.5, 19.4), at(17.1, 19.4)]
    k.skin.face('7b8384', [(*q[1], z), (*q[0], z), (*q[0], z+1), (*q[1], z+1)])


def turret(x, y, r, lo, hi):
    ring = [(x+r*cos(pi*i/7), y+r*sin(pi*i/7)) for i in range(14)]
    solid(k.skin, 'e4e2d9', ring, lo, hi)
    inner = [(x+(r-.55)*cos(pi*i/7), y+(r-.55)*sin(pi*i/7)) for i in range(14)]
    k.skin.face('c3c2b6', [(*p, hi+.03) for p in inner])


def canopy():
    """Curved white shelter between the yard and the road."""
    line = [(25.8, 13.5), (28.8, 8), (32, 2), (34.6, -5), (36, -13)]
    n = len(line)
    side = []
    for i, p in enumerate(line):
        a, b = line[max(0, i-1)], line[min(n-1, i+1)]
        d = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
        side.append(((b[1]-a[1])/d, -(b[0]-a[0])/d))
    lo, hi = 1.6, 1.95
    for i in range(n-1):
        p, q, u, v = line[i], line[i+1], side[i], side[i+1]
        w = 2.8
        r = [(p[0]+u[0]*w, p[1]+u[1]*w), (q[0]+v[0]*w, q[1]+v[1]*w), (q[0]-v[0]*w, q[1]-v[1]*w), (p[0]-u[0]*w, p[1]-u[1]*w)]
        solid(k.skin, 'e9e8e2', r[::-1], lo, hi, bottom=True)
    for i, (p, u) in enumerate(zip(line, side)):
        for s in (-2, 2):
            k.skin.box('bfc2c0', p[0]+u[0]*s, p[1]+u[1]*s, .18, .18, BASE, lo)
        if i < n-1:
            q = line[i+1]
            k.lamp.box('efe2bf', (p[0]+q[0])/2, (p[1]+q[1])/2, .5, .5, lo-.06, lo)


def roof():
    z = EAVE+.05
    parapet(1.05, PALE)
    # Base roof in convex pieces, white in the north.
    tile('dcdad2', [(-7.1, 41), (-2.1, 45.4), (15.4, 59.6), (12, 65.4), (6.1, 73.2), (-16.1, 55.2), (-22, 48.4)], z)
    tile('8e8f89', [(-28.6, 9.3), (-9.4, 13.5), (-7.3, 41), (-21.6, 48.2)], z)
    tile('8e8f89', [(-29.2, 3.6), (-25.6, -.2), (-9.4, 4.1), (-7.1, 8.1), (-9.4, 13.4), (-28.6, 9.3)], z)
    tile('8e8f89', [(-25.4, -.4), (-12.4, -20.2), (1.6, -18), (5.2, -14.9), (-9.3, 4)], z)
    tile('8e8f89', [(-12.2, -20.4), (-5.2, -24.3), (5.7, -23.2), (1.6, -18.2)], z)
    # Stair turret at the north end rises above the roof.
    cap = [(12, 65.4), (16.3, 65.7), (17, 69.2), (14.7, 71.1), (10.4, 69.2)]
    solid(k.skin, 'e4e2d9', cap, EAVE, EAVE+3)
    solid(k.skin, '4c5456', rect(7.5, 57, 2.2, 1.8), EAVE, EAVE+1.6)
    for i in range(3):
        solid(k.skin, 'cfcdc4', rect(1.5+4*i, 55.5+3.4*i, 1, 1), EAVE, EAVE+.7)
    # Raised white block of the middle wing.
    block = [(-20.5, 9.7), (-10, 11.6), (-7.6, 40.6), (-18.8, 41.6)]
    for bay in bays(block):
        bay.panel(k.skin, 'e1dfd7', 0, bay.width, EAVE, EAVE+2.7)
        for j in range(1, round(bay.width/4)):
            bay.panel(k.skin, 'b9b6ac', j*4, .06, EAVE, EAVE+2.5, .02)
    tile('e9e6df', block, EAVE+2.7)
    for x, y in ((-14, 34), (-13.4, 26), (-15, 17)):
        solid(k.skin, 'cbc8be', rect(x, y, 1.4, 1.4), EAVE+2.7, EAVE+3.5)
    core((-16.6, 52.9), (-4.6, 42.7), 3.4, EAVE+4, 'eeece6')
    core((-25.9, 3.7), (-10.9, 7.5), 4.15, EAVE+3.6, '6d8593', 1.3)
    garden()
    south_wing()
    turret(.5, -22.5, 2.9, BASE, EAVE+3.2)
    solid(k.skin, 'e4e2d9', [(-5, -19), (-3.4, -20.4), (-1.2, -21.4), (-2.6, -19.6), (-4.2, -18)], EAVE, EAVE+2.4)
    canopy()


wings()
entrance()
roof()
k.save('county-gapyeong-hall')
