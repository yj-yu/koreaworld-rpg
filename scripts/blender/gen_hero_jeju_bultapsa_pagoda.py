"""Build the Bultapsa pagoda: blender -b -t 4 -P this_script.py."""

from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy


ROOT = Path(__file__).resolve().parents[2]
ASSET_ID = "jeju-bultapsa-pagoda"
RNG = Random(1187)

# Counterclockwise perimeter, with extra stations for the rising corners.
OUTLINE = [
    (1.0, 0.88), (0.88, 1.0), (0.53, 1.0), (0.0, 1.0),
    (-0.53, 1.0), (-0.88, 1.0), (-1.0, 0.88), (-1.0, 0.53),
    (-1.0, 0.0), (-1.0, -0.53), (-1.0, -0.88), (-0.88, -1.0),
    (-0.53, -1.0), (0.0, -1.0), (0.53, -1.0), (0.88, -1.0),
    (1.0, -0.88), (1.0, -0.53), (1.0, 0.0), (1.0, 0.53),
]


def stone(name, profile):
    """Build a basalt block from (height, width, depth, corner rise) rings."""
    vertices = []
    for z, width, depth, rise in profile:
        for x, y in OUTLINE:
            corner = max(0, (min(abs(x), abs(y)) - 0.53) / 0.35)
            chip = RNG.uniform(0.978, 1.0)
            vertices.append((x * width * chip / 2, y * depth * chip / 2, z + rise * corner))
    count = len(OUTLINE)
    top = len(vertices) - count
    faces = [tuple(reversed(range(count))), tuple(range(top, top + count))]
    for lower in range(0, top, count):
        for index in range(count):
            next_index = (index + 1) % count
            faces.append(tuple(lower + offset for offset in
                               (index, next_index, next_index + count, index + count)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def cut(obj, cutter):
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("recess", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def block(name, bottom, top, width, depth):
    return stone(name, [
        (bottom, width * 0.97, depth * 0.97, 0),
        (bottom + 0.025, width, depth, 0),
        (top - 0.025, width * 0.98, depth * 0.98, 0),
        (top, width * 0.94, depth * 0.94, 0),
    ])


def capstone(bottom, top, width, depth, rise):
    return stone("overhanging-roof-stone", [
        (bottom, width * 0.87, depth * 0.87, rise * 0.6),
        (bottom + 0.035, width, depth, rise),
        (top - 0.090, width * 0.99, depth * 0.99, rise),
        (top - 0.044, width * 0.86, depth * 0.86, rise * 0.65),
        (top, width * 0.59, depth * 0.59, 0),
    ])


def carve_plinth(panel):
    # Shallow lobed depressions stand in for weathered carving on three faces.
    # Each cutter closes behind the facing surface so there is real relief.
    for angle in (0, pi / 2, -pi / 2):
        vertices = []
        for depth in (0.440, 0.54):
            for i in range(24):
                phase = 2 * pi * i / 24
                lobe = 0.91 + 0.09 * cos(4 * phase)
                x = 0.29 * lobe * cos(phase)
                y = -depth
                z = 0.31 + 0.125 * lobe * sin(phase)
                vertices.append((x * cos(angle) - y * sin(angle),
                                 x * sin(angle) + y * cos(angle), z))
        faces = [tuple(range(23, -1, -1)), tuple(range(24, 48))]
        for index in range(24):
            nxt = (index + 1) % 24
            faces.append((index, nxt, nxt + 24, index + 24))
        mesh = bpy.data.meshes.new("plinth-cutter")
        mesh.from_pydata(vertices, [], faces)
        cutter = bpy.data.objects.new("plinth-cutter", mesh)
        bpy.context.collection.objects.link(cutter)
        cut(panel, cutter)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    footing = block("ground-slab", 0, 0.16, 1.43, 1.36)
    panel = block("single-plinth", 0.15, 0.55, 0.98, 0.95)
    carve_plinth(panel)
    plinth_cap = capstone(0.54, 0.78, 1.27, 1.21, 0.011)

    # Body heights, body widths and roof spans are visual estimates in meters.
    tiers = [
        (1.15, 1.40, 0.74, 1.35),
        (1.79, 2.02, 0.60, 1.15),
        (2.38, 2.60, 0.51, 1.04),
        (2.91, 3.11, 0.44, 0.90),
        (3.37, 3.57, 0.36, 0.76),
    ]
    parts = [footing, panel, plinth_cap]
    bottom = 0.77
    for index, (body_top, roof_top, body_width, roof_width) in enumerate(tiers):
        body = block("body-stone", bottom, body_top, body_width, body_width * 0.95)
        if index == 0:
            # Blender -Y becomes glTF +Z. The recess has a closed stone back.
            bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.34, 0.965))
            cutter = bpy.context.object
            cutter.scale = (0.174, 0.34, 0.174)
            cut(body, cutter)
        roof = capstone(body_top - 0.01, roof_top, roof_width, roof_width * 0.95, 0.035)
        parts.extend((body, roof))
        bottom = roof_top - 0.01

    parts.append(block("finial-seat", 3.56, 3.68, 0.38, 0.35))
    parts.append(stone("top-stone", [
        (3.675, 0.41, 0.37, 0),
        (3.71, 0.43, 0.39, 0),
        (3.80, 0.41, 0.37, 0),
        (3.85, 0.32, 0.29, 0),
    ]))

    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = ASSET_ID
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    colors = obj.data.color_attributes.new(name="basalt", type="FLOAT_COLOR", domain="POINT")
    for color in colors.data:
        tone = RNG.uniform(0.095, 0.19)
        color.color = (tone, tone * 0.97, tone * 0.92, 1.0)

    material = bpy.data.materials.new("weathered-basalt")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.94
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    obj.data.materials.append(material)

    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / "public" / "models" / "heroes" / f"{ASSET_ID}.glb"),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
    )


if __name__ == "__main__":
    main()
