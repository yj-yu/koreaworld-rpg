"""Generate an unplaced Seoul sidewalk directional tactile tile in meters.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_tactile_directional_tile.py
Append `-- --chamfered-edge` to export the chamfered slab variant.
"""
import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
)

FILENAME = "seoul-tactile-directional-tile-illustrative.glb"
CHAMFERED_FILENAME = "seoul-tactile-directional-tile-illustrative-chamfered-edge.glb"
YELLOW = (0.83, 0.66, 0.14)
END_SEGMENTS = 4


def add_rib(mesh, colors, x):
    # Each rib follows Blender Y (glTF Z). Bury the open lower ring
    # slightly below the slab surface to keep the joint flush.
    rings = []
    for radius, height in ((0.0175, -0.0002), (0.0135, 0.005)):
        ring = []
        for end, center in enumerate((0.1125, -0.1125)):
            for step in range(END_SEGMENTS + 1):
                angle = pi * (end + step / END_SEGMENTS)
                vertex = mesh.verts.new((x + radius * cos(angle),
                                         center + radius * sin(angle), height))
                colors[vertex] = YELLOW
                ring.append(vertex)
        rings.append(ring)

    lower, upper = rings
    for side in range(len(lower)):
        next_side = (side + 1) % len(lower)
        mesh.faces.new((lower[side], lower[next_side],
                        upper[next_side], upper[side])).smooth = True
    mesh.faces.new(upper)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chamfered-edge", action="store_true")
    options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = bmesh.new(), {}
    slab = make_box(0.30, 0.30, 0.04, (0, 0, -0.02))
    if options.chamfered_edge:
        # Break only the exposed perimeter. Keep the full width below grade.
        top_edges = [edge for edge in slab.edges if all(abs(v.co.z) < 1e-6 for v in edge.verts)]
        bmesh.ops.bevel(slab, geom=top_edges, offset=0.002, segments=1, affect='EDGES')
    add_part(mesh, colors, slab, YELLOW)
    for x in (-0.1125, -0.0375, 0.0375, 0.1125):
        add_rib(mesh, colors, x)

    filename = CHAMFERED_FILENAME if options.chamfered_edge else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.82, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
