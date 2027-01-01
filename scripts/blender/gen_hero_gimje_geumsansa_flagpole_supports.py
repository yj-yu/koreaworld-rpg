"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from math import pi, sqrt
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'gimje-geumsansa-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')
BASE = .78
TOP = BASE + 3.55


def active(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=obj.modifiers[0].name)


def stone(center, size, bevel=.008, cuts=0, warp=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    mesh = obj.data
    for v in mesh.vertices:
        v.co = Vector(center) + Vector(size) * v.co
    if bevel:
        mod = obj.modifiers.new('Worn edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        active(obj)
    if cuts:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        edges = [e for e in bm.edges if e.calc_length() > 2*bevel]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=cuts, use_grid_fill=True)
        vertical = [e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).z) > .16]
        if vertical:
            bmesh.ops.subdivide_edges(bm, edges=vertical, cuts=3, use_grid_fill=True)
        bm.to_mesh(mesh)
        bm.free()
    if warp:
        for v in mesh.vertices:
            warp(v.co)
    mesh.update()
    return obj


def recess(obj, tool):
    mod = obj.modifiers.new('Pin seat', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = tool
    active(obj)
    bpy.data.objects.remove(tool, do_unlink=True)


def post(s):
    def shape(p):
        t = (p.z-BASE)/3.55
        u = (s*p.x-.28)/.39
        arc = max(0, min(1, (u-.13)/.87))
        drop = .32*(1-sqrt(1-arc*arc)) + .025*max(0, min(1, 12*(u-.63)))
        p.x -= s*.047*t*u
        p.y *= 1-.105*t
        p.z -= drop*max(0, 4*t-3)
        p += .0028*noise.noise_vector(p*14)

    core = stone((s*.475, 0, BASE+1.775), (.39, .56, 3.55), .012, 14, shape)
    for sign in (-1, 1):
        for x in (.316, .635):
            stone((s*x, sign*.28, BASE+1.775), (.052, .023, 3.55), .005, 3, shape)
    for y in (-.244, 0, .244):
        stone((s*.67, y, BASE+1.767), (.024, .055, 3.534), .005, 3, shape)
    recess(core, stone((s*.305, 0, TOP-.03), (.23, .126, .32), .005))
    recess(core, stone((s*.30, 0, BASE+1.84), (.25, .106, .11), .006))
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.053, depth=.25,
                                       location=(s*.30, 0, BASE+.63), rotation=(0, pi/2, 0))
    recess(core, bpy.context.object)


def panel(axis, sign, center, half):
    # Shallow paired ansang. The lobes are approximate, particularly on the ends.
    edge = [(-1, -.065), (1, -.065), (1, -.018), (.92, .002),
            (.88, .043), (.22, .043), (.10, .056), (0, .081)]
    edge += [(-x, z) for x, z in reversed(edge[2:-1])]
    points = []
    for offset in (-.015, .025):
        for x, z in edge:
            a = center+x*half
            b = sign*((1.016 if axis else .651)+offset)
            points.append((b, a, .58+z) if axis else (a, b, .58+z))
    n = len(edge)
    faces = [list(range(n)), list(reversed(range(n, 2*n)))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i, i+n, j+n, j))
    mesh = bpy.data.meshes.new('Panel cutter')
    mesh.from_pydata(points, [], faces)
    if sign == (-1 if not axis else 1):
        mesh.flip_normals()
    tool = bpy.data.objects.new('Relief', mesh)
    bpy.context.collection.objects.link(tool)
    return tool


def footing():
    def rough(p):
        d = noise.noise_vector(p*4)*.032 + noise.noise_vector(p*13)*.012
        if p.z < .001:
            d.z = 0
        p += d
        p.z = max(0, p.z)

    for s in (-1, 1):
        for a, b in zip([-1.95, -1.28, -.44, .54, 1.39], [-1.28, -.44, .54, 1.39, 1.95]):
            stone(((a+b)/2, s*1.24, .095), (b-a-.018, .62, .19), .052, 4, rough)
        stone((s*1.59, 0, .095), (.72, 1.86, .19), .05, 4, rough)
        stone((0, s*.725, .282), (1.61, .45, .214), .035, 4, rough)
        stone((s*1.028, 0, .282), (.444, 1.9, .214), .04, 5, rough)
    stone((0, 0, .09), (2.45, 1.85, .18), .018)
    stone((0, 0, .28), (1.62, 1.01, .20), .025)
    # Offset joint visible beside the pole seat.
    for a, b in [(-1.04, .242), (.254, 1.04)]:
        for z, h, inset in [(.424, .068, .01), (.58, .25, .024), (.739, .082, 0)]:
            left = a+inset if a < 0 else a
            right = b-inset if b > 1 else b
            slab = stone(((left+right)/2, 0, z), (right-left, 1.35-2*inset, h), .012, 3)
            if h == .25:
                for center in (-.485, .485):
                    if center+.385 > left and center-.385 < right:
                        for sign in (-1, 1):
                            recess(slab, panel(0, sign, center, .385))
                    recess(slab, panel(1, -1 if a < 0 else 1, center*.64, .218))
    for sign in (-1, 1):
        for x in (-.966, 0, .966):
            stone((x, sign*.652, .58), (.094, .025, .252))
        for y in (-.609, 0, .609):
            stone((sign*1.016, y, .58), (.026, .085, .252))
    stone((0, 0, BASE+.017), (1.41, .64, .045), .01, 3)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.254, depth=.072, location=(0, 0, BASE+.062))
    bpy.ops.mesh.primitive_torus_add(major_radius=.226, minor_radius=.019, major_segments=48,
                                    minor_segments=8, location=(0, 0, BASE+.098))


def build():
    noise.seed_set(31)
    footing()
    post(-1)
    post(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = next(o for o in bpy.context.scene.objects if not o.location.length)
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = ID
    mesh = obj.data
    mat = bpy.data.materials.new('Granite')
    mat.use_nodes = True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .94
    mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.set_sharp_from_angle(angle=.72)
    colors = mesh.color_attributes.new(name='Stone', type='FLOAT_COLOR', domain='POINT')
    for v, c in zip(mesh.vertices, colors.data):
        p = v.co
        n = noise.noise(p*5)
        k = .37 + .10*noise.noise(p*32) + .10*n - .09*max(0, 1-p.z)
        moss = max(0, 1-p.z/.85)*(.13+.12*n)
        c.color = (k-moss*.55, k*.97-moss*.4, k*.94-moss, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_animations=False)


def review(render):
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()

    def ray(pos, direction):
        ok, hit, *_ = scene.ray_cast(deps, pos, direction)
        assert ok, pos
        return hit

    for s in (-1, 1):
        def inner(y, z):
            return s*ray((0, y, BASE+z), (s, 0, 0)).x
        for z in (.3, 1.3, 3.1):
            assert abs(inner(0, z)-.28) < .006
        for z in (.63, 1.84, 3.48):
            assert .41 < inner(0, z) < .43
            assert inner(.08, z) < .29
        assert inner(.045, .675) < .29
        assert inner(.045, 1.885) > .41
        heights = [ray((s*x, .12, 5), (0, 0, -1)).z for x in (.32, .44, .55, .61)]
        print('Crown', s, heights)
        assert abs(heights[0]-TOP) < .005 and all(a > b for a, b in zip(heights, heights[1:]))
        assert heights[-1] < TOP-.19
        for x in (-.485, .485):
            assert abs(ray((x, s*2, .58), (0, -s, 0)).y*s-.636) < .002
            assert abs(ray((s*2, x*.64, .58), (-s, 0, 0)).x*s-1.001) < .002
    print('Paired crowns and three socket profiles passed')
    if not render:
        return
    (ROOT / 'audit/regional-landmarks').mkdir(parents=True, exist_ok=True)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 5
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (.82, .89, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=300)
    scene.view_settings.exposure = .12
    bpy.ops.object.light_add(type='SUN', location=(5, -2, 6))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
    sun.data.energy = 3.8
    sun.data.angle = .16
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    scene.render.resolution_x = 760
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = 'JPEG'
    for view, eye, target, scale in [('approach', (-.15, -10.8, 1.5), (0, 0, 2.12), 6.0),
                                     ('oblique', (-5, -6, 2.1), (0, 0, 2.12), 6.25),
                                     ('sockets', (2.6, -3.9, 2.1), (-.34, 0, 1.97), 2.9)]:
        cam.location = eye
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.data.type = 'PERSP' if view == 'approach' else 'ORTHO'
        cam.data.lens = 65
        cam.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / 'audit/regional-landmarks' / f'{ID}-{view}.jpg')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if args in (['review'], ['check']):
        review(render=args == ['review'])
    elif not args:
        GLB.parent.mkdir(parents=True, exist_ok=True)
        build()
        subprocess.run(['node', 'scripts/watermark-assets.mjs', '--file', str(GLB)],
                       cwd=ROOT, check=True)
    else:
        raise SystemExit('Expected -- check or -- review, or no arguments to build the GLB')
