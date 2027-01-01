"""Incheon Airport Transportation Centre. Run node scripts/regional-landmarks/build-bespoke.mjs incheon-airport-transport-center.

Metres, on the axis of terminal 1, Blender +Y faces the terminal. The plan is
the mapped outline. Satellite pictures give the smooth metal shell with two
horns and a waist, the three cornered glass field with its cross ribs, the
smaller glass field over the rail end, the row of panes along the front edge,
the leaf shaped pod on struts, the metal wings and the dark vaults beside them.
Heights, the front glazing, entrances and lights are estimates.
"""
from math import asin, cos, hypot, pi, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_airport_t1 import PALE, STEEL, WHITE, Kit, Sleek, finish

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-airport-transport-center.glb'
# Distance toward the terminal, half width and crest height of each row.
ROWS = [(66, 81, 18.5), (63, 79.4, 20), (59, 77.4, 21.8), (54, 75, 23.6), (47, 72, 25.6), (39, 68.4, 27.2), (31, 65, 28.2), (23, 61.6, 28.7),
        (15, 58.4, 28.7), (7, 55.2, 28.2), (0, 52.4, 27.4), (-6, 50.2, 26.4), (-13, 47.4, 25), (-21, 44.4, 23), (-29, 41.6, 21), (-37, 39.2, 19),
        (-43, 37.8, 17.6), (-49, 37, 16.3), (-55, 37, 15), (-61, 37.6, 13.8), (-67, 38.6, 12.4), (-73, 38.8, 10.8), (-79, 36, 8.8), (-84, 31, 6.8)]
# Half width of the glass fields per row, None where all is metal.
FIELD = {3: 48, 4: 45, 5: 39.5, 6: 34, 7: 28.5, 8: 23, 9: 17, 10: 9}
TAIL = {16: 5, 17: 12, 18: 17.5, 19: 21.5, 20: 23.5, 21: 21}
N, M = 7, 8
METAL = 'b9c5cc'
TEAL = ['4f8189', '4b7a83', '55878e', '528288']


def solve(w, h, x):
    return asin(max(-1, min(1, x/w)))*2/pi


def at(i, u, lift=0):
    """Point on the shell. u runs from -1 to 1 across row i, even steps along the arc."""
    y, w, h = ROWS[i]
    a = u*pi/2
    k = max(0, y-15)/51
    x = w*sin(a)
    z = h*max(0, cos(a))**.8
    return (x, y+16*k*(x/81)**2, z+lift)


def normal(i, u):
    e = .015
    a, b = at(i, max(-1, u-e)), at(i, min(1, u+e))
    c, d = at(max(0, i-1), u), at(min(len(ROWS)-1, i+1), u)
    p, q = [b[k]-a[k] for k in range(3)], [d[k]-c[k] for k in range(3)]
    n = [q[1]*p[2]-q[2]*p[1], q[2]*p[0]-q[0]*p[2], q[0]*p[1]-q[1]*p[0]]
    if n[2] < 0:
        n = [-v for v in n]
    m = hypot(*n) or 1
    return tuple(v/m for v in n)


def columns(i):
    """Stations across a row. The middle M bays span the glass field."""
    g = FIELD.get(i) or TAIL.get(i)
    if not g:
        g = 48 if i < 3 else 9 if i < 13 else 5 if i < 16 else 17
    e = solve(ROWS[i][1], ROWS[i][2], g)
    side = [e+(1-e)*(1-(1-j/N)**1.25) for j in range(1, N+1)]
    return [-v for v in side[::-1]]+[-e+2*e*j/M for j in range(M+1)]+side


def shell(k):
    rows = [columns(i) for i in range(len(ROWS))]
    for i in range(len(ROWS)-1):
        for j in range(2*N+M):
            q = [(i, rows[i][j]), (i, rows[i][j+1]), (i+1, rows[i+1][j+1]), (i+1, rows[i+1][j])]
            pts, nor = [at(*p) for p in q], [normal(*p) for p in q]
            inside = N <= j < N+M
            pane = inside and (i in FIELD and i+1 in FIELD or i in TAIL and i+1 in TAIL)
            if pane:
                k.face(k.glass, TEAL[(i*3+j) % 4], pts, nor[0], nor)
            else:
                k.face(k.metal, METAL, pts, nor[0], nor)
    # Raised rim round each glass field and its cross ribs.
    for field in (FIELD, TAIL):
        keys = sorted(field)
        for i in keys:
            edge = i in (keys[0], keys[-1])
            for j in range(N, N+M):
                k.beam(WHITE if edge else 'd9e2e2', at(i, rows[i][j], .12), at(i, rows[i][j+1], .12), .55 if edge else .34, .3)
        for a, b in zip(keys, keys[1:]):
            for j in (N, N+M):
                k.beam(WHITE, at(a, rows[a][j], .12), at(b, rows[b][j], .12), .55, .3)
            for j in range(N+1, N+M):
                k.beam('6f979d', at(a, rows[a][j], .05), at(b, rows[b][j], .05), .12, .12)
    # Panes along the front edge, framed as one long strip.
    n = 34
    for j in range(n):
        u, v = -.8+1.6*j/n, -.8+1.6*(j+.86)/n
        f = lambda t, s: tuple(p+(q-p)*s for p, q in zip(at(0, t, .1), at(1, t, .1)))
        k.face(k.glow if j % 5 == 2 else k.glass, '76909a' if j % 5 == 2 else '43606c', [f(u, .2), f(v, .2), f(v, .95), f(u, .95)], (0, .2, 1))
    # Rolled edge of the front arch, with its soffit going back to the glass.
    us = [-1+2*j/28 for j in range(29)]
    for a, b in zip(us, us[1:]):
        k.beam('d5dcde', at(0, a, -.25), at(0, b, -.25), 1.1, 1.1, k.metal)
        p, q, r, s = at(0, a, -.7), at(0, b, -.7), at(2, b, -1.2), at(2, a, -1.2)
        k.face(k.panel, 'aab4b8', [p, q, r, s], (0, 0, -1))


def front(k):
    """Glass wall under the front arch, seven metres behind the edge."""
    us = [-.97+1.94*j/28 for j in range(29)]
    pts = [at(2, u, -.9) for u in us]
    for j, (a, b) in enumerate(zip(pts, pts[1:])):
        out, low = (0, 1, 0), min(a[2], b[2])
        if low > 5.4:
            k.wall(a[:2], b[:2], out, [(k.glow if j % 3 else k.glass, '7c919a' if j % 3 else None, 0, 4.4), (k.panel, WHITE, 4.4, 5)], 2)
        base = 5 if low > 5.4 else 0
        k.face(k.glass, k.rng.choice(['587685', '4f6b7a', '64828f']), [(a[0], a[1], base), (b[0], b[1], base), b, a], out)
        for f in (0, .5):
            x, y, z = (a[n]+(b[n]-a[n])*f for n in range(3))
            if z > 1:
                k.beam(PALE, (x, y+.15, 0), (x, y+.15, z), .24, .4)
        for h in (9.4, 13.8, 18.2):
            if low > h:
                k.beam(PALE, (a[0], a[1]+.2, h), (b[0], b[1]+.2, h), .3, .25)
    for x in (-24, 0, 24):
        q = 63+16*(x/81)**2-4.6
        k.box(WHITE, x-7, x+7, q, q+7.5, 4.1, 4.6, bottom=True)
        k.face(k.glow, 'd8d2c2', [(x-5, q+4, 4.05), (x+5, q+4, 4.05), (x+5, q+5, 4.05), (x-5, q+5, 4.05)], (0, 0, -1))
        for d in (-6.4, 6.4):
            k.beam(STEEL, (x+d, q+6.8, -1), (x+d, q+6.8, 4.1), .35)


def rail_end(k):
    """Flat glazed end over the two railway portals."""
    i = len(ROWS)-1
    us = [-1+2*j/14 for j in range(15)]
    pts = [at(i, u) for u in us]
    for j, (a, b) in enumerate(zip(pts, pts[1:])):
        k.face(k.metal, 'aeb9bf', [(a[0], a[1]+.1, 0), (b[0], b[1]+.1, 0), (b[0], b[1]+.1, max(b[2], .02)), (a[0], a[1]+.1, max(a[2], .02))], (0, -1, 0))
    y = ROWS[i][0]
    for x in (-9.5, 5.5):
        p = [(x+4*cos(pi*n/8), 4.6*sin(pi*n/8)) for n in range(9)]
        k.face(k.glass, '24333a', [(u, y-.05, max(0, z)) for u, z in p], (0, -1, 0))
        for (a, h), (b, g) in zip(p, p[1:]):
            m = (a+b)/2-x
            k.face(k.metal, 'c3cdd1', [(a, y, h), (b, y, g), (b, y-6, g), (a, y-6, h)], (m, 0, h+g),
                   [((a-x)/4, 0, h/4.6), ((b-x)/4, 0, g/4.6), ((b-x)/4, 0, g/4.6), ((a-x)/4, 0, h/4.6)])
        k.face(k.glass, '1f2c32', [(u, y-5.9, max(0, z)) for u, z in p], (0, -1, 0))
    for x in (-24, 20):
        k.wall((x, y-.05), (x+6, y-.05), (0, -1, 0), [(k.glow, 'a8b2ac', 0, 3), (k.panel, WHITE, 3, 3.4)], 3)


def pod(k):
    """Leaf shaped pod on raking struts, its tip toward the terminal."""
    y0, y1, W, base = 9, -33, 10.8, 35.6
    n = 18
    half = lambda t: W*sin(pi*t**1.28)**.8 if 0 < t < 1 else 0
    crest = lambda t: base+1.6+3.4*sin(pi*min(1, t*1.05))
    line = [(y0+(y1-y0)*j/n, half(j/n), crest(j/n)) for j in range(n+1)]
    lanes = 14
    P = lambda p, u: (p[1]*u, p[0], base+(p[2]-base)*max(0, 1-u*u)**.6)
    for a, b in zip(line, line[1:]):
        for j in range(lanes):
            u, v = -1+2*j/lanes, -1+2*(j+1)/lanes
            slat = j % 2 == 0
            k.face(k.panel if slat else k.glass, 'c3d2d0' if slat else ['5f8f92', '578488'][j//2 % 2], [P(a, u), P(a, v), P(b, v), P(b, u)], (0, 0, 1))
            k.face(k.panel, 'c9d0d1', [(a[1]*u, a[0], base-2.6*(1-u*u)*(a[1]/W)), (a[1]*v, a[0], base-2.6*(1-v*v)*(a[1]/W)),
                                       (b[1]*v, b[0], base-2.6*(1-v*v)*(b[1]/W)), (b[1]*u, b[0], base-2.6*(1-u*u)*(b[1]/W))], (0, 0, -1))
        for s in (-1, 1):
            k.beam(WHITE, (s*a[1], a[0], base), (s*b[1], b[0], base), .8, .8)
            k.face(k.glow, 'aeb6a8', [(s*a[1]*.97, a[0], base-.9), (s*b[1]*.97, b[0], base-.9), (s*b[1]*1.03, b[0], base-.35), (s*a[1]*1.03, a[0], base-.35)], (s, 0, -.2))
    for x, y, u, v in ((-7, -20, -10, -26), (7, -20, 10, -26), (-4, -28, -6, -38), (4, -28, 6, -38), (0, 0, -4, 2), (0, 0, 4, 2), (-8, -10, -13, -12), (8, -10, 13, -12)):
        i = min(range(len(ROWS)), key=lambda r: abs(ROWS[r][0]-v))
        k.beam(WHITE, (x, y, base-1.4), at(i, solve(ROWS[i][1], 0, u), -.6), .55)
    k.beam(STEEL, (0, -14, 40), (0, -14, 45.6), .25)


def wings(k):
    """Long smooth metal vaults that spread to either side like wings."""
    line = [(48, 1, 11.5, 10.4), (56, 1, 11.5, 10.4), (76, 2, 11.2, 10), (98, 2.4, 11, 9.4), (120, 2.3, 10.6, 8.8), (142, .5, 10.5, 8.3), (163, -1.5, 10.5, 7.8),
            (185, -4, 10.2, 7.4), (205, -6.6, 9.8, 7), (225, -9.2, 9.3, 6.6), (244, -12, 8.8, 6.2), (258, -14.2, 8, 5.4), (264, -15.2, 5.6, 4), (267, -15.7, 2, 1.6)]
    n = 10
    arc = [(-cos(pi*j/n), sin(pi*j/n)) for j in range(n+1)]
    for s in (-1, 1):
        P = lambda p, u, h, e=0: (s*p[0], p[1]+(p[2]+e)*u, (p[3]+e)*h)
        for i, (a, b) in enumerate(zip(line, line[1:])):
            for (u, h), (v, g) in zip(arc, arc[1:]):
                nor = [(0, u, h), (0, u, h), (0, v, g), (0, v, g)]
                k.face(k.metal, 'a9b8c2', [P(a, u, h), P(b, u, h), P(b, v, g), P(a, v, g)], (0, u+v, h+g), nor)
            if i < len(line)-3 and i:
                # Strip windows and doors low in the wall, with a plinth.
                for t in (-1, 1):
                    m = lambda f: tuple(p+(q-p)*f for p, q in zip(a, b))
                    for d, (f, g) in enumerate(((.06, .48), (.54, .96))):
                        p, q = m(f), m(g)
                        k.face(k.glow if (i+d) % 2 else k.glass, '7f959c' if (i+d) % 2 else '4f6b7a',
                               [P(p, t*.997, .12, .1), P(q, t*.997, .12, .1), P(q, t*.93, .37, .1), P(p, t*.93, .37, .1)], (0, t, .2))
        for p in line[1:-2]:
            for (u, h), (v, g) in zip(arc, arc[1:]):
                k.beam('c6d0d5', P(p, u, h, .05), P(p, v, g, .05), .3, .16)


def vaults(k):
    """Dark ribbed vaults behind both wings, each with a bright metal nose."""
    spine = [(51.5, -27, .6), (53, -24.5, 5), (58, -22.5, 8.6), (72, -21.5, 10.5), (94, -24.5, 12.5), (114, -26.5, 13), (134, -27, 11.5), (150, -26, 8), (159, -24, 4), (163, -23, .5)]
    n = 8
    arc = [(-cos(pi*j/n), sin(pi*j/n)) for j in range(n+1)]
    for s in (-1, 1):
        P = lambda p, u, h, e=0: (s*p[0], p[1]+(p[2]+e)*u, (6.4*min(1, p[2]/8.5)**.5+e)*h)
        for i, (a, b) in enumerate(zip(spine, spine[1:])):
            nose = i < 3
            for j, ((u, h), (v, g)) in enumerate(zip(arc, arc[1:])):
                nor = [(-s*.6*nose, u, h)]*2+[(-s*.6*nose, v, g)]*2
                k.face(k.metal if nose else k.glass, 'b7c3c9' if nose else ['31434f', '354854'][(i+j) % 2], [P(a, u, h), P(b, u, h), P(b, v, g), P(a, v, g)], (0, u+v, h+g), nor)
            if not nose:
                for q in range(4):
                    m = tuple(x+(y-x)*q/4 for x, y in zip(a, b))
                    for (u, h), (v, g) in zip(arc, arc[1:]):
                        k.beam('5b6c77', P(m, u, h, .04), P(m, v, g, .04), .16, .12)
                for t in (-1, 1):
                    k.face(k.glow, '8d968e', [P(a, t, .08, .1), P(b, t, .08, .1), P(b, t*.95, .3, .1), P(a, t*.95, .3, .1)], (0, t, .2))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    k = Kit('Transport centre', 5)
    k.metal = Sleek('Transport centre steel skin', .3, .55)
    shell(k)
    front(k)
    rail_end(k)
    pod(k)
    wings(k)
    vaults(k)
    k.metal.build()
    return k


if __name__ == '__main__':
    finish(build(), GLB)
