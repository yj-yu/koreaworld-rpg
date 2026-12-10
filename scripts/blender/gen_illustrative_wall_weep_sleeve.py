"""Generate the unplaced projecting-sleeve variant of the Seoul wall drain.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wall_weep_sleeve.py
Pass -- --runoff-stain to export the weathered variant.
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
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args not in ([], ["--runoff-stain"]):
        raise SystemExit("Expected no arguments or --runoff-stain after --")
    weathered = bool(args)
    clear_scene()
    # Depth is measured outward from the wall face. The grout sits in a
    # shallow chase, and the pipe has a straight barrel and eased cut edge.
    fade_ring = ((0.000, 0.108, CONCRETE, False),) if weathered else ()
    mesh, colors = build_insert((
        (-0.100, 0.140, CONCRETE, True),
        (0.000, 0.140, CONCRETE, True),
        *fade_ring,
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
    filename = FILENAME
    if weathered:
        filename = "seoul-wall-weep-illustrative-runoff-stain.glb"
        # Tone the concrete just below the sleeve. The added coplanar ring
        # ends the gradient before the insert meets the surrounding wall.
        for vertex in mesh.verts:
            x, y, z = vertex.co
            if y == 0 and z < -0.04 and abs(x) < 0.04 and colors[vertex] == CONCRETE:
                radius = (x * x + z * z) ** 0.5
                if radius < 0.07:
                    strength = max(0, 1 - abs(x - 0.004) / 0.035)
                    colors[vertex] = tuple(
                        base + strength * (stain - base)
                        for base, stain in zip(CONCRETE, (0.44, 0.39, 0.32))
                    )
    finalize_and_export(filename, mesh, colors, roughness=0.84, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
