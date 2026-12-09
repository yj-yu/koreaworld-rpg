"""Generate an original, unplaced Seoul park table tennis prop (ISC)."""
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "park-table-tennis-illustrative.glb"
LENGTH, WIDTH, HEIGHT = 2.74, 1.525, 0.76
NET_HEIGHT = 0.1525
DECK = (0.22, 0.39, 0.41)
LINE = (0.89, 0.90, 0.83)
CONCRETE = (0.53, 0.52, 0.48)
STEEL = (0.25, 0.29, 0.30)


def add_deck(mesh, colors):
    slab = make_box(LENGTH, WIDTH, 0.08, (0, 0, HEIGHT - 0.04), omit="t")
    add_part(mesh, colors, slab, DECK)

    # The paint is part of the playing surface, with no overlay faces.
    x, y = LENGTH / 2, WIDTH / 2
    length_breaks = (-x, -x + 0.020, x - 0.020, x)
    width_breaks = (-y, -y + 0.020, -0.0015, 0.0015, y - 0.020, y)
    for column, (left, right) in enumerate(zip(length_breaks, length_breaks[1:])):
        for row, (near, far) in enumerate(zip(width_breaks, width_breaks[1:])):
            face = mesh.faces.new([
                mesh.verts.new((u, v, HEIGHT))
                for u, v in ((left, near), (right, near), (right, far), (left, far))
            ])
            color = DECK if column == 1 and row in (1, 3) else LINE
            for vertex in face.verts:
                colors[vertex] = color


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color):
        add_part(mesh, colors, make_box(*size, center), color)

    add_deck(mesh, colors)
    for x in (-0.78, 0.78):
        box((0.32, 1.02, 0.075), (x, 0, 0.0375), CONCRETE)
        box((0.22, 0.83, 0.581), (x, 0, 0.3645), CONCRETE)
        box((0.32, 0.94, 0.027), (x, 0, 0.6675), (0.39, 0.40, 0.38))

    # A rigid outdoor divider with open slots and a pale top edge.
    net_top = HEIGHT + NET_HEIGHT
    net_half_width = WIDTH / 2 + 0.1525
    post_width = 0.04
    rail_length = 2 * (net_half_width - post_width) + 0.002
    for side in (-1, 1):
        y = side * (net_half_width - post_width / 2)
        box((0.052, post_width, NET_HEIGHT + 0.060), (0, y, net_top - 0.10625), STEEL)
        # The collar ties the overhanging end post back to the slab edge.
        box((0.075, 0.16, 0.035), (0, side * 0.811, 0.714), STEEL)

    box((0.028, rail_length, 0.018), (0, 0, net_top - 0.009), LINE)
    box((0.028, rail_length, 0.018), (0, 0, HEIGHT + 0.013), STEEL)
    rib_bottom, rib_top = HEIGHT + 0.021, net_top - 0.017
    for i in range(-14, 15):
        box((0.014, 0.024, rib_top - rib_bottom),
            (0, i * 0.058, (rib_top + rib_bottom) / 2), STEEL)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.72, metallic=0.08,
                        illustrative=True)


if __name__ == "__main__":
    main()
