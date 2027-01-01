"""Jeju Dream Tower, an estimated shell in metres, local X east, Y north.

blender -b --factory-startup -P scripts/blender/gen_hero_jeju_dream_tower.py
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'public/models/heroes/jeju-dream-tower.glb'
DECK, ROOF, SKIRT = 62, 169, -3.3


class Surface:
    """A single draw per finish. Variation is baked into vertex colours."""
    def __init__(self, name, roughness, metallic, light=None):
        self.name = name
        self.vertices, self.faces, self.colors = [], [], []
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.mat.use_backface_culling = True
        tree = self.mat.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = roughness
        shader.inputs['Metallic'].default_value = metallic
        colors = tree.nodes.new('ShaderNodeVertexColor')
        colors.layer_name = 'Finish'
        tree.links.new(colors.outputs['Color'], shader.inputs['Base Color'])
        if light:
            shader.inputs['Emission Color'].default_value = (*light, 1)
            shader.inputs['Emission Strength'].default_value = 1

    def face(self, color, points):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.extend([bytes.fromhex(color)] * (len(self.vertices) - start))

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name='Finish', type='BYTE_COLOR', domain='POINT')
        for value, rgb in zip(colors.data, self.colors):
            value.color_srgb = (*[c / 255 for c in rgb], 1)
        mesh.materials.append(self.mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        print(self.name, len(mesh.loop_triangles), 'triangles')


class Bay:
    """Counterclockwise edge of a perimeter, with reveals in façade coordinates."""
    def __init__(self, start, end):
        self.start = Vector(start)
        direction = Vector(end) - self.start
        self.width = direction.length
        self.u = direction.normalized()
        self.out = Vector((self.u.y, -self.u.x))

    def at(self, x, h, depth=0):
        return (*self.start + x * self.u + depth * self.out, h)

    def panel(self, mat, color, x, w, base, top, depth=0):
        mat.face(color, [self.at(a, h, depth) for a, h in
                         [(x, base), (x + w, base), (x + w, top), (x, top)]])

    def ledge(self, mat, color, x, w, base, top, depth):
        front = [self.at(t, base, depth)[:2] for t in (x, x + w)]
        back = [self.at(t, base)[:2] for t in (x + w, x)]
        solid(mat, color, front + back, base, top, bottom=True)


def bays(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:] + plan[:1])]


def solid(mat, color, plan, base, top, bottom=False):
    for bay in bays(plan):
        bay.panel(mat, color, 0, bay.width, base, top)
    mat.face(color, [(*p, top) for p in plan])
    if bottom:
        mat.face(color, [(*p, base) for p in reversed(plan)])


def rect(x, y, w, d, chamfer=0):
    a, b = w / 2, d / 2
    if chamfer:
        c = chamfer
        points = [(-a+c, -b), (a-c, -b), (a, -b+c), (a, b-c),
                  (a-c, b), (-a+c, b), (-a, b-c), (-a, -b+c)]
    else:
        points = [(-a, -b), (a, -b), (a, b), (-a, b)]
    return [(x+u, y+v) for u, v in points]


def tower(x, y, width, depth):
    plan = rect(x, y, width, depth, 4)
    occupancy = Random(x)
    palette = ['457692', '507d98', '5f8da2', '527f98', '486b83', '547d91']
    solid(glass, '264255', plan, DECK, 166.9)
    for side, face in enumerate(bays(plan)):
        w = face.width
        # Recessed dark spandrels between 31 hotel levels. The last level
        # opens into the panorama lounge, behind a deeper roof fascia.
        count = max(1, round(w / 5.4))
        for floor in range(31):
            lo = DECK + 3.23 * floor
            hi = 164.1 if floor == 30 else lo + 2.75
            tint = palette[(side * 7 + floor // 8) % len(palette)]
            face.panel(glass, tint, 0, w, lo, hi, .06)
            for i in range(count):
                # Stagger occupied rooms without making full floors glow.
                if occupancy.random() < .19 or (floor == 30 and i % 3):
                    face.panel(lamps, '7694a2', w*i/count + .32, w/count - .64,
                               lo + .23, hi - .19, .16)
        for i in range(count * 2 + 1):
            u = i / (count * 2) * (w - .18)
            face.panel(stone, 'a9b7bb' if i % 2 == 0 else '577283',
                       u, .18 if i % 2 == 0 else .11, DECK, 164.1, .23)
        for h in [63.3, 107.2, 160, 164.3]:
            face.panel(stone, '9faeb6', 0, w, h, h+.38, .27)
        face.panel(glass, '354e62', 0, w, 164.7, 168.42, .1)
        face.panel(accent, 'c49180', 0, w, 167.9, 168.42, .19)
        face.ledge(stone, 'c0c7c6', 0, w, 168.42, ROOF, .32)
        face.panel(stone, '455362', 0, w, 166.8, 168.42)
    # The screened roof plant stays below the parapet even from a flight view.
    for dx, dy in [(0, -18), (0, 0), (0, 18)]:
        if width > depth:
            dx, dy = dy, dx
        solid(stone, '78858d', rect(x+dx, y+dy, 14, 14, 1), 166.9, 168.47)
        for offset in (-4, 0, 4):
            solid(stone, '424e56', rect(x+dx+offset, y+dy, 2.9, 11), 168.47, 168.61)


def screen(bay):
    # Staggered basalt-column cells, on segmented planes following the bend.
    # A few cells provide an amber static evening pattern on the ivory screen.
    n = max(1, round(bay.width / 5.9))
    step = bay.width / n
    for row in range(8):
        for col in range(n - row % 2):
            u = (col + .5 + .5 * (row % 2)) * step
            z = 17.5 + 5 * row
            mat = accent if (row - sin(u / 13) * 2) % 5 < 1.2 else stone
            color = ['e0dacb', 'c7c6c0', 'd8d7ce', 'cdd3d5'][(row + 3*col) % 4]
            mat.face(color, [bay.at(u + dx * step, z + dz, .21)
                             for dx, dz in [(0, -3.02), (.45, -1.5), (.45, 1.5),
                                            (0, 3.02), (-.45, 1.5), (-.45, -1.5)]])


def lobby(bay, front):
    w = bay.width
    bay.panel(glass, '284656', 0, w, 0, 13.6, .08)
    n = max(1, round(w / 3.8))
    for i in range(n):
        bay.panel(stone, 'bcaa8f', i*w/n, .2, 0, 13.6, .23)
        if i % 3 == 1:
            bay.panel(lamps, '937559', i*w/n+.31, w/n-.56, .65, 5.1, .17)
    for h in [.18, 3.28, 5.35, 12.8]:
        bay.panel(stone, '968579', 0, w, h, h+.23, .28)
    if not front:
        return
    c = w / 2
    bay.ledge(stone, '574846', c-10, 20, 5.25, 6.17, 3.2)
    bay.panel(lamps, 'd1a475', c-10, 20, 5.55, 5.81, 3.25)
    for i in range(-2, 3):
        bay.panel(stone, 'c79a6e', c + i*1.9 - .09, .18, .3, 3.4, .35)
    for i in [-1, 1]:
        bay.panel(glass, '172938', c + i*1.9 - 1.8, 3.6, .35, 3.26, .3)
        for dx in [-.3, .3]:
            bay.panel(stone, 'ecc082', c + i*1.9 + dx, .1, 1.11, 2.31, .45)
    for i in range(6):
        bay.ledge(stone, '56565a' if i % 2 else '69676a', c - 6, 12,
                  SKIRT if i == 5 else .18 - i*.17, .35 - i*.17, 1.4 + i*.37)


def podium():
    # Approximate the mapped plot, rounding the plaza facing the junction.
    plan = [(11, 79), (0, 56), (-47, 56), (-55, 53), (-63, 46),
            (-68, 36), (-70, 24), (-47, -43), (-32, -46), (-36, -60),
            (3, -65), (4, -56), (43, -39), (35, -26), (52, 4), (52, 78)]
    solid(stone, '43444a', plan, SKIRT, 13.5)
    solid(stone, '939798', plan, 13.5, 56.2)
    solid(glass, '384f59', plan, 56.2, 61.4)
    solid(stone, '938d84', plan, 61.4, DECK)
    for i, bay in enumerate(bays(plan)):
        w = bay.width
        if i in (0, 1, 2, 3, 4, 5, 6, 14, 15):
            lobby(bay, i in (1, 6))
        else:
            # The land climbs steeply behind the building. Keep this side
            # solid down to the skirt rather than placing doors in the slope.
            for h in (3, 6, 9, 12):
                bay.panel(stone, '616160', 0, w, h, h+.15, .15)
        if i <= 6 or i == 15:
            screen(bay)
        else:
            for h in range(16, 54, 8):
                bay.panel(glass, '435459', 0, w, h, h+3.7, .15)
                bay.panel(stone, 'bbbab3', 0, w, h+3.7, h+4.3, .2)
        for h in [13.6, 56.1, 61.3]:
            bay.panel(stone, 'dedace', 0, w, h, h+.61, .3)
        bay.panel(lamps, 'ab825a', 0, w, 56.71, 57.03, .28)


def terrace():
    # Approximate level 8. Gold mosaic coping, infinity pool and round spas.
    solid(stone, 'b49675', rect(-24, 24, 62, 54, 8), DECK, 62.21)
    solid(stone, 'dfbf75', rect(-30, 31, 31, 20, 2), 62.21, 62.5)
    solid(glass, '439d9d', rect(-30, 31, 28, 17, 1), 62.5, 62.56)
    for x, y, r in [(-7, 39, 5), (-6, 27, 3.4), (-43, 7, 3.8)]:
        for size, h, color, mat in [(r, 62.9, 'd2a45c', stone), (r-.62, 62.98, '61bcb5', glass)]:
            ring = [(x+size*cos(i*pi/8), y+size*sin(i*pi/8)) for i in range(16)]
            solid(mat, color, ring, 62.21, h)
    for i in range(9):
        solid(stone, 'eae3ce', rect(-45 + i*3.8, 45, 1.65, 4.3), 62.21, 62.75)
    for i in range(5):
        x = -35 + 7.2*i
        solid(stone, '625049', rect(x, 11, 6.7, 6.5), 62.21, 62.58)
        solid(stone, 'ece3d0', rect(x, 11, 6.7, 6.5), 65.4, 65.78, bottom=True)
        for dx in (-3, 3):
            solid(stone, 'a28e79', rect(x+dx, 11, .33, 6), 62.57, 65.4)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    glass = Surface('Coastal glazing', .28, .31)
    stone = Surface('Basalt and ivory shell', .74, .04)
    lamps = Surface('Room glow', .4, .16, (.68, .46, .22))
    accent = Surface('Sunset glow', .57, .1, (.69, .17, .07))
    podium()
    tower(30, 34, 40, 74)
    tower(-8, -27, 74, 32)
    terrace()
    for surface in (glass, stone, lamps, accent):
        surface.build()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format='GLB',
                              export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
