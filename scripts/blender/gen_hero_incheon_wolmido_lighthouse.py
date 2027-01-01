"""Wolmi Light, the north breakwater lighthouse of the Incheon lock gate.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-wolmido-lighthouse.
Metres. The bow points along -X toward open water, the breakwater walk runs
north along +Y to the museum shore. The light of 1977 was rebuilt in 2026 in
the form of a sailing boat. Its place, the slim white hull across the pier
head and the pier follow satellite pictures, the timber walk with white rails
follows photos. Sail curves, tower, frames and lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import (Bay, Finish, export, ngon, outline, pane, shade,
                                                solid, start, surround, turned)
from incheon_coast_kit import beam, sign, sign_width

WHITE, CREAM, NAVY = 'e6e8e6', 'd3d8d8', '2c4c6b'
CONCRETE, STEEL, DARK = '9b9c98', 'a9b2b5', '2a3135'
DECK, HULL = 0, 1.35
LEVEL = 3.6                       # deck of the breakwater above the sea
AX = (.104, .9946)                # breakwater axis
LONG, RAMP = 111, 14


def hull(k, n=14):
    """Boat plan, rounded at the stern and pointed at the bow."""
    pts = []
    for i in range(n+1):
        t = i/n
        pts.append((3.2-15.1*t, -1.6*k*min(1, (1.05-t)*2.6)**.72*(min(1, .62+t*1.9))))
    pts[-1] = (-11.9-.7*(k-1), 0)
    return pts+[(x, -y) for x, y in reversed(pts[:-1])]


def way(t, d):
    """Plan point t metres up the breakwater and d metres to its east side."""
    return -.7+AX[0]*t+AX[1]*d, AX[1]*t-AX[0]*d


def height(t):
    return LEVEL-2.2*max(0, t-LONG)/RAMP


HEAD = [(-7.4, 1), (4.2, -1.6), (7.6, 1.2), (7.2, 5), (3.4, 9.5), (-4.4, 9.5), (-6.6, 5)]


def stone_wall(a, b, za, zb, low, seed):
    """Weathered block courses. The lowest ones are dark from the tide."""
    bay, rng = Bay(a, b), Random(seed)
    rows = 5
    n = max(1, round(bay.width/4.4))
    for r_ in range(rows):
        for k in range(n):
            u0, u1 = bay.width*k/n, bay.width*(k+1)/n
            z = lambda u, v: low+(za+(zb-za)*u/bay.width-low)*v
            c = shade('6c675b' if r_ < 2 else 'a89c82', rng.uniform(.88, 1.08))
            g = .05
            shell.face(c, [bay.at(u0+g, z(u0, r_/rows), .04), bay.at(u1, z(u1, r_/rows), .04),
                           bay.at(u1, z(u1, (r_+1)/rows)-g, .04), bay.at(u0+g, z(u0, (r_+1)/rows)-g, .04)])
    bay.panel(shell, '55524a', 0, bay.width, low, min(za, zb), 0)


def breakwater():
    low = -3
    # Straight walk, then a ramp down to the shore.
    step = 7.4
    stops = [9+step*k for k in range(int((LONG-9)/step))]+[LONG, LONG+RAMP]
    for k, (a, b) in enumerate(zip(stops, stops[1:])):
        za, zb = height(a), height(b)
        stone_wall(way(a, 2.6), way(b, 2.6), za-.12, zb-.12, low, k)
        stone_wall(way(b, -2.6), way(a, -2.6), zb-.12, za-.12, low, 90+k)
        for d0, d1, c in ((-2.6, 0, '8c6f58'), (0, 2.6, '9a7d64')):
            shell.face(c, [(*way(a, d0), za), (*way(a, d1), za), (*way(b, d1), zb), (*way(b, d0), zb)])
        # Board joints and the pale kerb on both sides.
        for q in range(1, 5):
            t, d = a+(b-a)*q/5, .03
            z = za+(zb-za)*q/5+.012
            shell.face('6f5746', [(*way(t-d, -2.4), z), (*way(t-d, 2.4), z), (*way(t+d, 2.4), z), (*way(t+d, -2.4), z)])
        for d in (-2.5, 2.5):
            beam(shell, 'c9c5ba', (*way(a, d), za), (*way(b, d), zb), .3, .24)
            # Timber handrail on white posts, with a glazed panel below.
            beam(shell, 'b08d62', (*way(a, d), za+1.15), (*way(b, d), zb+1.15), .12, .08)
            beam(shell, WHITE, (*way(a, d), za+.3), (*way(b, d), zb+.3), .05, .06)
            beam(shell, WHITE, (*way(a, d), za+.95), (*way(b, d), zb+.95), .05, .06)
            for q in range(3):
                t = a+(b-a)*q/3
                shell.box(WHITE, *way(t, d), .12, .12, height(t), height(t)+1.12)
                if t < LONG-1:
                    e = a+(b-a)*(q+1)/3
                    x, y = way(t+.25, d), way(e-.25, d)
                    for m, n in ((x, y), (y, x)):
                        Bay(m, n).panel(glass, ['b6cbc9']*2+['cbdad7']*2, 0, e-t-.5, za+.38, za+.9, .012)
        if k % 3 == 1:
            glow.box('d9e2cf', *way(a, -2.42), .1, .5, za+.1, za+.2)
    # Steps beside the ramp, as wide timber seats.
    for k in range(4):
        t = LONG+2+k*2.6
        solid(shell, shade('a07a60', 1-.04*(k % 2)), [way(t, .5), way(t, 2.3), way(t+2.6, 2.3), way(t+2.6, .5)], -1, height(t)-.02)
    # Blue arch at the shore end. It carries the short public name of the walk.
    gate = Bay(way(LONG+RAMP-1, 2.9), way(LONG+RAMP-1, 1.1))
    z = height(LONG+RAMP-1)
    for u in (0, 1.45):
        gate.ledge(shell, '2f7fc4', u, .35, z-1, z+2.7, .3)
    gate.ledge(shell, '2f7fc4', 0, 1.8, z+2.3, z+3.1, .3)
    gate.ledge(shell, '2f7fc4', .3, 1.2, z+3.1, z+3.4, .3)
    sign(shell, 'eef2f2', gate, .9-sign_width(.24, '등대길')/2, z+2.6, .24, '등대길', .32)
    # Pier head with its own wall, paving and armour stone on the east side.
    for k, (a, b) in enumerate(zip(HEAD, HEAD[1:]+HEAD[:1])):
        stone_wall(a, b, LEVEL-.05, LEVEL-.05, low, 40+k)
        if k in (0, 1, 2, 5, 6):
            bay = Bay(a, b)
            for v in (.4, .72, 1.1):
                beam(shell, STEEL, (*bay.at(0, 0, -.2)[:2], LEVEL+v), (*bay.at(bay.width, 0, -.2)[:2], LEVEL+v), .05, .05)
            n = max(1, round(bay.width/2))
            for q in range(n):
                shell.box(WHITE, *bay.at(bay.width*q/n, 0, -.2)[:2], .09, .09, LEVEL-.1, LEVEL+1.13)
    shell.face('bab5a8', [(*p, LEVEL-.03) for p in HEAD])
    rng = Random(77)
    for i in range(30):
        t = -.5+1.9*rng.random()
        q, s = 5.4+3.6*rng.random(), .8+.7*rng.random()
        x, y = 1.6+q*cos(t), 2.8+q*sin(t)
        z = 2.2-.62*(q-5.4)
        ph = rng.random()*pi
        base, top = ngon(x, y, s, 6, ph), ngon(x+.1, y-.08, s*.62, 6, ph+.12)
        foot = ngon(x, y, s*1.9, 6, ph)
        c = shade('9a968b', .82+.35*rng.random())
        for j in range(6):
            k = (j+1) % 6
            shell.face(shade(c, .85), [(*foot[j], z-3), (*foot[k], z-3), (*base[k], z), (*base[j], z)])
            shell.face(c, [(*base[j], z), (*base[k], z), (*top[k], z+s*.5), (*top[j], z+s*.5)])
        shell.face(shade(c, 1.1), [(*p, z+s*.5) for p in top])
    # Cabinet with a small beacon mast beside the old light, and a buoy box.
    shell.box('b9c0c0', 4.6, 6.4, .9, .6, LEVEL-.05, LEVEL+1.5)
    shell.box(STEEL, 4.6, 6.4, .08, .08, LEVEL+1.5, LEVEL+3.6)
    shell.box('d9772e', *way(14, 2.2), .35, .3, LEVEL, LEVEL+1.3)


def boat():
    stages = [(.8, DECK, NAVY), (.92, DECK+.5, WHITE), (1.0, HULL-.2, CREAM), (1.05, HULL, WHITE)]
    for (k0, z0, c), (k1, z1, _) in zip(stages, stages[1:]):
        a, b = hull(k0), hull(k1)
        for i in range(len(a)):
            j = (i+1) % len(a)
            shell.face([shade(c, .92)]*2+[c]*2, [(*a[i], z0), (*a[j], z0), (*b[j], z1), (*b[i], z1)])
    deck = hull(1.05)
    shell.face('b39670', [(*p, HULL) for p in deck])
    ring, inner = hull(1.05), hull(.98)
    for i in range(len(ring)):
        j = (i+1) % len(ring)
        shell.face(WHITE, [(*ring[i], HULL), (*ring[j], HULL), (*ring[j], HULL+.28), (*ring[i], HULL+.28)])
        shell.face(WHITE, [(*ring[i], HULL+.28), (*ring[j], HULL+.28), (*inner[j], HULL+.28), (*inner[i], HULL+.28)])
        shell.face(CREAM, [(*inner[j], HULL), (*inner[i], HULL), (*inner[i], HULL+.28), (*inner[j], HULL+.28)])
        if i != len(ring)-1:
            low = hull(.94)
            glow.face('a9cfd2', [(*[1.01*v for v in low[i]], DECK+.5), (*[1.01*v for v in low[j]], DECK+.5),
                                 (*[1.02*v for v in low[j]], DECK+.58), (*[1.02*v for v in low[i]], DECK+.58)])


def tower():
    r0, r1, top = 1.15, .8, 7.3
    turned(shell, [shade(WHITE, .9), WHITE, WHITE, WHITE], 0, 0,
           [(r0+.2, HULL), (r0+.2, HULL+.25), (r0, HULL+.4), ((r0+r1)/2, 4.4), (r1, top)], 28)
    # Door toward the stern and slit windows up the shaft.
    solid(shell, WHITE, [(.6, -.62), (1.42, -.62), (1.42, .62), (.6, .62)], HULL, HULL+2.45)
    bay = Bay((1.42, -.62), (1.42, .62))
    pane(shell, NAVY, bay, outline(.62, .8, HULL+.12, HULL+1.65, 1, 8), .02)
    surround(shell, CREAM, bay, .62, .8, HULL+.12, HULL+1.65, 1, .1, .06, 8, False)
    for z in (4.1, 5.7):
        r = r0+(r1-r0)*(z-HULL)/(top-HULL)
        for s in (-1, 1):
            q = Bay((-.2*s, -s*r), (.2*s, -s*r)) if s > 0 else Bay((.2, r), (-.2, r))
            pane(glow, '91a9aa', q, outline(.2, .34, z, z+.7, 1, 6), .06)
            surround(shell, CREAM, q, .2, .34, z, z+.7, 1, .08, .1, 6)
    # Corbelled gallery, lantern room and cap.
    turned(shell, [CREAM, WHITE, WHITE, CREAM], 0, 0, [(r1, top-.02), (1.15, top+.15), (1.62, top+.5), (1.66, top+.68), (.8, top+.68)], 28)
    g = [(1.56*cos(2*pi*i/20), 1.56*sin(2*pi*i/20)) for i in range(21)]
    for i in range(20):
        for q in (Bay(g[i], g[i+1]), Bay(g[i+1], g[i])):
            for z in (top+1.05, top+1.45):
                q.panel(shell, WHITE, 0, q.width, z, z+.05, .015)
        shell.box(WHITE, *g[i], .05, .05, top+.66, top+1.5)
    z = top+.68
    turned(shell, CREAM, 0, 0, [(.8, z), (.8, z+.45)], 16)
    turned(glass, '5f8485', 0, 0, [(.74, z+.45), (.74, z+1.45)], 12)
    turned(glow, '9fe0b9', 0, 0, [(.752, z+.7), (.752, z+1.2)], 12)
    for i in range(12):
        t = 2*pi*i/12
        shell.box(WHITE, .76*cos(t), .76*sin(t), .07, .07, z+.42, z+1.5)
    turned(shell, [CREAM, WHITE, WHITE, WHITE, STEEL, STEEL], 0, 0,
           [(.7, z+1.45), (.98, z+1.5), (.9, z+1.64), (.55, z+1.98), (.13, z+2.16), (.1, z+2.35), (0, z+2.5)], 20)
    shell.box(STEEL, 0, 0, .05, .05, z+2.4, z+3.3)


def sail(foot0, foot1, head, z0, z1, belly, lean, n=8, m=10):
    """Curved white panel sail with a steel edge, two skins and light lines."""
    def at(u, v, off=0):
        """u runs from the mast to the free edge, v up the sail."""
        a = foot0[0]+(head[0]-foot0[0])*v
        # Leech bows outward like a filled sail.
        b = foot1[0]+(head[0]-foot1[0])*v+lean*sin(pi*v)*.9
        x = a+(b-a)*u
        y = foot0[1]+(head[1]-foot0[1])*v+belly*sin(pi*u*.92)*(1-.65*v)
        return x, y+off, z0+(z1-z0)*v+.55*u*(1-v)

    flip = foot1[0] < foot0[0]
    for side, off in ((1, -.05), (-1, .05)):
        for i in range(n):
            for j in range(m):
                q = [at(u, v, off) for u, v in ((i/n, j/m), ((i+1)/n, j/m), ((i+1)/n, (j+1)/m), (i/n, (j+1)/m))]
                t = j/m
                c = shade(WHITE, .93+.07*((i+j) % 2)) if t > .16 else shade('6f97b4', 1+.5*t+.08*(i % 2))
                q = q if (side > 0) != flip else q[::-1]
                shell.face(c, q)
        # Battens divide the panels. Every second one carries a light line.
        for j in range(1, m):
            v = j/m
            for i in range(n):
                e = off*1.5
                q = [at(i/n, v-.004, e), at((i+1)/n, v-.004, e), at((i+1)/n, v+.005, e), at(i/n, v+.005, e)]
                q = q if (side > 0) != flip else q[::-1]
                (glow if j % 2 else shell).face('a7d4d6' if j % 2 else STEEL, q)
    # Edge tube, four sided.
    path = [(1, j/m) for j in range(m+1)]
    foot = [(i/n, 0) for i in range(n+1)]
    luff = [(0, j/m) for j in range(m+1)]
    for line in (path, foot, luff):
        for p, q in zip(line, line[1:]):
            a, b = at(*p), at(*q)
            for d0, d1 in (((-.08, -.08), (.08, -.08)), ((.08, -.08), (.08, .08)), ((.08, .08), (-.08, .08)), ((-.08, .08), (-.08, -.08))):
                horizontal = line is foot
                def move(c, d):
                    return (c[0], c[1]+d[0], c[2]+d[1]) if horizontal else (c[0]+d[0], c[1]+d[1], c[2])
                f = [move(a, d0), move(a, d1), move(b, d1), move(b, d0)]
                if horizontal and a[0] > b[0]:
                    f = f[::-1]
                shell.face(NAVY if horizontal else STEEL, f)


def rigging():
    # Main sail along the hull, a short one over the stern. Both stop below the lantern.
    sail((-1.6, .1), (-9.8, .1), (-1.05, .05), 2.5, 7.7, -1.0, -1.2)
    sail((1.45, -.1), (3.3, -.1), (.95, -.05), 3.4, 7.5, .5, .5, 4, 8)
    for x, y, top in ((1.2, -.1, 7.5), (-1.35, .1, 7.7)):
        shell.box(STEEL, x, y, .16, .16, HULL, top)
        for z in (3.6, 6.4):
            shell.box(STEEL, x*.75, y*.6, abs(x)*.6, .1, z, z+.1)
    shell.box(STEEL, -8.6, .1, .12, .12, HULL, 3.1)
    shell.box(WHITE, -12.1, 0, 1.6, .16, HULL+.2, HULL+.36)
    # Frame that carries the free end of the hull over the water.
    for x in (-10.5, -8.2):
        beam(shell, CONCRETE, (x, 0, .15), (-5.8, 1.6, -1.2), .3, .4)
    for x, y in ((-5.4, 3.4), (-1, 3), (3.4, 2.6), (5.8, 2.4)):
        shell.box(DARK, x, y, .3, .3, 0, .12)
        glow.box('d6d3b4', x, y, .22, .22, .12, .16)


def build():
    global shell, glass, glow
    start()
    shell = Finish('White concrete and coated steel', .62, .03)
    glass = Finish('Lantern glazing', .22, .2)
    glow = Finish('Green light and sail glow', .4, 0, (.22, .75, .5))
    boat()
    tower()
    rigging()
    # The light stands on the pier head. Everything after this is in sea level terms.
    for finish in (shell, glass, glow):
        finish.vertices = [(x, y, z+LEVEL) for x, y, z in finish.vertices]
    breakwater()
    for finish in (shell, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-wolmido-lighthouse.glb')
