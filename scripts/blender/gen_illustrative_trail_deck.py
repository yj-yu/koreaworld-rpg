"""Generate an unplaced Seoul trail decking module in meters.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_trail_deck.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

BOARD_COUNT = 12
BOARD_PITCH = 0.15
BOARD_GAP = 0.008
HALF_WIDTH = 0.75
HALF_LENGTH = (BOARD_COUNT * BOARD_PITCH - BOARD_GAP) / 2
BOARD_COLORS = (
    (0.54, 0.42, 0.31),
    (0.50, 0.39, 0.29),
    (0.52, 0.41, 0.32),
    (0.56, 0.44, 0.34),
    (0.48, 0.38, 0.30),
)


def make_plank(center_y):
    """Extrude a plank section with eased edges along the grain."""
    plank = bmesh.new()
    half_board = (BOARD_PITCH - BOARD_GAP) / 2
    ease = 0.003
    section = (
        (-half_board, -0.04),
        (half_board, -0.04),
        (half_board, -ease),
        (half_board - ease, 0),
        (-half_board + ease, 0),
        (-half_board, -ease),
    )
    left, right = [
        [plank.verts.new((x, center_y + y, z)) for y, z in section]
        for x in (-HALF_WIDTH, HALF_WIDTH)
    ]
    plank.faces.new(tuple(reversed(left)))
    plank.faces.new(right)
    for i in range(len(section)):
        j = (i + 1) % len(section)
        plank.faces.new((left[i], left[j], right[j], right[i]))
    return plank


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # The trail surface is Z=0. Repeated modules have an 8 mm end joint.
    for i in range(BOARD_COUNT):
        center_y = BOARD_PITCH * (i - (BOARD_COUNT - 1) / 2)
        color = BOARD_COLORS[(i * 7 + i // 4) % len(BOARD_COLORS)]
        add_part(mesh, colors, make_plank(center_y), color)

    # Inset stringers support the boards, with pads beneath the bearing points.
    for x in (-0.54, 0.54):
        add_part(mesh, colors, make_box(0.10, 2 * HALF_LENGTH, 0.12, (x, 0, -0.10)),
                 (0.34, 0.27, 0.22))
        for y in (-0.60, 0.60):
            add_part(mesh, colors, make_box(0.26, 0.26, 0.10, (x, y, -0.21)),
                     (0.46, 0.45, 0.42))

    finalize_and_export("seoul-trail-deck-illustrative.glb", mesh, colors,
                        roughness=0.88, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
