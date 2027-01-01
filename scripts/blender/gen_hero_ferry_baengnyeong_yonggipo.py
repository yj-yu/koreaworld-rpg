"""Yonggipo new port passenger terminal, Baengnyeong Island.

Run node scripts/regional-landmarks/build-bespoke.mjs ferry-baengnyeong-yonggipo.
Metres. Local +X runs south along the quay, Blender -Y is the road side.
A two storey hall under a tilted roof stands on one end of a long low wing.
The plan size is mapped. Division of floors, roofs and finishes are estimates.
"""
from math import pi
from random import Random

from incheon_coast_kit import (Bay, Finish, beam, bench, export, lamp, post, rail, rect, shade, sheet,
                               sign, sign_width, solid, start, windows)

BASE, LOW = -4, 5.1
X, Y, SPLIT = 28.5, 9.45, 1.5
STONE, LIGHT, PANEL, BLUE = '8b8a84', 'a3a29b', 'dcdfdc', '3c7f9c'
TINTS = ['5d8494', '6a909f', '527686']


def roof_z(x):
    """The hall roof climbs to the harbour end."""
    return 8.1+(x+X+1.5)/(SPLIT+X+2.7)*1.75


def stone_wall(bay, u0, u1, lo, hi, depth=.12):
    """Coursed grey stone in three tones."""
    bay.ledge(wall, STONE, u0, u1-u0, lo, hi, depth)
    rows = max(1, round((hi-lo)/.6))
    for k in range(rows):
        u, z = u0, lo+k*(hi-lo)/rows
        while u < u1-.1:
            w = min(rng.uniform(1.2, 2.6), u1-u)
            bay.panel(wall, shade(rng.choice([STONE, LIGHT, '97958d']), rng.uniform(.94, 1.06)), u+.02, w-.04, z+.02, z+(hi-lo)/rows-.02, depth+.015)
            u += w


def hall():
    cx, w = (SPLIT-X)/2, X+SPLIT
    plan = rect(cx, 0, w, 2*Y)
    solid(wall, STONE, plan, BASE, .3)
    front, side, back, end = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    for bay in (front, back):
        s = 1 if bay is front else -1
        n = 12
        for i in range(n):
            a, b = bay.at(w*i/n, 0), bay.at(w*(i+1)/n, 0)
            za, zb = roof_z(a[0])-.3, roof_z(b[0])-.3
            wall.face(PANEL, [bay.at(w*i/n, .3), bay.at(w*(i+1)/n, .3), bay.at(w*(i+1)/n, zb), bay.at(w*i/n, za)])
            # Upper glazing follows the slope of the roof.
            if i not in ((0, 11) if s > 0 else (0,)):
                u = w*i/n
                lit = rng.random() < .3
                c = rng.choice(TINTS)
                (glow if lit else metal).face([shade(c, 1.15)]*2+[shade(c, .8)]*2, [bay.at(u+.05, 4.9, .04), bay.at(u+w/n-.05, 4.9, .04), bay.at(u+w/n-.05, zb-.35, .04), bay.at(u+.05, za-.35, .04)])
                bay.ledge(metal, 'e4e6e3', u-.05, .1, 4.8, min(za, zb)-.3, .22)
        bay.ledge(wall, BLUE, 0, w, 4.2, 4.75, .25)
    # Ground floor: stone at the harbour end, doors and glass beside it.
    stone_wall(front, 0, 6.6, .05, 4.2)
    windows(front, metal, metal, glow, rng, 6.8, 17.2, .3, 4.1, 2.6, TINTS, .3, bar=2.8)
    for k in range(4):
        front.panel(glow, ['dcca9c']*2+['8ba0a0']*2, 18.4+k*1.3, 1.22, .02, 2.7, .05)
        front.ledge(metal, '66767c', 18.35+k*1.3, .08, 0, 2.75, .12)
    front.panel(glow, 'd9c892', 18.4, 5.2, 2.85, 4.0, .05)
    windows(front, metal, metal, glow, rng, 24.4, 29.4, .3, 4.1, 2.5, TINTS, .3, bar=2.8)
    windows(back, metal, metal, glow, rng, .8, 16, .3, 4.1, 2.53, TINTS, .4, bar=2.8)
    for k in range(2):
        u = 17.5+k*5.5
        back.panel(metal, '3a4e57', u, 3.8, 0, 2.8, .04)
        back.ledge(metal, 'c9cecb', u+1.86, .08, 0, 2.8, .1)
        back.panel(glow, 'e0cc93', u, 3.8, 2.85, 3.25, .06)
    stone_wall(back, 27.5, w, .05, 4.2)
    # Harbour end, narrow slots in a blind wall.
    wall.face(PANEL, [end.at(0, .3), end.at(2*Y, .3), end.at(2*Y, roof_z(-X)-.3), end.at(0, roof_z(-X)-.3)])
    stone_wall(end, 0, 2*Y, .05, 4.2)
    for k in range(5):
        end.panel(glow if k == 1 else metal, ['648a99']*2+['4a6a78']*2, 2.6+k*3.1, 1.3, 4.9, 7.1, .04)
    hi = roof_z(SPLIT)-.3
    wall.face(PANEL, [side.at(0, LOW), side.at(2*Y, LOW), side.at(2*Y, hi), side.at(0, hi)])
    side.panel(metal, ['648a99']*2+['4a6a78']*2, 5, 9, LOW+.1, LOW+2.9, .04)
    for k in range(5):
        side.ledge(metal, 'd8dcda', 5+k*2.2, .1, LOW, LOW+2.95, .12)
    # Tilted roof plate, thick edge, seams along the fall.
    x0, x1, y = -X-1.5, SPLIT+1.2, Y+1.7
    a, b = roof_z(x0), roof_z(x1)
    p = [(x0, -y), (x1, -y), (x1, y), (x0, y)]
    z = [a, b, b, a]
    metal.face('9fb0b7', [(*q, k) for q, k in zip(p, z)])
    wall.face('cfd2ce', [(*q, k-.42) for q, k in zip(p, z)][::-1])
    for i in range(4):
        j = (i+1) % 4
        wall.face('eceeeb', [(*p[i], z[i]-.42), (*p[j], z[j]-.42), (*p[j], z[j]), (*p[i], z[i])])
    for i in range(23):
        v = -y+.3+i*(2*y-.6)/22
        metal.face('bfcbcf', [(x0, v-.05, a+.04), (x1, v-.05, b+.04), (x1, v+.05, b+.04), (x0, v+.05, a+.04)])
    text = '용기포항여객터미널'
    size = 1.25
    # The name stands in front of the upper glazing on a white board.
    u = 14.6-sign_width(size, text)/2
    front.ledge(wall, 'f0f1ee', u-.5, sign_width(size, text)+1, 5.2, 7.0, .4)
    sign(glow, '2d6f93', front, u, 5.48, size, text, .43)


def low_wing():
    x0, w = SPLIT, X-SPLIT
    plan = rect(x0+w/2, 0, w, 2*Y-1.4)
    solid(wall, STONE, plan, BASE, .3)
    solid(wall, 'd4d7d2', plan, .3, LOW)
    front, end, back, _ = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    windows(front, metal, metal, glow, rng, 1.5, 15.5, 1, 3.6, 2.33, TINTS, .3)
    stone_wall(front, 16.5, w, .05, 4.1)
    windows(back, metal, metal, glow, rng, 9, 24, 1, 3.6, 2.5, TINTS, .3)
    # Freight doors for island goods.
    for k in range(2):
        back.panel(metal, '8a979b', 1.2+k*3.7, 3.2, 0, 3.4, .04)
        for i in range(6):
            back.panel(metal, '76848a', 1.2+k*3.7, 3.2, .3+i*.5, .36+i*.5, .05)
    windows(end, metal, metal, glow, rng, 3, 14, 1, 3.6, 2.2, TINTS, .3)
    solid(wall, BLUE, rect(x0+w/2, 0, w+.5, 2*Y-.9), 4.2, 4.6, True)
    # Roof terrace with a parapet, view deck and stair head.
    for bay in (front, end, back):
        bay.ledge(wall, PANEL, 0, bay.width, LOW-.2, LOW+.45, .1)
    wall.box('9a7b5c', x0+9, 0, 15, 11, LOW, LOW+.08)
    rail(metal, 'c9cfcd', [(x0+1, -Y+1.2), (X-.4, -Y+1.2), (X-.4, Y-1.2), (x0+1, Y-1.2)], LOW+.2, 1.2, 2.6)
    for y in (-3, 0, 3):
        bench(wall, x0+13, y, .6, 2, LOW+.08)
    solid(wall, PANEL, rect(X-5, 3.4, 5, 6), LOW, 7.7)
    solid(metal, 'a9b6ba', rect(X-5, 3.4, 5.6, 6.6), 7.7, 7.95, True)
    for k in range(3):
        wall.box('a5abab', X-6.5+k*1.7, -4, 1.3, 1.1, LOW, LOW+1.2)
        metal.box('596468', X-6.5+k*1.7, -4, 1.0, .8, LOW+1.2, LOW+1.26)


def outdoors():
    # Canopy at the road doors and a covered way toward the pontoon.
    z = 3.5
    for x in (-10.4, -6.6, -3.2, 0.4):
        post(wall, 'e6e8e5', x, -Y-4.4, .16, BASE, z, 8)
        beam(metal, 'e6e8e5', (x, -Y, z+.32), (x, -Y-5, z+.02), .12, .2)
    sheet(metal, '91aab4', 'dfe2df', [(-11.4, -Y-5, z+.1), (1.4, -Y-5, z+.1), (1.4, -Y, z+.42), (-11.4, -Y, z+.42)])
    Bay((-11.4, -Y-5), (1.4, -Y-5)).panel(wall, BLUE, 0, 12.8, z-.18, z+.2, .02)
    Bay((1.4, -Y-5), (1.4, -Y)).panel(wall, BLUE, 0, 5, z-.1, z+.4)
    Bay((-11.4, -Y), (-11.4, -Y-5)).panel(wall, BLUE, 0, 5, z-.1, z+.4)
    for x in (-8, -2):
        glow.box('ffe9c0', x, -Y-2.5, 1.8, .25, z+.02, z+.1)
    wall.box('b2b1aa', -5, -Y-3.4, 19, 6.8, -2, .03)
    wall.box('a9aaa5', 0, Y+3.2, 2*X, 6.4, BASE, .03)
    for i in range(9):
        x = -20+i*5
        for y in (Y+2.6, Y+5.4):
            post(metal, 'dfe3e1', x, y, .07, 0, 2.9, 6)
        beam(metal, 'dfe3e1', (x, Y+2.2, 2.95), (x, Y+5.8, 2.95), .1, .12)
    sheet(metal, '8ea8b2', 'dbe0de', [(-21, Y+2.1, 3.1), (21, Y+2.1, 3.1), (21, Y+5.9, 2.95), (-21, Y+5.9, 2.95)])
    glow.box('ffe9c0', 0, Y+4, 38, .1, 2.8, 2.86)
    for x in (-16, 7, 14):
        bench(wall, x, -Y-1.7, 2.2, .55)
    for x in (-24, 22):
        lamp(metal, glow, x, -Y-5, 6, turn=-pi/2, base=-2)
    # Three plain flagpoles facing the road.
    for k in range(3):
        post(metal, 'd3d7d6', 5+k*1.8, -Y-5.6, .05, -2, 8, 6)


if __name__ == '__main__':
    start()
    rng = Random(2012)
    wall = Finish('Stone and painted panel', .82, 0)
    metal = Finish('Roof sheet, glass and frames', .42, .2)
    glow = Finish('Waiting hall glow', .4, .05, (.8, .6, .35))
    hall()
    low_wing()
    outdoors()
    for m in (wall, metal, glow):
        m.build()
    export('ferry-baengnyeong-yonggipo.glb')
