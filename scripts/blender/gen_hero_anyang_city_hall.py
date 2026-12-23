"""Anyang City Hall: eight storey stone slab and the council wing beside it.

Metres, turned by meta.ry. Local x runs along the slab, z toward the front
lawn. Plans, the stepped council wing with green roofs, the metal roof slope
with a dark glazed band, rooftop plant and the punched stone gables follow an
aerial view and public map outlines, the storey count the floor guide of the
city. Window detail of the long fronts, porch, doors and lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

STONE = ['cfc8ba', 'cbc4b6', 'd3ccbf', 'c7c0b2']
BODY, TRIM, JOINT, GREEN, GREEN2, METAL, DARK, GREY, PAVE = 'cdc6b8', 'dedacf', 'a59f93', '6fae90', '5c9a7e', '8b949b', '333d42', 'a7abaa', 'b9b3a7'
GLASS, LIT = ['465a63', '50656e', '3f525b', '596e76'], ['8f8f80', '9b9a88', '868877']
BASE, FL, EAVE = -6, 4.15, 34.6
X0, X1, Z0, Z1 = -67.2, 23.2, -13.8, 13.8


def pane(k, b, u, w, lo, hi, d, lit=.22):
    on = k.rng.random() < lit
    b.panel(k.l if on else k.g, k.rng.choice(LIT if on else GLASS), u, w, lo, hi, d)


def stone(k, b, u0, u1, lo, hi, w=4.2, h=2.075):
    n, m = max(1, round((u1-u0)/w)), max(1, round((hi-lo)/h))
    du, dh = (u1-u0)/n, (hi-lo)/m
    for r in range(m):
        for i in range(n):
            b.panel(k.s, k.rng.choice(STONE), u0+i*du, du, lo+r*dh, lo+(r+1)*dh, .01)
    for r in range(1, m):
        b.panel(k.s, JOINT, u0, u1-u0, lo+r*dh-.02, lo+r*dh+.02, .018)
    for i in range(1, n):
        b.panel(k.s, JOINT, u0+i*du-.02, .04, lo, hi, .018)


def hole(k, b, u, lo, w, h, lit=.22):
    """Window set in a projecting stone surround."""
    pane(k, b, u, w, lo, lo+h, .04, lit)
    b.panel(k.s, 'c3c8c8', u+w/2-.04, .08, lo, lo+h, .07)
    b.ledge(k.s, TRIM, u-.16, w+.32, lo-.18, lo, .2)
    for a in (u-.16, u+w):
        b.ledge(k.s, JOINT, a, .16, lo, lo+h, .13)


def coping(k, b, h, out=.25):
    b.ledge(k.s, TRIM, 0, b.width, h-.5, h+.7, out)
    k.s.face(JOINT, [b.at(b.width, h+.7), b.at(0, h+.7), b.at(0, h), b.at(b.width, h)])


def slab(k):
    front, east, back, west = (k.edge(a, b) for a, b in (((X0, Z1), (X1, Z1)), ((X1, Z1), (X1, Z0)), ((X1, Z0), (X0, Z0)), ((X0, Z0), (X0, Z1))))
    k.box(k.s, BODY, X0, X1, Z0, Z1, BASE, EAVE)
    # Gables: six square windows on every floor.
    for b in (west, east):
        stone(k, b, 0, b.width, 0, EAVE-.5, 4.6)
        for f in range(1, 8):
            for i in range(6):
                hole(k, b, 1.9+i*4.35, f*FL+1.2, 1.45, 1.6)
    # Back: close grid of paired windows between slim piers.
    n = 24
    du = back.width/n
    for f in range(8):
        lo = f*FL
        for i in range(n):
            pane(k, back, i*du+.55, du-1.1, lo+1.1, lo+3.2, .03)
            back.panel(k.s, 'c3c8c8', i*du+du/2-.04, .08, lo+1.1, lo+3.2, .06)
        back.ledge(k.s, TRIM, 0, back.width, lo+.92, lo+1.1, .16)
        for i in range(n):
            back.panel(k.s, BODY, i*du, .6, lo+1.1, lo+3.2, .012)
            back.panel(k.s, BODY, (i+1)*du-.6, .6, lo+1.1, lo+3.2, .012)
            back.panel(k.s, BODY, i*du, du, lo+3.2, lo+FL+.95, .012)
    for i in range(n+1):
        back.ledge(k.s, BODY, min(max(i*du-.5, 0), back.width-1), 1, 0, EAVE-.5, .3)
    # Front: stone ends and a long glazed field with spandrels and piers.
    for u0, u1 in ((0, 10.2), (80.2, 90.4)):
        stone(k, front, u0, u1, 0, EAVE-.5, 3.4)
        for f in range(1, 8):
            for i in range(2):
                hole(k, front, u0+2.3+i*3.7, f*FL+1.2, 1.7, 1.7)
    n, u0, u1 = 28, 10.2, 80.2
    du = (u1-u0)/n
    for f in range(8):
        lo = f*FL
        if f:
            for i in range(n):
                pane(k, front, u0+i*du, du, lo+.95, lo+3.35, .03, .26)
        front.ledge(k.s, 'c9c3b6' if f else TRIM, u0, u1-u0, lo+3.35, lo+4.1, .16)
        front.panel(k.s, '8d9599', u0, u1-u0, lo+.85, lo+.95, .08)
        for i in range(n):
            front.panel(k.s, BODY, u0+i*du, du, lo-.05, lo+.95, .012)
    front.panel(k.s, BODY, u0, u1-u0, 8*FL-.1, EAVE-.45, .012)
    for i in range(n+1):
        a = min(max(u0+i*du-.05, u0), u1-.1)
        front.panel(k.s, 'bfc5c6', a, .1, FL, EAVE-.5, .1)
        if i % 4 == 0:
            front.ledge(k.s, TRIM, min(max(u0+i*du-.45, u0), u1-.9), .9, 0, EAVE-.5, .55)
    for b in (front, east, back, west):
        b.ledge(k.s, 'b5afa3', 0, b.width, BASE, .7, .2)
        coping(k, b, EAVE)
    k.box(k.s, GREEN, X0+.1, X1-.1, Z0+.1, Z1-.1, EAVE-.2, EAVE+.03)


def crown(k):
    """Dark glazed slope, metal roof and the long plant storey."""
    a, b = X0+10, X1-7
    prof = [(12.6, EAVE+.1), (7.6, 37.6), (0, 39.6), (0, EAVE)]
    p = lambda x, i: (x, -prof[i][0], prof[i][1])
    n = 24
    dx = (b-a)/n
    for i in range(n):
        x = a+i*dx
        k.g.face(k.rng.choice(['2f3f44', '35474c', '2a383d']), [p(x, 0), p(x+dx, 0), p(x+dx, 1), p(x, 1)])
        k.s.face('6d787c', [(x, -12.7, EAVE+.2), (x+.12, -12.7, EAVE+.2), (x+.12, -7.7, 37.7), (x, -7.7, 37.7)])
        k.s.face(METAL if i % 2 else '939ca2', [p(x, 1), p(x+dx, 1), p(x+dx, 2), p(x, 2)])
        for t in (0, .5):
            k.s.face('a9b1b5', [(x+t*dx, -7.6, 37.68), (x+t*dx+.08, -7.6, 37.68), (x+t*dx+.08, 0, 39.68), (x+t*dx, 0, 39.68)])
    k.s.face('c9c4b8', [p(a, 3), p(a, 0), p(a, 1), p(a, 2)])
    k.s.face('c9c4b8', [p(b, 0), p(b, 3), p(b, 2), p(b, 1)])
    # Two groups of opening lights in the glazed slope.
    for u in (a+16, b-28):
        for i in range(6):
            x = u+i*2
            k.s.face('aab4b5', [(x, -11.6, 35.3), (x+1.6, -11.6, 35.3), (x+1.6, -9, 36.9), (x, -9, 36.9)])
    k.box(k.s, 'd9d9d3', a, a+34, -11.2, 0, EAVE, 41.2)
    k.box(k.s, 'e4e4df', a-.2, a+34.2, -11.4, .2, 41.2, 41.5)
    k.box(k.s, GREEN2, a+34, b, -11.2, 0, EAVE, 38)
    for x0, x1, z0, z1 in ((a+34, b, -11.2, -10.9), (a+34, b, -.3, 0), (b-.3, b, -11.2, 0)):
        k.box(k.s, TRIM, x0, x1, z0, z1, 38, 40)
    plant = k.edge((a+34, -11.2), (a, -11.2))
    for i in range(9):
        for h in range(5):
            plant.panel(k.s, '7e8789', 1.5+i*3.6, 2.4, 37+h*.5, 37.3+h*.5, .04)
    for x, z, w, d, h in ((a+37, -9, 3, 3, 1.9), (a+42, -8.4, 5, 4, 1.4), (b-18, -9.6, 7, 7, 1.7), (b-9, -8.6, 5, 5, 1.8)):
        k.box(k.s, 'c4c9c8', x, x+w, z, z+d, 38, 38+h)
        k.box(k.s, DARK, x+.8, x+w-.8, z+.8, z+d-.8, 38+h, 38.05+h)
    for x, z, h in ((a+6, -6, 5), (a+21, -8, 3.4)):
        k.box(k.s, GREY, x-.08, x+.08, z-.08, z+.08, 41.5, 41.5+h*.2)


def porch(k):
    """Wide entrance porch on the front lawn."""
    x0, x1, z1 = -33, -4, 21.4
    k.box(k.s, PAVE, x0-1.5, x1+1.5, Z1, z1+1, BASE, .15)
    for i in range(3):
        o, d = .35*i, .35*(i+1)
        for a, b, c, e in ((x0-1.5-d, x1+1.5+d, z1+1+o, z1+1+d), (x0-1.5-d, x0-1.5-o, Z1, z1+1+o), (x1+1.5+o, x1+1.5+d, Z1, z1+1+o)):
            k.box(k.s, 'c8c3b8', a, b, c, e, BASE, -.15*i)
    k.box(k.s, TRIM, x0, x1, Z1, z1, 5.6, 6.8)
    k.box(k.s, GREY, x0, x1, Z1, z1, 6.8, 6.95)
    for i in range(6):
        x = x0+1.2+i*(x1-x0-2.4)/5
        k.mass(k.s, BODY, [(x+.55*cos(2*pi*j/12), z1-1.4+.55*sin(2*pi*j/12)) for j in range(12)], BASE, 5.6)
        k.box(k.s, 'b5afa3', x-.75, x+.75, z1-2.15, z1-.65, BASE, .55)
        k.box(k.l, 'efe3c8', x+2, x+3.2, 16.4, 17.6, 5.54, 5.62)
    front = k.edge((X0, Z1), (X1, Z1))
    s = x0-X0
    k.glazing(front, 11, s, .75, 3.35, 9, 1, .3, depth=.06)
    k.glazing(front, x1-X0, 80, .75, 3.35, 6, 1, .3, depth=.06)
    front.panel(k.g, DARK, s, x1-x0, .15, 5.6, .18)
    for i in range(14):
        a = s+.4+i*2.05
        front.panel(k.l, 'a59c84', a, 1.95, .2, 2.7, .22)
        front.panel(k.l if i % 3 else k.g, '8f8f80', a, 1.95, 2.9, 5.3, .22)
        front.ledge(k.s, 'bfc5c6', a-.08, .1, .15, 5.6, .3)
    front.ledge(k.s, 'bfc5c6', s, x1-x0, 2.72, 2.88, .3)


def council(k):
    """Three steps down to the street, green roofs and a glazed roof terrace."""
    a, b = 33.4, 66.9
    steps = [(-26.2, 19.2, 23), (19.2, 35.1, 20.6), (35.1, 61.3, 12.2)]
    for j, (z0, z1, h) in enumerate(steps):
        k.box(k.s, BODY, a, b, z0, z1, BASE, h)
        west, east = k.edge((a, z0), (a, z1)), k.edge((b, z1), (b, z0))
        ends = ([k.edge((b, z0), (a, z0))] if j == 0 else []) + [k.edge((a, z1), (b, z1))]
        for f in [west, east]+ends:
            low = steps[j+1][2] if f in ends[-1:] and j < 2 else 0
            stone(k, f, 0, f.width, low, h-.5, 4)
            coping(k, f, h)
            f.ledge(k.s, 'b5afa3', 0, f.width, BASE, .7, .15)
        k.box(k.s, GREEN if j < 2 else 'c9c8c1', a+.1, b-.1, z0+.1, z1-.1, h-.2, h+.03)
        for f in (west, east):
            if j == 2:
                for row in range(3):
                    for i in range(8):
                        hole(k, f, 1.6+i*3.05, .95+row*3.7, 1.15, 1.35)
            elif j == 1:
                for i in range(4):
                    hole(k, f, 1.8+i*3.6, 1.2, 1.6, 1.8)
            else:
                for u in (6, 8.8, 30):
                    hole(k, f, u, 17, 1.2, 1.7)
                k.glazing(f, 12, 36, 1, 4.4, 10, 1, .4, depth=.07)
                for u in (12, 18, 24, 30, 35.4):
                    f.ledge(k.s, TRIM, u, .6, 5.2, 21, .35)
    # Joints of the painted roof and plant on it.
    for i in range(1, 6):
        k.box(k.s, '8cc0a6', a+i*5.6, a+i*5.6+.08, -25.5, 18.5, 23.03, 23.06)
        k.box(k.s, '8cc0a6', a+.5, b-.5, -26+i*7.4, -25.92+i*7.4, 23.03, 23.06)
    for x, z, w, d, h in ((61, 9, 4, 4.4, 2.2), (55, 13, 3, 3, 1.4), (37, 13.5, 2.4, 2, 1.2), (62.5, -24.5, 3.2, 3, 2.6), (40, 21, 2, 2, 1)):
        lo = 23 if z < 19 else 20.6
        k.box(k.s, GREY, x, x+w, z, z+d, lo, lo+h)
        k.box(k.s, DARK, x+.3, x+w-.3, z+.3, z+d-.3, lo+h, lo+h+.05)
    south = k.edge((a, 61.3), (b, 61.3))
    for row in range(3):
        for i in range(7):
            hole(k, south, 3+i*4.25, .95+row*3.7, 2, 1.7)
    # Glass roof, timber deck and planter on the terrace.
    k.box(k.s, 'c3c8c8', 48.4, 56.6, 36, 58, 12.2, 14.4)
    for i in range(4):
        for j in range(9):
            k.box(k.g, k.rng.choice(['4b6b80', '57788c', '426075']), 48.6+i*1.98, 50.4+i*1.98, 36.2+j*2.41, 38.45+j*2.41, 14.4, 14.5, False)
    k.box(k.s, '8d7a5f', 57.4, 63, 36.4, 53, 12.2, 12.35)
    for i in range(12):
        k.box(k.s, 'a08b6c', 57.4, 63, 36.8+i*1.35, 37+i*1.35, 14.8, 15)
    for x in (57.5, 62.7):
        k.box(k.s, 'a08b6c', x, x+.2, 36.5, 52.8, 14.6, 14.8)
        for z in (36.6, 44.6, 52.5):
            k.box(k.s, 'a08b6c', x, x+.2, z, z+.2, 12.2, 14.6)
    k.box(k.s, '5f7348', 34.4, 38, 36, 60, 12.2, 13)


def link(k):
    """Glazed link between the slab and the council wing."""
    k.box(k.s, BODY, X1, 33.4, -10, 9, BASE, 8.6)
    k.box(k.s, GREY, X1, 33.4, -10, 9, 8.6, 8.9)
    for b, m in ((k.edge((X1, 9), (33.4, 9)), .3), (k.edge((33.4, -10), (X1, -10)), .3)):
        k.glazing(b, .3, b.width-.3, .3, 8, 5, 3, .45, depth=.05)
        b.ledge(k.s, TRIM, 0, b.width, 8.2, 9.1, .3)
    for i in range(4):
        k.box(k.g, '4b6b80', 24.2+i*2.25, 26.2+i*2.25, 1, 8, 9, 9.3)


if __name__ == '__main__':
    k = Kit('City hall', 1996, (.76, .6, .38))
    slab(k)
    crown(k)
    porch(k)
    council(k)
    link(k)
    k.save('anyang-city-hall')
