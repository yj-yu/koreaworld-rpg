"""Incheon Metropolitan City Hall, Guwol-dong. Metres, front toward -Y.

A four-storey concrete office block of 1985 on a square plan, with a set-back
fifth floor added on the roof in 2006. Wings close two light wells around a
low central hall. Storey heights, bays, wells and porch are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-incheon-city-hall.glb'
H, BASE, STEP, FLOORS, TOP, UPPER = 40.7, -5, 4.05, 4, 17.6, 21.4
PIER, WALL, SHADE, FRAME = 'c6c1b5', 'b2ada1', '8f8b82', '59636a'
TINTS = ['4c626e', '567080', '425863', '607884', '6d8089']
rng = Random(1985)


def fin(mat, color, bay, x, w, lo, hi, depth, back=0):
    """Upright rib. The side cheeks are darker than the face."""
    side = '%02x%02x%02x' % tuple(int(v*.82) for v in bytes.fromhex(color))
    mat.face(color, [bay.at(a, h, depth) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])
    mat.face(side, [bay.at(x, lo, back), bay.at(x, lo, depth), bay.at(x, hi, depth), bay.at(x, hi, back)])
    mat.face(side, [bay.at(x+w, lo, depth), bay.at(x+w, lo, back), bay.at(x+w, hi, back), bay.at(x+w, hi, depth)])


def shelf(mat, color, bay, x, w, lo, hi, depth):
    """Horizontal band: top, face and dark soffit."""
    mat.face(color, [bay.at(a, h, depth) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])
    mat.face(color, [bay.at(x, hi, depth), bay.at(x+w, hi, depth), bay.at(x+w, hi), bay.at(x, hi)])
    mat.face('6d6a64', [bay.at(x, lo), bay.at(x+w, lo), bay.at(x+w, lo, depth), bay.at(x, lo, depth)])


def offices(bay, x0, x1, module, lit=.16, lo=0, floors=FLOORS, step=STEP, deep=.55):
    n = max(1, round((x1-x0)/module))
    w = (x1-x0)/n
    for f in range(floors):
        z = lo+f*step
        shelf(stone, WALL, bay, x0, x1-x0, z-.35 if f else z, z+1.0, deep*.55)
        for i in range(n):
            u = x0+i*w
            c = rng.choice(TINTS)
            on = rng.random() < lit
            (glow if on else glass).face([c, c, '35454e', '35454e'], [bay.at(a, h, .02) for a, h in
                [(u, z+1), (u+w, z+1), (u+w, z+step-.35), (u, z+step-.35)]])
            bay.panel(glass, FRAME, u+w/2-.04, .08, z+1, z+step-.35, .07)
            bay.panel(glass, FRAME, u, w, z+2.75, z+2.83, .07)
            if rng.random() < .22:
                bay.panel(stone, 'c3c0b4', u+.1, w-.2, z+step-.35-rng.choice((.6, 1, 1.5)), z+step-.35, .05)
    for i in range(n+1):
        fin(stone, PIER, bay, min(max(x0, x0+i*w-.27), x1-.54), .54, lo, lo+floors*step, deep)


def walls(plan, lo=BASE, hi=TOP, color=WALL):
    for a, b in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a, b)
        bay.panel(stone, color, 0, bay.width, lo, hi)
        yield bay


def shell():
    top = FLOORS*STEP
    outer = rect(0, 0, 2*H-1.2, 2*H-1.2)
    for k, bay in enumerate(walls(outer)):
        w = bay.width
        # Solid stair ends, then regular bays. The front leaves room for the portico.
        spans = [(6, 27.5), (52.7, w-6)] if k == 0 else [(6, w/2-5), (w/2+5, w-6)]
        for a, b in spans:
            offices(bay, a, b, 3.6)
        for u in (0, w-6):
            fin(stone, PIER, bay, u, 6, BASE, TOP-.05, .6)
            for f in range(1, FLOORS+1):
                bay.panel(stone, SHADE, u, 6, f*STEP-.06, f*STEP+.02, .615)
            bay.panel(glass, '43565f', u+2.55, .9, 1.4, top-1, .63)
        bay.panel(stone, SHADE, 0, w, BASE, -.05, .3)
        if k:
            # Stair and service bay in the middle of the other sides.
            u = w/2-5
            fin(stone, PIER, bay, u, 10, BASE, TOP+1.2, 1)
            for f in range(FLOORS):
                bay.panel(glass, rng.choice(TINTS), u+1.5, 7, f*STEP+1.7, f*STEP+3.3, 1.03)
                bay.panel(stone, WALL, u+4.8, .4, f*STEP+1.7, f*STEP+3.3, 1.06)
            bay.panel(glass, '2e3c44', u+3.2, 3.6, -.1, 2.6, 1.05)
            bay.ledge(stone, PIER, u+2.4, 5.2, 2.75, 3, 2.6)
        # Deep crowning band with a shadow joint.
        bay.ledge(stone, PIER, -.6, w+1.2, top+.1, TOP, .95)
        bay.panel(stone, SHADE, -.3, w+.6, top+.7, top+.8, .97)
    # Roof ring around the light wells.
    wells = [(-24.4, -11, -21, 22), (11, 24.4, -21, 22)]
    e = H-.6
    roofs = [(-e, e, -e, -21), (-e, e, 22, e), (-e, -24.4, -21, 22), (24.4, e, -21, 22)]
    for x0, x1, y0, y1 in roofs:
        stone.face('8a8b86', [(x0, y0, top+.5), (x1, y0, top+.5), (x1, y1, top+.5), (x0, y1, top+.5)])
    for s in (-1, 1):
        stone.box(WALL, 0, s*(e-.3), 2*e-.2, .4, top+.4, TOP+.12)
        stone.box(WALL, s*(e-.3), 0, .4, 2*e-.2, top+.4, TOP+.12)
    # Walls of the wells look inward.
    for x0, x1, y0, y1 in wells:
        ring = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
        for k, bay in enumerate(walls(ring, 0, TOP-.4, 'bdb9ad')):
            hall = (k == 2 and x0 < 0) or (k == 0 and x0 > 0)
            for f in range(FLOORS):
                if hall and f > 2:
                    continue
                bay.panel(glass, '4a5f69', 1, bay.width-2, f*STEP+1.1, f*STEP+3.3, .03)
                n = round(bay.width/3.6)
                for i in range(1, n):
                    bay.panel(stone, 'bdb9ad', i*bay.width/n-.2, .4, f*STEP+1.1, f*STEP+3.3, .06)
        stone.face('77806c', [(x0, y0, .05), (x1, y0, .05), (x1, y1, .05), (x0, y1, .05)])
    # Central hall with a ridged skylight.
    stone.face('8a8b86', [(-11, -21, TOP-.4), (11, -21, TOP-.4), (11, 22, TOP-.4), (-11, 22, TOP-.4)])
    for i in range(8):
        y = -17+4.6*i
        for s in (-1, 1):
            q = [(-7*s, y+(0 if s > 0 else 4.6), TOP-.35), (7*s, y+(0 if s > 0 else 4.6), TOP-.35),
                 (7*s, y+2.3, TOP+1.3), (-7*s, y+2.3, TOP+1.3)]
            glass.face(['5c7a88', '5c7a88', '8ea6af', '8ea6af'], q)
            stone.face(PIER, [(7*s, y, TOP-.35), (7*s, y+4.6, TOP-.35), (7*s, y+2.3, TOP+1.3)] if s > 0 else
                       [(-7, y+4.6, TOP-.35), (-7, y, TOP-.35), (-7, y+2.3, TOP+1.3)])


def fifth_floor():
    # Light panel storey of 2006, behind the parapet of the front and wings.
    lo = FLOORS*STEP+.5
    for x, y, w, d in [(0, -31, 60, 12.6), (-32.4, 2, 9.6, 40), (32.4, 2, 9.6, 40)]:
        plan = rect(x, y, w, d)
        solid(stone, 'cdd0ce', plan, lo, UPPER-.35)
        for a, b in zip(plan, plan[1:]+plan[:1]):
            bay = Bay(a, b)
            n = max(1, round(bay.width/3.2))
            for i in range(n):
                u = i*bay.width/n
                m = glow if rng.random() < .15 else glass
                bay.panel(m, rng.choice(TINTS), u+.25, bay.width/n-.5, lo+1.2, lo+2.9, .04)
            bay.panel(stone, '8f979b', 0, bay.width, lo+.9, lo+1, .06)
        solid(stone, 'dcdedb', rect(x, y, w+1.4, d+1.4), UPPER-.35, UPPER, bottom=True)
    # Lift heads, cooling units and an aerial mast.
    for x in (-15, 15):
        stone.box(PIER, x, -30.5, 7.5, 6.5, UPPER, UPPER+2.9)
        stone.box(SHADE, x, -30.5, 7.9, 6.9, UPPER+2.9, UPPER+3.15)
        Bay((x-3.75, -33.75), (x+3.75, -33.75)).panel(glass, '4b5a61', 1, 5.5, UPPER+.8, UPPER+2.1, .04)
    for i in range(5):
        stone.box('9da4a6', -24+i*4.6, 30.5, 3.4, 5, FLOORS*STEP+.5, FLOORS*STEP+2.9)
        glass.box('3e484d', -24+i*4.6, 30.5, 2.4, 3.6, FLOORS*STEP+2.9, FLOORS*STEP+3)
    for x in (14, 24):
        stone.box('c0beb5', x, 31, 6, 6, FLOORS*STEP+.5, FLOORS*STEP+3.6)
    stone.box('b9bfc1', 15, -30.5, .22, .22, UPPER+3.1, UPPER+9.5)
    for h in (5, 6.6, 8.2):
        stone.box('b9bfc1', 15, -30.5, 1.8, .1, UPPER+h, UPPER+h+.1)


def portico():
    front = -H
    face = Bay((-12.6, front+.6), (12.6, front+.6))
    # Tall glazed centre between six slender piers.
    top = FLOORS*STEP
    for f in range(FLOORS):
        for i in range(10):
            u = i*2.52
            z = f*STEP
            lit = f == 0 or rng.random() < .3
            (glow if lit else glass).face(['8a7d66' if f == 0 else rng.choice(TINTS)]*2+['37474f']*2,
                [face.at(a, h, .1) for a, h in [(u, z), (u+2.52, z), (u+2.52, z+STEP), (u, z+STEP)]])
            face.panel(glass, 'aeb5b6', u, .1, z, z+STEP, .16)
        face.panel(glass, FRAME, 0, face.width, z+STEP-.7, z+STEP, .15)
        face.panel(glass, 'aeb5b6', 0, face.width, z+2.75, z+2.85, .17)
    for i in range(6):
        x = -12.5+5*i
        stone.box('d3cfc4', x, front-1, .95, 1.5, 4.6, TOP+.6)
    stone.box('d3cfc4', 0, front-.7, 27.4, 2.6, TOP+.3, TOP+2)
    # Drive-through canopy on six columns.
    stone.box('d3cfc4', 0, front-7, 27, 12.5, 4.7, 5.75)
    stone.box('6f6c66', 0, front-7, 25.8, 11.4, 4.62, 4.72)
    for y in (-11, -7, -3):
        for x in range(-10, 11, 4):
            glow.box('f0dfb4', x, front+y+.6, 1.1, .5, 4.55, 4.64)
    for x in (-11.6, -4.1, 4.1, 11.6):
        stone.box(PIER, x, front-12.2, 1.1, 1.1, BASE, 4.7)
        stone.box(SHADE, x, front-12.2, 1.24, 1.24, BASE, .5)
    # Landing and broad steps down to the lawn side.
    stone.box('a9a59b', 0, front-6.6, 30, 14, BASE, -.02)
    for k in range(10):
        stone.box('b8b4aa' if k % 2 else 'aca89e', 0, front-13.8-.36*k, 26, .37, BASE, -.17*(k+1))
    for x in (-6.7, 0, 6.7):
        stone.box('c3c7c7', x, front-15.4, .06, 3.6, -.95, -.88)
        for y in (-13.9, -15.4, -17):
            stone.box('c3c7c7', x, front+y, .06, .06, -2, .1 if y > -14 else -.9)
    # Doors.
    for x in (-5.2, 0, 5.2):
        stone.box('39434a', x, front+.1, 4.3, 1.3, 0, 3)
        for s in (-1.02, 1.02):
            glow.box('a99a7c', x+s, front-.58, 1.9, .06, .1, 2.65)
        stone.box('d8dada', x, front-.66, .12, .1, .7, 1.7)
    # Raised planters and bare flag masts.
    for s in (-1, 1):
        stone.box('a39f95', 24*s, front-5, 13, 3, BASE, .55)
        glass.box('55683f', 24*s, front-5, 12.4, 2.4, .5, 1.05)
        for i in range(3):
            stone.box('d9dcdc', (19.5+3*i)*s, front-8.5, .14, .14, BASE, 11)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Precast concrete and tile', .8, .02)
    glass = Finish('Office glazing', .3, .22)
    glow = Finish('Office and porch glow', .4, .05, (.7, .54, .32))
    shell()
    fifth_floor()
    portico()
    for mat in (stone, glass, glow):
        mat.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
