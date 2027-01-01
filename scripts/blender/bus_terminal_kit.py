"""Shared parts for the Dong Seoul and Nambu terminal models. Units are metres.

Local frame: +X is right and +Z is out when facing the main front, +Y is up.
Four vertex-coloured materials, no textures. The two glow materials keep an
ordinary daytime colour and only shine at night.
"""
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from terminal_letters import TYPE, R, O, chevron, rect

_JONG = [R(4.2, 5.2, 1.6, 1.5), R(0, 4.1, 10, 1.1), O(5, 1.8, 3.6, 1.8, 1.1)]
_A = [R(7.4, 4.7, 1.5, 5.3), R(8.9, 6.8, 1.1, 1.1)]
HANGUL = {
    **TYPE,
    '동': [[[(1, 6.7), (9, 6.7), (9, 7.8), (2.6, 7.8), (2.6, 8.9), (9, 8.9), (9, 10), (1, 10)]], *_JONG],
    '종': [R(1, 8.9, 8, 1.1), [chevron(.8, 6.5, 8.4, 2.4)], *_JONG],
    '합': [R(2, 9.2, 3.2, .8), R(.4, 7.9, 6.2, .9), O(3.5, 6.2, 2.5, 1.45, .95), *_A,
           R(1.8, 0, 1.4, 4), R(6.8, 0, 1.4, 4), R(3.2, 1.9, 3.6, .9), R(3.2, 0, 3.6, 1)],
    '남': [[[(.6, 5.6), (6, 5.6), (6, 6.9), (2.1, 6.9), (2.1, 9.8), (.6, 9.8)]], *_A,
           [rect(2, 0, 6.9, 4), rect(3.5, 1.1, 3.9, 1.8)[::-1]]],
    '부': [R(1.4, 5.8, 1.5, 4.2), R(7.1, 5.8, 1.5, 4.2), R(2.9, 7.7, 4.2, 1), R(2.9, 5.8, 4.2, 1.1),
           R(0, 3.7, 10, 1.3), R(4.2, 0, 1.6, 3.7)],
    '타': [TYPE['터'][0], R(7, 0, 1.7, 10), R(8.7, 4.3, 1.3, 1.5)],
    '는': [[[(1.2, 7), (9, 7), (9, 8.2), (2.7, 8.2), (2.7, 10), (1.2, 10)]], R(0, 4.6, 10, 1.2),
           [[(1.2, 0), (9, 0), (9, 1.2), (2.7, 1.2), (2.7, 3.4), (1.2, 3.4)]]],
    '곳': [[[(1.4, 8.8), (7.3, 8.8), (7.3, 7), (8.8, 7), (8.8, 10), (1.4, 10)]],
           R(4.2, 5.6, 1.5, 2.2), R(0, 4.5, 10, 1.1), [chevron(1, 0, 8, 3.9)]],
    '표': [R(1, 8.9, 8, 1.1), R(1, 6.4, 8, 1), R(2.9, 7.4, 1.3, 1.5), R(5.8, 7.4, 1.3, 1.5),
           R(2.6, 1.6, 1.4, 3.2), R(6, 1.6, 1.4, 3.2), R(0, .3, 10, 1.3)],
    '소': [[chevron(.5, 5.2, 9, 4.8)], R(4.2, 1.3, 1.6, 3.4), R(0, 0, 10, 1.3)],
}


def tone(color, shade=1.):
    if not isinstance(color, int):
        return tuple(min(1, c*shade) for c in color)
    return tuple(min(1, shade*(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4))
                 for c in (v/255 for v in color.to_bytes(3, 'big')))


class Part:
    """A material. Faces keep their own corners, so every edge stays crisp."""
    def __init__(self, name, rough, metal, glow=None, power=1.6):
        self.name, self.rough, self.metal, self.glow, self.power = name, rough, metal, glow, power
        self.verts, self.faces, self.colors = [], [], []

    def face(self, points, color, shade=1.):
        base = len(self.verts)
        shades = shade if isinstance(shade, (list, tuple)) else [shade]*len(points)
        self.verts += [(x, -z, y) for x, y, z in points]
        self.colors += [tone(color, s) for s in shades]
        self.faces.append(tuple(range(base, base+len(points))))

    def box(self, x0, x1, y0, y1, z0, z1, color, skip='', shade=1.):
        """Skip hidden sides by letter: l r (x), b t (y), k f (z)."""
        a, b, c, d = (x0, y0), (x1, y0), (x1, y1), (x0, y1)
        lo, hi = .88*shade, shade
        sides = {
            'f': ([(x, y, z1) for x, y in (a, b, c, d)], (lo, lo, hi, hi)),
            'k': ([(x, y, z0) for x, y in (b, a, d, c)], (lo, lo, hi, hi)),
            'r': ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], (lo, lo, hi, hi)),
            'l': ([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], (lo, lo, hi, hi)),
            't': ([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], (hi,)*4),
            'b': ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (.7*shade,)*4),
        }
        for key, (points, shades) in sides.items():
            if key not in skip:
                self.face(points, color, shades)

    def lid(self, outline, y, color, shade=1., down=False):
        """Horizontal cap over any simple outline of (x, z)."""
        points = [Vector((x, z, 0)) for x, z in outline]
        for tri in tessellate_polygon([points]):
            a, b, c = (outline[i] for i in tri)
            up = (b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]) > 0
            tri = (a, b, c) if up != down else (a, c, b)
            self.face([(x, y, z) for x, z in tri], color, shade)

    def drum(self, x, z, r, y0, y1, color, n=10, top=True):
        ring = [(x+r*math.cos(2*math.pi*i/n), z+r*math.sin(2*math.pi*i/n)) for i in range(n)]
        for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]):
            self.face([(c, y0, d), (a, y0, b), (a, y1, b), (c, y1, d)], color, (.85, .85, 1, 1))
        if top:
            self.lid(ring, y1, color, 1.05)

    def object(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        layer = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
        for loop, item in zip(mesh.loops, layer.data):
            item.color = (*self.colors[loop.vertex_index], 1)
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        shader = mat.node_tree.nodes['Principled BSDF']
        shader.inputs['Roughness'].default_value = self.rough
        shader.inputs['Metallic'].default_value = self.metal
        if self.glow:
            shader.inputs['Emission Color'].default_value = (*self.glow, 1)
            shader.inputs['Emission Strength'].default_value = self.power
        tint = mat.node_tree.nodes.new('ShaderNodeVertexColor')
        tint.layer_name = 'Color'
        mat.node_tree.links.new(tint.outputs['Color'], shader.inputs['Base Color'])
        mat.use_backface_culling = True
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return sum(len(f)-2 for f in self.faces)


class Wall:
    """A vertical plane from a to b as (x, z). Outside is on the right hand
    of someone walking from b to a, so an outline runs anticlockwise from above."""
    def __init__(self, a, b):
        self.a = a
        self.w = math.dist(a, b)
        self.r = ((b[0]-a[0])/self.w, (b[1]-a[1])/self.w)
        self.o = (-self.r[1], self.r[0])

    def __call__(self, u, y, d=0):
        return (self.a[0]+u*self.r[0]+d*self.o[0], y, self.a[1]+u*self.r[1]+d*self.o[1])

    def rect(self, part, u0, u1, y0, y1, d, color, shade=1.):
        if u1-u0 > 1e-4 and y1-y0 > 1e-4:
            part.face([self(u0, y0, d), self(u1, y0, d), self(u1, y1, d), self(u0, y1, d)], color, shade)

    def bar(self, part, u0, u1, y0, y1, d0, d1, color, ends='lrtb'):
        """A projecting member. Its back is always hidden."""
        self.rect(part, u0, u1, y0, y1, d1, color)
        p = self
        if 'l' in ends: part.face([p(u0,y0,d0), p(u0,y0,d1), p(u0,y1,d1), p(u0,y1,d0)], color, .85)
        if 'r' in ends: part.face([p(u1,y0,d1), p(u1,y0,d0), p(u1,y1,d0), p(u1,y1,d1)], color, .85)
        if 't' in ends: part.face([p(u0,y1,d1), p(u1,y1,d1), p(u1,y1,d0), p(u0,y1,d0)], color, 1.05)
        if 'b' in ends: part.face([p(u0,y0,d0), p(u1,y0,d0), p(u1,y0,d1), p(u0,y0,d1)], color, .65)

    def reveal(self, part, u0, u1, y0, y1, depth, color):
        p, d = self, -depth
        part.face([p(u0,y0,0), p(u1,y0,0), p(u1,y0,d), p(u0,y0,d)], color, .95)
        part.face([p(u0,y1,d), p(u1,y1,d), p(u1,y1,0), p(u0,y1,0)], color, .5)
        part.face([p(u0,y0,0), p(u0,y0,d), p(u0,y1,d), p(u0,y1,0)], color, .72)
        part.face([p(u1,y0,d), p(u1,y0,0), p(u1,y1,0), p(u1,y1,d)], color, .72)

    def text(self, part, words, u, y, size, d, depth, color, pitch=1.12, side=None):
        """Raised Korean letters, centred at u, y."""
        step = size*pitch
        chars = list(words)
        widths = [.55 if c == ' ' else 1 for c in chars]
        at = u-step*sum(widths)/2
        for char, w in zip(chars, widths):
            mid = at+step*w/2
            at += step*w
            if char == ' ':
                continue
            for loops in HANGUL[char]:
                loops = [[(mid+(a-5)*size/10, y+(b-5)*size/10) for a, b in loop] for loop in loops]
                flat = [q for loop in loops for q in loop]
                for tri in tessellate_polygon([[Vector((*q, 0)) for q in loop] for loop in loops]):
                    a, b, c = (flat[i] for i in tri)
                    turn = (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
                    if abs(turn) < 1e-9:
                        continue
                    part.face([self(*q, d+depth) for q in ((a, b, c) if turn > 0 else (a, c, b))], color)
                if side is None:
                    continue
                for loop in loops:
                    for p, q in zip(loop, loop[1:]+loop[:1]):
                        part.face([self(*p, d), self(*q, d), self(*q, d+depth), self(*p, d+depth)][::-1], side)

    def number(self, part, value, u, y, size, d, color):
        curve = bpy.data.curves.new('n', 'FONT')
        curve.body, curve.resolution_u, curve.fill_mode = str(value), 1, 'FRONT'
        curve.offset = .012
        obj = bpy.data.objects.new('n', curve)
        bpy.context.collection.objects.link(obj)
        done = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = done.to_mesh()
        xs = [v.co.x for v in mesh.vertices]
        ys = [v.co.y for v in mesh.vertices]
        k = size/(max(ys)-min(ys))
        cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            a, b, c = [(u+(xs[i]-cx)*k, y+(ys[i]-cy)*k) for i in tri.vertices]
            turn = (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
            if abs(turn) > 1e-9:
                part.face([self(*q, d) for q in ((a, b, c) if turn > 0 else (a, c, b))], color)
        done.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)


def write(name, parts):
    """Export, quantize to 16 bit and add the project watermark."""
    out = ROOT/'public/models/heroes'/(name+'.glb')
    total = 0
    for part in parts:
        n = part.object()
        total += n
        print(f'  {part.name}: {n} triangles')
    print(f'[{name}] {total} triangles, {len(parts)} draws')
    assert total <= 12000 and len(parts) <= 4
    with tempfile.TemporaryDirectory() as temp:
        raw = str(Path(temp)/'raw.glb')
        bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_yup=True, export_normals=True,
            export_texcoords=False, export_animations=False, export_materials='EXPORT')
        subprocess.run([str(ROOT/'node_modules/.bin/gltfpack'), '-i', raw, '-o', str(out),
                        '-vp', '16', '-kn', '-km'], check=True)
    subprocess.run(['node', 'scripts/watermark-assets.mjs', '--file', str(out)], cwd=ROOT, check=True)
    print(f'[{name}] {out.stat().st_size} bytes')
