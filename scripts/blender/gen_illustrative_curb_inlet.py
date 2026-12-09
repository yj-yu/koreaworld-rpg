"""Generate an unplaced, illustrative Seoul curbside storm drain.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_curb_inlet.py
"""
import sys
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

FILENAME = "seoul-curb-inlet-illustrative.glb"
IRON = (0.31, 0.33, 0.34)


def add_frame(mesh, colors):
    # Road surface at Z=0 in Blender. The pocket below it hides the ground
    # in isolated previews and gives the slots real depth.
    profile = (
        (0.320, 0.180, -0.080, (0.19, 0.20, 0.20)),
        (0.320, 0.180, -0.004, IRON),
        (0.316, 0.176, 0.000, IRON),
        (0.286, 0.150, 0.000, IRON),
        (0.282, 0.146, -0.004, IRON),
        (0.282, 0.146, -0.066, (0.10, 0.11, 0.12)),
    )
    rings = []
    for half_x, half_y, height, color in profile:
        ring = [mesh.verts.new((x, y, height)) for x, y in
                ((-half_x, -half_y), (half_x, -half_y),
                 (half_x, half_y), (-half_x, half_y))]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, color))

    mesh.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(4):
            adjacent = (index + 1) % 4
            mesh.faces.new((lower[index], lower[adjacent],
                            upper[adjacent], upper[index]))
    mesh.faces.new(rings[-1])


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_frame(mesh, colors)
    # Sink the ends into the frame wall under its bevel. The 19 mm gaps
    # between bars open into the pocket and cast shadows on its floor.
    for index in range(12):
        center_x = (index - 5.5) * 0.045
        bar = make_box(0.026, 0.298, 0.022, (center_x, 0, -0.014))
        bmesh.ops.bevel(bar, geom=list(bar.edges), offset=0.002, segments=1,
                        affect="EDGES")
        add_part(mesh, colors, bar, IRON)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.63, metallic=0.30,
                        illustrative=True)


if __name__ == "__main__":
    main()
