# SPDX-License-Identifier: MIT
"""Export an original, unplaced hand tamper for a Seoul park maintenance scene."""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-park-hand-tamper-illustrative.glb"
MOLDED_GRIP_FILENAME = "seoul-park-hand-tamper-illustrative-molded-grip.glb"
STEEL = (0.24, 0.29, 0.29)
HANDLE = (0.49, 0.30, 0.17)
GRIP = (0.19, 0.22, 0.20)


def add_cylinder(mesh, colors, bottom, top, radius_bottom, radius_top, color):
    part = furniture.make_cyl(
        radius_bottom, radius_top, top - bottom, 12,
        (0, 0, (bottom + top) / 2),
    )
    furniture.add_part(mesh, colors, part, color, smooth=True)


def add_molded_grip(mesh, colors):
    # Shallow grooves with sloped shoulders and eased ends on a single sleeve.
    profile = [(0.870, 0.017), (0.876, 0.020)]
    for center in (0.922, 0.958, 0.994, 1.030):
        profile.extend((center + offset, radius) for offset, radius in (
            (-0.006, 0.020), (-0.002, 0.018),
            (0.002, 0.018), (0.006, 0.020),
        ))
    profile.extend(((1.091, 0.019), (1.097, 0.0185), (1.100, 0.015)))
    sides = 12
    angles = [tau * side / sides for side in range(sides)]
    rings = []
    for height, radius in profile:
        ring = [mesh.verts.new((radius * cos(a), radius * sin(a), height))
                for a in angles]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, GRIP))
    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((lower[side], lower[following], upper[following], upper[side])).smooth = True
    mesh.faces.new(rings[-1])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", type=Path, help="export the plain plate and shaft baseline")
    mode.add_argument("--molded-grip", action="store_true", help="export the unplaced molded grip variant")
    parser.add_argument("--output", type=Path, help="override the finished output path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output:
        parser.error("--blockout and --output both set the output path")
    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    plate = furniture.make_box(0.21, 0.21, 0.018, (0, 0, 0.009))
    if not args.blockout:
        bmesh.ops.bevel(plate, geom=list(plate.edges), offset=0.002,
                       segments=1, affect="EDGES")
    furniture.add_part(mesh, colors, plate, STEEL)
    add_cylinder(mesh, colors, 0.016, 1.09, 0.015, 0.014, HANDLE)
    if not args.blockout:
        # Sink the sleeve into the plate and keep the handle captive inside it.
        add_cylinder(mesh, colors, 0.016, 0.090, 0.036, 0.022, STEEL)
        if args.molded_grip:
            add_molded_grip(mesh, colors)
        else:
            add_cylinder(mesh, colors, 0.87, 1.10, 0.020, 0.019, GRIP)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)

    for edge in mesh.edges:
        edge.smooth = edge.calc_face_angle() < 0.7

    output = args.blockout or args.output
    filename = MOLDED_GRIP_FILENAME if args.molded_grip else FILENAME
    furniture.finalize_and_export(
        str(output.resolve()) if output else filename, mesh, colors,
        roughness=0.62, metallic=0.0, illustrative=True,
        surface_finishes=(("Steel foot and socket", {"roughness": 0.47, "metallic": 0.65}, (STEEL,)),),
    )


if __name__ == "__main__":
    main()
