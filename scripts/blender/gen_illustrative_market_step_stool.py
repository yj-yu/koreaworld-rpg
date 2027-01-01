"""Generate an illustrative, unplaced two-step stool for a Seoul market stall.

Use Blender in background mode with --python-exit-code 1 --python <this file>.
Pass -- --blockout --output /tmp/before.glb for a comparison export.
The front is Blender -Y (glTF +Z). The floor is at height zero.
"""

import argparse
from math import pi
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-market-step-stool-illustrative.glb"
FRAME = (0.30, 0.42, 0.39)
STEP = (0.30, 0.31, 0.30)
RUBBER = (0.16, 0.17, 0.16)
TREAD = (0.23, 0.24, 0.23)
PIN = (0.62, 0.63, 0.59)


def generate(output, *, blockout):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, bevel=0, rotation=None):
        part = make_box(*size, center, rotation)
        if bevel:
            bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel,
                           segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    def bar(start, end, width, depth):
        start, end = Vector(start), Vector(end)
        span = end - start
        rotate = Vector((0, 0, 1)).rotation_difference(span.normalized())
        box((width, depth, span.length), (start + end) / 2, FRAME,
            rotation=rotate.to_matrix())

    for side in (-1, 1):
        front_x = side * 0.176
        rear_x = side * 0.150
        bar((front_x, -0.217, 0.020), (front_x, 0.051, 0.440), 0.026, 0.031)
        bar((rear_x, 0.207, 0.020), (rear_x, 0.042, 0.435), 0.025, 0.028)
        for x, y in ((front_x, -0.217), (rear_x, 0.207)):
            box((0.038, 0.049, 0.036), (x, y, 0.018),
                FRAME if blockout else RUBBER, 0 if blockout else 0.003)

        if not blockout:
            # The strap bridges the front rail and the inset rear frame.
            bar((side * 0.162, -0.094, 0.215), (side * 0.162, 0.126, 0.236),
                0.010, 0.021)
            add_part(mesh, colors,
                     make_cyl(0.012, 0.012, 0.057, 10,
                              (side * 0.168, 0.045, 0.420),
                              Matrix.Rotation(pi / 2, 3, "Y")), PIN)

    box((0.304, 0.024, 0.024), (0, 0.176, 0.099), FRAME)
    for y, z, depth in ((-0.127, 0.217, 0.153), (0.006, 0.441, 0.188)):
        box((0.360, depth, 0.024), (0, y, z), STEP, 0 if blockout else 0.004)
        if not blockout:
            for row in range(-2, 3):
                box((0.306, 0.006, 0.0025),
                    (0, y + row * 0.024, z + 0.0125), TREAD)

    finalize_and_export(str(output), mesh, colors, roughness=0.65,
                        metallic=0.04, illustrative=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires an explicit --output path")
    target = (Path(OUT_DIR) / FILENAME).resolve()
    output = args.output.resolve() if args.output else target
    if args.blockout and output == target:
        parser.error("the blockout cannot overwrite the detailed asset")
    generate(output, blockout=args.blockout)


if __name__ == "__main__":
    main()
