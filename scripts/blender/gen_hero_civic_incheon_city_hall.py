"""Incheon Metropolitan City Hall, Guwol-dong. Metres, front toward -Y.

A four-storey concrete office block of 1985 on a square plan, with a set-back
fifth floor added on the roof in 2006. The added floor carries a U of hipped
roofs around a wide gable, with lower roofs, plant and a green coated walkway
behind, all as seen from above. Storey heights, bays and porch are estimates.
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
    # Green coated walkway behind the parapet, all round the added storey.
    e = H-.6
    lines = (-e, -36, -22.4, 22.2, e)
    for x0, x1 in zip(lines, lines[1:]):
        for y0, y1 in zip(lines, lines[1:]):
            for k in range(4):
                a, b = x0+(x1-x0)*k/4, x0+(x1-x0)*(k+1)/4
                stone.face('7fa48e', [(a, y0, top+.5), (b, y0, top+.5), (b, y1, top+.5), (a, y1, top+.5)])
    for s in (-1, 1):
        stone.box('a9b5a6', 0, s*(e-.3), 2*e-.2, .4, top+.4, TOP+.12)
        stone.box('a9b5a6', s*(e-.3), 0, .4, 2*e-.2, top+.4, TOP+.12)


def slope(color, *pts):
    stone.face(color, list(pts))


def storey(plan, lo, hi, module=3.3, color='cdcac0'):
    """Light walls with a window in each bay."""
    solid(stone, color, plan, lo, hi)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a, b)
        n = round((bay.width-1)/module)
        for i in range(n):
            u = .5+i*(bay.width-1)/n
            m = glow if rng.random() < .12 else glass
            bay.panel(m, rng.choice(TINTS), u+.3, (bay.width-1)/n-.6, lo+1.1, hi-.55, .04)
        if n:
            bay.panel(stone, 'a7a79f', 0, bay.width, lo+.9, lo+1.02, .06)


def fifth_floor():
    """Storey of 2006: a U of hipped roofs, a wide gable inside, lower rear roofs."""
    lo, eave, ridge = FLOORS*STEP+.5, UPPER-.5, UPPER+2.1
    a, b, c = 37, 30, 23             # outer eave, ridge and inner eave from the middle
    n = 21.5                         # north end of both wings
    PALE, DIM, EDGE = 'cdc4ba', 'b9b1a8', 'dcd6cc'
    storey([(-a+.7, -a+.7), (a-.7, -a+.7), (a-.7, n-.7), (c+.7, n-.7), (c+.7, -c-.7), (-c-.7, -c-.7), (-c-.7, n-.7), (-a+.7, n-.7)], lo, eave)
    for s in (1, -1):
        p = lambda x, y, z: (s*x, y, z)
        turn = lambda q: q if s > 0 else q[::-1]
        slope(PALE if s < 0 else DIM, *turn([p(a, -a, eave), p(a, n, eave), p(b, n-7, ridge), p(b, -b, ridge)]))
        slope(DIM if s < 0 else PALE, *turn([p(b, -b, ridge), p(b, n-7, ridge), p(c, n, eave), p(c, -c, eave)]))
        slope(DIM, *turn([p(a, n, eave), p(c, n, eave), p(b, n-7, ridge)]))
        # Ridge caps and seams.
        for y in range(-26, 14, 5):
            stone.face('a79f96', turn([p(a, y, eave+.03), p(a, y+.12, eave+.03), p(b, y+.12, ridge+.03), p(b, y, ridge+.03)]))
        stone.box(EDGE, s*b, (-b+n-7)/2, .5, n-7+b, ridge-.1, ridge+.12)
    slope(PALE, (-a, -a, eave), (a, -a, eave), (b, -b, ridge), (-b, -b, ridge))
    slope(DIM, (-b, -b, ridge), (b, -b, ridge), (c, -c, eave), (-c, -c, eave))
    for x in range(-26, 27, 5):
        stone.face('a79f96', [(x, -a, eave+.03), (x+.12, -a, eave+.03), (x+.12, -b, ridge+.03), (x, -b, ridge+.03)])
    stone.box(EDGE, 0, -b, 2*b, .5, ridge-.1, ridge+.12)
    # Eave boards and soffits.
    ring = [(-a, -a), (a, -a), (a, n), (c, n), (c, -c), (-c, -c), (-c, n), (-a, n)]
    for p, q in zip(ring, ring[1:]+ring[:1]):
        bay = Bay(p, q)
        bay.panel(stone, EDGE, 0, bay.width, eave-.35, eave)
        stone.face('8d877f', [bay.at(0, eave-.35, -.72), bay.at(bay.width, eave-.35, -.72), bay.at(bay.width, eave-.35), bay.at(0, eave-.35)])
    # Wide gable over the former court, a head higher than the U.
    w, y0, y1, ym, z = 21.4, -20.8, 10.8, -5.2, UPPER+1.2
    storey([(-w+.5, y0), (w-.5, y0), (w-.5, y1), (-w+.5, y1)], lo, z, 4.2)
    slope('d6cdc3', (-w, y0-.4, z), (w, y0-.4, z), (w, ym, z+2.6), (-w, ym, z+2.6))
    slope(DIM, (-w, ym, z+2.6), (w, ym, z+2.6), (w, y1+.4, z), (-w, y1+.4, z))
    for s in (-1, 1):
        g = [(s*(w-.5), y0, z), (s*(w-.5), y1, z), (s*(w-.5), ym, z+2.6)]
        slope('cdcac0', *(g if s > 0 else g[::-1]))
    for y, h in ((y0-.4, z), (y1+.4, z)):
        stone.box(EDGE, 0, y, 2*w, .3, h-.4, h+.04)
    stone.box(EDGE, 0, ym, 2*w, .45, z+2.5, z+2.72)
    # Two groups of roof ventilators on each slope.
    for x in (-6.2, 5.8):
        for i in range(2):
            for y, k in ((2.6, -1), (-1, -1), (-11.6, 1), (-15, 1)):
                h = z+2.6*(1-abs(y-ym)/16)
                stone.box('d9d8d2', x-1.4+2.8*i, y, 1.3, 1.3, h-.3, h+.75)
                stone.box('6b6a66', x-1.4+2.8*i, y, 1.6, 1.6, h+.75, h+.95)
    # Rear block, flat and pale, then a low gable toward the court.
    storey([(-21, 31.4), (21, 31.4), (21, 39.4), (-21, 39.4)], lo, UPPER+.6)
    stone.box(PALE, 0, 35.4, 43, 9, UPPER+.6, UPPER+.95)
    storey([(-15.6, 15.4), (13, 15.4), (13, 31), (-15.6, 31)], lo, UPPER-1.2)
    q = UPPER-1.2
    slope('d6cdc3', (-16, 15, q), (13.4, 15, q), (13.4, 22, q+1.9), (-16, 22, q+1.9))
    slope(DIM, (-16, 22, q+1.9), (13.4, 22, q+1.9), (13.4, 31.4, q+.4), (-16, 31.4, q+.4))
    for s, x in ((-1, -16), (1, 13.4)):
        g = [(x, 15, q), (x, 31.4, q), (x, 31.4, q+.4), (x, 22, q+1.9)]
        slope('cdcac0', *(g if s > 0 else g[::-1]))
    for x in (-19, 18.5):
        stone.box('b8bfbd', x, 22, 3, 15, lo, lo+2.4)
    # Cooling plant on the north west corner, store and aerials north east.
    for x, y, u, v, h in ((-34, 36, 6, 3.4, 2.6), (-27, 36.5, 5, 3.6, 2.2), (-33.5, 30, 4.4, 5, 2.9), (-27, 30.5, 5.2, 3.6, 2.4), (-27, 25, 5.4, 3.4, 2)):
        stone.box('a9b0ad', x, y, u, v, lo, lo+h)
        glass.box('465055', x, y, u-.9, v-.9, lo+h, lo+h+.12)
    for x in (-30.5, -30):
        stone.box('8c9594', x, 33, .25, 11, lo+.4, lo+.65)
    stone.box('8bab96', 32, 38, 13, 3, lo, lo+2.6)
    stone.box('7fa48e', 31, 30, 9.6, 8, lo, lo+.5)
    for x, y, h in ((27, 27, 9), (-15.4, 12.8, 6), (21, 12.4, 5)):
        stone.box('c4c9c8', x, y, .2, .2, lo, UPPER+h)
        for k in (.6, .8):
            stone.box('c4c9c8', x, y, 1.7, .1, lo+(UPPER+h-lo)*k, lo+(UPPER+h-lo)*k+.1)
        stone.box('dfe2df', x, y-.5, .9, .2, UPPER+h*.45, UPPER+h*.45+.9)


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
