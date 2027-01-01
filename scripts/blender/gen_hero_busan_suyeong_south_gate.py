"""Suyeong Historical Park entrance. Run in Blender with -- --review to inspect the GLB."""
import math
import random
import sys
from subprocess import run
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "busan-suyeong-south-gate"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
BASE = .43
SPRING = BASE + 1.30
RINGS = (-1.54, 1.54)
rng = random.Random(43)
vertices, faces, shades = [], [], []


def collect(bm, tone):
    bm.verts.index_update()
    start = len(vertices)
    for v in bm.verts:
        vertices.append(tuple(v.co))
        shades.append(tone * rng.uniform(.92, 1.06))
    faces.extend(tuple(start + v.index for v in f.verts) for f in bm.faces)
    bm.free()


def stone(points, bevel, tone):
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=list(bm.verts))
    bmesh.ops.dissolve_limit(bm, angle_limit=.001, edges=list(bm.edges), verts=list(bm.verts))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    collect(bm, tone)


def block(x, y, bottom, w, d, h, bevel=.012, tone=1, rough=0):
    stone([(x + i*w/2 + rng.uniform(-rough, rough), y + j*d/2 + rng.uniform(-rough, rough),
            bottom + k*h) for i in (-1, 1) for j in (-1, 1) for k in (0, 1)], bevel, tone)


def arches():
    for y in RINGS:
        for side in (-1, 1):
            block(side*1.62, y, BASE, .64, .77, 1.30, .019, .98)
        # Eleven radial stones and a slightly flattened spring-to-crown profile.
        for i in range(11):
            outer = 1.94 + rng.uniform(-.016, .016)
            depth = rng.uniform(.753, .778)
            stone([(r*math.cos(a), y + dy, SPRING + rise*math.sin(a))
                   for r, rise in ((1.30, 1.27), (outer, outer - .105))
                   for a in (math.pi*i/11, math.pi*(i+1)/11)
                   for dy in (-depth/2, depth/2)], .012, rng.uniform(.87, 1.09))


def masonry():
    for s in (-1, 1):
        # Three offset courses with a single shoulder block at each spring.
        for level, cuts in enumerate(((1.94, 2.70, 3.66, 4.54, 5.12),
                                      (1.94, 2.99, 3.86, 4.84),
                                      (1.94, 2.52, 3.24, 4.02, 4.59))):
            for a, b in zip(cuts, cuts[1:]):
                joints = [-1.9, -.97 + rng.uniform(-.18,.18), rng.uniform(-.19,.19),
                          .97 + rng.uniform(-.18,.18), 1.9]
                for lo, hi in zip(joints, joints[1:]):
                    block(s*(a+b)/2, (lo+hi)/2, .215 + level*.505, b-a,
                          hi-lo + rng.uniform(-.009,.012), .505, .026, rng.uniform(.58,.92), .018)
        for y in RINGS:
            block(s*2.4, y, SPRING, .92, .74, .53, .021, .87, .009)
        for j in range(3):
            block(s*1.62, (j-1)*.77, BASE, .625, .77, 1.30, .016, .84)
        block(s*3.535, 0, 0, 3.19, 3.82, .215, .019, .73)
    for i in range(5):
        block((i-2)*.776, 0, 0, .776, 3.85, BASE, .009, .89)
    for j in range(7):
        block((j-3)*1.04, -2.51, 0, 1.04, 1.17, .215, .011, .87)


def guardian(s):
    x = s*2.20
    block(x, -2.335, .215, .64, .86, .15, .024, .79)
    block(x, -2.335, .365, .49, .77, 1.17, .014, .95)
    # Pale raised margins surround the darker, recessed field.
    for edge in (-1, 1):
        block(x + edge*.205, -2.74, .365, .08, .06, 1.17, .006, 1.10)
    for z in (.365, 1.455):
        block(x, -2.74, z, .34, .06, .08, .005, 1.10)
    block(x, -2.723, .445, .33, .012, 1.01, .004, .49)

    # Fuse haunch, bowed forelegs and inward turned head into one worn carving.
    bm = bmesh.new()

    def mass(u, v, h, rx, ry, rz):
        part = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=1)
        for vert in part["verts"]:
            a, b, c = vert.co
            vert.co = (x+s*(u+a*rx), -2.335+v+b*ry, 1.535+.82*(h+c*rz))

    mass(0, .13, .128, .179, .23, .156)
    mass(0, -.025, .184, .154, .268, .164)
    mass(-.026, -.198, .226, .128, .136, .147)
    mass(-.074, -.251, .316, .124, .124, .126)
    mass(-.148, -.305, .268, .079, .076, .064)
    for side in (-1, 1):
        mass(side*.119, .135, .09, .065, .145, .104)
        mass(side*.083, -.21, .103, .049, .058, .114)
        mass(side*.083, -.27, .033, .061, .093, .042)
        mass(-.061 + side*.074, -.205 - side*.05, .365, .039, .045, .046)
    mesh = bpy.data.meshes.new("carving")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("carving", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    mesh.remesh_voxel_size = .014
    bpy.ops.object.voxel_remesh()
    mod = obj.modifiers.new("Carved planes", 'DECIMATE')
    mod.ratio = .135
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    for v in bm.verts:
        u = s*(v.co.x-x) + .074
        f = -(v.co.y + 2.586)
        # Subtle hollows underneath the brow of each weathered head.
        cross = .8*u - .6*f
        along = .8*f + .6*u
        if along > .055:
            r2 = (abs(cross)-.056)**2 + (v.co.z-1.802)**2
            inset = .021*math.exp(-r2/.00052)
            v.co.x += s*.6*inset
            v.co.y += .8*inset
    collect(bm, .64)
    bpy.data.objects.remove(obj, do_unlink=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    arches()
    masonry()
    for s in (-1, 1):
        guardian(s)
    mesh = bpy.data.meshes.new(ASSET)
    mesh.from_pydata(vertices, [], faces)
    assert not mesh.validate()
    obj = bpy.data.objects.new(ASSET, mesh)
    bpy.context.collection.objects.link(obj)
    mat = bpy.data.materials.new("Weathered stone")
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .93
    color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Stone"
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(mat)
    colors = mesh.color_attributes.new(name="Stone", type="BYTE_COLOR", domain="POINT")
    for c, t in zip(colors.data, shades, strict=True):
        c.color = (.425*t, .397*t, .351*t, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)

    run(["node", "scripts/watermark-assets.mjs", "--file", str(GLB)], cwd=ROOT, check=True)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()

    def top(x, y):
        hit, p, *_ = scene.ray_cast(graph, (x, y, 5), (0, 0, -1))
        assert hit
        return p.z

    for y in RINGS:
        assert 3.51 < top(0, y) < 3.59
        assert 2.20 < top(2.54, y) < 2.28
        assert top(3.5, y) < SPRING + .01
        hit, p, *_ = scene.ray_cast(graph, (0, y, 1), (0, 0, 1))
        assert hit and 2.97 < p.z < 3.01
    assert abs(top(0, 0) - BASE) < .001
    for x in (-1.27, 0, 1.27):
        assert not scene.ray_cast(graph, (x, -4, 1.65), (0, 1, 0))[0]
    for s in (-1, 1):
        assert 1.87 < top(s*2.126, -2.586) < 2.01
        assert top(s*2.20, -2.20) < 1.87
    print("GLB verified: separated arches, clear passage, shoulders, paired guardian profiles")
    render_review(scene)


def render_review(scene):
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.008))
    ground = bpy.data.materials.new("review-ground")
    ground.diffuse_color = (.31, .29, .245, 1)
    bpy.context.object.data.materials.append(ground)
    scene.world = bpy.data.worlds.new("daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.39, .44, .54, 1)
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.rotation_euler = Vector((.64, .37, -.70)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy, sun.data.angle = 3.3, .15
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    if "--check" in sys.argv:
        print("Geometry checks passed", flush=True)
        return
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.render.resolution_x, scene.render.resolution_y = 1000, 560
    scene.render.image_settings.file_format = "JPEG"
    for view, eye, target, lens in (
        ("approach", (.23, -14, 1.51), (0, 0, 1.68), 38),
        ("guardian", (-4.1, -4.1, 2.26), (-2.1, -2.25, 1.61), 52),
        ("rings", (6.2, -8.6, 5.6), (0, 0, 1.75), 34),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv or "--check" in sys.argv:
        review()
