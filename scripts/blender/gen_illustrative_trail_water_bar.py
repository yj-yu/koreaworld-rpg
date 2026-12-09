"""Generate an illustrative timber water bar for a Seoul hillside trail.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_trail_water_bar.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-trail-water-bar-illustrative.glb"
LENGTH, WIDTH, HEIGHT = 1.56, 0.16, 0.15
CREST = 0.045
TIMBER = (0.43, 0.33, 0.24)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    beam = make_box(LENGTH, WIDTH, HEIGHT, (0, 0, CREST - HEIGHT / 2))
    bmesh.ops.bevel(beam, geom=list(beam.edges), offset=0.014,
                   segments=1, affect="EDGES")
    add_part(mesh, colors, beam, TIMBER)

    for vertex in mesh.verts:
        x, _, z = vertex.co
        if abs(x) > LENGTH / 2 - 0.001:
            colors[vertex] = (0.49, 0.38, 0.27)
        elif z > CREST - 0.001:
            colors[vertex] = (0.52, 0.43, 0.32)
        elif z < 0:
            colors[vertex] = (0.33, 0.26, 0.19)

    # Keep the dark spike heads low and seat their bases inside the beam.
    for x in (-0.57, 0.57):
        spike_head = make_cyl(0.016, 0.013, 0.006, 8, (x, 0.02, CREST),
                              cap_bot=False)
        add_part(mesh, colors, spike_head, (0.25, 0.24, 0.22))

    finalize_and_export(FILENAME, mesh, colors, roughness=0.83,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
