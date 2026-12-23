"""Gyeonggi Arts Center, Suwon. Metres, +z faces the plaza to the south-southeast.

Grand theatre with its fly tower on the right, small theatre on the left, the
convention hall behind and a low gallery between them, on the mapped outlines.
Green coated flat roofs, the dark ribbed roofs of both halls, the plant and the
glass pyramid on the plaza follow a satellite picture. The front of the grand
theatre, with its wide sloped eaves and two window bands, follows a photograph.
Heights, the small theatre front, side walls and lights are estimates.
"""
from math import hypot

from gen_hero_suwon_station import Kit

STONE, LIGHT, SHADE, GREEN, RIB = 'bfb9aa', 'd2ccbd', '8f897b', '86b58d', '5b5a5c'


def stone_wall(k, bay, lo, hi, course=1.8, joint=4.2):
    """Granite face with shallow joints."""
    w = bay.width
    n = max(1, round(w/joint))
    for i in range(n):
        bay.panel(k.s, k.rng.choice([STONE, STONE, 'c6c0b1', 'b7b1a2']), i*w/n, w/n, lo, hi, .03)
        bay.panel(k.s, SHADE, i*w/n, .07, lo, hi, .05)
    h = lo+course
    while h < hi-.4:
        bay.panel(k.s, 'a39d8f', 0, w, h, h+.06, .06)
        h += course


def volume(k, plan, hi, blank=(), lo=-4.5, cap=.35, roof=GREEN):
    """Stone box on a mapped outline, listed so each wall reads left to right."""
    k.mass(k.s, STONE, plan, lo, hi)
    k.s.face(roof, [(x, -z, hi+.03) for x, z in plan])
    out = []
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = k.edge(a, b)
        if i not in blank:
            stone_wall(k, bay, lo, hi)
        parapet(k, bay, hi, cap)
        out.append(bay)
    return out


def parapet(k, bay, hi, cap=.35, rise=1.1):
    """Low roof wall with a coping, open to the roof inside."""
    w = bay.width
    bay.ledge(k.s, LIGHT, -cap*.8, w+cap*1.6, hi-.3, hi+rise, cap)
    k.s.face(LIGHT, [bay.at(0, hi+rise), bay.at(w, hi+rise), bay.at(w, hi+rise, -.3), bay.at(0, hi+rise, -.3)])
    k.s.face(SHADE, [bay.at(w, hi, -.3), bay.at(0, hi, -.3), bay.at(0, hi+rise, -.3), bay.at(w, hi+rise, -.3)])


def ribbed(k, x0, x1, z0, z1, lo, hi, rows, split):
    """Raised hall box. Dark sheets in shallow folds lie behind its coping."""
    for bay in volume(k, rect(x0, x1, z0, z1), hi, lo=lo, cap=.25, roof='4a4a4c')[:4]:
        for i in range(1, 6):
            bay.panel(k.s, SHADE, i*bay.width/6, .12, lo, hi-.3, .07)
    x0, x1, z0, z1 = x0+1.1, x1-1.1, z0+.9, z1-.9
    d, mid = (z1-z0)/rows, (x0+x1)/2
    spans = [(x0, mid-.8), (mid+.8, x1)] if split else [(x0, x1)]
    for a, b in spans:
        for r in range(rows):
            z = z0+r*d
            top, low = hi+1.05, hi+.35
            # Each sheet falls to the front and ends in a dark step.
            k.s.face(['6d6b6c', '6d6b6c', RIB, RIB], [(a, -(z+d-.25), low), (b, -(z+d-.25), low), (b, -z, top), (a, -z, top)])
            k.s.face('2c2d2f', [(b, -z, hi+.05), (a, -z, hi+.05), (a, -z, top), (b, -z, top)])
            n = max(2, round((b-a)/2.6))
            for i in range(1, n):
                x = a+(b-a)*i/n
                k.s.face('87878a', [(x, -(z+d-.25), low+.05), (x+.1, -(z+d-.25), low+.05), (x+.1, -z, top+.05), (x, -z, top+.05)])
    if split:
        k.box(k.s, GREEN, mid-.55, mid+.55, z0, z1, hi, hi+.5)


def pyramid(k, cx, cz, half, h, base=-.6):
    """Glass pyramid with white bars over the stair to the lower floor."""
    k.box(k.s, 'b9b3a7', cx-half-.4, cx+half+.4, cz-half-.4, cz+half+.4, -3, base+.35)
    c = [(cx-half, cz+half), (cx+half, cz+half), (cx+half, cz-half), (cx-half, cz-half)]
    apex, lo, n = (cx, -cz, h), base+.35, 8

    def on(p, q, u, t):
        x, z = p[0]+(q[0]-p[0])*u, p[1]+(q[1]-p[1])*u
        return (x+(cx-x)*t, -(z+(cz-z)*t), lo+(h-lo)*t)

    def bar(a, b, w, up):
        d = [b[i]-a[i] for i in range(3)]
        e = [d[1]*up[2]-d[2]*up[1], d[2]*up[0]-d[0]*up[2], d[0]*up[1]-d[1]*up[0]]
        m = sum(v*v for v in e)**.5/w*2
        e = [v/m for v in e]
        f = [v*.09 for v in up]
        k.s.face('e4e8e6', [tuple(a[i]-e[i]+f[i] for i in range(3)), tuple(a[i]+e[i]+f[i] for i in range(3)),
                            tuple(b[i]+e[i]+f[i] for i in range(3)), tuple(b[i]-e[i]+f[i] for i in range(3))][::-1])
    for s, (p, q) in enumerate(zip(c, c[1:]+c[:1])):
        nx, ny = [(0, -1), (1, 0), (0, 1), (-1, 0)][s]
        m = (half**2+(h-lo)**2)**.5
        up = (nx*(h-lo)/m, ny*(h-lo)/m, half/m)
        for r in range(n):
            t0, t1 = r/n, (r+1)/n
            cells = n-r
            for i in range(cells):
                u0, u1 = i/cells, (i+1)/cells
                lit = k.rng.random() < .3
                tint = k.rng.choice(['7fa6a2', '6f9893', '8fb3ad', '5f8a88'])
                quad = [on(p, q, u0, t0), on(p, q, u1, t0), on(p, q, u1, t1), on(p, q, u0, t1)]
                (k.l if lit else k.g).face(tint, quad[:3] if r == n-1 else quad)
            if r:
                bar(on(p, q, 0, t0), on(p, q, 1, t0), .09, up)
        for i in range(1, 8):
            u = i/8
            bar(on(p, q, u, 0), on(p, q, u, .97), .09, up)
        bar(on(p, q, 0, 0), apex, .3, up)
        bar(apex, on(p, q, 1, 0), .3, up)
        bar(on(p, q, 0, .008), on(p, q, 1, .008), .3, up)
    # Door frame on the side toward the grand theatre.
    x = cx+half
    k.box(k.s, 'dfe3e1', x-3.2, x+1.4, cz-2.2, cz+2.2, base+2.8, base+3)
    for z in (cz-2.2, cz+2):
        k.box(k.s, 'dfe3e1', x-3.2, x+1.4, z, z+.2, base+.3, base+2.8)
    k.box(k.l, 'b9c2b4', x-1, x+.6, cz-2, cz+2, base+.35, base+2.8)
    for z in (-1, 0, 1):
        k.box(k.s, '4d5557', x+.6, x+.68, cz+z-.04, cz+z+.04, base+.35, base+2.8)


def rect(x0, x1, z0, z1):
    return [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]


def windows(k, bay, u0, u1, n, h, w=1.5, high=2, lit=.3):
    for i in range(n):
        u = u0+(i+.5)*(u1-u0)/n-w/2
        on = k.rng.random() < lit
        bay.panel(k.s, LIGHT, u-.2, w+.4, h-.25, h+high+.2, .09)
        bay.panel(k.l if on else k.g, '7b8583' if on else '3f5159', u, w, h, h+high, .12)


def inset(plan, d):
    """Move every edge of an (x, z) plan inward."""
    n, area = len(plan), sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(plan, plan[1:]+plan[:1]))
    sign, out = (1 if area > 0 else -1), []
    for i, p in enumerate(plan):
        a, b = plan[i-1], plan[(i+1) % n]
        la, lb = hypot(p[0]-a[0], p[1]-a[1]), hypot(b[0]-p[0], b[1]-p[1])
        u = (-(p[1]-a[1])/la*sign, (p[0]-a[0])/la*sign)
        v = (-(b[1]-p[1])/lb*sign, (b[0]-p[0])/lb*sign)
        out.append((p[0]+(u[0]+v[0])*d/(1+u[0]*v[0]+u[1]*v[1]), p[1]+(u[1]+v[1])*d/(1+u[0]*v[0]+u[1]*v[1])))
    return out


def eaves(k, plan, soffit, top, deep=4.5, lo=-4.5, open_=()):
    """Set back stone walls below a wide roof edge that leans inward.

    plan runs with each wall read left to right, as in volume().
    """
    wall, crest, back = inset(plan, deep), inset(plan, 1.9), inset(plan, 2.5)
    n = len(plan)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d, e, f, g, h = plan[i], plan[j], wall[i], wall[j], crest[i], crest[j], back[i], back[j]

        def at(q, z):
            return (q[0], -q[1], z)
        if i not in open_:
            stone_wall(k, k.edge(c, d), lo, soffit-1)
        k.s.face(['8c8679', '8c8679', '6f6a5f', '6f6a5f'], [at(b, soffit), at(a, soffit), at(c, soffit-1), at(d, soffit-1)])
        k.s.face(LIGHT, [at(a, soffit), at(b, soffit), at(b, soffit+.5), at(a, soffit+.5)])
        m = max(2, round(hypot(b[0]-a[0], b[1]-a[1])/3.2))
        for q in range(m):
            t0, t1 = q/m, (q+1)/m
            lerp = [(a[w]+(b[w]-a[w])*t0, a[w]+(b[w]-a[w])*t1, e[w]+(f[w]-e[w])*t1, e[w]+(f[w]-e[w])*t0) for w in (0, 1)]
            quad = [(lerp[0][v], -lerp[1][v], (soffit+.5, soffit+.5, top, top)[v]) for v in range(4)]
            k.s.face(k.rng.choice([LIGHT, 'c9c3b4', 'dad4c6']), quad)
            x = [quad[0], [quad[0][w]+(quad[1][w]-quad[0][w])*.03 for w in range(3)], [quad[3][w]+(quad[2][w]-quad[3][w])*.03 for w in range(3)], quad[3]]
            bay = k.edge(a, b)
            k.s.face(SHADE, [(v[0]+bay.out.x*.03, v[1]+bay.out.y*.03, v[2]) for v in x])
        k.s.face(LIGHT, [at(e, top), at(f, top), at(h, top), at(g, top)])
        k.s.face(SHADE, [at(h, top-1.1), at(g, top-1.1), at(g, top), at(h, top)])
    return wall


def front(k, cx, z, f, v, lit=.45):
    """Doors, two projecting window bands, corner slots and the notice box.

    f scales the width and v the height. The wall behind lies at z.
    """
    s = k.edge((cx-20*f, z), (cx+20*f, z))
    m = 20*f

    def band(half, lo, hi, out, glass_to, tint, panes, rate):
        # Solid stone parapet with its shaded underside, glass set back above.
        k.box(k.s, LIGHT, cx-half, cx+half, z, z+out, lo*v, hi*v)
        for i in range(1, 12):
            s.panel(k.s, 'aea898', m-half+i*half/6, .06, lo*v, hi*v, out+.02)
        s.panel(k.s, 'aea898', m-half, 2*half, (lo+hi)/2*v, (lo+hi)/2*v+.06, out+.02)
        k.box(k.s, '55524a', cx-half+.4, cx+half-.4, z+.3, z+out-.3, lo*v-.05, lo*v)
        w = 2*(half-.4)/panes
        for i in range(panes):
            on = k.rng.random() < rate
            s.panel(k.l if on else k.g, '8a8a70' if on else tint, m-half+.4+i*w, w, hi*v, glass_to*v, out-.6)
            s.panel(k.s, '3d4442', m-half+.4+i*w-.04, .08, hi*v, glass_to*v, out-.55)
        k.box(k.s, '4a4d49', cx-half+.4, cx+half-.4, z, z+out-.65, hi*v, glass_to*v)
    band(15.5*f, 5.1, 7.6, 2.4, 10.6, '2f5a48', 14, .2)
    band(17.4*f, 10.6, 13, 3.6, 15.4, '39474a', 18, .16)
    k.box(k.s, LIGHT, cx-17.2*f, cx+17.2*f, z, z+3.6, 15.4*v, 16.6*v)
    # Entrance row between pale piers.
    n, w = 7, 26*f/7
    for i in range(n):
        u = m-13*f+i*w
        door = i % 2 == 1
        s.panel(k.l if door or k.rng.random() < lit else k.g, '7d8176' if door else '46555a', u+.25, w-.5, .3, 2.7, .08)
        s.panel(k.l if k.rng.random() < lit else k.g, '53625f', u+.25, w-.5, 3.1 if door else 2.7, 5.1*v, .08)
        if door:
            s.ledge(k.s, LIGHT, u+.2, w-.4, 2.7, 3.2, .5)
            for q in range(1, 4):
                s.panel(k.s, '2f3432', u+.25+(w-.5)*q/4-.04, .08, .3, 2.7, .12)
        s.panel(k.s, '3a403d', u+w/2-.05, .1, 3.2, 5.1*v, .12)
    for i in range(n+1):
        s.ledge(k.s, LIGHT, m-13*f+i*w-.25, .5, 0, 5.1*v, .55)
    s.panel(k.s, '2d3b34', m-1.8, 3.6, 3.25, 4, .62)
    # Tall glass slots near both corners.
    for u in (.35*f, 2*m-2*f):
        for i in range(4):
            on = k.rng.random() < lit
            s.panel(k.l if on else k.g, '56625f' if on else '34423f', u, 1.65*f, (.5+3.75*i)*v, (4.1+3.75*i)*v, .07)
        s.panel(k.s, SHADE, u-.12, .12, .3, 15.3*v, .1)
        s.panel(k.s, SHADE, u+1.65*f, .12, .3, 15.3*v, .1)
    # Framed notice screen on the left, posters on the right.
    s.ledge(k.s, 'e4e2da', 2.5*f, 4.2*f, 1.9, 5.3*v, .5)
    s.panel(k.g, '22292b', 2.9*f, 3.4*f, 2.4, 4.8*v, .53)
    for i in range(4):
        s.panel(k.l if i % 2 else k.s, ('c9c2ae', '9b5a4c', 'd8d3c5', '8fa39a')[i], 2*m-6*f+i*1.05*f, .9*f, .8, 2.5, .1)
    k.box(k.s, 'a7a193', cx-m, cx+m, z, z+4.4, -4, .12)
    for x in (cx-10*f, cx-5*f, cx+3*f, cx+9*f):
        k.box(k.s, '8d8779', x-.45, x+.45, z+3.4, z+4.3, .1, .6)
        k.box(k.s, '4f6240', x-.6, x+.6, z+3.25, z+4.45, .6, 1.6)
    for x in (cx-m+1.5, cx+m-1.5):
        k.box(k.s, SHADE, x-3, x+3, z+4.6, z+6.2, -4, .6)
        k.box(k.s, '56683f', x-2.8, x+2.8, z+4.8, z+6, .55, 1.15)


def steps(k, x0, x1, back, front, n=5):
    k.box(k.s, 'b3aa9a', x0, x1, back, front, -4, .5)
    for i in range(n):
        k.box(k.s, 'bbb2a2' if i % 2 else 'aca391', x0-.3*(i+1), x1+.3*(i+1), front-.1, front+.38*(i+1), -4, .5-(i+1)*.5/n*1.5)


def grand(k):
    plan = [(13.5, 14.4), (21.2, 14.4), (21.2, 23), (71.2, 23), (71.2, 14.4), (77.2, 14.4), (77.2, -39), (13.5, -39)]
    wall = eaves(k, plan, 17.2, 20)
    roof = inset(plan, 2.4)
    k.s.face(GREEN, [(x, -z, 18.9) for x, z in (roof[0], roof[5], roof[6], roof[7])])
    k.s.face(GREEN, [(x, -z, 18.9) for x, z in ((roof[2][0], roof[2][1]), (roof[3][0], roof[3][1]), (roof[4][0], roof[0][1]), (roof[1][0], roof[0][1]))])
    front(k, 46.2, wall[2][1], 1, 1)
    for a, b in ((7, 0), (5, 6)):
        side = k.edge(wall[a], wall[b])
        windows(k, side, 4, side.width-6, 5, 2, 1, 2.2)
        windows(k, side, 4, side.width-6, 5, 9, 1, 2.2)
    ribbed(k, 28, 65, -30.8, 8.6, 18.9, 25.5, 7, True)
    tower = volume(k, rect(26, 66.4, -51, -30.8), 33, lo=10)
    for bay in tower:
        for i in range(1, 6):
            bay.panel(k.s, SHADE, i*bay.width/6, .12, 18, 32.7, .07)
        for h in (22, 27):
            bay.panel(k.s, SHADE, 0, bay.width, h, h+.1, .07)
    # Stair head and the panel rows in front of the hall box.
    k.box(k.s, LIGHT, 41, 47, -43.5, -38.5, 33, 36.2)
    k.box(k.s, '6b7276', 46.95, 47.05, -41.6, -40.6, 33, 35.2)
    for r in range(3):
        for i in range(9):
            x, z = 36.5+1.9*i, 10.8+1.6*r
            k.g.face(['2f3b48']*4, [(x, -z-1.1, 19.2), (x+1.7, -z-1.1, 19.2), (x+1.7, -z, 19.9), (x, -z, 19.9)])
    rear = volume(k, rect(28.6, 66.3, -54.5, -35), 13, roof='8f8f88')
    windows(k, rear[2], 2, 36, 7, 7, 1.6, 1.6)
    k.box(k.s, '55595a', 41, 53, -54.75, -54.45, -.5, 5)        # stage loading doors
    link = volume(k, rect(66.3, 82.3, -35, -2), 11)
    windows(k, link[1], 14, 32, 4, 5.4)


def east_wing(k):
    east = volume(k, [(77.2, -2.5), (93.5, -2.5), (93.5, 1.2), (110.8, 1.2), (110.8, -26.5), (96.9, -26.5), (96.9, -29.9), (77.2, -29.9)], 10)
    windows(k, east[0], .8, 15.6, 4, 1.2, 2, 2.6, .5)
    windows(k, east[0], .8, 15.6, 4, 5.8, 2, 2)
    windows(k, east[2], .8, 16.6, 4, 1.2, 2, 2.6, .5)
    windows(k, east[2], .8, 16.6, 4, 5.8, 2, 2)
    windows(k, east[3], 1.5, 26, 6, 5.8, 2, 2)
    for x in (84, 96):
        k.box(k.s, '9aa09f', x, x+(3 if x < 90 else 6), -24, -19, 10, 11.8)


def small(k):
    plan = [(-65.2, 32.6), (-25.3, 32.6), (-25.3, -12.4), (-65.2, -12.4)]
    wall = eaves(k, plan, 11.4, 13.8, 3.8)
    k.s.face(GREEN, [(x, -z, 12.7) for x, z in inset(plan, 2.4)])
    front(k, -45.25, wall[0][1], .78, .64)
    for i in (1, 3):
        side = k.edge(wall[i], wall[(i+1) % 4])
        windows(k, side, 4, 34, 5, 1.6, 1, 2)
        windows(k, side, 4, 34, 5, 6.4, 1, 2)
    ribbed(k, -57, -34, 1, 21.5, 12.7, 17.5, 4, False)
    volume(k, rect(-60.5, -31, -11.4, 1), 23, lo=8)
    k.box(k.s, LIGHT, -51, -45.5, -7.6, -3.6, 23, 25.6)


def convention(k):
    conv = volume(k, [(-41.1, -12.6), (-27, -12.6), (-27, -21.4), (-13.9, -21.4), (-13.9, -23.7), (13.4, -23.7), (13.4, -48.4), (-14.4, -48.4), (-14.4, -44), (-27.9, -44), (-27.9, -38.4), (-41.1, -38.4)], 10.5)
    windows(k, conv[4], 1, 26.5, 7, 1.2, 2.4, 3, .5)
    windows(k, conv[4], 1, 26.5, 7, 6.2, 2.4, 2)
    windows(k, conv[6], 1, 27, 6, 5.8, 2, 2)
    windows(k, conv[10], 1, 13, 3, 5.8, 2, 2)
    # The east half stands higher and carries a ribbed roof of its own.
    ribbed(k, -9, 11.4, -45.6, -26.4, 10.5, 13.2, 3, False)
    k.box(k.s, LIGHT, -35.2, -32, -33, -29.6, 10.5, 13)
    k.box(k.s, '9aa09f', -23, -20.8, -38, -35.8, 10.5, 11.7)


def gallery(k):
    gal = volume(k, [(-15.8, 3.4), (-11.1, 3.4), (-11.1, 7.2), (2, 7.2), (2, 3.4), (5.9, 3.4), (5.9, -9.9), (1.8, -9.9), (1.8, -13.6), (-11.3, -13.6), (-11.3, -10.1), (-15.8, -10.1)], 7.5)
    k.glazing(gal[2], 1.2, 11.9, .3, 5.6, 6, 2, .5, depth=.1)
    gal[2].ledge(k.s, LIGHT, .4, 12.3, 5.7, 6.3, 2.2)


def stair_court(k):
    """Open stone frame south of the gallery, with steps to the lower floor."""
    k.box(k.s, '55534f', -9.2, 3, 10.4, 23.2, -3, .25)
    for x0, x1, z0, z1 in ((-10, -9.2, 9.6, 24), (3, 3.8, 9.6, 24), (-9.2, 3, 9.6, 10.4), (-9.2, -5.6, 23.2, 24), (-.6, 3, 23.2, 24)):
        k.box(k.s, STONE, x0, x1, z0, z1, -3, 3.2)
        k.box(k.s, LIGHT, x0-.12, x1+.12, z0-.12, z1+.12, 3.2, 3.5)
    k.box(k.s, LIGHT, -5.6, -.6, 23.2, 24, 2.7, 3.2)
    for i in range(3):
        k.box(k.s, LIGHT, -9.2, 3, 12.6+3.2*i, 13+3.2*i, 2.7, 3.2)
    for i in range(6):
        k.box(k.s, 'a9a294' if i % 2 else '99927f', -5.6, -.6, 17+i, 18+i, .2, .3+.12*i)
    k.box(k.l, 'c9c2a4', -8, 2, 10.45, 10.6, .4, 2.5)


LEVELS = [(small, 3.2), (gallery, 1.3), (convention, 2.2), (east_wing, 3), (stair_court, .6)]


if __name__ == '__main__':
    k = Kit('Gyeonggi Arts Center', 1991)
    grand(k)
    # The ground rises to both sides, so each wing has its own floor level.
    for part, up in LEVELS:
        start = [len(m.vertices) for m in (k.s, k.g, k.l)]
        part(k)
        for m, n in zip((k.s, k.g, k.l), start):
            m.vertices[n:] = [(x, y, h+up) for x, y, h in m.vertices[n:]]
    pyramid(k, 21.5, 70.8, 12, 9.6)
    k.save('culture-gyeonggi-arts')
