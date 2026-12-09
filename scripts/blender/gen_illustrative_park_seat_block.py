"""Generate an illustrative, unplaced Seoul park seat block.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_seat_block.py
Append `-- --recessed-footings` to export the separate footing variant.
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-park-seat-block-illustrative.glb"
FOOTING_VARIANT = "seoul-park-seat-block-illustrative-recessed-footings.glb"
STONE = (0.57, 0.55, 0.52)
FOOTING = (0.37, 0.36, 0.34)
TIMBER = ((0.51, 0.33, 0.20), (0.55, 0.37, 0.23), (0.52, 0.34, 0.21))


def add_chamfered_box(mesh, colors, dimensions, center, color, chamfer):
    part = make_box(*dimensions, center)
    bmesh.ops.bevel(part, geom=list(part.edges), offset=chamfer, segments=1, affect="EDGES")
    add_part(mesh, colors, part, color)


def main(recessed_footings=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Two cast stone supports leave an open bay below the seat.
    for x in (-0.54, 0.54):
        if recessed_footings:
            # A darker mortar bed meets grade. The stone overhang forms a
            # shallow reveal that reads even with light directed at the front.
            add_chamfered_box(mesh, colors, (0.256, 0.356, 0.018), (x, 0, 0.009),
                              FOOTING, 0.002)
            add_chamfered_box(mesh, colors, (0.28, 0.38, 0.391), (x, 0, 0.2115),
                              STONE, 0.008)
        else:
            add_chamfered_box(mesh, colors, (0.28, 0.38, 0.407), (x, 0, 0.2035),
                              STONE, 0.016)
    # Recessed steel rails catch each board and leave the drainage slots open.
    for x in (-0.54, 0.54):
        add_part(mesh, colors, make_box(0.19, 0.419, 0.016, (x, 0, 0.414)),
                 (0.24, 0.24, 0.23))
    for y, color in zip((-0.153, 0, 0.153), TIMBER):
        add_chamfered_box(mesh, colors, (1.6, 0.142, 0.039), (0, y, 0.4405),
                          color, 0.005)
    filename = FOOTING_VARIANT if recessed_footings else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.83, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    options = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if options not in ([], ["--recessed-footings"]):
        raise SystemExit("Expected --recessed-footings or no options after --")
    main(recessed_footings=bool(options))
