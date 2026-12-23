"""Gyeonggi Provincial Government northern office, main building and annex.

Metres. Plan points are (x, z), x east and z south, so Blender y = -z.
Outlines, heights and the round columns follow the public map parts: a
curved high canopy on columns closes the north court, and two taller stair
towers with sloping tops flank the south door. The beamed roof terraces, round
openings, annex roof court, bridge and half round south steps follow a
satellite picture. Window layout, cladding,
doors, stairs and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

STONE, LIGHT, PALE, GREY, DARK, INK = 'd2cec3', 'e2e0d8', 'c4c5c2', '9aa0a3', '596269', '2f3a42'
BASE = -5
SPINE = [(12.7, -11.6), (16.6, .8), (41.7, -7.2), (56.1, -11.8), (85.3, -20.9), (81.4, -32.5)]
SOUTHWEST = [(-3.1, 5.4), (.4, 16.4), (5.4, 14.9), (44.8, 2.3), (41.2, -8.7)]
SOUTHEAST = [(55.6, -13.2), (59.2, -2), (104.5, -17.1), (101, -27.5), (92.8, -24.8), (84.9, -22.2)]
NORTHWEST = [(-8.6, -17.1), (-1.7, 4.9), (16.1, -.7), (9.3, -22.2)]
NORTHEAST = [(77.9, -42.9), (84.9, -22.2), (99.7, -27), (93.2, -47.6)]
WESTEND = [(-20.6, -7), (-15.4, 9.2), (3.7, 3.2), (-1.1, -13.2)]
EASTEND = [(87.7, -41.3), (92.8, -24.8), (112, -31), (106.6, -46.9)]
CANOPY = [(-3.4, -28.7), (-1.1, -19.2), (9.3, -22.2), (77.9, -42.9), (84.3, -45), (81.4, -53.4),
          (73.1, -48.1), (64.5, -43.2), (50.5, -37), (35.6, -32.4), (22.1, -29.7), (9.6, -28.7)]
COLUMNS = [(-.7, -26.7), (13.4, -27.2), (25.6, -28.7), (36.8, -31.5), (47.2, -34.6), (56, -37.7), (70.4, -44.2), (80.3, -50.2)]
TOWERS = [([(29.9, -5.1), (33.3, 6), (44.8, 2.3), (41.2, -8.7)], 0), ([(55.6, -13.2), (59.2, -2), (70.6, -5.9), (66.9, -16.8)], 1)]
ANNEX = [(-69, 36.3), (-53.6, 87.3), (-24.5, 78.6), (-39.5, 27.3)]


def offices(k, pts, top, floors, bay=3.6, skip=()):
    """Stone frame with one pair of recessed windows in each bay."""
    faces = k.mass(k.s, STONE, pts, BASE, top)
    rise = (top-1.2)/floors
    for j, b in enumerate(faces):
        if b.width < 3 or j in skip:
            continue
        n = max(1, round(b.width/bay))
        du = b.width/n
        for f in range(floors):
            lo = f*rise
            for i in range(n):
                lit = k.rng.random() < .22
                b.panel(k.s, STONE, i*du, du, lo, lo+rise, .008)
                tint = k.rng.choice(['7d8683', '868b84']) if lit else k.rng.choice(['4d636d', '566d77', '475b65', '5d747d'])
                b.panel(k.l if lit else k.g, tint, i*du+.45, du-.9, lo+1.05, lo+rise-.35, .02)
                b.panel(k.s, PALE, i*du+du/2-.05, .1, lo+1.05, lo+rise-.35, .06)
            b.ledge(k.s, LIGHT, 0, b.width, lo+rise-.35, lo+rise+.1, .22)
            b.panel(k.s, 'b9b5aa', 0, b.width, lo+.85, lo+1.05, .1)
        for i in range(n+1):
            b.ledge(k.s, STONE, min(max(0, i*du-.46), b.width-.92), .92, BASE, top-1.2, .3)
        b.ledge(k.s, LIGHT, 0, b.width, top-1.1, top+.5, .5)
    return faces


def round_column(k, x, z, r, lo, hi, color=LIGHT, n=10):
    k.mass(k.s, color, [(x+r*cos(2*pi*i/n), z+r*sin(2*pi*i/n)) for i in range(n)], lo, hi, False)


def court(k):
    """North front toward the plaza."""
    for b in k.mass(k.s, LIGHT, CANOPY, 14, 16):
        b.ledge(k.s, LIGHT, 0, b.width, 15.5, 16.15, .35)
        b.panel(k.l, 'e8dcc0', 0, b.width, 14.1, 14.35, .04)
    # Ribs below the canopy run back to the building line.
    for i in range(12):
        t = i/11
        x, z = 6+t*70, -23.5-t*20.9
        k.box(k.s, PALE, x-.2, x+.2, z-4.2-t, z+1.2, 13.4, 14)
        k.box(k.l, 'f0e2c0', x+2.8, x+3.6, z-2.4, z-1.6, 13.93, 14.0)
    for x, z in COLUMNS:
        round_column(k, x, z, .62, BASE, 14)
        round_column(k, x, z, .85, BASE, .7, GREY)
    # Glass front of the lobby in the court.
    a, c = (81.4, -32.5), (12.7, -11.6)
    front = k.edge(a, c)
    k.glazing(front, 13, front.width-13, .3, 22.4, 18, 6, .35, depth=.5, w=.16)
    for u in (12.6, front.width-13.2):
        front.ledge(k.s, LIGHT, u, .7, 0, 24, 1)
    front.ledge(k.s, LIGHT, 12.6, front.width-25.2, 22.4, 26.2, 1)
    # Paved court with broad steps, and the lower hood over the doors.
    k.mass(k.s, 'bab7ae', [(9.3, -22.2), (12.7, -11.6), (81.4, -32.5), (77.9, -42.9)], BASE, .12)
    step = k.edge((77.9, -42.9), (9.3, -22.2))
    for i in range(5):
        step.ledge(k.s, 'c5c2b9' if i % 2 else 'b2afa6', 0, step.width, BASE, .12-.17*i, .45*i+.01)
    k.mass(k.s, LIGHT, [(34, -38.2), (37.5, -25.3), (49.9, -29), (46, -41.9)], 5, 6)
    k.mass(k.l, 'f0e2c0', [(36, -36.6), (38.8, -26.6), (48.4, -29.6), (45, -39.6)], 4.9, 5.02)
    for x, z in ((36, -34.6), (46.3, -37.7)):
        round_column(k, x, z, .45, BASE, 5)
    mid = front.width/2+2
    for i in range(5):
        u = mid-7.5+3*i
        front.panel(k.l, 'b9ab8c', u+.15, 2.7, .3, 2.7, .62)
        front.ledge(k.s, INK, u, .16, .1, 3.3, .8)
        front.ledge(k.s, INK, u+1.45, .1, .1, 2.7, .74)
    front.ledge(k.s, INK, mid-7.5, 15.16, 2.7, 3.3, .8)


def towers(k):
    for pts, tall in TOWERS:
        faces = k.mass(k.s, LIGHT, pts, BASE, 30.6)
        for b in faces:
            for h in (26, 28):
                b.panel(k.s, 'b3b1a9', 0, b.width, h, h+.07, .015)
            b.panel(k.g, '475b65', b.width/2-1.1, 2.2, 25.2, 29.4, .03)
            b.panel(k.s, PALE, b.width/2-.06, .12, 25.2, 29.4, .07)
            for u in (b.width/2-1.25, b.width/2+1.05):
                b.ledge(k.s, PALE, u, .2, 25, 29.6, .2)
        # The top slopes up toward the axis between the two towers.
        p = [(x, -z) for x, z in pts]
        z = (30.6, 30.6, 33, 33) if tall == 0 else (33, 33, 30.6, 30.6)
        top = [(*q, h) for q, h in zip(p, z)]
        k.s.face(PALE, top)
        for i in range(4):
            j = (i+1) % 4
            if z[i]+z[j] > 61.3:
                q = [(*p[i], 30.6), (*p[j], 30.6), top[j]] if z[i] < 31 else [(*p[i], 30.6), (*p[j], 30.6), top[i]]
                k.s.face(LIGHT, q if z[i] != z[j] else [(*p[i], 30.6), (*p[j], 30.6), top[j], top[i]])
    # South door between the towers.
    south = k.edge((44.8, -2), (57.7, -6.4))
    k.glazing(south, .5, south.width-.5, .2, 22, 5, 6, .4, w=.16)
    k.mass(k.s, LIGHT, [(46, -2.9), (47.7, 2), (56.4, -.9), (54.7, -5.8)], 7.6, 8.4)
    for x, z in ((48.3, .7), (55.2, -1.5)):
        round_column(k, x, z, .4, BASE, 7.6)


def turned(u, v):
    """Plan point from metres along the building (u) and toward its north (v)."""
    c, w = cos(.2793), sin(.2793)
    return u*c-v*w, -(u*w+v*c)


def slab(k, mat, color, u0, u1, v0, v1, lo, hi):
    k.mass(mat, color, [turned(*p) for p in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], lo, hi)


def trellis(k, u0, u1, v0, v1, z, n, along=True, floor=None):
    """Concrete beams over a roof terrace on thin posts."""
    if floor:
        slab(k, k.s, floor, u0, u1, v0, v1, z-2.8, z-2.7)
    for i in range(n+1):
        t = i/n
        if along:
            u = u0+(u1-u0-.3)*t
            slab(k, k.s, LIGHT, u, u+.3, v0, v1, z-.4, z)
        else:
            v = v0+(v1-v0-.3)*t
            slab(k, k.s, LIGHT, u0, u1, v, v+.3, z-.4, z)
    for u in (u0, u1-.35):
        for v in (v0, v1-.35):
            slab(k, k.s, LIGHT, u, u+.35, v, v+.35, z-3, z)
    edges = ((u0, u1, v0, v0+.3), (u0, u1, v1-.3, v1)) if along else ((u0, u0+.3, v0, v1), (u1-.3, u1, v0, v1))
    for e in edges:
        slab(k, k.s, LIGHT, *e, z-.9, z-.4)


def round_wall(k, u, v, r, lo, hi, a0, a1, n, t=.4, color=LIGHT):
    for i in range(n):
        a, b = a0+(a1-a0)*i/n, a0+(a1-a0)*(i+1)/n
        k.mass(k.s, color, [turned(u+q*cos(h), v+q*sin(h)) for q, h in ((r, a), (r+t, a), (r+t, b), (r, b))], lo, hi)


def terraces(k):
    """Beamed terraces with a round opening on both end blocks."""
    for s in (0, 1):
        m = lambda u: 98-u if s else u
        span = lambda a, b: tuple(sorted((m(a), m(b))))
        trellis(k, *span(-17.4, 2), 9.4, 14, 30.2, 11, True, 'a8a499')
        trellis(k, *span(-17, -7), -3, 2, 30.2, 7, True, 'a8a499')
        round_wall(k, m(-9), 5.6, 3.9, 26.8, 29.4, 0, 2*pi, 16)
        k.mass(k.g, '3c464b', [turned(m(-9)+3.8*cos(i*pi/8), 5.6+3.8*sin(i*pi/8)) for i in range(16)], 27, 27.12)
        slab(k, k.s, LIGHT, *span(-3.4, 1.4), 1, 8.6, 27, 29.6)
        # Glazed strips along the middle block and white plant boxes.
        slab(k, k.s, '8fa6a8', *span(13, 28), 1, 6.8, 27, 27.5)
        for i in range(8):
            a, b = span(13.4+i*1.8, 14.9+i*1.8)
            slab(k, k.l if i == 3 else k.g, '7fa0a4', a, b, 1.3, 6.5, 27.5, 27.62)
        for a, b in ((4, 10), (11.5, 17), (18.6, 26)):
            slab(k, k.s, 'd9dad6', *span(a, b), -10, -4.6, 24, 25.7)
            slab(k, k.s, '777d7e', *span(a+.6, b-.6), -9.4, -5.2, 25.7, 25.76)
    slab(k, k.g, '7fa0a4', 40, 55, -4, 6.5, 27, 27.5)
    for i in range(9):
        slab(k, k.s, LIGHT, 40+i*1.85, 40.15+i*1.85, -4, 6.5, 27.5, 27.62)


def annex_roof(k):
    """Roof court of the annex: garden, beams on three sides, plant room."""
    slab(k, k.s, 'a58d6f', -65, -47.5, -50, -21, 18, 18.14)
    slab(k, k.s, '8b8a58', -63.5, -55, -47, -23, 18.14, 18.3)
    round_wall(k, -49, -36, 8, 18, 18.7, pi*.62, pi*1.38, 8, .35, 'cfc7b8')
    trellis(k, -74.4, -46.6, -20.6, -16.4, 21.4, 15, True, 'a8a499')
    trellis(k, -72.4, -65.6, -50.5, -24.5, 21.4, 13, False, '8d9194')
    trellis(k, -53, -46.6, -48, -23, 21.4, 12, False)
    trellis(k, -64, -46.6, -66, -52, 21.4, 9, False, '9a9d9b')
    slab(k, k.s, LIGHT, -75, -66.6, -66, -53, 18, 21.8)
    for i in range(3):
        slab(k, k.s, '9aa3a5', -73.5, -68, -64+4*i, -61+4*i, 21.8, 23)


def walkway(k):
    """Covered bridge from the annex to the west end of the main building."""
    for u0, u1, v0, v1 in ((-47, -10.5, -23, -19), (-10.5, -6, -23, -4)):
        slab(k, k.s, PALE, u0, u1, v0, v1, 4.6, 5.2)
        slab(k, k.s, LIGHT, u0-.3, u1+.3, v0-.3, v1+.3, 8.2, 8.7)
        slab(k, k.g, '5d747d', u0+.1, u1-.1, v0+.2, v1-.2, 5.2, 8.2)
        n = round(max(u1-u0, v1-v0)/2.4)
        for i in range(n+1):
            t = i/n
            if u1-u0 > v1-v0:
                u = u0+(u1-u0-.16)*t
                slab(k, k.s, LIGHT, u, u+.16, v0, v1, 5.2, 8.2)
            else:
                v = v0+(v1-v0-.16)*t
                slab(k, k.s, LIGHT, u0, u1, v, v+.16, 5.2, 8.2)
    for u, v in ((-43, -21), (-32, -21), (-19, -21), (-8.2, -21), (-8.2, -11)):
        slab(k, k.s, LIGHT, u-.4, u+.4, v-.4, v+.4, BASE, 4.6)


def south_steps(k):
    """Half round steps between white frames before the south door."""
    for i in range(6):
        r = 9.4-.55*i
        k.mass(k.s, 'cfcbc1' if i % 2 else 'dedbd2', [turned(48.6+r*cos(-pi*j/12), -20.6+r*sin(-pi*j/12)) for j in range(13)], .02+.13*(i-1) if i else BASE, .02+.13*i)
    slab(k, k.s, 'cfcbc1', 41, 56.4, -20.6, -14, BASE, .67)
    for u in (32.6, 56.8):
        for v0, v1 in ((-23.6, -23), (-14.6, -14)):
            slab(k, k.s, LIGHT, u, u+7.6, v0, v1, 3.6, 4.6)
        for e in (u, u+7):
            slab(k, k.s, LIGHT, e, e+.6, -23.6, -14, 3.6, 4.6)
            for v in (-23.6, -14.6):
                slab(k, k.s, LIGHT, e, e+.6, v, v+.6, BASE, 3.6)
        slab(k, k.s, '6d7a4e', u+1, u+6.6, -22.4, -15.2, BASE, .5)


def flagpoles(k):
    for i in range(5):
        x, z = 26+i*3, -52-i*.9
        k.box(k.s, 'd0d3d3', x-.07, x+.07, z-.07, z+.07, BASE, 11)
        k.box(k.s, GREY, x-.5, x+.5, z-.5, z+.5, BASE, .3)


if __name__ == '__main__':
    k = Kit('North office', 1998, (.74, .58, .36))
    offices(k, SPINE, 27, 6)
    for pts in (SOUTHWEST, SOUTHEAST, NORTHWEST, NORTHEAST):
        offices(k, pts, 24, 5)
    for pts in (WESTEND, EASTEND):
        offices(k, pts, 27, 6)
    offices(k, ANNEX, 18, 4, 4.4)
    court(k)
    towers(k)
    terraces(k)
    annex_roof(k)
    walkway(k)
    south_steps(k)
    flagpoles(k)
    k.save('gyeonggi-north-office')
