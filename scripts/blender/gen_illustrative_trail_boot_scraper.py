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
        add_part(mesh, colors, make_box(0.06, 0.32, 0.012, (x, 0, 0.006)), painted_steel)
        add_part(mesh, colors, make_box(0.032, 0.242, 0.068, (x, 0, 0.045)), painted_steel)
        for y in (-0.139, 0.139):
            head = make_cyl(0.010, 0.009, 0.008, 6, (x, y, 0.015), cap_bot=False)
            add_part(mesh, colors, head, anchor_steel)

    # Turn square stock on edge so each bar presents a scraping ridge.
    # Mud drops through the gaps and can be swept out below the bars.
    bar_angle = Matrix.Rotation(math.pi / 4, 3, "X")
    for y in (-0.093, -0.031, 0.031, 0.093):
        bar = make_box(0.472, 0.024, 0.024, (0, y, 0.073), bar_angle)
        add_part(mesh, colors, bar, galvanized_steel)

    finalize_and_export("trail-boot-scraper-illustrative.glb", mesh, colors,
                        roughness=0.65, metallic=0.25, illustrative=True)


if __name__ == "__main__":
    main()
