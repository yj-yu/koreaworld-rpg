"""Blender -b -t 4 -P this_file.py -- --review to rebuild and inspect."""
from math import cos, sin, pi
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "damyang-namsanri-pagoda"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
verts, faces, bores, roofs = [], [], [], []


def stone(profile, n=4, center=(0, 0), aspect=(1, 1), buffers=None):
    """Sections give elevation, half span and optional corner lift, bottom to top."""
    vertices, polygons = buffers or (verts, faces)
    start = len(vertices)
    count = 4 * n
    for z, r, *rise in profile:
        for side in range(4):
            for j in range(n):
                t = 2 * j / n - 1
                x, y = t*r, -r
                for _ in range(side):
                    x, y = -y, x
                h = z + (rise[0] * t**6 if rise else 0)
                vertices.append((center[0]+x*aspect[0], center[1]+y*aspect[1], h))
    polygons.append(tuple(reversed(range(start, start+count))))
    for row in range(len(profile)-1):
        a = start + row*count
        for i in range(count):
            p, q = a+i, a+(i+1) % count
            polygons.append((p, q, q+count, p+count))
    end = start + (len(profile)-1)*count
    polygons.append(tuple(range(end, end+count)))


def slab(z, height, radius, bevel=.012, center=(0, 0), aspect=(1, 1), n=4):
    stone([(z, radius-bevel), (z+bevel, radius),
           (z+height-bevel, radius), (z+height, radius-bevel)], n, center, aspect)


def body(z, h, r, base=False):
    # Recess the field between the carved piers. Only the base has a central pier.
    d = .034 if base else .026
    slab(z, h, r-d, .009)
    w = .18*r
    for sx in (-1, 1):
        for sy in (-1, 1):
            slab(z, h, w, .008, (sx*(r-w), sy*(r-w)), n=2)
        if base:
            for axis in (0, 1):
                c = [0, 0]
                c[axis] = sx*(r-.05)
                scale = [1, 1]
                scale[axis] = .05/w
                slab(z, h, w, .009, c, scale, 2)


roof_verts, roof_faces = [], []
slab(0, .14, 1.91, .022)
slab(.14, .21, 1.49, .018)
slab(.35, .16, 1.13)
body(.51, .46, .95, True)
stone([(.97, .954), (.988, .99), (1.032, .99), (1.04, 1.08),
       (1.06, 1.095), (1.214, 1.095), (1.23, 1.08), (1.26, .86)])
slab(1.26, .06, .81, .008)


def roof(z, height, r, b, neck, last):
    # Square lower ledge, convex roll and square upper ledge under a level soffit.
    def section(t, fraction, lift=0):
        return z + t*height, b + fraction*(r-b), lift*height

    profile = [section(0, .035), section(.02, .16), section(.12, .16)]
    for k in range(7):
        a = k*pi/6
        profile.append(section(.22-.10*cos(a), .29+.155*sin(a)))
    profile += [section(.32, .62), section(.44, .62), section(.44, .94, .025),
                section(.47, .99, .035), section(.53, 1, .045),
                section(.74, 1, .14), section(.765, .976, .14)]
    for k in range(1, 6):
        u = k/5
        profile.append((z+height*(.765+.235*u**1.45),
                        .976*r*(1-u)+neck*u, height*(.14-.11*u)))
    if last:
        profile += [(z+height, .085), (z+height-.05, .078), (z+height-.05, .06)]
    else:
        profile.append((z+height, neck-.035))
    stone(profile, 10, buffers=(roof_verts, roof_faces))
    roofs.append((z, height, r))
    for sx in (-1, 1):
        for sy in (-1, 1):
            # One diagonal passage with mouths on adjacent faces of the same corner.
            m = r-.034
            bores.append((Vector((sx*m, sy*m, z+.64*height)),
                          Vector((sx, -sy, 0)).normalized()))


z = 1.32
for i, (seat, h, b, depth, r, neck) in enumerate([
    (0, 1.19, .74, .64, 1.19, .645),
    (.16, .41, .569, .58, 1.035, .545),
    (.145, .36, .471, .53, .901, .452),
    (.13, .30, .382, .47, .755, .371),
    (.105, .25, .30, .41, .601, .16),
]):
    if seat:
        slab(z, seat, b+.116)
    body(z+seat, h, b)
    z += seat+h
    roof(z, depth, r, b, neck, i == 4)
    z += depth

# Set the highest surviving stone to the reported height.
scale = 7 / max(v[2] for v in roof_verts)
mesh = bpy.data.meshes.new("Granite courses")
mesh.from_pydata([(x, y, h*scale) for x, y, h in roof_verts], [], roof_faces)
obj = bpy.data.objects.new("Namsan-ri", mesh)
scene.collection.objects.link(obj)
for mid, axis in bores:
    mid.z *= scale
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.012, depth=.21, location=mid)
    cutter = bpy.context.object
    cutter.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    mod = obj.modifiers.new("Bell hole", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

# Keep the overlapping carved pier relief outside the boolean operands.
body_mesh = bpy.data.meshes.new("Pedestal and shafts")
body_mesh.from_pydata([(x, y, h*scale) for x, y, h in verts], [], faces)
shafts = bpy.data.objects.new("Shafts", body_mesh)
scene.collection.objects.link(shafts)
shafts.select_set(True)
obj.select_set(True)
bpy.ops.object.join()
mesh = obj.data
mat = bpy.data.materials.new("Weathered granite")
mat.use_nodes = True
nodes = mat.node_tree.nodes
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = .94
colors = mesh.color_attributes.new(name="Minerals", type="BYTE_COLOR", domain="POINT")
for v, color in zip(mesh.vertices, colors.data):
    x, y, h = v.co
    stain = sin(9*x+3*h)*cos(7*y-5*h) + .6*sin(49*x+27*y+21*h)
    tone = .37 + .045*stain - .08*(h < .51) - .065*(h > 3.1)
    color.color = (tone, tone*.947, tone*.81, 1)
attr = nodes.new("ShaderNodeVertexColor")
attr.layer_name = colors.name

# A small original repeating granite field, with independent grain and mineral patches.
rng = np.random.default_rng(506)
size = 256
grain = rng.normal(.74, .112, (size, size))
for cells, strength in [(8, .06), (32, .043), (64, .045)]:
    knots = rng.normal(0, strength, (cells, cells))
    coords = np.arange(size)*cells/size
    idx = coords.astype(int)
    u = coords-idx
    rows = knots[:, idx]*(1-u) + knots[:, (idx+1)%cells]*u
    grain += rows[idx]*(1-u[:, None]) + rows[(idx+1)%cells]*u[:, None]
pixels = np.ones((size, size, 4), dtype=np.float32)
pixels[:, :, :3] = np.clip(grain, .08, 1)[:, :, None]
image = bpy.data.images.new("Granite grain", width=size, height=size, alpha=False)
image.pixels.foreach_set(pixels.ravel())
image.pack()
texture = nodes.new("ShaderNodeTexImage")
texture.image = image
multiply = nodes.new("ShaderNodeMixRGB")
multiply.blend_type = "MULTIPLY"
multiply.inputs[0].default_value = 1
mat.node_tree.links.new(attr.outputs["Color"], multiply.inputs[1])
mat.node_tree.links.new(texture.outputs["Color"], multiply.inputs[2])
mat.node_tree.links.new(multiply.outputs[0], shader.inputs["Base Color"])
uv = mesh.uv_layers.active or mesh.uv_layers.new()
mesh.materials.clear()
mesh.materials.append(mat)
for face in mesh.polygons:
    face.material_index = 0
    axis = max(range(3), key=lambda i: abs(face.normal[i]))
    for index in face.loop_indices:
        point = mesh.vertices[mesh.loops[index].vertex_index].co
        uv.data[index].uv = (point[(axis+1)%3]*.86, point[(axis+2)%3]*.86)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_vertex_color="ACTIVE")


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    model = next(o for o in scene.objects if o.type == "MESH")
    points = [model.matrix_world @ v.co for v in model.data.vertices]
    assert abs(min(p.z for p in points)) < .0001 and abs(max(p.z for p in points)-7) < .0001

    def radius(h):
        hit, point, *_ = scene.ray_cast(deps, Vector((0, -3, h*scale)), Vector((0, 1, 0)))
        assert hit
        return -point.y

    assert abs(radius(1.12)-1.095) < .001
    for bottom, depth, r in roofs:
        widths = [radius(bottom+depth*t) for t in (.07, .14, .22, .30, .38, .60)]
        assert widths[0] < widths[1] < widths[2] < widths[4] < widths[5]
        assert widths[2] > widths[3] and abs(widths[5]-r) < .001
    for mid, axis in bores:
        for dz in (0, .023, -.023):
            start = mid - axis*.105 + Vector((0, 0, dz))
            assert scene.ray_cast(deps, start, axis, distance=.21)[0] == (dz != 0)
    for bottom, height, r in [(.51, .46, .95), (1.32, 1.19, .74), (3.31, .41, .569),
                              (4.445, .36, .471), (5.465, .30, .382), (6.34, .25, .30)]:
        for side in range(4):
            out = Vector((cos(side*pi/2), sin(side*pi/2), 0))
            across = Vector((-out.y, out.x, 0))
            for t in (-.82, -.49, 0, .49, .82):
                start = 3*out + t*r*across + Vector((0, 0, (bottom+height/2)*scale))
                hit, point, *_ = scene.ray_cast(deps, start, -out)
                pier = abs(t) > .6 or (bottom == .51 and t == 0)
                assert hit and abs(point.dot(out) - (r if pier else r-(.034 if bottom == .51 else .026))) < .001
    print("Verified 7 m, five roof spans, five convex rolls, 20 open bores with solid margins.")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Neutral sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.38, 0.46, 0.58, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    bpy.ops.object.light_add(type="AREA", location=(-5, -7, 10))
    light = bpy.context.object
    light.data.energy = 1950
    light.data.size = 3
    light.rotation_euler = (Vector((0, 0, 3.5)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    scene.render.image_settings.file_format = "JPEG"
    for label, location, target, lens, resolution in (
        ("approach", (.65, -17, 1.6), (0, 0, 3.41), 74, (680, 920)),
        ("soffit", (3.5, -4.6, 1.53), (0, 0, 2.86), 56, (900, 680)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = resolution
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if "--" in sys.argv and "--review" in sys.argv[sys.argv.index("--") + 1:]:
    review()
