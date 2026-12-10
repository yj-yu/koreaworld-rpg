"""Export an illustrative, unplaced Seoul park soil rake.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_soil_rake.py
Append -- /absolute/output.glb --blockout to export straight tines for comparison.
Append -- --contoured-grip to export the separate contoured-handle variant.
Append -- --chamfered-crossbar to export that grip with eased steel head edges.
"""
import argparse
from math import cos, sin, tau
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-park-soil-rake-illustrative.glb"
GRIP_FILENAME = "seoul-park-soil-rake-illustrative-contoured-grip.glb"
CHAMFER_FILENAME = "seoul-park-soil-rake-illustrative-chamfered-crossbar.glb"
STEEL = (0.25, 0.30, 0.29)
EDGE = (0.43, 0.46, 0.44)
WOOD = (0.68, 0.47, 0.29)


def add_tine(mesh, colors, x, blockout):
    """Extrude the tine's side profile, tapering toward its working tip."""
    stations = (
        (0.000, 0.088, 0.011, 0.005),
        (-0.003, 0.056, 0.010, 0.005),
        (-0.014, 0.023, 0.008, 0.004),
        (-0.032, 0.000, 0.006, 0.003),
    )
    rings = []
    for depth, height, width, thickness in stations:
        y = 0.0 if blockout else depth
        ring = [
            mesh.verts.new((x + i * width / 2, y + j * thickness / 2, height))
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        colors.update(dict.fromkeys(ring, EDGE if height == 0 else STEEL))
        rings.append(ring)

    mesh.faces.new(rings[0])
    for upper, lower in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            mesh.faces.new((upper[j], upper[i], lower[i], lower[j]))
    mesh.faces.new(list(reversed(rings[-1])))


def add_handle_socket(mesh, colors, shaft_start, rotation):
    """Form a steel sleeve with an eased mouth and a visible cross-rivet."""
    segments = 12
    # Axial distance and radius around the outside and back through the bore.
    profile = (
        (-0.003, 0.017),
        (0.066, 0.016),
        (0.069, 0.017),
        (0.072, 0.0155),
        (0.072, 0.0125),
        (-0.003, 0.0125),
    )
    rings = []
    for length, radius in profile:
        ring = []
        for i in range(segments):
            angle = tau * i / segments
            offset = Vector((radius * cos(angle), radius * sin(angle), length))
            ring.append(mesh.verts.new(shaft_start + rotation @ offset))
        colors.update(dict.fromkeys(ring, STEEL))
        rings.append(ring)

    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for i in range(segments):
            j = (i + 1) % segments
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))

    rivet_center = shaft_start + rotation @ Vector((0, 0, 0.050))
    across_socket = rotation @ Vector((0, 1, 0))
    rivet_rotation = Vector((0, 0, 1)).rotation_difference(across_socket).to_matrix()
    add_part(mesh, colors, make_cyl(0.0035, 0.0035, 0.035, 10,
                                    rivet_center, rot=rivet_rotation), EDGE)


def add_contoured_handle(mesh, colors, start, rotation, length):
    """Turn a palm swell and a rounded butt into the end of the timber shaft."""
    profile = (
        (0, 0.013),
        (length - 0.195, 0.0147),
        (length - 0.140, 0.0152),
        (length - 0.075, 0.017),
        (length - 0.025, 0.0175),
        (length - 0.006, 0.0165),
        (length - 0.002, 0.0148),
        (length, 0.0115),
    )
    segments = 12
    rings = []
    for distance, radius in profile:
        ring = []
        for index in range(segments):
            angle = tau * index / segments
            offset = Vector((radius * cos(angle), radius * sin(angle), distance))
            ring.append(mesh.verts.new(start + rotation @ offset))
        colors.update(dict.fromkeys(ring, WOOD))
        rings.append(ring)

    for lower, upper in zip(rings, rings[1:]):
        for index in range(segments):
            following = (index + 1) % segments
            face = mesh.faces.new((lower[index], lower[following],
                                   upper[following], upper[index]))
            face.smooth = True
    mesh.faces.new(list(reversed(rings[0])))
    end = mesh.faces.new(rings[-1])
    for edge in end.edges:
        edge.smooth = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--contoured-grip", action="store_true")
    variants.add_argument("--chamfered-crossbar", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = bmesh.new(), {}
    crossbar = make_box(0.350, 0.016, 0.022, (0, 0, 0.091))
    if args.chamfered_crossbar:
        # A narrow flat catches light while the broad faces retain their profile.
        bmesh.ops.bevel(crossbar, geom=list(crossbar.edges), offset=0.0015,
                       segments=1, affect="EDGES")
    add_part(mesh, colors, crossbar, STEEL)
    for i in range(14):
        add_tine(mesh, colors, (i - 6.5) * 0.025, args.blockout)

    # Two rising steel stays connect the head to the shaft socket.
    for side in (-1, 1):
        foot = Vector((side * 0.134, 0, 0.095))
        neck = Vector((side * 0.010, 0.039, 0.178))
        delta = neck - foot
        rotation = Vector((0, 0, 1)).rotation_difference(delta.normalized()).to_matrix()
        add_part(mesh, colors, make_box(0.012, 0.010, delta.length,
                                       (foot + neck) / 2, rotation), STEEL)

    shaft_start = Vector((0, 0.031, 0.160))
    shaft_end = Vector((0, 0.305, 1.426))
    axis = shaft_end - shaft_start
    rotation = Vector((0, 0, 1)).rotation_difference(axis.normalized()).to_matrix()
    if args.contoured_grip or args.chamfered_crossbar:
        add_contoured_handle(mesh, colors, shaft_start, rotation, axis.length)
    else:
        add_part(mesh, colors, make_cyl(0.013, 0.015, axis.length, 12,
                                        (shaft_start + shaft_end) / 2, rot=rotation), WOOD)
    add_handle_socket(mesh, colors, shaft_start, rotation)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    filename = GRIP_FILENAME if args.contoured_grip else FILENAME
    if args.chamfered_crossbar:
        filename = CHAMFER_FILENAME
    output = args.output or Path(OUT_DIR) / filename
    finalize_and_export(str(output.resolve()), mesh, colors,
                        roughness=0.56, metallic=0.35, illustrative=True,
                        finishes=(("Sealed timber", {WOOD}, 0.74, 0.0),))


if __name__ == "__main__":
    main()
