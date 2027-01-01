"""Seongnam City Hall. Run build-bespoke.mjs seongnam-city-hall.

Metres, +X east, Blender -Y toward the south plaza. A long faceted glass body
on piers, cut on the skew by a glass-roofed atrium. Louvred wings fly out over
the raised council block, which ends in a leaning blue glass hall. The roof
follows a satellite picture. Bays, fold lines, piers, posts, heights of the
council block and the north hall, and lights are estimates.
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
    trim.face('e2e4e3', [(*p, z1+.7) for p in grow])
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


ROOF = [(-86, -7.4), (82.7, -7.8), (85.6, 8), (85.6, 29.4), (-84, 30), (-86.6, 11)]
SLOT = [(-23, -7.6), (3, -7.6), (20, 29.4), (-5, 29.6)]
FLAT = TOP-.5


def kerb(plan, color=WHITE, w=.45, z=FLAT, h=.6):
    """Low upstand around a roof opening."""
    for p, q in zip(plan, plan[1:]+plan[:1]):
        p, q = Vector(p), Vector(q)
        u = (q-p).normalized()
        v = Vector((u.y, -u.x))*w
        solid(trim, color, [tuple(t) for t in (p-u*w+v, q+u*w+v, q+u*w, p-u*w)], z, z+h)


def well(plan, z=FLAT, fans=0):
    """Sunk plant court. The dark floor reads as depth from the air."""
    trim.face('3a3f42', [(*p, z+.03) for p in plan])
    kerb(plan, 'eceded', .35, z)
    x0, x1 = min(p[0] for p in plan), max(p[0] for p in plan)
    y0, y1 = min(p[1] for p in plan), max(p[1] for p in plan)
    for i in range(fans):
        x = x0+2+i*2.9
        trim.box('b3a996', x, (y0+y1)/2+1.6, 2.1, 2.6, z+.03, z+.5)
        trim.box('8d8678', x, (y0+y1)/2-1.7, 2.1, 2.6, z+.03, z+.5)


def rooflight(x0, x1, y0, y1):
    solid(trim, SILVER, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], FLAT, FLAT+.45)
    n = round((x1-x0)/2)
    for i in range(n):
        u, v = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
        (lamp if i % 4 == 1 else glass).face('9fb3b0', [(u+.08, y0+.2, FLAT+.48), (v-.08, y0+.2, FLAT+.48),
                                                       (v-.08, y1-.2, FLAT+.48), (u+.08, y1-.2, FLAT+.48)])


def main_hall():
    low = rect(0, 10.8, 157, 32.6)
    high = [(-85.3, -6.7), (82.1, -7), (85, 28.8), (-83.6, 29.3)]
    waist = [(x*1.0+(5 if x > 0 else -5), y) for x, y in rect(0, 10.8, 157, 34.2)]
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
    for part in ((0, 1, 2, 5), (5, 2, 3, 4)):
        solid(trim, 'dfe1df', [ROOF[i] for i in part], EAVE, FLAT, bottom=True)
    inner = [(x*.995, 10.8+(y-10.8)*.975) for x, y in ROOF]
    kerb(inner)
    # Weathered and newer roof fields.
    for color, x0, x1, y0, y1 in (('cdc7b8', 21, 53, -3, 26), ('d9dfe2', 53.5, 83, -5, 27),
                                  ('c6c6c0', -67, -49.5, 17, 27), ('d8d1c0', -67, -49.5, -5, 3)):
        trim.face(color, [(x0, y0, FLAT+.015), (x1, y0, FLAT+.015), (x1, y1, FLAT+.015), (x0, y1, FLAT+.015)])
    well([(-48.5, 16), (-17, 16), (-13, 24.5), (-48.5, 24.5)], fans=10)
    well([(-48.5, -3), (-25, -3), (-21.5, 5.4), (-48.5, 5.4)], fans=7)
    rooflight(-65, -50, 7.5, 13.8)
    rooflight(40.5, 64, 7.5, 13.8)
    for x0, x1 in ((-73.5, -66), (-48.5, -41.5), (15.5, 20.5), (33, 39.5), (65, 69.5)):
        solid(trim, 'b9bcb9', [(x0, 7.5), (x1, 7.5), (x1, 13.8), (x0, 13.8)], FLAT, FLAT+.5)
        trim.box('5d6265', (x0+x1)/2, 9.2, x1-x0-1.2, 2, FLAT+.5, FLAT+.9)
        trim.box('8d9294', (x0+x1)/2, 12, x1-x0-2, 2, FLAT+.5, FLAT+1.1)
    trim.box('aeb1ae', -28.5, 11.5, 6, 3, FLAT, FLAT+1.2)
    # Glass roof of the atrium that cuts across the hall on the skew.
    a, b, c, d = map(Vector, SLOT)
    z = FLAT+.05
    for j in range(13):
        p, q = lerp(a, d, j/13), lerp(b, c, j/13)
        r, t = lerp(b, c, (j+1)/13), lerp(a, d, (j+1)/13)
        for i in range(5):
            mat = lamp if (i+j*2) % 9 == 4 else glass
            quad = [lerp(p, q, i/5), lerp(p, q, (i+1)/5), lerp(t, r, (i+1)/5), lerp(t, r, i/5)]
            mat.face(['8fa9a4', '9ab2ac', '86a19d'][(i*2+j) % 3], [(v.x, v.y, z) for v in quad])
        if j:
            v = Vector((0, .1))
            trim.face('b9c4c0', [(w.x, w.y, z+.04) for w in (p-v, q-v, q+v, p+v)])
    for i in range(1, 5):
        p, q = lerp(a, b, i/5), lerp(d, c, i/5)
        v = Vector((.09, 0))
        trim.face('b9c4c0', [(w.x, w.y, z+.04) for w in (p-v, p+v, q+v, q-v)])
    for p, q, s in ((a, d, -1), (b, c, 1)):
        o = Vector((s*1.1, 0))
        edge = [p, p+o, q+o, q] if s > 0 else [p+o, p, q, q+o]
        solid(trim, WHITE, [tuple(v) for v in edge], FLAT, FLAT+.7)
        # The same line runs down both glazed fronts.
        for m, y0, y1, y2 in ((p, -5.8, -6.6, -7.3), (q, 27.4, 28.2, 29.6)):
            beam((m.x, y0, LOBBY), (m.x, y1, fold), .7)
            beam((m.x, y1, fold), (m.x, y2, EAVE), .7)
    lobby(rect(0, 11, 140, 25), LOBBY, 3.9, ((54, 6), (70, 5), (84, 6)))
    for i in range(3):
        trim.box(['b5b3ad', 'a5a39d'][i % 2], 6, -4-.2*i, 52+.8*i, 5+.4*i, BASE, .24-.12*i)
    # Raking piers carry the long edges.
    for x in range(-70, 71, 20):
        for y, s in ((-3.6, 1), (25.4, -1)):
            for dx in (-4.4, 4.4):
                beam((x, y+s*1.4, BASE), (x+dx, y, LOBBY+.05), .95, 'd5d7d5')


def sunscreens():
    """Louvred wings fly out from the south eave, with a solid band between."""
    hi, lo = EAVE+.3, EAVE-1.2
    west = [Vector((-86, -7.6, hi)), Vector((-23, -7.8, hi)), Vector((-41, -21, lo))]
    east = [Vector((3, -7.8, hi)), Vector((82.7, -8, hi)), Vector((-16, -20.6, lo))]
    band = [west[2], east[2], east[0], west[1]]
    for dz, color in ((0, 'd3cfc5'), (-.7, 'b9b9b4')):
        face = [(v.x, v.y, v.z+dz) for v in band]
        trim.face(color, face if not dz else face[::-1])
    for a, b, c in (west, east):
        for p, q in ((a, b), (b, c), (c, a)):
            beam(p, q, .6)
        for t in (.36, .68):
            beam(lerp(a, c, t), lerp(b, c, t), .26)
        # Photovoltaic slats run out from the building.
        x0, x1 = min(a.x, c.x), max(b.x, c.x)
        n = int((x1-x0)/1.75)
        for i in range(1, n):
            x = x0+(x1-x0)*i/n
            cut = []
            for p, q in ((a, b), (b, c), (c, a)):
                if (p.x-x)*(q.x-x) < 0:
                    cut.append(lerp(p, q, (x-p.x)/(q.x-p.x)))
            if len(cut) < 2:
                continue
            near, far = sorted(cut, key=lambda v: -v.y)
            if near.y-far.y < .8:
                continue
            w, h = Vector((.62, 0, .2)), Vector((0, 0, .1))
            top = [far+h, far+w+h, near+w+h, near+h]
            trim.face('e3e5e3', [tuple(v) for v in top])
            glass.face('41566f', [tuple(v-h*.5) for v in reversed(top)])
    beam(band[0], band[1], .7)
    # Two steel posts, as tall as the main building, hold the outer edge.
    for v in (west[2], east[2]):
        beam((v.x+1, v.y+2, BASE), (v.x+1, v.y+2, lo), 1.1)


def council():
    """Raised council block, with a leaning glass hall on its plaza side."""
    low = [(-53, -45), (-38.5, -50), (-14, -50.5), (-14, -23), (-53, -23)]
    high = [(-56, -46.6), (-39.3, -52), (-14.7, -52.4), (-14.7, -23), (-56, -23)]
    body(low, high, 6.6, 27, (5, 7, 10, 12, 7), 5, .24)
    for bay in bays(low):
        bay.panel(trim, WHITE, 0, bay.width, 6.55, 7.2, .3)
    lobby([(-48, -42), (-27, -42), (-27, -26), (-48, -26)], 6.6, 3.2, ((7, 5),))
    for x, y in ((-50, -43), (-38, -47), (-24, -47.5), (-50, -30)):
        beam((x, y, BASE), (x, y, 6.62), 1.1, 'd5d7d5')
    top = 27.7
    # Paving joints and the sunk court on the white roof.
    for x in range(-52, -15, 5):
        trim.face('c9cccb', [(x, -45.5, top+.02), (x+.12, -45.5, top+.02), (x+.12, -24, top+.02), (x, -24, top+.02)])
    for y in range(-44, -24, 5):
        trim.face('c9cccb', [(-55.5, y, top+.02), (-15.5, y, top+.02), (-15.5, y+.12, top+.02), (-55.5, y+.12, top+.02)])
    well([(-42, -39), (-20, -39), (-20, -31), (-42, -31)], top+.03)
    for x in (-39.8, -31.6, -23.6):
        trim.box(WHITE, x, -35, .4, 8, top, top+.5)
    trim.box('aeb1b0', -36, -41, 6.5, 1.8, top, top+.7)
    # Blue glass slope from the council roof down to the plaza.
    x0, x1, z0, z1 = -14, 6.5, 4.6, 28.2
    blue = ['3f6f8f', '467797', '3b6885', '4c7d9b']
    a, b = (x1, -49), (x1, -23)
    c, d = (x0, -23), (x0, -52.4)
    curtain([(*a, z0), (*b, z0), (*c, z1), (*d, z1)], 16, 7, .12, .14, blue)
    curtain([(*d, BASE), (*a, BASE), (*a, z0), (*d, z1)], 9, 6, .2, .14, blue)
    curtain([(*b, BASE), (*c, BASE), (*c, z1), (*b, z0)], 9, 6, .2, .14, blue)
    solid(trim, WHITE, [(x0-.7, -52.9), (x0+.5, -52.9), (x0+.5, -22.6), (x0-.7, -22.6)], 26, 29, bottom=True)
    beam((x0, -52.7, z1+.2), (x1, -49.2, z0+.1), .5)
    beam((x0, -22.8, z1+.2), (x1, -22.8, z0+.1), .5)
    # Low glazed entrance strip along the foot of the slope.
    strip = [(x1, -48.5), (11.4, -48.5), (11.4, -23), (x1, -23)]
    solid(trim, '7b7e7d', strip, BASE, .2)
    for bay in bays(strip)[:3]:
        curtain([bay.at(0, .2), bay.at(bay.width, .2), bay.at(bay.width, 4.2), bay.at(0, 4.2)],
                max(2, round(bay.width/3)), 1, .5, .2)
    solid(trim, 'cbc6ba', [(x1, -49.2), (12, -49.2), (12, -22.4), (x1, -22.4)], 4.2, 4.7, bottom=True)
    # Two glazed bridges to the main building.
    for x, z in ((-50, 13), (-28, 17.2)):
        solid(trim, SILVER, rect(x, -14.5, 5, 17.4), z-.4, z, bottom=True)
        solid(glass, '6b8f9d', rect(x, -14.5, 4.6, 17.4), z, z+3)
        trim.box(WHITE, x, -14.5, 5, 17.4, z+3, z+3.4)
        for k in range(5):
            trim.box(WHITE, x, -21+k*3.2, 4.8, .14, z, z+3)


def north_hall():
    north = [(22.4, 29.6), (56, 29.6), (56, 50), (51.5, 63.6), (22.4, 63.6)]
    solid(trim, STONE, north, BASE, 16)
    for k, bay in enumerate(bays(north)):
        n = round(bay.width/4.2)
        for i in range(n):
            bay.panel(trim, ['b0ada6', 'a5a29b', 'aaa7a0'][(i+k) % 3], i*bay.width/n+.05, bay.width/n-.1, .4, 15.2, .04)
            bay.panel(lamp if rng.random() < .3 else glass, '58727e', i*bay.width/n+.6, bay.width/n-1.2, 9.6, 12, .09)
        bay.panel(trim, WHITE, 0, bay.width, 15.2, 16, .2)
        bay.panel(glass if k else trim, '4f6975', 2, bay.width-4, .6, 4.2, .08)
    trim.face('dfe3e4', [(*p, 16.02) for p in north])
    kerb([(x+(.5 if x < 40 else -.5), y+(.5 if y < 40 else -.5)) for x, y in north], z=16)
    for y in (39, 50.5):
        trim.face('b7bfc3', [(23, y, 16.04), (55.4, y, 16.04), (55.4, y+.15, 16.04), (23, y+.15, 16.04)])


def build():
    global glass, trim, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Civic low-e glazing', .24, .3)
    trim = Finish('White steel and stone', .5, .18)
    lamp = Finish('Office window glow', .33, .15, (.55, .48, .35))
    main_hall()
    sunscreens()
    council()
    north_hall()
    for finish in (glass, trim, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
