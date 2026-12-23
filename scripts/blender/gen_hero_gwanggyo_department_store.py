"""Department store in Gwanggyo by OMA. Metres, +X east, Blender -Y south, ry 0.

One triangulated skin covers the whole block. Cells inside a rising band turn
into faceted glass that swells out of the stone and winds round the walls
from the street to the roof garden. Band heights, swell and colours are estimates.
"""
from math import cos, exp, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwanggyo-department-store.glb'
PLAN = [(-58.9, -10.6), (-14.7, -52.6), (8.7, -51.9), (59.5, -.5), (0, 51.8)]
WALLS = [Bay(a, b) for a, b in zip(PLAN, PLAN[1:]+PLAN[:1])]
START = [sum(w.width for w in WALLS[:i]) for i in range(len(WALLS)+1)]
LOOP = START[-1]
BASE, ROOF, ROWS = -9.0, 73.5, 28
STEP = (ROOF-BASE)/ROWS
STONE = ['d3cabb', 'c0b39d', 'a99a83', 'dcd6ca', '91806a', 'b5a994', '7c6d5b']
# Perimeter position, centre height and half width of the public loop.
PATH = [(-.10, 6, 0), (.02, 9, 5), (.12, 13, 5), (.28, 17, 6), (.42, 26, 9), (.55, 31, 6),
        (.72, 33, 5), (.90, 37, 6), (1.05, 42, 7), (1.20, 49, 8), (1.33, 57, 12),
        (1.46, 61, 11), (1.60, 62, 6), (1.75, 64, 6), (1.92, 67, 7), (2.02, 70, 6), (2.08, 72, 0)]
# Lit shopfront and door openings: wall, first metre, width.
DOORS = [(4, 47, 25), (3, 5, 28), (1, 3, 17)]


def band(s, h):
    """Greater than zero inside the glass loop, one on its centre line."""
    best = -1
    for turn in (0, 1, 2):
        t = s/LOOP+turn
        for (a, ha, wa), (b, hb, wb) in zip(PATH, PATH[1:]):
            if a <= t < b:
                k = (t-a)/(b-a)
                w = wa+(wb-wa)*k
                if w > .5:
                    best = max(best, 1-abs(h-ha-(hb-ha)*k)/w)
    return best


def noise(s, h):
    a = 2*pi*s/LOOP
    return (sin(h*.13+2.2*sin(3*a)+1)+sin(h*.31+5*a)*.6+sin(9*a-h*.09)*.7)/2.3


def out(i, end):
    """Mitred outward direction at a wall end, so both walls share the point."""
    a, b = WALLS[i].out, WALLS[(i+1 if end else i-1) % len(WALLS)].out
    d = a+b
    return d/(1+a.dot(b))


def vertex(i, u, j):
    wall, h = WALLS[i], BASE+j*STEP
    s = START[i]+u*wall.width
    d = 0
    if 1 < j < ROWS:
        k = band(s % LOOP, h)
        r = Random(f'{round(s % LOOP, 1)}/{j}').random()
        d = (1.2+4.4*r)*min(1, k*1.7) if k > .12 and h > 5 else 0
    n = out(i, u > .5) if u in (0, 1) else wall.out
    p = wall.start+wall.u*(u*wall.width)+n*d
    return (p.x, p.y, h, s, k if d else 0)


def strut(a, b, n, w=.17):
    """Flat steel profile on one glass edge, lifted off the panes."""
    dx, dy, dz = [q-p for p, q in zip(a, b)]
    m = hypot(dx, dy, dz)
    t = (n[1]*dz-n[2]*dy, n[2]*dx-n[0]*dz, n[0]*dy-n[1]*dx)
    m = hypot(*t) or 1
    lift = [.05*q for q in n]
    e = [q/m*w/2 for q in t]
    steel.face('dfe3e2', [tuple(p+l+k*q for p, l, q in zip(c, lift, e))
                          for c, k in ((a, 1), (a, -1), (b, -1), (b, 1))])


def open_wall(i, u, h):
    x = u*WALLS[i].width
    return 0 < h < 6 and any(i == w and a < x < a+n for w, a, n in DOORS)


def skin():
    rng, seen = Random(41), set()
    for i, wall in enumerate(WALLS):
        n = round(wall.width/3.3)
        full = [k/n for k in range(n+1)]
        half = [0]+[(k+.5)/n for k in range(n)]+[1]
        for j in range(ROWS):
            low, high = (full, half) if j % 2 == 0 else (half, full)
            low, high = [[vertex(i, u, j+q) for u in us] for q, us in ((0, low), (1, high))]
            tris, a, b = [], 0, 0
            while a < len(low)-1 or b < len(high)-1:
                if b == len(high)-1 or a < len(low)-1 and low[a+1][3] <= high[b+1][3]+1e-6:
                    tris.append((low[a], low[a+1], high[b]))
                    a += 1
                else:
                    tris.append((low[a], high[b+1], high[b]))
                    b += 1
            for tri in tris:
                pts = [p[:3] for p in tri]
                s, h = (sum(p[q] for p in tri)/3 for q in (3, 2))
                if j == 0 or not open_wall(i, (s-START[i])/wall.width, h):
                    pane = max(p[4] for p in tri) > .15
                    if not pane:
                        v = noise(s, h)+rng.uniform(-.55, .55)
                        stone.face(STONE[min(6, max(0, int((v+1.1)*3.2)))], pts)
                        continue
                    r = rng.random()
                    if r < .3:
                        glow.face(rng.choice(['a9b3ac', 'b7b39f', '9fb0b3']), pts)
                    else:
                        steel.face(rng.choice(['6f97a4', '86abb4', '5a8191', '9fc0c5', '4c7080']), pts)
                    p, q, r = pts
                    e, f = [y-x for x, y in zip(p, q)], [y-x for x, y in zip(p, r)]
                    c = (e[1]*f[2]-e[2]*f[1], e[2]*f[0]-e[0]*f[2], e[0]*f[1]-e[1]*f[0])
                    m = hypot(*c)
                    for x, y in ((p, q), (q, r), (r, p)):
                        key = tuple(sorted((tuple(round(t, 2) for t in x), tuple(round(t, 2) for t in y))))
                        if key not in seen:
                            seen.add(key)
                            strut(x, y, [t/m for t in c])


def shopfronts():
    """Recessed glazed fronts seen through the ragged edge of the stone."""
    for i, start, width in DOORS:
        wall = WALLS[i]
        z1 = BASE+5*STEP
        z0, a, w, d = -.16, start-2.5, width+5, -2.4
        wall.panel(steel, '39464d', a, w, z0, z1, d)
        n = round(width/2.8)
        for k in range(n):
            x, step = start+k*width/n, width/n
            wall.panel(glow, 'c2ab86' if k % 3 else 'a99c88', x+.1, step-.2, .15, 3.1, d+.1)
            wall.panel(steel, '6d8c97', x+.1, step-.2, 3.4, 5.6, d+.1)
            wall.ledge(steel, 'c9cccb', x-.08, .16, 0, z1, d+.35)
            if k % 3 == 1:
                for g in (.42, .58):
                    wall.ledge(steel, 'd9d4c6', x+step*g, .05, .9, 1.7, d+.2)
        lo = [wall.at(x, 0, 0)[:2] for x in (a, a+w)]
        back = [wall.at(x, 0, d)[:2] for x in (a+w, a)]
        stone.face('8f8879', [(*p, .02) for p in lo+back])
        steel.face('cfc7b6', [(*p, z1) for p in reversed(lo+back)])
        for k in range(n):
            x, y, _ = wall.at(start+(k+.5)*width/n, 0, d/2)
            glow.box('f2e2bd', x, y, .5, .5, z1-.12, z1-.02)
        # Thin glass and steel hood over the pavement.
        c0, c1 = start+width*.25, start+width*.75
        hood = [wall.at(x, 0, y)[:2] for x, y in ((c0-1, 3.8), (c1+2, 3), (c1, 0), (c0, 0))]
        solid(steel, 'd4d8d6', hood, 4.55, 4.75, bottom=True)
        glow.face('e8d5ae', [(*p, 4.52) for p in reversed([wall.at(x, 0, y)[:2] for x, y in
                                                         ((c0, 3.2), (c1, 2.7), (c1, 2.4), (c0, 2.9))])])


def roof():
    """Parapet, planted terrace, glass pavilions and the plant yard."""
    inner = [(x*.965, y*.965) for x, y in PLAN]
    stone.face('a79d8c', [(*p, ROOF-1.6) for p in inner])
    for i in range(5):
        a, b, c, d = PLAN[i], PLAN[(i+1) % 5], inner[(i+1) % 5], inner[i]
        stone.face('cbbda4', [(*a, ROOF), (*b, ROOF), (*c, ROOF), (*d, ROOF)])
        stone.face('9a8c76', [(*d, ROOF), (*c, ROOF), (*c, ROOF-1.6), (*d, ROOF-1.6)])
    rng = Random(8)
    z = ROOF-1.6
    # Garden on the north half, around the head of the loop.
    for x, y, w, d in ((-2, 30, 20, 12), (-20, 16, 18, 14), (22, 20, 14, 10), (4, 12, 16, 9), (-38, 0, 10, 9)):
        stone.box('b9ae9a', x, y, w, d, z, z+.5)
        stone.face('66754c', [(*p, z+.52) for p in rect(x, y, w-.6, d-.6)])
        for _ in range(4):
            u, v, r = x+rng.uniform(-.38, .38)*w, y+rng.uniform(-.35, .35)*d, rng.uniform(1, 1.8)
            ring = [(u+r*cos(k*pi/3), v+r*sin(k*pi/3)) for k in range(6)]
            t = rng.choice(['55683f', '61744a', '4b5e3a'])
            for k in range(6):
                p, q = ring[k-1], ring[k]
                stone.face(t, [(u, v, z+.5), (*q, z+1.9), (*p, z+1.9)][::-1])
                stone.face(t, [(*p, z+1.9), (*q, z+1.9), (u, v, z+3.8)])
    # Pavilions with folded glass roofs.
    for x, y, w, d, h in ((22, 2, 22, 13, 2.8), (-14, -4, 16, 12, 2.4)):
        plan = rect(x, y, w, d)
        solid(steel, '6f929c', plan, z, z+h)
        glow.box('b9ac8c', x, y, w+.05, d+.05, z+.4, z+1.0)
        for k in range(4):
            a = x-w/2+k*w/4
            for p, q, c in ((0, .5, '9ab5b8'), (.5, 1, '7895a0')):
                e = [z+h+(.3 if t == .5 else 0) for t in (p, q)]
                steel.face(c, [(a+p*w/4, y-d/2, e[0]), (a+q*w/4, y-d/2, e[1]),
                               (a+q*w/4, y+d/2, e[1]), (a+p*w/4, y+d/2, e[0])])
    for k in range(6):
        steel.box('8a8f90', -20+k*7, -32, 5, 8, z, z+2.3)
        steel.box('555c5f', -20+k*7, -32, 4, 6, z+2.3, z+2.5)
    stone.box('c3b59c', 0, -22, 46, 2, z, ROOF+1.5)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone = Finish('Mosaic granite', .8, .02)
    steel = Finish('Faceted glass and steel', .22, .35)
    glow = Finish('Passage glow', .3, .12, (.5, .41, .28))
    skin()
    shopfronts()
    roof()
    for finish in (stone, steel, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
