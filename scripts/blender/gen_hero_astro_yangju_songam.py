"""Songam observatory on the ridge above Songam Space Center, Yangju.

Run node scripts/regional-landmarks/build-bespoke.mjs astro-yangju-songam.
Metres, +X east, Blender -Y toward the valley. The roof plan follows the
satellite picture: dome in the northwest, ribbed barrel roof beside it, an
L-shaped terrace behind broad walls and a turned block in the east, taken as
the upper cable car stop. Heights, facades and the walkway are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/astro-yangju-songam.glb'
WHITE, GREY, DARK, STEEL = 'd6d7d3', 'a5a9aa', '3b4347', '8d9599'
FOOT, STOP_FOOT, FLOOR, ROOF = -10, -15.5, 3, 6.7
TERRACE = [(-12.5, -8.2), (22.7, -9.8), (21.1, 10), (8.4, 10), (8.4, -3), (-12.5, -3)]
STOREY = [(-20, -3), (9, -3), (9, 10), (-20, 10)]
rng = Random(600)


def bays(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def circle(x, y, r, n=32):
    return [(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n)) for i in range(n)]


def cladding(bay, u, w, lo, hi, color=WHITE, module=1.8):
    """Flat metal panels with dark open joints."""
    bay.panel(solid_mat, '70777a', u, w, lo, hi)
    n, m = max(1, round(w/module)), max(1, round((hi-lo)/1.4))
    for i in range(n):
        for j in range(m):
            k = rng.uniform(.96, 1.04)
            tone = bytes(min(255, round(c*k)) for c in bytes.fromhex(color)).hex()
            bay.panel(solid_mat, tone, u+w*i/n+.02, w/n-.04, lo+(hi-lo)*j/m+.02, lo+(hi-lo)*(j+1)/m-.02, .03)


def glazing(bay, u, w, lo, hi, lit=.4, module=1.35):
    n = max(1, round(w/module))
    for i in range(n):
        mat = glow if rng.random() < lit else metal
        bay.panel(mat, rng.choice(('4f6773', '58717d', '466070')), u+w*i/n, w/n, lo, hi, .05)
        bay.ledge(metal, 'b8bdbe', u+w*i/n, .07, lo, hi, .14)
    for h in (lo, (lo+hi)/2, hi-.08):
        bay.panel(metal, 'b8bdbe', u, w, h, h+.08, .12)


def rail(points, z):
    for a, b in zip(points, points[1:]):
        bay = Bay(a, b)
        n = max(1, round(bay.width/1.6))
        for i in range(n+1):
            x, y = bay.at(min(bay.width, bay.width*i/n), 0)[:2]
            metal.box(STEEL, x, y, .06, .06, z, z+1.12)
        for s in (Bay(a, b), Bay(b, a)):
            s.panel(metal, '9fb0b5', 0, s.width, z+.12, z+.95, .01)
        bay.ledge(metal, 'c3c7c8', 0, bay.width, z+1.1, z+1.17, .07)


def parapet(plan, z, lo, width, color='c9cac3'):
    """Broad flat wall top of even width, as seen from above."""
    n, inner = len(plan), []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = plan[i-1], plan[i], plan[(i+1) % n]
        l1, l2 = ((bx-ax)**2+(by-ay)**2)**.5, ((cx-bx)**2+(cy-by)**2)**.5
        n1, n2 = (-(by-ay)/l1, (bx-ax)/l1), (-(cy-by)/l2, (cx-bx)/l2)
        q = width/max(.3, 1+n1[0]*n2[0]+n1[1]*n2[1])
        inner.append((bx+q*(n1[0]+n2[0]), by+q*(n1[1]+n2[1])))
    for i in range(n):
        a, b, c, d = plan[i], plan[(i+1) % n], inner[(i+1) % n], inner[i]
        solid_mat.face(color, [(*a, z), (*b, z), (*c, z), (*d, z)])
        solid_mat.face('9b9d97', [(*d, z), (*c, z), (*c, lo), (*d, lo)])
        solid_mat.face(color, [(*a, lo), (*b, lo), (*b, z), (*a, z)])
    return inner


def lower():
    """Two storeys under the open terrace, stepping down with the slope."""
    solid(solid_mat, '8c8c84', TERRACE, FOOT, FLOOR)
    inner = parapet(TERRACE, FLOOR+1.15, FLOOR, 1.3)
    for k, bay in enumerate(bays(TERRACE)):
        cladding(bay, 0, bay.width, FOOT if k in (0, 1) else -4, FLOOR+1.1, 'c5c6bf', 2.6)
        if k == 0:                                  # valley side
            for lo, hi in ((-3.9, -1.1), (-.3, 2.2)):
                glazing(bay, 3, bay.width-8, lo, hi, .35, 1.7)
                bay.ledge(solid_mat, 'd3d4cd', 2.6, bay.width-7.2, hi, hi+.3, .7)
            for i in range(6):
                bay.ledge(solid_mat, 'c9cac3', 2.6+(bay.width-7.7)*i/5, .5, FOOT, 2.6, .8)
        elif k == 1:
            glazing(bay, 9, 6, -.3, 2.2, .3, 1.5)
    for a, b in zip(inner[:2], inner[1:3]):         # thin rail on the broad wall
        rail([a, b], FLOOR+1.15-.75)
    # Low frame in the southwest corner of the terrace.
    for x, y, w, d in ((-7, -4.2, 8, .4), (-7, -7.1, 8, .4), (-10.8, -5.6, .4, 2.6), (-3.2, -5.6, .4, 2.6)):
        solid_mat.box('c3c8c0', x, y, w, d, FLOOR, FLOOR+.7)
    solid_mat.box('5f7a72', -7, -5.6, 7.2, 2.5, FLOOR, FLOOR+.5)
    # Paving joints, benches, plain mounts and tubes for looking at the sky.
    for i in range(16):
        solid_mat.box('74756e', -1+1.4*i, -5.7, .05, 4.6, FLOOR, FLOOR+.015)
    for x in (2, 8, 14):
        solid_mat.box('7a5e45', x, -4.2, 2.2, .5, FLOOR+.4, FLOOR+.5)
        for t in (-.8, .8):
            solid_mat.box('7a7c7a', x+t, -4.2, .12, .4, FLOOR, FLOOR+.4)
    for x in (5, 11, 17):
        metal.box(DARK, x, -6.3, .16, .16, FLOOR, FLOOR+1.2)
        metal.box('c9ccca', x, -6.3, .26, .9, FLOOR+1.2, FLOOR+1.46)
    for x in (-1, 6, 13, 19):
        metal.box(DARK, x, -7.5, .1, .1, FLOOR, FLOOR+.7)
        glow.box('e4cfa0', x, -7.5, .14, .14, FLOOR+.7, FLOOR+.84)
    # Raised planting box and a small plant unit on the east terrace.
    solid_mat.box('b9bab2', 14.6, -.2, 9.2, 4.6, FLOOR, FLOOR+.9)
    solid_mat.box('4f5245', 14.6, -.2, 8.6, 4, FLOOR+.9, FLOOR+.95)
    for i in range(26):
        x, y, w = rng.uniform(10.9, 18.3), rng.uniform(-1.8, 1.4), rng.uniform(.4, .9)
        solid(solid_mat, rng.choice(('7f8672', '99a08c', '6a7360', 'b4b8aa')), circle(x, y, w, 5), FLOOR+.9, FLOOR+1.2+w)
    metal.box('e4e6e3', 16.4, 7.8, 2.6, 1.5, FLOOR+.2, FLOOR+1.7)
    metal.box(DARK, 16.4, 7.8, 1.9, .9, FLOOR+1.7, FLOOR+1.73)


def upper():
    """Long observing storey behind the terrace."""
    solid(solid_mat, 'b9bab2', STOREY, FOOT, ROOF)
    south, east, north, west = bays(STOREY)
    glazing(south, 8.6, 19.6, FLOOR+.15, FLOOR+2.9, .4)
    glazing(east, 2, 8, FLOOR+.15, FLOOR+2.9, .4)
    cladding(south, 0, 8, FOOT, ROOF)
    cladding(south, 8, south.width-8, FLOOR+2.95, ROOF)
    for bay in (north, west):
        cladding(bay, 0, bay.width, FOOT if bay is west else -1, ROOF)
    for u in (3, 8, 13, 19, 25):
        glazing(north, u, 2.7, 4.6, 6.0, .3)
    glazing(west, 2.4, 4.6, 3.6, 5.8, .4)
    for bay in (south, east, north, west):
        bay.ledge(solid_mat, 'cfd0c9', 0, bay.width, ROOF-.35, ROOF+.12, .35)
    # Doors to the terrace.
    for u in (15.2, 24.2):
        glow.box('c2ac80', -20+u, -3.1, 1.9, .14, FLOOR+.1, FLOOR+2.4)
        metal.box('59656a', -20+u, -3.14, .08, .16, FLOOR+.1, FLOOR+2.4)


def vault():
    """Barrel roof of ribbed metal over the second observing room."""
    x0, x1, y0, half, n, m = -7.4, 6.5, 6, 4.1, 14, 20
    arc = [(y0-half*cos(pi*i/n), ROOF+.5+3.3*sin(pi*i/n)) for i in range(n+1)]
    for s in (-1, 1):
        solid_mat.box('a9aca7', (x0+x1)/2, y0+s*(half-.05), x1-x0+.4, .4, ROOF, ROOF+.55)
        metal.box(STEEL, (x0+x1)/2, y0+s*(half+.3), x1-x0+3, .1, ROOF+.12, ROOF+.3)
    for (a, za), (b, zb) in zip(arc, arc[1:]):
        for i in range(m):
            u, v = x0+(x1-x0)*i/m, x0+(x1-x0)*(i+1)/m
            metal.face(('b7bfc0', 'c3cac9')[i % 2], [(u, a, za), (v, a, za), (v, b, zb), (u, b, zb)])
            if i % 4 == 0:
                w = .1
                metal.face('d3d8d6', [(u, a, za+.05), (u+w, a, za+.05), (u+w, b, zb+.05), (u, b, zb+.05)])
    for x, flip in ((x0, True), (x1, False)):
        p = [(x, y, z) for y, z in arc]
        metal.face('a4acad', p[::-1] if flip else p)
        for y in (-2, 0, 2):
            metal.box('8b9496', x, y0+y, .12, .08, ROOF+.5, ROOF+.5+3.3*(1-(y/half)**2)**.5)


def stop():
    """Upper cable car stop: turned block with a walled flat roof."""
    plan = [(31.5, -9), (46.4, -5.4), (40, 13.4), (27, 10.8)]
    top = 4
    solid(solid_mat, '8b8d84', plan, STOP_FOOT, top-.9)
    parapet(plan, top, top-.9, 1.1)
    south, east, north, west = bays(plan)
    cladding(south, 0, south.width, -3.2, top, 'bfc1ba', 2.2)
    for bay in (east, north, west):
        cladding(bay, 0, bay.width, -8, top, 'bfc1ba', 2.6)
    for bay in (east, west):
        glazing(bay, 5, 10, -1.6, 1.4, .35, 1.7)
    # Dark dock that the cabins swing into, with slab edge and steel frame.
    south.panel(solid_mat, '1c2225', 2.6, south.width-5.2, -3.1, 1.9, .05)
    south.ledge(solid_mat, 'a5a69f', 1.6, south.width-3.2, -3.7, -3.1, 2.4)
    for u in (1.9, south.width-2.2):
        south.ledge(metal, STEEL, u, .3, -3.1, 2.4, 2.3)
    south.ledge(metal, STEEL, 1.9, south.width-3.8, 2.1, 2.5, 2.3)
    glow.face('d8c9a4', [south.at(a, h, .08) for a, h in ((4, 1.3), (south.width-4, 1.3), (south.width-4, 1.45), (4, 1.45))])
    # Ropes and one plain cabin at the platform.
    o, u = south.out, south.u
    for t in (4.7, south.width-4.7):
        a = south.at(t, 1.75, 0)
        b = (a[0]+o.x*9, a[1]+o.y*9, -.6)
        for s in (-1, 1):
            q = [(a[0]+u.x*.04, a[1]+u.y*.04, a[2]), (b[0]+u.x*.04, b[1]+u.y*.04, b[2]), (b[0]+u.x*.04, b[1]+u.y*.04, b[2]+.08), (a[0]+u.x*.04, a[1]+u.y*.04, a[2]+.08)]
            metal.face('4d5458', q if s > 0 else q[::-1])
    cx, cy, _ = south.at(4.7, 0, 1.2)
    metal.box('4d5458', cx, cy, .12, .12, -.4, 1.6)
    cab = rect(cx, cy, 1.9, 2.3, .3)
    solid(metal, 'c7cbca', cab, -3, -2.15, bottom=True)
    solid(metal, '4a5b64', cab, -2.15, -.95)
    solid(metal, 'c7cbca', cab, -.95, -.5)
    # Low angled wall on the roof.
    for a, b in (((31.3, 10.6), (36.2, -.9)), ((36.2, -.9), (38.8, -.5))):
        bay = Bay(a, b)
        for q in (bay, Bay(b, a)):
            q.ledge(solid_mat, 'c4c6be', 0, q.width, top-.9, top-.1, .3)
    solid_mat.box('b9bcb5', 37.2, -2, 1.1, .8, top-.9, top-.2)


def bridge():
    """Open walkway between the terrace and the stop."""
    deck = [(22.3, -9), (31.4, -8.6), (30.6, -4.4), (21.8, -4.8)]
    solid(solid_mat, 'a7a59b', deck, FLOOR-.35, FLOOR, bottom=True)
    rail(deck[:2], FLOOR)
    rail(deck[2:], FLOOR)
    for x in (24.5, 28.5):
        metal.box(STEEL, x, -6.7, .35, .35, STOP_FOOT, FLOOR-.35)
        metal.box(STEEL, x, -6.7, .3, 4, FLOOR-.7, FLOOR-.35)


def dome(x, y, r, base, top):
    """Turning dome on a drum. Two raised shutters close the telescope slit."""
    drum = circle(x, y, r+.35, 36)
    for i, bay in enumerate(bays(drum)):
        solid_mat.face('cfd1cd' if i % 2 else 'd9dad6', [(*p, h) for p, h in
                       ((drum[i], base), (drum[(i+1) % 36], base), (drum[(i+1) % 36], top), (drum[i], top))])
        if i % 3 == 0 and base < ROOF:
            bay.panel(glow if i % 2 else metal, '536a75', .15, bay.width-.3, 1.0, 3.0, .04)
    ring = circle(x, y, r+.6, 36)
    solid(metal, 'b3b8b9', ring, top-.5, top, bottom=True)
    rows = 9
    line = [(r*cos(t), top+.25+r*sin(t)) for t in (pi/2*i/rows for i in range(rows+1))]
    solid(metal, '777f83', circle(x, y, r-.05, 36), top, top+.3)
    n = 36
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        tone = ('e3e4e1', 'd6d8d6')[i % 2]
        for (r0, z0), (r1, z1) in zip(line, line[1:]):
            quad = [(x+r0*cos(a), y+r0*sin(a), z0), (x+r0*cos(b), y+r0*sin(b), z0),
                    (x+r1*cos(b), y+r1*sin(b), z1), (x+r1*cos(a), y+r1*sin(a), z1)]
            metal.face(tone, quad if r1 > .01 else quad[:3])
    # Slit running from the south horizon over the crown.
    arc = [(-(r+.12)*cos(t), top+.3+(r+.12)*sin(t)) for t in (pi*(i/14)*.62 for i in range(15))]
    half = .24*r
    for (y0, z0), (y1, z1) in zip(arc, arc[1:]):
        for lo, hi, color in ((-half, -.05, 'c4c8c8'), (-.05, .05, '4b5256'), (.05, half, 'c4c8c8')):
            metal.face(color, [(x+lo, y+y0, z0), (x+hi, y+y0, z0), (x+hi, y+y1, z1), (x+lo, y+y1, z1)])
        k = (r-.3)/(r+.12)
        for s in (-1, 1):
            c = top+.3
            side = [(x+s*half, y+y0, z0), (x+s*half, y+y0*k, c+(z0-c)*k),
                    (x+s*half, y+y1*k, c+(z1-c)*k), (x+s*half, y+y1, z1)]
            metal.face('9da4a6', side[::-1] if s > 0 else side)
            metal.face('9da4a6', side if s > 0 else side[::-1])
    return top+.25+r


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    solid_mat = Finish('Panels, concrete and timber', .75, .02)
    metal = Finish('Dome, rails and glazing', .4, .35)
    glow = Finish('Room and terrace glow', .35, .1, (.7, .52, .3))
    lower()
    upper()
    vault()
    print('top', dome(-14.5, 6, 4.4, ROOF, 7.9))
    stop()
    bridge()
    for material in (solid_mat, metal, glow):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_texcoords=False, export_animations=False,
                              export_vertex_color='MATERIAL')
