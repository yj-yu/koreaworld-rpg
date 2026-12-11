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

# One side runs from bottom to top on +X. Its shallow setback leaves the
# raised corner pilasters visible at each end of the story stone.
STORY_SIDE = [(1, -.96), (1, -.73), (.998, -.71), (.954, -.70),
              (.954, .70), (.998, .71), (1, .73), (1, .96), (.984, .984)]
STORY_OUTLINE = (
    STORY_SIDE
    + [(-y, x) for x, y in STORY_SIDE]
    + [(-x, -y) for x, y in STORY_SIDE]
    + [(y, -x) for x, y in STORY_SIDE]
)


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


def block(name, bottom, top, span, outline=SQUARE):
    return stone(name, [(bottom, span - .024, 0), (bottom + .012, span, 0),
                        (top - .012, span, 0), (top, span - .024, 0)], outline)


def lotus_petal(offset, angle):
    """Shape a tapered relief along the sloping footing face."""
    sections = [
        (.061, 1.197, .021, .006),
        (.081, 1.187, .065, .029),
        (.116, 1.155, .088, .039),
        (.166, 1.109, .090, .034),
        (.207, 1.073, .078, .023),
        (.225, 1.053, .057, .006),
    ]
    vertices = []
    sides = 8
    for height, radius, half_width, relief in sections:
        for index in range(sides):
            phase = index * 2 * pi / sides
            x = offset + half_width * cos(phase)
            y = -(radius + relief * sin(phase))
            vertices.append((x * cos(angle) - y * sin(angle),
                             x * sin(angle) + y * cos(angle), height))
    top = len(vertices) - sides
    faces = [tuple(range(sides)), tuple(reversed(range(top, top + sides)))]
    for start in range(0, top, sides):
        for index in range(sides):
            following = (index + 1) % sides
            faces.append((start + index, start + index + sides,
                          start + following + sides, start + following))
    mesh = bpy.data.meshes.new("lotus-relief")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("lotus-relief", mesh)
    bpy.context.collection.objects.link(obj)


def roof(bottom, top, span, neck):
    # The survey elevation shows the roof flattening toward the eave
    # and steepening near the narrow seat above it.
    return stone("three-step-roof", [
        (bottom, span * .61, 0), (bottom + .026, span * .61, 0),
        (bottom + .026, span * .71, 0), (bottom + .052, span * .71, 0),
        (bottom + .052, span * .82, 0), (bottom + .081, span * .82, 0),
        (bottom + .095, span * .98, .048), (bottom + .128, span, .060),
        (bottom + .154, span * .97, .060),
        (bottom + .173, neck + (span - neck) * .73, .033),
        (bottom + (top - bottom) * .62, neck + (span - neck) * .38, .014),
        (bottom + (top - bottom) * .80, neck + (span - neck) * .13, .004),
        (top, neck, 0),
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
    subtract(obj, cutter)


def subtract(obj, cutter):
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("carved-stone", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def plinth_panel(obj, offset, angle):
    # A flat sill, rounded shoulders and three low crown lobes are visible
    # in the 2018 elevations. The depth and regularized outline are estimates.
    outline = [
        (-.172, .276), (.172, .276), (.195, .284), (.220, .310),
        (.228, .337), (.216, .360), (.188, .375), (.152, .371),
        (.125, .389), (.095, .392), (.067, .382), (.034, .378),
        (0, .394), (-.034, .378), (-.067, .382), (-.095, .392),
        (-.125, .389), (-.152, .371), (-.188, .375), (-.216, .360),
        (-.228, .337), (-.220, .310), (-.195, .284),
    ]
    vertices = [
        ((x + offset) * cos(angle) + depth * sin(angle),
         (x + offset) * sin(angle) - depth * cos(angle), height)
        for depth in (.91, .79) for x, height in outline
    ]
    count = len(outline)
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((j, i, i + count, j + count))
    mesh = bpy.data.meshes.new("lobed-panel-cutter")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    cutter = bpy.data.objects.new("lobed-panel-cutter", mesh)
    bpy.context.collection.objects.link(cutter)
    subtract(obj, cutter)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.context.scene.unit_settings.system = "METRIC"

    # Overall plan from the 2018 survey. Other spans and heights are
    # rounded readings of the front elevation, rebuilt as simple stone profiles.
    footing = stone("lotus-footing", [
        (0, 2.43, 0), (.035, 2.459, 0), (.085, 2.38, 0),
        (.19, 2.18, 0), (.24, 2.08, 0),
    ])
    for side in range(4):
        angle = side * pi / 2
        for index in range(10):
            lotus_petal((index - 4.5) * .202, angle)

    lower = block("lower-plinth", .23, .48, 1.67)
    for side in range(4):
        for offset in (-.55, 0, .55):
            plinth_panel(lower, offset, side * pi / 2)
    stone("lower-plinth-cap", [(.47, 1.98, 0), (.51, 2.008, 0),
                              (.60, 2.008, 0), (.65, 1.68, 0)])
    stone("upper-plinth-support", [(.64, 1.43, 0), (.73, 1.67, 0),
                                  (.87, 1.67, 0), (.92, 1.40, 0)])
    block("upper-plinth", .91, 1.29, 1.39)
    stone("upper-plinth-cap", [(1.28, 1.49, 0), (1.32, 1.66, 0),
                              (1.40, 1.66, 0), (1.49, 1.16, 0)])
    block("first-story-bearing-slab", 1.48, 1.66, 1.40)

    first = block("first-story", 1.65, 2.08, .93, STORY_OUTLINE)
    # Blender -Y exports to glTF +Z, the face with the niche.
    recess(first, (0, -.465, 1.87), (.125, .20, .26))
    roof(2.07, 2.43, 1.46, .89)
    block("second-story-bearing-slab", 2.42, 2.56, 1.04)
    block("second-story", 2.55, 2.70, .79, STORY_OUTLINE)
    roof(2.69, 3.05, 1.27, .77)
    block("third-story-bearing-slab", 3.04, 3.16, .88)
    block("third-story", 3.15, 3.27, .64, STORY_OUTLINE)
    roof(3.26, 3.58, 1.08, .59)
    block("finial-seat", 3.58, 3.75, .60)

    circle = [(cos(i * pi / 12), sin(i * pi / 12)) for i in range(24)]
    stone("inverted-bowl", [(3.74, .42, 0), (3.80, .44, 0), (3.87, .43, 0),
                            (3.93, .39, 0), (3.97, .30, 0)], circle)
    stone("lotus-finial", [(3.96, .28, 0), (4.00, .42, 0), (4.06, .53, 0),
                           (4.13, .57, 0), (4.19, .57, 0), (4.23, .53, 0)], circle)
    stone("finial-ring", [(4.22, .32, 0), (4.26, .38, 0), (4.31, .40, 0),
                          (4.36, .36, 0), (4.40, .27, 0)], circle)
    stone("finial-jewel", [(4.39, .23, 0), (4.43, .28, 0), (4.47, .27, 0),
                           (4.51, .23, 0), (4.54, .16, 0), (4.55, .08, 0)], circle)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = footing
    bpy.ops.object.join()
    footing.name = ASSET_ID
    # Preserve the near-square surveyed plan while centering the footing.
    for vertex in footing.data.vertices:
        vertex.co.y *= 2.425 / 2.459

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
