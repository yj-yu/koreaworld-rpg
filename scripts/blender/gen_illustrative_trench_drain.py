"""Generate a site-independent, unplaced Seoul alley trench drain.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_trench_drain.py
"""

import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-trench-drain-illustrative.glb"
FRAME = (0.32, 0.35, 0.36)
CHANNEL = (0.16, 0.18, 0.18)
STEEL = (0.49, 0.53, 0.54)


def build_drain():
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, top_bevel=0):
        part = make_box(*size, center)
        if top_bevel:
            top = center[2] + size[2] / 2
            edges = [edge for edge in part.edges
                     if all(abs(vertex.co.z - top) < 1e-6 for vertex in edge.verts)]
            bmesh.ops.bevel(part, geom=edges, offset=top_bevel, segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    # Pavement datum is Z=0. The liner sits below the frame and grate.
    box((1.04, 0.22, 0.012), (0, 0, -0.104), CHANNEL)
    # Stop the longitudinal pieces at the inside faces of the end caps.
    for side in (-1, 1):
        box((0.994, 0.020, 0.074), (0, side * 0.1, -0.061), CHANNEL)
        box((0.994, 0.028, 0.024), (0, side * 0.096, -0.012), FRAME, 0.002)
        box((0.994, 0.024, 0.010), (0, side * 0.084, -0.029), FRAME)
        box((0.023, 0.22, 0.098), (side * 0.5085, 0, -0.049), FRAME, 0.002)

    # Two lift-out sections share the ledges and leave an 8 mm center joint.
    for panel_x in (-0.248, 0.248):
        for side in (-1, 1):
            box((0.488, 0.016, 0.022), (panel_x, side * 0.071, -0.014), STEEL, 0.001)
            box((0.022, 0.126, 0.022), (panel_x + side * 0.233, 0, -0.014), STEEL, 0.001)

        # The crossbars span the channel, with 18 mm gaps between the bar bodies.
        for index in range(-6, 7):
            box((0.016, 0.132, 0.017),
                (panel_x + index * 0.034, 0, -0.0125), STEEL, 0.001)

    return mesh, colors


def main():
    clear_scene()
    mesh, colors = build_drain()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.57, metallic=0.48,
                        illustrative=True)


if __name__ == "__main__":
    main()
