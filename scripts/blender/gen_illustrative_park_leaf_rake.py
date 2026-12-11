"""Export an illustrative, unplaced Seoul park maintenance leaf rake.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_leaf_rake.py
Pass -- /tmp/leaf-rake-blockout.glb --blockout for the planar comparison head.
Pass -- --rounded-handle for the variant with an eased timber grip end.
"""
import argparse
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_park_soil_rake import add_handle_socket
from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-park-leaf-rake-illustrative.glb"
ROUNDED_FILENAME = "seoul-park-leaf-rake-illustrative-rounded-handle.glb"
STEEL = (0.29, 0.34, 0.36)
CLAMP = (0.15, 0.19, 0.20)
WOOD = (0.68, 0.47, 0.29)


def add_tine(mesh, colors, spread, blockout):
    """Build a flat steel strip with a forward bend and a tapered toe."""
    stations = (
        # Height, half spread, depth, width, thickness
        (0.249, 0.039, 0.035, 0.004, 0.002),
        (0.126, 0.138, 0.035, 0.007, 0.002),
        (0.043, 0.209, 0.028, 0.009, 0.002),
        (0.016, 0.219, 0.014, 0.008, 0.002),
        (0.000, 0.223, -0.005, 0.006, 0.002),
    )
    rings = []
    for height, half_spread, depth, width, thickness in stations:
        if blockout:
            depth = 0.035
        ring = [
            mesh.verts.new((spread * half_spread + side * width / 2,
                            depth + face * thickness / 2, height))
            for side, face in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        colors.update(dict.fromkeys(ring, STEEL))
        rings.append(ring)

    mesh.faces.new(rings[0])
    for upper, lower in zip(rings, rings[1:]):
        for index in range(4):
            next_index = (index + 1) % 4
            mesh.faces.new((upper[next_index], upper[index],
                            lower[index], lower[next_index]))
    mesh.faces.new(list(reversed(rings[-1])))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--blockout", action="store_true")
    variant.add_argument("--rounded-handle", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    for index in range(-8, 9):
        add_tine(mesh, colors, index / 8, args.blockout)

    # Capture the tine roots in a pressed ferrule and keep the fan spaced.
    add_part(mesh, colors, make_box(0.088, 0.018, 0.032, (0, 0.035, 0.249)), CLAMP)
    add_part(mesh, colors, make_box(0.292, 0.008, 0.012, (0, 0.035, 0.126)), CLAMP)
    for x in (-0.031, 0.031):
        rotation = Vector((0, 0, 1)).rotation_difference(Vector((0, 1, 0))).to_matrix()
        add_part(mesh, colors, make_cyl(0.0032, 0.0032, 0.021, 8,
                                       (x, 0.035, 0.252), rot=rotation), STEEL)

    shaft_start = Vector((0, 0.035, 0.254))
    shaft_end = Vector((0, 0.288, 1.568))
    axis = shaft_end - shaft_start
    rotation = Vector((0, 0, 1)).rotation_difference(axis.normalized()).to_matrix()
    shaft = make_cyl(0.013, 0.0145, axis.length, 12,
                     (shaft_start + shaft_end) / 2, rot=rotation)
    if args.rounded_handle:
        direction = axis.normalized()
        cap = max(shaft.faces, key=lambda face: face.normal.dot(direction))
        bmesh.ops.bevel(shaft, geom=list(cap.edges), offset=0.003,
                        segments=2, profile=0.5, affect="EDGES")
    add_part(mesh, colors, shaft, WOOD, smooth=True)
    add_handle_socket(mesh, colors, shaft_start, rotation)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    filename = ROUNDED_FILENAME if args.rounded_handle else FILENAME
    output = args.output or Path(OUT_DIR) / filename
    finalize_and_export(str(output.resolve()), mesh, colors,
                        roughness=0.52, metallic=0.45, illustrative=True,
                        finishes=(("Sealed timber", {WOOD}, 0.74, 0.0),))


if __name__ == "__main__":
    main()
