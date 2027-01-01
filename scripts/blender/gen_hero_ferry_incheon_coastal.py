"""Incheon Port Coastal Passenger Terminal, Yeonan Pier.

Run node scripts/regional-landmarks/build-bespoke.mjs ferry-incheon-coastal.
Metres. Blender -Y is the city side with the doors, +Y is the quay. The mapped
outline and the satellite picture agree: a three storey bar 72 m long, a lower
ribbed front block, a glass pyramid over the entrance and a green roof terrace
on the quay side. Three storeys are published. Exact heights, window bays,
wall colours and lights are estimates.
"""
from math import cos, pi, sin
from random import Random

from incheon_coast_kit import (Bay, Finish, beam, bench, export, lamp, rail, rect, shade, sign,
                               sign_width, solid, start, turned, windows)

BASE = -6
LOW, FRONT, MAIN = 4.8, 9.2, 13.2            # roof levels of the three parts
X, Y = 31.5, 18.15                           # low and front blocks
XW, XE, YS, YN = -35.2, 37.45, -8.75, 9.15   # the tall bar
WHITE, GREY, STONE = 'e4e6e3', 'b4babc', '8f9290'
GREEN, SHEET, BLUE = '7da87c', '9fa4a4', '3f6f96'
TINTS = ['5b7f92', '668a9b', '4f7285', '7193a1']


def edges(x0, x1, y0, y1):
    """South, east, north and west faces, seen from outside."""
    return (Bay((x0, y0), (x1, y0)), Bay((x1, y0), (x1, y1)), Bay((x1, y1), (x0, y1)), Bay((x0, y1), (x0, y0)))


def block(x0, x1, y0, y1, top, roof, para=1.):
    """Walls, a parapet with a coping, and the roof surface inside it."""
    cx, cy, w, d = (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0
    solid(wall, STONE, rect(cx, cy, w, d), BASE, .6)
    solid(wall, WHITE, rect(cx, cy, w, d), .6, top)
    wall.face(roof, [(*p, top+.01) for p in rect(cx, cy, w, d)])
    parapet(x0, x1, y0, y1, top, para)


def parapet(x0, x1, y0, y1, top, h=1., t=.3, color='eceeeb'):
    for bx, by, w, d in (((x0+x1)/2, y0+t/2, x1-x0, t), ((x0+x1)/2, y1-t/2, x1-x0, t),
                         (x0+t/2, (y0+y1)/2, t, y1-y0-2*t), (x1-t/2, (y0+y1)/2, t, y1-y0-2*t)):
        wall.box(WHITE, bx, by, w, d, top, top+h-.12)
        wall.box(color, bx, by, w+.12, d+.12, top+h-.12, top+h)


def ribbed(x0, x1, y0, y1, z, fall=.5, step=.9):
    """Metal deck in long runs beside the length of the building."""
    n = round((y1-y0)/step)
    for i in range(n):
        a, b = y0+(y1-y0)*i/n, y0+(y1-y0)*(i+1)/n
        za, zb = z+fall*i/n, z+fall*(i+1)/n
        m = b-.16*(b-a)
        zm = za+(zb-za)*.84
        metal.face(SHEET if i % 3 else 'aab0b0', [(x0, a, za), (x1, a, za), (x1, m, zm), (x0, m, zm)])
        metal.face('7c8282', [(x0, m, zm+.09), (x1, m, zm+.09), (x1, b, zb+.09), (x0, b, zb+.09)])
        metal.face('6d7373', [(x0, m, zm), (x1, m, zm), (x1, m, zm+.09), (x0, m, zm+.09)])
    solid(wall, '858b8b', [(x0, y1-.05), (x1, y1-.05), (x1, y1), (x0, y1)], z-.3, z+fall+.08)
    for x, d in ((x0, 1), (x1, -1)):
        q = [(x, y0, z-.3), (x, y1, z-.3), (x, y1, z+fall), (x, y0, z)]
        wall.face(GREY, q if d < 0 else q[::-1])


def strip(bay, u0, u1, lo, hi, step=1.9, lit=.25):
    """One storey of ribbon windows in a recessed frame with a sill."""
    bay.panel(metal, '59646a', u0-.12, u1-u0+.24, lo-.12, hi+.12, .012)
    windows(bay, metal, metal, glow, rng, u0, u1, lo, hi, step, TINTS, lit)
    bay.ledge(wall, 'c9cecd', u0-.2, u1-u0+.4, lo-.24, lo-.08, .22)


def building():
    # Tall bar. Green waterproof deck to the west, metal decks to the east.
    block(XW, XE, YS, YN, MAIN, GREEN)
    ribbed(-7.5, 12, 2.2, YN-.4, MAIN+.1, .35)
    ribbed(12.4, XE-2.6, 2.4, YN-2.4, MAIN+.1, .35)
    ribbed(8.4, XE-3.4, YS+.5, -3.4, MAIN+.1, .35)
    for a, b in (((8.2, -3.3), (XE-3.4, -3.3)), ((XE-3.4, 2.3), (12.2, 2.3))):
        Bay(b, a).panel(wall, 'c3c8c6', 0, abs(b[0]-a[0]), MAIN, MAIN+.5)
    for x in (-30, -21, -12):
        wall.face('6f9a70', [(x, YS+.4, MAIN+.02), (x+.12, YS+.4, MAIN+.02), (x+.12, YN-.4, MAIN+.02), (x, YN-.4, MAIN+.02)])
    # Round tank with a ladder on the green deck.
    turned(wall, 'dcdfd9', -23.8, -4.4, [(1.7, MAIN), (1.7, MAIN+2.9), (1.85, MAIN+2.9), (1.85, MAIN+3.05), (0, MAIN+3.5)], 14)
    wall.box(GREY, -23.8, -4.4, 4, 4, MAIN, MAIN+.35)
    for x in (-24.05, -23.55):
        metal.box('8b9496', x, -6.25, .06, .06, MAIN, MAIN+3.3)
    for k in range(9):
        metal.box('8b9496', -23.8, -6.25, .5, .05, MAIN+.4+k*.32, MAIN+.44+k*.32)
    for x, y in ((-30.5, 5.6), (-28.4, 5.6), (-14, 5.9), (-11.9, 5.9)):
        metal.box('c6cbca', x, y, 1.5, .9, MAIN+.15, MAIN+1.35)
        metal.box('4e585c', x, y-.46, 1.1, .03, MAIN+.35, MAIN+1.2)
    # Lower front block and the quay side terrace.
    for x0, x1 in ((-X, -7), (3.2, X)):
        block(x0, x1, -Y, YS, FRONT, GREEN, .7)
    ribbed(-X+.5, -12, -Y+.5, YS-.1, FRONT+.08, .45)
    ribbed(8, X-.5, -Y+.5, YS-.1, FRONT+.08, .45)
    block(-X, X, YN, Y, LOW, GREEN, 1.)
    south, east, north, west = edges(XW, XE, YS, YN)
    for u0, u1 in ((2, 27), (40.5, 70.5)):
        strip(south, u0, u1, 10.7, 12.3, 1.9)
    strip(north, 2, 70.6, 6.6, 8.4, 2.1)
    strip(north, 2, 70.6, 10.6, 12.2, 2.1)
    # End walls are mostly solid with small windows, as the leaning view shows.
    for side in (east, west):
        for z in (2, 6.4, 10.6):
            for u in (2.2, 6.4, 10.6, 14.4):
                strip(side, u, u+1.3, z, z+1.5, 1.3, .3)
        for z in (4.6, 9):
            side.ledge(wall, 'cfd3d1', 0, side.width, z, z+.18, .1)
    for x0, x1 in ((-X, -7), (3.2, X)):
        f = Bay((x0, -Y), (x1, -Y))
        w = f.width
        strip(f, 1.2, w-1.2, 1.1, 3.6, 2.2, .45)
        strip(f, 1.2, w-1.2, 5.7, 7.9, 2.2, .3)
        f.ledge(wall, BLUE, 0, w, 4.35, 4.85, .14)
        n = round(w/5)
        for k in range(n+1):
            f.ledge(wall, 'f0f1ee', .1+k*(w-.6)/n, .45, .6, FRONT, .3)
    for bay in (Bay((X, -Y), (X, YS)), Bay((-X, YS), (-X, -Y))):
        for z in (1.4, 5.8):
            strip(bay, 2, 7.4, z, z+1.9, 1.8, .3)


def entrance():
    # Glazed entrance hall: a bowed blue glass roof, then the pyramid light.
    n, cx, r = 8, -1.9, 5.1
    arc = [(cx+r*sin(-pi/2+pi*i/n), -Y-2.1*cos(-pi/2+pi*i/n)) for i in range(n+1)]
    for a, b in zip(arc, arc[1:]):
        bay = Bay(a, b)
        solid_top = 9.4
        for z0, z1 in ((.1, 2.9), (3.05, 5.6), (5.7, solid_top)):
            bay.panel(glow if rng.random() < .35 else metal, ['89a9b8']*2+['4f7488']*2, 0, bay.width, z0, z1, .02)
        for z in (0, 2.9, 5.6, 9.2):
            bay.ledge(metal, 'dfe3e2', 0, bay.width, z, z+.16, .1)
        bay.ledge(metal, 'dfe3e2', -.05, .1, 0, solid_top, .12)
        # Roof glass climbs from the bowed wall to the head of the bar.
        p, q = [(cx+(x-cx)*.98, YS-.2, 12.4) for x, _ in (a, b)]
        metal.face(['3f6582', '3f6582', '6b93ac', '6b93ac'], [(*a, solid_top+.1), (*b, solid_top+.1), q, p])
        beam(metal, 'dfe3e2', (*a, solid_top+.16), (p[0], p[1], 12.46), .1, .1)
        wall.face(STONE, [(*a, BASE), (*b, BASE), (*b, .02), (*a, .02)])
        # A flat white hood follows the bow over the doors.
        o, k = [(cx+(x-cx)*1.12, -Y+(y+Y)*1.9-.6) for x, y in (a, b)]
        for z, flip in ((3.45, False), (3.1, True)):
            f = [(*o, z), (*k, z), (*b, z), (*a, z)]
            wall.face('f1f2ef' if not flip else 'c4c9c8', f[::-1] if flip else f)
        wall.wall(o, k, 3.1, 3.45, 'f1f2ef', 'f1f2ef')
        mx, my = (o[0]+a[0]+b[0]+k[0])/4, (o[1]+a[1]+b[1]+k[1])/4
        glow.box('ffeac0', mx, my, .5, .3, 3.04, 3.1)
    for s, x in ((-1, cx-r), (1, cx+r)):
        q = [(x, -Y, solid_top), (x, YS, solid_top), (x, YS, 12.4)]
        metal.face('6b93ac', q if s > 0 else q[::-1])
    for i in (2, 3, 4, 5):
        a, b = arc[i], arc[i+1]
        Bay(a, b).panel(glow, ['e2cf9c']*2+['8fa3a0']*2, .16, Bay(a, b).width-.3, .05, 2.6, .06)
    wall.box('b3b5b0', cx, -Y-3.6, 15, 3.6, -3, .05)
    # Pyramid light over the hall, 10 m square on a white kerb.
    x0, x1, y0, y1, z = -6.3, 3.9, -8.6, 1.2, MAIN+1.4
    solid(wall, WHITE, rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0), MAIN, z)
    parapet(x0-.15, x1+.15, y0-.15, y1+.15, z-.3, .5, .45, 'f3f4f1')
    top = ((x0+x1)/2, (y0+y1)/2, z+3.1)
    c = [(x0+.3, y0+.3), (x1-.3, y0+.3), (x1-.3, y1-.3), (x0+.3, y1-.3)]
    for i in range(4):
        a, b = c[i], c[(i+1) % 4]
        t = ['46708e', '5d86a0', '39607c', '50788f'][i]
        for k in range(4):
            p, q = [tuple(a[j]+(b[j]-a[j])*m/4 for j in (0, 1)) for m in (k, k+1)]
            metal.face([shade(t, 1+.07*(k % 2))]*2+[shade(t, 1.35)], [(*p, z+.1), (*q, z+.1), top])
            beam(metal, 'd6dcdc', (*p, z+.14), (top[0], top[1], top[2]+.03), .09, .07)
        for h in (.33, .66):
            p, q = [tuple(v+(w-v)*h for v, w in zip((*m, z+.1), top)) for m in (a, b)]
            beam(metal, 'd6dcdc', (p[0], p[1], p[2]+.04), (q[0], q[1], q[2]+.04), .07, .07)
    # Public name on the parapet above the front block.
    text = '인천항연안여객터미널'
    bay = Bay((XW, YS), (XE, YS))
    sign(glow, '2f6f9e', bay, 43.5, 12.72, 1.35, text, .1)
    assert sign_width(1.35, text) < 20


def quay():
    # Plain paved strip and gates below the terrace, with one bowed white hood.
    wall.box('a5a7a3', 0, Y+4.5, 2*X, 9, BASE, .02)
    back = Bay((X, Y), (-X, Y))
    for i in range(12):
        u = 1+i*5.17
        if i in (2, 5, 6, 9):
            back.panel(metal, '39505c', u, 3.9, .05, 2.75, .03)
            back.panel(glow, 'd9c08a', u, 3.9, 2.8, 3.1, .05)
            for k in range(4):
                back.ledge(metal, 'aab2b6', u+k*1.27, .09, .02, 2.8, .1)
        else:
            strip(back, u, u+3.9, 1.1, 3.1, 1.3, .35)
        back.ledge(wall, 'eceeeb', u-.7, .35, 0, LOW, .2)
    for i in range(8):
        a, b = (-1+4.4*cos(pi-pi*(i+j)/8) for j in (0, 1))
        ya, yb = (Y+.05+2.2*sin(pi*(i+j)/8) for j in (0, 1))
        wall.face('f4f5f2', [(a, Y, 5.95), (b, Y, 5.95), (b, yb, 5.7), (a, ya, 5.7)])
        wall.face('c4c9c8', [(a, ya, 5.3), (b, yb, 5.3), (b, Y, 5.3), (a, Y, 5.3)])
        wall.wall((b, yb), (a, ya), 5.3, 5.7, 'f4f5f2', 'f4f5f2')
    # The terrace edge is walked on, so it carries a rail and a few benches.
    rail(metal, 'c7ccca', [(-X+.4, Y-.5), (X-.4, Y-.5)], LOW+.9, .5, gap=4.2, bars=1)
    for x in (-24, -14, 8, 18):
        bench(wall, x, YN+3.6, 2.2, .5, LOW)
    rail(metal, 'c7ccca', [(-X, Y+8.9), (X, Y+8.9)], .02, gap=4.5)
    for x in (-24, 26):
        lamp(metal, glow, x, -Y-6, 7, turn=-pi/2, base=-3)


if __name__ == '__main__':
    start()
    rng = Random(1995)
    wall = Finish('Painted panel and stone', .8, 0)
    metal = Finish('Roof sheet, glass and frames', .42, .22)
    glow = Finish('Hall light glow', .4, .05, (.8, .6, .35))
    building()
    entrance()
    quay()
    for m in (wall, metal, glow):
        m.build()
    export('ferry-incheon-coastal.glb')
