"""Songam observatory on the ridge above Songam Space Center, Yangju.

Run node scripts/regional-landmarks/build-bespoke.mjs astro-yangju-songam.
Metres, +X east, Blender -Y toward the valley. The 40.5 by 19.5 m outline is
from map data. Reports name a main dome with a 600 mm telescope, a second
observing room, an open terrace and the upper cable car stop. How these sit
in the building, all heights and the facades are estimates.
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
W, D, FOOT, DECK, ROOF = 40.4, 19.4, -10, 0, 4.5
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


def lower():
    """Entrance storey cut into the slope, with the cable car stop at the west."""
    plan = rect(0, 0, W, D)
    south, east, north, west = bays(plan)
    solid(solid_mat, '7d7b75', plan, FOOT, -5.4)
    solid(solid_mat, GREY, plan, -5.4, DECK-.02)
    for bay in (east, west):
        cladding(bay, 0, bay.width, -5.3, -.5, 'b8bab6', 2.2)
        glazing(bay, 2.5, 5.4, -3.6, -1.2, .4)
    # Dock in the west part, a dark bay the cabins swing into.
    south.panel(solid_mat, '20262a', 1.2, 10.6, -5.2, -.6, .02)
    glazing(south, 13, 26.4, -5.1, -.9, .45)
    for i in range(6):
        south.ledge(solid_mat, WHITE, 12.6+5.4*i, .5, FOOT, DECK, .34)
    south.ledge(solid_mat, WHITE, 0, W, -.62, DECK, .5)
    south.ledge(solid_mat, 'c4c5c0', 0, W, -5.7, -5.3, 1.6)
    # Main doors, a slim canopy and steps down the slope.
    x = 6.0
    for i in range(4):
        metal.box('9fa8ab', x-2.1+1.4*i, -D/2-.18, .07, .1, -5.2, -2.6)
    solid_mat.box(WHITE, x, -D/2-1.9, 8, 3.4, -2.45, -2.15)
    glow.box('d8c9a4', x, -D/2-1.9, 6.6, .16, -2.5, -2.44)
    for s in (-1, 1):
        metal.box(STEEL, x+3.6*s, -D/2-3.3, .16, .16, -9, -2.45)
    solid_mat.box('9b988f', x, -D/2-2.6, 9, 3.2, -9, -5.35)
    for i in range(13):
        solid_mat.box('aaa69c', x, -D/2-4.35-.3*i, 6, .3, -13, -5.5-.18*i)


def cable_car():
    x = -14
    for s in (-1, 1):
        metal.box(STEEL, x+4.2*s, -D/2-2.3, .3, 4.6, -1.15, -.75)
        metal.box(STEEL, x+4.2*s, -D/2-4.4, .3, .3, -11, -1.1)
        # Support ropes sag gently toward the valley.
        metal.box('4d5458', x+1.7*s, -D/2-3, .06, 6.5, -1.5, -1.44)
    metal.box(STEEL, x, -D/2-4.4, 8.7, .3, -1.15, -.75)
    solid_mat.box('9b988f', x, -D/2-1.4, 9.4, 2.8, FOOT, -5.3)
    # One plain cabin at the platform.
    cx, cy = x+1.7, -D/2-2.6
    metal.box('4d5458', cx, cy, .12, .12, -2.4, -1.46)
    plan = rect(cx, cy, 1.9, 2.5, .3)
    solid(metal, 'c7cbca', plan, -5.0, -4.15, bottom=True)
    solid(metal, '4a5b64', plan, -4.15, -2.95)
    solid(metal, 'c7cbca', plan, -2.95, -2.5)


def upper():
    plan = rect(0, 4.9, W-.6, 9.4)
    south, east, north, west = bays(plan)
    solid(solid_mat, GREY, plan, DECK, ROOF)
    glazing(south, 2, 23.5, .15, 3.3, .35)
    cladding(south, 0, W-.6, 3.35, ROOF)
    for bay in (east, north, west):
        cladding(bay, 0, bay.width, .1, ROOF)
    for u in (4, 10, 16, 28, 34):
        glazing(north, u, 2.7, 1.3, 2.9, .3)
    glazing(west, 2.4, 4.6, 1.0, 3.2, .4)
    glazing(east, 2.4, 4.6, 1.0, 3.2, .4)
    for bay in bays(plan):
        bay.ledge(solid_mat, 'e2e2dd', 0, bay.width, ROOF, ROOF+.45, .22)
    south.ledge(solid_mat, 'e2e2dd', 0, 26.5, 3.4, 3.6, 1.5)
    # Timber terrace over the entrance storey.
    for i in range(34):
        x = -W/2+(i+.5)*W/34
        solid_mat.box(rng.choice(('8d6f52', '957758', '84684c')), x, -4.8, W/34-.03, 9.5, DECK-.02, DECK+.06)
    e = D/2-.12
    rail([(-W/2+.12, -2.2), (-W/2+.12, -e), (W/2-.12, -e), (W/2-.12, -2.2)], DECK+.06)
    for x in (-15, -9, -3, 3):
        solid_mat.box('7a5e45', x, -3.2, 2.2, .5, .46, .56)
        for s in (-.8, .8):
            solid_mat.box('7a7c7a', x+s, -3.2, .12, .4, .06, .46)
    for x in (-17, -7, 1):
        # Plain mounts and tubes for looking at the sky from the terrace.
        metal.box(DARK, x, -7.4, .16, .16, .06, 1.2)
        metal.box('c9ccca', x, -7.4, .26, .9, 1.2, 1.46)
    for x in (-18, -10, -2, 6, 18):
        metal.box(DARK, x, -9.2, .1, .1, .06, .7)
        glow.box('e4cfa0', x, -9.2, .14, .14, .7, .84)


def dome(x, y, r, base, top):
    """Turning dome on a drum. Two raised shutters close the telescope slit."""
    drum = circle(x, y, r+.35, 36)
    for i, bay in enumerate(bays(drum)):
        solid_mat.face('cfd1cd' if i % 2 else 'd9dad6', [(*p, h) for p, h in
                       ((drum[i], base), (drum[(i+1) % 36], base), (drum[(i+1) % 36], top), (drum[i], top))])
        if i % 3 == 0 and base == DECK:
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


def second_room():
    """Observing room under a roof that rolls west on two rails."""
    plan = rect(-10, 5, 9.5, 7)
    for bay in bays(plan):
        cladding(bay, 0, bay.width, ROOF, ROOF+2.3, 'c3c6c3', 1.6)
    for s in (-1, 1):
        metal.box(STEEL, -13.4, 5+3.3*s, 13, .18, ROOF+2.3, ROOF+2.46)
        for x in (-19.2, -17):
            metal.box(STEEL, x, 5+3.3*s, .16, .16, ROOF, ROOF+2.3)
    y0, y1, x0, x1 = 1.3, 8.7, -15.1, -5.1
    lo, mid = ROOF+2.5, ROOF+3.6
    section = [(y0, lo), (y0, lo+.5), (3.2, mid), (6.8, mid), (y1, lo+.5), (y1, lo)]
    n = 12
    for (a, za), (b, zb) in zip(section, section[1:]):
        for i in range(n):
            u, v = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n-.03
            metal.face(('d9dbd8', 'cdd0ce')[i % 2], [(v, a, za), (v, b, zb), (u, b, zb), (u, a, za)][::-1])
    metal.face('bfc3c2', [(x1, *p) for p in section[::-1]])
    metal.face('bfc3c2', [(x0, *p) for p in section])


def roof_plant():
    for x in (-1.5, 1.5):
        metal.box('8f9698', x, 6.5, 2.2, 1.6, ROOF+.05, ROOF+1.3)
        for i in range(4):
            metal.box(DARK, x, 5.68, 1.9, .04, ROOF+.25+.25*i, ROOF+.35+.25*i)
    metal.box(STEEL, -2, 8.6, .09, .09, ROOF, ROOF+5.2)
    metal.box(STEEL, -2, 8.6, .9, .05, ROOF+4.4, ROOF+4.46)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    solid_mat = Finish('Panels, concrete and timber', .75, .02)
    metal = Finish('Dome, rails and glazing', .4, .35)
    glow = Finish('Room and terrace glow', .35, .1, (.7, .52, .3))
    lower()
    cable_car()
    upper()
    print('top', dome(12.2, 3.2, 5.2, DECK, 6.9))
    second_room()
    roof_plant()
    for material in (solid_mat, metal, glow):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_texcoords=False, export_animations=False,
                              export_vertex_color='MATERIAL')
