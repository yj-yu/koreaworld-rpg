"""Generate an original, unplaced Seoul trail waymarker.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_trail_waymarker.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
)

FILENAME = "seoul-trail-waymarker-illustrative.glb"
PLAQUE_FRONT = -0.055


def make_post():
    post = make_box(0.130, 0.105, 1.200, (0, 0, 0.600))
    # Pitch the top away from the plaque to shed water toward the back.
    for vertex in post.verts:
        if vertex.co.z > 1.1:
            vertex.co.z -= 0.20 * (vertex.co.y + 0.0525)
    # Preserve the full footprint at ground level.
    exposed_edges = [edge for edge in post.edges if any(v.co.z > 0 for v in edge.verts)]
    bmesh.ops.bevel(post, geom=exposed_edges, offset=0.004, segments=1, affect="EDGES")
    bmesh.ops.recalc_face_normals(post, faces=list(post.faces))
    return post


def make_arrow():
    # This thin overlay represents printed ink. Vertices wind toward -Y.
    outline = ((-0.013, 1.020), (0.013, 1.020), (0.013, 1.081),
               (0.036, 1.081), (0, 1.127), (-0.036, 1.081), (-0.013, 1.081))
    arrow = bmesh.new()
    arrow.faces.new([arrow.verts.new((x, PLAQUE_FRONT - 0.00015, z)) for x, z in outline])
    return arrow


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_post(), (0.38, 0.27, 0.18))
    plaque = make_box(0.106, 0.004, 0.206, (0, PLAQUE_FRONT + 0.002, 1.065))
    bmesh.ops.bevel(plaque, geom=list(plaque.edges), offset=0.001,
                   segments=1, affect="EDGES")
    add_part(mesh, colors, plaque, (0.14, 0.32, 0.25))
    add_part(mesh, colors, make_arrow(), (0.96, 0.92, 0.78))
    outward = Matrix.Rotation(math.pi / 2, 3, "X")
    for z in (0.981, 1.149):
        # The head overlaps the plaque so the mounting reads from oblique views.
        fastener = make_cyl(0.005, 0.004, 0.002, 8, (0, PLAQUE_FRONT - 0.0005, z),
                            rot=outward, cap_bot=False)
        add_part(mesh, colors, fastener, (0.52, 0.53, 0.49))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.83, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
