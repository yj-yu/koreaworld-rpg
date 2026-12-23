"""Incheon Global Campus: ring building, capsule auditorium, gym and tower.

Metres, plan points (x, z) with x east and z south, so Blender y = -z. Plan
from the mapped outline, corrected for the lean of tall roofs in the
satellite picture. Heights, wall bays, glazing and lighting are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import (CHALK, DARK, GREY, INK, PALE, WHITE, Site,
                                                        inset, lerp, spline)
from gen_hero_incheon_port_intl_terminal import even

BASE, ROOF = -1.5, 20
SILVER, TEAL, BRICK = 'b9b9b4', '5f8f8c', 'b58a63'
OX, OZ = -25, 25
P = lambda pts: [(x-OX, z-OZ) for x, z in pts]
OUTER = P([(-65.3, -62.5), (-46.2, -75.8), (-21.9, -83.6), (5.3, -84.6), (32.6, -76.1), (56.4, -61.5), (71.5, -44),
           (84, -24), (90.7, -.1), (83.6, 28.2), (68.2, 50.5), (52.6, 70.1), (33.9, 86.8), (2.2, 109.4)])
INNER = P([(-39.2, -31.1), (-18.1, -38.3), (.3, -37.8), (18.3, -30.3), (31.6, -21.3), (39, -9), (41.8, 7.1), (39, 18.5),
           (27, 38), (12.6, 55.8), (-3.6, 63)])
HALL = P([(-45.3, 72.9), (-3.6, 63), (2.2, 109.4), (-28, 123), (-66.5, 121)])
GYM = P([(-66.5, 121), (-28, 123), (2.2, 109.4), (19.6, 143.4), (-1.2, 159.5), (-29.1, 168.9), (-70.8, 173.3),
         (-95.9, 175.2)])
TOWER = P([(67.3, -36.5), (103.5, -55.3), (112.2, -39.1), (76, -20.5)])


def facade(k, line, lo, hi, bay, lit=.28, frame=WHITE):
    """Floors of glass between pale slab edges. Outside is on the right hand."""
    n = round((hi-lo)/4.9)
    dh = (hi-lo)/n
    for a, b in zip(line, line[1:]):
        e = k.edge(a, b)
        if e.width < .3:
            continue
        m = max(1, round(e.width/bay))
        for f in range(n):
            z = lo+f*dh
            k.glazing(e, 0, e.width, z+.9, z+dh-.5, m, 1, lit, w=.12)
            e.panel(k.s, CHALK, 0, e.width, z, z+.9, .03)
            e.ledge(k.s, frame, 0, e.width, z+dh-.5, z+dh, .4)
        for i in range(m):
            e.ledge(k.s, frame, i*e.width/m, .4, lo, hi, .3)


def ring(k):
    n = 36
    out, inn = even(spline(OUTER, 3), n), even(spline(INNER, 3), n)
    # Roof surfaces in bands from the outer rim to the solar canopy inside.
    def band(t0, t1, i0, i1, color, h, mat=None):
        a = [lerp(p, q, t0) for p, q in zip(out, inn)][i0:i1+1]
        b = [lerp(p, q, t1) for p, q in zip(out, inn)][i0:i1+1]
        k.strip(mat or k.s, color, color, b, h, a, h)
    k.strip(k.s, 'b4b6b2', 'b4b6b2', inn, ROOF, out, ROOF)
    band(.12, .72, 1, 4, '6f963f', ROOF+.08)
    band(.12, .72, 4, 7, '53752f', ROOF+.08)
    band(.12, .72, 7, 10, '64893a', ROOF+.08)
    band(.12, .72, 10, 11, '4c84b0', ROOF+.08)
    band(.12, .72, 11, 14, '5d8036', ROOF+.08)
    band(.14, .5, 19, 35, '96734d', ROOF+.08)
    for i in range(19, 35, 5):
        a, b = lerp(out[i], inn[i], .1), lerp(out[i], inn[i], .74)
        d = inset([a, b], .5)
        k.mass(k.s, CHALK, [a, b, d[1], d[0]], ROOF, ROOF+1.1)
    for i in range(19, 35):
        if i % 5 in (4, 9):
            continue
        a, b = [lerp(out[j], inn[j], .53) for j in (i, i+1)], [lerp(out[j], inn[j], .72) for j in (i, i+1)]
        k.strip(k.g, '3a4650', '4b5962', b, ROOF+1.5, a, ROOF+.7)
        k.strip(k.s, GREY, GREY, b[::-1], ROOF, b[::-1], ROOF+1.5)
        band(.74, .84, i, i+1, 'c9c6ba', ROOF+.1)
    # Blue solar canopy that follows the inner edge.
    rim, lip = [lerp(p, q, .86) for p, q in zip(out, inn)], [lerp(p, q, 1.06) for p, q in zip(out, inn)]
    for i in range(n):
        k.strip(k.g, ['36557a', '3f6087', '2f4c6e'][i % 3], '4b6c92', lip[i:i+2], ROOF+2, rim[i:i+2], ROOF+3.6)
        k.strip(k.s, PALE, PALE, rim[i:i+2], ROOF+3.55, lip[i:i+2], ROOF+1.95)
        a, b = lip[i], rim[i]
        s = inset([a, b], .2)
        k.s.face(WHITE, [(a[0], -a[1], ROOF+2.12), (s[0][0], -s[0][1], ROOF+2.12), (s[1][0], -s[1][1], ROOF+3.72),
                         (b[0], -b[1], ROOF+3.72)][::-1])
        if i % 3 == 0:
            for q in (lerp(a, b, .12), lerp(a, b, .92)):
                k.box(k.s, WHITE, q[0]-.12, q[0]+.12, q[1]-.12, q[1]+.12, ROOF, ROOF+3.2 if q[0] != a[0] else ROOF+2, False)
    k.strip(k.s, WHITE, WHITE, lip, ROOF+1.7, lip, ROOF+2.05)
    back = out[::-1]
    facade(k, back, 0, ROOF, 6.4)
    facade(k, inn, 4, ROOF, 6, .34)
    k.strip(k.s, DARK, DARK, back, BASE, back, .05)
    # Open arcade on the court with columns.
    deep = [lerp(p, q, .86) for p, q in zip(out, inn)]
    k.strip(k.s, PALE, PALE, deep, 4, inn, 4)
    for i in range(n):
        e = k.edge(deep[i], deep[i+1])
        k.glazing(e, 0, e.width, .1, 3.6, max(1, round(e.width/2.2)), 1, .5, w=.1)
        e.panel(k.l, 'e6d2a6', .3, e.width-.6, 3.65, 3.9, .05)
        q = lerp(inn[i], deep[i], .1)
        k.box(k.s, WHITE, q[0]-.3, q[0]+.3, q[1]-.3, q[1]+.3, BASE, 4, False)
    # Parapet and the end wall at the north-west gate.
    k.strip(k.s, WHITE, WHITE, back, ROOF, back, ROOF+1.1)
    k.strip(k.s, WHITE, WHITE, back, ROOF+1.1, inset(back, .5), ROOF+1.1)
    b2 = inset(back, .5)[::-1]
    k.strip(k.s, PALE, PALE, b2, ROOF, b2, ROOF+1.1)
    facade(k, [out[0], inn[0]], 0, ROOF, 5)
    facade(k, [inn[-1], out[-1]], 0, ROOF, 6)
    x, z = lerp(out[8], inn[8], .55)
    k.box(k.s, WHITE, x-2.4, x+2.4, z-1.8, z+1.8, ROOF, ROOF+2.8)
    x, z = lerp(out[14], inn[14], .2)
    k.box(k.s, WHITE, x-2, x+2, z-2, z+2, ROOF, ROOF+2.8)
    return out, inn


def halls(k):
    bays = k.mass(k.s, CHALK, HALL, BASE, 18)
    facade(k, [HALL[1], HALL[0], HALL[4]], 0, 18, 5)
    for b in bays:
        b.ledge(k.s, WHITE, 0, b.width, 17.6, 19, .2)
    a, b, c, d, e = HALL
    # Terraces of timber boards, roof lights and a grey hall roof.
    k.flat(k.s, 'c79c6c', [lerp(a, b, .1), lerp(a, b, .7), lerp(lerp(a, b, .7), lerp(e, d, .7), .3), lerp(a, e, .3)], 18.1)
    k.mass(k.s, PALE, [lerp(a, e, .6), lerp(b, c, .5), lerp(b, c, .92), lerp(a, e, .95)], 18, 20.5)
    for i in range(9):
        t = .12+i*.09
        p, q = lerp(lerp(a, e, .34), lerp(b, c, .28), t), lerp(lerp(a, e, .55), lerp(b, c, .46), t)
        s = inset([p, q], 2)
        k.mass(k.g, '51636d', [p, q, s[1], s[0]], 18, 19.1)
    # Gym below a white roof that rises in a shallow arch toward the south.
    n = 12
    north, south = even(GYM[:3], n), even([GYM[7], GYM[6], GYM[5], GYM[4], GYM[3]], n)
    rows = 5
    rise = lambda t: 19+5.5*sin(pi*(.12+.72*t))
    for r in range(rows):
        a = [lerp(p, q, r/rows) for p, q in zip(north, south)]
        b = [lerp(p, q, (r+1)/rows) for p, q in zip(north, south)]
        for i in range(n):
            c = 'eceae2' if (i+r) % 2 else 'e6e4da'
            k.strip(k.s, c, c, b[i:i+2], rise((r+1)/rows), a[i:i+2], rise(r/rows))
    k.strip(k.s, WHITE, WHITE, south, rise(1)-1.3, south, rise(1))
    k.strip(k.s, WHITE, WHITE, north[::-1], 17, north[::-1], rise(0))
    west, east = [GYM[0], GYM[7]], [south[-1], north[-1]]
    top = rise(1)-1.3
    k.mass(k.s, CHALK, GYM, BASE, 16.5)
    for line in (south, west, east):
        for p, q in zip(line, line[1:]):
            e = k.edge(p, q)
            m = max(1, round(e.width/5))
            k.glazing(e, 0, e.width, .5, 5, m*2, 1, .35, depth=.05)
            e.panel(k.s, 'd3d5d2', 0, e.width, 5.2, 12, .06)
            for h in (6.9, 8.6, 10.3):
                e.panel(k.s, 'b3b7b5', 0, e.width, h, h+.1, .09)
            k.glazing(e, 0, e.width, 12.3, 16.2, m*2, 1, .3, depth=.05)
            e.ledge(k.s, WHITE, 0, .5, 0, 16.5, .5)
    for line, flip in ((west, 0), (east, 1)):
        e = k.edge(*line)
        pts = [rise(i/rows) for i in range(rows+1)]
        pts = pts[::-1] if flip else pts
        for i in range(rows):
            u, v = e.width*i/rows, e.width*(i+1)/rows
            k.g.face('5b727b', [e.at(u, 16.5), e.at(v, 16.5), e.at(v, pts[i+1]-.8), e.at(u, pts[i]-.8)])
            k.s.face(WHITE, [e.at(u, pts[i]-.8, .15), e.at(v, pts[i+1]-.8, .15), e.at(v, pts[i+1], .15), e.at(u, pts[i], .15)])
    for p, q in zip(south, south[1:]):
        e = k.edge(p, q)
        k.glazing(e, 0, e.width, 16.5, top, 2, 1, .3)


def capsule(k):
    """Silver shell of the auditorium with one ring of green glass."""
    west, east = P([(-161.5, 82), (-55.5, 32)])
    L = hypot(east[0]-west[0], east[1]-west[1])
    ux, uz = (east[0]-west[0])/L, (east[1]-west[1])/L
    # Station, half width, height.
    prof = [(0, 15.2, 18.5), (.07, 17.6, 20.4), (.18, 19.4, 21.8), (.3, 20, 22.4), (.42, 19.6, 22.2), (.53, 18.6, 21.4),
            (.6, 17.8, 20.8), (.605, 17.3, 20.3), (.725, 15.9, 18.7), (.73, 16.4, 19.2), (.82, 14.8, 17.9), (.9, 12.6, 16),
            (.955, 9.8, 13.8), (.985, 6.6, 11.5), (1, 3, 9)]
    m = 20
    lines = []
    for t, w, h in prof:
        low = 5.5
        row = []
        for j in range(m+1):
            a = -.42+(pi+.84)*j/m
            v, y = w*cos(a), low+(h-low)*sin(a) if sin(a) > 0 else low+6*sin(a)
            row.append((west[0]+ux*L*t-uz*v, -(west[1]+uz*L*t+ux*v), y))
        lines.append(row)
    for i, (a, b) in enumerate(zip(lines, lines[1:])):
        glass = prof[i][0] == .605
        for j in range(m):
            mat, c = (k.l if j % 5 == 2 else k.g, TEAL if j % 2 else '6c9b97') if glass else \
                     (k.s, [SILVER, 'b3b3ae', 'bebeb9'][(i+j//2) % 3])
            mat.face(c, [a[j], b[j], b[j+1], a[j+1]])
            if glass and j % 2 == 0:
                p, q = a[j], b[j]
                up = .16
                k.s.face(WHITE, [(p[0], p[1], p[2]+up), (q[0], q[1], q[2]+up), (*[q[e]+(b[j+1][e]-q[e])*.12 for e in (0, 1)], q[2]+up+(b[j+1][2]-q[2])*.12),
                                 (*[p[e]+(a[j+1][e]-p[e])*.12 for e in (0, 1)], p[2]+up+(a[j+1][2]-p[2])*.12)])
    # Seam along the ridge and the dark tilted west front.
    for i, (a, b) in enumerate(zip(lines, lines[1:])):
        p, q = a[m//2], b[m//2]
        k.s.face('6d7071', [(p[0]+uz*.15, p[1]+ux*-.15, p[2]+.05), (q[0]+uz*.15, q[1]-ux*.15, q[2]+.05),
                            (q[0]-uz*.15, q[1]+ux*.15, q[2]+.05), (p[0]-uz*.15, p[1]+ux*.15, p[2]+.05)])
    front = lines[0]
    c = (west[0]+ux*5, -(west[1]+uz*5), 8)
    for j in range(m):
        k.g.face('3c4a50' if j % 2 else '46555b', [front[j+1], c, front[j]])
        k.s.face(WHITE, [front[j], front[j+1], *[(p[0]-ux*.8, p[1]+uz*.8, p[2]) for p in (front[j+1], front[j])]])
    k.s.face(GREY, [front[0], c, front[m]])
    # Foyer below the shell and the base that carries it.
    foot = [(west[0]+ux*L*t-uz*v, west[1]+uz*L*t+ux*v) for t, v in
            ((.04, 13), (.3, 16.5), (.6, 14.5), (.85, 11), (.97, 5), (.97, -5), (.85, -11), (.6, -14.5), (.3, -16.5), (.04, -13))]
    for b in k.mass(k.s, 'a7a49b', foot, BASE, 4.6):
        if b.width > 8:
            k.glazing(b, .5, b.width-.5, .2, 3.9, round(b.width/2.4), 1, .55, depth=.05)
    return west, (ux, uz), L, foot


def garden_wing(k):
    ring = P([(-107.6, -7.7), (-65.5, 8.4), (-74, 14), (-119.7, 36.7)])
    for b in k.mass(k.s, CHALK, ring, BASE, 8):
        if b.width > 15:
            k.glazing(b, 1, b.width-1, .4, 6.4, round(b.width/3), 2, .35, depth=.05)
        b.ledge(k.s, WHITE, 0, b.width, 7.2, 9, .25)
    c = [sum(p[i] for p in ring)/4 for i in (0, 1)]
    k.flat(k.s, '8a7350', [lerp(p, c, .25) for p in ring], 8.05)


def tower(k):
    """Slim housing block of twenty-one storeys at the open end of the ring."""
    top = 101
    bays = k.mass(k.s, CHALK, TOWER, BASE, top)
    for j, b in enumerate(bays):
        n = max(2, round(b.width/4.6))
        du = b.width/n
        for f in range(20):
            z = 6+f*4.72
            if b.width > 30:
                k.glazing(b, .6, b.width-.6, z+.8, z+4.1, n, 1, .3, depth=.03, w=.16)
            else:
                k.glazing(b, b.width*.3, b.width*.7, z+.8, z+4.1, 2, 1, .3, depth=.03, w=.16)
        if b.width > 30:
            for i in range(n+1):
                b.ledge(k.s, WHITE, min(max(0, i*du-.3), b.width-.6), .6, 0, top, .45)
            k.glazing(b, .6, b.width-.6, .3, 5.4, n, 2, .5, depth=.03)
        b.ledge(k.s, WHITE, 0, b.width, top-.4, top+1.6, .3)
    a, b, c, d = TOWER
    k.flat(k.s, 'a9aba7', TOWER, top+.05)
    q = lambda s, t: lerp(lerp(a, b, s), lerp(d, c, s), t)
    k.mass(k.s, PALE, [q(.08, .2), q(.5, .2), q(.5, .85), q(.08, .85)], top, top+2.6)
    for i in range(4):
        k.mass(k.s, DARK, [q(.12+i*.1, .28), q(.17+i*.1, .28), q(.17+i*.1, .78), q(.12+i*.1, .78)], top+2.6, top+3.1)
    k.mass(k.s, WHITE, [q(.6, .3), q(.88, .3), q(.88, .7), q(.6, .7)], top, top+1.4)


def court(k):
    """Round lawn wall in the court and the open air seats by the auditorium."""
    cx, cz = P([(-14.5, 13)])[0]
    n = 28
    for i in range(n):
        if i in (18, 19, 20):
            continue
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        q = [(cx+r*cos(t), cz+r*sin(t)) for r, t in ((29.6, a), (29.6, b), (30.3, b), (30.3, a))]
        k.mass(k.s, 'c6c4bb', q, -.5, .5)
    c = P([(-174, 158)])[0]
    for i in range(9):
        r = 52+i*3.1+(2 if i > 4 else 0)
        pts = [(c[0]+r*cos(t), c[1]+r*sin(t)) for t in (-.75, -.62, -.49, -.36, -.23)]
        for a, b in zip(pts, pts[1:]):
            s, e = [(c[0]+(v[0]-c[0])*(1-.9/r), c[1]+(v[1]-c[1])*(1-.9/r)) for v in (a, b)]
            k.mass(k.s, 'e6e3da', [a, b, e, s], -.5, .45+i*.22)


if __name__ == '__main__':
    k = Site('Global campus', 2012, (.75, .62, .42))
    ring(k)
    halls(k)
    capsule(k)
    garden_wing(k)
    tower(k)
    court(k)
    k.save('songdo-global-campus')
