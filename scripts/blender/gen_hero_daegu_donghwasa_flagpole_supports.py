"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'daegu-donghwasa-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')


def pillar(side):
    vertices, faces = [], []
    # Interpolate between the arrises, retaining the narrow ridge on the outer face.
    levels = [(0, 0), (1.195, 0), (1.205, .012), (2.145, .012),
              (2.155, 0), (2.88, 0), (3.12, 0)]
    for a, b in zip(levels, levels[1:]):
        count = max(1, round((b[0]-a[0])/.032))
        for i in range(count + int(b == levels[-1])):
            z, recess = [u+(v-u)*i/count for u, v in zip(a, b)]
            t = z/3.1
            w, d = .34-.035*t-recess, .38-.045*t-recess
            half = [(0, -d+.018, 1), (.018, -d, 8), (w-.047, -d, 2),
                    (w-.018, -d+.029, 9), (w-.018, -.046, 2), (w, 0, 2)]
            profile = half + [(x, -y, n) for x, y, n in reversed(half[:-1])]
            divisions = [p[2] for p in half] + [9, 2, 8, 1, 20]
            ring = []
            for p, q, n in zip(profile, profile[1:]+profile[:1], divisions):
                for j in range(n):
                    x, y = [u+(v-u)*j/n for u, v in zip(p[:2], q[:2])]
                    point = Vector((side*(.33+x), y, z))
                    for axis in range(3):
                        if axis == 2 and z == 0:
                            continue
                        point[axis] += .003*noise.noise(point*15+Vector((axis*4, 0, 0)))
                    ring.append(tuple(point))
            n = len(ring)
            start = len(vertices)
            if start:
                for j in range(n):
                    u, v = start+j, start+(j+1)%n
                    faces.append((u-n, v-n, v, u))
            else:
                faces.append(tuple(reversed(range(n))))
            vertices.extend(ring)
    faces.append(tuple(range(start, start+n)))
    mesh = bpy.data.meshes.new('Granite')
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts)>4])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new('Support', mesh)
    bpy.context.collection.objects.link(obj)

    def carve():
        tool = bpy.context.object
        mod = obj.modifiers.new('Pin seat', 'BOOLEAN')
        mod.object = tool
        mod.operation = 'DIFFERENCE'
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(tool, do_unlink=True)

    # Cut the rolled crown across the entire depth so the crest survives triangulation.
    outline = [(j*.02, 3.10-.176*(abs(j*.02)/.335)**2.5) for j in range(-19, 20)]
    outline += [(.38, 3.3), (-.38, 3.3)]
    m = len(outline)
    cutter = bpy.data.meshes.new('Crown arc')
    sides = [(i, (i+1)%m, (i+1)%m+m, i+m) for i in range(m)]
    cutter.from_pydata([(x, y, z) for x in (-1, 1) for y, z in outline], [],
                       sides + [tuple(reversed(range(m))), tuple(range(m, 2*m))])
    tool = bpy.data.objects.new('Crown', cutter)
    bpy.context.collection.objects.link(tool)
    bpy.context.view_layer.objects.active = tool
    carve()
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side*.345, 0, 3.12))
    bpy.context.object.dimensions = (.27, .17, .34)
    bpy.context.view_layer.update()
    carve()
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.086, depth=.6,
                                       location=(side*.5, 0, .39), rotation=(0, 1.57079633, 0))
    carve()
    if side > 0:
        for y in (-.192, .192):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10,
                                                location=(.66, y, .354))
            bpy.context.object.scale = (.065, .053, .077)
            bpy.context.view_layer.update()
            carve()
    return obj


def build():
    pillar(-1)
    pair = pillar(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = pair
    bpy.ops.object.join()
    pair.name = ID
    mesh = pair.data
    mat = bpy.data.materials.new('Speckled granite')
    mat.use_nodes = True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .91
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=.68)
    colors = mesh.color_attributes.new(name='Granite', type='FLOAT_COLOR', domain='POINT')
    for v, c in zip(mesh.vertices, colors.data):
        p = v.co
        stain = max(0, noise.noise(p*4.3))
        value = .345 + .115*noise.noise(p*48) - .21*stain - .10*max(0, 1-p.z/.45)
        c.color = (value, value*.969, value*(.924-.13*stain), 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_animations=False)


def review(render):
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()

    def ray(pos, direction):
        ok, hit, *_ = scene.ray_cast(deps, pos, direction)
        return hit if ok else None

    for s in (-1, 1):
        for z in (.7, 1.6, 2.5):
            assert abs(ray((0, 0, z), (s, 0, 0)).x*s-.33) < .004
        for y, height in [(0, 3.10), (.30, 2.965)]:
            assert abs(ray((s*.53, y, 4), (0, 0, -1)).z-height) < .013
        assert abs(ray((s*.38, 0, 4), (0, 0, -1)).z-2.95) < .003
        assert ray((s*.38, .10, 4), (0, 0, -1)).z > 3.06
        for z, sign in [(1.20, 1), (2.15, -1)]:
            ys = [ray((s*.47, -1, z+dz), (0, 1, 0)).y for dz in (-.015, .015)]
            assert .007 < sign*(ys[1]-ys[0]) < .018
        for y, z in [(0, .39), (.079, .39), (0, .31)]:
            assert ray((0, y, z), (s, 0, 0)) is None
        assert ray((0, .07, .46), (s, 0, 0)) is not None
    print('Pair spacing, crowns, square slots, waist shoulders and circular bores passed')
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
    for view, eye, target, scale in [('approach', (2.9, -7, 2.35), (0, 0, 1.55), 3.67),
                                     ('crest', (1.5, -3, 4.4), (0, 0, 2.91), 2.1),
                                     ('bore', (4, -.67, .49), (.5, 0, .44), 1.14)]:
        cam.location = eye
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.data.type = 'ORTHO'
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
