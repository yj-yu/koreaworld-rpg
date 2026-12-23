"""Suwon Convention Center, Gwanggyo. Metres. meta.ry -0.770 turns it.

Local +X runs southeast to the lake, Blender +Y faces the northeast street.
Two long metal shells stand out past glazed end walls and carry one waved
roof. Wave, storeys, panel joints, doors and lights are estimates.
"""
from math import cos, pi
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-suwon-convention.glb'
PLAN = [(96.1, 56.1), (-64.7, 56.1), (-97, 65.8), (-101.6, 61.2), (-84.7, 31.8), (-83.3, -35.1),
        (-100, -65.8), (-91.7, -73), (-50.5, -54), (55, -55.5), (84.3, -24.8), (82.4, 41.5), (96.7, 48.5)]
# Street, tail, tail end, west recess x3, tail end, service side x2, lake x2, wing back, wing tip.
KIND = 'street tail blank inner west inner blank service service lake lake inner blank'.split()
WAVE = [(-110, 19.5), (-72, 25.5), (-22, 28), (30, 23.5), (70, 27), (100, 33)]
BASE, SHOP = -8.0, 10.6
SILVER = ['c5c9c8', 'b9bebe', 'd0d3d0', 'aeb5b6', 'c0c1bb']
GLASS = ['5c7d8b', '6a8b97', '527280', '7a99a3', '496773']


def eave(x):
    for (a, p), (b, q) in zip(WAVE, WAVE[1:]):
        if x <= b:
            return p+(q-p)*(.5-.5*cos(pi*max(0, (x-a)/(b-a))))
    return WAVE[-1][1]


def upper(bay, mat, color, x, w, lo, drop, depth=0, dark=None):
    """Panel whose head follows the wave, drop metres below the eave."""
    a, b = bay.at(x, 0, depth), bay.at(x+w, 0, depth)
    pts = [(*a[:2], lo), (*b[:2], lo), (*b[:2], eave(b[0])-drop), (*a[:2], eave(a[0])-drop)]
    mat.face([dark or color]*2+[color]*2, pts)


def curtain(bay, lo, drop, rng, lit, m=2.4, depth=0):
    """Full height glazing with floor edges, mullions and lit rooms."""
    n = max(1, round(bay.width/m))
    m = bay.width/n
    for k in range(n):
        z, cap = lo, eave(bay.at((k+.5)*m, 0)[0])-drop
        while cap-z > 5.8:
            on = rng.random() < lit
            bay.panel(glow if on else glass, rng.choice(['b0a68d', 'a3a28f']) if on else rng.choice(GLASS), k*m, m, z, z+4.2, depth)
            bay.panel(metal, '4c5a60', k*m, m, z+4.2, z+4.8, depth)
            z += 4.8
        upper(bay, glass, rng.choice(GLASS), k*m, m, z, drop, depth, '46616d')
        x = k*m
        for a, b, c in ((x, x, 'a7aeae'), (x, x+.1, 'dfe2df'), (x+.1, x+.1, 'a7aeae')):
            p, q = (0, .35) if a == x and b == x else (.35, .35) if a != b else (.35, 0)
            u, v = bay.at(a, 0, depth+p), bay.at(b, 0, depth+q)
            metal.face(c, [(*u[:2], lo), (*v[:2], lo), (*v[:2], eave(v[0])-drop), (*u[:2], eave(u[0])-drop)])


def street(bay, rng):
    """Glazed foyer below a floating shell of long overlapping sheets."""
    w, n = bay.width, 60
    m = w/n
    bay.panel(metal, '7e8584', 0, w, 0, .35, -3)
    for k in range(n):
        for lo, hi in ((.35, 4.8), (5.5, SHOP)):
            on = rng.random() < (.5 if lo < 1 else .3)
            bay.panel(glow if on else glass, 'b3a78c' if on else rng.choice(GLASS), k*m, m, lo, hi, -3)
        bay.panel(metal, 'c8ccca', k*m, .12, .35, SHOP, -2.93)
    bay.panel(metal, '566268', 0, w, 4.8, 5.5, -2.96)
    # Close both ends of the recess, then add its floor and soffit.
    for a, b in ((bay.at(0, 0, 0), bay.at(0, 0, -3)), (bay.at(w, 0, -3), bay.at(w, 0, 0))):
        metal.face('9ba2a2', [(*b[:2], 0), (*a[:2], 0), (*a[:2], SHOP), (*b[:2], SHOP)][::-1])
    q = [bay.at(x, 0, y)[:2] for x, y in ((0, 0), (w, 0), (w, -3), (0, -3))]
    metal.face('9d9c96', [(*p, .03) for p in q])
    q = [bay.at(x, 0, y)[:2] for x, y in ((0, 1.6), (w, 1.6), (w, -3), (0, -3))]
    metal.face('b2a68f', [(*p, SHOP) for p in reversed(q)])
    for k in range(1, 20):
        c = bay.at(k*w/20, 0, -.5)
        metal.box('d9dbd7', c[0], c[1], .7, .7, 0, SHOP)
        c = bay.at((k-.5)*w/20, 0, -1.4)
        glow.box('f0e2bf', c[0], c[1], 1.6, .18, SHOP-.08, SHOP-.02)
    # Shell sheets, each row leaning over the one below.
    rows = 5
    for r in range(rows):
        def level(x, t):
            return SHOP+(eave(x)-1.6-SHOP)*t
        cells = 40
        for k in range(cells):
            x0, x1 = k*w/cells, (k+1)*w/cells
            a, b = bay.at(x0, 0, 1.2), bay.at(x1, 0, 1.2)
            c, d = bay.at(x1, 0, 1.75), bay.at(x0, 0, 1.75)
            t0, t1 = r/rows, (r+1)/rows
            lo, hi = [(*d[:2], level(d[0], t0)), (*c[:2], level(c[0], t0))], [(*b[:2], level(b[0], t1)), (*a[:2], level(a[0], t1))]
            metal.face([rng.choice(SILVER)]*2+['dadcd9']*2, lo+hi)
            if r:
                metal.face('4d5659', [(*a[:2], level(a[0], t0)), (*b[:2], level(b[0], t0)), lo[1], lo[0]][::-1])
            if r in (1, 2, 3) and rng.random() < .3:
                f = (x1-x0)*.12
                h0, h1 = level(a[0], t0)+.5, level(a[0], t0)+1.3
                bay.panel(glow, 'aeb0a0', x0+f, x1-x0-2*f, h0, h1, 1.68)
    for x, flip in ((0, 1), (w, 0)):
        p = [(*bay.at(x, 0, y)[:2], z) for y, z in ((0, SHOP), (1.7, SHOP), (1.4, eave(bay.at(x, 0)[0])-1.6), (0, eave(bay.at(x, 0)[0])-1.6))]
        metal.face('a8aeae', p if flip else p[::-1])
    # Three door groups with glass porches on the pavement.
    for c in (38, 84, 130):
        for k in range(6):
            x = c-6+2*k
            bay.ledge(metal, 'dfe1dd', x, .12, 0, 3.1, -2.6)
            bay.panel(glass, '86a1a8', x+.12, 1.88, .1, 3, -2.8)
            bay.ledge(metal, 'c9b98f', x+1.7, .05, .9, 1.8, -2.65)
        bay.ledge(metal, 'e4e6e2', c-8, 16, 3.7, 4.05, 4.2)
        bay.panel(glow, 'eadfc2', c-7.8, 15.6, 3.8, 3.95, 4.23)
        for x in (c-7.4, c+7.1):
            p = bay.at(x, 0, 3.7)
            metal.box('cfd3d1', p[0], p[1], .24, .24, BASE, 3.7)


def cladding(bay, rng, dock=False):
    """Ribbed service wall. The side to the shops has louvres and shutters."""
    n = max(1, round(bay.width/4))
    m = bay.width/n
    for k in range(n):
        c = rng.choice(SILVER)
        bay.panel(metal, ['8b918f']*2+[c]*2, k*m, m, 0, 5.2)
        upper(bay, metal, c, k*m, m, 5.2, 1.6, 0, 'a9afaf')
        upper(bay, metal, '7f8788', k*m, .14, 5.2, 1.6, .05)
        if dock and k % 4 == 1:
            bay.panel(metal, '596266', k*m+.3, m-.6, .1, 4.3, .06)
            bay.panel(glow, 'd9d2bb', k*m+.8, m-1.6, 4.5, 4.75, .06)
        elif dock and k % 4 in (2, 3):
            for z in range(9):
                bay.panel(metal, '596367', k*m+.35, m-.7, 9+z*.8, 9.45+z*.8, .05)
    for z in (5.2, 14.5):
        bay.ledge(metal, 'd3d6d3', 0, bay.width, z, z+.3, .14)


def cut(x):
    ys = []
    for a, b in zip(PLAN, PLAN[1:]+PLAN[:1]):
        if (a[0] <= x) != (b[0] <= x):
            ys.append(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))
    return sorted(ys)


def roof():
    """Waved standing seam roof, one strip per slice of the plan."""
    xs = sorted({p[0] for p in PLAN} | {-100+5*k for k in range(40)})
    xs = [x for x in xs if -101.7 < x < 96.8]
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        if b-a < .02:
            continue
        p, q = cut(a+.004), cut(b-.004)
        for k in range(0, min(len(p), len(q)), 2):
            metal.face('bcc2c1' if i % 2 else 'b2b9b9', [(a, p[k], eave(a)), (b, q[k], eave(b)), (b, q[k+1], eave(b)), (a, p[k+1], eave(a))])
    # White fascia with depth, following every edge.
    n = len(PLAN)
    edges = [Bay(PLAN[i], PLAN[(i+1) % n]) for i in range(n)]

    def off(i, d):
        a, b = edges[i-1].out, edges[i % n].out
        m = (a+b)/max(.5, 1+a.dot(b))
        p = PLAN[i % n]
        return (p[0]+m.x*d, p[1]+m.y*d)
    for i, bay in enumerate(edges):
        reach = 2.1
        a0, b0, a1, b1 = off(i, 0), off(i+1, 0), off(i, reach), off(i+1, reach)
        s = max(1, round(bay.width/6))
        for k in range(s):
            f = [[p[j]+(q[j]-p[j])*t for j in (0, 1)] for t in (k/s, (k+1)/s) for p, q in ((a0, b0), (a1, b1))]
            (i0, o0, i1, o1) = f
            h0, h1 = eave(i0[0]), eave(i1[0])
            metal.face('eff0ec', [(*o0, h0-1.5), (*o1, h1-1.5), (*o1, h1+.3), (*o0, h0+.3)])
            metal.face('e3e5e1', [(*o0, h0+.3), (*o1, h1+.3), (*i1, h1+.02), (*i0, h0+.02)])
            metal.face('bdb39d', [(*i0, h0-1.6), (*i1, h1-1.6), (*o1, h1-1.5), (*o0, h0-1.5)])
    # Skylights over the halls and grouped plant.
    for x in range(-60, 60, 12):
        for y in (22, 2):
            z = max(eave(x-1.5), eave(x+1.5))
            metal.box('8b9496', x, y, 3.4, 14, z-.8, z+.5)
            glow.box('9fb0ae', x, y, 2.8, 13.4, z+.5, z+.62)
        z = max(eave(x-3.5), eave(x+3.5))
        metal.box('8d9696', x, -30, 7, 9, z-1.2, z+2.2)
        metal.box('566064', x, -30, 5.8, 7.6, z+2.2, z+2.35)


def build():
    rng = Random(77)
    solid(metal, '8d8f8a', PLAN, BASE, 0)
    for kind, a, b in zip(KIND, PLAN, PLAN[1:]+PLAN[:1]):
        bay = Bay(a, b)
        if kind == 'street':
            street(bay, rng)
        elif kind == 'lake':
            curtain(bay, .3, 1.6, rng, .3)
            bay.panel(metal, '7e8584', 0, bay.width, 0, .3)
            for k in range(1, 6):
                bay.ledge(metal, 'e6e8e4', 0, bay.width, k*4.8-.35, k*4.8+.05, .9) if k*4.8 < 21 else None
        elif kind == 'west':
            curtain(bay, .3, 1.6, rng, .16, 3.2)
            bay.panel(metal, '7e8584', 0, bay.width, 0, .3)
        else:
            cladding(bay, rng, kind == 'service')
    # Lake terrace doors.
    bay = Bay(PLAN[10], PLAN[11])
    for k in range(5):
        x = 26+k*2.4
        bay.ledge(metal, 'dfe1dd', x, .14, 0, 3.2, .45)
        bay.panel(glow, 'c6b790', x+.14, 2.2, .1, 3, .38)
    bay.ledge(metal, 'e8eae6', 22, 20, 3.5, 3.9, 4)
    roof()


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    metal = Finish('Shell sheets and frames', .45, .25)
    glass = Finish('Foyer glazing', .22, .3)
    glow = Finish('Hall glow', .32, .12, (.55, .46, .32))
    build()
    for finish in (metal, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
