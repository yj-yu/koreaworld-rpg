"""Incheon Open Port Museum, the former Japan First Bank branch of 1899.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-open-port-hall.
Metres. Blender -Y faces the museum street to the northeast. The main block
and the rear wing follow the mapped outline. Wall height, window rhythm, dome
size and balustrade spacing are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import (Bay, Finish, export, ngon, outline, pane, pierced,
                                                rect, shade, slab, solid, start, surround, turned)

W, D = 21.4, 12.7
STONE, LIGHT, JOINT = 'aca698', 'c3bdaf', '8a857a'
SLATE, COPPER, FRAME, DARK = '53585a', '6d8f83', 'e0dccf', '20262a'
WALL, TOP = 5.55, 7.25


def courses(bay, lo, hi, step, gaps=(), out=.012):
    """Dressed stone joints, stopped at the openings."""
    rng, z, k = Random(9), lo, 0
    while z < hi-.05:
        cuts = [0]+[v for a, b, s, t in sorted(gaps) if s < z < t for v in (a, b)]+[bay.width]
        for a, b in zip(cuts[::2], cuts[1::2]):
            if b-a > .1:
                bay.panel(stone, JOINT, a, b-a, z, z+.035, out)
                u = a+.4+.55*(k % 2)
                while u < b-.3:
                    bay.panel(stone, JOINT, u, .025, z+.035, min(z+step, hi), out)
                    u += 1.2+.25*rng.random()
        z, k = z+step, k+1


def window(bay, xc, w, sill, head, arched=False, lit=False):
    """Deep reveal, white timber sash and a black iron grille."""
    hole = (xc, w, sill, head, 1 if arched else 0)
    path = outline(*hole, 8)
    pane(lamps if lit else sheen, ['9a8a6b' if lit else '5b7078']*2+['34444c']*(len(path)-2), bay, path, -.34)
    for u in (xc-w/2, xc-.05, xc+w/2-.09):
        bay.panel(stone, FRAME, u, .09, sill, head, -.29)
    for z in (sill, sill+(head-sill)*.62, head-.09):
        bay.panel(stone, FRAME, xc-w/2, w, z, z+.09, -.28)
    for k in range(1, 8):
        bay.panel(sheen, DARK, xc-w/2+k*w/8-.012, .025, sill, head, -.1)
    for z in (sill+.25, (sill+head)/2, head-.3):
        bay.panel(sheen, DARK, xc-w/2, w, z, z+.04, -.09)


def balustrade(a, b):
    """Stone parapet pierced by round openings, closed by a coping."""
    bay = Bay(a, b)
    n = max(1, round(bay.width/.86))
    step, lo, hi, r, t = bay.width/n, WALL+.62, TOP-.24, .27, .26
    mid = (lo+hi)/2
    for j in range(n):
        c, h, k = (j+.5)*step, step/2, (hi-lo)/2
        ring, box = [], []
        for i in range(12):
            u, v = cos(2*pi*i/12), sin(2*pi*i/12)
            m = min(h/abs(u) if abs(u) > .01 else 9, k/abs(v) if abs(v) > .01 else 9)
            ring.append((c+r*u, mid+r*v))
            box.append((c+m*u, mid+m*v))
        # Square corners replace the two nearest cuts.
        for i in range(12):
            p, q, s, e = ring[i], ring[(i+1) % 12], box[i], box[(i+1) % 12]
            corner = abs(abs(s[0]-c)-h) < .001 and abs(abs(e[1]-mid)-k) < .001 or \
                abs(abs(s[1]-mid)-k) < .001 and abs(abs(e[0]-c)-h) < .001
            pts = [s]
            if corner and abs(s[0]-e[0]) > .001 and abs(s[1]-e[1]) > .001:
                pts.append((c+(h if s[0]+e[0] > 2*c else -h), mid+(k if s[1]+e[1] > 2*mid else -k)))
            pts += [e, q, p]
            stone.face(LIGHT, [bay.at(*v) for v in pts])
            stone.face(shade(LIGHT, .8), [bay.at(*v, -t) for v in reversed(pts)])
            stone.face(shade(LIGHT, .65), [bay.at(*p), bay.at(*q), bay.at(*q, -t), bay.at(*p, -t)])
    bay.ledge(stone, LIGHT, -.05, bay.width+.1, hi, TOP, .07)
    q = [bay.at(0, TOP), bay.at(bay.width, TOP), bay.at(bay.width, TOP, -t), bay.at(0, TOP, -t)]
    stone.face(LIGHT, q)
    back = Bay(b, a)
    back.panel(stone, shade(LIGHT, .8), 0, bay.width, hi, TOP, -t)


def block():
    plan = rect(0, 0, W, D)
    faces = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    solid(stone, shade(STONE, .85), rect(0, 0, W+.3, D+.3), -4, .75)
    c = W/2
    front = [(c+s*u, 1.35, 1.75, 4.5, 0) for s in (-1, 1) for u in (3.55, 6.1, 8.65)]
    sets = [front, [(D/2+u, 1.35, 1.75, 4.5, 0) for u in (-3.9, 0, 3.9)],
            [(3, 1.2, 2.2, 4.3, 0), (18.4, 1.2, 2.2, 4.3, 0), (14.2, 1.2, 2.2, 4.3, 0)],
            [(D/2+u, 1.35, 1.75, 4.5, 0) for u in (-3.9, 0, 3.9)]]
    for i, (bay, holes) in enumerate(zip(faces, sets)):
        pierced(stone, STONE, bay, .75, WALL, holes, depth=.36)
        courses(bay, 1.2, WALL-.3, .46, [(h[0]-.9, h[0]+.9, 1.5, 5) for h in holes])
        for h in holes:
            window(bay, *h[:4], lit=rng.random() < .45)
            surround(stone, LIGHT, bay, *h, .2, .09)
            if i != 2:
                # Hood on brackets with a keystone.
                bay.ledge(stone, LIGHT, h[0]-1.0, 2.0, 4.78, 4.94, .27)
                for s in (-.82, .82):
                    bay.ledge(stone, LIGHT, h[0]+s-.08, .16, 4.42, 4.78, .2)
                bay.ledge(stone, LIGHT, h[0]-.13, .26, 4.5, 4.8, .17)
        # Entablature with dentils, then the parapet.
        n = int(bay.width/.42)
        for k in range(n):
            bay.ledge(stone, LIGHT, .12+k*(bay.width-.24)/n, .19, WALL+.2, WALL+.38, .22)
        bay.panel(stone, shade(STONE, .8), 0, bay.width, WALL+.2, WALL+.4, .05)
    solid(stone, LIGHT, rect(0, 0, W+.24, D+.24), WALL-.02, WALL+.2, True)
    solid(stone, LIGHT, rect(0, 0, W+.8, D+.8), WALL+.38, WALL+.62, True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for k in range(10):
                q = .78 if k % 2 else .62
                stone.box(LIGHT, sx*(W/2+.1-q/2), sy*(D/2+.1-q/2), q, q, .78+k*.476, 1.2+k*.476)
    lo = rect(0, 0, W-.1, D-.1)
    for i in range(4):
        a, b = lo[i], lo[(i+1) % 4]
        if i:
            balustrade(a, b)
        else:
            balustrade(a, (-2.2, a[1]))
            balustrade((2.2, a[1]), b)
        solid(stone, LIGHT, rect(a[0]*.985, a[1]*.975, .62, .62), WALL+.6, TOP+.18)
        turned(stone, LIGHT, a[0]*.985, a[1]*.975, [(.18, TOP+.18), (.3, TOP+.45), (.2, TOP+.72), (0, TOP+.85)], 8)
    # Low hipped slate roof behind the parapet.
    z0, z1, a, b, r = WALL+.6, 9.0, W/2-.5, D/2-.5, W/2-6.2
    P = [(-a, -b, z0), (a, -b, z0), (a, b, z0), (-a, b, z0)]
    L, R = (-r, 0, z1), (r, 0, z1)
    for q in ([P[0], P[1], R, L], [P[1], P[2], R], [P[2], P[3], L, R], [P[3], P[0], L]):
        sheen.face([shade(SLATE, .85)]*2+[SLATE]*(len(q)-2), q)
    for k in range(1, 9):
        t = k/9
        z = z0+(z1-z0)*t
        x, y = a+(r-a)*t, b*(1-t)
        ring = [Bay((-x, -y), (x, -y)), Bay((x, -y), (x, y)), Bay((x, y), (-x, y)), Bay((-x, y), (-x, -y))]
        for bay in ring:
            bay.panel(sheen, '3e4346', 0, bay.width, z-.02, z+.035, .03)
    sheen.box('6b7072', 0, 0, 2*r+.2, .3, z1-.05, z1+.14)


def entrance():
    y, w = -D/2, 4.4
    plan = [(-w/2, y-1), (w/2, y-1), (w/2, y+.4), (-w/2, y+.4)]
    front = Bay(*plan[:2])
    m = w/2
    solid(stone, shade(STONE, .85), [(-w/2-.12, y-1.12), (w/2+.12, y-1.12), (w/2+.12, y), (-w/2-.12, y)], -4, .45)
    arch = (m, 2.1, .45, 3.35, 1)
    path = pierced(stone, STONE, front, .45, WALL+.4, [arch], depth=.8, n=14)[0]
    courses(front, .9, WALL-.1, .46, [(m-1.7, m+1.7, .4, 5.1)])
    for bay in (Bay(plan[1], plan[2]), Bay(plan[3], plan[0])):
        bay.panel(stone, STONE, 0, bay.width, .45, WALL+.4)
        courses(bay, .9, WALL-.1, .46)
    surround(stone, LIGHT, front, *arch, .34, .1, 14, False)
    for i in range(1, 14, 2):
        t = pi*i/14
        c, s = cos(t), sin(t)
        p = [(m+q*c-e*s, 3.35+q*s+e*c) for q, e in ((1.07, -.012), (1.37, -.012), (1.37, .012), (1.07, .012))]
        pane(stone, JOINT, front, p, .112)
    front.ledge(stone, LIGHT, m-.2, .4, 4.32, 4.98, .24)
    # Paired doors, transom light and a lantern.
    pane(stone, '3d3128', front, path, -.8)
    for s in (0, 1):
        u = m-1.02+s*1.03
        front.panel(stone, '64503d', u, 1.0, .5, 2.95, -.76)
        for z0, z1 in ((.65, 1.3), (1.45, 2.8)):
            front.panel(sheen if z1 > 2 else stone, '4b6068' if z1 > 2 else '54412f', u+.15, .7, z0, z1, -.74)
        front.panel(sheen, 'b59a5b', m-.1+s*.14, .05, 1.3, 1.7, -.72)
    fan = outline(m, 1.9, 3.2, 3.38, 1, 12)
    pane(lamps, 'd0b27a', front, fan, -.76)
    for i in range(1, 6):
        t = pi*i/6
        p = [(m+q*cos(t)-e*sin(t), 3.3+q*sin(t)+e*cos(t)) for q, e in ((.1, -.025), (.93, -.025), (.93, .025), (.1, .025))]
        pane(stone, FRAME, front, p, -.74)
    # Attached columns on tall pedestals carry the porch cornice.
    for s in (-1, 1):
        x = s*1.79
        stone.box(LIGHT, x, y-1.16, .62, .5, -1, 1.35)
        turned(stone, [LIGHT]*2+[shade(LIGHT, 1.03)]+[LIGHT]*3, x, y-1.18,
               [(.28, 1.35), (.24, 1.47), (.21, 1.55), (.18, 4.7), (.2, 4.78), (.28, 4.95), (.28, 5.0)], 12)
        stone.box(LIGHT, x, y-1.18, .6, .6, 5, 5.18)
    for z, h, o in ((5.18, .34, .32), (WALL+.38, .26, .55)):
        solid(stone, LIGHT, [(-w/2-o*.6, y-1-o), (w/2+o*.6, y-1-o), (w/2+o*.6, y+.3), (-w/2-o*.6, y+.3)], z, z+h, True)
    for k in range(9):
        front.ledge(stone, LIGHT, .1+k*.51, .2, WALL+.18, WALL+.38, .35)
    # Curved pediment above the porch.
    base = WALL+.64
    solid(stone, LIGHT, [(-w/2, y-1.05), (w/2, y-1.05), (w/2, y-.4), (-w/2, y-.4)], base, base+.36)
    face = Bay((-w/2, y-1.05), (w/2, y-1.05))
    rear = Bay((w/2, y-.4), (-w/2, y-.4))
    arc = [(m+1.6*cos(pi*i/14), base+.36+1.0*sin(pi*i/14)) for i in range(15)]
    pane(stone, STONE, face, arc, 0)
    pane(stone, STONE, rear, arc, 0)
    for (a, za), (b, zb) in zip(arc, arc[1:]):
        a1, b1 = m+(a-m)*1.12, m+(b-m)*1.12
        za1, zb1 = base+.36+(za-base-.36)*1.16, base+.36+(zb-base-.36)*1.16
        stone.face(LIGHT, [face.at(a1, za1, .1), face.at(b1, zb1, .1), face.at(b, zb, .1), face.at(a, za, .1)])
        stone.face(LIGHT, [face.at(b1, zb1, .1), face.at(a1, za1, .1), face.at(a1, za1, -.65), face.at(b1, zb1, -.65)])
    pane(stone, LIGHT, face, [(m+.42*cos(2*pi*i/14), base+.78+.42*sin(2*pi*i/14)) for i in range(14)], .06)
    pane(sheen, '3b4a50', face, [(m+.28*cos(2*pi*i/14), base+.78+.28*sin(2*pi*i/14)) for i in range(14)], .08)
    # Broad entrance steps.
    for k in range(3):
        stone.box(shade(LIGHT, .96-.05*k), 0, y-1.35-.17*k, 2.9+.3*k, 1.1+.34*k, -1.2, .44-.15*k)
    for s in (-1, 1):
        lamps.box('e0cfa2', s*1.32, y-1.2, .15, .16, 3.0, 3.32)
        sheen.box(DARK, s*1.32, y-1.19, .21, .22, 3.32, 3.38)


def dome():
    cx, cy = 0, -D/2+2.15
    solid(stone, STONE, rect(cx, cy, 4.7, 4.7, .9), 6, 7.75)
    solid(stone, LIGHT, rect(cx, cy, 5, 5, 1), 7.7, 7.92, True)
    ring = ngon(cx, cy, 2.12, 16, pi/16)
    for i in range(16):
        bay = Bay(ring[i], ring[(i+1) % 16])
        bay.panel(stone, STONE, 0, bay.width, 7.9, 8.75)
        if i % 2:
            u = bay.width/2
            pane(lamps, 'c1a672', bay, [(u+.24*cos(2*pi*j/10), 8.33+.24*sin(2*pi*j/10)) for j in range(10)], .03)
            bay.ledge(stone, LIGHT, .04, .09, 7.92, 8.72, .06)
            bay.ledge(stone, LIGHT, bay.width-.13, .09, 7.92, 8.72, .06)
    solid(stone, LIGHT, ngon(cx, cy, 2.36, 24), 8.72, 8.95, True)
    prof = [(2.14*cos(t), 8.95+2.05*sin(t)) for t in [i*pi/2/8 for i in range(8)]]
    turned(sheen, [shade(COPPER, .92+.025*i) for i in range(8)], cx, cy, prof, 32)
    for i in range(16):
        t = 2*pi*i/16
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            q = [(cx+(r+.05)*cos(t)-e*sin(t), cy+(r+.05)*sin(t)+e*cos(t), z+.02)
                 for r, z, e in ((r0, z0, -.03), (r0, z0, .03), (r1, z1, .03), (r1, z1, -.03))]
            sheen.face('88a598', q)
    turned(sheen, shade(COPPER, .85), cx, cy, [(.55, 10.85), (.44, 10.98), (.44, 11.35), (.58, 11.42), (.3, 11.7), (.08, 11.9), (.08, 12.15), (.16, 12.28), (0, 12.75)], 12)
    # Small ridge skylight behind the dome.
    for x in (0,):
        stone.box(LIGHT, x, 1.2, 2.2, 1.6, 8.4, 9.35)
        slab(sheen, '5f7f86', [(x-1.25, .3, 9.35), (x+1.25, .3, 9.35), (x+1.25, 1.2, 9.85), (x-1.25, 1.2, 9.85)], .06)
        slab(sheen, '5f7f86', [(x+1.25, 2.1, 9.35), (x-1.25, 2.1, 9.35), (x-1.25, 1.2, 9.85), (x+1.25, 1.2, 9.85)], .06)


def wing():
    """Plain stone strongroom block reached by a short link."""
    for x0, x1, y0, y1, h in ((2.3, 5.7, 6.3, 10.3, 3.6), (.4, 5.6, 10.2, 17.4, 4.3)):
        plan = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for i in range(4):
            bay = Bay(plan[i], plan[(i+1) % 4])
            bay.panel(stone, shade(STONE, .85), 0, bay.width, -4, .3, .06)
            holes = [(bay.width*(k+.5)/2, .9, 1.6, 2.9, 0) for k in range(2)] if i in (1, 3) else []
            pierced(stone, STONE, bay, .3, h, holes)
            courses(bay, .5, h-.2, .5, [(q[0]-.6, q[0]+.6, 1.4, 3.1) for q in holes])
            for q in holes:
                window(bay, *q[:4], lit=rng.random() < .3)
                surround(stone, LIGHT, bay, *q, .13, .05)
            bay.ledge(stone, LIGHT, -.2, bay.width+.4, h-.2, h, .22)
        m, o = (x0+x1)/2, .35
        slab(sheen, SLATE, [(x0-o, y1+o, h), (x0-o, y0, h), (m, y0, h+1.5), (m, y1+o, h+1.5)])
        slab(sheen, SLATE, [(x1+o, y0, h), (x1+o, y1+o, h), (m, y1+o, h+1.5), (m, y0, h+1.5)])
        stone.face(STONE, [(x1, y1, h), (x0, y1, h), (m, y1, h+1.35)])
        if y0 > 9:
            stone.face(STONE, [(x0, y0, h), (x1, y0, h), (m, y0, h+1.35)])


def build():
    global stone, sheen, lamps, rng
    start()
    stone = Finish('Dressed granite and timber', .8, 0)
    sheen = Finish('Copper dome, slate and glass', .46, .2)
    lamps = Finish('Bank hall lamps glow', .4, .05, (.55, .4, .21))
    rng = Random(1899)
    block()
    entrance()
    dome()
    wing()
    for finish in (stone, sheen, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-open-port-hall.glb')
