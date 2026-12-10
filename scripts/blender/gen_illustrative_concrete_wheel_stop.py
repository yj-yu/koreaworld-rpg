"""Export an original, unplaced precast concrete wheel stop for a Seoul parking bay.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_concrete_wheel_stop.py
"""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_dock_bumper import ring_solid
from gen_seoul_street_furniture import clear_scene, finalize_and_export

FILENAME = "seoul-concrete-wheel-stop-illustrative.glb"
CONCRETE = (0.54, 0.52, 0.48)
PAINT = (0.94, 0.72, 0.18)


def main():
    clear_scene()
    # Cross-section in (depth, height), with battered faces and eased shoulders.
    profile = (
        (-0.084, 0.000), (0.084, 0.000), (0.090, 0.008),
        (0.062, 0.095), (0.048, 0.105), (-0.048, 0.105),
        (-0.062, 0.095), (-0.090, 0.008),
    )

    # Chamfer the end faces. The narrow color transitions are on the shell,
    # so the two bands add neither decals nor coplanar surfaces.
    stations = (
        (-0.375, CONCRETE, True),
        (-0.362, CONCRETE, False),
        (-0.277, CONCRETE, False), (-0.274, PAINT, False),
        (-0.195, PAINT, False), (-0.192, CONCRETE, False),
        (0.192, CONCRETE, False), (0.195, PAINT, False),
        (0.274, PAINT, False), (0.277, CONCRETE, False),
        (0.362, CONCRETE, False),
        (0.375, CONCRETE, True),
    )
    sections = [
        [(x, y * 0.87, 0.010 + z * 0.81) if end else (x, y, z)
         for y, z in profile]
        for x, _, end in stations
    ]
    mesh = ring_solid(sections)
    finish_by_x = {round(x, 5): color for x, color, _ in stations}
    colors = {
        vertex: tuple(channel * (0.74 + 0.26 * vertex.co.z / 0.105)
                      for channel in finish_by_x[round(vertex.co.x, 5)])
        for vertex in mesh.verts
    }
    finalize_and_export(FILENAME, mesh, colors, roughness=0.89, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
