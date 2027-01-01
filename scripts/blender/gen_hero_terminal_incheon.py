"""Incheon Bus Terminal and the department store block on the same site.

Metres, terminal on the south (-Y), store in the middle, annex to the
northwest. Height 0 is the bus yard. The ground climbs to about +8 along the
annex, so walls run deep. Plans follow open map data, roofs and the bus
canopy follow satellite pictures. Heights, facade pattern, doors and lighting
are estimates. No shop signs.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/terminal-incheon.glb'
BASE, STORE, ANNEX, HALL = -9, 36, 30.5, 16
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


def lines(z, x0, x1, y0, y1, step, color='dcd8cc'):
    """Painted stall lines, one every step metres along the longer way of the row."""
    along = x1-x0 > y1-y0
    for i in range(int(((x1-x0) if along else (y1-y0))/step)+1):
        q = box_plan(x0+i*step, x0+i*step+.16, y0, y1) if along else box_plan(x0, x1, y0+i*step, y0+i*step+.16)
        stone.face(color, [(*p, z) for p in q])


def deck(color, plan, z):
    stone.face(color, [(*p, z) for p in plan])


def screen(bay, lo, hi, dark):
    """Blue grey street wall of thin panels around one dark glass field."""
    w = bay.width
    panels(bay, lo, hi, '929da6', 2.6, 3)
    curtain(bay, dark, w-2*dark, lo+3, hi-3, 3.6, 3.2, .12, .1)


def store():
    plan = [(-38, -28), (3, -28), (3, -50), (57, -50), (57, 34), (-38, 34)]
    solid(stone, 'a8a296', plan, BASE, STORE)
    yard, side, south, east, north, west = edges(plan)
    for bay, lo, slots in [(yard, 9.5, (8, 28)), (side, HALL, ()), (south, HALL, (12, 38)), (east, 14, (12, 40, 68)), (north, 9.5, (62, 80))]:
        w = bay.width
        panels(bay, lo, STORE-3.2, STONE)
        if lo == 9.5:
            bay.panel(stone, SAND, 0, w, BASE, lo, .02)
        # Dark top storey with a light line under the coping.
        bay.panel(glass, DARK, 1, w-2, STORE-3.2, STORE-.9, .05)
        bay.panel(glow, 'e9dcb8', 1, w-2, STORE-.85, STORE-.6, .06)
        for u in slots:
            bay.ledge(stone, SAND, u-1.6, .5, lo+2, STORE-3.2, .75)
            bay.ledge(stone, SAND, u+2.7, .5, lo+2, STORE-3.2, .75)
            curtain(bay, u-1.1, 3.8, lo+3, STORE-3.6, 4.6, 1.9, .35, .08)
    west.panel(stone, SAND, 0, 62, BASE, 9.5, .02)
    screen(west, 9.5, STORE, 15)
    # Main doors in the west corner under a deep canopy, shop windows beside.
    west.ledge(stone, PALE, 41, 18, 8.6, 9.4, 5)
    west.panel(glow, 'ecdcb4', 42, 16, 8.35, 8.55, .2)
    west.ledge(stone, 'a9a59b', 41, 18, BASE, 5, 5.4)
    for i in range(6):
        pane(west, 42+i*2.7, 2.5, 5, 8.3, .8, .14, 'b49c74')
        pane(west, 1.4+i*6.5, 5.4, 5.6, 8.6, .5, .06, 'a2937a')
    west.ledge(stone, PALE, 1, 39, 8.9, 9.5, 1.8)
    parapet(plan, STORE)
    roof()

    # Lower shop wing with a terrace along the east street.
    wing = box_plan(57, 65, -28, 34)
    solid(stone, 'a8957c', wing, BASE, 14)
    s, e, n, _ = edges(wing)
    for bay in (s, e, n):
        w = bay.width
        bay.panel(stone, STONE, 0, w, 9.6, 13.4, .03)
        bay.panel(stone, SAND, 0, w, BASE, 4.4, .03)
        k = max(1, round(w/6))
        for i in range(k):
            pane(bay, i*w/k+.4, w/k-.8, 4.6, 8.6, .55, .06, 'a2937a')
            bay.ledge(stone, 'a9a398', i*w/k-.2, .4, BASE, 9.6, .5)
        bay.ledge(stone, PALE, 0, w, 8.9, 9.6, 1.5)
    parapet(wing, 14, .9)


def roof():
    z = STORE+.03
    # Sales hall with a ribbed grey roof inside a pale rim.
    hall = box_plan(-37.4, -8, -24, 5)
    solid(stone, '7f817f', hall, STORE, STORE+3)
    for bay in edges(hall):
        bay.panel(stone, 'c3c0b6', 0, bay.width, STORE, STORE+3, .02)
    for i in range(17):
        stone.box('8d8f8c', -36+1.68*i, -9.5, .5, 27, STORE+3, STORE+3.2)
    parapet(hall, STORE+3, .6)
    # Brown terrace with a tan court, a green court and the lift rooms.
    deck('7c6a5a', box_plan(-37.76, 7.6, -27.76, 33.76), z)
    deck('b08c66', box_plan(-7, 6, -6, 20), z+.03)
    deck('5f7566', box_plan(-7, 4, -22, -7), z+.03)
    stone.box('6b5140', 2.4, -3, 2.4, 2.4, STORE, STORE+.7)
    stone.box('62704a', 2.4, -3, 1.7, 1.7, STORE+.7, STORE+1.3)
    for x, y, w, d, h in [(-32, 28, 9, 8, 3), (-30, 12, 13, 5, 2), (-20, 28, 4, 3, 1.8), (-20, 21, 4, 3, 1.8), (-12, 27, 3, 9, 3.6)]:
        stone.box('a9b0b2', x, y, w, d, STORE, STORE+h)
    # Rooftop car park, stalls around a long blue barrel roof light.
    deck('99948a', box_plan(7.6, 56.76, -49.76, 33.76), z)
    for row in [(8.6, 13, -46, 24), (19.6, 24, -20, 12), (42.4, 46.8, -20, 12), (52, 56.4, -46, 24),
                (19, 47, -34.5, -30), (19, 47, -40.5, -36), (10, 54, -49.4, -45)]:
        lines(z+.02, *row, 2.5)
    for x, y in [(16.3, -8), (49.4, -8), (33, 24)]:
        deck('c2a968', box_plan(x-1.6, x+1.6, y-1.4, y+1.4), z+.03)
    stone.box(PALE, 7.7, -8, .5, 83, STORE, STORE+1.1)
    arc = [(33.2-7.8*cos(k*pi/8), STORE+.8+3.6*sin(k*pi/8)) for k in range(9)]
    for i in range(9):
        y0, y1 = -22+3.8*i, -22+3.8*(i+1)
        for k, ((xa, za), (xb, zb)) in enumerate(zip(arc, arc[1:])):
            c = ('38607c', '416d8a', '33586f')[(i+k) % 3]
            glass.face(c, [(xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za)])
        for (xa, za), (xb, zb) in zip(arc, arc[1:]):
            stone.face('6f8ea3', [(xa, y0-.1, za+.06), (xb, y0-.1, zb+.06), (xb, y0+.1, zb+.06), (xa, y0+.1, za+.06)])
    glass.face('4a7088', [(x, -22, h) for x, h in arc][::-1])
    glass.face('4a7088', [(x, 12.2, h) for x, h in arc])
    for y in (-22.2, 12.4):
        stone.box('b9b6ac', 33.2, y, 16.2, .4, STORE, STORE+.9)
    for x in (25.2, 41.2):
        stone.box('b9b6ac', x, -4.9, .4, 34.6, STORE, STORE+.9)
    # Lift lobbies and ramp heads against the north rim.
    for x, y, w, d in [(-1, 30, 12, 6), (19, 31.5, 20, 4), (42, 32, 16, 3.4)]:
        rim = rect(x, y, w, d)
        solid(stone, 'a39a88', rim, STORE, STORE+3.4)
        parapet(rim, STORE+3.4, .5)


def drum(x, y, r, lo, hi, color='c9c5b9'):
    """Round stair tower with a rim and a sunken brown roof."""
    out = [(x+r*cos(i*pi/8), y+r*sin(i*pi/8)) for i in range(16)]
    inn = [(x+(r-.7)*cos(i*pi/8), y+(r-.7)*sin(i*pi/8)) for i in range(16)]
    for i in range(16):
        j = (i+1) % 16
        stone.face(color, [(*out[i], lo), (*out[j], lo), (*out[j], hi), (*out[i], hi)])
        stone.face(PALE, [(*out[i], hi), (*out[j], hi), (*inn[j], hi), (*inn[i], hi)])
        stone.face(JOINT, [(*inn[j], hi-1), (*inn[i], hi-1), (*inn[i], hi), (*inn[j], hi)])
    stone.face('8b7a64', [(*p, hi-1) for p in inn])


def annex():
    plan = box_plan(-74, 11, 34.2, 72)
    solid(stone, '7d7f7c', plan, BASE, ANNEX)
    s, e, n, w = edges(plan)
    s.panel(stone, SAND, 0, 36, BASE, 8, .1)
    s.panel(stone, STONE, 0, 36, 8, ANNEX, .1)
    for bay in (e, n):
        L = bay.width
        bay.panel(stone, SAND, 0, L, BASE, 13.4, .02)
        k = int((L-6)/6.4)
        for i in range(k):
            pane(bay, 3+i*(L-6)/k+.4, (L-6)/k-.8, 9.6, 12.6, .55, .06, '8f8a7a')
        bay.ledge(stone, PALE, 0, L, 13.2, 13.9, 1.6)
        for f in range(4):
            z = 14+f*4
            bay.panel(stone, '3a4246', 1, L-2, z+1.35, z+3.6, .03)
            bay.ledge(stone, STONE, 0, L, z, z+1.35, .35)
        m = round(L/3.4)
        for i in range(m+1):
            bay.ledge(stone, 'e0ded6' if i % 4 else SAND, min(i*L/m, L-.3), .3, 13.9, ANNEX-.4, .8)
    w.panel(stone, SAND, 0, w.width, BASE, 8, .02)
    screen(w, 8, ANNEX, 9)
    for i in range(6):
        pane(w, 1.5+i*6, 5, 3.4, 7.4, .6, .06, 'a2937a')
    w.ledge(stone, PALE, 0, w.width, 7.5, 8.1, 2)
    parapet(plan, ANNEX)
    for x, y in [(-68, 67), (6, 67), (-68, 39.5)]:
        drum(x, y, 4.3, ANNEX, ANNEX+3.4)
    # Roof sheets, plant lane and the east terrace.
    z = ANNEX+.03
    for i in range(7):
        x = -62+7.2*i
        stone.box(('66736f', '71807b', '5e6b69')[i % 3], x+3.6, 60, 7, 13.4, ANNEX, ANNEX+1.5)
        stone.box('a4aaa6', x+3.6, 56.2, 7, .3, ANNEX+1.5, ANNEX+1.8)
    stone.box('d5d3cb', -34, 45.2, 39, 11.4, ANNEX, ANNEX+2)
    stone.box('d5d3cb', -20, 60, 6, 10, ANNEX, ANNEX+2.4)
    stone.box('5d7488', -30, 37, 42, 4.2, ANNEX, ANNEX+1.2)
    deck('6d7375', box_plan(-10.5, 2.4, 36, 71), z)
    for i in range(6):
        stone.box('a9b0b2', -7, 40+5.4*i, 4.4, 3.4, ANNEX, ANNEX+2.2)
        stone.face('3b464b', [(-7+1.4*cos(k*pi/4), 40+5.4*i+1.4*sin(k*pi/4), ANNEX+2.23) for k in range(8)])
        stone.box('8b9293', -2, 40+5.4*i, 5, .5, ANNEX+1.6, ANNEX+2)
    deck('9a8a72', box_plan(3, 10.6, 35, 62), z)
    stone.box(PALE, 2.7, 53, .5, 37, ANNEX, ANNEX+1.3)
    deck('8a7b66', box_plan(-73.6, -63.6, 44, 62), z)


def terminal():
    plan = rounded(-6, 61.5, -90, -50.2, 7)
    solid(stone, '7a6552', plan, BASE, HALL)
    for bay in edges(plan):
        L = bay.width
        if L < .1 or bay.at(L/2, 0, 0)[1] > -50.4:
            continue
        n = max(1, round(L/4.4))
        for i in range(n):
            u, d = i*L/n, L/n
            pane(bay, u, d, .1, 3.4, .7, .08, 'b09a74')
            pane(bay, u, d, 3.4, 4.8, .3, .08)
            bay.panel(stone, 'aab0b0', u+d/2-.04, .08, .1, 4.8, .12)
            for lo in (6.7, 11.2):
                pane(bay, u, d, lo, lo+3.4, .25, .08)
            bay.ledge(stone, '929da6', u, .45 if n > 1 else .2, .1, HALL-1.6, .6)
        bay.panel(stone, 'aab0b0', 0, L, 3.35, 3.47, .13)
        bay.panel(stone, SAND, 0, L, BASE, .1, .1)
        bay.ledge(stone, PALE, 0, L, 4.8, 6.6, .45)
        bay.ledge(stone, '929da6', 0, L, 10.2, 11.1, .45)
        bay.ledge(stone, STONE, 0, L, 14.6, HALL-.5, .45)
        bay.panel(glow, 'e9dcb8', 0, L, 6.62, 6.76, .3)
    parapet(plan, HALL, .9)
    # Rimmed roof yards beside the store, the green court and the cooling units.
    for x, y, w, d in [(27, -55.5, 38, 5), (30, -62.5, 34, 5), (53, -59, 9, 10)]:
        rim = rect(x, y, w, d)
        solid(stone, '94866f', rim, HALL, HALL+2.4)
        parapet(rim, HALL+2.4, .5)
    deck('93a594', box_plan(20, 28, -88, -72), HALL+.04)
    stone.box('5a4738', 17.5, -78, 2, 18, HALL, HALL+2)
    deck('676864', box_plan(30, 59.5, -88, -70), HALL+.04)
    for i in range(4):
        for y in (-75, -83):
            x = 34+7.4*i
            stone.box('b4b5b0', x, y, 5.6, 5.6, HALL, HALL+2.2)
            a = [(x+2.7*cos(k*pi/5), y+2.7*sin(k*pi/5)) for k in range(10)]
            b = [(x+1.4*cos(k*pi/5), y+1.4*sin(k*pi/5)) for k in range(10)]
            for k in range(10):
                j = (k+1) % 10
                stone.face('dcdad2', [(*a[k], HALL+2.2), (*a[j], HALL+2.2), (*b[j], HALL+4.4), (*b[k], HALL+4.4)])
            stone.face('454c4e', [(*p, HALL+4.4) for p in b])
    drum(1, -83, 5.6, HALL, HALL+2.6)
    drum(1, -57.2, 5.6, HALL, HALL+2.6)

    # Long green ribbed canopy over the platform on the south.
    x0, x1, y0, y1 = -18.5, 68.5, -107.5, -92
    stone.box('aaa79e', 25, -94.6, 87, 5, BASE, .16)
    stone.box('6f9482', (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0, 5.6, 5.85)
    for i in range(37):
        stone.box('b9cbbb' if i % 2 else '55786a', x0+.4+i*(x1-x0-.8)/36, (y0+y1)/2, .5, y1-y0, 5.85, 6.05)
    for y in (y0, y1):
        stone.box('c9cec8', 25, y, 87.4, .35, 5.3, 6.2)
    for i in range(6):
        stone.box('9fb5a6', 25, y0+2.6*(i+.5), 87, .2, 5.85, 6.1)
    slots = 20
    for i in range(slots+1):
        x = x0+.4+i*(x1-x0-.8)/slots
        if i % 2 == 0:
            for y in (-94, -103):
                stone.box('c0c5c4', x, y, .36, .36, 0, 5.6)
            stone.box('8d9698', x, (y0+y1)/2, .2, y1-y0, 5.3, 5.6)
        if i < slots:
            m = x+2.15
            stone.box('e4e5e0', x, -102, .14, 9, BASE, .02)
            glow.box('efe3c0', m, -95, 2.4, .22, 5.4, 5.55)
            glow.box('c8d2c4', m, -97.3, 1.3, .16, 3.7, 4.2)
            stone.box('6f787b', m, -97.3, .06, .06, 4.2, 5.6)
            stone.box('d3b34a', m, -96.9, 3.6, .2, .16, .19)
            stone.box('59646a', m, -93.6, 1.9, .5, .2, .6)
    # Passenger entrance on the west.
    west = Bay((-6, -61), (-6, -79))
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
