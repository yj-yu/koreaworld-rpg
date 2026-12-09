"""Generate an original, unplaced trail boot scraper. Front is glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_trail_boot_scraper.py
"""

import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    painted_steel = (0.27, 0.34, 0.29)
    galvanized_steel = (0.48, 0.50, 0.48)
    anchor_steel = (0.40, 0.42, 0.40)

    for x in (-0.24, 0.24):
        # Continuous base feet support the short cheeks and expose the anchors.
        foot = make_box(0.06, 0.32, 0.012, (x, 0, 0.006))
        # Break the exposed upper edges while keeping the underside flat at grade.
        rim = [edge for edge in foot.edges if all(vertex.co.z > 0.011 for vertex in edge.verts)]
        bmesh.ops.bevel(foot, geom=rim, offset=0.003, segments=1, affect="EDGES")
        add_part(mesh, colors, foot, painted_steel)
        add_part(mesh, colors, make_box(0.032, 0.242, 0.068, (x, 0, 0.045)), painted_steel)
        for y in (-0.139, 0.139):
            head = make_cyl(0.010, 0.009, 0.008, 6, (x, y, 0.015), cap_bot=False)
            add_part(mesh, colors, head, anchor_steel)

    # Square stock turned on edge forms three ridges with open drainage gaps.
    bar_angle = Matrix.Rotation(math.pi / 4, 3, "X")
    for y in (-0.093, -0.031, 0.031):
        bar = make_box(0.472, 0.024, 0.024, (0, y, 0.073), bar_angle)
        # Break the sharp crest where a boot sole bears on the bar.
        crest = max(bar.edges, key=lambda edge: sum(vertex.co.z for vertex in edge.verts))
        bmesh.ops.bevel(bar, geom=[crest], offset=0.004, segments=1, affect="EDGES")
        add_part(mesh, colors, bar, galvanized_steel)

    # The rear carrier seats into both cheeks. Staggered bristle bundles
    # leave small gaps between the tips so the strip reads as a brush.
    add_part(mesh, colors, make_box(0.472, 0.042, 0.013, (0, 0.093, 0.0495)),
             galvanized_steel)
    for row_y, count in ((0.084, 15), (0.102, 14)):
        for index in range(count):
            x = (index - (count - 1) / 2) * 0.030
            height = (0.028, 0.031, 0.029)[index % 3]
            color = ((0.26, 0.21, 0.15), (0.31, 0.25, 0.17))[index % 2]
            tuft = make_cyl(0.008, 0.0115, height, 5, (x, row_y, 0.055 + height / 2),
                            cap_bot=False)
            add_part(mesh, colors, tuft, color)

    finalize_and_export("trail-boot-scraper-illustrative.glb", mesh, colors,
                        roughness=0.65, metallic=0.25, illustrative=True)


if __name__ == "__main__":
    main()
