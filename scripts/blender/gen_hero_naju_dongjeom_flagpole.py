"""Build the standing Naju stone flagpole with Blender in background mode."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector, noise


ASSET = "naju-dongjeom-flagpole"
OUTPUT = Path(__file__).resolve().parents[2] / "public/models/heroes" / f"{ASSET}.glb"
# Lap centers and lengths estimated from the 2017 repair elevations.
JOINTS = ((4.00, 0.80), (6.28, 0.60), (7.70, 0.67), (9.10, 0.63))
STONE = (0.32, 0.30, 0.255)
IRON = (0.115, 0.066, 0.047)


def loft(name, rings, color, weathering=0.0):
    count = len(rings[0])
    points = [point for ring in rings for point in ring]
    faces = [tuple(reversed(range(count)))]
    for base in range(0, len(points) - count, count):
        for i in range(count):
            a = base + i
            b = base + (i + 1) % count
            faces.append((a, b, b + count, a + count))
    faces.append(tuple(range(len(points) - count, len(points))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj["color"] = color
    obj["weathering"] = weathering
    return obj


def octagon(z, radius, subdivisions=1):
    corners = [Vector((radius * cos(i * pi / 4), radius * sin(i * pi / 4), z))
               for i in range(8)]
    return [corners[i].lerp(corners[(i + 1) % 8], step / subdivisions)
            for i in range(8) for step in range(subdivisions)]


def shaft_radius(z):
    return 0.355 - 0.0155 * z


def block(name, center, dimensions, color, bevel, weathering=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    modifier = obj.modifiers.new("Rounded edges", "BEVEL")
    modifier.width = bevel
    modifier.segments = 2
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj["color"] = color
    obj["weathering"] = weathering
    return obj


def cut_half(obj, low, high, side):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side * 0.503, 0, (low + high) / 2))
    cutter = bpy.context.object
    cutter.dimensions = (1.02, 2, high - low)
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("Lap shoulder", "BOOLEAN")
    modifier.object = cutter
    modifier.operation = "DIFFERENCE"
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def build_shaft():
    spans = [(z - length / 2, z + length / 2) for z, length in JOINTS]
    for i, (bottom, top) in enumerate(zip([0.46] + [a for a, _ in spans],
                                           [b for _, b in spans] + [10.42])):
        steps = round((top - bottom) / 0.13)
        heights = [bottom + (top - bottom) * step / steps for step in range(steps + 1)]
        stone = loft(f"shaft-stone-{i + 1}",
                     [octagon(z, shaft_radius(z), 4) for z in heights], STONE, 1.0)
        if i:
            cut_half(stone, bottom - 0.05, spans[i - 1][1] - 0.008, -1)
        if i < len(spans):
            cut_half(stone, spans[i][0] + 0.008, top + 0.05, 1)

    for i, (low, high) in enumerate(spans, 1):
        for level in (low + 0.039, high - 0.039):
            heights = (level - 0.038, level + 0.038)
            loft(f"lap-{i}-strap", [octagon(z, shaft_radius(z) + 0.017) for z in heights], IRON)
            face_x = shaft_radius(level) * cos(pi / 8)
            block("strap-closure", (face_x, -0.106, level), (0.071, 0.074, 0.078), IRON, 0.008)
        for fraction in (0.30, 0.70):
            z = low + fraction * (high - low)
            # Put opposite pin heads on the same axis through the two lap halves.
            for sign in (-1, 1):
                bpy.ops.mesh.primitive_cylinder_add(
                    vertices=8, radius=0.038, depth=0.040,
                    location=(sign * (shaft_radius(z) * 0.95 + 0.006), -0.046, z),
                    rotation=(0, pi / 2, 0),
                )
                pin = bpy.context.object
                pin.name = "lap-pin-head"
                pin["color"] = IRON
                pin["weathering"] = 0.0


def build_footing():
    block("buried-footing", (0, 0, 0.10), (2.98, 2.21, 0.20), STONE, 0.045, 0.6)
    for side in (-1, 1):
        block("footing-end", (side * 1.32, 0, 0.19), (0.38, 2.19, 0.36), STONE, 0.048, 0.65)
        block("footing-side", (0, side * 0.96, 0.18), (2.26, 0.33, 0.33), STONE, 0.044, 0.7)
        # The outer shoulder rounds down, while the inner edge rises to a flat seat.
        section = ((0.29, 0.18), (0.91, 0.18), (0.87, 0.48), (0.74, 2.50),
                   (0.72, 2.66), (0.66, 2.73), (0.52, 2.77), (0.34, 2.77))
        front = [(side * x, -0.40 + 0.049 * z, z) for x, z in section]
        back = [(x, -y, z) for x, y, z in front]
        rings = [front, back] if side == -1 else [list(reversed(front)), list(reversed(back))]
        loft("stone-brace", rings, STONE, 0.8)
    loft("brace-level-collar", [octagon(z, shaft_radius(z) + extra) for z, extra in
                               ((2.70, 0.016), (2.72, 0.035), (2.80, 0.035),
                                (2.82, 0.019))], (0.19, 0.14, 0.10), 0.35)
    loft("shaft-seat", [octagon(z, radius) for z, radius in
                        ((0.20, 0.42), (0.28, 0.40), (0.48, 0.34))], STONE, 0.6)


def build_crown():
    rings = []
    for level, radius, lift in (
        (10.29, 0.18, 0), (10.39, 0.30, 0.035), (10.49, 0.49, 0.11),
        (10.56, 0.50, 0.10), (10.62, 0.39, 0.065), (10.76, 0.17, 0.0),
    ):
        ring = []
        for i, point in enumerate(octagon(level, radius, 4)):
            point.z += lift * (cos(i * pi / 2) + 1) / 2
            ring.append(point)
        rings.append(ring)
    loft("eight-corner-stone-canopy", rings, STONE, 0.8)
    loft("finial", [octagon(z, radius, 2) for z, radius in
                   ((10.73, 0.114), (10.80, 0.134), (10.90, 0.10),
                    (10.97, 0.057), (11.0, 0.023))], STONE, 0.7)


def finish_meshes():
    material = bpy.data.materials.new("stone-and-iron")
    if not material.use_nodes:
        material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.87
    colors = material.node_tree.nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "surface"
    material.node_tree.links.new(colors.outputs["Color"], shader.inputs["Base Color"])
    for obj in bpy.context.scene.objects:
        mesh = obj.data
        mesh.materials.clear()
        mesh.materials.append(material)
        layer = mesh.color_attributes.new(name="surface", type="BYTE_COLOR", domain="POINT")
        for vertex in mesh.vertices:
            p = obj.matrix_world @ vertex.co
            grain = noise.noise(p * 19) * 0.18 + noise.noise(p * 2.6) * 0.25
            multiplier = 1 + obj["weathering"] * grain
            layer.data[vertex.index].color = (*(c * multiplier for c in obj["color"]), 1)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["buried-footing"]
    bpy.ops.object.join()
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.context.object.name = ASSET
    # Recalculate the brace normals along with the rest of the mesh.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build_footing()
    build_shaft()
    build_crown()
    finish_meshes()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB", export_yup=True)


if __name__ == "__main__":
    main()
