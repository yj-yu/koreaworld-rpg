"""Generate the unplaced projecting-sleeve variant of the Seoul wall drain.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wall_weep_sleeve.py
"""
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_wall_weep import (
    BACK, BORE, CONCRETE, PIPE, build_insert, clear_scene, finalize_and_export,
)

FILENAME = "seoul-wall-weep-illustrative-projecting-sleeve.glb"
GROUT = (0.42, 0.40, 0.37)
CUT_EDGE = (0.49, 0.50, 0.49)


def main():
    clear_scene()
    # Depth is measured outward from the wall face. The grout sits in a
    # shallow chase, and the pipe has a straight barrel and eased cut edge.
    mesh, colors = build_insert((
        (-0.100, 0.140, CONCRETE, True),
        (0.000, 0.140, CONCRETE, True),
        (0.000, 0.064, CONCRETE, False),
        (-0.004, 0.060, GROUT, False),
        (-0.004, 0.053, GROUT, False),
        (-0.004, 0.051, PIPE, False),
        (0.014, 0.051, PIPE, False),
        (0.016, 0.049, CUT_EDGE, False),
        (0.016, 0.047, CUT_EDGE, False),
        (0.014, 0.046, BORE, False),
        (-0.080, 0.046, BACK, False),
    ))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.84, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
