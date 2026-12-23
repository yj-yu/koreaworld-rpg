"""Seongnam Arts Center: opera house, ensemble theatre and concert hall.

Metres, plan points (x, z) with x east and z south, so Blender y = -z. The
halls share one grid that is turned toward the valley. Stone frames, curved
hall roofs, stage towers and pergolas follow the satellite picture. Heights,
glass walls, joints, doors and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import CHALK, INK, PALE, WHITE, Site, spline

STONE, CREAM, JOINT, TAUPE, DECKC = 'd3c7b1', 'e3dccb', 'b3a78f', '8d8278', 'c2c9cc'
OX, OZ = 58, 14
UX, UZ, VX, VZ = .896, -.443, .443, .896


def F(x0, z0):
    """Building grid: u along the slope, v toward the south-south-east."""
    return lambda u, v: (x0-OX+u*UX+v*VX, z0-OZ+u*UZ+v*VZ)


O, E = F(-49.4, 4.9), F(-17, 67.2)
C = lambda pts: [(x-OX, z-OZ) for x, z in pts]


def quad(f, u0, u1, v0, v1):
    return [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]


def stone(k, bay, lo, hi, pu=2.4, pv=3.6, depth=.03):
    """Joint lines over a stone wall."""
    for i in range(1, int(bay.width/pu)):
        bay.panel(k.s, JOINT, i*pu, .05, lo, hi, depth)
    for j in range(1, int((hi-lo)/pv)+1):
        if lo+j*pv < hi:
            bay.panel(k.s, JOINT, 0, bay.width, lo+j*pv, lo+j*pv+.05, depth)


def frame(k, f, u0, u1, v0, v1, lo, hi, cols, beam=3.2, size=1.7):
    """Deep stone roof band on square piers, seen as a portal."""
    for b in k.mass(k.s, CREAM, quad(f, u0, u1, v0, v1), hi-beam, hi):
        b.panel(k.s, JOINT, 0, b.width, hi-beam/2, hi-beam/2+.06, .03)
        for i in range(1, int(b.width/2.6)):
            b.panel(k.s, JOINT, i*2.6, .05, hi-beam, hi, .03)
    du, dv = u1-u0, v1-v0
    long = du > dv
    for i in range(cols):
        t = i/(cols-1)
        u = u0+size/2+(du-size)*t if long else u0+size/2
        v = v0+size/2 if long else v0+size/2+(dv-size)*t
        if long and v0 > 20:
            v = v1-size/2
        k.mass(k.s, STONE, quad(f, u-size/2, u+size/2, v-size/2, v+size/2), lo, hi-beam, False)


def vault(k, f, u0, u1, v0, v1, eave, crown, bow, n=10, wall=0):
    """Hall roof: a shallow barrel with sides that swell in plan."""
    m = 6
    grid = []
    for i in range(n+1):
        t = i/n
        s = sin(pi*t)
        row = []
        for j in range(m+1):
            q = j/m
            edge0, edge1 = u0-bow*sin(pi*q)*.35, u1
            v = v0-bow*s*.5+(v1-v0+bow*s)*q
            row.append((*f(edge0+(edge1-edge0)*t, v), eave+(crown-eave)*sin(pi*(.08+.84*q))))
        grid.append(row)
    for i in range(n):
        for j in range(m):
            c = [TAUPE, '897e74', '908579'][j % 3]
            k.s.face(c, [(p[0], -p[1], p[2]) for p in (grid[i][j+1], grid[i+1][j+1], grid[i+1][j], grid[i][j])])
    ring = [r[0] for r in grid] + grid[-1][1:] + [r[-1] for r in grid[::-1]][1:] + grid[0][::-1][1:-1]
    for a, b in zip(ring, ring[1:]+ring[:1]):
        k.s.face(PALE, [(b[0], -b[1], wall), (a[0], -a[1], wall), (a[0], -a[1], a[2]), (b[0], -b[1], b[2])])


def curtain(k, f, u0, v0, u1, v1, lo, hi, step=2.6, rows=5, lit=.42):
    b = k.edge(f(u0, v0), f(u1, v1))
    k.glazing(b, 0, b.width, lo, hi, max(1, round(b.width/step)), rows, lit, w=.16)
    b.panel(k.l, 'ead8b0', 0, b.width, hi, hi+.25, .1)
    return b


def doors(k, b, u, lo, n=4):
    b.ledge(k.s, CREAM, u-1, n*1.5+2, lo+3.3, lo+3.8, 3)
    b.panel(k.l, 'ead8b0', u, n*1.5, lo+2.95, lo+3.25, .2)
    for i in range(n+1):
        b.ledge(k.s, INK, u+i*1.5, .1, lo, lo+2.95, .2)
    for i in range(n):
        b.ledge(k.s, PALE, u+i*1.5+(1.1 if i % 2 == 0 else .3), .06, lo+.8, lo+1.9, .25)


def opera(k):
    base, top = -9, 22
    k.mass(k.s, STONE, quad(O, 0, 90, 0, 58), base, .5)
    # Glass foyer set back behind the piers on the west front and both flanks.
    k.mass(k.s, DECKC, quad(O, 8, 62, 6, 52), .5, 19.4)
    b = curtain(k, O, 8, 6, 8, 52, .5, 18.6, 2.7, 6)
    doors(k, b, 12, .5)
    doors(k, b, 27, .5)
    curtain(k, O, 8, 52, 40, 52, .5, 18.6, 3, 6, .36)
    curtain(k, O, 40, 6, 8, 6, .5, 18.6, 3, 6, .3)
    for line in ((40, 52, 62, 52), (62, 6, 40, 6)):
        w = k.edge(O(*line[:2]), O(*line[2:]))
        w.panel(k.s, STONE, 0, w.width, .5, 19.4, .04)
        stone(k, w, .5, 19.4, depth=.07)
        for i in range(4):
            w.panel(k.g, '3c4a50', 3+i*5, .8, 3, 16.5, .08)
    frame(k, O, 0, 9, 0, 58, .5, top, 8)
    frame(k, O, 9, 60, 0, 7.5, .5, top, 7)
    frame(k, O, 9, 62, 50.5, 58, .5, top, 7)
    k.flat(k.s, CREAM, quad(O, 0, 9, 0, 58), top+.02)
    # Hall roof, lower deck and the two small lift houses in front.
    vault(k, O, 21, 58, 11, 45, 23, 27.5, 5, wall=19)
    for q in ((13, 17.5, 24, 30), (52, 57, 47, 50), (50, 56, 8, 11)):
        k.mass(k.s, WHITE, quad(O, *q), 19, 22.8)
    # Stage tower with a stone rim and an inner roof below it.
    tower = quad(O, 58, 81.5, 9, 47)
    for i, w in enumerate(k.mass(k.s, STONE, tower, .5, 35)):
        stone(k, w, 14, 34.5, 2.9, 3.4)
        w.ledge(k.s, CREAM, 0, w.width, 34.3, 36, .3)
    k.flat(k.s, CREAM, tower, 36)
    k.mass(k.s, CREAM, tower, 35, 36)
    k.mass(k.s, DECKC, quad(O, 61, 79.5, 12, 44), 35, 36.06)
    k.mass(k.s, WHITE, quad(O, 66.5, 71.5, 24, 31), 36, 39)
    # Back of house on the east side.
    for w in k.mass(k.s, PALE, quad(O, 60, 90, 0, 9), .5, 15):
        stone(k, w, .5, 15, 3.4, 3.6)
    for w in k.mass(k.s, 'cfc6b5', quad(O, 81.5, 91, 0, 50), -6, 16):
        if w.width > 20:
            k.glazing(w, 3, w.width-12, 2, 4.4, 9, 1, .35, depth=.05)
            k.glazing(w, 3, w.width-12, 6.6, 9, 9, 1, .35, depth=.05)
            k.glazing(w, 3, w.width-12, 11, 13.4, 9, 1, .25, depth=.05)
        stone(k, w, -6, 16, 4.8, 4)
    k.mass(k.s, WHITE, quad(O, 81.8, 90.7, 0.3, 49.7), 16, 16.8)
    k.mass(k.s, PALE, quad(O, 91, 94, 26, 34), -6, 12)
    pergola(k, O, 64, 88, 48, 57, 12.5, 16)


def pergola(k, f, u0, u1, v0, v1, h, n, posts=True):
    for i in range(n):
        u = u0+(u1-u0)*i/(n-1)
        k.mass(k.s, 'd9d2c4', quad(f, u-.18, u+.18, v0, v1), h-.55, h, True)
    m = max(2, round((v1-v0)/2.2))
    for j in range(m+1):
        v = v0+(v1-v0)*j/m
        k.mass(k.s, CREAM, quad(f, u0-.2, u1+.2, v-.13, v+.13), h-.35, h+.03, False)
    if posts:
        for u in (u0+.4, u1-.4):
            for v in (v0+.4, v1-.4):
                k.mass(k.s, STONE, quad(f, u-.4, u+.4, v-.4, v+.4), .5, h-.5, False)


def ensemble(k):
    k.mass(k.s, STONE, quad(E, 0, 57, 0, 32.5), -6, .5)
    k.mass(k.s, DECKC, quad(E, 5, 40, 3, 29.5), .5, 15.5)
    b = curtain(k, E, 5, 3, 5, 29.5, .5, 14.8, 2.6, 5)
    doors(k, b, 9, .5)
    n = k.edge(E(40, 3), E(5, 3))
    k.glazing(n, 14, n.width, .5, 14.8, 7, 5, .34)
    n.panel(k.s, STONE, 0, 14, .5, 15.5, .04)
    stone(k, k.edge(E(40, 3), E(26, 3)), .5, 15.5, depth=.08)
    s = k.edge(E(5, 29.5), E(40, 29.5))
    s.panel(k.s, STONE, 0, s.width, .5, 15.5, .04)
    stone(k, s, .5, 15.5, depth=.08)
    frame(k, E, 0, 5.6, 0, 32.5, .5, 17.5, 5, 2.4, 1.3)
    frame(k, E, 5.6, 40, 0, 4, .5, 17.5, 5, 2.4, 1.3)
    vault(k, E, 12, 38, 7, 27, 17.6, 20.6, 3, 8, 15)
    for i in range(3):
        k.mass(k.s, WHITE, quad(E, 7.4, 10, 9+i*5.5, 12.4+i*5.5), 15.5, 17.4)
    for w in k.mass(k.s, STONE, quad(E, 40, 57, 0, 32.5), .5, 23):
        stone(k, w, .5, 23, 2.8, 3.4)
        w.ledge(k.s, CREAM, 0, w.width, 22, 24, .3)
    k.mass(k.s, CREAM, quad(E, 40, 57, 0, 32.5), 23, 24)
    k.mass(k.s, DECKC, quad(E, 42.5, 55, 2.5, 30), 23.5, 24.06)
    # Covered street between the two theatres and its lattice gates.
    pergola(k, O, -7, 10, 58.6, 66.2, 7, 12)
    pergola(k, O, 47, 86, 58.8, 65.4, 9.5, 22)


def link(k):
    """Stair drum and rehearsal block at the end of the covered street."""
    ring = C([(58, 28), (75, 18.5), (83, 32), (78, 34), (81, 42), (57, 55), (50, 46), (57, 42)])
    for w in k.mass(k.s, CHALK, ring, -4, 13):
        if w.width > 8:
            k.glazing(w, 1, w.width-1, 1, 12, round(w.width/2.4), 4, .36, depth=.05)
        w.ledge(k.s, CREAM, 0, w.width, 12.2, 13.8, .2)
    cx, cz = C([(60.5, 31)])[0]
    drum = [(cx+4.6*cos(a*pi/8), cz+4.6*sin(a*pi/8)) for a in range(16)]
    k.mass(k.s, WHITE, drum, -4, 16.5)
    k.mass(k.s, DECKC, [(cx+(x-cx)*.8, cz+(z-cz)*.8) for x, z in drum], 16.5, 16.56)
    k.mass(k.g, '48606a', C([(66, 34), (74, 30), (77, 36), (69, 40)]), 13, 14)


def concert(k):
    """Concert hall higher on the slope, with a bowed glass lobby."""
    z0 = 9
    front = C([(104.5, -50), (99.4, -46), (99, -42), (100.8, -33), (103.4, -21), (104, -13), (103, -5.6)])
    rest = C([(118.5, -4), (121.5, .6), (128.5, -3.8), (130.5, .4), (135, -5), (142.5, -12), (152, -17), (147, -55), (134, -61),
              (113.5, -51.5)])
    lobby = front+rest
    bays = k.mass(k.s, STONE, lobby, -5, z0+14.5)
    curve = spline(front[1:], 3)
    for a, b in zip(curve, curve[1:]):
        w = k.edge(a, b)
        w.panel(k.s, STONE, 0, w.width, -5, z0+.4, .32)
        k.glazing(w, 0, w.width, z0+.4, z0+12.6, max(1, round(w.width/2)), 4, .45, depth=.35, w=.16)
        w.ledge(k.s, CREAM, 0, w.width, z0+12.6, z0+15.3, 1.5)
        w.panel(k.l, 'ead8b0', 0, w.width, z0+12.3, z0+12.6, .4)
    south = k.edge(front[-1], rest[0])
    k.glazing(south, .5, south.width-.5, z0+.4, z0+12.6, 7, 4, .45, depth=.05)
    south.ledge(k.s, CREAM, 0, south.width, z0+12.6, z0+15.3, 1.5)
    doors(k, south, 4.5, z0+.4)
    for w in bays:
        if w.out.y < 0 and w.width > 9 and w.start.x > 70:
            stone(k, w, z0-4, z0+14)
    k.flat(k.s, DECKC, lobby, z0+14.55)
    A = F(114.5, -40.5)
    # Solar rows on the lobby roof.
    S = F(107.5, -36)
    for i in range(9):
        q = quad(S, .6+i*.05, 5.8, 2+i*2.1, 3.5+i*2.1)
        k.mass(k.g, '39444d', q, z0+14.6, z0+15.2)
    vault(k, A, 0, 36, 1, 31.5, z0+18, z0+22.5, 4, 10, z0+14)
    # Stone stair towers along both sides and behind the stage.
    B = F(114.5, -51.5)
    for u0, u1, v0, v1, h in ((-2, 3.5, 2, 9, 17), (9, 15, 3.5, 11, 18), (17, 25, 4, 11, 18), (26, 39, 3, 12, 22.5),
                              (32, 39, 12, 24, 21), (32, 40, 24, 36, 23), (29, 40, 36, 47, 21), (20, 29, 42, 48, 19)):
        for w in k.mass(k.s, STONE, quad(B, u0, u1, v0, v1), 0, z0+h):
            stone(k, w, z0-3, z0+h, 2.8, 3.6)
            w.ledge(k.s, CREAM, 0, w.width, z0+h-.5, z0+h+.7, .2)
        k.mass(k.s, DECKC, quad(B, u0+.6, u1-.6, v0+.6, v1-.6), z0+h, z0+h+.06)
    G = F(81.8, -2.3)
    pergola(k, G, 0, 16, 0, 19, z0+4.5, 15, False)
    for u, v in ((.5, .5), (15.5, .5), (.5, 18.5), (15.5, 18.5)):
        k.mass(k.s, STONE, quad(G, u-.4, u+.4, v-.4, v+.4), -4, z0+4, False)


if __name__ == '__main__':
    k = Site('Arts center', 2005, (.8, .62, .38))
    opera(k)
    ensemble(k)
    link(k)
    concert(k)
    k.save('seongnam-arts-center')
