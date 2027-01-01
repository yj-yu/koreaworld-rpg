"""Ansan City Hall main building: long front block with two rear wings.

Metres, x east and z south, the front faces south. The U shaped plan, the long
shed roof with its dark clerestory above the front, the two stair heads, the
blue metal roof in the court, the glass entrance canopy and the blind south
end of the gable follow an aerial view and public map outlines. Storeys,
heights, window detail, materials and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_anyang_city_hall import coping, hole, pane
from gen_hero_suwon_station import Kit

WALL, PALE, TRIM, JOINT, FELT, METAL, DARK, GREY, PAVE = 'd9d5ca', 'e4e1d7', 'eeebe2', 'aaa79c', '7c7d78', '9aa1a6', '333d42', 'a7abaa', 'b9b3a7'
BASE, FL, TOP = -7, 3.85, 16.4
W, E, N, S = -35.6, 37.3, -17.3, 17.3


def windows(k, b, u0, u1, floors=4, bay=3.6, first=0, cuts=()):
    a0, a1 = 0 if u0 < 1.3 else u0, b.width if u1 > b.width-1.3 else u1
    n = max(1, round((u1-u0)/bay))
    du = (u1-u0)/n
    for f in range(first, floors):
        lo = f*FL
        for i in range(n):
            a, w = u0+i*du+.45, du-.9
            pane(k, b, a, w, lo+1.1, lo+3.1, .04)
            b.panel(k.s, 'cfd3d2', a+w/2-.04, .08, lo+1.1, lo+3.1, .07)
            b.panel(k.s, 'cfd3d2', a, w, lo+2.45, lo+2.51, .07)
        b.ledge(k.s, TRIM, u0, u1-u0, lo+.92, lo+1.1, .18)
        b.panel(k.s, 'c9c4b7', u0, u1-u0, lo+3.1, lo+3.3, .02)
        for c, d in zip((a0, *cuts), (*cuts, a1)):
            b.panel(k.s, WALL, c, d-c, lo+3.1, min(lo+FL+1.1, TOP-.4 if floors > 2 else 7.7), .012)
        for i in range(n+1):
            a, c = u0+i*du-.45 if i else a0, u0+i*du+.45 if i < n else a1
            b.panel(k.s, WALL, a, c-a, lo+1.1, lo+3.1, .012)
    for c, d in zip((a0, *cuts), (*cuts, a1)):
        b.panel(k.s, WALL, c, d-c, .45, 1.1, .012)


def body(k):
    parts = [(W, E, 4, S), (W, -19.5, N, 4), (21, E, N, 4)]
    for x0, x1, z0, z1 in parts:
        k.box(k.s, WALL, x0, x1, z0, z1, BASE, TOP)
        k.box(k.s, FELT, x0+.1, x1-.1, z0+.1, z1-.1, TOP-.2, TOP+.04)
    for x0, x1 in ((W+.1, -31.4), (34.6, E-.1)):
        k.box(k.s, FELT, x0, x1, 4, S-.1, TOP-.2, TOP+.07)
    k.box(k.s, FELT, -31.4, 34.6, 4, 4.5, TOP-.2, TOP+.07)
    pts = [(W, S), (E, S), (E, N), (21, N), (21, 4), (-19.5, 4), (-19.5, N), (W, N)]
    faces = [k.edge(a, b) for a, b in zip(pts, pts[1:]+pts[:1])]
    for b in faces:
        coping(k, b, TOP, .3)
        b.ledge(k.s, 'b3afa3', 0, b.width, BASE, .5, .18)
    front, east, n1, w1, back, e1, n2, west = faces
    # Gables: windows in the rear part, blind wall toward the front.
    windows(k, east, 14.5, 34, bay=2.45)
    windows(k, west, .6, 20.1, bay=2.45)
    for b, u in ((east, 0), (west, 20.6)):
        for i in range(1, 8):
            b.panel(k.s, JOINT, u, 14, i*2-.02, i*2+.02, .012)
        for i in range(4):
            b.panel(k.s, JOINT, u+2+i*3.4, .04, .8, TOP-.5, .012)
        hole(k, b, u+6, 1.1, 1.6, 2)
    for b in (n1, n2, w1, e1):
        windows(k, b, .6, b.width-.6, bay=3.2)
    windows(k, back, .6, back.width-.6, bay=3.4, cuts=(11, 28))
    # Front: slim piers over the full height.
    u0, u1 = 1.2, front.width-1.2
    windows(k, front, u0, u1, bay=3.35, cuts=(26, 48))
    n = round((u1-u0)/3.35)
    for i in range(n+1):
        front.ledge(k.s, PALE, min(max(u0+i*(u1-u0)/n-.38, u0), u1-.76), .76, .5, TOP-.5, .42)


def attic(k):
    """Set back top storey: metal shed roof, dark clerestory, lower skirt."""
    a, b = -31.4, 34.6
    n = 22
    dx = (b-a)/n
    prof = [(16.6, 17.2), (13.6, 18.1), (13.2, 18.1), (11, 20.9), (4.6, 19.2), (4.6, TOP)]
    p = lambda x, i, d=0: (x, -prof[i][0], prof[i][1]+d)
    for i in range(n):
        x = a+i*dx
        k.s.face('c9ccc9' if i % 2 else 'c1c5c3', [p(x, 0), p(x+dx, 0), p(x+dx, 1), p(x, 1)])
        on = k.rng.random() < .25
        (k.l if on else k.g).face('7d8078' if on else k.rng.choice(['35434a', '3b4a51', '303d44']), [p(x, 2), p(x+dx, 2), p(x+dx, 3), p(x, 3)])
        k.s.face(METAL if i % 2 else 'a2a9ad', [p(x, 3, .12), p(x+dx, 3, .12), p(x+dx, 4, .12), p(x, 4, .12)])
        k.s.face('d5d9d7', [p(x, 2, .04), (x+.12, *p(x, 2, .04)[1:]), (x+.12, *p(x, 3, .04)[1:]), p(x, 3, .04)])
    k.s.face('b9bdbb', [p(a, 1), p(b, 1), p(b, 2), p(a, 2)])
    k.box(k.s, GREY, a-.3, b+.3, 10.8, 11.35, 20.85, 21.1)
    k.box(k.s, PALE, a, b, 4.5, 4.7, TOP, 19.4)
    k.box(k.s, 'b9bdbb', a, b, 16.6, 16.8, TOP, 17.25)
    for x, order in ((a, (5, 0, 1, 2, 3, 4)), (b, (4, 3, 2, 1, 0, 5))):
        k.s.face(PALE, [(x, -(prof[i][0] if i != 5 else 4.6), prof[i][1]) for i in order])
        if x == a:
            k.s.face(PALE, [(x, -16.6, TOP), (x, -16.6, 17.2), (x, -4.6, TOP)])
        else:
            k.s.face(PALE, [(x, -4.6, TOP), (x, -16.6, 17.2), (x, -16.6, TOP)])
    rear = k.edge((b, 4.5), (a, 4.5))
    for i in range(16):
        pane(k, rear, 1.6+i*4.05, 2.6, 17.3, 18.7, .04)


def roofs(k):
    for x0, x1 in ((-21.6, -15.2), (23.6, 29)):
        k.box(k.s, PALE, x0, x1, -5, 4.4, BASE, 19.8)
        for c in (k.edge((x0, -5), (x0, 4.4)), k.edge((x1, 4.4), (x1, -5)), k.edge((x1, -5), (x0, -5))):
            coping(k, c, 19.8, .2)
            c.panel(k.g, '475960', c.width/2-.5, 1, 17.2, 19, .03)
        k.box(k.s, FELT, x0+1.4, x1-1.4, -3.4, 2.6, 19.8, 19.9)
    # Court annex with a blue metal gable roof.
    x0, x1, z0, z1 = -6.6, 9.6, -8.4, 4
    k.box(k.s, WALL, x0, x1, z0, z1, BASE, 8)
    for b in (k.edge((x1, z0), (x0, z0)), k.edge((x0, z0), (x0, z1)), k.edge((x1, z1), (x1, z0))):
        windows(k, b, .6, b.width-.6, 2, 3.2)
    mid = (z0+z1)/2
    for tint, q in (
        ('7f9db0', [(x0-.4, -mid, 10), (x1+.4, -mid, 10), (x1+.4, -z0+.5, 7.9), (x0-.4, -z0+.5, 7.9)]),
        ('557488', [(x0-.4, -z1, 7.9), (x1+.4, -z1, 7.9), (x1+.4, -mid, 10), (x0-.4, -mid, 10)])):
        k.s.face(tint, q)
        k.s.face('6b7a82', [(x, y, z-.02) for x, y, z in reversed(q)])
    for x, flip in ((x0, 1), (x1, 0)):
        t = [(x, -z1, 8), (x, -z0, 8), (x, -mid, 9.95)]
        k.s.face(WALL, t[::-1] if flip else t)
    for i in range(12):
        x = x0+i*1.45
        k.s.face('9ab4c4', [(x+.08, -mid, 10.05), (x+.08, -z0+.5, 7.95), (x, -z0+.5, 7.95), (x, -mid, 10.05)])
    # Plant and hatches on the wing roofs.
    for x, z, w, d, h in ((-33.6, -15.6, 1.8, 1.6, 1.4), (-28, -10, 1.4, 1.4, .8), (-25, -9.4, 1.2, 1.8, 1.1), (-33.8, -3, 4.8, 1, 1.1), (-24, -14, 2.6, 2, 1), (23, -13, 1.2, 2, 1.2), (32, -10, 1.2, 1.2, .8), (30, -4, 2.8, 2.6, 1.6)):
        k.box(k.s, 'd6d8d4', x, x+w, z, z+d, TOP, TOP+h)
    k.box(k.s, GREY, 21.6, 36.8, -5.4, -5.2, TOP, TOP+.5)


def entrance(k):
    """Broad glass canopy on steel arms over a flight of steps."""
    x0, x1, z1 = -7.9, 11.5, 22.8
    k.box(k.s, PAVE, x0, x1, S, z1-1, BASE, .45)
    for i in range(3):
        d, h = .36*i, .3-.15*i
        k.box(k.s, 'c8c3b8', x0-d-.36, x1+d+.36, z1-1+d, z1-.64+d, -.6, h)
        k.box(k.s, 'c8c3b8', x0-d-.36, x0-d, S, z1-1+d, -.6, h)
        k.box(k.s, 'c8c3b8', x1+d, x1+d+.36, S, z1-1+d, -.6, h)
    n = 10
    dx = (x1-x0)/n
    for i in range(n):
        x = x0+i*dx
        for a, b in ((S, 20.1), (20.1, z1)):
            q = [(x, -b, 4.15+(b-S)*.06), (x+dx, -b, 4.15+(b-S)*.06), (x+dx, -a, 4.15+(a-S)*.06), (x, -a, 4.15+(a-S)*.06)]
            k.g.face(k.rng.choice(['8aa39f', '93aba7', '809a96']), q)
            k.g.face('6f8783', [(p[0], p[1], p[2]-.05) for p in reversed(q)])
    for i in range(n+1):
        x = x0+i*dx
        k.box(k.s, 'c3c9c9', x-.07, x+.07, S, z1, 3.85, 4.13)
    k.box(k.s, 'dfe2e0', x0-.1, x1+.1, z1, z1+.18, 3.8, 4.6)
    for x in (x0+.5, 1.8, x1-.5):
        k.mass(k.s, 'c3c9c9', [(x+.16*cos(2*pi*i/10), z1-1.5+.16*sin(2*pi*i/10)) for i in range(10)], BASE, 3.9)
    b = k.edge((x0+1, S), (x1-1, S))
    b.panel(k.g, DARK, 0, b.width, .45, 4.2, .46)
    m = 9
    for i in range(m):
        a = i*b.width/m
        b.panel(k.l, 'a59c84', a+.08, b.width/m-.16, .5, 2.8, .5)
        b.panel(k.l if i % 3 else k.g, '8f8f80', a+.08, b.width/m-.16, 3, 4.1, .5)
        b.ledge(k.s, 'd5d8d6', a, .09, .45, 4.2, .56)
    b.ledge(k.s, 'd5d8d6', 0, b.width, 2.82, 2.96, .58)


if __name__ == '__main__':
    k = Kit('City hall', 1986, (.76, .6, .38))
    body(k)
    attic(k)
    roofs(k)
    entrance(k)
    k.save('ansan-city-hall')
