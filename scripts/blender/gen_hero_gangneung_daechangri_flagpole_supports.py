"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from math import sqrt
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'gangneung-daechangri-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')


def pillar(side):
    # Follow the outside chamfers around each course. Compress only the last
    # metre under the crown, leaving the plain shaft faces nearly vertical.
    vertices, faces = [], []
    rows = 113
    for row in range(rows + 1):
        t = row / rows
        w, d = .78-.075*t, .53-.045*t
        corners = [(0, -d+.023, 1), (.023, -d, 16), (w-.085, -d, 3),
                   (w, -d+.085, 20), (w, d-.085, 3), (w-.085, d, 16),
                   (.023, d, 1), (0, d-.023, 20)]
        start = len(vertices)
        for (a, b, count), (c, e, _) in zip(corners, corners[1:]+corners[:1]):
            for i in range(count):
                x, y = a+(c-a)*i/count, b+(e-b)*i/count
                u = max(0, (x-.24)/(w-.24))
                drop = (.54 if side < 0 else .38)*(1-sqrt(max(0, 1-u*u)))
                p = Vector((side*(.5+x), y, 5.1*t-drop*max(0, 5*t-4)))
                rough = .012 if x < .02 else .006
                delta = rough*noise.noise_vector(p*13) + .007*noise.noise_vector(p*2.6)
                if row == 0:
                    delta.z = 0
                vertices.append(tuple(p+delta))
        n = len(vertices)-start
        if row:
            for j in range(n):
                a, b = start+j, start+(j+1)%n
                faces.append((a-n, b-n, b, a))
        else:
            faces.append(tuple(reversed(range(n))))
    # Bridge corresponding front and rear samples across the curved top.
    # Reuse the perimeter vertices so the socket cuts a closed volume.
    prev = list(range(start, start+21))
    for j in range(1, 21):
        line = []
        for i in range(21):
            if j == 20:
                index = start+60-i
            elif i == 0:
                index = start+80-j
            elif i == 20:
                index = start+20+j
            else:
                index = len(vertices)
                point = Vector(vertices[start+i]).lerp(Vector(vertices[start+60-i]), j/20)
                point.z += .005*noise.noise(point*15)
                vertices.append(tuple(point))
            line.append(index)
            if i:
                faces.append((prev[i-1], prev[i], line[i], line[i-1]))
        prev = line
    mesh = bpy.data.meshes.new('Dressed stone')
    mesh.from_pydata(vertices, [], faces)
    if side < 0:
        mesh.flip_normals()
    obj = bpy.data.objects.new('Post', mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side*.53, 0, 5.12))
    tool = bpy.context.object
    tool.dimensions = (.42, .24, .60)
    bpy.context.view_layer.update()
    mod = obj.modifiers.new('Open inner pin seat', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)
    return obj


def build():
    noise.seed_set(31)
    pillar(-1)
    bpy.context.view_layer.update()
    pair = pillar(1)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = pair
    bpy.ops.object.join()
    pair.name = ID
    mesh = pair.data
    mat = bpy.data.materials.new('Weathered granite')
    mat.use_nodes = True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .93
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=.66)
    colors = mesh.color_attributes.new(name='Stone', type='FLOAT_COLOR', domain='POINT')
    for v, col in zip(mesh.vertices, colors.data):
        p = v.co
        streak = noise.noise(Vector((p.x*11, p.y*11, p.z*1.4)))
        weather = max(0, (p.z-3.6)/1.5)*(.09+.13*streak)
        value = (.39 + .15*noise.noise(p*42) + .095*noise.noise(p*3)
                 - weather - .11*max(0, 1-p.z/.52))
        col.color = (value, value*.91, value*.81, 1)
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

    for side in (-1, 1):
        for z in (.2, 2.5, 4.5):
            assert abs(ray((0, 0, z), (side, 0, 0)).x*side-.5) < .02
        for y in (-.18, .18):
            assert abs(ray((side*.61, y, 6), (0, 0, -1)).z-5.1) < .015
        assert abs(ray((side*.61, 0, 6), (0, 0, -1)).z-4.82) < .002
        assert abs(ray((0, 0, 5), (side, 0, 0)).x*side-.74) < .002
        for sign in (-1, 1):
            assert abs(ray((side*.61, 0, 5), (0, sign, 0)).y*sign-.12) < .002
        heights = [ray((side*x, .2, 6), (0, 0, -1)).z for x in (.8, 1, 1.15, 1.197)]
        print('Crown profile', side, heights)
        assert all(a > b for a, b in zip(heights, heights[1:]))
        assert heights[-1] < 4.86
    print('Gap, crowns and open rectangular pin seats passed')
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
    for view, eye, target, scale in [('approach', (-6, -10, 1.65), (0, 0, 2.55), 6.0),
                                     ('crest', (-2, -3, 6.8), (.77, 0, 4.88), 1.95),
                                     ('front', (0, -12, 2.55), (0, 0, 2.55), 5.9)]:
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
