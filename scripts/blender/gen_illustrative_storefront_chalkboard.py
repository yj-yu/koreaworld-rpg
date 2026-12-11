"""Export a blank, unplaced folding chalkboard for a generic Seoul storefront.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_storefront_chalkboard.py
Pass -- --molded-foot-caps to export a separate, unplaced variant.
"""
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_strut,
)

FILENAME = "seoul-storefront-chalkboard-illustrative.glb"
MOLDED_FOOT_CAPS_FILENAME = "seoul-storefront-chalkboard-illustrative-molded-foot-caps.glb"
HEIGHT = 0.91
STILE_X = 0.24
WOOD = (0.49, 0.31, 0.19)
END_RAIL = (0.43, 0.26, 0.15)
SLATE = (0.17, 0.20, 0.19)
RUBBER = (0.13, 0.13, 0.12)
HINGE = (0.41, 0.43, 0.40)
PIN = (0.60, 0.61, 0.55)


def leaf_offset(side, z):
    return side * (0.022 + 0.205 * (1 - z / HEIGHT))


def add_leaf_part(mesh, colors, side, dims, center, color, chamfer=0):
    part = make_box(*dims, center)
    if chamfer:
        bmesh.ops.bevel(part, geom=list(part.edges), offset=chamfer,
                        segments=1, affect='EDGES')
    # Shear the leaf while keeping the ends of the feet horizontal.
    for vertex in part.verts:
        vertex.co.y += leaf_offset(side, vertex.co.z)
    add_part(mesh, colors, part, color)


def add_leaf(mesh, colors, side, molded_foot_caps):
    for x in (-STILE_X, STILE_X):
        add_leaf_part(mesh, colors, side, (0.040, 0.034, 0.897),
                      (x, 0, 0.4615), WOOD, chamfer=0.002)
        if molded_foot_caps:
            # The cap wraps the timber above its end and keeps a flat sole.
            add_leaf_part(mesh, colors, side, (0.048, 0.042, 0.034),
                          (x, 0, 0.017), RUBBER, chamfer=0.002)
        else:
            add_leaf_part(mesh, colors, side, (0.042, 0.037, 0.015),
                          (x, 0, 0.0075), RUBBER)
    for z in (0.183, 0.888):
        add_leaf_part(mesh, colors, side, (0.443, 0.034, 0.044),
                      (0, 0, z), END_RAIL, chamfer=0.0015)
    # The writing face sits 4 mm behind the surrounding timber.
    add_leaf_part(mesh, colors, side, (0.443, 0.015, 0.665),
                  (0, side * 0.0055, 0.5355), SLATE)


def add_hinges(mesh, colors):
    for x in (-0.177, 0.177):
        for side in (-1, 1):
            add_part(mesh, colors,
                     make_box(0.045, 0.030, 0.006, (x, side * 0.017, 0.911)),
                     HINGE)
        for start, end, radius, color in (
            (-0.027, 0.027, 0.008, HINGE),
            (-0.030, -0.027, 0.004, PIN),
            (0.027, 0.030, 0.004, PIN),
        ):
            barrel = make_strut((x + start, 0, 0.916), (x + end, 0, 0.916),
                                radius, segs=10, cap=True)
            add_part(mesh, colors, barrel, color)


def add_folding_stay(mesh, colors):
    z = 0.365
    end = leaf_offset(1, z)
    # Offset the two straps so they overlap at the center pivot.
    for x, side in ((0.262, -1), (0.267, 1)):
        add_part(mesh, colors,
                 make_box(0.006, end + 0.018, 0.020, (x, side * end / 2, z)),
                 HINGE)
    for y in (-end, 0, end):
        rivet = make_strut((0.250, y, z), (0.273, y, z), 0.006, segs=8, cap=True)
        add_part(mesh, colors, rivet, PIN)


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    molded_foot_caps = "--molded-foot-caps" in args
    clear_scene()
    mesh, colors = bmesh.new(), {}
    for side in (-1, 1):
        add_leaf(mesh, colors, side, molded_foot_caps)
    add_hinges(mesh, colors)
    add_folding_stay(mesh, colors)
    filename = MOLDED_FOOT_CAPS_FILENAME if molded_foot_caps else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.76, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
