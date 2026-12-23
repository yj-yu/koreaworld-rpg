"""Imjingak, the three-storey viewing building in Paju.

Metres, local x and z of the plan are along the building, turned by ry in the
placement file. The satellite picture shows one flat beige roof over the whole
building with a rounded north end, an oval roof light, a white roof house, a
glass roof light in the south and a rail all round. A long balcony runs along
the west side. Storey heights and the window pattern are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_peace_paju_odusan import DARK, TINTS, ccw, edges, export, offset, railing, ring, start, windows

IVORY, WARM, SLAB = 'd5d0c4', 'b9ac98', 'e2dfd6'
F1, F2, F3 = 4.4, 8.6, 12.6


def outline():
    """Roof edge in local x and z. Both north corners are rounded."""
    def corner(cx, cz, r, a0, a1, n=6):
        return [(cx+r*cos(a0+(a1-a0)*i/n), cz+r*sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
    w, e, r1, r2 = -12.2, 8.7, 5, 8
    return corner(w+r1, -28.2+r1, r1, pi, 1.5*pi)+corner(e-r2, -26.8+r2, r2, 1.5*pi, 2*pi)+[(5.8, 28.8), (w, 28.8)]


def storeys(rng):
    plan = ccw(outline())
    solid(stone, IVORY, plan, -4, F3)
    for bay in edges(plan):
        long = bay.width > 5
        bay.ledge(stone, WARM, 0, bay.width, -4, .35, .25)
        # Shop glass below, ribbon windows above.
        windows(bay, .35, F1-.4, .5, 3.55, 4.6 if long else 2.2, .88, rng, .3, .25, IVORY)
        windows(bay, F1, F2-.4, F1+1, F2-.95, 2.3, .82, rng, .16, .25, IVORY)
        windows(bay, F2, F3-.3, F2+.8, F3-.8, 2.9 if long else 2.2, .9, rng, .25, .25, IVORY)
        if long:
            for i in range(int(bay.width/5.8)+1):
                bay.ledge(stone, IVORY, min(i*5.8, bay.width-.5), .5, .35, F3-.3, .5)
    # Floor slabs give the long horizontal lines.
    for z, d in ((F1, .55), (F2, .55)):
        ring(stone, SLAB, offset(plan, d), offset(plan, -.1), z-.45, z)
    ring(stone, SLAB, offset(plan, .8), offset(plan, -.3), F3-.45, F3+.6)
    railing(trim, offset(plan, .55), F3+.6, .6, 2.2, 'c9cccb')
    # Balconies on the west side, with solid fronts.
    for z in (F1, F2):
        stone.box(SLAB, -13.35, -4.6, 2.2, 46, z-.35, z)
        stone.box(IVORY, -14.38, -4.6, .16, 46, z, z+.95)
        trim.box('c9cccb', -14.38, -4.6, .08, 46, z+1.1, z+1.17)
        for k in range(17):
            trim.box('c9cccb', -14.38, -27.4+2.85*k, .06, .06, z+.95, z+1.1)
    for k in range(9):
        stone.box(SLAB, -14.2, -26.6+5.5*k, .4, .4, -4, F2-.35)
    # Beige deck.
    stone.face('b9ab93', [(*p, F3+.05) for p in offset(plan, -.3)])
    for k in range(1, 14):
        y = -28.8+4*k
        stone.face('a89a83', [(-11.6, y, F3+.07), (5.9+(28.8+y)/57*2.6, y, F3+.07), (5.9+(28.8+y)/57*2.6, y+.06, F3+.07), (-11.6, y+.06, F3+.07)])


def oval(x, y, a, b, n=20, turn=.32):
    c, s = cos(turn), sin(turn)
    return [(x+a*cos(2*pi*k/n)*c-b*sin(2*pi*k/n)*s, y+a*cos(2*pi*k/n)*s+b*sin(2*pi*k/n)*c) for k in range(n)]


def roof(rng):
    # Oval roof light with a white kerb and dark ribs.
    rim, pane = oval(1.9, 13.9, 2.3, 4.2), oval(1.9, 13.9, 1.85, 3.75)
    ring(stone, SLAB, rim, pane, F3, F3+.95)
    top = (1.9, 13.9, F3+1.5)
    for i, (p, q) in enumerate(zip(pane, pane[1:]+pane[:1])):
        trim.face(['5b747c', '6b858c', '4e666f'][i % 3], [(*p, F3+.9), (*q, F3+.9), top])
        if i % 2 == 0:
            trim.face('dfe2e2', [(p[0], p[1], F3+.95), (p[0]+.1, p[1]+.1, F3+.95), (top[0]+.05, top[1]+.05, F3+1.56), (top[0], top[1], F3+1.56)])
    # White roof house with the stair door.
    x, y = -.6, 1.5
    stone.box('e6e4dd', x, y, 8.6, 4.4, F3, F3+3.2)
    stone.box('f0eee8', x, y, 9.1, 4.9, F3+3.2, F3+3.5)
    for bay in edges(rect(x, y, 8.6, 4.4)):
        n = max(1, round(bay.width/2.2))
        for k in range(n):
            u = bay.width*(k+.5)/n-.8
            bay.panel(glow if k == 1 else trim, 'a99f86' if k == 1 else '4b626b', u, 1.6, F3+.15, F3+2.4, .04)
            bay.panel(trim, 'c9cccb', u+.77, .06, F3+.15, F3+2.4, .07)
    trim.box('8f9694', -7.4, 3.2, 2.6, 2.2, F3, F3+1.6)
    trim.box('666d6d', -7.4, 3.2, 2, 1.6, F3+1.6, F3+1.66)
    # Rectangular glass roof light near the south end.
    x, y = -2.6, -24.4
    stone.box(SLAB, x, y, 8.6, 4.6, F3, F3+.6)
    for i in range(6):
        for j in range(2):
            a, b = x-4+1.34*i, y-2+2.03*j
            up = (F3+.7, F3+1.25) if j == 0 else (F3+1.25, F3+.7)
            trim.face(rng.choice(['6b858c', '5b747c', '7a939a']), [(a, b, up[0]), (a+1.24, b, up[0]), (a+1.24, b+1.95, up[1]), (a, b+1.95, up[1])])
    for s in (-4, 4.04):
        q = [(x+s, y-2, F3+.6), (x+s, y+2, F3+.6), (x+s, y, F3+1.25)]
        trim.face('5b747c', q if s > 0 else q[::-1])
    # Coin telescopes facing the river, and benches.
    for x, y in ((-8.6, 26), (-5.6, 27.2), (-2.4, 27.3), (.8, 26.4), (3.6, 24.6), (5.9, 22.2)):
        trim.box('566068', x, y, .16, .16, F3, F3+1.1)
        trim.box('7f8b91', x, y, .28, .6, F3+1.1, F3+1.42)
    for y in (-7, -13, -19):
        trim.box('8f7961', -8.6, y, .55, 3.2, F3+.4, F3+.5)
        for k in (-1, 1):
            trim.box('6e7578', -8.6, y+1.2*k, .5, .1, F3+.05, F3+.4)
    for x, y in ((6.9, 14), (6.2, 0), (5.6, -14)):
        trim.box('d8d6cc', x, y, .12, .12, F3, F3+3)
        glow.box('f2e2bd', x, y, .34, .34, F3+3, F3+3.3)
    # Low plant yard behind the south end.
    for x, y, w, d, h in ((-6, -33.4, 6, 3.4, 2.6), (.6, -32.6, 5, 2.6, 1.9)):
        stone.box('c9c5ba', x, y, w, d, -3, h)
        trim.box('848c8b', x, y, w-.8, d-.8, h, h+.7)


def entrances():
    """Glazed lobbies under canopies on both long sides, with steps down east."""
    for x, y, s in ((7.6, 4, 1), (-14.2, 12, -1)):
        low = -2 if s > 0 else 0
        w = 9
        stone.box('b4aea2', x+s*2.2, y, 4.2, w+1, -4, .3)
        for k in range(8 if s > 0 else 2):
            top = .3-.16*(k+1)
            stone.box('c2bcb0', x+s*(4.3+.34*(k+.5)), y, .34, w+1, -4, top)
        solid(stone, SLAB, rect(x+s*2.4, y, 5, w+2), 3.45, 3.95, bottom=True)
        glow.box('f3e4c0', x+s*2.6, y, 3, w-1, 3.38, 3.46)
        for k in (-1, 1):
            stone.box(IVORY, x+s*4.2, y+k*w*.48, .5, .5, .3, 3.45)
        glow.box('a99f86', x+s*.4, y, .2, w-.6, .35, 3.4)
        for k in range(7):
            trim.box('646d70', x+s*.55, y+(k-3)*1.38, .12, .1, .3, 3.45)
        trim.box('646d70', x+s*.55, y, .14, w-.4, 2.55, 2.68)
        for k in (-1, 1):
            trim.box('c5c9c9', x+s*.68, y+k*.2, .06, .05, 1, 1.9)


if __name__ == '__main__':
    start()
    mats = stone, trim, glow = kit.finishes('Ivory facade panels')
    glass = trim
    rng = Random(1972)
    storeys(rng)
    roof(rng)
    entrances()
    export('peace-paju-imjingak', mats)
