"""Seongnam City Hall. Run build-bespoke.mjs seongnam-city-hall.

Metres, +X east, Blender -Y toward the south plaza. A long faceted glass body
on piers, two triangular louvred sunscreens on the south face, the raised
council building in front of it and the tall steel portal between them.
Bays, fold lines, louvres, piers, portal section and rooftop are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/seongnam-city-hall.glb'
BASE, LOBBY, EAVE, TOP = -5, 9, 38.4, 39.8
WHITE, SILVER, STONE, DARK = 'e4e6e5', 'b3babd', 'a8a59e', '333d44'
TINTS = ['5d8292', '6a8f9d', '55798a', '7598a4', '648794']
rng = Random(1822)


def lerp(a, b, t):
    return Vector(a) + (Vector(b)-Vector(a))*t


def curtain(quad, cols, rows, lit=.2, fin=.32, tints=TINTS):
    """Glazing on any planar quad a, b, c, d (counterclockwise from low left)."""
    a, b, c, d = map(Vector, quad)
    out = (b-a).cross(d-a).normalized()
    at = lambda u, v, k=0: tuple(lerp(lerp(a, b, u), lerp(d, c, u), v) + out*k)
    tall = (d-a).length/rows
    for j in range(rows):
        v0, v1, vs = j/rows, (j+1)/rows, (j+.24)/rows
        trim.face(['7c8b93']*2+['8f9ca2']*2, [at(0, v0), at(1, v0), at(1, vs), at(0, vs)])
        i = 0
        while i < cols:
            # Lit offices come in short runs, as whole rooms.
            n = min(cols-i, rng.choice([1, 2, 2, 3]))
            mat, tint = (lamp if rng.random() < lit else glass), rng.choice(tints)
            u0, u1 = i/cols, (i+n)/cols
            mat.face([tint]*2+['3f5966']*2, [at(u0, vs), at(u1, vs), at(u1, v1), at(u0, v1)])
            i += n
        e = .1/tall/rows
        trim.face(SILVER, [at(0, vs-e, .1), at(1, vs-e, .1), at(1, vs+e, .1), at(0, vs+e, .1)])
    wide = (b-a).length
    for i in range(cols+1):
        w = (.26 if i % 4 == 0 else .1)/wide
        u = min(1-w, i/cols)
        k = fin if i % 4 == 0 else .12
        color = WHITE if i % 4 == 0 else '8c999f'
        trim.face(color, [at(u, 0, k), at(u+w, 0, k), at(u+w, 1, k), at(u, 1, k)])
        if i % 4 == 0:
            trim.face('a9b0b3', [at(u, 0), at(u, 0, k), at(u, 1, k), at(u, 1)])
            trim.face('a9b0b3', [at(u+w, 0, k), at(u+w, 0), at(u+w, 1), at(u+w, 1, k)])


def body(low, high, z0, z1, cols, rows, lit, soffit='c3c7c6', lip=.7):
    """Faceted volume between two plans with the same number of corners."""
    n = len(low)
    for k in range(n):
        j = (k+1) % n
        curtain([(*low[k], z0), (*low[j], z0), (*high[j], z1), (*high[k], z1)], cols[k], rows, lit)
    trim.face(soffit, [(*p, z0) for p in reversed(low)])
    cx, cy = sum(p[0] for p in high)/n, sum(p[1] for p in high)/n
    grow = [(x+(lip if x > cx else -lip), y+(lip if y > cy else -lip)) for x, y in high]
    trim.face('b9bdbd', [(*p, z1) for p in reversed(grow)])
    for bay in bays(grow):
        bay.panel(trim, WHITE, 0, bay.width, z1, z1+1.4)
    trim.face('a3a6a4', [(*p, z1+.7) for p in grow])
    inner = [(x+(-.7 if x > cx else .7), y+(-.7 if y > cy else .7)) for x, y in grow]
    for k in range(n):
        j = (k+1) % n
        trim.face(WHITE, [(*grow[k], z1+1.4), (*grow[j], z1+1.4), (*inner[j], z1+1.4), (*inner[k], z1+1.4)])
        trim.wall(inner[j], inner[k], z1+.7, z1+1.4, '9a9e9d', '9a9e9d')


def beam(a, b, w, color=WHITE):
    """Square bar between any two points."""
    a, b = Vector(a), Vector(b)
    d = (b-a).normalized()
    s = d.cross(Vector((0, 0, 1)))
    s = (s.normalized() if s.length > .05 else Vector((1, 0, 0)))*w/2
    t = d.cross(s).normalized()*w/2
    e = [[tuple(p+q) for q in (-s-t, s-t, s+t, -s+t)] for p in (a, b)]
    for k in range(4):
        j = (k+1) % 4
        trim.face(color, [e[0][j], e[0][k], e[1][k], e[1][j]][::-1])
    trim.face(color, e[0][::-1])
    trim.face(color, e[1])


def lobby(plan, z, module, doors=()):
    """Transparent ground level behind the piers."""
    solid(trim, '7b7e7d', plan, BASE, .25)
    for k, bay in enumerate(bays(plan)):
        n = max(1, round(bay.width/module))
        w = bay.width/n
        for i in range(n):
            mat = lamp if rng.random() < .45 else glass
            bay.panel(mat, ['6b8993']*2+['4b646f']*2, i*w, w, .25, z*.5)
            bay.panel(lamp if rng.random() < .25 else glass, ['5f7e8a']*2+['3e5561']*2, i*w, w, z*.5, z)
            bay.ledge(trim, SILVER, i*w, .14, .25, z, .24)
        bay.panel(trim, 'c6cbca', 0, bay.width, z*.5-.2, z*.5+.2, .14)
        bay.panel(trim, 'c6cbca', 0, bay.width, 2.9, 3.05, .14)
        for u, count in (doors if k == 0 else ()):
            bay.ledge(trim, WHITE, u-1, count*2+2, 3.3, 3.75, 4.2)
            for i in range(count):
                bay.ledge(trim, DARK, u+2*i, .12, .25, 3.3, .5)
                bay.panel(lamp, '9aa9a8', u+2*i+.16, 1.8, .3, 3.1, .3)
                bay.panel(trim, 'd3d7d6', u+2*i+1.7, .07, .9, 2, .42)


def main_hall():
    low, high = rect(0, 10.8, 157, 32.6), rect(0, 10.8, 171, 37.2)
    waist = [(x*1.0+(5 if x > 0 else -5), y) for x, y in rect(0, 10.8, 157, 35.4)]
    # Two facets per side meet at a fold above the fifth floor.
    fold = LOBBY+3*4.2
    for (p, q, z0, z1, rows) in ((low, waist, LOBBY, fold, 3), (waist, high, fold, EAVE, 4)):
        for k in range(4):
            j = (k+1) % 4
            curtain([(*p[k], z0), (*p[j], z0), (*q[j], z1), (*q[k], z1)], 52 if k % 2 == 0 else 10, rows, .2)
    trim.face('c9cccb', [(*p, LOBBY) for p in reversed(low)])
    for bay in bays(low):
        bay.panel(trim, WHITE, 0, bay.width, LOBBY-.05, LOBBY+.75, .28)
    for y in (0, 6, 12, 18):
        for i in range(12):
            lamp.box('dfe0d2', -66+i*12, -3.2+y*1.55, 4, .3, LOBBY-.08, LOBBY-.02)
    grow = rect(0, 10.8, 173.4, 39.6)
    trim.face('b9bdbd', [(*p, EAVE) for p in reversed(grow)])
    solid(trim, WHITE, grow, EAVE, TOP-.5)
    for x0, x1 in ((-84.5, -6), (6, 84.5)):
        solid(trim, '9da2a1', rect((x0+x1)/2, 10.8, x1-x0, 36), TOP-.5, TOP-.3)
    # Rooflights over the garden atria, and screened plant.
    for x, w in ((-48, 40), (0, 26), (48, 40)):
        x0, x1, n = x-w/2, x+w/2, round(w/3.2)
        solid(trim, SILVER, rect(x, 10.8, w, 11), TOP-.5, TOP+.2)
        for i in range(n):
            u, v = x0+w*i/n, x0+w*(i+1)/n
            mat = lamp if i % 4 == 1 else glass
            mat.face(['7fa0aa']*2+['a3bcc2']*2, [(u, 5.5, TOP+.2), (v, 5.5, TOP+.2), (v, 10.8, TOP+2), (u, 10.8, TOP+2)])
            mat.face(['6f919d']*2+['8fadb5']*2, [(v, 16.1, TOP+.2), (u, 16.1, TOP+.2), (u, 10.8, TOP+2), (v, 10.8, TOP+2)])
            beam((u, 5.45, TOP+.25), (u, 10.8, TOP+2.05), .12)
            beam((u, 16.15, TOP+.25), (u, 10.8, TOP+2.05), .12)
        for u, s in ((x0, -1), (x1, 1)):
            tri = [(u, 5.5, TOP+.2), (u, 16.1, TOP+.2), (u, 10.8, TOP+2)]
            glass.face('7192a0', tri[::s])
    for x in (-20.5, 20.5):
        solid(trim, '8f979a', rect(x, 14, 11, 12), TOP-.4, TOP+1.7)
        for k in range(4):
            trim.box('757e82', x, 14, 11.2, 12.2, TOP+.05+.4*k, TOP+.17+.4*k)
    lobby(rect(0, 11, 140, 25), LOBBY, 3.9, ((54, 6), (70, 5), (84, 6)))
    for i in range(3):
        trim.box(['b5b3ad', 'a5a39d'][i % 2], 6, -4-.2*i, 52+.8*i, 5+.4*i, BASE, .24-.12*i)
    # Raking piers carry the long edges.
    for x in range(-70, 71, 20):
        for y, s in ((-3.6, 1), (25.4, -1)):
            for dx in (-4.4, 4.4):
                beam((x, y+s*1.4, BASE), (x+dx, y, LOBBY+.05), .95, 'd5d7d5')


def sunscreens():
    """Two louvred triangles rise from the centre of the south face to its ends."""
    for s in (-1, 1):
        a, b, c = Vector((s*3, -13.8, LOBBY+1.8)), Vector((s*3, -12.6, 32.5)), Vector((s*86.4, -9.9, EAVE-.4))
        for p, q in ((a, b), (b, c), (a, c)):
            beam(p, q, .85)
        n = 24
        # Slats stay level. Each one ends on the rising lower edge.
        for i in range(1, n+4):
            z = a.z+(c.z-a.z)*i/(n+4)
            low = lerp(a, c, (z-a.z)/(c.z-a.z))
            up = lerp(a, b, (z-a.z)/(b.z-a.z)) if z < b.z else lerp(b, c, (z-b.z)/(c.z-b.z))
            p, q = (low, up) if s < 0 else (up, low)
            if (q-p).length < 1.5:
                continue
            # Photovoltaic slat, tilted to the sun, with a pale lower lip.
            t, o = Vector((0, .62, .34)), Vector((0, 0, -.13))
            glass.face(['2f4560']*2+['41597a']*2, [tuple(v) for v in (p, q, q+t, p+t)])
            trim.face('cfd3d3', [tuple(v) for v in (p+o, q+o, q, p)])
            trim.face('7e878b', [tuple(v) for v in (p+t, q+t, q+o, p+o)])
        for i in range(1, 9):
            t = i/9
            p, q = lerp(a, c, t), lerp(b, c, t)
            beam(p+Vector((0, .5, 0)), q+Vector((0, .5, 0)), .28, SILVER)
            for v in (p, q):
                if i % 2:
                    beam(v, (v.x, -7.2, v.z), .22, SILVER)


def council():
    """The council building is raised one storey and cantilevers to the plaza."""
    low = [(-57, -48.5), (-44, -52.5), (-23, -53), (-22.8, -24), (-57, -24)]
    high = [(-61.5, -50), (-45, -55), (-19.4, -55.4), (-19.2, -21), (-61.6, -21)]
    body(low, high, 6.6, 27, (5, 7, 10, 12, 7), 5, .24)
    for bay in bays(low):
        bay.panel(trim, WHITE, 0, bay.width, 6.55, 7.2, .3)
    lobby([(-52, -42), (-27, -42), (-27, -26), (-52, -26)], 6.6, 3.2, ((7, 5),))
    for x, y in ((-54, -46), (-42, -49.5), (-27, -50), (-26, -36), (-55, -34)):
        beam((x, y, BASE), (x, y, 6.62), 1.1, 'd5d7d5')
    # Glazed drum of the chamber breaks through the roof.
    ring = [(-40+9*c, -37+9*s) for c, s in
            ((1, 0), (.81, .59), (.31, .95), (-.31, .95), (-.81, .59), (-1, 0), (-.81, -.59), (-.31, -.95), (.31, -.95), (.81, -.59))]
    for bay in bays(ring):
        curtain([bay.at(0, 27.6), bay.at(bay.width, 27.6), bay.at(bay.width, 30.4), bay.at(0, 30.4)], 3, 1, .3, .15)
    solid(trim, WHITE, [(-40+(x+40)*1.06, -37+(y+37)*1.06) for x, y in ring], 30.4, 31, bottom=True)
    # Two glazed bridges to the main building.
    for x, z in ((-53, 13), (-28, 17.2)):
        solid(trim, SILVER, rect(x, -14.5, 5, 13.4), z-.4, z, bottom=True)
        solid(glass, '6b8f9d', rect(x, -14.5, 4.6, 13.4), z, z+3)
        trim.box(WHITE, x, -14.5, 5, 13.4, z+3, z+3.4)
        for k in range(5):
            trim.box(WHITE, x, -20.4+k*3, 4.8, .14, z, z+3)


def portal():
    """Steel bar as tall as the main building, linking it to the council."""
    x, z = -14.6, 38.6
    for p, q in (((x, -54, BASE), (x, -54, z)), ((x, -54.75, z), (x, -8, z)), ((x, -30, BASE), (x, -30, z))):
        beam(p, q, 1.5)
    for k in range(1, 12):
        y = -54+k*4
        if y != -30:
            beam((x, y, z), (x, y, z-3), .26, SILVER)
    beam((x, -54, z-3), (x, -8, z-3), .7)
    for k in range(6):
        beam((x, -54, 9+5*k), (x, -30, 9+5*k), .34, SILVER)


def forecourt():
    # Low glazed pavilion east of the council and the hall on the north side.
    plan = rect(1.8, -37.6, 14.5, 34)
    solid(trim, '7b7e7d', plan, BASE, .2)
    for bay in bays(plan):
        curtain([bay.at(0, .2), bay.at(bay.width, .2), bay.at(bay.width, 4.6), bay.at(0, 4.6)], max(4, round(bay.width/3)), 1, .5, .2)
    solid(trim, WHITE, rect(1.8, -37.6, 16.4, 36), 4.6, 5.1, bottom=True)
    trim.box('6f8250', 1.8, -37.6, 14.6, 34, 5.1, 5.24)
    north = rect(39.8, 46.6, 34.8, 34)
    solid(trim, STONE, north, BASE, 16)
    for k, bay in enumerate(bays(north)):
        n = round(bay.width/4.2)
        for i in range(n):
            bay.panel(trim, ['b0ada6', 'a5a29b', 'aaa7a0'][(i+k) % 3], i*bay.width/n+.05, bay.width/n-.1, .4, 15.2, .04)
            bay.panel(lamp if rng.random() < .3 else glass, '58727e', i*bay.width/n+.6, bay.width/n-1.2, 9.6, 12, .09)
        bay.panel(trim, WHITE, 0, bay.width, 15.2, 16, .2)
        bay.panel(glass if k else trim, '4f6975', 2, bay.width-4, .6, 4.2, .08)
    for x in (30, 40, 50):
        trim.box('878f92', x, 48, 6, 9, 16, 17.6)


def build():
    global glass, trim, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Civic low-e glazing', .24, .3)
    trim = Finish('White steel and stone', .5, .18)
    lamp = Finish('Office window glow', .33, .15, (.55, .48, .35))
    main_hall()
    sunscreens()
    council()
    portal()
    forecourt()
    for finish in (glass, trim, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
