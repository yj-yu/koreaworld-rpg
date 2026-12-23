"""Gyeonggi provincial office, Gwanggyo. Metres, +X east, Blender -Y south, ry 0.

A curved 25 storey office slab to the north, the lower curved council wing to
the east and a glazed four storey link between them that opens to the plaza.
Outlines follow the map. Storey heights, fins, crown and lights are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-gyeonggi-office.glb'
OX, OZ, BASE = 17, -12, -9.0
GLASS = ['5f7f8f', '6b8b99', '54727f', '7896a1', '4c6675']


def curve(pts, n=3):
    """Smooth arc through surveyed points, given as x east and z south."""
    q = [(x-OX, OZ-z) for x, z in pts]
    q = [q[0]]+q+[q[-1]]
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for k in range(n):
            t = k/n
            out.append(tuple(.5*(2*b[i]+(c[i]-a[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t
                                 + (3*b[i]-a[i]-3*c[i]+d[i])*t**3) for i in (0, 1)))
    return out+[q[-1]]


NORTH = curve([(48.3, -63.6), (36.1, -69), (20.7, -72.1), (3.9, -73.5), (-13.3, -72.6), (-31.1, -67.5), (-46.3, -60.1)])
SOUTH = curve([(-30, -24.9), (-14.1, -30.9), (1.4, -34.4), (19.3, -34.3), (31.7, -30.6)], 4)
OFFICE = NORTH+SOUTH+[(39.1-OX, OZ+43.6)]
EAST = curve([(89.1, 26.2), (87.8, 9), (81.7, -6.1), (71.1, -22.1), (60.1, -31.5), (48.2, -39)])
WEST = curve([(31.8, -9.1), (41, -3.3), (47.9, 4), (54.8, 16.2), (57.5, 25.8), (59.3, 36), (59.6, 47.3)], 2)
COUNCIL = EAST+WEST
PLAZA = curve([(-30, -24.9), (-23, -8.8), (-9.1, -1.4), (1.1, 7.3), (10.9, 18.7), (22, 36.7), (30.3, 47.1),
               (38.9, 52.1), (47.3, 52.8), (56.1, 49.7), (59.6, 47.3)], 2)
LINK = PLAZA+WEST[::-1][1:]+SOUTH[::-1][:-1]


def walls(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def offices(plan, levels, crown, lit, rng, ends=()):
    """Floor belts, varied panes and tall white fins that shift every four floors."""
    top = levels[-1]
    solid(shell, 'b8bcba', plan, BASE, .02)
    # Roof deck behind an open screen.
    shell.face('9da2a0', [(*p, top) for p in plan])
    for wi, wall in enumerate(walls(plan)):
        w = wall.width
        if wi in ends:
            # Light stone end wall with a single glazed slot over its height.
            wall.panel(shell, ['cbcbc4']*2+['dcdcd6']*2, 0, w, 0, crown)
            wall.panel(glass, '4f6b79', w*.42, w*.16, 6, top, .05)
            for lo in levels[1:-1]:
                wall.panel(shell, 'd8d9d4', w*.42, w*.16, lo-.35, lo+.35, .09)
                wall.panel(shell, 'b3b5b0', 0, w*.42, lo-.05, lo+.05, .03)
                wall.panel(shell, 'b3b5b0', w*.58, w*.42, lo-.05, lo+.05, .03)
            continue
        n = max(1, round(w/3))
        m = w/n
        for f, (lo, hi) in enumerate(zip(levels, levels[1:])):
            wall.panel(shell, ['8c969a', '8c969a', 'c9ceca', 'c9ceca'], 0, w, lo, lo+.95)
            run = 0
            while run < n:
                step = min(n-run, 2)
                on = rng.random() < lit and f
                if on:
                    wall.panel(glow, rng.choice(['9fa49a', 'a8a593', '8f9c9c']), run*m, step*m, lo+.95, hi)
                else:
                    c = rng.choice(GLASS)
                    wall.panel(glass, [c, c, '405763', '405763'], run*m, step*m, lo+.95, hi)
                run += step
        for g in range(0, len(levels)-1, 4):
            lo, hi = levels[g], levels[min(g+4, len(levels)-1)]
            shift = (g//4 % 2)*.5
            for k in range(n):
                x = (k+shift+.02)*m
                if g == 0:
                    continue
                a, b = wall.at(x, 0), wall.at(x, 0, .75)
                c, d = wall.at(x+.28, 0, .75), wall.at(x+.28, 0)
                for p, q, col in ((a, b, 'cfd2ce'), (b, c, 'f0f1ed'), (c, d, 'cfd2ce')):
                    shell.face(col, [(*p[:2], lo), (*q[:2], lo), (*q[:2], hi), (*p[:2], hi)])
            wall.ledge(shell, 'e8e9e4', 0, w, hi-.2, hi+.25, .85)
        # Slatted crown hides the plant.
        for z in range(int((crown-top)/1.1)):
            wall.panel(shell, 'e1e3df', 0, w, top+.4+1.1*z, top+.95+1.1*z, .12)
        wall.ledge(shell, 'f0f0ec', 0, w, crown-.6, crown, .5)
        wall.panel(shell, '8d9596', 0, w, top, crown)
        # Inside face of the screen, seen from above.
        Bay(wall.at(w, 0, -.3)[:2], wall.at(0, 0, -.3)[:2]).panel(shell, 'a9aeac', 0, w, top, crown)


def link():
    """Glazed hall over the plaza with slender columns and a planted roof."""
    top = 19.4
    solid(shell, 'b0b2ad', PLAZA+[(35-OX, OZ+15)], BASE, .02)
    shell.face('7d8a63', [(*p, top) for p in LINK])
    front = [Bay(a, b) for a, b in zip(PLAZA, PLAZA[1:])]
    rng = Random(5)
    for i, wall in enumerate(front):
        w = wall.width
        n = max(1, round(w/2))
        entry = 7 <= i <= 12
        for k in range(n):
            for lo, hi in ((.2, 5.2), (5.8, 10), (10.4, 14.6), (15, 18.3)):
                on = rng.random() < (.6 if lo < 1 else .28)
                if on:
                    wall.panel(glow, 'b0a78f' if lo < 1 else '9ea59c', k*w/n, w/n, lo, hi, -.3)
                else:
                    c = rng.choice(GLASS)
                    wall.panel(glass, [c, c, '3f5561', '3f5561'], k*w/n, w/n, lo, hi, -.3)
            wall.ledge(shell, 'dfe1dc', k*w/n, .14, .1, 18.4, .1)
            if entry:
                for g in (.42, .58):
                    wall.ledge(shell, 'c8ccc8', (k+g)*w/n, .05, .9, 1.8, .06)
        wall.panel(shell, '767c7c', 0, w, 0, .22, -.25)
        for z in (5.2, 10, 14.6):
            wall.ledge(shell, 'eceeea', 0, w, z, z+.6, .55)
        # Deep eave along the whole plaza front.
        p, q = PLAZA[i], PLAZA[i+1]
        def off(j, d):
            a = front[max(0, j-1)].out
            b = front[min(len(front)-1, j)].out
            m = (a+b)/(1+a.dot(b))
            return (PLAZA[j][0]+m.x*d, PLAZA[j][1]+m.y*d)
        a, b = off(i, 3.4), off(i+1, 3.4)
        c, d = off(i+1, -1), off(i, -1)
        shell.face('d9d6cb', [(*r, 18.3) for r in (d, c, b, a)])
        shell.face('f0f0eb', [(*a, 18.3), (*b, 18.3), (*b, 20.2), (*a, 20.2)])
        shell.face('d9dbd6', [(*r, 20.2) for r in (a, b, c, d)])
        shell.face('b9bcb8', [(*c, 19.4), (*d, 19.4), (*d, 20.2), (*c, 20.2)])
        e, f = off(i, 1.8), off(i+1, 1.8)
        g, h = off(i+1, 1.5), off(i, 1.5)
        glow.face('e6dcc0', [(*r, 18.26) for r in (h, g, f, e)])
        if 1 < i < len(front)-2 and i % 2 == 0:
            x, y = off(i, 2.8)
            shell.box('e6e7e2', x, y, .55, .55, BASE, 18.3)
        if entry:
            a, b, c, d = off(i, 5.2), off(i+1, 5.2), off(i+1, 0), off(i, 0)
            shell.face('f0f0eb', [(*r, 4.75) for r in (a, b, c, d)])
            shell.face('cfcabb', [(*r, 4.4) for r in (d, c, b, a)])
            shell.face('e8e9e5', [(*a, 4.4), (*b, 4.4), (*b, 4.75), (*a, 4.75)])
            u, v = off(i, 4.4), off(i+1, 4.4)
            s, t = off(i+1, 4.1), off(i, 4.1)
            glow.face('efe3c4', [(*r, 4.37) for r in (t, s, v, u)])
    for (i, dirs) in ((7, 1), (13, -1)):
        x, y = off(i, 0)
        a, b = off(i, 5.2), off(i, 0)
        side = [(*a, 4.4), (*b, 4.4), (*b, 4.75), (*a, 4.75)]
        shell.face('e8e9e5', side[::-1] if dirs > 0 else side)
    # Glazed end between the two buildings.
    gap = Bay(WEST[0], SOUTH[-1])
    gap.panel(shell, 'c9ccc7', 0, gap.width, BASE, top)
    for z in (1, 5.8, 10.4, 15):
        gap.panel(glass, '5f7f8f', .6, gap.width-1.2, z, z+3.4, .05)
    # Round skylight over the council chamber side of the link.
    from math import cos, pi, sin
    cx, cy, r = 38-OX, OZ-28, 9
    ring = [(cos(k*pi/12), sin(k*pi/12)) for k in range(24)]
    for k in range(24):
        (a, b), (c, d) = ring[k-1], ring[k]
        shell.face('dfe1dc', [(cx+r*a, cy+r*b, top), (cx+r*c, cy+r*d, top), (cx+r*c, cy+r*d, top+1.2), (cx+r*a, cy+r*b, top+1.2)])
        for s0, s1, z0, z1 in ((1, .6, 1.2, 2.6), (.6, 0, 2.6, 3.1)):
            quad = [(cx+r*a*s0, cy+r*b*s0, top+z0), (cx+r*c*s0, cy+r*d*s0, top+z0),
                    (cx+r*c*s1, cy+r*d*s1, top+z1), (cx+r*a*s1, cy+r*b*s1, top+z1)]
            (glow if k % 3 == 0 else glass).face('9db4ba' if k % 2 else '88a4ad', quad if s1 else quad[:3])
    for x, y, w, d in ((8, 0, 9, 7), (-14, 5, 10, 6), (25, -5, 5, 10)):
        shell.box('6c7d55', x, y+3, w, d, top, top+.7)


def plant(spots, z, h):
    for x, y, w, d in spots:
        shell.box('9aa1a1', x-OX, OZ-y, w, d, z, z+h)
        shell.box('5b6366', x-OX, OZ-y, w-1.4, d-1.4, z+h, z+h+.15)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = Finish('White fins and stone', .6, .06)
    glass = Finish('Office glazing', .25, .3)
    glow = Finish('Office glow', .32, .12, (.5, .43, .31))
    rng = Random(25)
    offices(OFFICE, [0, 6]+[6+4.1*k for k in range(1, 25)], 110, .16, rng, (18, 35))
    offices(COUNCIL, [0, 6]+[6+4.3*k for k in range(1, 12)], 57.4, .2, rng, (15, 28))
    link()
    plant([(-22, -50, 14, 13), (2, -54, 20, 14), (26, -52, 13, 13)], 104.4, 3.6)
    plant([(56, -20, 9, 9), (68, 2, 10, 13), (74, 22, 9, 10)], 53.3, 2.6)
    for finish in (shell, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
