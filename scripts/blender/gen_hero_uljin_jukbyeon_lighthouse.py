"""Build the Jukbyeon lighthouse exterior from original Blender geometry."""

from math import cos, pi, sin, tan
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector


ASSET = Path(__file__).resolve().parents[2] / "public/models/heroes/uljin-jukbyeon-lighthouse.glb"


def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return mat


def profile(name, rings, mat, sides=8, loop=False):
    """Build a capped solid or a rail with a closed cross section."""
    vertices = []
    for height, apothem in rings:
        for side in range(sides):
            theta = (2 * side + 1) * pi / sides
            radius = apothem / cos(pi / sides)
            vertices.append((radius * cos(theta), radius * sin(theta), height))
    faces = [] if loop else [tuple(reversed(range(sides)))]
    for band in range(len(rings) if loop else len(rings) - 1):
        next_band = (band + 1) % len(rings)
        for side in range(sides):
            a = band * sides + side
            b = band * sides + (side + 1) % sides
            c = next_band * sides + (side + 1) % sides
            d = next_band * sides + side
            faces.append((a, b, c, d))
    if not loop:
        faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def box(name, center, size, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def bar(name, start, end, width, depth, mat):
    axis = Vector(end) - Vector(start)
    obj = box(name, (Vector(start) + Vector(end)) / 2, (width, depth, axis.length), mat)
    obj.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()


def recess(shaft, name, width, bottom, top, back, infill):
    cutter = box(name, (0, (back - 2.1) / 2, (bottom + top) / 2),
                 (width, back + 2.1, top - bottom))
    bpy.context.view_layer.objects.active = shaft
    cut = shaft.modifiers.new(name, "BOOLEAN")
    cut.operation = "DIFFERENCE"
    cut.object = cutter
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    box(name, (0, back - 0.014, (bottom + top) / 2),
        (width - 0.014, 0.024, top - bottom - 0.02), infill)


def build():
    white = material("Painted concrete", (0.79, 0.80, 0.77), 0.83)
    trim = material("Painted metal and trim", (0.61, 0.64, 0.62), 0.61)
    dark = material("Door and ironwork", (0.055, 0.064, 0.065), 0.72)
    glazing = material("Shaded glazing", (0.18, 0.23, 0.25), 0.31)

    # The entrance elevation is Blender -Y, exported as glTF +Z.
    shaft = profile("Tapered octagonal shaft",
                    [(0, 1.83), (0.30, 1.83), (0.37, 1.78),
                     (11.95, 1.44), (12.15, 1.44)], white)
    recess(shaft, "Entrance leaf", 1.04, 0.02, 2.21, -1.48, dark)
    for x in (-0.62, 0.62):
        box("Door surround", (x, -1.79, 1.13), (0.19, 0.21, 2.26), white)
    box("Door lintel", (0, -1.79, 2.29), (1.55, 0.27, 0.20), white)
    box("Door cornice", (0, -1.80, 2.43), (1.74, 0.32, 0.09), white)

    # A small raised chevron sits between the entrance cornice and lower sash.
    chevron = [(-0.55, 3.04), (0, 3.28), (0.55, 3.04),
               (0.55, 3.15), (0, 3.39), (-0.55, 3.15)]
    mesh = bpy.data.meshes.new("Chevron moulding")
    vertices = [(x, y, z) for y in (-1.79, -1.67) for x, z in chevron]
    faces = [tuple(range(6)), tuple(reversed(range(6, 12)))]
    for i in range(6):
        next_i = (i + 1) % 6
        faces.append((i, i + 6, next_i + 6, next_i))
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    moulding = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(moulding)
    mesh.materials.append(white)
    for bottom, back, face in ((3.95, -1.43, -1.66), (10.83, -1.23, -1.47)):
        top = bottom + 0.91
        recess(shaft, "Recessed sash", 0.59, bottom, top, back, glazing)
        for height in (bottom + 0.22, bottom + 0.72):
            box("Sash rail", (0, back - 0.045, height), (0.57, 0.05, 0.055), trim)
        for height in (bottom - 0.06, top + 0.06):
            box("Projecting window trim", (0, face, height), (0.81, 0.26, 0.13), white)

    profile("Gallery corbel and deck",
            [(11.89, 1.43), (12.08, 1.49), (12.52, 1.76),
             (12.63, 1.81), (12.94, 1.81)], white)
    half_edge = 1.74 * tan(pi / 8)
    for side in range(8):
        angle = side * pi / 4
        for offset, width, depth in (
            (-half_edge + 0.055, 0.16, 0.14),
            (0, 0.11, 0.13),
        ):
            x = offset * cos(angle) + 1.735 * sin(angle)
            y = offset * sin(angle) - 1.735 * cos(angle)
            post = box("Gallery upright", (x, y, 13.27), (width, depth, 0.70), white)
            post.rotation_euler.z = angle
            # The deck and upper rail enclose the ends of each upright.
            mesh = bmesh.new()
            mesh.from_mesh(post.data)
            caps = [face for face in mesh.faces if abs(face.normal.z) > 0.99]
            bmesh.ops.delete(mesh, geom=caps, context="FACES_ONLY")
            mesh.to_mesh(post.data)
            mesh.free()
    # Continuous octagonal bands meet at mitres; no overlapping beam ends.
    profile("Gallery cap rail",
            [(13.58, 1.665), (13.58, 1.815), (13.68, 1.815), (13.68, 1.665)],
            white, loop=True)
    profile("Gallery intermediate rail",
            [(13.24, 1.71), (13.24, 1.77), (13.30, 1.77), (13.30, 1.71)],
            white, loop=True)

    profile("Lantern base and enclosed drum",
            [(12.93, 0.98), (13.31, 0.98), (13.35, 0.89), (14.59, 0.89)], trim, 24)
    for side in range(12):
        angle = side * pi / 6
        x, y = 0.90 * sin(angle), -0.90 * cos(angle)
        frame = box("Lantern seam", (x, y, 13.99), (0.042, 0.058, 1.18), white)
        frame.rotation_euler.z = angle
    profile("Lantern dome and finial",
            [(14.55, 0.93), (14.67, 0.93), (14.85, 0.81),
             (15.04, 0.61), (15.25, 0.29), (15.31, 0.10),
             (15.40, 0.065), (15.60, 0.018)], white, 24)
    for y in (0.01, 0.28):
        bar("Lantern access ladder stile", (-1.22, y, 12.95),
            (-0.93, y, 14.80), 0.045, 0.045, dark)
    for step in range(1, 7):
        fraction = step / 7
        box("Lantern access ladder rung",
            (-1.22 + 0.29 * fraction, 0.145, 12.95 + 1.85 * fraction),
            (0.045, 0.28, 0.04), dark)

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Jukbyeon lighthouse"


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    bpy.ops.export_scene.gltf(filepath=str(ASSET), export_format="GLB",
                              export_yup=True, export_animations=False)
