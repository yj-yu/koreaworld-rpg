"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from math import cos, pi, sin, exp
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'hongseong-ogwanri-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')


def stone(name, rings):
    n = len(rings[0])
    faces = [tuple(reversed(range(n)))]
    for offset in range(0, (len(rings)-1)*n, n):
        for i in range(n):
            a, b = offset+i, offset+(i+1)%n
            faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(offset+n, offset+2*n)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v for row in rings for v in row], [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def pillar(side):
    # Estimated sections between the rough foot and the dressed head, sheet 05.
    left = side < 0
    height = 4.66 if left else 4.64
    rings = []
    for z in [i*.05 for i in range(91)] + [height-d for d in (.1,.06,.03,.01,0)]:
        t = z/height
        foot = max(0, min(1, (.64-z)/.32))
        roll = max(0, (z-height+.13)/.13)**2.5
        width = .815-.407*t+foot*(.095 if left else .065)-.102*roll
        depth = .806-.166*t+foot*(.365 if left else .018)-.088*roll
        ring = []
        for i in range(96):
            face, k = divmod(i, 24)
            a = k/24
            u, v = [(a,0),(1,a),(1-a,1),(0,1-a)][face]
            bevel = (.026+.052*foot) if k == 0 else 0
            x = .39-.012*t+width*u+bevel*(1-2*u)+.024*roll
            y = depth*(v-.5)+bevel*(1-2*v)
            relief = (1-foot)*min(1, (height-z)/.19, max(0,(z-.48)*6))
            if face == 1:
                # Two raised ribs on the narrow outward face, sheet 06.
                x += .028*relief*exp(-((abs(v-.5)-.092)/.052)**2)
            if face in (0,2):
                # Shallow tooling around the central panel on both broad faces.
                border = min(u, 1-u, (height-z)/width)
                y -= (2*v-1)*.014*relief*exp(-((border-.20)/.045)**2)
            p = Vector((side*x, y, z))
            wear = (.009+.043*foot)*noise.noise_vector(p*5)+.004*noise.noise_vector(p*21)
            wear.z *= min(1,z*15,(height-z)*12)
            p += wear
            if not left:
                p.y += .057*u+.032*foot
            ring.append(tuple(p))
        rings.append(ring[::-1] if left else ring)
    obj = stone('Granite post', rings)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side*.37, 0, height))
    tool = bpy.context.object
    tool.dimensions = (.34, .11, .43)
    bpy.context.view_layer.update()
    mod = obj.modifiers.new('Pin seat', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)
    return obj


def socket():
    # The long end narrows to an off-center nose in the survey plan.
    rings = []
    for j in range(13):
        ring = []
        for i in range(128):
            a = pi*i/64
            c, s = cos(a), sin(a)
            r = (abs(c/.43)**5 + abs(s/(1.08 if s>0 else 1.30))**5)**(-.2)
            y = r*s
            x = r*c*(1-.46*max(0,-y-.69)*1.55)+.10*max(0,-y-.61)
            if abs(y)<.54:
                x = .39*(1 if c>0 else -1)
            p = Vector((x,y,.436*j/12))
            wear = .049*noise.noise_vector(p*4)+.017*noise.noise_vector(p*13)
            wear.z *= min(1,j/2)
            wear.xy *= .48
            p += wear
            if j>9:
                p.xy *= 1-.022*(j-9)
            ring.append(tuple(p))
        rings.append(ring)
    # Subdivide the worn upper surface so the socket lip stays circular.
    edge = rings[-1]
    for j in range(1,13):
        row = []
        for i, point in enumerate(edge):
            a = pi*i/64
            p = Vector(point).lerp(Vector((.29*cos(a),.29*sin(a),.444)), j/13)
            p.z += .012*sin(pi*j/13)*noise.noise(p*9)
            row.append(tuple(p))
        rings.append(row)
    for radius,z in [(.29,.444),(.255,.452),(.237,.481),(.168,.482),(.155,.468),(.155,.30)]:
        rings.append([(radius*cos(pi*i/64), radius*sin(pi*i/64), z) for i in range(128)])
    base = stone('Socket stone', rings)
    group = base.vertex_groups.new(name='Base')
    group.add(list(range(len(base.data.vertices))), 1, 'REPLACE')


def build():
    noise.seed_set(31)
    socket()
    pillar(-1)
    pair = pillar(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = pair
    bpy.ops.object.join()
    pair.name = ID
    mesh = pair.data
    mat = bpy.data.materials.new('Granite')
    mat.use_nodes = True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .91
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=.85)
    colors = mesh.color_attributes.new(name='Stone', type='FLOAT_COLOR', domain='POINT')
    for v, col in zip(mesh.vertices, colors.data):
        p = v.co
        grain = .48*noise.noise(p*38)+.35*noise.noise(p*9)
        stain = noise.noise(Vector((p.x*13, p.y*13, p.z*2)))
        if v.groups:
            value = .29+.098*grain+.072*stain
            col.color = (value, value*.826, value*.69, 1)
        else:
            value = .385+.17*grain+.083*stain-.14*max(0, 1-p.z/.54)
            col.color = (value, value*.905, value*.78, 1)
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

    for sign in (-1, 1):
        height = 4.66 if sign < 0 else 4.64
        widths = [sign*ray((sign*2,0,z),(-sign,0,0)).x for z in (.2,1,3,4.4)]
        assert all(a>b for a,b in zip(widths,widths[1:])), widths
        assert abs(ray((sign*.52,.16,5),(0,0,-1)).z-height)<.003
        assert abs(ray((0,0,.7),(sign,0,0)).x*sign-.39)<.012
        assert abs(ray((0,0,height-.1),(sign,0,0)).x*sign-.54)<.002
        assert abs(ray((sign*.45,0,5),(0,0,-1)).z-height+.215)<.002
        center = 0 if sign<0 else .057
        ribs = [sign*ray((sign*2,center+y,2),(-sign,0,0)).x for y in (-.068,0,.068)]
        assert min(ribs[::2])>ribs[1]+.014, ribs
        print('Outer profile and ribs', widths, ribs)
    for x,z in [(0,.30),(.15,.30),(.19,.482),(-.19,.482)]:
        assert abs(ray((x,0,1),(0,0,-1)).z-z)<.001
    print('Taper, height, spacing, grooves, ribs and socket passed')
    if not render:
        return
    (ROOT / 'audit/regional-landmarks').mkdir(parents=True, exist_ok=True)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 5
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (.82, .89, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=300)
    scene.view_settings.exposure = .12
    bpy.ops.object.light_add(type='SUN', location=(3, -5, 6))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
    sun.data.energy = 3.8
    sun.data.angle = .16
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    scene.render.resolution_x = 760
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = 'JPEG'
    for view, eye, target, scale in [
            ('approach', (1.65, -10.4, 1.55), (0, 0, 2.33), 5.4),
            ('socket', (-.38, -3, 3.2), (0, 0, .32), 2.85),
            ('crown', (3.8, -1.5, 6.2), (.01, 0, 4.24), 2.1)]:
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
