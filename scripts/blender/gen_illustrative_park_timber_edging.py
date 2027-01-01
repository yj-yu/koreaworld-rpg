"""Export a fictional, unplaced timber edging section for a Seoul park."""
import argparse
import math
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-park-timber-edging-illustrative.glb"
TREATED_TOPS_FILENAME = "seoul-park-timber-edging-illustrative-treated-tops.glb"
STEEL = (0.45, 0.46, 0.43)
STAKE = (0.31, 0.23, 0.16)
TREATED_END_GRAIN = (0.42, 0.32, 0.23)


def add_timber(mesh, colors, size, center, tint, bevel, *, crown_drop=0,
               crown_tint=None):
    part = furniture.make_box(*size, center)
    front = center[1] - size[1] / 2
    top = center[2] + size[2] / 2
    slope = crown_drop / size[1]
    if crown_drop:
        for vertex in part.verts:
            if vertex.co.z > center[2]:
                vertex.co.z -= slope * (vertex.co.y - front)
        part.normal_update()
    bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel, segments=1,
                    affect="EDGES")
    first = len(mesh.verts)
    furniture.add_part(mesh, colors, part, tint)
    if crown_tint is not None:
        mesh.verts.ensure_lookup_table()
        # Tint the cut plane. The shared corners fade into the side color
        # across the existing chamfer.
        for vertex in mesh.verts[first:]:
            _, y, z = vertex.co
            if abs(z - (top - slope * (y - front))) < 1e-6:
                colors[vertex] = crown_tint


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--treated-tops", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.preview_dir:
        parser.error("--blockout requires --preview-dir")
    if args.preview_dir:
        args.preview_dir.mkdir(parents=True, exist_ok=True)
        furniture.OUT_DIR = str(args.preview_dir.resolve())

    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    # X runs along the path. The path faces -Y and Z=0 is grade.
    if args.blockout:
        section = furniture.make_box(1.2, 0.154, 0.385, (0, 0.027, 0.0225))
        furniture.add_part(mesh, colors, section, (0.42, 0.31, 0.22))
        furniture.finalize_and_export("timber-edging-blockout.glb", mesh, colors,
                                      roughness=0.83, metallic=0, illustrative=True)
        return

    # Boards stack with a narrow shadow joint. They overlap the front faces of
    # the mounting stakes slightly so the seam stays closed at each seat.
    board_courses = ((0.042, (0.39, 0.29, 0.20)), (0.158, (0.47, 0.36, 0.25)))
    for height, tint in board_courses:
        add_timber(mesh, colors, (1.2, 0.09, 0.114), (0, 0, height), tint, 0.003)

    bolt_axis = Matrix.Rotation(math.pi / 2, 3, "X")
    for x in (-0.43, 0.43):
        # Slope the stake top away from the boards toward the planting bed.
        add_timber(mesh, colors, (0.072, 0.070, 0.366), (x, 0.069, 0.013),
                   STAKE, 0.004, crown_drop=0.018,
                   crown_tint=TREATED_END_GRAIN if args.treated_tops else None)
        for height, _ in board_courses:
            washer = furniture.make_cyl(0.012, 0.012, 0.002, 12,
                                        (x, -0.0455, height), bolt_axis)
            head = furniture.make_cyl(0.007, 0.006, 0.004, 6,
                                      (x, -0.048, height), bolt_axis)
            furniture.add_part(mesh, colors, washer, STEEL)
            furniture.add_part(mesh, colors, head, STEEL)

    furniture.finalize_and_export(
        TREATED_TOPS_FILENAME if args.treated_tops else FILENAME,
        mesh, colors, roughness=0.83, metallic=0, illustrative=True,
        surface_finishes=(("Galvanized fasteners", {"roughness": 0.48, "metallic": 0.7},
                           (STEEL,)),),
    )


if __name__ == "__main__":
    main()
