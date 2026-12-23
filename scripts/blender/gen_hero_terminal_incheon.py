"""Incheon Bus Terminal and the department store block on the same site.

Metres, terminal on the south (-Y), store in the middle, annex to the
northwest. Height 0 is the bus yard. The ground climbs to about +8 along the
annex, so walls run deep. Plans follow open map data. Heights, facade
pattern, bus bays, doors, plant and lighting are estimates. No shop signs.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/terminal-incheon.glb'
BASE, STORE, ANNEX, HALL = -9, 36, 30.5, 14
STONE, SAND, JOINT, DARK, PALE = 'cfcac0', 'b9ab98', '8f897f', '323f46', 'dcdcd7'
TINTS = ['4d6470', '587280', '435b67', '65808c']
rng = Random(1997)


def box_plan(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def rounded(x0, x1, y0, y1, r, n=5):
    out = []
    for cx, cy, a in [(x1-r, y0+r, -pi/2), (x1-r, y1-r, 0), (x0+r, y1-r, pi/2), (x0+r, y0+r, pi)]:
        out += [(cx+r*cos(a+i*pi/2/n), cy+r*sin(a+i*pi/2/n)) for i in range(n+1)]
    return out


def edges(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def pane(bay, x, w, lo, hi, lit=.2, depth=.06, color=None):
    m = glow if rng.random() < lit else glass
    c = color or rng.choice(TINTS)
    m.face([c, c, DARK, DARK], [bay.at(a, h, depth) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])


def curtain(bay, x, w, lo, hi, step=4.4, module=1.6, lit=.3, depth=.1):
    """Glass wall with real mullions and floor bands."""
    nx, nz = max(1, round(w/module)), max(1, round((hi-lo)/step))
    for i in range(nx):
        for k in range(nz):
            pane(bay, x+i*w/nx, w/nx, lo+k*(hi-lo)/nz, lo+(k+1)*(hi-lo)/nz, lit, depth)
    for i in range(nx+1):
        u = x+min(max(i*w/nx-.05, 0), w-.1)
        bay.ledge(stone, 'b7bcbc', u, .1, lo, hi, depth+.18)
    for k in range(nz+1):
        z = lo+k*(hi-lo)/nz
        bay.panel(stone, 'a9afb0', x, w, z-.18, z+.18, depth+.1)


def panels(bay, lo, hi, color, course=2.25, module=4.5):
    n, w = round((hi-lo)/course), bay.width
    for i in range(n):
        d = rng.choice((-6, -2, 2, 5))
        shade = bytes(max(0, min(255, v+d)) for v in bytes.fromhex(color)).hex()
        z = lo+i*(hi-lo)/n
        bay.panel(stone, shade, 0, w, z+.06, z+(hi-lo)/n, .03)
        bay.panel(stone, JOINT, 0, w, z, z+.06, .03)
    m = max(1, round(w/module))
    for i in range(1, m):
        bay.panel(stone, JOINT, i*w/m-.03, .06, lo, hi, .045)


def parapet(plan, z, h=1.1, color=PALE):
    """Coping with an inner face, drawn along a counterclockwise plan."""
    for bay in edges(plan):
        w = bay.width
        bay.ledge(stone, color, -.2, w+.4, z-.5, z+h, .4)
        q = [bay.at(w, z, -.25), bay.at(0, z, -.25), bay.at(0, z+h, -.25), bay.at(w, z+h, -.25)]
        stone.face(JOINT, q)
        stone.face(color, [bay.at(0, z+h, 0), bay.at(w, z+h, 0), bay.at(w, z+h, -.25), bay.at(0, z+h, -.25)])


def store():
    plan = box_plan(-42, 66, -28, 38)
    solid(stone, '888a87', plan, BASE, STORE)
    s, e, n, w = edges(plan)
    for bay in (s, e, n, w):
        panels(bay, 9.5, STORE-3.2, STONE)
        bay.panel(stone, SAND, 0, bay.width, BASE, 9.5, .02)
        # Dark recessed top storey with a light line under the coping.
        bay.panel(glass, DARK, 1, bay.width-2, STORE-3.2, STORE-.9, .05)
        bay.panel(glow, 'e9dcb8', 1, bay.width-2, STORE-.85, STORE-.6, .06)
    # Tall slots break the closed sales floors into broad bays.
    for bay, slots in [(s, (24, 50, 76)), (e, (22, 40, 56)), (w, (12, 26, 40)), (n, (62, 80, 96))]:
        for u in slots:
            bay.ledge(stone, SAND, u-1.6, .5, 11.5, STORE-3.2, .75)
            bay.ledge(stone, SAND, u+2.7, .5, 11.5, STORE-3.2, .75)
            curtain(bay, u-1.1, 3.8, 14, STORE-3.6, 4.6, 1.9, .35, .08)
    # Glazed corner halls, on the west toward the station and on the east.
    for bay, x, floor in [(w, 50, 5), (s, 0, 13), (e, 0, .2), (s, 94.6, 13)]:
        span = 16 if bay is w else 13.4
        curtain(bay, x, span, floor+(4.6 if bay is not s else 0), STORE-3.4, 4.5, 2, .4, .16)
        if bay is s:
            continue
        bay.ledge(stone, PALE, x-.5, span+1, floor+4.1, floor+4.8, 5.5)
        bay.panel(glow, 'ecdcb4', x+.4, span-.8, floor+3.85, floor+4.05, .2)
        for i in range(6):
            u = x+.6+i*(span-1.2)/6
            pane(bay, u+.06, (span-1.2)/6-.12, floor, floor+3.7, .8, .14, 'b49c74')
            bay.ledge(stone, 'a4a9a9', u-.06, .12, floor, floor+4.1, .3)
        if bay is w:
            bay.ledge(stone, 'a9a59b', x-1, span+1, BASE, floor-.02, 6)
    # Street-level show windows on the east, where the ground rises northward.
    for i in range(8):
        u = 16.5+i*5.9
        pane(e, u, 5, 4.6, 8.4, .6, .06, 'a2937a')
        e.ledge(stone, 'a9a398', u-.5, .5, BASE, 9.2, .5)
    e.ledge(stone, PALE, 15.5, 49, 8.9, 9.5, 1.8)
    for i in range(6):
        u = 2.4+i*7.6
        pane(w, u, 6, 5.6, 8.6, .5, .06, 'a2937a')
    w.ledge(stone, PALE, 1, 48, 8.9, 9.5, 1.8)
    parapet(plan, STORE)
    # Leisure floors, cooling towers and lift heads on the roof.
    hall = rect(18, 12, 46, 30)
    solid(stone, 'a4a8a7', hall, STORE, STORE+5.4)
    for bay in edges(hall):
        for k in range(8):
            bay.ledge(stone, 'c2c6c5', 0, bay.width, STORE+.5+k*.62, STORE+.72+k*.62, .14)
    for i in range(6):
        x = -34+8*i
        stone.box('99a2a3', x, -18, 5.6, 5, STORE, STORE+3)
        stone.face('3b464b', [(x+1.9*cos(k*pi/4), -18+1.9*sin(k*pi/4), STORE+3.05) for k in range(8)])
    for x, y in [(-30, 26), (-16, 26), (54, -16), (54, 22)]:
        stone.box(SAND, x, y, 7, 6, STORE, STORE+4)
        stone.box(PALE, x, y, 7.6, 6.6, STORE+4, STORE+4.3)


def annex():
    plan = box_plan(-75.6, 8, 38, 88)
    solid(stone, '888a87', plan, BASE, ANNEX)
    s, e, n, w = edges(plan)
    s.panel(stone, SAND, 0, 34, BASE, 8, .1)
    for bay in (e, n, w):
        L = bay.width
        bay.panel(stone, SAND, 0, L, BASE, 13.4, .02)
        # Sales floor windows, then three open parking decks behind fins.
        k = int((L-6)/6.4)
        for i in range(k):
            u = 3+i*(L-6)/k
            pane(bay, u+.4, (L-6)/k-.8, 9.6, 12.6, .55, .06, '8f8a7a')
        bay.ledge(stone, PALE, 0, L, 13.2, 13.9, 1.6)
        for f in range(4):
            z = 14+f*4
            bay.panel(stone, '3a4246', 1, L-2, z+1.35, z+3.6, .03)
            bay.ledge(stone, STONE, 0, L, z, z+1.35, .35)
            if f < 3:
                bay.panel(glow, 'b9b59f', 2, L-4, z+3.2, z+3.35, .05)
        m = round(L/2.6)
        for i in range(m+1):
            bay.ledge(stone, 'e0ded6' if i % 4 else SAND, min(i*L/m, L-.3), .3, 13.9, ANNEX-.4, .8)
        for u in (0, L-7):
            bay.ledge(stone, STONE, u, 7, 8, ANNEX, .9)
            curtain(bay, u+2.4, 2.2, 14, ANNEX-2, 4, 1.1, .5, .95)
    stone.box(STONE, -58.8, 37.9, 33.4, .3, 8, ANNEX)      # wall beside the store
    parapet(plan, ANNEX)
    # Ramp drum to the parking roof and light poles.
    drum = [(-62+9*cos(i*pi/10), 75+9*sin(i*pi/10)) for i in range(20)]
    solid(stone, 'b3aea4', drum, ANNEX, ANNEX+4.2)
    for bay in edges(drum):
        bay.panel(stone, '49545a', 0, bay.width, ANNEX+1.7, ANNEX+3.3, .03)
    for x in (-46, -26, -8):
        for y in (50, 74):
            stone.box('a5acad', x, y, .18, .18, ANNEX, ANNEX+5)
            glow.box('efe6c8', x, y, 1.6, .4, ANNEX+4.9, ANNEX+5.1)
    for i in range(5):
        stone.face('d9d9d0', [(*p, ANNEX+.02) for p in rect(-44+9*i, 62, .14, 34)])


def terminal():
    # Link under the store wall, then the rounded passenger hall.
    solid(stone, '8a8c88', box_plan(3, 58, -46, -28), BASE, 11.6)
    for bay in (edges(box_plan(3, 58, -46, -28))[k] for k in (1, 3)):
        curtain(bay, 1, 12, .1, 10.8, 5, 2, .5)
    plan = rounded(-6, 61.5, -86.5, -42, 7)
    solid(stone, '8a8c88', plan, BASE, HALL)
    for bay in edges(plan):
        L = bay.width
        if L < .1:
            continue
        n = max(1, round(L/4.4))
        for i in range(n):
            u, d = i*L/n, L/n
            pane(bay, u, d, .1, 3.4, .7, .08, 'b09a74')
            pane(bay, u, d, 3.4, 4.8, .3, .08)
            bay.panel(stone, 'aab0b0', u+d/2-.04, .08, .1, 4.8, .12)
            pane(bay, u, d, 6.9, 9.7, .25, .08)
            bay.ledge(stone, PALE, u, .45 if n > 1 else .2, .1, HALL-1.6, .6)
        bay.panel(stone, 'aab0b0', 0, L, 3.35, 3.47, .13)
        bay.panel(stone, SAND, 0, L, BASE, .1, .1)
        bay.ledge(stone, PALE, 0, L, 4.8, 6.6, .45)
        bay.ledge(stone, STONE, 0, L, 9.9, 12, .45)
        bay.panel(glow, 'e9dcb8', 0, L, 6.62, 6.76, .3)
    parapet(plan, HALL, .9)
    # Long roof light over the waiting hall.
    for i in range(9):
        x = 5+5.3*i
        for s in (-1, 1):
            q = [(x, -64.2+5.5*s, HALL+.4), (x+5.1, -64.2+5.5*s, HALL+.4), (x+5.1, -64.2, HALL+3), (x, -64.2, HALL+3)]
            glass.face(['5c7884', '5c7884', '8aa3ad', '8aa3ad'], q if s < 0 else q[::-1])
    for x, s in ((5, -1), (52.5, 1)):
        q = [(x, -69.7, HALL), (x, -58.7, HALL), (x, -64.2, HALL+3)]
        stone.face(PALE, q if s > 0 else q[::-1])
    stone.box(PALE, 28.75, -64.2, 48, .4, HALL+2.9, HALL+3.15)
    for x, y in [(2, -52), (12, -50), (44, -50), (54, -78), (4, -78)]:
        stone.box('a0a8a9', x, y, 4.4, 3.4, HALL, HALL+2)
    # Bus bays on the south and east: platform, sawtooth kerb, long canopy.
    for ax, length, place in [(28, 52, 's'), (-64, 34, 'e')]:
        def spot(a, d):
            return (ax+a, -86.5-d) if place == 's' else (61.5+d, ax+a)
        def slab(mat, c, a, d, w, t, lo, hi):
            x, y = spot(a, d)
            mat.box(c, x, y, *((w, t) if place == 's' else (t, w)), lo, hi)
        slab(stone, 'aaa79e', 0, 2.2, length, 4.4, BASE, .16)
        slab(stone, 'e2e3df', 0, 5.2, length+2, 10.4, 5.1, 5.55)
        slab(stone, '9aa3a5', 0, 10.35, length+2.2, .35, 4.85, 5.75)
        slots = round(length/4.3)
        for i in range(slots+1):
            a = -length/2+i*length/slots
            if i % 2 == 0:
                slab(stone, 'c0c5c4', min(max(a, -length/2+.4), length/2-.4), 3.7, .36, .36, 0, 5.1)
            slab(stone, '8d9698', a, 5.2, .16, 10.2, 4.8, 5.12)
            if i < slots:
                m = a+length/slots/2
                slab(glow, 'efe3c0', m, 3, 2.4, .22, 4.98, 5.09)
                slab(glow, 'c8d2c4', m, 4.3, 1.3, .16, 3.5, 4)          # blank bay number
                slab(stone, '6f787b', m, 4.3, .06, .06, 4, 5.1)
                slab(stone, 'd3b34a', m, 4.3, 3.6, .2, .16, .19)
                slab(stone, '59646a', m, 1, 1.9, .5, .55, .65)          # bench
                slab(stone, '59646a', m, 1, 1.5, .1, .16, .55)
                slab(stone, 'e4e5e0', a, 9.6, .14, 9, BASE, .02)
    # Passenger entrance on the west.
    west = Bay((-6, -55), (-6, -73))
    west.ledge(stone, PALE, 0, 18, 4.1, 4.75, 6)
    west.panel(glow, 'ecdcb4', .5, 17, 3.86, 4.08, .2)
    for u in (1, 8.8, 16.6):
        x, y, _ = west.at(u, 0, 5.3)
        stone.box('c0c5c4', x, y, .4, .4, BASE, 4.1)
    for i in range(4):
        u = 3.4+i*3
        west.ledge(stone, '4a5558', u-.1, 2.6, .1, 2.9, .5)
        for k in (0, 1):
            west.panel(glow, 'c7af84', u+.08+k*1.16, 1.06, .15, 2.7, .53)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Stone panels and concrete', .76, .04)
    glass = Finish('Hall and shop glazing', .28, .25)
    glow = Finish('Hall, bay and shop glow', .4, .05, (.76, .6, .36))
    store()
    annex()
    terminal()
    for mat in (stone, glass, glow):
        mat.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
