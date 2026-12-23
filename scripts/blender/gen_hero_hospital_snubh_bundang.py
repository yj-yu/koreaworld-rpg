"""Seoul National University Bundang Hospital. Run build-bespoke.mjs hospital-snubh-bundang.

Metres, +X east, Blender +Y north. The bent ward tower of building 1 stands on
a wide podium in the north. Building 2, eleven storeys with a double-skin
glass front, follows the hillside to the south. A long canopy joins both.
Plans follow the mapped outline. Tower plan, storeys, bays, cladding, canopy
and rooftops are estimates. Signs and emblems are left out.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/hospital-snubh-bundang.glb'
BASE, POD1, ROOF1, CORE1 = -9, 17.6, 62, 67.5
POD2, ROOF2 = 13.8, 49.6
IVORY, WARM, GREY, DARK, STEEL = 'dcd8ce', 'c9bfae', 'a9adad', '38434a', 'b9c0c3'
PODIUM1 = [(-111.3, -6.2), (-52.7, -6.2), (-52.4, -19.4), (-14.8, -19.4), (-14.4, -6), (7.3, -12.3), (14.9, -17.4),
           (22, -10), (41, .4), (41, 26), (36.2, 26), (36.4, 40), (37.3, 54.6), (43.8, 71.2), (-10.2, 89.6),
           (-20.3, 95.6), (-44.8, 94.8), (-45.3, 83.6), (-111.1, 49.7)]
WARD = [(-109.5, 28.5), (-46, 60.8), (-12, 65.5), (32, 50.5), (40.5, 71.2), (-11, 88.4), (-20.5, 94), (-44, 94), (-45.8, 82.4), (-109.6, 49.4)]
PODIUM2 = [(19.8, -27.4), (19.5, -56.9), (18.7, -82), (20.6, -89.4), (36.4, -111.5), (35.8, -117), (22.5, -126), (25.7, -156.5),
           (42, -152.7), (54.4, -127), (66.3, -125.2), (83.2, -112.8), (103.3, -90.7), (77.1, -56.1), (78.1, 6), (49.5, 10.7), (41, .4), (22, -10), (14.9, -17.4)]
TOWER2 = [(22.5, -13), (22.5, -76), (25, -84), (30, -91), (55, -118), (62, -120), (90, -96), (75.5, -57), (75.5, -4), (30, -4), (25, -7)]
FRONT2 = {0, 1, 2, 3, 4, 10}
rng = Random(2003)


def wards(bay, lo, floors, step, module=4.3):
    """Ivory panels, paired ward windows in reveals, a warm band per storey."""
    n = max(1, round(bay.width/module))
    w = bay.width/n
    for f in range(floors):
        z = lo+f*step
        bay.panel(skin, WARM if f % 4 == 3 else IVORY, 0, bay.width, z, z+1.05)
        bay.panel(skin, 'c4c4be', 0, bay.width, z+2.85, z+step)
        bay.panel(skin, 'f0ede5', 0, bay.width, z+.95, z+1.05, .12)
        for i in range(n):
            u = i*w
            mat = lamp if rng.random() < .3 else glass
            tint = rng.choice(['5b7886', '66838f', '516c7a', '708b95'])
            blind = rng.random() < .22
            bay.panel(skin, IVORY, u, .62, z+1.05, z+2.85)
            if w > 2.4:
                bay.panel(mat, [tint]*2+(['b7b4a8']*2 if blind else ['3e525d']*2), u+.62, w-.62, z+1.05, z+2.85, -.22)
                p, q = bay.at(u+.62, 0)[:2], bay.at(u+.62, 0, -.22)[:2]
                skin.wall(q, p, z+1.05, z+2.85, '9b978d', '8b877e')
            else:
                bay.panel(mat, tint, u+.62, max(.1, w-.62), z+1.05, z+2.85)


def double_skin(bay, lo, floors, step):
    """Outer glass layer with level blades in front of coloured blinds."""
    n = max(1, round(bay.width/2.1))
    w = bay.width/n
    for f in range(floors):
        z = lo+f*step
        for i in range(n):
            mat = lamp if rng.random() < .22 else glass
            tint = rng.choice(['5f8794', '6d949f', '557c8a', '7ba0a8', '8aa9ab'])
            bay.panel(mat, [tint]*2+['47656f']*2, i*w, w, z+.5, z+step)
        bay.panel(skin, '8e9da2', 0, bay.width, z, z+.5)
        bay.panel(glass, ['86a9b2']*2+['7499a4']*2, 0, bay.width, z+.5, z+1.35, .5)
        bay.ledge(skin, 'd8dddd', 0, bay.width, z+.34, z+.5, .62)
        bay.panel(skin, 'c3cbcc', 0, bay.width, z+2.3, z+2.42, .5)
    for i in range(0, n+1, 3):
        bay.ledge(skin, 'd8dddd', min(i*w, bay.width-.1), .1, lo, lo+floors*step, .56)


def podium(plan, top, floors, glazed=(), closed=()):
    step = top/floors
    for k, bay in enumerate(bays(plan)):
        if k in closed:
            continue
        bay.panel(skin, '86837c', 0, bay.width, BASE, .1)
        n = max(1, round(bay.width/3.3))
        w = bay.width/n
        for f in range(floors):
            z = f*step+(.1 if f == 0 else 0)
            hi = (f+1)*step
            if k in glazed or f == 0:
                for i in range(n):
                    mat = lamp if rng.random() < .5 else glass
                    bay.panel(mat, [rng.choice(['6d8b94', '627f89', '7a959c'])]*2+['4a616a']*2, i*w, w, z, hi-.9)
                    bay.panel(skin, STEEL, i*w, .12, z, hi-.9, .1)
                bay.panel(skin, IVORY, 0, bay.width, hi-.9, hi, .12)
                bay.panel(skin, STEEL, 0, bay.width, z+2.75, z+2.87, .1)
            else:
                bay.panel(skin, 'c8c2b6', 0, bay.width, z, z+1)
                bay.panel(skin, 'd6d1c6', 0, bay.width, z+2.75, hi)
                for i in range(n):
                    bay.panel(lamp if rng.random() < .3 else glass, ['5f7a86']*2+['415660']*2, i*w, w-.5, z+1, z+2.75)
                    bay.panel(skin, 'd6d1c6', (i+1)*w-.5, .5, z+1, z+2.75)
        bay.panel(skin, IVORY, 0, bay.width, top, top+.95)
    crown(plan, top)


def crown(plan, z, color='a5a49e'):
    skin.face(color, [(*p, z+.05) for p in plan])
    for bay in bays(plan):
        a, b = bay.at(0, 0, -.4)[:2], bay.at(bay.width, 0, -.4)[:2]
        skin.wall(b, a, z+.05, z+.95, '8d8c86', 'b3b1aa')
        skin.face('e6e3da', [bay.at(0, z+.95), bay.at(bay.width, z+.95), (*b, z+.95), (*a, z+.95)])


def plant(x, y, w, d, lo, hi):
    solid(skin, '9aa0a1', rect(x, y, w, d), lo, hi)
    for k in range(int((hi-lo-.6)/.55)):
        skin.box('747c7f', x, y, w+.2, d+.2, lo+.5+.55*k, lo+.68+.55*k)


def building_one():
    podium(PODIUM1, POD1, 4, glazed=(2, 4, 5, 6))
    floors = 11
    step = (ROOF1-POD1)/floors
    for bay in bays(WARD):
        wards(bay, POD1, floors, step)
        bay.panel(skin, IVORY, 0, bay.width, ROOF1, ROOF1+.95)
    crown(WARD, ROOF1)
    # Glazed lift hall marks the bend, on the entrance side.
    hall = [(-46.5, 56), (-11.5, 56), (-11.5, 68), (-46.5, 68)]
    solid(skin, 'e4e1d8', hall, POD1, CORE1-.6)
    for k in (0, 1, 3):
        bay = bays(hall)[k]
        n = round(bay.width/2.5)
        for i in range(n):
            for f in range(12):
                z = POD1+.4+f*4
                if z+3.4 < CORE1-.6:
                    bay.panel(lamp if rng.random() < .35 else glass, ['6f94a1']*2+['4b6b78']*2, .8+i*(bay.width-1.6)/n, (bay.width-1.6)/n-.12, z, z+3.4, .1)
    solid(skin, IVORY, rect(-29, 62, 36.4, 13.4), CORE1-.6, CORE1, bottom=True)
    plant(-75, 57, 18, 9, ROOF1, ROOF1+3.4)
    plant(10, 71, 16, 9, ROOF1, ROOF1+3.4)
    plant(-28, 82, 20, 12, ROOF1, ROOF1+4.2)
    # Podium roof with light courts and planted decks.
    for x, y, w, d in ((-85, 14, 26, 16), (-45, 20, 22, 20), (0, 22, 24, 22)):
        solid(skin, STEEL, rect(x, y, w, d), POD1, POD1+1.1)
        for i in range(6):
            mat = lamp if i % 3 == 1 else glass
            mat.box('83a0a8', x-w/2+w*(i+.5)/6, y, w/6-.25, d-.6, POD1+1.1, POD1+1.3)
    for x, y, w, d in ((-66, 24, 9, 24), (-21, 18, 13, 30), (24, 12, 11, 14)):
        skin.box('66774d', x, y, w, d, POD1+.05, POD1+.5)


def building_two():
    podium(PODIUM2, POD2, 3, glazed=(0, 1, 2, 3, 4, 5, 18), closed=(16, 17))
    floors = 8
    step = (ROOF2-POD2)/floors
    for k, bay in enumerate(bays(TOWER2)):
        if k in FRONT2:
            double_skin(bay, POD2, floors, step)
        else:
            wards(bay, POD2, floors, step)
        bay.panel(skin, IVORY, 0, bay.width, ROOF2, ROOF2+.95)
    crown(TOWER2, ROOF2)
    plant(50, -35, 22, 34, ROOF2, ROOF2+4)
    plant(58, -90, 22, 16, ROOF2, ROOF2+3.4)
    for y in (-60, -66, -72):
        skin.box('8a9294', 48, y, 14, 3.6, ROOF2, ROOF2+1.7)
    # Glazed link between the two buildings, above the shared lobby.
    solid(skin, STEEL, rect(28, 2, 14, 26), POD2, POD1+.05)
    link = rect(27, 23, 9, 62)
    for k in (1, 3):
        bay = bays(link)[k]
        for i in range(20):
            bay.panel(lamp if i % 4 == 0 else glass, ['7597a2']*2+['527280']*2, i*3.1, 3, POD1+.6, POD1+4)
            bay.panel(skin, IVORY, i*3.1+3, .1, POD1+.6, POD1+4)
    for k in (0, 2):
        bays(link)[k].panel(glass, '5d7c88', 0, 9, POD1+.6, POD1+4)
    skin.box(IVORY, 27, 23, 9.6, 62.6, POD1, POD1+.6)
    skin.box(IVORY, 27, 23, 9.6, 62.6, POD1+4, POD1+4.5)


def canopy():
    """Drop-off roof of about 130 m along both entrances."""
    spine = [(-50, -25), (-6, -25), (8, -31), (13.4, -44), (13.4, -92)]
    runs = [Bay(a, b) for a, b in zip(spine, spine[1:])]
    near, far = [], []
    for i, p in enumerate(spine):
        # Mitre the edge at each bend so the roof stays one slab.
        m, q = runs[max(0, i-1)].out, runs[min(i, len(runs)-1)].out
        k = 4.6/(1+m.dot(q))
        near.append((p[0]+(m.x+q.x)*k, p[1]+(m.y+q.y)*k))
        far.append((p[0]-(m.x+q.x)*k, p[1]-(m.y+q.y)*k))
    solid(skin, 'e8e8e3', near+far[::-1], 5.2, 5.75, bottom=True)
    for bay in runs:
        n = max(1, round(bay.width/9))
        for i in range(n):
            x, y, _ = bay.at((i+.5)*bay.width/n, 0)
            skin.box('d2d4d1', x, y, .55, .55, BASE, 5.2)
            lamp.box('ece3cb', x, y, 2.6, 2.6, 5.1, 5.19)
    for bay, u in ((bays(PODIUM1)[2], 14), (bays(PODIUM2)[0], 12), (bays(PODIUM2)[1], 14)):
        bay.ledge(skin, IVORY, u-1, 12, 3.5, 4, 2.6)
        for i in range(5):
            bay.ledge(skin, DARK, u+i*2, .12, .1, 3.5, 1.4)
            if i < 4:
                bay.panel(lamp, 'a8b1ad', u+i*2+.14, 1.84, .15, 3.4, 1.2)
                bay.panel(skin, 'd8dcda', u+i*2+1.7, .06, .9, 2.1, 1.3)
        bay.ledge(skin, 'a8a69f', u-3, 16, BASE, .12, 7)


def build():
    global glass, skin, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Hospital glazing', .26, .28)
    skin = Finish('Ivory panels and steel', .62, .08)
    lamp = Finish('Ward window glow', .34, .12, (.58, .5, .36))
    building_one()
    building_two()
    canopy()
    for finish in (glass, skin, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
