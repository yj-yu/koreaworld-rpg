"""Build and watermark in Blender. Use -- check to probe the GLB or -- review to render it too."""
import subprocess
import sys
from pathlib import Path
from math import pi, sin, cos, sqrt
import bpy
import bmesh
from mathutils import Vector, noise

ROOT = Path(__file__).resolve().parents[2]
ID = 'seosan-bowonsa-flagpole-supports'
GLB = ROOT / 'public/models/heroes' / (ID + '.glb')
BASE = .68
GAP = .82


def solid(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def block(x, y, z, w, d, h):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    obj = bpy.context.object
    obj.dimensions = w, d, h
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    return obj


def recess(obj, tool):
    mod = obj.modifiers.new('Carve', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def soften(obj, size):
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new('Eased edges', 'BEVEL')
    mod.width = size
    mod.segments = 2
    bpy.ops.object.modifier_apply(modifier=mod.name)


def upright(sign):
    # Rectangular grid on the shell only. The outer rib follows the roll
    # of the crown while the inner plane stays plain.
    verts, faces, indices = [], [], {}
    n, m, rows = 20, 32, 76

    def vertex(i, j, k):
        key = i, j, k
        if key in indices:
            return indices[key]
        t = k/rows
        u, v = i/n, j/m
        width, depth = .475-.105*t, .75-.155*t
        x, y = width*u, depth*(v-.5)
        if i == n:
            x += .018 if min(j, m-j) <= 5 else .035*sqrt(max(0, 1-((j-16)/2.5)**2))
        if j in (0, m):
            relief = .010 if min(i, n-i) <= 4 else .013*sqrt(max(0, 1-((i-10)/1.6)**2))
            y += (2*v-1)*relief
        if i in (0, n) and j in (0, m):
            x += .014*(1-2*u)
            y += .014*(1-2*v)
        angle = max(0, (u-.15)/.85)*pi/2
        roll = t**6
        x += roll*width*(.15+.85*sin(angle)-u) if u > .15 else 0
        z = BASE + 4.2*t - roll*.31*(1-cos(angle))
        p = Vector((sign*(GAP/2+x), y, z))
        wear = .0035*noise.noise_vector(p*7)+.0018*noise.noise_vector(p*26)
        wear.z *= min(1, k, rows-k)
        indices[key] = len(verts)
        verts.append(tuple(p+wear))
        return indices[key]

    for axis, count in enumerate((n, m, rows)):
        a, b = ((m, rows), (rows, n), (n, m))[axis]
        for end in (0, count):
            for i in range(a):
                for j in range(b):
                    face = []
                    for s, t in ((i,j), (i+1,j), (i+1,j+1), (i,j+1)):
                        point = (end, s, t)
                        face.append(vertex(*(point[3-axis:]+point[:3-axis])))
                    faces.append(face)
    obj = solid('Banded granite upright', verts, faces)
    recess(obj, block(sign*.45, 0, BASE+.79, .27, .16, .18))
    recess(obj, block(sign*.45, 0, BASE+4.15, .29, .165, .37))
    return obj


def pedestal():
    soften(block(0, 0, .10, 3.12, 2.48, .20), .012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            stone = block(sx*.651, sy*.416, .44, 1.296, .826, .48)
            # A recessed field with a shallow cusped upper border.
            for end in (False, True):
                width = .53 if end else 1.025
                lobes = 4 if end else 9
                outline = [(-width/2, .274), (width/2, .274)]
                for i in range(6*lobes+1):
                    outline.append((width*(.5-i/(6*lobes)), .566+.026*abs(sin(pi*i/6))))
                verts = [(sx*(1.299+d), sy*.416+u, z) if end else
                         (sx*.651+u, sy*(.829+d), z)
                         for d in (-.025, .04) for u, z in outline]
                n = len(outline)
                faces = [list(range(n)), list(range(n, 2*n))]
                faces.extend((i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n))
                recess(stone, solid('Panel cutter', verts, faces))
            soften(stone, .005)
    # Stepped round seat and blind central pole socket.
    profile = [(.394, BASE), (.394, .713), (.378, .729), (.337, .729),
               (.337, .758), (.323, .77), (.155, .77), (.145, .76), (.145, .684)]
    n = 64
    verts = [(r*cos(i*2*pi/n), r*sin(i*2*pi/n), z) for r,z in profile for i in range(n)]
    faces = [(j+i, j+(i+1)%n, j+n+(i+1)%n, j+n+i)
             for j in range(0, len(verts)-n, n) for i in range(n)]
    solid('Pole seat', verts, faces+[list(range(n)), list(range(len(verts)-n, len(verts)))])


def build():
    noise.seed_set(103)
    pedestal()
    upright(-1)
    pair = upright(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = pair
    bpy.ops.object.join()
    pair.name = ID
    mesh = pair.data
    mat = bpy.data.materials.new('Weathered granite')
    mat.use_nodes = True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .92
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=.65)
    colors = mesh.color_attributes.new(name='Stone', type='FLOAT_COLOR', domain='POINT')
    for v, col in zip(mesh.vertices, colors.data):
        p = v.co
        stain = noise.noise(Vector((p.x*15, p.y*15, p.z*2)))
        if p.z <= BASE+.001:
            value = .54+.06*noise.noise(p*27)
            col.color = (value, value*.99, value*.95, 1)
        else:
            value = .45+.165*noise.noise(p*29)+.14*stain-.09*max(0, 1-(p.z-BASE)/.46)
            col.color = (value, value*.935, value*.81, 1)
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

    def top(x, y):
        return ray((x, y, 6), (0, 0, -1)).z

    for s in (-1, 1):
        for z in (1, 2, 3, 4):
            assert abs(s*ray((0, 0, z), (s, 0, 0)).x-GAP/2) < .006
        widths = [s*ray((2*s, 0, z), (-s, 0, 0)).x for z in (1, 2.5, 4)]
        assert widths[0] > widths[1] > widths[2]
        crown = [top(s*x, .16) for x in (.45, .56, .66, .76)]
        assert abs(crown[0]-4.88) < .005 and crown[0] > crown[1] > crown[2] > crown[3]
        assert abs(top(s*.49, 0)-4.645) < .001
        assert abs(s*ray((0, 0, 1.47), (s, 0, 0)).x-.585) < .001
        rib = [s*ray((2*s, y, 2.1), (-s, 0, 0)).x for y in (0, .11, .29)]
        assert rib[0] > rib[2] > rib[1]
        assert abs(ray((s*.65, -2, .43), (0, 1, 0)).y+.804) < .001
        print('Crown, outer limits, rib', crown, widths, rib)
    for x, level in [(0, .684), (.22, .77), (.36, .729)]:
        assert abs(top(x, 0)-level) < .001
    assert abs(ray((0, 0, -1), (0, 0, 1)).z) < .001
    if not render:
        return
    (ROOT / 'audit/regional-landmarks').mkdir(parents=True, exist_ok=True)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 10
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (.82, .89, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=300)
    scene.view_settings.exposure = .12
    bpy.ops.object.light_add(type='SUN', location=(5, -3, 5))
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
            ('approach', (1.4, -10.6, 1.52), (0, 0, 2.44), 4.2),
            ('rib', (9.8, -1.15, 3.24), (0, 0, 2.44), 5.55),
            ('socket', (-.74, -3, 2.32), (0, 0, .96), 2.18),
            ('crown', (-1.7, -2.5, 5.8), (.55, 0, 4.55), 1.18)]:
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
