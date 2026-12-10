"""Export an illustrative, unplaced Seoul park soil rake.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_soil_rake.py
Append -- /absolute/output.glb --blockout to export straight tines for comparison.
"""
import argparse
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=Path(OUT_DIR) / FILENAME)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_box(0.350, 0.016, 0.022, (0, 0, 0.091)), STEEL)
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
    add_part(mesh, colors, make_cyl(0.013, 0.015, axis.length, 12,
                                    (shaft_start + shaft_end) / 2, rot=rotation), WOOD)
    add_part(mesh, colors, make_cyl(0.017, 0.016, 0.075, 12,
                                    shaft_start + axis.normalized() * 0.0345,
                                    rot=rotation), STEEL)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    finalize_and_export(str(args.output.resolve()), mesh, colors,
                        roughness=0.56, metallic=0.35, illustrative=True,
                        finishes=(("Sealed timber", {WOOD}, 0.74, 0.0),))


if __name__ == "__main__":
    main()
