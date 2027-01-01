"""blender -b -t 4 --factory-startup -P scripts/blender/gen_hero_sancheong_dansoksa_east_pagoda.py"""
from math import tau
from pathlib import Path
from subprocess import run
import sys

import bpy
from mathutils import Vector
from mathutils.noise import noise_vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_yecheon_gaesimsa_pagoda import BOWL, PILASTERS, block, profile

ROOT = Path(__file__).resolve().parents[2]
ID = "sancheong-dansoksa-east-pagoda"
OUT = ROOT / "public/models/heroes" / (ID + ".glb")
AUDIT = ROOT / "audit/regional-landmarks"
# Bottom, top, eave width, body below, seat above, in metres.
ROOFS = [(2.73, 3.26, 1.74, .97, .86),
         (3.57, 4.05, 1.49, .79, .72),
         (4.32, 4.77, 1.24, .65, .56)]


def panels(name, bottom, top, width, posts):
    face = [(1, -1), (1, -.81), (.976, -.81)]
    for center in posts:
        a, b = center - .098, center + .098
        face.extend([(.976, a), (1, a), (1, b), (.976, b)])
    face.extend([(.976, .81), (1, .81)])
    outline = [((x, y), (-y, x), (-x, -y), (y, -x))[i]
               for i in range(4) for x, y in face]
    profile(name, [(bottom, width, 0), (top, width, 0)], outline)


def cap(z, height, width, columns, rows):
    # Narrow beveled beds separate the six lower slabs and two upper ones.
    for i in range(columns):
        for j in range(rows):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(
                width * ((i + .5) / columns - .5),
                width * ((j + .5) / rows - .5), z + height / 2))
            obj = bpy.context.object
            obj.dimensions = (width / columns - .002, width / rows - .002, height)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            bevel = obj.modifiers.new("Soft arris", "BEVEL")
            bevel.width = .009
            bpy.ops.object.modifier_apply(modifier=bevel.name)


def roof(base, top, span, body, seat):
    rings = []
    pitch = .49 * (top - base) / 5
    for k in range(5):
        width = body + .056 + k * (.929 * span - body - .056) / 4
        rings.extend([(base + k * pitch, width, 0),
                      (base + (k + 1) * pitch, width, 0)])
    lip = base + 5 * pitch
    rings.extend([(lip, span, .025), (lip + .077, span, .068),
                  (lip + .10, span * .91, .042),
                  (top - .045, seat + .065, 0),
                  (top - .045, seat, 0), (top, seat, 0)])
    profile("Five corbels and single seat", rings)


def finial():
    profile("Square finial base", [(4.77, .49, 0), (4.91, .49, 0),
            (4.91, .52, 0), (4.94, .52, 0), (4.94, .55, 0), (4.97, .55, 0)])
    profile("Banded bowl", [(4.97, .32, 0), (5.01, .37, 0), (5.04, .38, 0),
            (5.04, .396, 0), (5.066, .396, 0), (5.066, .37, 0),
            (5.11, .32, 0), (5.14, .20, 0)], BOWL)
    for i in range(3):
        block("Lotus support", 5.14 + .022*i, 5.162 + .022*i, .22 + .049*i, BOWL)
    for i in range(8):
        a = tau * i / 8
        petal = profile("Petal", [(5.206, .09, 0), (5.25, .142, 0),
                                  (5.296, .115, 0), (5.32, .023, 0)], BOWL)
        for v in petal.data.vertices:
            v.co.x = .6 * v.co.x + .101 + (v.co.z - 5.206) * .68
        petal.rotation_euler.z = a
    block("Lotus core", 5.206, 5.274, .233, BOWL)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    block("Foot", 0, .095, 2.88)
    panels("Lower base", .095, .425, 2.79, [-.33, .33])
    cap(.425, .14, 2.922, 3, 2)
    profile("Rounded lower seat", [(.565, 1.98, 0), (.588, 1.965, 0),
            (.608, 1.91, 0), (.608, 1.84, 0), (.645, 1.84, 0)])
    panels("Upper base", .645, 1.565, 1.77, [0])
    block("Apron", 1.565, 1.615, 1.93)
    cap(1.615, .137, 2.082, 1, 2)
    block("First ledge", 1.752, 1.798, 1.19)
    block("Second ledge", 1.798, 1.84, 1.08)
    z = 1.84
    for spec in ROOFS:
        block("Plain body", z, spec[0], spec[3], PILASTERS)
        roof(*spec)
        z = spec[1]
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Foot"]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = obj.data.name = ID
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.mesh.subdivide(number_cuts=1)
    bpy.ops.object.mode_set(mode="OBJECT")
    finial()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    colors = obj.data.color_attributes.new(name="Gneiss", type="FLOAT_COLOR", domain="POINT")
    for v, c in zip(obj.data.vertices, colors.data):
        p = v.co
        n = noise_vector(p * 3.7).x
        grain = noise_vector(p * 24).y
        value = .32 + .114*n + .07*grain - .086*max(0, 1-p.z/.38)
        c.color = (value*1.05, value, value*.88, 1)
    mat = bpy.data.materials.new("Weathered granite gneiss")
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    node = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = colors.name
    mat.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    obj.data.materials.append(mat)
    bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_yup=True,
                              export_animations=False, export_attributes=False)
    run(["node", "scripts/watermark-assets.mjs", "--file", str(OUT)], cwd=ROOT, check=True)


def inspect():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    points = [o.matrix_world @ v.co for o in scene.objects for v in o.data.vertices]
    for axis, extent in enumerate((1.46, 1.46, 5.32)):
        values = [p[axis] for p in points]
        assert abs(max(values) - extent) < .001
        assert abs(min(values) + (extent if axis < 2 else 0)) < .001

    def width(z):
        hit, p, *_ = scene.ray_cast(graph, (.012, -3, z), (0, 1, 0))
        assert hit
        return -2*p.y

    for base, top, span, body, seat in ROOFS:
        steps = [width(base + i*.001) for i in range(2, int(.49*(top-base)*1000))]
        changes = [b-a for a, b in zip(steps, steps[1:]) if abs(b-a) > .01]
        assert len(changes) == 4 and min(changes) > .05
        assert abs(width(base + .49*(top-base) + .035) - span) < .001
        assert abs(width(top-.055) - seat) > .06
        assert abs(width(top-.025) - seat) < .001
        assert width(top+.03) < seat
        print("Verified five steps, eave and seat", span, seat)

    if "--check" in sys.argv:
        return

    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value = (.69, .76, .87, 1)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 6
    import _cycles
    scene.cycles.use_denoising = getattr(_cycles, "with_openimagedenoise", False)
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    bpy.ops.object.light_add(type="SUN", rotation=(.61, -.49, -.2))
    bpy.context.object.data.energy = 3.2
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    for view, eye, target, lens, w, h in [
            ("approach", (5, -8, 1.43), (0, 0, 2.58), 49, 600, 840),
            ("roof", (2.4, -3.1, 1.77), (0, 0, 3.15), 52, 840, 560)]:
        cam.location = eye
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = w, h
        scene.render.filepath = str(AUDIT / f"{ID}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    inspect()
