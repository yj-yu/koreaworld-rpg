"""Generate an illustrative, unplaced seedling plug tray for a Seoul nursery scene.

Pass -- /tmp/seedling-blockout.glb --blockout for the solid envelope baseline.
Pass -- --eased-cell-corners to export the separate molded-corner variant.
Pass -- --radiused-cell-lips to export the molded-corner variant with softer lips.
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
EASED_FILENAME = "seoul-seedling-tray-illustrative-eased-cell-corners.glb"
RADIUSED_FILENAME = "seoul-seedling-tray-illustrative-radiused-cell-lips.glb"
COLUMNS, ROWS = 6, 4
PITCH = 0.054
HEIGHT = 0.044
PLASTIC = (0.26, 0.30, 0.27)
CORNERS = ((0, 0), (1, 0), (1, 1), (0, 1))


def bridge(mesh, a, b):
    for i in range(len(a)):
        j = (i + 1) % len(a)
        mesh.faces.new((a[i], a[j], b[j], b[i]))


def bridge_square_to_eased(mesh, square, eased):
    for i in range(4):
        j = (i + 1) % 4
        before, after = eased[2 * i:2 * i + 2]
        mesh.faces.new((square[i], square[j], eased[2 * j], after))
        mesh.faces.new((square[i], after, before))


def cell_outline(half, eased):
    corners = [((2 * dx - 1) * half, (2 * dy - 1) * half) for dx, dy in CORNERS]
    if not eased:
        return corners
    cut = min(0.004, half / 4)
    points = []
    for i, (x, y) in enumerate(corners):
        for nx, ny in (corners[i - 1], corners[(i + 1) % 4]):
            points.append((x + (nx - x) * cut / (2 * half),
                           y + (ny - y) * cut / (2 * half)))
    return points


def add_cells(mesh, colors, eased=False, radiused=False):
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
    lip = [(0.024, HEIGHT, 1.10)]
    if radiused:
        # Split the bevel into two slopes so the deck rolls into the taper.
        lip.append((0.0232, HEIGHT - 0.0005, 1.06))
    lip.append((0.022, HEIGHT - 0.003, 1.00))
    for i in range(COLUMNS):
        for j in range(ROWS):
            keys = [(i + dx, j + dy) for dx, dy in CORNERS]
            profile = []
            cx = (i + 0.5 - COLUMNS / 2) * PITCH
            cy = (j + 0.5 - ROWS / 2) * PITCH
            # Follow the molded shell from the beveled lip, down the cell,
            # through an open drain and back along the outside of the cell.
            for half, z, shade in (
                *lip,
                (0.014, 0.002, 0.88), (0.004, 0.002, 0.88),
                (0.004, 0.000, 0.93), (0.016, 0.000, 0.93),
                (0.024, HEIGHT - 0.002, 0.97),
            ):
                profile.append([
                    vertex(cx + x, cy + y, z, shade)
                    for x, y in cell_outline(half, eased)
                ])
            upper = [top[key] for key in keys]
            lower = [underside[key] for key in keys]
            if eased:
                bridge_square_to_eased(mesh, upper, profile[0])
            else:
                bridge(mesh, upper, profile[0])
            for outer, inner in zip(profile, profile[1:]):
                bridge(mesh, outer, inner)
            if eased:
                bridge_square_to_eased(mesh, lower, profile[-1])
            else:
                bridge(mesh, profile[-1], lower)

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
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", action="store_true")
    mode.add_argument("--eased-cell-corners", action="store_true")
    mode.add_argument("--radiused-cell-lips", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires a separate output path")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    if args.blockout:
        box = make_box(COLUMNS * PITCH, ROWS * PITCH, HEIGHT, (0, 0, HEIGHT / 2))
        add_part(mesh, colors, box, PLASTIC)
    else:
        add_cells(mesh, colors, eased=args.eased_cell_corners or args.radiused_cell_lips,
                  radiused=args.radiused_cell_lips)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    filename = FILENAME
    if args.eased_cell_corners:
        filename = EASED_FILENAME
    elif args.radiused_cell_lips:
        filename = RADIUSED_FILENAME
    output = args.output or Path(OUT_DIR) / filename
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.70,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
