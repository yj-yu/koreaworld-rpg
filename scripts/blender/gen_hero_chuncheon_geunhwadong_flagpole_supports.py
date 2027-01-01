"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'chuncheon-geunhwadong-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')


def stone(name, rings, side=0):
    verts, faces = [], []
    n = len(rings[0])
    for ring in rings:
        start = len(verts)
        verts.extend(ring)
        if start:
            for i in range(n):
                a, b = start+i, start+(i+1)%n
                faces.append((a-n, b-n, b, a))
    faces.append(tuple(reversed(range(n))))
    if side:
        # Bridge corresponding points across the crown. A single nonplanar
        # cap would give the exporter freedom to flatten the quarter circle.
        def rim(i):
            return start + (i if side > 0 else n-1-i)
        for i in range(18):
            strip = [rim(i), rim(i+1), rim(53-i), rim(54-i)]
            if i == 0:
                strip.extend(rim(k) for k in range(55, 72))
            if i == 17:
                strip[2:2] = [rim(k) for k in range(19, 36)]
            faces.append(strip if side > 0 else strip[::-1])
    else:
        faces.append(tuple(range(start, start+n)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def pillar(side):
    # Sample the four faces and roll only the outer shoulder down.
    rings = []
    for j in range(89):
        t = j/88
        width = .53-.157*t+.009*side
        depth = .77-.153*t
        ring = []
        for i in range(72):
            edge, u = divmod(i, 18)
            a = u/18
            x, y = [(a, 0), (1, a), (1-a, 1), (0, 1-a)][edge]
            corner = .019 if x in (0, 1) and y in (0, 1) else 0
            x = width*x + corner*(1-2*x)
            y = depth*(y-.5) + corner*(1-2*y)
            radius = width-.048
            s = max(0, (x-.048)/radius)
            drop = radius*(1-sqrt(max(0, 1-s*s)))
            p = Vector((side*(.37+x), y, 3.52*t-drop*t**6))
            wear = .006*noise.noise_vector(p*6)+.003*noise.noise_vector(p*19)
            wear.z *= min(1, 20*t, 20*(1-t))
            ring.append(tuple(p+wear))
        rings.append(ring if side > 0 else ring[::-1])
    obj = stone('Post', rings, side)
    # Cut the pin groove through the inner lip, leaving the back intact.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side*.38, 0, 3.55))
    tool = bpy.context.object
    tool.dimensions = (.32, .148, .40)
    bpy.context.view_layer.update()
    mod = obj.modifiers.new('Open pin seat', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)
    return obj


def socket():
    # One continuous surface from the square foot to the floor of the bore.
    rings = []
    for j in range(17):
        z = .155*j/16
        r = .368-.014*(abs(j-8)/8)**8
        ring = []
        for i in range(160):
            a = 2*pi*i/160
            k = r/max(abs(cos(a)), abs(sin(a)))
            x, y = k*cos(a), k*sin(a)
            if abs(y) > .35:
                u = abs(abs(x)-.176)/.145
                arch = .103+.023*cos(pi*u/2)-.039*u**4
                hollow = min(1, max(0, min(arch-z, z-.035, .145*(1-u))*80))
                y *= 1-.018*hollow
            ring.append((x, y, z))
        rings.append(ring)
    # Weathered lotus petals in pairs on each octagonal face.
    for j in range(17):
        t = j/16
        ring = []
        for i in range(160):
            a = 2*pi*i/160
            u = (i % 10)/5-1
            lobe = max(0, 1-u*u-(2*t-1)**2)
            r = (.343+.011*sqrt(lobe)-.014*(2*t-1)**6)/cos(((i+10)%20-10)*pi/80)
            ring.append((r*cos(a), r*sin(a), .155+.134*t))
        rings.append(ring)
    for radius, z, octagon in [(.192,.289,True), (.183,.298,True),
                               (.121,.298,False), (.114,.29,False), (.114,.205,False)]:
        ring = []
        for i in range(160):
            a = 2*pi*i/160
            r = radius/cos(((i+10)%20-10)*pi/80) if octagon else radius
            ring.append((r*cos(a), r*sin(a), z))
        rings.append(ring)
    base = stone('Pole base', rings)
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
    mesh.set_sharp_from_angle(angle=.67)
    colors = mesh.color_attributes.new(name='Stone', type='FLOAT_COLOR', domain='POINT')
    for v, col in zip(mesh.vertices, colors.data):
        p = v.co
        grain = noise.noise(p*38)
        stain = noise.noise(Vector((p.x*13, p.y*13, p.z*2)))
        if v.groups:
            value = .155+.098*grain+.072*stain
            col.color = (value, value*.54, value*.34, 1)
        else:
            value = .385+.17*grain+.083*stain-.14*max(0, 1-p.z/.54)
            col.color = (value, value*.955, value*.89, 1)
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
        for z in (.5, 2, 3.2):
            assert abs(ray((0, 0, z), (sign, 0, 0)).x*sign-.37) < .01
        widths = [ray((sign*2, 0, z), (-sign, 0, 0)).x*sign for z in (.1, 2, 3)]
        assert widths[0] > widths[1] > widths[2]
        heights = [ray((sign*x, .18, 4), (0, 0, -1)).z for x in (.41,.52,.63,.71)]
        print('Profile', widths, heights)
        assert heights[0] > 3.515 and heights[-1] < 3.39
        assert all(a > b for a,b in zip(heights, heights[1:]))
        assert abs(ray((sign*.45, 0, 4), (0, 0, -1)).z-3.35) < .001
        assert abs(ray((0, 0, 3.42), (sign, 0, 0)).x*sign-.54) < .001
        assert abs(ray((0, 0, .25), (sign, 0, 0)).x*sign-.114) < .001
        assert abs(ray((sign*.6, 0, -1), (0, 0, 1)).z) < .001
    assert abs(ray((0, 0, 1), (0, 0, -1)).z-.205) < .001
    assert abs(ray((0, .15, 1), (0, 0, -1)).z-.298) < .001
    # Two low relief petals per face, and two worn hollows on each long face.
    for i in range(16):
        a = pi*i/8
        radii = []
        for angle in (a, a+pi/16):
            d = Vector((cos(angle), sin(angle), 0))
            hit = ray(Vector((0, 0, .222))+d*(.363 if abs(d.x) > .99 else .39), -d)
            radii.append(hit.xy.length*cos((angle+pi/8)%(pi/4)-pi/8))
        assert radii[1] > radii[0]+.008, radii
    for sign in (-1, 1):
        depths = [sign*ray((x, sign, .08), (0, -sign, 0)).y for x in (-.17, 0, .17)]
        assert max(depths[::2]) < depths[1]-.004
    print('Profile, gap, two slots, ground, collar and bore passed')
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
            ('approach', (2.7, -7.6, 1.42), (0, 0, 1.76), 4.2),
            ('socket', (-.28, -3, 1.56), (0, 0, .18), 1.22),
            ('crown', (-1.7, -2.5, 5), (.55, 0, 3.29), 1.18)]:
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
