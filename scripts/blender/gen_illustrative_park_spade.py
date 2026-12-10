"""Export an original, unplaced park maintenance spade (glTF front +Z).

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_spade.py
Append -- --blockout /tmp/spade-blockout.glb for the flat-blade baseline.
"""

import argparse
from math import pi
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

STEEL = (0.27, 0.31, 0.32)
CUTTING_EDGE = (0.56, 0.58, 0.57)
TIMBER = (0.57, 0.37, 0.21)
GRIP = (0.20, 0.31, 0.25)
CROSSWISE = Matrix.Rotation(pi / 2, 3, "X")


def add_blade(mesh, colors):
    """Skin a shallow pressed dish with a thin cutting edge and closed sides."""
    # Height, half-width, center depth, rise at the side, sheet thickness.
    rows = (
        (0.000, 0.073, -0.024, 0.006, 0.0012),
        (0.008, 0.087, -0.022, 0.008, 0.0030),
        (0.027, 0.098, -0.016, 0.011, 0.0035),
        (0.142, 0.106, 0.002, 0.019, 0.0040),
        (0.246, 0.111, 0.008, 0.012, 0.0040),
    )
    samples = (-1.0, -0.55, 0.0, 0.55, 1.0)
    front, back = [
        [[mesh.verts.new((width * x, depth + rise * x**2 + side * thickness / 2,
                          height)) for x in samples]
         for height, width, depth, rise, thickness in rows]
        for side in (-1, 1)
    ]

    for surface in (front, back):
        for row_index, row in enumerate(surface):
            color = (CUTTING_EDGE, (0.48, 0.51, 0.51), STEEL)[min(row_index, 2)]
            colors.update(dict.fromkeys(row, color))
        for lower, upper in zip(surface, surface[1:]):
            for i in range(len(samples) - 1):
                face = mesh.faces.new((lower[i], lower[i + 1], upper[i + 1], upper[i]))
                face.smooth = True

    for front_row, back_row in ((front[0], back[0]), (front[-1], back[-1])):
        for i in range(len(samples) - 1):
            mesh.faces.new((front_row[i], front_row[i + 1], back_row[i + 1], back_row[i]))
    for i in (0, len(samples) - 1):
        for row in range(len(rows) - 1):
            mesh.faces.new((front[row][i], back[row][i], back[row + 1][i], front[row + 1][i]))


def add_grip(mesh, colors):
    """Build a molded D grip with a genuine opening and eased edges."""
    outer = ((-0.019, 0.873), (-0.061, 0.913), (-0.074, 0.967),
             (-0.062, 0.987), (0.062, 0.987), (0.074, 0.967),
             (0.061, 0.913), (0.019, 0.873))
    inner = ((-0.011, 0.906), (-0.039, 0.930), (-0.048, 0.953),
             (-0.042, 0.961), (0.042, 0.961), (0.048, 0.953),
             (0.039, 0.930), (0.011, 0.906))
    grip = bmesh.new()
    rings = [
        [grip.verts.new((x, 0.010 + depth, z)) for x, z in outline]
        for outline, depth in ((outer, -0.016), (inner, -0.016),
                               (inner, 0.016), (outer, 0.016))
    ]
    for a, b in zip(rings, rings[1:] + rings[:1]):
        for i in range(len(outer)):
            j = (i + 1) % len(outer)
            grip.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(grip, faces=list(grip.faces))
    bmesh.ops.bevel(grip, geom=list(grip.edges), offset=0.003, segments=1,
                   affect="EDGES")
    add_part(mesh, colors, grip, GRIP)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", action="store_true")
    parser.add_argument("output", nargs="?", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires a separate output path")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    if args.blockout:
        add_part(mesh, colors, make_box(0.222, 0.004, 0.246, (0, 0.010, 0.123)), STEEL)
        add_part(mesh, colors, make_cyl(0.021, 0.021, 0.168, 12, (0, 0.010, 0.303)), STEEL)
    else:
        add_blade(mesh, colors)
        for x in (-0.066, 0.066):
            tread = make_box(0.082, 0.023, 0.009, (x, 0.024, 0.246))
            bmesh.ops.bevel(tread, geom=list(tread.edges), offset=0.002, segments=1,
                           affect="EDGES")
            add_part(mesh, colors, tread, STEEL)
        # Flared blade junction narrows into a lipped sleeve over the shaft.
        add_part(mesh, colors, make_cyl(0.030, 0.020, 0.157, 12, (0, 0.010, 0.2975)),
                 STEEL, smooth=True)
        add_part(mesh, colors, make_cyl(0.022, 0.022, 0.013, 12, (0, 0.010, 0.3815)),
                 STEEL)
        add_part(mesh, colors, make_cyl(0.004, 0.004, 0.048, 8, (0, 0.010, 0.350),
                                        rot=CROSSWISE), CUTTING_EDGE)
    add_part(mesh, colors, make_cyl(0.017, 0.015, 0.538, 12, (0, 0.010, 0.627)),
             TIMBER, smooth=True)
    add_part(mesh, colors, make_cyl(0.020, 0.020, 0.050, 12, (0, 0.010, 0.874)), GRIP)
    add_grip(mesh, colors)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))

    output = args.output or Path(OUT_DIR) / "seoul-park-spade-illustrative.glb"
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.57,
                        metallic=0.6, illustrative=True,
                        finishes=(("Sealed timber", {TIMBER}, 0.75, 0.0),
                                  ("Molded grip", {GRIP}, 0.81, 0.0)))


if __name__ == "__main__":
    main()
