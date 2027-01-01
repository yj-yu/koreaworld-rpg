"""Export an original, unplaced park litter picker with Blender in background mode.

Append -- --blockout /tmp/picker-before.glb to export the plain comparison.
Append -- --output /tmp/picker.glb to export a separate verification copy.
"""

import argparse
from math import cos, pi, sin, tau
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

ALUMINUM = (0.62, 0.65, 0.66)
HOUSING = (0.21, 0.27, 0.25)
PAD = (0.13, 0.15, 0.14)
ACCENT = (0.83, 0.48, 0.16)


def add_shell(mesh, colors, outline, thickness, tint, bevel=0):
    """Extrude a molded part around the shaft's center plane."""
    part = bmesh.new()
    lower, upper = [
        [part.verts.new((x, y, 0.017 + offset)) for x, y in outline]
        for offset in (-thickness / 2, thickness / 2)
    ]
    part.faces.new(lower)
    part.faces.new(upper[::-1])
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        part.faces.new((lower[i], upper[i], upper[j], lower[j]))
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    if bevel:
        bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel,
                       segments=1, affect="EDGES")
    add_part(mesh, colors, part, tint)


def add_head_collar(mesh, colors):
    """Seat the aluminum shaft in an eased molded socket at the jaw housing."""
    collar = bmesh.new()
    sides = 12
    angles = [tau * i / sides for i in range(sides)]
    # Closed section through the sleeve wall. The bore overlaps the shaft
    # slightly so the stock meshes meet without a visible gap.
    profile = (
        (0.244, 0.008), (0.244, 0.0098), (0.247, 0.0115),
        (0.262, 0.0115), (0.267, 0.0130), (0.276, 0.0110),
        (0.276, 0.008),
    )
    rings = [
        [collar.verts.new((x, radius * cos(a), 0.017 + radius * sin(a)))
         for a in angles]
        for x, radius in profile
    ]
    for index, ring in enumerate(rings):
        following = rings[(index + 1) % len(rings)]
        for i in range(sides):
            j = (i + 1) % sides
            collar.faces.new((ring[i], ring[j], following[j], following[i]))
    bmesh.ops.recalc_face_normals(collar, faces=list(collar.faces))
    add_part(mesh, colors, collar, HOUSING, smooth=True)


def build(blockout):
    mesh, colors = bmesh.new(), {}
    shaft_rotation = Matrix.Rotation(pi / 2, 3, "Y")
    add_part(mesh, colors, make_cyl(0.009, 0.009, 0.565, 10, (0, 0, 0.017),
                                   rot=shaft_rotation), ALUMINUM, smooth=True)

    if blockout:
        add_part(mesh, colors, make_box(0.118, 0.038, 0.034,
                                       (-0.333, -0.011, 0.017)), HOUSING)
        for side in (-1, 1):
            add_part(mesh, colors, make_strut((0.275, 0, 0.017), (0.386, side * 0.049, 0.017),
                                             0.008, segs=4, cap=True), HOUSING)
    else:
        add_shell(mesh, colors, (
            (-0.278, 0.015), (-0.360, 0.021), (-0.392, 0.010),
            (-0.394, -0.020), (-0.373, -0.057), (-0.345, -0.057),
            (-0.335, -0.044), (-0.352, -0.018), (-0.279, -0.014),
        ), 0.034, HOUSING, 0.0035)
        add_shell(mesh, colors, (
            (-0.325, -0.011), (-0.306, -0.011), (-0.309, -0.033),
            (-0.325, -0.044), (-0.333, -0.038), (-0.322, -0.027),
        ), 0.017, ACCENT, 0.002)

        add_shell(mesh, colors, (
            (0.267, -0.012), (0.303, -0.018), (0.317, -0.011),
            (0.317, 0.011), (0.303, 0.018), (0.267, 0.012),
        ), 0.028, HOUSING, 0.0025)
        add_head_collar(mesh, colors)
        for side in (-1, 1):
            jaw = ((0.300, 0.005), (0.329, 0.013), (0.365, 0.037),
                   (0.397, 0.039), (0.400, 0.028), (0.366, 0.025),
                   (0.333, 0.005), (0.311, 0.001))
            add_shell(mesh, colors, [(x, side * y) for x, y in jaw],
                      0.018, HOUSING, 0.002)
            pad = ((0.365, 0.028), (0.399, 0.030), (0.400, 0.020),
                   (0.392, 0.018), (0.388, 0.020), (0.380, 0.017),
                   (0.376, 0.019), (0.369, 0.017))
            add_shell(mesh, colors, [(x, side * y) for x, y in pad],
                      0.019, PAD, 0.0008)
        add_part(mesh, colors, make_cyl(0.005, 0.005, 0.032, 10,
                                       (0.307, 0, 0.017)), ALUMINUM)

    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-10 for face in mesh.faces)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--blockout", type=Path)
    output.add_argument("--output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    alternate = args.blockout or args.output
    filename = (str(alternate.resolve()) if alternate
                else "seoul-park-litter-picker-illustrative.glb")
    clear_scene()
    mesh, colors = build(args.blockout is not None)
    finalize_and_export(filename, mesh, colors, roughness=0.39, metallic=0.72,
                        illustrative=True, surface_finishes=(
                            ("Molded polymer", dict(roughness=0.6, metallic=0), (HOUSING, ACCENT)),
                            ("Rubber pads", dict(roughness=0.83, metallic=0), (PAD,)),
                        ))


if __name__ == "__main__":
    main()
