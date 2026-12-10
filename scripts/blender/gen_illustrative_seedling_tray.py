"""Generate an illustrative, unplaced seedling plug tray for a Seoul nursery scene.

Pass -- /tmp/seedling-blockout.glb --blockout for the solid envelope baseline.
"""
import argparse
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box,
)

FILENAME = "seoul-seedling-tray-illustrative.glb"
COLUMNS, ROWS = 6, 4
PITCH = 0.054
HEIGHT = 0.044
PLASTIC = (0.26, 0.30, 0.27)
CORNERS = ((0, 0), (1, 0), (1, 1), (0, 1))


def bridge(mesh, a, b):
    for i in range(4):
        j = (i + 1) % 4
        mesh.faces.new((a[i], a[j], b[j], b[i]))


def add_cells(mesh, colors):
    def vertex(x, y, z, shade):
        vert = mesh.verts.new((x, y, z))
        colors[vert] = tuple(channel * shade for channel in PLASTIC)
        return vert

    def deck(z, shade):
        return {
            (i, j): vertex((i - COLUMNS / 2) * PITCH, (j - ROWS / 2) * PITCH, z, shade)
            for i in range(COLUMNS + 1) for j in range(ROWS + 1)
        }

    top = deck(HEIGHT, 1)
    underside = deck(HEIGHT - 0.002, 0.94)
    for i in range(COLUMNS):
        for j in range(ROWS):
            keys = [(i + dx, j + dy) for dx, dy in CORNERS]
            profile = [[top[key] for key in keys]]
            cx = (i + 0.5 - COLUMNS / 2) * PITCH
            cy = (j + 0.5 - ROWS / 2) * PITCH
            # Follow the molded shell from the beveled lip, down the cell,
            # through an open drain and back along the outside of the cell.
            for half, z, shade in (
                (0.024, HEIGHT, 1.10), (0.022, HEIGHT - 0.003, 1.00),
                (0.014, 0.002, 0.88), (0.004, 0.002, 0.88),
                (0.004, 0.000, 0.93), (0.016, 0.000, 0.93),
                (0.024, HEIGHT - 0.002, 0.97),
            ):
                profile.append([
                    vertex(cx + (2 * dx - 1) * half, cy + (2 * dy - 1) * half, z, shade)
                    for dx, dy in CORNERS
                ])
            profile.append([underside[key] for key in keys])
            for outer, inner in zip(profile, profile[1:]):
                bridge(mesh, outer, inner)

    perimeter = (
        [(i, 0) for i in range(COLUMNS)]
        + [(COLUMNS, j) for j in range(ROWS)]
        + [(i, ROWS) for i in range(COLUMNS, 0, -1)]
        + [(0, j) for j in range(ROWS, 0, -1)]
    )
    # Turn the deck edge down into a thin molded skirt with a small eased lip.
    rings = [[top[key] for key in perimeter]]
    for overhang, z, shade in (
        (0.003, HEIGHT, 1.0),
        (0.004, HEIGHT - 0.001, 1.05),
        (0.004, HEIGHT - 0.007, 0.96),
        (0.002, HEIGHT - 0.007, 0.92),
    ):
        rings.append([
            vertex(
                (i - COLUMNS / 2) * PITCH + overhang * ((i == COLUMNS) - (i == 0)),
                (j - ROWS / 2) * PITCH + overhang * ((j == ROWS) - (j == 0)),
                z, shade,
            )
            for i, j in perimeter
        ])
    rings.append([underside[key] for key in perimeter])
    for outer, inner in zip(rings, rings[1:]):
        for i in range(len(perimeter)):
            j = (i + 1) % len(perimeter)
            mesh.faces.new((outer[i], outer[j], inner[j], inner[i]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires a separate output path")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    if args.blockout:
        box = make_box(COLUMNS * PITCH, ROWS * PITCH, HEIGHT, (0, 0, HEIGHT / 2))
        add_part(mesh, colors, box, PLASTIC)
    else:
        add_cells(mesh, colors)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    output = args.output or Path(OUT_DIR) / FILENAME
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.70,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
