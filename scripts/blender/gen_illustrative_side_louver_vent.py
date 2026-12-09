"""Generate an unplaced, illustrative Seoul metro vent with recessed louvers.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_side_louver_vent.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-vent-illustrative-side-louvers.glb"
STONE = (0.57, 0.56, 0.53)
STONE_EDGE = (0.65, 0.64, 0.60)
FRAME = (0.25, 0.27, 0.27)
BLADE = (0.34, 0.37, 0.37)
PLENUM = (0.08, 0.09, 0.09)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Keep the R13 footprint and burial depth. Blender Z=0 is the ground datum.
    add_part(mesh, colors, make_box(2.42, 1.12, 0.46, (0, 0, -0.12), omit="b"), STONE)
    add_part(mesh, colors, make_box(2.36, 1.06, 0.145, (0, 0, 0.1825)), STONE_EDGE)
    add_part(mesh, colors, make_box(2.42, 1.12, 0.075, (0, 0, 0.8125)), STONE_EDGE)

    for x in (-1.1175, 1.1175):
        add_part(mesh, colors, make_box(0.125, 1.06, 0.515, (x, 0, 0.5125)), STONE)

    # An opaque inner baffle gives the modeled openings a dark backing.
    add_part(mesh, colors, make_box(2.11, 0.40, 0.515, (0, 0, 0.5125)), PLENUM)

    for side in (-1, 1):
        frame_y = side * 0.493
        for z in (0.274, 0.751):
            add_part(mesh, colors, make_box(2.11, 0.065, 0.038, (0, frame_y, z)), FRAME)
        for x in (-1.035, 0, 1.035):
            add_part(mesh, colors, make_box(0.040, 0.065, 0.439, (x, frame_y, 0.5125)), FRAME)

        # The outer edge drops away from the capped plenum on both long faces.
        tilt = Matrix.Rotation(math.radians(-side * 25), 3, "X")
        for row in range(6):
            z = 0.3325 + row * 0.072
            add_part(mesh, colors, make_box(2.102, 0.104, 0.020, (0, side * 0.455, z),
                                           rot=tilt), BLADE)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.66, metallic=0.12,
                        illustrative=True)


if __name__ == "__main__":
    main()
