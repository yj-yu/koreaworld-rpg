"""Generate an original, unplaced Seoul alley mirror facing glTF +Z.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_alley_mirror.py
Append `-- --rain-hood` to export the unplaced hood variant.
Append `-- --bolt-down-base` to export the unplaced surface-mounted variant.
"""
import argparse
from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bpy
import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, make_box, make_cyl


FILENAME = "seoul-alley-mirror-illustrative.glb"
HOOD_FILENAME = "seoul-alley-mirror-illustrative-rain-hood.glb"
BASE_FILENAME = "seoul-alley-mirror-illustrative-bolt-down-base.glb"
SEGMENTS = 32
HEAD_HEIGHT = 2.05


def material(name, rgb, roughness, metallic):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return mat


def add_profile(mesh, profile, material_index, front, flat_center=False):
    """Revolve radius and Blender Y pairs around the horizontal mirror axis."""
    rings = []
    for radius, y in profile:
        ring = []
        for index in range(SEGMENTS):
            angle = tau * index / SEGMENTS
            ring.append(mesh.verts.new((radius * cos(angle), y,
                                        HEAD_HEIGHT + radius * sin(angle))))
        rings.append(ring)

    # The first ring is a disk. Each following ring extends its radial profile.
    face = mesh.faces.new(rings[0] if front else rings[0][::-1])
    face.material_index = material_index
    face.smooth = not flat_center
    for inner, outer in zip(rings, rings[1:]):
        for i in range(SEGMENTS):
            j = (i + 1) % SEGMENTS
            corners = (inner[i], outer[i], outer[j], inner[j])
            face = mesh.faces.new(corners if front else corners[::-1])
            face.material_index = material_index
            face.smooth = True


def add_rain_hood(mesh):
    """Sweep a thin visor with a rounded leading edge over the upper rim."""
    sections = 16
    rings = []
    for index in range(sections + 1):
        fraction = index / sections
        angle = pi / 8 + 3 * pi / 4 * fraction
        # Keep the root seated in the housing and blend the projection toward the ends.
        tip_y = -.163 - .092 * sin(pi * fraction)
        profile = ((.333, -.137), (.334, tip_y + .004), (.331, tip_y),
                   (.327, tip_y), (.325, tip_y + .004), (.324, -.137))
        rings.append([
            mesh.verts.new((radius * cos(angle), y, HEAD_HEIGHT + radius * sin(angle)))
            for radius, y in profile
        ])

    faces = [mesh.faces.new(rings[0][::-1]), mesh.faces.new(rings[-1])]
    for inner, outer in zip(rings, rings[1:]):
        for i in range(len(inner)):
            j = (i + 1) % len(inner)
            face = mesh.faces.new((inner[i], inner[j], outer[j], outer[i]))
            face.smooth = i != len(inner) - 1
            faces.append(face)
    bmesh.ops.recalc_face_normals(mesh, faces=faces)
    for face in faces:
        face.material_index = 1


def make_base_plate():
    """Build a chamfered flange with its underside on the ground plane."""
    mesh = bmesh.new()
    angles = [tau * i / 16 for i in range(16)]
    rings = [
        [mesh.verts.new((r * cos(angle), r * sin(angle), z)) for angle in angles]
        for r, z in ((.108, 0), (.108, .009), (.104, .013))
    ]
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(angles)):
            j = (i + 1) % len(angles)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    return mesh


def main():
    parser = argparse.ArgumentParser()
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--rain-hood", action="store_true")
    variant.add_argument("--bolt-down-base", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh = bmesh.new()
    pole_base = .013 if args.bolt_down_base else 0
    pole_height = 2.22 - pole_base
    support_parts = [
        make_cyl(.036, .036, pole_height, 12, (0, 0, pole_base + pole_height / 2)),
        make_cyl(.043, .043, .11, 12, (0, 0, 2.05)),
        make_box(.065, .105, .076, (0, -.059, 2.05)),
    ]
    if args.bolt_down_base:
        support_parts.append(make_base_plate())
        for x in (-.058, .058):
            for y in (-.058, .058):
                support_parts.append(make_cyl(.015, .015, .003, 12, (x, y, .0145)))
                support_parts.append(make_cyl(.010, .010, .008, 6, (x, y, .020)))
    # Clamp ears overlap the collar and leave a visible split outboard.
    # Hex ends sit proud of each ear, with a shank visible in the split.
    bolt_axis = Matrix.Rotation(pi / 2, 3, "X")
    for side in (-1, 1):
        for y in (-.009, .009):
            support_parts.append(make_box(.028, .014, .076, (side * .050, y, HEAD_HEIGHT)))
        for z in (HEAD_HEIGHT - .023, HEAD_HEIGHT + .023):
            support_parts.append(
                make_cyl(.004, .004, .008, 8, (side * .052, 0, z), rot=bolt_axis)
            )
            for y in (-.019, .019):
                support_parts.append(
                    make_cyl(.008, .008, .008, 6, (side * .052, y, z), rot=bolt_axis)
                )
    for part in support_parts:
        vertices = {vertex: mesh.verts.new(vertex.co) for vertex in part.verts}
        for face in part.faces:
            mesh.faces.new([vertices[vertex] for vertex in face.verts])
        part.free()

    # Smooth the molded shell and rolled lip while keeping the mounting pad flat.
    # The lip covers the insert's outer edge.
    add_profile(mesh, ((.07, -.080), (.29, -.101), (.323, -.120),
                       (.330, -.138), (.326, -.165), (.309, -.174),
                       (.297, -.164)), 1, front=False, flat_center=True)
    # Convex face with 52 mm rise from the outer edge to the central disk.
    add_profile(mesh, ((.045, -.218), (.117, -.212), (.183, -.201),
                       (.245, -.185), (.299, -.166)), 2, front=True)
    if args.rain_hood:
        add_rain_hood(mesh)

    data = bpy.data.meshes.new("Alley Mirror")
    mesh.to_mesh(data)
    mesh.free()
    data.materials.append(material("Support", (.19, .21, .22), .55, .30))
    data.materials.append(material("Orange housing", (.63, .13, .025), .55, 0))
    data.materials.append(material("Convex silver", (.62, .66, .69), .19, .94))
    obj = bpy.data.objects.new("Seoul Alley Mirror", data)
    bpy.context.collection.objects.link(obj)
    obj["provenance"] = "illustrative"
    obj["placement"] = "unplaced"
    filename = HOOD_FILENAME if args.rain_hood else FILENAME
    if args.bolt_down_base:
        filename = BASE_FILENAME
    bpy.ops.export_scene.gltf(
        filepath=str(Path(OUT_DIR) / filename), export_format="GLB",
        export_extras=True, export_yup=True, export_texcoords=False,
        export_animations=False,
    )


if __name__ == "__main__":
    main()
