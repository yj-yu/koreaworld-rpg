"""Generate an unplaced irrigation valve box for a fictional Seoul park verge.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_valve_box.py
Append -- --chamfered-pry-slot or --rounded-grip-ribs to export a separate variant.
Append -- --eased-lid-rim to ease the outer shoulder of the rounded-rib lid.
Append -- --rounder-lid to refine the eased lid's circular outline.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-park-valve-box-illustrative.glb"
SIDES = 24
SHELL = (0.22, 0.24, 0.23)
LID = (0.28, 0.43, 0.30)
GRIP = (0.31, 0.46, 0.33)
RECESS = (0.19, 0.30, 0.21)


def ring(mesh, colors, radius, height, color, *, depth=None, center_y=0, exponent=2,
         sides=SIDES):
    """Sample an ellipse or rounded rectangle in scaled polar coordinates."""
    depth = radius if depth is None else depth
    vertices = []
    for side in range(sides):
        angle = math.tau * side / sides
        x, y = math.cos(angle), math.sin(angle)
        scale = (abs(x)**exponent + abs(y)**exponent)**(-1 / exponent)
        vertex = mesh.verts.new((radius * x * scale, center_y + depth * y * scale, height))
        colors[vertex] = color
        vertices.append(vertex)
    return vertices


def bridge(mesh, first, second):
    smooth_band = first[0].co.z != second[0].co.z
    for side in range(len(first)):
        following = (side + 1) % len(first)
        face = mesh.faces.new((first[side], first[following], second[following], second[side]))
        face.smooth = smooth_band
        # Keep the changes in slope sharp around the molded profile.
        for edge in face.edges:
            if edge.verts[0].co.z == edge.verts[1].co.z:
                edge.smooth = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--chamfered-pry-slot", action="store_true")
    variants.add_argument("--rounded-grip-ribs", action="store_true")
    variants.add_argument("--eased-lid-rim", action="store_true")
    variants.add_argument("--rounder-lid", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    eased_rim = args.eased_lid_rim or args.rounder_lid
    rounded_ribs = args.rounded_grip_ribs or eased_rim
    lid_sides = 36 if args.rounder_lid else SIDES
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Flared lower flange, tapered wall, and return down the inside of the shell.
    shell_profile = (
        (0.155, -0.240), (0.155, -0.224), (0.145, -0.221),
        (0.120, -0.022), (0.121, -0.009), (0.113, -0.009),
        (0.112, -0.023), (0.136, -0.226), (0.141, -0.240),
    )
    shell = [ring(mesh, colors, radius, height, SHELL) for radius, height in shell_profile]
    for outside, inside in zip(shell, shell[1:] + shell[:1]):
        bridge(mesh, outside, inside)

    # The cap overhangs the shell. Two shallow molded grip rings catch light.
    # The grip crests sit 6 mm above the nominal finished grade at Z=0.
    lid_profile = (
        (0.118, -0.011, LID), (0.129, -0.011, LID),
        (0.129, -0.005, LID), (0.124, 0.003, LID),
        (0.121, 0.003, LID), (0.119, 0.006, GRIP),
        (0.116, 0.006, GRIP), (0.114, 0.003, LID),
        (0.108, 0.003, LID), (0.106, 0.006, GRIP),
        (0.103, 0.006, GRIP), (0.101, 0.003, LID),
    )
    if rounded_ribs:
        # Soften the molded rib roots and shoulders within the existing crest envelope.
        lid_profile = lid_profile[:4] + tuple(
            (outer - offset, height, color)
            for outer in (0.121, 0.108)
            for offset, height, color in (
                (0.0000, 0.0030, LID),
                (0.0010, 0.0034, LID),
                (0.0024, 0.0056, GRIP),
                (0.0032, 0.0060, GRIP),
                (0.0043, 0.0060, GRIP),
                (0.0050, 0.0056, GRIP),
                (0.0064, 0.0034, LID),
                (0.0070, 0.0030, LID),
            )
        )
    rim_steps = ()
    if eased_rim:
        # Ease the shoulder from the vertical skirt toward the flat lid.
        # Keep the original outer radius and upper landing at either end.
        rim_steps = (
            (0.1285, -0.0020, LID),
            (0.1268, 0.0008, LID),
            (0.1253, 0.0023, LID),
        )
        lid_profile = lid_profile[:3] + rim_steps + lid_profile[3:]
    lid = [ring(mesh, colors, radius, height, color, sides=lid_sides)
           for radius, height, color in lid_profile]
    # A blind offset pry pocket leaves the lid closed over the chamber.
    filename = FILENAME
    if args.chamfered_pry_slot or rounded_ribs:
        variant = "rounded-grip-ribs" if rounded_ribs else "chamfered-pry-slot"
        if eased_rim:
            variant = "eased-lid-rim"
        if args.rounder_lid:
            variant = "rounder-lid"
        filename = f"seoul-park-valve-box-illustrative-{variant}.glb"
        # A broad mouth guides the tool into the narrow pocket. The flat floor
        # leaves 6 mm of solid lid above the chamber.
        for width, depth, height, color in (
            (0.025, 0.012, 0.003, LID),
            (0.019, 0.008, 0.000, (0.24, 0.37, 0.25)),
            (0.018, 0.007, -0.005, RECESS),
        ):
            lid.append(ring(mesh, colors, width, height, color, depth=depth,
                            center_y=-0.073, exponent=4, sides=lid_sides))
    else:
        lid.extend((
            ring(mesh, colors, 0.025, 0.003, LID, depth=0.010, center_y=-0.073),
            ring(mesh, colors, 0.018, -0.005, RECESS, depth=0.006, center_y=-0.073),
        ))
    for lower, upper in zip(lid, lid[1:]):
        bridge(mesh, lower, upper)
    smooth_rings = []
    if rounded_ribs:
        for start in (4, 12):
            smooth_rings.extend(start + index + len(rim_steps) for index in (1, 2, 5, 6))
    if eased_rim:
        smooth_rings.extend(range(2, 3 + len(rim_steps)))
    for index in smooth_rings:
        for vertex in lid[index]:
            for edge in vertex.link_edges:
                if edge.other_vert(vertex).co.z == vertex.co.z:
                    edge.smooth = True
    mesh.faces.new(lid[0])
    mesh.faces.new(lid[-1])

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    finalize_and_export(filename, mesh, colors, roughness=0.68, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
