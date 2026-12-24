"""Main control tower of Incheon airport, 100.4 m, between the two aprons.

Metres in the frame of the tower: +X east-northeast, +Y north-northwest along
the broad side. The model is turned into the map frame at the end. A newspaper
report gives the height, 22 floors, the long octagon of the head and its deep
blue glass. The outline at each height is read from the shadow and the lean of
the tower in a satellite picture, as is the ground plan. Storeys, glazing bars, joints, doors and the
two low buildings at the foot are estimates.
"""
from math import cos, pi, radians, sin

from civic_block_kit import Bay, Block, bays, rect, shade, solid

TURN = radians(34.5)
CONCRETE, WHITE, STEEL, DARK = 'cfd0cb', 'e2e4e2', '9fb0ae', '3b464c'
BLUE = ['23415c', '2b4d69', '1f3a53', '31566f', '284862']


def octagon(b, a, c):
    """Counterclockwise plan, b along x and a along y, corners cut by c."""
    return rect(0, 0, b, a, c)


def loft(mat, low, high, z0, z1, color, top=None):
    """Join two plans of eight corners. The colour may fade upward."""
    top = top or color
    for i in range(8):
        k = (i+1) % 8
        mat.face([color, color, top, top], [(*low[i], z0), (*low[k], z0), (*high[k], z1), (*high[i], z1)])


def ringed(mat, plan, z0, z1, out, color):
    """Belt standing out from a plan, with its top and underside."""
    wide = []
    e = bays(plan)
    for i in range(8):
        p, q = e[i-1].out, e[i].out
        k = out/(1+p.dot(q))
        wide.append((plan[i][0]+(p.x+q.x)*k, plan[i][1]+(p.y+q.y)*k))
    loft(mat, wide, wide, z0, z1, color)
    for i in range(8):
        k = (i+1) % 8
        mat.face(shade(color, 1.05), [(*wide[i], z1), (*wide[k], z1), (*plan[k], z1), (*plan[i], z1)])
        mat.face(shade(color, .6), [(*plan[i], z0), (*plan[k], z0), (*wide[k], z0), (*wide[i], z0)])
    return wide


def between(p, q, t):
    return [(u[0]+(v[0]-u[0])*t, u[1]+(v[1]-u[1])*t) for u, v in zip(p, q)]


def glazed(b, low, high, z0, z1, rows, module, bar=.16, lit=.12, depth=.14):
    """Glass skin between two plans with standing bars and floor lines."""
    for i in range(8):
        j = (i+1) % 8
        side = Bay(low[i], low[j])
        n = max(1, round(side.width/module))
        out = side.out
        for r in range(rows):
            for k in range(n):
                q = []
                for s, t in ((k, r), (k+1, r), (k+1, r+1), (k, r+1)):
                    ring = between(low, high, t/rows)
                    p, w = ring[i], ring[j]
                    q.append((p[0]+(w[0]-p[0])*s/n, p[1]+(w[1]-p[1])*s/n, z0+(z1-z0)*t/rows))
                tint = b.rng.choice(BLUE)
                (b.lamp if b.rng.random() < lit else b.glass).face([tint]*2+[shade(tint, 1.35)]*2, q)
        for k in range(n+1):
            p0 = (low[i][0]+(low[j][0]-low[i][0])*k/n, low[i][1]+(low[j][1]-low[i][1])*k/n)
            p1 = (high[i][0]+(high[j][0]-high[i][0])*k/n, high[i][1]+(high[j][1]-high[i][1])*k/n)
            u, o = side.u*bar/2, out*depth
            f = [(p0[0]-u.x+o.x, p0[1]-u.y+o.y, z0), (p0[0]+u.x+o.x, p0[1]+u.y+o.y, z0),
                 (p1[0]+u.x+o.x, p1[1]+u.y+o.y, z1), (p1[0]-u.x+o.x, p1[1]-u.y+o.y, z1)]
            b.skin.face(STEEL, f)
            for s in (0, 1):
                e, g = f[0+s], f[3-s]
                q = [e, g, (g[0]-o.x, g[1]-o.y, z1), (e[0]-o.x, e[1]-o.y, z0)]
                b.skin.face(shade(STEEL, .75), q[::-1] if s else q)
    for r in range(1, rows):
        ringed(b.skin, between(low, high, r/rows), z0+(z1-z0)*r/rows-.09, z0+(z1-z0)*r/rows+.09, depth, STEEL)


def shaft(b):
    """Cast concrete shaft, broad on two sides and thinner toward the top."""
    sk = b.skin
    levels = [(-3, 9.4, 11.2), (5, 9.2, 11), (22, 8.6, 10.8), (40, 7.8, 10.7), (52, 6.9, 10.7), (62.5, 6.7, 10.8)]

    def plan(z):
        for (z0, b0, a0), (z1, b1, a1) in zip(levels, levels[1:]):
            if z <= z1:
                t = (z-z0)/(z1-z0)
                return octagon(b0+(b1-b0)*t, a0+(a1-a0)*t, 1.7)
    zs = [-3, 0]+[2.9*i for i in range(1, 22)]+[62.5]
    for i, (z0, z1) in enumerate(zip(zs, zs[1:])):
        c = shade(CONCRETE, b.rng.uniform(.965, 1.02))
        loft(sk, plan(z0), plan(z1), z0, z1, c)
        if z0 > 0:
            # Dark construction joint of each lift.
            p, e = plan(z0), bays(plan(z0))
            for bay in e:
                bay.panel(sk, '9c9f9b', 0, bay.width, z0-.05, z0+.05, .015)
    # Slots of the stair on the broad sides and small lights on the narrow ones.
    for i in range(1, 21):
        z = 2.9*i
        p, q = plan(z+.5), plan(z+2.4)
        for side, wide, at in ((1, .75, .5), (5, .75, .5), (3, .5, .3), (7, .5, .7)):
            lo, hi = Bay(p[side], p[(side+1) % 8]), Bay(q[side], q[(side+1) % 8])
            u, v = lo.width*at, hi.width*at
            for w, d, mat, c in ((wide+.16, .03, sk, '8d9391'), (wide, .05, b.lamp if b.rng.random() < .3 else b.glass, '3b5568')):
                mat.face([c]*2+[shade(c, 1.2)]*2, [lo.at(u-w/2, z+.5, d), lo.at(u+w/2, z+.5, d), hi.at(v+w/2, z+2.4, d), hi.at(v-w/2, z+2.4, d)])


def head(b):
    sk = b.skin
    neck = octagon(6.7, 10.8, 1.7)
    low0, low1 = octagon(11.6, 11.8, 2.3), octagon(12, 12, 2.3)
    mid0, mid1 = octagon(12, 15.4, 3), octagon(12.2, 15.8, 3)
    # Soffit, then the glazed service floors.
    for i in range(8):
        k = (i+1) % 8
        sk.face([shade(CONCRETE, .7)]*2+[shade(CONCRETE, .5)]*2, [(*neck[i], 61), (*neck[k], 61), (*low0[k], 62.6), (*low0[i], 62.6)])
    ringed(sk, low0, 62.6, 63.3, .25, WHITE)
    glazed(b, low0, low1, 63.3, 71.2, 3, 1.55)
    ringed(sk, low1, 71.2, 71.6, .2, WHITE)
    for i in range(8):
        k = (i+1) % 8
        sk.face([shade(CONCRETE, .6)]*2+[shade(CONCRETE, .85)]*2, [(*low1[i], 71.6), (*low1[k], 71.6), (*mid0[k], 72.6), (*mid0[i], 72.6)])
    ringed(sk, mid0, 72.6, 73.5, .22, WHITE)
    glazed(b, mid0, between(mid0, mid1, .5), 73.5, 76.7, 1, 1.75)
    ringed(sk, between(mid0, mid1, .5), 76.7, 77.6, .22, WHITE)
    glazed(b, between(mid0, mid1, .5), mid1, 77.6, 80.6, 1, 1.75)
    ringed(sk, mid1, 80.6, 81.5, .22, WHITE)
    # Gallery round the control room with its rail.
    deck = ringed(sk, mid1, 81.5, 81.8, 1.05, WHITE)
    for bay in bays(deck):
        n = max(1, round(bay.width/1.5))
        for h in (82.3, 82.85):
            bay.ledge(sk, 'c7cccb', 0, bay.width, h, h+.06, .05)
        for k in range(n+1):
            bay.ledge(sk, 'c7cccb', min(max(0, bay.width*k/n-.03), bay.width-.06), .06, 81.8, 82.9, .06)
    # Control room: panes lean outward under a broad square roof.
    room0, room1 = octagon(11.6, 15.6, 3), octagon(15, 16.2, 2.6)
    sk.face('6f7776', [(*p, 81.8) for p in mid1])
    loft(sk, room0, room0, 81.8, 82.7, shade(WHITE, .9))
    for i in range(8):
        j = (i+1) % 8
        base = Bay(room0[i], room0[j])
        n = max(1, round(base.width/2.3))
        for k in range(n):
            q = [(r[i][0]+(r[j][0]-r[i][0])*s/n, r[i][1]+(r[j][1]-r[i][1])*s/n, z)
                 for r, s, z in ((room0, k, 82.7), (room0, k+1, 82.7), (room1, k+1, 88.4), (room1, k, 88.4))]
            b.glass.face(['1d3850']*2+['3f6782']*2, q)
            # Slim line of lamps at the ceiling of the room.
            f = [tuple(q[0][m]+(q[3][m]-q[0][m])*t for m in range(3)) for t in (.9, .97)]
            g = [tuple(q[1][m]+(q[2][m]-q[1][m])*t for m in range(3)) for t in (.9, .97)]
            o = base.out*.05
            b.lamp.face('b9b49c', [(p[0]+o.x, p[1]+o.y, p[2]) for p in (f[0], g[0], g[1], f[1])])
        for k in range(n+1):
            p = [(r[i][0]+(r[j][0]-r[i][0])*k/n, r[i][1]+(r[j][1]-r[i][1])*k/n) for r in (room0, room1)]
            u, o = base.u*.09, base.out*.12
            sk.face(WHITE, [(p[0][0]-u.x+o.x, p[0][1]-u.y+o.y, 82.7), (p[0][0]+u.x+o.x, p[0][1]+u.y+o.y, 82.7),
                            (p[1][0]+u.x+o.x, p[1][1]+u.y+o.y, 88.4), (p[1][0]-u.x+o.x, p[1][1]-u.y+o.y, 88.4)])
    roof = octagon(16.9, 17.4, .5)
    for i in range(8):
        k = (i+1) % 8
        sk.face([shade(WHITE, .5)]*2+[shade(WHITE, .7)]*2, [(*room1[i], 88.4), (*room1[k], 88.4), (*roof[k], 89), (*roof[i], 89)])
    loft(sk, roof, roof, 89, 89.9, WHITE)
    ringed(sk, roof, 89.9, 90.15, .12, DARK)
    sk.face('a9aeab', [(*p, 90.05) for p in roof])


def drum(mat, x, y, r0, r1, z0, z1, color, n=20, cap=True):
    a = [(cos(2*pi*i/n), sin(2*pi*i/n)) for i in range(n)]
    for i in range(n):
        p, q = a[i], a[(i+1) % n]
        c = shade(color, .96+.05*(i % 2))
        mat.face(c, [(x+r0*p[0], y+r0*p[1], z0), (x+r0*q[0], y+r0*q[1], z0), (x+r1*q[0], y+r1*q[1], z1), (x+r1*p[0], y+r1*p[1], z1)])
    if cap:
        mat.face(color, [(x+r1*p[0], y+r1*p[1], z1) for p in a])


def crown(b):
    """Round roof deck, the drum and the white cover of the surface radar."""
    sk = b.skin
    drum(sk, 0, .3, 6.3, 6.1, 90.05, 90.9, '59646a', 24)
    for i in range(16):
        t = 2*pi*i/16
        sk.box('c7cccb', 6*cos(t), .3+6*sin(t), .07, .07, 90.9, 91.95)
        u = 2*pi*(i+1)/16
        side = Bay((6*cos(t), .3+6*sin(t)), (6*cos(u), .3+6*sin(u)))
        side.ledge(sk, 'c7cccb', 0, side.width, 91.9, 91.97, .06)
        Bay(side.at(side.width, 0)[:2], side.at(0, 0)[:2]).panel(sk, 'aeb4b2', 0, side.width, 91.4, 91.46)
    drum(sk, 0, .3, 2.3, 2.1, 90.9, 95.1, 'd5d8d5', 16, False)
    drum(sk, 0, .3, 2.1, 2.7, 95.1, 95.5, 'b9bfbd', 16)
    rings = [(2.55*cos(t), 97.85+2.55*sin(t)) for t in [-.75+(pi/2+.75)*k/7 for k in range(8)]]
    for (r0, z0), (r1, z1) in zip(rings, rings[1:]):
        drum(sk, 0, .3, r0, max(r1, .02), z0, z1, 'f0f1ee', 18, False)
    for x, y, h in ((6.6, 6.8, 5.2), (-6.6, 6.8, 4), (-6.6, -6.8, 5), (6.6, -6.8, 3.6), (4.6, -7.4, 2.6)):
        sk.box('dfe2e0', x, y, .1, .1, 90.05, 90.05+h)
        sk.box('8c9492', x, y, .5, .5, 90.05, 90.5)
    for x in (-7.3, 7.3):
        b.lamp.box('d2533f', x, 0, .3, .3, 90.3, 90.75)


def low_house(b, x, y, w, d, h, wall, lit=.25, doors=None):
    plan = rect(x, y, w, d)
    n = max(1, round((h-1)/3.4))
    for i, bay in enumerate(bays(plan)):
        b.ribbon(bay, 0, n, (h-.4)/n, .95, 2.6, 2.4, wall, None, lit, .8, .22)
        bay.panel(b.skin, wall, 0, bay.width, h-.4, h)
        if i == doors:
            b.doors(bay, bay.width/2-2, 4, 2.6)
    b.crown(plan, h, .8, shade(wall, 1.03), '8d928f')
    b.foot(plan, -2.5, .25, '8b8d88')


def foot(b):
    """Two low technical buildings and the glazed link between them and the lift hall."""
    low_house(b, 9.3, -30.2, 15.3, 20.8, 7.4, 'c9cbc6', doors=3)
    low_house(b, 6.4, -12.6, 13, 14.2, 4.4, 'b9bdb9', .5)
    low_house(b, -1.6, 19, 12, 17, 6.6, 'd3d4cf', doors=3)
    # Fan of steel and glass at the entrance of the north house.
    n, c, r = 10, (4.4, 18), 5.6
    for i in range(n):
        t, u = [-pi/2+pi*k/n for k in (i, i+1)]
        arc = [(c[0]+r*cos(k)*.95, c[1]+r*sin(k)) for k in (t, u)]
        side = Bay(*arc)
        side.panel(b.lamp if i % 3 == 1 else b.glass, ['5b7f86']*2+['8fb0b2']*2, 0, side.width, .3, 3.3)
        b.skin.face('8b8d88', [(*arc[0], -2), (*arc[1], -2), (*arc[1], .3), (*arc[0], .3)])
        side.ledge(b.skin, '6fa39b', 0, side.width, 3.25, 3.5, .1)
        side.ledge(b.skin, '6fa39b', 0, .12, .3, 3.3, .1)
        b.glass.face(['6f979b']*2+['a5c3c2']*2, [(*arc[0], 3.5), (*arc[1], 3.5), (c[0], c[1]+r*sin(u)*.35, 6.4), (c[0], c[1]+r*sin(t)*.35, 6.4)])
    for x, y, s in ((4.5, -36, 2.2), (6, -23.5, 2.2)):
        b.coolers(x, y, 3, s, 7.45)
    b.plant(12.6, -30, 5, 4, 7.4, 2.4)
    b.plant(-4, 23, 4, 3.6, 6.6, 2)


def main():
    b = Block('Incheon control tower', 2001, (.5, .55, .55), .62)
    shaft(b)
    head(b)
    crown(b)
    foot(b)
    c, s = cos(TURN), sin(TURN)
    for mat in (b.skin, b.glass, b.lamp):
        mat.vertices = [(p[0]*c-p[1]*s, p[0]*s+p[1]*c, p[2]) for p in mat.vertices]
    b.save('incheon-airport-tower')


if __name__ == '__main__':
    main()
