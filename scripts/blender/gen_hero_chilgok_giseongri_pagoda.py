"""Build the Giseong-ri pagoda in meters. Pass -- --review for rendered checks."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uiryeong_bocheonsa_pagoda import AUDIT, ROOT, colored_mesh, slab, square, stone

ID = "chilgok-giseongri-pagoda"
GLB = ROOT / "public/models/heroes" / f"{ID}.glb"
HEIGHT = 5.56
BASE = 3.35
PANEL_WIDTH = 2.37
PANEL_BOTTOM = .50
PANEL_TOP = 1.59
PANEL_DEPTH = .017
# Soffit start, body span, eave span, seat elevation and seat span.
ROOFS = (
    (3.00, 1.32, 2.43, 3.58, 1.19),
    (3.96, 1.05, 1.94, 4.43, .91),
    (4.75, .84, 1.58, 5.18, .62),
)


def profile(name, sections, material, shade=1):
    stone(name, [square(z, width) for z, width in sections], material, shade)


def panel(side, material):
    """Make one recessed ansang in a square upper-pedestal facing stone."""
    half = PANEL_WIDTH / 2
    top, bottom = PANEL_TOP, PANEL_BOTTOM
    # Samples pair the perimeter with the shallow arch and its scalloped shoulder.
    x = (-1, -.94, -.88, -.79, -.68, -.58, -.48, -.35, -.19, 0,
         .19, .35, .48, .58, .68, .79, .88, .94, 1)
    arch = (.76, .86, .90, .92, .90, .92, .94, .92, .95, .97,
            .95, .92, .94, .92, .90, .92, .90, .86, .76)
    border = ([(u * half, top) for u in x] +
              [(half, 1.25), (half, .83)] +
              [(u * half, bottom) for u in reversed(x)] +
              [(-half, .83), (-half, 1.25)])
    outline = ([(u * 1.02, bottom + rise * (top - bottom)) for u, rise in zip(x, arch)] +
               [(1.04, 1.12), (1.035, .83)] +
               [(u * 1.015, bottom + .055) for u in reversed(x)] +
               [(-1.035, .83), (-1.04, 1.12)])

    def place(u, z, depth):
        n = half - depth
        a, b = ((u, -n), (n, u), (-u, n), (-n, -u))[side]
        return a, b, z

    outer = [place(u, z, 0) for u, z in border]
    lip = [place(u, z, 0) for u, z in outline]
    inset = [place(u * .988, 1.0 + (z - 1.0) * .975, PANEL_DEPTH)
             for u, z in outline]
    count = len(border)
    faces = []
    for ring in (0, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((ring + i, ring + count + i, ring + count + j, ring + j))
    faces.append(tuple(reversed(range(2 * count, 3 * count))))
    colored_mesh(f"Upper pedestal facing with ansang {side + 1}", outer + lip + inset,
                 faces, material, .88)


def soffit(roof):
    base, body, eave, top, _ = roof
    step = (top - base) * .45 / 5
    return [(base + i * step, body + .05 + (eave * .92 - body - .05) * i / 4, step)
            for i in range(5)]


def build(material):
    for row in (-1, 1):
        for col in (-1, 1):
            x = sorted((col * .006, col * BASE / 2))
            y = sorted((row * .006, row * BASE / 2))
            slab("Exposed lower footing stone", (*x, *y), 0, .19, material, .83)
    profile("Low exposed lower pedestal and beveled cap",
            ((.19, 3.31), (.27, 3.29), (.34, 2.74), (.43, 2.54), (.50, 2.37)),
            material, .90)
    for side in range(4):
        panel(side, material)
    profile("Upper cap with underside moulding and two square body seats",
            ((1.59, 2.39), (1.66, 2.45), (1.66, 2.64), (1.76, 2.64),
             (1.80, 2.58), (1.86, 1.60), (1.93, 1.48), (1.98, 1.39)),
            material, .94)

    low = 1.98
    for story, roof in enumerate(ROOFS, 1):
        base, body, eave, top, seat = roof
        stone(f"Body {story} with corner pilasters",
              [square(z, w, recess=.022) for z, w in
               ((low, body - .014), (low + .023, body), (base, body - .018))], material)
        rings = []
        for z, span, step in soffit(roof):
            rings.extend((square(z, span), square(z + step, span)))
        lift = eave * .025
        rings.extend((square(base + (top - base) * .47, eave - .03, lift * .30),
                      square(base + (top - base) * .56, eave, lift),
                      square(base + (top - base) * .64, eave - .04, lift),
                      square(top - .12, eave * .71, lift * .20),
                      square(top - .065, seat + .09),
                      square(top - .032, seat + .09),
                      square(top - .032, seat), square(top, seat)))
        stone(f"Roof {story} with five support courses and raised corners", rings, material, .93)
        low = top
    profile("Surviving square finial seat",
            ((low, .58), (5.34, .58), (5.34, .67), (5.43, .67),
             (5.43, .44), (5.53, .44), (HEIGHT, .40)), material, .91)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    model, = (obj for obj in scene.objects if obj.type == "MESH")
    points = [model.matrix_world @ vertex.co for vertex in model.data.vertices]
    for axis, (low, high) in enumerate(((-BASE / 2, BASE / 2), (-BASE / 2, BASE / 2), (0, HEIGHT))):
        assert abs(min(p[axis] for p in points) - low) < .001
        assert abs(max(p[axis] for p in points) - high) < .001

    graph = bpy.context.evaluated_depsgraph_get()

    def hit(origin, direction):
        found, point, *_ = scene.ray_cast(graph, origin, direction)
        assert found, origin
        return point

    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        for height, lateral, inset in ((1.04, 0, PANEL_DEPTH), (1.04, 1.12, 0), (1.58, 0, 0)):
            point = hit((2 * dx - lateral * dy, 2 * dy + lateral * dx, height), (-dx, -dy, 0))
            assert abs(point.x * dx + point.y * dy - (PANEL_WIDTH / 2 - inset)) < .001
        for roof in ROOFS:
            for z, span, step in soffit(roof):
                point = hit((3 * dx, 3 * dy, z + step / 2), (-dx, -dy, 0))
                assert abs(point.x * dx + point.y * dy - span / 2) < .001
    print("Reimport verified centered bounds, four recessed panels and all 60 soffit spans.")

    scene.world = bpy.data.worlds.new("Overcast sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.6, .66, .75, 1)
    background.inputs[1].default_value = .65
    bpy.ops.object.light_add(type="AREA", location=(-3, -5, 4))
    light = bpy.context.object
    light.rotation_euler = (Vector((0, 0, 2)) - light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = 850
    light.data.size = 4
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 650
    scene.render.resolution_y = 850
    scene.render.image_settings.file_format = "JPEG"
    for label, position, target, lens in (
        ("approach", (3.1, -10.3, 2.05), (0, 0, 2.65), 49),
        ("pedestal", (2.1, -5.9, 1.45), (0, 0, 1.35), 43),
    ):
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(AUDIT / f"{ID}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    material = bpy.data.materials.new("Weathered granite")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Granite"
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .93
    material.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    build(material)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["Exposed lower footing stone"]
    bpy.ops.object.join()
    bpy.context.object.name = "Giseong-ri stone pagoda"
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)
    if "--review" in sys.argv:
        review()
