"""Build the Sinboksa pagoda with Blender in background mode (-b -P)."""

from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy


ASSET_ID = "gangneung-sinboksa-pagoda"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET_ID}.glb"
# Counterclockwise plan with extra stations to shape the eave tips.
SQUARE = [(1, 0), (1, .76), (.98, .98), (.76, 1), (0, 1), (-.76, 1),
          (-.98, .98), (-1, .76), (-1, 0), (-1, -.76), (-.98, -.98),
          (-.76, -1), (0, -1), (.76, -1), (.98, -.98), (1, -.76)]


def stone(name, rings, outline=SQUARE):
    """Build from (elevation, span, corner rise) rings in meters."""
    vertices = [(x * span / 2, y * span / 2, z + rise * min(abs(x), abs(y)) ** 4)
                for z, span, rise in rings for x, y in outline]
    count = len(outline)
    top = len(vertices) - count
    faces = [tuple(reversed(range(count))), tuple(range(top, top + count))]
    for start in range(0, top, count):
        for i in range(count):
            j = (i + 1) % count
            faces.append((start + i, start + j, start + j + count, start + i + count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def block(name, bottom, top, span):
    return stone(name, [(bottom, span - .024, 0), (bottom + .012, span, 0),
                        (top - .012, span, 0), (top, span - .024, 0)])


def roof(bottom, top, span, neck):
    return stone("three-step-roof", [
        (bottom, span * .61, 0), (bottom + .026, span * .61, 0),
        (bottom + .026, span * .71, 0), (bottom + .052, span * .71, 0),
        (bottom + .052, span * .82, 0), (bottom + .081, span * .82, 0),
        (bottom + .095, span * .98, .048), (bottom + .128, span, .060),
        (bottom + .154, span * .97, .060), (top, neck, 0),
    ])


def recess(obj, center, dimensions):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    cutter = bpy.context.object
    cutter.scale = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = cutter.modifiers.new("round-cut-edges", "BEVEL")
    bevel.width = .023
    bevel.segments = 3
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("carved-stone", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    footing = stone("lotus-footing", [
        (0, 2.62, 0), (.036, 2.68, 0), (.11, 2.62, 0),
        (.18, 2.38, 0), (.22, 2.30, 0),
    ])
    # Six paired petal lobes per side. The corners share the outer lobes.
    for side in range(4):
        angle = side * pi / 2
        for index in range(6):
            offset = (index - 2.5) * .39
            x = offset * cos(angle) + 1.25 * sin(angle)
            y = offset * sin(angle) - 1.25 * cos(angle)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6,
                                                 location=(x, y, .103))
            petal = bpy.context.object
            petal.name = "lotus-petal"
            petal.rotation_euler.z = angle
            petal.scale = (.155, .104, .087)

    lower = block("lower-plinth", .21, .44, 2.29)
    for offset in (-.62, 0, .62):
        for sign in (-1, 1):
            recess(lower, (offset, sign * 1.15, .32), (.36, .11, .135))
            recess(lower, (sign * 1.15, offset, .32), (.11, .36, .135))
    stone("lower-plinth-cap", [(.43, 2.35, 0), (.49, 2.57, 0),
                              (.57, 2.55, 0), (.65, 2.12, 0)])
    block("upper-plinth-support", .64, .78, 2.04)
    upper = block("upper-plinth", .77, 1.25, 1.90)
    for sign in (-1, 1):
        recess(upper, (0, sign * .975, 1.01), (1.43, .125, .39))
        recess(upper, (sign * .975, 0, 1.01), (.125, 1.43, .39))
    stone("upper-plinth-cap", [(1.24, 1.94, 0), (1.29, 2.23, 0),
                              (1.375, 2.23, 0), (1.48, 1.76, 0)])
    block("first-story-bearing-slab", 1.47, 1.66, 1.87)

    first = block("first-story", 1.65, 2.30, 1.30)
    # Blender -Y exports to glTF +Z, the face with the niche.
    recess(first, (0, -.65, 1.98), (.34, .28, .37))
    roof(2.29, 2.62, 2.13, 1.01)
    block("second-story-bearing-slab", 2.61, 2.76, 1.18)
    block("second-story", 2.75, 2.99, .95)
    roof(2.98, 3.29, 1.79, .83)
    block("third-story-bearing-slab", 3.28, 3.40, .99)
    block("third-story", 3.39, 3.58, .76)
    roof(3.57, 3.87, 1.48, .61)
    block("finial-seat", 3.86, 3.99, .70)

    circle = [(cos(i * pi / 12), sin(i * pi / 12)) for i in range(24)]
    petals = [(x * (1 if i % 3 == 0 else .89), y * (1 if i % 3 == 0 else .89))
              for i, (x, y) in enumerate(circle)]
    stone("inverted-bowl", [(3.98, .47, 0), (4.04, .48, 0),
                            (4.13, .34, 0), (4.16, .28, 0)], circle)
    stone("lotus-finial", [(4.15, .28, 0), (4.22, .56, 0),
                           (4.30, .64, 0), (4.33, .42, 0)], petals)
    stone("finial-ring", [(4.32, .37, 0), (4.38, .40, 0), (4.41, .29, 0)], circle)
    stone("finial-jewel", [(4.40, .28, 0), (4.45, .32, 0), (4.49, .26, 0),
                           (4.55, .07, 0)], circle)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = ASSET_ID

    rng = Random(87)
    colors = footing.data.color_attributes.new(name="granite", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(footing.data.vertices, colors.data):
        x, y, z = vertex.co
        tone = .27 + .035 * sin(x * 13 + z * 19) * cos(y * 17 - z * 10)
        tone += rng.uniform(-.021, .021)
        color.color = (tone * 1.04, tone, tone * .92, 1)

    material = bpy.data.materials.new("weathered-granite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    color_node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    color_node.layer_name = colors.name
    material.node_tree.links.new(color_node.outputs["Color"], shader.inputs["Base Color"])
    footing.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              use_selection=True, export_yup=True)


if __name__ == "__main__":
    main()
