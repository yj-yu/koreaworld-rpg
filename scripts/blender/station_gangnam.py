"""Blender mesh tools shared by the two Gangnam station district tower generators.

Coordinates are local game metres (Y up, Z south). The exporter changes the
basis once. Glass gradients and occupancy are baked, with no alpha sorting,
lights, texture fetches, or per-window transforms in the game.
"""
from functools import lru_cache
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector


@lru_cache(None)
def linear(rgb):
    def channel(c):
        return c/12.92 if c < .04045 else ((c+.055)/1.055)**2.4
    return tuple(channel(((rgb >> shift) & 255)/255) for shift in (16, 8, 0)) + (1.,)


def mix(a, b, t):
    return tuple(x+(y-x)*t for x, y in zip(linear(a), linear(b)))


class Batch:
    def __init__(self, name, rough, metal, light=None):
        self.name, self.rough, self.metal, self.light = name, rough, metal, light
        self.vertices, self.faces, self.colours = [], [], []
        self.smooth = []
        self.solids = []

    def smooth_patch(self, points, faces, colours):
        # Adjacent faces share vertices only within this patch. The adjoining
        # architecture and trunks keep their hard edges and original normals.
        start = len(self.vertices)
        self.vertices.extend((x, -z, y) for x, y, z in points)
        self.colours.extend(colours)
        self.smooth.extend(range(len(self.faces), len(self.faces) + len(faces)))
        self.faces.extend([start+i for i in face] for face in faces)

    def face(self, points, colour, upper=None):
        n = len(points)
        v = len(self.vertices)
        self.faces.append(range(v, v+n))
        self.vertices.extend((x, -z, y) for x, y, z in points)
        base = linear(colour) if isinstance(colour, int) else colour
        if upper is None:
            self.colours.extend([base]*n)
        else:
            top = linear(upper) if isinstance(upper, int) else upper
            self.colours.extend((base, base, top, top))

    def box(self, x, z, w, d, lo, hi, colour):
        a, b = x-w/2, x+w/2
        c, f = z-d/2, z+d/2
        ring = [(b, c), (a, c), (a, f), (b, f)]
        self.solids.append((a,b,-f,-c,lo,hi))
        for i, (u, v) in enumerate(ring):
            p, q = ring[i-1]
            self.face([(p, lo, q), (u, lo, v), (u, hi, v), (p, hi, q)], colour)
        self.face([(u, hi, v) for u, v in ring], colour)
        self.face([(u, lo, v) for u, v in reversed(ring)], colour)

    def rod(self, a, b, r, colour):
        a, b = Vector(a), Vector(b)
        axis = (b-a).normalized()
        u = axis.orthogonal().normalized() * r
        v = axis.cross(u)
        offsets = [u, v, -u, -v]
        for i, p in enumerate(offsets):
            q = offsets[i-1]
            self.face([a+q, a+p, b+p, b+q], colour)

    def emit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        for face in self.smooth:
            mesh.polygons[face].use_smooth = True
        colour = mesh.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
        colour.data.foreach_set('color', [x for rgba in self.colours for x in rgba])
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        shader = mat.node_tree.nodes['Principled BSDF']
        shader.inputs['Metallic'].default_value = self.metal
        shader.inputs['Roughness'].default_value = self.rough
        attr = mat.node_tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name = 'Col'
        mat.node_tree.links.new(attr.outputs['Color'], shader.inputs['Base Color'])
        if self.light:
            shader.inputs['Emission Color'].default_value = (*self.light, 1.)
            shader.inputs['Emission Strength'].default_value = 1.
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        mesh.calc_loop_triangles()
        print(self.name, len(mesh.loop_triangles), 'tris')


class Wall:
    """u goes right as viewed from outside. Offset is positive toward the street."""
    def __init__(self, x, z, side, width):
        self.x, self.z, self.width = x, z, width
        self.dx, self.dz = dict(N=(0, -1), E=(1, 0), S=(0, 1), W=(-1, 0))[side]
        self.side = side

    def at(self, u, y, offset=0):
        return (self.x+self.dz*u+self.dx*offset, y, self.z-self.dx*u+self.dz*offset)

    def panel(self, mat, a, b, lo, hi, colour, top=None, off=0):
        p = self.at
        mat.face([p(a, lo, off), p(b, lo, off), p(b, hi, off), p(a, hi, off)], colour, top)

    def block(self, mat, u, width, lo, hi, back, front, colour):
        x, _, z = self.at(u, 0, (back+front)/2)
        w, d = (width, front-back) if self.dz else (front-back, width)
        mat.box(x, z, w, d, lo, hi, colour)

    def fin(self, mat, u, half, lo, hi, depth, colour, horizontal=False):
        # Folded extrusion. Its back and ends touch adjacent framing.
        a, b = u-half, u+half
        p = self.at
        self.panel(mat, a, b, lo, hi, colour, off=depth)
        if horizontal:
            mat.face([p(a, lo), p(b, lo), p(b, lo, depth), p(a, lo, depth)], colour)
            mat.face([p(a, hi, depth), p(b, hi, depth), p(b, hi), p(a, hi)], colour)
        else:
            mat.face([p(a, lo), p(a, lo, depth), p(a, hi, depth), p(a, hi)], colour)
            mat.face([p(b, lo, depth), p(b, lo), p(b, hi), p(b, hi, depth)], colour)

    def cylinder(self, mat, u, depth, radius, lo, hi, colour, count=12, caps=True):
        p = lambda i, y: self.at(u+radius*sin(tau*i/count), y, depth+radius*cos(tau*i/count))
        for i in range(count):
            mat.face([p(i-1, lo), p(i, lo), p(i, hi), p(i-1, hi)], colour)
        if caps:
            mat.face([p(i, hi) for i in range(count)], colour)
            mat.face([p(i, lo) for i in reversed(range(count))], colour)


def walls(x, z, w, d):
    return (Wall(x, z-d/2, 'N', w), Wall(x+w/2, z, 'E', d),
            Wall(x, z+d/2, 'S', w), Wall(x-w/2, z, 'W', d))


class Tower:
    def __init__(self):
        self.glass = Batch('Curtain_Glass', .20, .37)
        self.metal = Batch('Anodized_Aluminium', .32, .55)
        self.stone = Batch('Granite', .75, .04)
        self.cool = Batch('Office_Glow', .20, .37, (.43, .57, .71))
        self.warm = Batch('Lobby_Glow', .20, .37, (.95, .74, .46))

    def office(self, wall, rng, lo, hi, floors, vertical=False, grid=None):
        """Contiguous panes with floor-level spandrels, daylight gradient and
        clusters of windows split along the same shared mullion grid at night.
        """
        width = wall.width
        n = grid*6 if grid else round(width/1.62)
        pitch, rise = width/n, (hi-lo)/floors
        shade = wall.side in 'EW'
        low, high = (0x142C40, 0x6296BF) if shade else (0x264152, 0x8EB5CE)
        if vertical:
            low, high = (0x223D4A, 0x98BDCD) if shade else (0x36505C, 0xB2CBDA)
        if grid:
            low, high = (0x123340, 0x256895) if shade else (0x224551, 0x488CB3)
        for i in range(floors):
            y = lo+i*rise
            t = min(.97, (y/210)**.78)*rng.uniform(.72, 1.)
            # Light shelves separate the stacked horizontal volumes. The
            # orthogonal glazed spine reads as continuous vertical ribbons.
            sill = rise*(.13 if grid else .065 if vertical else .19)
            wall.panel(self.metal if not vertical else self.glass, -width/2, width/2,
                       y, y+sill, 0x233442 if vertical else 0x51606B,
                       mix(low, high, t) if vertical else 0xA1A3A0 if grid else 0xADC6D3)
            # Occupancy is baked by floor and tenancy. A lit bay only
            # illuminates the clear opening above a desk-height panel.
            occupancy = rng.choice((.035, .08, .14, .22, .31, .48))
            j = 0
            while j < n:
                k = min(n, j+rng.randint(2, 6))
                mat = self.glass
                if rng.random() < occupancy and i < floors-1:
                    mat = self.cool if rng.random() < .75 else self.warm
                tone = min(1, t*rng.uniform(.75, 1.15))
                start, end = j*pitch-width/2, k*pitch-width/2
                if mat is self.glass:
                    wall.panel(mat, start, end, y+sill, y+rise,
                               mix(low, high, tone*.72), mix(low, high, tone))
                else:
                    desk = y+rise*rng.choice((.38, .44, .58, .67))
                    wall.panel(self.glass, start, end, y+sill, desk,
                               mix(low, high, tone*.72), mix(low, high, tone*.84))
                    wall.panel(mat, start, end, desk, y+rise,
                               mix(low, high, tone*.84), mix(low, high, tone))
                j = k
        for j in range(n+1):
            u = j*pitch-width/2
            if grid and j % 6 == 0:
                wall.block(self.stone, u, .62, lo, hi, -.08, .24, 0xB3ADA3)
            elif vertical:
                wall.fin(self.metal, u, .075, lo, hi, .33, 0xB8CDD6)
            else:
                wall.panel(self.metal, u-.044, u+.044, lo, hi, 0x334651, off=.09)
        if not grid and not vertical:
            for j in range(floors):
                y = lo+j*rise
                wall.fin(self.metal, 0, width/2, y+.15, y+.37, .33, 0xB6CAD7, horizontal=True)

    def omit_enclosed_faces(self):
        # Batch.box is closed and opaque. A planar face is hidden if all
        # its vertices are strictly inside one such convex solid. The margin
        # covers quantization. Keep contact faces and narrow visible seams.
        batches = (self.glass, self.metal, self.stone, self.cool, self.warm)
        solids = [box for batch in batches for box in batch.solids]
        for batch in batches:
            kept, smooth = [], []
            soft = set(batch.smooth)
            for index, face in enumerate(batch.faces):
                xx, yy, zz = zip(*(batch.vertices[i] for i in face))
                x0, x1, y0, y1, z0, z1 = min(xx), max(xx), min(yy), max(yy), min(zz), max(zz)
                if any(a+.024 < x0 and x1 < b-.024 and c+.024 < y0 and y1 < d-.024 and
                       lo+.024 < z0 and z1 < hi-.024 for a,b,c,d,lo,hi in solids):
                    continue
                if index in soft:
                    smooth.append(len(kept))
                kept.append(face)
            batch.faces, batch.smooth = kept, smooth

    def export(self, stem):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        out = Path(__file__).resolve().parents[2] / 'public/models/heroes'
        out.mkdir(parents=True, exist_ok=True)
        for batch in (self.glass, self.metal, self.stone, self.cool, self.warm):
            batch.emit()
        bpy.ops.export_scene.gltf(
            filepath=str(out/(stem+'.glb')), export_format='GLB', export_yup=True,
            export_apply=True, export_normals=True, export_attributes=True,
            export_materials='EXPORT', export_texcoords=False, export_tangents=False,
            export_lights=False, export_cameras=False, export_animations=False)
