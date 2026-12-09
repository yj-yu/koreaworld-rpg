"""Generate an illustrative, unplaced Seoul park seat block.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_seat_block.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-park-seat-block-illustrative.glb"
STONE = (0.57, 0.55, 0.52)
TIMBER = ((0.51, 0.33, 0.20), (0.55, 0.37, 0.23), (0.52, 0.34, 0.21))


def add_chamfered_box(mesh, colors, dimensions, center, color, chamfer):
    part = make_box(*dimensions, center)
    bmesh.ops.bevel(part, geom=list(part.edges), offset=chamfer, segments=1, affect="EDGES")
    add_part(mesh, colors, part, color)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Two cast stone supports leave an open bay below the seat.
    for x in (-0.54, 0.54):
        add_chamfered_box(mesh, colors, (0.28, 0.38, 0.407), (x, 0, 0.2035),
                          STONE, 0.016)
    # Recessed steel rails catch each board and leave the drainage slots open.
    for x in (-0.54, 0.54):
        add_part(mesh, colors, make_box(0.19, 0.419, 0.016, (x, 0, 0.414)),
                 (0.24, 0.24, 0.23))
    for y, color in zip((-0.153, 0, 0.153), TIMBER):
        add_chamfered_box(mesh, colors, (1.6, 0.142, 0.039), (0, y, 0.4405),
                          color, 0.005)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.83, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
