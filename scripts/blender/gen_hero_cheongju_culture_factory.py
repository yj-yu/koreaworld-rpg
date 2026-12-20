"""Cheongju Culture Factory main hall. Blender 4.3, metres.

Run node scripts/regional-landmarks/build-modern.mjs cheongju-culture-factory.
The stepped facade faces the lawn (local game +Z, Blender -Y).
"""
from pathlib import Path
from random import Random

import bpy

FILE = Path(__file__).resolve().parents[2] / "public/models/heroes/cheongju-culture-factory.glb"
BASE = -8.0
ROOF = 29.5
rng = Random(2019)


class Finish:
    def __init__(self, name, roughness, metallic=0, light=None):
        self.name = name
        self.vertices, self.polys, self.colors = [], [], []
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.mat.use_backface_culling = True
        tree = self.mat.node_tree
        shader = tree.nodes.get("Principled BSDF").inputs
        shader["Roughness"].default_value = roughness
        shader["Metallic"].default_value = metallic
        paint = tree.nodes.new("ShaderNodeVertexColor")
        paint.layer_name = "Finish"
        tree.links.new(paint.outputs["Color"], shader["Base Color"])
        if light:
            shader["Emission Color"].default_value = (*light, 1)
            shader["Emission Strength"].default_value = 1

    def quad(self, color, points):
        first = len(self.vertices)
        for x, z, h in points:
            self.vertices.append((x, -z, h))
        self.polys.append(tuple(range(first, first+4)))
        for c in [color]*4 if isinstance(color, str) else color:
            self.colors.append(bytes.fromhex(c))

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.polys)
        colors = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for col, rgb in zip(colors.data, self.colors):
            col.color_srgb = (*[v/255 for v in rgb], 1)
        mesh.materials.append(self.mat)
        mesh.update()
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        print(self.name, len(mesh.loop_triangles), 'triangles')


class Face:
    """u advances right as seen from the plaza. d is depth out from wall."""
    def __init__(self, x, z, dx=1, dz=0):
        self.x, self.z, self.dx, self.dz = x, z, dx, dz

    def at(self, u, h, d):
        return (self.x + u*self.dx - d*self.dz, self.z + u*self.dz + d*self.dx, h)

    def panel(self, mat, color, a, b, low, high, depth):
        mat.quad(color, [self.at(u, h, depth) for u, h in
                         ((a, low), (b, low), (b, high), (a, high))])

    def block(self, mat, color, a, b, low, high, front, back=0, closed=False):
        self.panel(mat, color, a, b, low, high, front)
        ring = [(a, low), (b, low), (b, high), (a, high)]
        for p, q in zip(ring, ring[1:] + ring[:1]):
            mat.quad(color, [self.at(*p, back), self.at(*q, back),
                             self.at(*q, front), self.at(*p, front)])
        if closed:
            self.panel(mat, color, b, a, low, high, back)


def box(mat, color, x0, x1, z0, z1, low, high):
    world.block(mat, color, x0, x1, low, high, z1, z0, True)


def panes(face, a, b, low, high, n, depth, chance, tint):
    for i in range(n):
        x = a+(b-a)*i/n
        dark, pale = rng.choice(tint)
        surface = lit if rng.random() < chance else glass
        face.panel(surface, (dark, dark, pale, pale),
                   x+.038, x+(b-a)/n-.038, low, high, depth)


LOWER = [('203038', '426069'), ('283f46', '526d75'), ('243743', '536770')]
UPPER = [('526171', '8fa3b1'), ('48586b', '728f9f'), ('485764', '99aab3')]
FRAME, SILL, IVORY = '343d44', 'a5a196', 'd9d3c7'


def screen(f, a, b, low):
    # Alternating dark slots suggest the porous brick bond. At this scale
    # one slot represents a group of bricks.
    f.panel(masonry, 'a58978', a, b, low, low+4.45, .41)
    for k in range(4):
        y = low+1.25+k*.48
        f.panel(masonry, '866a5e', a, b, y, y+.46, .445)
        for j in range(10-k%2):
            x = a+(j+.18+.5*(k%2))*(b-a)/10
            f.panel(masonry, '674e47', x, x+.47, y+.07, y+.27, .48)
    for y in (.37, .77, 3.49, 3.94):
        f.panel(masonry, 'bfa899', a, b, low+y, low+y+.04, .45)


def windows(f, a, b, balcony, ports, loggia, index):
    # Two tall glazed floors sit below the horizontal factory windows.
    f.panel(metal, FRAME, a, b, .12, 11.72, .1)
    f.panel(metal, '718885', a, b, 4.95, 6.25, .14)
    for low, high, chance in ((.29, 3.1, .23), (3.19, 4.87, .1), (6.33, 11.63, .06)):
        panes(f, a, b, low, high, 7, .185, chance, LOWER)
    for i in range(1, 7):
        x = a+i*(b-a)/7
        f.panel(metal, '758182', x-.035, x+.035, .18, 11.68, .226)
    f.block(masonry, SILL, a, b, .03, .25, .36)
    f.block(masonry, IVORY, a, b, 11.72, 12.49, .52)
    if loggia:
        f.panel(metal, '3b3a37', a, b, 12.49, 17.12, .04)
        for x in (a+.65, a+3.3, b-1.08):
            f.block(masonry, 'aaa195', x, x+.55, 12.49, 16.9, .37)
        f.panel(glass, '59727a', a, b, 12.49, 13.73, .42)
        for i in range(11):
            x = a+i*(b-a)/11
            f.panel(metal, IVORY, x, x+.055, 12.49, 13.76, .47)
        f.block(masonry, IVORY, a, b, 16.24, 17.12, 1.01)
    else:
        screen(f, a, b, 12.49)
        f.panel(metal, FRAME, a, b, 17, 18.22, .13)
        panes(f, a, b, 17.07, 18.13, 9, .2, .15, UPPER)
    f.block(masonry, 'd3ccc0', a, b, 17.02 if loggia else 18.22,
            20 if balcony else 21.63, .44)
    if balcony:
        f.panel(metal, '433f3a', a, b, 20, 22.93, .04)
        panes(f, a, b, 20.95, 22.07, 9, .115, .17, UPPER)
        f.block(masonry, '987b68', a, b, 20, 20.85, .43)
        f.block(metal, SILL, a, b, 20.85, 20.97, .54)
    else:
        panes(f, a, b, 21.64, 22.83, 9, .17, .14, UPPER)
    f.block(masonry, 'dcd6ca' if index%3 else 'd6cfc1', a, b, 22.87,
            28.14 if ports else 26.2, .44)
    if ports:
        for x in (a+1.36, b-2.97):
            f.panel(metal, SILL, x, x+1.65, 26.01, 27.76, .51)
            panes(f, x, x+1.65, 26.16, 27.58, 2, .555, .11, UPPER)
    else:
        panes(f, a, b, 26.22, 27.34, 9, .18, .1, UPPER)
        f.block(masonry, SILL, a, b, 27.34, 28.14, .52)
    f.block(masonry, IVORY, a, b, 28.1, ROOF, .71)


def gallery(f, width, count, recessed, ports, loggia):
    step = width/count
    for i in range(count):
        windows(f, step*i, step*(i+1), i in recessed, i in ports, i in loggia, i)
    for i in range(count+1):
        x = step*i
        # Original rainwater stacks set into the pale, projecting piers.
        f.block(masonry, 'e3ded2', x-.36, x+.36, BASE, ROOF, .84)
        f.panel(metal, '88857e', x-.095, x+.095, .28, 28.86, .867)
        f.block(metal, 'b7b1a4', x-.07, x+.07, .17, 28.86, .96, .86)
        f.block(masonry, '9a9285', x-.37, x+.37, BASE, .33, .87)


def doors(f, center, depth, threshold, wide=False):
    span = 4.15 if wide else 2.8
    x, y = center-span, center+span
    f.block(masonry, '74736c', x-.1, y+.1, BASE, threshold, depth+.29)
    f.block(metal, '48565b', x, y, threshold, 3.7, depth+.25)
    for i in range(6 if wide else 4):
        w = (y-x)/(6 if wide else 4)
        a = x+i*w
        f.panel(lit if i%3 else glass, ('263c40',)*2+('698189',)*2,
                a+.08, a+w-.08, threshold+.15, 3.51, depth+.29)
        f.panel(metal, 'd6cbbc', a+.1, a+w-.1, threshold+1.36, threshold+1.48, depth+.35)
        h = a+(w-.25 if i%2 == 0 else .19)
        f.block(metal, 'c9c1ac', h, h+.06, threshold+.82, threshold+1.73, depth+.47, depth+.29)
        f.panel(metal, '82999a', a+.12, a+w-.12, 3.01, 3.39, depth+.34)
    f.block(masonry, 'd2cec3', x-1.51, y+1.51, 4.31, 4.69, depth+3.05)
    f.panel(metal, FRAME, x-1.51, y+1.51, 4.3, 4.43, depth+3.1)
    f.panel(lit, 'e8decc', x-1.38, y+1.38, 4.41, 4.5, depth+3.15)


def atrium():
    box(metal, '2c4555', -15.5, 1, -2, 16.9, BASE, 31.84)
    front = Face(-15.5, 16.9)
    for f, width, n in ((front, 16.5, 14), (Face(1, 16.9, 0, -1), 5.47, 5),
                        (Face(-15.5, 11.43, 0, 1), 5.47, 5)):
        for i in range(14):
            low = .1 + i*2.26
            panes(f, 0, width, low, low+2.18, n, .04, .045 if i>2 else .26,
                  LOWER if i<5 else UPPER)
        for i in range(n+1):
            x = width*i/n
            f.panel(metal, '859ca5', x-.029, x+.029, .05, 31.8, .081)
        for y in (5.1, 11.7, 17.7, 22.5, 27.9):
            f.panel(metal, '5b7178', 0, width, y, y+.16, .11)
    box(metal, 'adb9bd', -15.6, 1.1, -2, 17, 31.8, 32)
    doors(front, 8.25, .12, -.15, True)


def letters():
    # Hand-drawn strokes of the building name on the north wing parapet.
    # Points follow a 10 by 10 grid in reading order, origin at the top left.
    circle = [(1,3), (2,2), (4,2), (5,3), (5,5), (4,6), (2,6), (1,5), (1,3)]
    chars = [
        [[(2,0), (8,0), (8,3), (2,3), (2,0)], [(0,5), (10,5)],
         [(5,5), (5,8)], [(2,7), (2,10), (9,10)]],
        [[(2,0), (4,0)], [(0,1.7), (6,1.7)], circle, [(3,6), (3,8.6)],
         [(0,8.6), (6.2,8.6)], [(7.8,0), (7.8,10)], [(8,4.8), (10,4.8)]],
        [[(0,1), (5,1)], [(2.8,1), (2.6,4.6), (0,8.8)],
         [(2.6,4.6), (5,8)], [(4.5,4), (6.8,4)], [(6.8,0), (6.8,10)],
         [(9.6,0), (9.6,10)]],
        [[(1,1), (9,1)], [(5,1), (5,2.7), (.6,6)], [(5,2.7), (9.4,6)],
         [(5,5.5), (5,9)], [(0,9), (10,9)]],
        [[(1.8,0), (4,0)], [(0,1.63), (6,1.63)], [(3,1.63), (3,2.6), (0,5)],
         [(3,2.6), (6,4.9)], [(7.7,0), (7.7,5.4)], [(7.7,2.8), (10,2.8)],
         [(2,7), (3.5,6.2), (6,6.2), (7.6,7), (7.6,9), (6,10),
          (3.5,10), (2,9), (2,7)]]]
    box(masonry, 'bdb8af', -24.5, -16.87, 42.35, 43.18, 29.12, 29.88)
    for idx, glyph in enumerate(chars):
        for path in glyph:
            for (x, y), (u, v) in zip(path, path[1:]):
                dx, dy = u-x, v-y
                norm = .55 / (dx*dx+dy*dy)**.5
                q, r = dx*norm, dy*norm
                corners = [(x-q-r, y-r+q), (u+q-r, v+r+q), (u+q+r, v+r-q), (x-q+r, y-r-q)]
                metal.quad('242429', [(-24.15+idx*1.4+i*.111, 43.23, 29.78-j*.115)
                                      for i, j in corners])


def service_walls():
    # The unseen rear service facade follows the mill's long window rhythm.
    for f, length, n in ((Face(76.4, -41.56, -1, 0), 157, 18),
                         (Face(-80.53, -41.56, 0, 1), 64.56, 8),
                         (Face(76.4, -7, 0, -1), 34.56, 4)):
        for y in (5.8, 10.5, 16.7, 21.5, 26.3):
            f.panel(metal, FRAME, 0, length, y, y+1.44, .03)
            for i in range(n):
                u = i*length/n
                panes(f, u, u+length/n, y+.1, y+1.34, 3, .085, .065, UPPER)
        for i in range(n+1):
            x = i*length/n
            f.block(masonry, 'c4bdb0', x-.25, x+.25, BASE, ROOF, .38)
            f.panel(metal, '918f88', x-.05, x+.05, 4.1, 29.25, .465)
        f.block(metal, SILL, 0, length, 28.88, ROOF, .395)
        for i in range(1, n, 5):
            x = i*length/n+1.3
            f.panel(metal, '727571', x, x+5, .1, 7.34, .14)
            f.block(metal, '9c9d92', x-.2, x+5.2, 7.34, 7.63, 1.47)
            for k in range(6):
                f.panel(metal, '575d5e', x, x+5, 4.84+.4*k, 4.92+.4*k, .2)


def roof():
    # Recess the roof behind the coping. The central skylight is a visual
    # approximation of the atrium and visible roof glazing.
    box(metal, '767d80', -80.6, 76.45, -41.55, 5.54, 28.72, 29.11)
    box(metal, '767d80', -80.6, 67.72, 5.54, 11.53, 28.72, 29.11)
    box(metal, '767d80', -80.6, -16.42, 11.53, 42.46, 28.72, 29.11)
    box(metal, '636d6e', -21, 6, -24, -2.1, 29.11, 30.36)
    for i in range(12):
        for j in range(8):
            x, z = -21+i*2.25, -24+j*2.73
            glass.quad(rng.choice(('78929a', '66868e', '67838b')),
                       [(x+.09, z+2.63, 30.41), (x+2.17, z+2.63, 30.41),
                        (x+2.17, z+.1, 30.41), (x+.09, z+.1, 30.41)])
    for x, z, w, d in [(-39, 13, 12, 11), (-68, -32, 10, 18), (19, -17, 32, 7), (57, -36, 12, 13)]:
        box(masonry, 'b2ab9f', x, x+w, z, z+d, 29.11, 31.82)
        box(metal, '565f60', x-.16, x+w+.16, z-.16, z+d+.16, 31.82, 32.06)
        for j in range(5):
            world.panel(metal, '585d5b', x+1, x+w-1, 29.48+j*.37, 29.71+j*.37, z+d+.06)
    for x, z, dx, dz, length in ((-80.2, 42.34, 1, 0, 63), (-16.68, 42, 0, -1, 24),
                                (2, 11.35, 1, 0, 65), (75, -41, -1, 0, 154)):
        f = Face(x, z, dx, dz)
        div = int(length/3)
        for i in range(div+1):
            u = i*length/div
            f.panel(metal, '838888', u-.043, u+.043, 29.08, 30.17, .1)
        f.block(metal, 'ada99f', 0, length, 30.11, 30.19, .18, .06, True)


def stairwell():
    box(masonry, 'b6a69c', -81, -70.36, 23, 43, BASE, 32.56)
    box(metal, '989493', -81, -70.36, 23, 43, 32.56, 33)
    face = Face(-81, 43)
    for k in range(29):
        y = k*1.15-.35
        face.panel(masonry, '978c85', 0, 10.62, y, y+.045, .045)
    face.panel(metal, FRAME, 1.73, 4.58, -1.96, 31.87, .08)
    for k in range(21):
        y = k*1.59-1.84
        panes(face, 1.82, 4.49, y, y+1.49, 2, .135, .12, LOWER)
    for x in (1.63, 4.58):
        face.block(masonry, 'd3c6bb', x, x+.095, -1.98, 31.94, .28)


def envelope():
    box(masonry, 'c8c3b8', -80.53, 76.4, -41.56, 5.5, BASE, 28.96)
    box(masonry, 'c8c3b8', -80.53, 67.53, 5.5, 11.49, BASE, 28.96)
    box(masonry, 'c8c3b8', -80.53, -16.5, 11.49, 42.4, BASE, 28.96)
    box(masonry, 'bcb4a5', 76.4, 86.5, -7, 5.67, BASE, 29.2)
    front = Face(-70.36, 42.4)
    gallery(front, 53.86, 6, (3, 4, 5), (4,), (5,))
    gallery(Face(-16.5, 42.4, 0, -1), 30.91, 3, (0,), (), ())
    gallery(Face(1.12, 11.49), 66.41, 7, (1, 2, 3), (2,), ())
    # The parking apron is below the main entrance. Extend the north
    # plinth down behind the parked cars and carry the window bays into it.
    for i in range(6):
        x = i*53.86/6
        low = -2.83+.46*i
        front.panel(masonry, '837c73', x, x+8.96, BASE, .035, .03)
        front.panel(metal, '4a5456', x+.43, x+8.6, low, .03, .13)
        for j in range(7):
            left = x+.57+1.15*j
            front.panel(glass, '28393d', left, left+1.08, low+.08, -.065, .21)
    doors(front, 44.87, .96, -.5)
    atrium()
    letters()
    stairwell()
    service_walls()
    roof()


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    world = Face(0, 0)
    masonry = Finish('Factory concrete and brick', .82)
    metal = Finish('Mill steel', .49, .29)
    glass = Finish('Atrium glass', .26, .23)
    lit = Finish('Occupied windows glow', .33, .13, (.59, .39, .17))
    envelope()
    for material in (masonry, metal, glass, lit):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(FILE), export_yup=True, export_format='GLB',
                              export_animations=False, export_vertex_color='ACTIVE')
