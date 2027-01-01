"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'yeongju-buseoksa-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')


def pillar(side):
    vertices, faces = [], []
    rows = 104
    for row in range(rows + 1):
        t = row / rows
        z = 4.28*t
        foot = min(1, max(0, (.81-z)*4))
        w, d = .615-.162*t+.064*foot, .365-.071*t+.048*foot
        mid = w/2
        # Three proud fillets on each broad face. The middle one meets
        # the break between the two arcs. Leave the narrow sides plain.
        r = .013*(1-foot)*min(1, (4.28-z)*18)
        front = [(0, -d+.014), (.014, -d), (.054, -d), (.062, -d+r)]
        front += [(.062+(mid-.0955)*i/6, -d+r) for i in range(1, 7)]
        front += [(mid-.0255, -d), (mid+.0255, -d)]
        front += [(mid+.0335+(mid-.0955)*i/5, -d+r) for i in range(6)]
        front += [(w-.054, -d), (w-.033, -d), (w, -d+.033)]
        end = [(w, (-d+.033)*(1-i/10)) for i in range(1, 20)]
        inner = [(0, (d-.014)*(1-i/10)) for i in range(1, 20)]
        start = len(vertices)
        for x, y in front + end + [(a, -b) for a, b in reversed(front)] + inner:
            u = x/mid
            drop = (.091*(1-sqrt(max(0, 1-u*u))) if u <= 1 else
                    .091+.238*(1-sqrt(max(0, 1-(u-1)**2))))
            p = Vector((side*(.5+x), y, z-drop*max(0, 5*t-4)))
            delta = (.002+.017*foot)*noise.noise_vector(p*10) + .003*noise.noise_vector(p*3)
            if row in (0, rows):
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
                point.z -= .003*abs(noise.noise(point*15))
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
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side*.51, 0, 4.28))
    tool = bpy.context.object
    tool.dimensions = (.34, .19, .36)
    bpy.context.view_layer.update()
    mod = obj.modifiers.new('Open inner pin seat', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)
    return obj


def socket():
    # Continuous loops from the underside through the worn square block,
    # lobed collar and rim to the bottom of the cylindrical pole seat.
    verts, faces = [], []
    count = 96
    for h, radius, square, lobe in [
            (-.1, .31, True, 0), (0, .428, True, 0), (.055, .457, True, 0),
            *[(i*.04, .462-.001*i, True, 0) for i in range(2, 11)],
            (.47, .418, True, 0), (.475, .392, False, 0), (.518, .372, False, .014),
            (.547, .338, False, .021), (.557, .304, False, 0),
            (.563, .309, False, 0), (.584, .302, False, 0),
            (.59, .163, False, 0), (.576, .15, False, 0), (.33, .15, False, 0)]:
        start = len(verts)
        for i in range(count):
            a = 2*pi*i/count
            size = radius + lobe*cos(12*a)
            if square:
                size /= (cos(a)**10 + sin(a)**10)**.1
                size += .014*sin(7*a+h*9)
            x, y = size*cos(a), size*sin(a)
            z = h + .11 + (.19-.16*h)*x - .055*y
            if square and h:
                z += .019*cos(5*a+h) + .009*sin(13*a+33*h)
            verts.append((x, y, 0 if h < 0 else max(.012, z)))
            if start:
                j, k = start+i, start+(i+1)%count
                faces.append((j-count, k-count, k, j))
    faces.extend([tuple(reversed(range(count))), tuple(range(start, start+count))])
    mesh = bpy.data.meshes.new('Pole support')
    mesh.from_pydata(verts, [], faces)
    bpy.context.collection.objects.link(bpy.data.objects.new('Socket', mesh))


def build():
    noise.seed_set(17)
    socket()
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
        weather = max(0, (p.z-2.9)/1.5)*(.09+.13*streak)
        value = (.32 + .17*noise.noise(p*42) + .095*noise.noise(p*3)
                 - weather - .14*max(0, 1-p.z/1.15))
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
        for z in (1, 2.5, 3.8):
            assert abs(ray((0, 0, z), (side, 0, 0)).x*side-.5) < .01
        assert abs(ray((side*.61, 0, 5), (0, 0, -1)).z-4.1) < .002
        assert abs(ray((0, 0, 4.2), (side, 0, 0)).x*side-.68) < .002
        heights = [ray((side*x, .16, 5), (0, 0, -1)).z
                   for x in (.54, .70, .73, .83, .95)]
        print('Crown profile', side, heights)
        assert heights[0] > 4.27 and heights[-1] < 4.09
        assert all(a > b for a, b in zip(heights, heights[1:]))
        for sign in (-1, 1):
            assert abs(ray((side*.61, 0, 4.2), (0, sign, 0)).y*sign-.095) < .002
            depths = [sign*ray((side*x, sign, 2.14), (0, -sign, 0)).y
                      for x in (.54, .64, .767, .89, .99)]
            assert min(depths[::2]) > max(depths[1::2])+.005
        assert abs(ray((0, 0, .52), (side, 0, 0)).x*side-.15) < .001
    assert abs(ray((0, 0, 1), (0, 0, -1)).z-.44) < .001
    assert ray((0, 0, -1), (0, 0, 1)).z < .001
    print('Gap, crowns, raised bands, pin seats and socket passed')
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
    for view, eye, target, scale in [('approach', (-4, -8, 1.55), (0, 0, 2.14), 5.0),
                                     ('crest', (-2, -3, 6.8), (.73, 0, 4.04), 1.36),
                                     ('socket', (-.7, -3, 3.4), (0, 0, .38), 1.82),
                                     ('front', (0, -12, 2.14), (0, 0, 2.14), 4.95)]:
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
