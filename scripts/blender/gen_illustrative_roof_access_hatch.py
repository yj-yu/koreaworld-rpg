"""Generate a closed, illustrative roof access hatch for an unplaced Seoul prop.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_roof_access_hatch.py
"""

from math import pi
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-roof-access-hatch-illustrative.glb"
FLASHING = (0.32, 0.36, 0.35)
CURB = (0.42, 0.47, 0.45)
LID = (0.53, 0.58, 0.55)
GASKET = (0.19, 0.21, 0.20)
HARDWARE = (0.30, 0.33, 0.32)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Z=0 is the roof membrane datum. The closed curb hides the opening.
    add_part(mesh, colors, make_box(1.00, 1.10, 0.020, (0, 0, 0.010)), FLASHING)
    add_part(mesh, colors, make_box(0.88, 0.98, 0.236, (0, 0, 0.138)), CURB)
    add_part(mesh, colors, make_box(0.91, 1.01, 0.020, (0, 0, 0.266)), GASKET)

    # Its lower lip projects beyond the curb, with a dark closure seam below.
    cover = make_box(0.96, 1.06, 0.054, (0, 0, 0.303))
    bmesh.ops.bevel(cover, geom=list(cover.edges), offset=0.009, segments=1, affect="EDGES")
    add_part(mesh, colors, cover, LID)

    # Two rear hinge leaves bridge the seam. The rounded barrels run crosswise.
    crosswise = Matrix.Rotation(pi / 2, 3, "Y")
    for x in (-0.27, 0.27):
        add_part(mesh, colors, make_box(0.09, 0.024, 0.055, (x, 0.49, 0.250)), HARDWARE)
        add_part(mesh, colors, make_box(0.073, 0.036, 0.026, (x, 0.521, 0.291)), HARDWARE)
        barrel = make_cyl(0.016, 0.016, 0.102, 8, (x, 0.537, 0.278), rot=crosswise)
        add_part(mesh, colors, barrel, HARDWARE)

    # A low pull handle leaves a visible gap above the lid.
    for x in (-0.083, 0.083):
        add_part(mesh, colors, make_box(0.028, 0.030, 0.029, (x, -0.414, 0.344)), HARDWARE)
    add_part(mesh, colors, make_box(0.194, 0.022, 0.018, (0, -0.414, 0.362)), HARDWARE)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.55, metallic=0.25,
                        illustrative=True)


if __name__ == "__main__":
    main()
