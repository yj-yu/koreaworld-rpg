"""Build original stone flagpole supports at Gulsansa Temple Site.

Run from any directory with Blender in background mode and --python this file.
Blender uses meters and Z up. The glTF export uses meters and +Y up.
"""

from math import pi
from pathlib import Path

import bpy
from mathutils import Vector, noise


ASSET = "gangneung-gulsansa-flagpole-supports"
OUTPUT = Path(__file__).resolve().parents[2] / "public" / "models" / "heroes" / f"{ASSET}.glb"

# An authored, chamfered section for each rough-hewn monolith. The long axis
# between the two supports is local X. No geographic rotation is applied.
SECTION_CORNERS = (
    (-0.50, -0.30), (-0.35, -0.48), (-0.10, -0.50), (0.17, -0.49),
    (0.37, -0.44), (0.50, -0.26), (0.49, 0.03), (0.48, 0.30),
    (0.34, 0.47), (0.08, 0.50), (-0.17, 0.49), (-0.39, 0.45),
    (-0.49, 0.26), (-0.50, -0.02),
)

SECTION = tuple(
    (a[0] + (b[0] - a[0]) * step / 4, a[1] + (b[1] - a[1]) * step / 4)
    for a, b in zip(SECTION_CORNERS, SECTION_CORNERS[1:] + SECTION_CORNERS[:1])
    for step in range(4)
)

# Normalized height, section width, depth and offsets from the base center.
# Profiles are visual estimates. The taller support uses the reported 5.4 m.
EAST_PROFILE = (
    (0.0, 1.02, 1.08, 0.0, 0.0),
    (0.12, 1.00, 1.15, -0.02, -0.025),
    (0.65, 0.99, 1.10, 0.01, 0.015),
    (0.84, 0.93, 1.00, 0.02, 0.035),
    (0.94, 0.76, 0.63, 0.05, 0.035),
    (0.98, 0.55, 0.31, 0.045, 0.05),
    (1.0, 0.15, 0.08, 0.14, 0.15),
)
WEST_PROFILE = (
    (0.0, 1.02, 1.08, 0.0, 0.0),
    (0.14, 1.03, 1.12, -0.01, 0.02),
    (0.62, 1.00, 1.11, -0.02, -0.015),
    (0.83, 0.94, 0.96, -0.015, 0.01),
    (0.94, 0.81, 0.69, 0.02, 0.02),
    (0.98, 0.62, 0.43, 0.045, 0.06),
    (1.0, 0.39, 0.26, 0.04, 0.085),
)


def stone_profile(center, height, profile, seed):
    vertices = []
    for lower, upper in zip(profile, profile[1:]):
        band_count = max(1, round((upper[0] - lower[0]) * height / 0.045))
        for step in range(band_count):
            fraction = step / band_count
            band = tuple(a + (b - a) * fraction for a, b in zip(lower, upper))
            vertices.extend(stone_ring(center, height, band, seed))
    vertices.extend(stone_ring(center, height, profile[-1], seed))

    sides = len(SECTION)
    last = len(vertices) - sides
    faces = [tuple(reversed(range(sides)))]
    for ring in range(0, last, sides):
        for i in range(sides):
            a, b = ring + i, ring + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(last, last + sides)))

    mesh = bpy.data.meshes.new("hewn-stone")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for face in mesh.polygons[1:-1]:
        face.use_smooth = True
    stone = bpy.data.objects.new("stone-support", mesh)
    bpy.context.collection.objects.link(stone)
    # Establish explicit faces before cutting the shafts' nonplanar surfaces.
    bpy.context.view_layer.objects.active = stone
    triangulate = stone.modifiers.new("Triangulate stone surface", "TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=triangulate.name)
    return stone


def stone_ring(center, height, band, seed):
    level, width, depth, dx, dy = band
    z = level * height
    # The lower shaft shows stronger tooling than the rounded tip. Use two
    # scales of shallow relief and keep the ground line and top at their levels.
    tooling = 0.027 - 0.016 * level
    for x, y in SECTION:
        point = Vector((x * width, y * depth, z))
        sample = point * 8 + Vector((seed, seed, seed))
        offset = noise.noise_vector(sample) * 0.014
        offset += noise.noise_vector(point * 18 + Vector((seed, 0, seed))) * tooling
        vertical_offset = offset.z if 0 < level < 1 else 0
        yield (center + dx + point.x + offset.x, dy + point.y + offset.y, z + vertical_offset)


def bore(stone, center, height, radius):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=20, radius=radius, depth=1.36,
        location=(center, -0.02, height), rotation=(0, pi / 2, 0),
    )
    cutter = bpy.context.object
    bpy.context.view_layer.objects.active = stone
    modifier = stone.modifiers.new("flagpole fixing bore", "BOOLEAN")
    modifier.operation = "DIFFERENCE"
    modifier.solver = "EXACT"
    modifier.object = cutter
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def finish(stone):
    mesh = stone.data
    colors = mesh.color_attributes.new(name="Stone", type="FLOAT_COLOR", domain="POINT")
    for vertex, color in zip(mesh.vertices, colors.data):
        pos = vertex.co
        mottling = 0.037 * noise.noise(pos * 4.5) + 0.088 * noise.noise(pos * 24)
        patina = max(0, noise.noise(pos * 1.25) - 0.14) * 0.14
        base = 0.205 + mottling - patina
        color.color = (base, base - 0.008, base - 0.021 - patina * 0.35, 1.0)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"

    # Target a nominal 1 m face-to-face gap on the estimated 1.02 m sections.
    # The south elevation supports this proportion. Survey dimensions are pending.
    half_spacing = (1.02 + 1.0) / 2
    east = stone_profile(-half_spacing, 5.4, EAST_PROFILE, 13)
    west = stone_profile(half_spacing, 5.18, WEST_PROFILE, 29)
    # The heritage photographs show upper and lower openings on both faces.
    for stone, center, upper_height in ((east, -half_spacing, 4.76), (west, half_spacing, 4.55)):
        bore(stone, center, 1.22, 0.105)
        bore(stone, center, upper_height, 0.085)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = east
    bpy.ops.object.join()
    east.name = ASSET

    material = bpy.data.materials.new("Weathered granodiorite")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.93
    east.data.materials.append(material)
    finish(east)

    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True,
        export_vertex_color="ACTIVE", export_texcoords=False, export_animations=False,
    )


if __name__ == "__main__":
    main()
