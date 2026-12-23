"""Shared Blender facade primitives extracted from the original gen_ddp.py.

Coordinates passed to Batch are in the game frame (X east, Y up, Z south).
"""
import math


def rgb(base, k):
    return tuple(max(0, min(255, round(v*k))) for v in base)


class Batch:
    """A single indexed mesh with smooth seams, optional tiling UVs and baked color."""
    def __init__(self, name, rough, metal):
        self.name, self.rough, self.metal = name, rough, metal
        self.vertices, self.faces, self.colors, self.uvs = [], [], [], []

    def vertex(self, p, color):
        x, y, z = p
        self.vertices.append((x, -z, y))
        self.colors.append((*color, 1))
        return len(self.vertices) - 1

    def quad(self, points, color):
        self.faces.append(tuple(self.vertex(p, color) for p in points))

    def panel(self, points, left=0, right=1, low=.02, high=.02):
        self.quad(points, (1, 1, 1))
        self.uvs.extend([(left, low), (right, low), (right, high), (left, high)])

    def grid(self, rows, u_repeat=1, closed=True):
        # Every row wraps to the start and shares the seam normals. UVs are
        # per face corner, avoiding both coincident rings and wrapping cracks.
        ids = [[self.vertex(pt, color) for pt, color in row] for _, row in rows]
        for j in range(len(rows)-1):
            lower, upper = ids[j], ids[j+1]
            bottom, top = rows[j][0], rows[j+1][0]
            count = len(lower) if closed else len(lower)-1
            for i in range(count):
                q = (i+1) % len(lower)
                self.faces.append((lower[i], lower[q], upper[q], upper[i]))
                repeat = u_repeat[j] if isinstance(u_repeat, list) else u_repeat
                u, v = i*repeat/count, (i+1)*repeat/count
                self.uvs.extend([(u, bottom), (v, bottom), (v, top), (u, top)])
        return ids[-1]

    def emit(self, folder, textures=None, strength=0):
        import bpy

        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.polygons.foreach_set('use_smooth', [True]*len(self.faces))
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        attr.data.foreach_set('color', [c for rgba in self.colors for c in rgba])
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        shader = nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = self.rough
        shader.inputs['Metallic'].default_value = self.metal
        if textures:
            assert len(self.uvs) == len(mesh.loops)
            uv = mesh.uv_layers.new(name='Skin')
            uv.data.foreach_set('uv', [c for pair in self.uvs for c in pair])
            for key, image, dest in zip(('day','night'), textures,
                                        (shader.inputs['Base Color'], shader.inputs['Emission Color'])):
                path = folder / (self.name + '-' + key + '.png')
                image.save(path)
                tex = nodes.new('ShaderNodeTexImage')
                tex.image = bpy.data.images.load(str(path))
                links.new(tex.outputs['Color'], dest)
            shader.inputs['Emission Strength'].default_value = strength
        else:
            vcol = nodes.new('ShaderNodeVertexColor')
            vcol.layer_name = 'Color'
            links.new(vcol.outputs['Color'], shader.inputs['Base Color'])
        mesh.materials.append(mat)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)


def spline(points, t):
    from mathutils import Vector

    k = int(t) % len(points)
    u = t-math.floor(t)
    a, b, c, d = (Vector(points[(k+q) % len(points)]) for q in (-1, 0, 1, 2))
    return b + .5*u*((c-a) + u*((2*a-5*b+4*c-d) + u*(3*b-a-3*c+d)))


def shade(value):
    return (value,) * 3


def beam(batch, a, b, w, d, color):
    from mathutils import Vector

    a, b = Vector(a), Vector(b)
    v = (b-a).normalized()
    ref = Vector((0,1,0)) if abs(v.y) < .96 else Vector((0,0,1))
    side = v.cross(ref).normalized() * w/2
    out = v.cross(side).normalized() * d/2
    ring = [side+out, -side+out, -side-out, side-out]
    for i in range(4):
        c, e = ring[i-1], ring[i]
        batch.quad((a+c, a+e, b+e, b+c), color)
    batch.quad([a+q for q in reversed(ring)], color)
    batch.quad([b+q for q in ring], color)
