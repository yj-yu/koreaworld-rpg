"""Wolmi Light, the north breakwater lighthouse of the Incheon lock gate.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-wolmido-lighthouse.
Metres. The bow points along -X toward open water. The light of 1977 was
rebuilt in 2026 in the form of a sailing boat. That theme, the white tower
of about 12 m and the green light are documented. The hull, sail curves,
frames, railings and lighting layout here are an original estimate.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import (Bay, Finish, export, ngon, outline, pane, shade,
                                                solid, start, surround, turned)

WHITE, CREAM, NAVY = 'e6e8e6', 'd3d8d8', '2c4c6b'
CONCRETE, STEEL, DARK = '9b9c98', 'a9b2b5', '2a3135'
DECK, HULL = .3, 1.75


def hull(k, n=14):
    """Boat plan, rounded at the stern and pointed at the bow."""
    pts = []
    for i in range(n+1):
        t = i/n
        pts.append((5.2-10.6*t, -2.35*k*min(1, (1.05-t)*2.6)**.72*(min(1, .62+t*1.9))))
    pts[-1] = (-5.4-.7*(k-1), 0)
    return pts+[(x, -y) for x, y in reversed(pts[:-1])]


def quay():
    # Round concrete head of the breakwater with an armour stone skirt.
    solid(shell, shade(CONCRETE, .8), ngon(0, 0, 9.2, 32), -4.5, -.05)
    solid(shell, CONCRETE, ngon(0, 0, 8.9, 32), -.05, .16)
    solid(shell, shade(CONCRETE, 1.08), ngon(0, 0, 7.2, 32), .16, DECK)
    rng = Random(77)
    for i in range(64):
        t = 2*pi*i/64
        if abs(t) < .42 or abs(t-2*pi) < .42:
            continue
        r, s = 9.6+1.7*rng.random(), .75+.65*rng.random()
        x, y, z = r*cos(t), r*sin(t), -1.6-(r-9.4)*.7
        ph = rng.random()*pi
        base, top = ngon(x, y, s, 6, ph), ngon(x+.1, y-.08, s*.62, 6, ph+.12)
        c = shade('7f807b', .82+.35*rng.random())
        for j in range(6):
            k = (j+1) % 6
            shell.face(shade(c, .85), [(*base[j], z-2), (*base[k], z-2), (*base[k], z), (*base[j], z)])
            shell.face(c, [(*base[j], z), (*base[k], z), (*top[k], z+s*.55), (*top[j], z+s*.55)])
        shell.face(shade(c, 1.1), [(*p, z+s*.55) for p in top])
    # Short ramp toward the museum shore.
    w = 2.1
    top = [(8, -w, .14), (18, -w, -1.2), (18, w, -1.2), (8, w, .14)]
    shell.face(CONCRETE, top)
    for i, j in ((0, 1), (1, 2), (2, 3)):
        a, b = top[i], top[j]
        shell.face(shade(CONCRETE, .82), [(*a[:2], -4.5), (*b[:2], -4.5), b, a])
    # Rail around the platform, open at the causeway.
    n = 40
    pts = [(8.55*cos(2*pi*i/n), 8.55*sin(2*pi*i/n)) for i in range(n+1)]
    for i in range(n):
        if i in (0, 1, n-2, n-1):
            continue
        for bay in (Bay(pts[i], pts[i+1]), Bay(pts[i+1], pts[i])):
            for z in (.62, 1.2):
                bay.panel(shell, STEEL, 0, bay.width, z, z+.06, .02)
        shell.box(WHITE, *pts[i], .09, .09, .1, 1.3)
    for s in (-1, 1):
        for i in range(5):
            x, z = 8.7+2.2*i, .14-1.34*(.7+2.2*i)/10
            shell.box(WHITE, x, s*1.98, .1, .1, z-.1, z+1.12)
        for bay in (Bay((8.7, s*1.98), (17.5, s*1.98)), Bay((17.5, s*1.98), (8.7, s*1.98))):
            back = bay.start.x > 9
            for z in (.55, 1.08):
                ends = [.046, -1.133][::-1] if back else [.046, -1.133]
                shell.face(STEEL, [bay.at(0, ends[0]+z, .02), bay.at(8.8, ends[1]+z, .02), bay.at(8.8, ends[1]+z+.06, .02), bay.at(0, ends[0]+z+.06, .02)])
    # Curved bench facing the light.
    for i in range(7):
        t = pi/2+.16*(i-3)
        shell.box('a9835d', 6*cos(t), 6*sin(t), .8, .45, DECK+.36, DECK+.46)
        shell.box(CONCRETE, 6*cos(t), 6*sin(t), .3, .3, DECK, DECK+.36)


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
    r0, r1, top = 1.25, .92, 9.9
    turned(shell, [shade(WHITE, .9), WHITE, WHITE, WHITE], 0, 0,
           [(r0+.2, HULL), (r0+.2, HULL+.25), (r0, HULL+.4), ((r0+r1)/2, 6), (r1, top)], 28)
    # Door toward the stern and slit windows up the shaft.
    solid(shell, WHITE, [(.6, -.62), (1.42, -.62), (1.42, .62), (.6, .62)], HULL, HULL+2.45)
    bay = Bay((1.42, -.62), (1.42, .62))
    pane(shell, NAVY, bay, outline(.62, .8, HULL+.12, HULL+1.65, 1, 8), .02)
    surround(shell, CREAM, bay, .62, .8, HULL+.12, HULL+1.65, 1, .1, .06, 8, False)
    for z in (5, 7.4):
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
    # Main sail toward the stern, jib toward the bow. Both stop below the lantern.
    sail((1.9, -.25), (6.1, -.25), (1.25, -.15), 4.45, 10.0, -1.1, 1.3)
    sail((-1.7, .2), (-6.2, .2), (-1.2, .1), 3.0, 9.6, -.95, -1.0)
    for x, y, top in ((1.55, -.25, 9.9), (-1.5, .2, 9.6)):
        shell.box(STEEL, x, y, .16, .16, HULL, top)
        for z in (3.2, 6, 8.6):
            shell.box(STEEL, x*.75, y*.6, abs(x)*.6, .1, z, z+.1)
    for x, y, h in ((5.0, -.35, 5.0), (-4.6, .0, 3.5)):
        shell.box(STEEL, x, y, .12, .12, HULL, h)
    # Bowsprit and ground lamps.
    shell.box(WHITE, -6, 0, 1.9, .16, HULL+.2, HULL+.36)
    for i in range(8):
        t = 2*pi*(i+.5)/8
        x, y = 6.7*cos(t), 6.7*sin(t)
        shell.box(DARK, x, y, .3, .3, DECK, DECK+.12)
        glow.box('d6d3b4', x, y, .22, .22, DECK+.12, DECK+.16)


def build():
    global shell, glass, glow
    start()
    shell = Finish('White concrete and coated steel', .62, .03)
    glass = Finish('Lantern glazing', .22, .2)
    glow = Finish('Green light and sail glow', .4, 0, (.22, .75, .5))
    quay()
    boat()
    tower()
    rigging()
    for finish in (shell, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-wolmido-lighthouse.glb')
