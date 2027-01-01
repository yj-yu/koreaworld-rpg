"""Gongju Banjuk-dong. Run Blender -b -P this_file.py [-- review]."""
import sys
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector, noise

ID = "gongju-banjukdong-flagpole-supports"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / (ID + ".glb")
SEAT = .33
HEIGHT = 3.29


def stone(name, rings):
    n = len(rings[0])
    faces = [tuple(reversed(range(n)))]
    for j in range(0, n * (len(rings) - 1), n):
        for i in range(n):
            a, b = j + i, j + (i + 1) % n
            faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(len(rings)*n-n, len(rings)*n)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v for ring in rings for v in ring], [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def pocket(obj, center, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    tool = bpy.context.object
    tool.dimensions = size
    bpy.context.view_layer.update()
    cut = obj.modifiers.new("Pin seat", "BOOLEAN")
    cut.operation = 'DIFFERENCE'
    cut.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def support(sign):
    # Perimeter from the plain inner face across one flank, then the ribbed back.
    flank = [(.017, 0), (.06, 0), (.092, 0), (.105, .014),
             (.15, .016), (.21, .016), (.28, .016), (.34, .016),
             (.38, .014), (.393, 0), (.443, 0), (.473, 0)]
    back = [(-.26, 0), (-.19, 0), (-.178, .018), (-.11, .018),
            (-.061, .018), (-.048, 0), (0, 0), (.048, 0), (.061, .018),
            (.11, .018), (.178, .018), (.19, 0), (.26, 0)]
    rings = []
    levels = sorted({0, .028, .032, .044, .907, .922, .935, .944, 3.18, 3.2,
                     *[i*.04 for i in range(1, 58)],
                     *[2.29+sin(i*pi/48) for i in range(25)]})
    for h in levels:
        t = max(0, h-2.29)
        width = .49 - .255*(1-sqrt(max(0, 1-t*t)))
        band = min(1, max(0, (h-.032)/.012), max(0, (3.2-h)/.02))
        # The south face of the eastern stone has lost part of its frame.
        loss = min(1, max(0, (.953-h)/.048)) if sign > 0 else 0
        section = [(u, -.28+d*band) for u, d in flank]
        section += [(.49-d, y) for y, d in back]
        section += [(u, .28-d*band) for u, d in reversed(flank)]
        section += [(0, i*.052) for i in range(5, -6, -1)]
        ring = []
        for u, y in section:
            p = Vector((sign*(.245+u*width/.49), y, SEAT+h))
            rough = noise.noise(p*13)
            scar = loss * min(1, max(0, (u-.126)/.045)) * max(0, (-y-.13)/.15)
            if sign > 0 and y < -.18:
                bruise = max(0, 1-abs(h-1.28)/.31)*max(0, (u-.23)/.26)
                p.y += bruise*(.067+.037*rough)
            p.y += scar*(.085+.075*noise.noise(p*5)+.026*rough) + .004*rough
            p.x += .005*noise.noise(p*8) + .002*rough
            ring.append(tuple(p))
        rings.append(ring)
    obj = stone("East" if sign > 0 else "West", rings)
    pocket(obj, (sign*.297, 0, SEAT+.5), (.22, .118, .134))
    pocket(obj, (sign*.302, 0, SEAT+HEIGHT-.055), (.19, .125, .20))
    return obj


def plinth():
    # Stagger the broken front and rear courses around the pole seat.
    for side, joints in [(-1, [-1.16, -.49, .275, 1.16]),
                         (1, [-1.16, -.225, .219, 1.16])]:
        for left, right in zip(joints, joints[1:]):
            rings = []
            for z, inset in [(0, .025), (.045, .008), (.145, 0), (.22, .004),
                             (.278, .022), (SEAT, .064)]:
                ring = []
                for i in range(64):
                    a = 2*pi*i/64
                    u, v = cos(a), sin(a)
                    k = max(abs(u), abs(v))
                    x = (left+right)/2 + u/k*((right-left)/2-.006-inset*.16)
                    y = side*(.39+inset*.5) + v/k*(.388-inset*.5)
                    p = Vector((x, y, z))
                    wear = noise.noise(p*9)
                    if abs(y) > .6:
                        # Shallow lobed ansang relief surviving on the plinth.
                        phase = 2*pi*(x+.03)/.76
                        roof = .17+.045*cos(phase)+.017*cos(3*phase)
                        y -= side*.027*min(1, max(0, (roof-z)*42))*(z > .06)
                    ring.append((x+.012*wear, y+.019*wear, z+.018*wear if 0 < z < SEAT else z))
                rings.append(ring)
            stone("Fractured seat", rings)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    plinth()
    support(-1)
    east = support(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = east
    bpy.ops.object.join()
    east.name = ID
    mat = bpy.data.materials.new("Granodiorite")
    mat.use_nodes = True
    mat.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value = .94
    mesh = east.data
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=.73)
    colors = mesh.color_attributes.new(name="Stone", type='FLOAT_COLOR', domain='POINT')
    for v, col in zip(mesh.vertices, colors.data):
        p = v.co
        grain = .075*noise.noise(p*41)+.049*noise.noise(p*6)
        value = .305+grain-.069*max(0, 1-p.z/.57)
        col.color = (value, value*.928, value*.799, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()

    def probe(pos, direction):
        ok, hit, *_ = scene.ray_cast(deps, pos, direction)
        assert ok, pos
        return hit

    for s in [-1, 1]:
        for x, z in [(.31, 3.465), (.43, 3.62), (.70, 3.11)]:
            assert abs(probe((s*x, 0, 4), (0, 0, -1)).z-z) < .055
        for z, x in [(.83, .407), (.69, .245), (3.55, .397)]:
            assert abs(probe((0, 0, z), (s, 0, 0)).x*s-x) < .008
        ribs = [s*probe((s, y, 2), (-s, 0, 0)).x for y in [-.22, -.12, 0, .12, .22]]
        assert min(ribs[::2])-max(ribs[1::2]) > .009
    print("Both profiles, upper and lower pin seats and three outer bands verified")
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 5
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (1.35, 1.41, 1.53)
    bpy.ops.mesh.primitive_plane_add(size=100)
    scene.view_settings.exposure = .6
    bpy.ops.object.light_add(type='SUN', location=(5, -4, 5))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
    sun.data.energy = 3.8
    sun.data.angle = .16
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    scene.render.resolution_x = 760
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = 'JPEG'
    for view, eye, target, scale in [('south', (0, -10, 3), (0, 0, 1.8), 4.2),
                                     ('pins', (3, -4, 6.2), (0, 0, 3.2), 2.48)]:
        cam.location = eye
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


build()
if 'review' in sys.argv:
    review()
