"""Generate an unplaced, illustrative Seoul curbside storm drain.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_curb_inlet.py
Append -- --recessed-rib to export the standalone variant.
Append -- --worn-bars to export the recessed rib with cast-iron wear colors.
"""
import argparse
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
WORN_CROWN = (0.39, 0.40, 0.40)
SHELTERED_IRON = (0.21, 0.22, 0.22)
POCKET = (0.10, 0.11, 0.12)
CORNER_CUT = 0.012
GRATE_THROAT_HALF_X = 0.266


def add_cast_profile(mesh, colors, profile, *, closed_ring=False):
    rings = []
    for half_x, half_y, height, color in profile:
        # Matching corner cuts carry the seam through the fixed casting and lid.
        flat_x, flat_y = half_x - CORNER_CUT, half_y - CORNER_CUT
        outline = (
            (-flat_x, -half_y), (flat_x, -half_y),
            (half_x, -flat_y), (half_x, flat_y),
            (flat_x, half_y), (-flat_x, half_y),
            (-half_x, flat_y), (-half_x, -flat_y),
        )
        ring = [mesh.verts.new((x, y, height)) for x, y in outline]
        rings.append(ring)
        colors.update(dict.fromkeys(ring, color))

    if closed_ring:
        rings.append(rings[0])
    else:
        mesh.faces.new(rings[0][::-1])
        mesh.faces.new(rings[-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            adjacent = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[adjacent],
                            upper[adjacent], upper[index]))


def main(recessed_rib=False, worn_bars=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    # Z=0 is the road plane. The dark step supports the grate below the seam.
    add_cast_profile(mesh, colors, (
        (0.320, 0.180, -0.080, (0.19, 0.20, 0.20)),
        (0.320, 0.180, -0.004, IRON),
        (0.316, 0.176, 0.000, IRON),
        (0.286, 0.150, 0.000, IRON),
        (0.282, 0.146, -0.004, IRON),
        (0.282, 0.146, -0.026, POCKET),
        (0.269, 0.134, -0.026, POCKET),
        (0.269, 0.134, -0.066, POCKET),
    ))
    # A separate grate rim leaves 5 mm of clearance to the frame throat.
    add_cast_profile(mesh, colors, (
        (0.277, 0.141, -0.026, IRON),
        (0.277, 0.141, -0.003, IRON),
        (0.276, 0.140, -0.002, IRON),
        (0.267, 0.130, -0.002, IRON),
        (GRATE_THROAT_HALF_X, 0.129, -0.003, IRON),
        (GRATE_THROAT_HALF_X, 0.129, -0.026, IRON),
    ), closed_ring=True)
    # Give the two end slots the same clear width as the eleven inner slots.
    # Bar ends still enter the rim along its long sides.
    bar_count = 12
    bar_width = 0.026
    bar_height = 0.022
    bar_center_z = -0.014
    bar_top = bar_center_z + bar_height / 2
    clear_width = (2 * GRATE_THROAT_HALF_X - bar_count * bar_width) / (bar_count + 1)
    pitch = bar_width + clear_width
    casting_vertices = set(colors)
    for index in range(bar_count):
        center_x = -GRATE_THROAT_HALF_X + clear_width + bar_width / 2 + index * pitch
        bar = make_box(bar_width, 0.268, bar_height, (center_x, 0, bar_center_z))
        bmesh.ops.bevel(bar, geom=list(bar.edges), offset=0.002, segments=1,
                        affect="EDGES")
        add_part(mesh, colors, bar, IRON)
    if worn_bars:
        # Grade the existing bevel and slot walls from the exposed crown
        # into the darker sheltered iron. The rim and frame keep their tint.
        for vertex in colors.keys() - casting_vertices:
            wear = min(1.0, max(0.0, 1 + (vertex.co.z - bar_top) / 0.012))
            colors[vertex] = tuple(
                sheltered + wear * (crown - sheltered)
                for sheltered, crown in zip(SHELTERED_IRON, WORN_CROWN)
            )
    if recessed_rib or worn_bars:
        # The rib enters the lid rim and stops short of the fixed ledge.
        crossbar = make_box(2 * (GRATE_THROAT_HALF_X + 0.002), 0.008, 0.010,
                            (0, 0, -0.028))
        filename = "seoul-curb-inlet-illustrative-recessed-rib.glb"
        if worn_bars:
            filename = "seoul-curb-inlet-illustrative-worn-bars.glb"
    else:
        # The standard tie sits above the fixed frame's support ledge.
        crossbar = make_box(0.546, 0.018, 0.008, (0, 0, -0.021))
        filename = FILENAME
    add_part(mesh, colors, crossbar, (0.25, 0.27, 0.28))
    finalize_and_export(filename, mesh, colors, roughness=0.63, metallic=0.30,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--recessed-rib", action="store_true")
    variant.add_argument("--worn-bars", action="store_true")
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(arguments)
    main(args.recessed_rib, args.worn_bars)
