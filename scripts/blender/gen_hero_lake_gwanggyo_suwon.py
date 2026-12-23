"""Freiburg observatory in Gwanggyo Lake Park. Metres, ry 0, entrance south.

A timber tower 33 m high after the lake park tower of the partner city. Two
glazed floors carry a terrace, a waisted lattice of straight timbers and the
covered lookout. Diameters, member sizes, stairs and lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/lake-gwanggyo-suwon.glb'
BASE, TERRACE, DECK, EAVE, TOP = -3.5, 7.6, 27.2, 30.6, 33.0
WOOD = ['9f8160', '917355', 'ab8d6a', '86694d', 'a48562']
SIDES = 32


def ring(r, n=SIDES, turn=0):
    return [(r*cos(2*pi*(k+turn)/n-pi/2), r*sin(2*pi*(k+turn)/n-pi/2)) for k in range(n)]


def beam(mat, color, a, b, w, d=None):
    a, b, d = Vector(a), Vector(b), d or w
    t = (b-a).normalized()
    mid = (a+b)/2
    o = Vector((mid.x, mid.y, 0))
    o = (o-t*o.dot(t)).normalized() if o.length > .1 else Vector((1, 0, 0))
    s = t.cross(o)
    c = [s*(w/2)*i+o*(d/2)*j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    # Winding follows s, o, t as a right handed set after the swap below.
    c = c[::-1] if s.cross(o).dot(t) < 0 else c
    for k in range(4):
        mat.face(color, [a+c[k-1], a+c[k], b+c[k], b+c[k-1]])
    mat.face(color, [b+p for p in c])
    mat.face(color, [a+p for p in reversed(c)])


def disc(mat, color, under, r0, r1, lo, hi, n=SIDES, start=0, stop=None):
    """Ring shaped slab with an outer edge, a top and a soffit."""
    a, b = ring(r0, n), ring(r1, n)
    for k in range(start, stop or n):
        j = (k+1) % n
        mat.face(color, [(*b[k], hi), (*b[j], hi), (*a[j], hi), (*a[k], hi)] if r0 else [(*b[k], hi), (*b[j], hi), (0, 0, hi)])
        mat.face(under, [(*b[j], lo), (*b[k], lo), (*a[k], lo), (*a[j], lo)] if r0 else [(*b[j], lo), (*b[k], lo), (0, 0, lo)])
        mat.face(under, [(*b[k], lo), (*b[j], lo), (*b[j], hi), (*b[k], hi)])


def rail(r, z, n=48):
    a = ring(r, n)
    for k in range(n):
        p, q = a[k], a[(k+1) % n]
        beam(steel, '4b5052', (*p, z), (*p, z+1.2), .05)
        beam(wood, 'b98e62', (*p, z+1.2), (*q, z+1.2), .09, .12)
        for h in (.3, .6, .9):
            steel.face('6c7274', [(*p, z+h), (*q, z+h), (*q, z+h+.03), (*p, z+h+.03)])
            steel.face('6c7274', [(*q, z+h), (*p, z+h), (*p, z+h+.03), (*q, z+h+.03)])


def station():
    """Cafe and exhibition floors wrapped in upright larch slats."""
    rng = Random(3)
    plan = ring(6.4)
    solid(steel, '8b8c88', ring(7.6), BASE, .06)
    for k in range(SIDES):
        wall = Bay(plan[k], plan[(k+1) % SIDES])
        door = k in (SIDES-1, 0)
        for lo, hi in ((.06, 3.3), (4, 7)):
            if door and lo < 1 or rng.random() < .45:
                wall.panel(glow, 'b3a486', 0, wall.width, lo, hi)
            else:
                wall.panel(steel, rng.choice(['5b7680', '6a868e', '4f6972']), 0, wall.width, lo, hi)
        wall.panel(wood, '8d6742', 0, wall.width, 3.3, 4)
        wall.ledge(steel, '3e4446', -.03, .06, .06, 7, .06)
        if door:
            wall.ledge(steel, 'c9ccca', wall.width*.8 if k else wall.width*.1, .05, .9, 1.8, .1)
            continue
        for q in range(3):
            x = (q+.5)*wall.width/3
            solid(wood, rng.choice(WOOD), [wall.at(u, 0, v)[:2] for u, v in
                  ((x-.045, .3), (x-.045, .62), (x+.045, .62), (x+.045, .3))][::-1], .35 if k % 8 else 3.3, 7.2)
    for z in (3.45, 6.75):
        disc(wood, 'a57b50', '7f5c3a', 6.4, 6.95, z, z+.18)
    disc(wood, 'b39269', '876443', 0, 7.6, 7.2, TERRACE)
    disc(glow, 'ecd9ae', 'ecd9ae', 6.98, 7.2, 7.14, 7.18)
    rail(7.4, TERRACE)
    # Porch at the south door.
    solid(wood, '9a7048', [(-2.2, -9.4), (2.2, -9.4), (2.2, -6.3), (-2.2, -6.3)], 2.95, 3.2, bottom=True)
    glow.face('f0deb4', [(-1.6, -8, 2.93), (-1.6, -7.8, 2.93), (1.6, -7.8, 2.93), (1.6, -8, 2.93)])
    for x in (-2, 2):
        wood.box('8d6742', x, -9.2, .18, .18, BASE, 2.95)


def lattice():
    """Two crossing families of straight timbers make the waist."""
    rng, n = Random(6), 16
    low, high = ring(6.6, n), ring(6.5, n)
    for k in range(n):
        for turn, inset in ((5, 0), (-5, .24)):
            p, q = low[k], high[(k+turn) % n]
            f = 1-inset/6.5
            beam(wood, rng.choice(WOOD), (p[0]*f, p[1]*f, TERRACE), (q[0]*f, q[1]*f, DECK-.1), .24, .3)
        beam(steel, '50575a', (*low[k], TERRACE), (low[k][0], low[k][1], TERRACE+.35), .4)
    for t in (.17, .34, .5, .66, .83):
        # Radius of a chord family turned by 5 of 16 parts at height share t.
        a = 2*pi*5/16
        r = 6.55*((1-t)**2+t*t+2*t*(1-t)*cos(a))**.5
        z = TERRACE+t*(DECK-TERRACE)
        hoop = ring(r-.12, 32)
        for k in range(32):
            beam(steel, '5a6062', (*hoop[k-1], z), (*hoop[k], z), .1, .14)


def core():
    """Glazed lift shaft with the stair winding round it inside the lattice."""
    plan = ring(1.35, 8, .5)
    for k in range(8):
        wall = Bay(plan[k], plan[(k+1) % 8])
        for j in range(8):
            z = TERRACE+j*(DECK-TERRACE)/8
            hot = k % 4 == 1
            wall.panel(glow if hot else steel, 'a9a48f' if hot else '8fa3a8', 0, wall.width, z, z+2.3)
            wall.panel(steel, '5b6366', 0, wall.width, z+2.3, z+(DECK-TERRACE)/8)
        wall.ledge(steel, 'c4c9c8', -.04, .08, TERRACE, DECK, .05)
    steps = 112
    for k in range(steps):
        a, b = [2*pi*3.5*q/steps-pi/2 for q in (k, k+1.06)]
        z = TERRACE+(DECK-TERRACE)*(k+1)/steps
        r0, r1 = 1.42, 2.6
        pts = [(r*cos(t), r*sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))]
        wood.face(WOOD[k % 5], [(*p, z) for p in pts])
        wood.face('7a5938', [(*p, z-.12) for p in reversed(pts)])
        steel.face('474d50', [(*pts[1], z-.3), (*pts[2], z-.3), (*pts[2], z), (*pts[1], z)])
        if k % 2 == 0:
            beam(steel, '565d60', (*pts[1], z), (*pts[1], z+1.05), .04)
        steel.face('7d8587', [(*pts[1], z+1), (*pts[2], z+1.15), (*pts[2], z+1.23), (*pts[1], z+1.08)])
        steel.face('7d8587', [(*pts[2], z+1.15), (*pts[1], z+1), (*pts[1], z+1.08), (*pts[2], z+1.23)])


def lookout():
    disc(wood, 'b39269', '916c47', 0, 7.2, DECK-.1, DECK+.3)
    for k, p in enumerate(ring(1, 16)):
        beam(wood, '7f5c3a', (p[0]*1.5, p[1]*1.5, DECK-.3), (p[0]*7, p[1]*7, DECK-.22), .18, .3)
        beam(wood, WOOD[k % 5], (p[0]*6.5, p[1]*6.5, DECK+.3), (p[0]*6.1, p[1]*6.1, EAVE), .2, .24)
        beam(wood, '8d6742', (p[0]*1.2, p[1]*1.2, TOP-.75), (p[0]*7.4, p[1]*7.4, EAVE+.02), .14, .26)
        if k % 2:
            glow.box('f0deb4', p[0]*4.2, p[1]*4.2, .3, .3, EAVE+.6, EAVE+.72)
    disc(glow, 'ecd9ae', 'ecd9ae', 6.85, 7.05, DECK-.16, DECK-.12)
    rail(7, DECK+.3)
    solid(steel, '8fa3a8', ring(1.35, 8, .5), DECK+.3, EAVE+.9)
    # Shallow cone with standing seams, and its timber underside.
    e = ring(7.7)
    for k in range(SIDES):
        p, q = e[k], e[(k+1) % SIDES]
        steel.face('8a8d88' if k % 2 else '9b9e98', [(*p, EAVE+.2), (*q, EAVE+.2), (q[0]*.12, q[1]*.12, TOP-.35), (p[0]*.12, p[1]*.12, TOP-.35)])
        wood.face('a98158' if k % 2 else '9d764e', [(*q, EAVE), (*p, EAVE), (0, 0, TOP-.6)])
        wood.face('8d6742', [(*p, EAVE), (*q, EAVE), (*q, EAVE+.2), (*p, EAVE+.2)])
    solid(steel, '6d7374', ring(1, 12), TOP-.6, TOP)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wood = Finish('Larch and glulam', .78, .0)
    steel = Finish('Steel, zinc and glass', .4, .3)
    glow = Finish('Lamp and room glow', .35, .1, (.6, .46, .28))
    station()
    lattice()
    core()
    lookout()
    for finish in (wood, steel, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
