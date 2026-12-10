"""Generate an illustrative, unplaced market floor squeegee.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Append -- --blockout /tmp/before.glb to export the comparison blockout.
Append -- --hanging-eye to export a separate grip variant.
Append -- --blade-cassette to export a separate two-piece head variant.
"""
import argparse
from math import cos, sin, tau
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

FILENAME = "seoul-market-floor-squeegee-illustrative.glb"
HANGING_EYE_FILENAME = "seoul-market-floor-squeegee-illustrative-hanging-eye.glb"
BLADE_CASSETTE_FILENAME = "seoul-market-floor-squeegee-illustrative-blade-cassette.glb"
HOUSING = (0.21, 0.43, 0.39)
CASSETTE = (0.29, 0.34, 0.31)
RUBBER = (0.17, 0.18, 0.17)
SHAFT = (0.61, 0.64, 0.63)
GRIP = (0.19, 0.31, 0.28)


def head_section(width, profile):
    """Extrude a closed Y/Z cross section along the blade width."""
    mesh = bmesh.new()
    left, right = [
        [mesh.verts.new((x, y, z)) for y, z in profile]
        for x in (-width / 2, width / 2)
    ]
    mesh.faces.new(tuple(reversed(left)))
    mesh.faces.new(right)
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        mesh.faces.new((left[index], left[next_index], right[next_index], right[index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def grip_eye(tip, axis):
    """Make a beveled hanging eye with an open bore across the grip."""
    part = bmesh.new()
    across = Vector((1, 0, 0))
    normal = axis.cross(across)
    center = tip + axis * 0.008
    segments = 12
    rings = []
    # Follow the section from the rear shoulder through the bore to the front.
    for depth, width, height in (
        (-0.004, 0.011, 0.013), (-0.004, 0.005, 0.006),
        (0.004, 0.005, 0.006), (0.004, 0.011, 0.013),
        (0.002, 0.013, 0.015), (-0.002, 0.013, 0.015),
    ):
        ring = []
        for index in range(segments):
            angle = tau * index / segments
            point = center + normal * depth
            point += across * (width * cos(angle)) + axis * (height * sin(angle))
            ring.append(part.verts.new(point))
        rings.append(ring)

    for first, second in zip(rings, rings[1:] + rings[:1]):
        for index in range(segments):
            following = (index + 1) % segments
            part.faces.new((first[index], first[following], second[following], second[index]))
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def build(blockout, hanging_eye=False, blade_cassette=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    base = Vector((0, 0, 0.052))
    tip = Vector((0, 0.31, 1.24))

    def shaft_section(start, end, radius, color):
        part = make_strut(base.lerp(tip, start), base.lerp(tip, end), radius, segs=12, cap=True)
        add_part(mesh, colors, part, color)

    shaft_section(0.018, 0.98, 0.011, SHAFT)
    if blockout:
        add_part(mesh, colors, make_box(0.46, 0.064, 0.055, (0, 0, 0.0275)), HOUSING)
        shaft_section(0.88, 1.0, 0.015, GRIP)
    else:
        carrier_bottom = 0.033 if blade_cassette else 0.026
        carrier = head_section(0.46, (
            (-0.033, carrier_bottom), (0.033, carrier_bottom), (0.033, 0.041),
            (0.025, 0.052), (-0.025, 0.052), (-0.033, 0.041),
        ))
        add_part(mesh, colors, carrier, HOUSING)
        if blade_cassette:
            # Inset the removable rail beneath the carrier and bevel its
            # lower shoulders. Both wiping lips seat inside this rail.
            cassette = head_section(0.452, (
                (-0.026, 0.022), (0.026, 0.022), (0.031, 0.026),
                (0.031, 0.035), (-0.031, 0.035), (-0.031, 0.026),
            ))
            add_part(mesh, colors, cassette, CASSETTE)

        # The exposed wiping edges narrow toward the floor. The slot stays
        # open below the carrier so the blades read separately from the end.
        for side in (-1, 1):
            blade = head_section(0.448, [
                (side * y, z) for y, z in
                ((0.012, 0.029), (0.024, 0.029), (0.027, 0), (0.023, 0))
            ])
            add_part(mesh, colors, blade, RUBBER)
        # The socket flares into the carrier and narrows around the shaft.
        socket_bottom = base.lerp(tip, -0.010)
        socket_top = base.lerp(tip, 0.055)
        socket_axis = socket_top - socket_bottom
        socket = make_cyl(
            0.026, 0.014, socket_axis.length, 12, (socket_bottom + socket_top) / 2,
            rot=Vector((0, 0, 1)).rotation_difference(socket_axis.normalized()).to_matrix(),
        )
        add_part(mesh, colors, socket, HOUSING)
        shaft_section(0.875, 0.993, 0.015, GRIP)
        shaft_section(0.990, 1.0, 0.013, GRIP)
        if hanging_eye:
            add_part(mesh, colors, grip_eye(tip, (tip - base).normalized()), GRIP)

    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--blockout", type=Path)
    variant.add_argument("--hanging-eye", action="store_true")
    variant.add_argument("--blade-cassette", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    mesh, colors = build(
        blockout=args.blockout is not None,
        hanging_eye=args.hanging_eye,
        blade_cassette=args.blade_cassette,
    )
    filename = HANGING_EYE_FILENAME if args.hanging_eye else FILENAME
    if args.blade_cassette:
        filename = BLADE_CASSETTE_FILENAME
    if args.blockout:
        filename = str(args.blockout.resolve())
    finalize_and_export(filename, mesh, colors, roughness=0.73, metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
