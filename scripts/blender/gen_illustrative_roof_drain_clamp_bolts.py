"""Export an unplaced flat-roof drain with visible clamp-ring fasteners.

Run with Blender in background mode using --python-exit-code 1 and -P.
Blender Z=0 is the roof plane. Dimensions are illustrative, in meters.
"""

import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gen_illustrative_roof_drain as drain
from gen_seoul_parks_and_entries import make_cyl

FILENAME = "seoul-roof-drain-illustrative-clamp-bolts.glb"
WASHER = (0.43, 0.44, 0.42)
HEAD = (0.51, 0.52, 0.50)


def main():
    drain.clear_scene()
    mesh, colors = bmesh.new(), {}
    drain.add_part(mesh, colors, drain.make_flange(), drain.FLANGE)
    for vertex in mesh.verts:
        if math.hypot(vertex.co.x, vertex.co.y) <= 0.078:
            colors[vertex] = drain.THROAT

    for index in range(12):
        drain.add_part(mesh, colors, drain.make_rib(math.tau * index / 12), drain.IRON)
    drain.add_part(mesh, colors, drain.make_crown(), drain.IRON)

    for index in range(4):
        # Clock the bolt circle halfway between ribs for wrench clearance.
        angle = math.tau * (index / 4 + 1 / 24)
        x, y = 0.123 * math.cos(angle), 0.123 * math.sin(angle)
        washer = make_cyl(0.010, 0.010, 0.003, 12, (x, y, 0.0145))
        drain.add_part(mesh, colors, washer, WASHER)

        # The head seats slightly into the washer and has a chamfered top.
        head = drain.make_shell([
            [(x + radius * math.cos(angle + step * math.tau / 6),
              y + radius * math.sin(angle + step * math.tau / 6), z)
             for step in range(6)]
            for radius, z in ((0.008, 0.0155), (0.008, 0.021), (0.0065, 0.023))
        ])
        drain.add_part(mesh, colors, head, HEAD)

    drain.finalize_and_export(FILENAME, mesh, colors, roughness=0.77, metallic=0.18,
                              illustrative=True)


if __name__ == "__main__":
    main()
