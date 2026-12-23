"""Bucheon City Hall: a broad stone slab with a glazed centre and low wings.

Metres in the turned frame of the building, Blender -Y toward the lawn square.
Main block, west link, east wing and its tail follow the map outlines. Storey
count, facade rhythm, the glazed bay, the roof canopy, both entrances and the
lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/bucheon-city-hall.glb'
FOOT, F1, STEP = -8.5, 5.0, 3.75
CREAM, SAND, GREY, FRAME = 'd9d1c1', 'bdb19c', '8f9496', '59656d'
rng = Random(1997)


def box_plan(x0, x1, y0, y1):
    return rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0)


def windows(bay, u0, u1, floors, z0, step, module, skip=lambda j, u: False):
    """Punched pairs of windows with real reveals between stone piers."""
    n = max(1, round((u1-u0)/module))
    w = (u1-u0)/n
    for j in range(floors):
        z = z0+j*step
        for i in range(n):
            u = u0+i*w
            if skip(j, u+w/2):
                continue
            a, b, lo, hi = u+.38, u+w-.38, z+.95, z+step-.72
            q = [(a, lo), (b, lo), (b, hi), (a, hi)]
            for k in range(4):
                (p, r), (s, t) = q[k-1], q[k]
                stone.face('9d9484', [bay.at(p, r, .03), bay.at(s, t, .03), bay.at(s, t, -.3), bay.at(p, r, -.3)][::-1])
            lit = rng.random() < .2
            c = rng.choice(['50666f', '566d77', '4a5f69', '5d737b'])
            (glow if lit else trim).face(['8b8773' if lit else c]*2+['7b7a6c' if lit else '3a4b55']*2, [bay.at(p, r, -.26) for p, r in q])
            bay.panel(trim, 'aab1b2', (a+b)/2-.04, .08, lo, hi, -.22)
            bay.panel(trim, 'aab1b2', a, b-a, lo+(hi-lo)*.68, lo+(hi-lo)*.68+.07, -.21)


def pierced(bay, u0, u1, floors, z0, step, module, color, skip=lambda j, u: False):
    """Stone wall left around the window openings."""
    n = max(1, round((u1-u0)/module))
    w = (u1-u0)/n
    for j in range(floors):
        z = z0+j*step
        bay.panel(stone, color, u0, u1-u0, z, z+.95)
        bay.panel(stone, color, u0, u1-u0, z+step-.72, z+step)
        bay.panel(stone, 'a89e8c', u0, u1-u0, z-.03, z+.05, .025)
        bay.panel(stone, color, u0, .38, z+.95, z+step-.72)
        bay.panel(stone, color, u1-.38, .38, z+.95, z+step-.72)
        for i in range(n):
            if skip(j, u0+(i+.5)*w):
                bay.panel(stone, color, u0+i*w+.38, w-.76, z+.95, z+step-.72)
            if i:
                bay.panel(stone, color, u0+i*w-.38, .76, z+.95, z+step-.72)
    windows(bay, u0, u1, floors, z0, step, module, skip)


def flat_roof(plan, z, parapet=1.0):
    stone.face('8b8b85', [(*p, z+.02) for p in plan])
    for b in bays(plan):
        b.panel(stone, CREAM, 0, b.width, z-.05, z+parapet, .06)
        f = Bay(b.at(b.width, 0, -.3)[:2], b.at(0, 0, -.3)[:2])
        f.panel(stone, 'a79d8b', .3, f.width-.6, z, z+parapet)
        stone.face('e3dccd', [b.at(0, z+parapet, .06), b.at(b.width, z+parapet, .06), b.at(b.width-.3, z+parapet, -.3), b.at(.3, z+parapet, -.3)])


def curtain(bay, u0, u1, z0, z1, step, module, depth=0, lit=.2):
    n = max(1, round((u1-u0)/module))
    w = (u1-u0)/n
    m = max(1, round((z1-z0)/step))
    h = (z1-z0)/m
    for j in range(m):
        z = z0+j*h
        bay.panel(trim, '40525c', u0, u1-u0, z, z+.8, depth)
        for i in range(n):
            on = rng.random() < lit
            c = rng.choice(['62808e', '5b7886', '6b8996', '557280'])
            (glow if on else trim).face(['8d9284' if on else c]*2+['767c73' if on else '45606e']*2,
                                        [bay.at(u, v, depth) for u, v in ((u0+i*w, z+.8), (u0+(i+1)*w, z+.8), (u0+(i+1)*w, z+h), (u0+i*w, z+h))])
        bay.panel(trim, 'aeb6b8', u0, u1-u0, z+.74, z+.86, depth+.08)
    for i in range(n+1):
        bay.panel(trim, 'b8bfc0', u0+i*w-.05, .1, z0, z1, depth+.1)


def main_block():
    """Three deep lower floors, a set back slab above, seven more storeys."""
    low = box_plan(-34, 34, -17.2, 20.3)
    solid(stone, SAND, low, FOOT, .1)
    top = F1+2*STEP
    for b in bays(low):
        long = b.width > 50
        # Tall ground floor with granite piers and shop-height glazing.
        gaps = [(0, b.width)] if not long else [(0, b.width/2-9.5), (b.width/2+9.5, b.width)]
        for a, e in gaps:
            curtain(b, a+.2, e-.2, .1, F1-.55, 5, 1.9, -.5, .3)
            b.panel(stone, CREAM, a, e-a, F1-.6, F1, 0)
            stone.face('8d8474', [b.at(e, F1-.6, 0), b.at(a, F1-.6, 0), b.at(a, F1-.6, -.5), b.at(e, F1-.6, -.5)][::-1])
            n = round((e-a)/5.6)
            for i in range(n+1):
                b.ledge(stone, SAND, a+(e-a-.9)*i/n, .9, .1, F1-.55, .06)
            pierced(b, a, e, 2, F1, STEP, 3.1, CREAM)
    flat_roof(low, top)
    hi = box_plan(-28.2, 28.2, -12.4, 14.2)
    z1 = top+6*STEP
    for b in bays(hi):
        if b.width > 40:
            c = b.width/2
            for a, e in ((0, c-9.5), (c+9.5, b.width)):
                pierced(b, a, e, 6, top, STEP, 3.1, CREAM)
                for u in (a, e-1.1):
                    b.ledge(stone, SAND, u, 1.1, top, z1, .35)
        else:
            curtain(b, b.width/2-3, b.width/2+3, top, z1, STEP, 1.5, -.02, .15)
            for a, e in ((0, b.width/2-3), (b.width/2+3, b.width)):
                pierced(b, a, e, 6, top, STEP, 3.4, CREAM)
    crown(hi, z1)


def bow(depth, half, y, n=12):
    """Shallow convex front between two shoulders, facing south."""
    r = (half*half+depth*depth)/(2*depth)
    from math import asin
    t = asin(half/r)
    return [(r*sin(-t+2*t*i/n), y-(r*cos(-t+2*t*i/n)-(r-depth))) for i in range(n+1)]


def centre():
    """Glazed bay through all storeys on both long sides, bowed to the lawn."""
    z1 = F1+8*STEP+1.6
    pts = bow(3.4, 9.5, -17.2)
    for a, b in zip(pts, pts[1:]):
        bay = Bay(a, b)
        curtain(bay, 0, bay.width, F1+1.0, z1, STEP, 1.7, 0, .28)
        bay.panel(stone, CREAM, 0, bay.width, z1, z1+1.2, .1)
        bay.panel(glow, 'e2dcc0', 0, bay.width, z1-.22, z1-.06, .16)
    stone.face('a7a69e', [(*p, z1+1.2) for p in [(9.5, -12), (-9.5, -12)][::-1]+pts[::-1]][::-1])
    stone.face('7d786c', [(*p, F1+1.0) for p in [(9.5, -12), (-9.5, -12)][::-1]+pts[::-1]])
    for s in (1, -1):
        stone.box(SAND, s*10.2, -15.2, 1.4, 5.4, .1, z1+1.2)
        stone.box(SAND, s*10.2, 17.4, 1.4, 6.2, .1, z1+1.2)
    back = Bay((9.5, 19.6), (-9.5, 19.6))
    curtain(back, 0, 19, F1+1.0, z1, STEP, 1.9, 0, .28)
    back.panel(stone, CREAM, 0, 19, z1, z1+1.2)
    stone.face('a7a69e', [(-9.5, 13, z1+1.2), (9.5, 13, z1+1.2), (9.5, 19.6, z1+1.2), (-9.5, 19.6, z1+1.2)])


def crown(plan, z):
    """Recessed top storey under a thin projecting roof, then plant rooms."""
    flat_roof(plan, z, .9)
    inner = box_plan(-25.6, 25.6, -9.8, 11.6)
    for b in bays(inner):
        curtain(b, 0, b.width, z, z+3.9, 4, 2.6, 0, .4)
    solid(stone, 'dcd5c7', box_plan(-29.8, 29.8, -14, 15.8), z+3.9, z+4.6, bottom=True)
    for i in range(12):
        for y in (-12.4, 14.2):
            trim.box('c9cdcc', -27.5+5*i, y*.985, .34, .34, z+.9, z+3.9)
    for b in bays(box_plan(-29.8, 29.8, -14, 15.8)):
        b.panel(glow, 'd9d2b8', .4, b.width-.8, z+3.93, z+4.02, .02)
    t = z+4.6
    solid(stone, 'c6bdac', box_plan(-9, 9, -5.5, 8), t, t+3.4)
    for b in bays(box_plan(-9, 9, -5.5, 8)):
        for k in range(6):
            b.panel(trim, '7e888c', 1, b.width-2, t+.6+.4*k, t+.8+.4*k, .04)
    for x in (-20, -14.5, 14.5, 20):
        trim.box('a3aaac', x, 1, 3.4, 4.4, t, t+1.9)
        trim.box('5c666b', x, 1, 2.6, 3.4, t+1.9, t+2.05)
    for k in range(9):
        trim.box('8a9498', -27.5, -11+k*3, .1, .1, t, t+1.1)
    trim.box('b5bbbb', 5.5, 5, .22, .22, t+3.4, t+6)


def entrances():
    # South portico: bowed canopy on round columns above broad steps.
    pts = bow(3.0, 13, -22.6, 10)
    slab = pts+[(13, -17), (-13, -17)]
    solid(stone, 'e0d9ca', slab, F1+.2, F1+1.0, bottom=True)
    for a, b in zip(pts, pts[1:]):
        Bay(a, b).panel(trim, FRAME, 0, Bay(a, b).width, F1+.45, F1+.6, .03)
    for x in (-10.5, -5.4, 5.4, 10.5):
        y = -23.2-1.2*(1-(x/13)**2)*1.2
        ring = [(x+.42*cos(2*pi*k/14), y+.42*sin(2*pi*k/14)) for k in range(14)]
        solid(stone, SAND, ring, -.5, F1+.2)
    for x in range(-2, 3):
        for y in (-21.5, -19):
            glow.box('f0e6c8', x*4.4, y, .5, .5, F1+.14, F1+.21)
    door(-17.0, -1)
    door(20.1, 1)
    solid(stone, 'aaa598', box_plan(-15.5, 15.5, -28, -17), FOOT, .1)
    for k in range(6):
        stone.box('b8b2a4', 0, -28.2-.4*k, 31, .42, FOOT, -.05-.17*k)
    # North porch stands above the slope, with a long flight of steps.
    solid(stone, 'aaa598', box_plan(-13, 13, 20, 26), FOOT, .1)
    solid(stone, 'e0d9ca', box_plan(-12, 12, 19.8, 26.4), F1+.2, F1+.9, bottom=True)
    for x in (-10.5, -3.6, 3.6, 10.5):
        stone.box(SAND, x, 25.4, .8, .8, .1, F1+.2)
        glow.box('f0e6c8', x*.7, 23, .5, .5, F1+.14, F1+.21)
    for k in range(22):
        stone.box(('b8b2a4', 'aea899')[k % 2], 0, 26.2+.36*k, 24, .38, FOOT, .1-.17*(k+1))
    for s in (-12.2, 12.2):
        for k in range(5):
            stone.box(SAND, s, 27+1.7*k, .5, 1.7, FOOT, .5-.8*k)


def door(y, s):
    """Glass lobby wall with four pairs of doors."""
    b = Bay((-9.5*-s, y), (9.5*-s, y))
    curtain(b, 0, 19, .1, F1+1.0, 6, 1.9, -.4, .55)
    for k in range(4):
        u = 3.2+3.4*k
        b.ledge(trim, FRAME, u-.1, 2.6, .1, 3.0, -.1)
        for e in (0, 1.22):
            b.panel(trim, '7d98a3', u+.06+e, 1.12, .2, 2.7, -.07)
            b.panel(trim, 'd6d9d7', u+(1.02 if e == 0 else 1.32), .05, 1.0, 1.9, -.03)
        b.panel(glow, 'e9ddba', u, 2.4, 2.74, 2.94, -.07)


def wings():
    # West link toward the council house, two passage storeys over glazing.
    for plan, floors, z in ((box_plan(-47.3, -34, -21.8, 10.6), 4, 0),
                            (box_plan(42.3, 81.8, -18.9, 6.4), 4, 0),
                            (box_plan(65.6, 75.7, -27.5, -18.9), 4, 0)):
        solid(stone, SAND, plan, FOOT, -3.4)
        for b in bays(plan):
            # The basement storey shows where the ground falls away.
            pierced(b, 0, b.width, 1, -3.6, 3.7, 3.4, SAND)
            pierced(b, 0, b.width, floors, .1, 4.2, 3.4, CREAM)
        flat_roof(plan, .1+4.2*floors, 1.1)
    # Glazed corridor joining the main block and the east wing.
    link = [(34, -17.2), (42.3, -17.2), (42.3, 6.4), (75, 6.4), (75, 13.2), (34, 13.2)]
    solid(stone, SAND, link, FOOT, .1)
    for b in bays(link):
        curtain(b, 0, b.width, .1, 12.7, 4.2, 2.4, 0, .22)
    flat_roof(link, 12.7, .9)
    for x, y in ((52, -6), (62, -3), (73, -8), (-41, -4)):
        trim.box('a3aaac', x, y, 3.2, 4.2, 16.9, 18.6)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Cream granite', .8, 0)
    trim = Finish('Glass and aluminium', .34, .2)
    glow = Finish('Office and lobby glow', .4, .05, (.75, .62, .42))
    main_block()
    centre()
    entrances()
    wings()
    for m in (stone, trim, glow):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
