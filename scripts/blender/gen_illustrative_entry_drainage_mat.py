"""Generate an original, unplaced rubber drainage mat for a Seoul shop entrance.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_entry_drainage_mat.py
Pass --raised-sole after -- to generate the raised-sole variant.
"""
import sys
from math import hypot
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-entry-drainage-mat-illustrative.glb"
RAISED_FILENAME = "seoul-entry-drainage-mat-illustrative-raised-sole.glb"
COLUMNS, ROWS = 10, 6
PITCH = 0.070
HEIGHT = 0.018
EDGE_FLARE = 0.015
# Counterclockwise corners and midpoints of each square cell.
CELL_OUTLINE = ((1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1))
RUBBER = (0.24, 0.24, 0.23)
WORN_LIP = (0.29, 0.28, 0.26)
INNER_RUBBER = (0.17, 0.17, 0.16)


def main(raised_sole=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    top, sole = {}, {}
    clearance = 0.003 if raised_sole else 0

    def vertex(x, y, z, color):
        point = mesh.verts.new((x, y, z))
        colors[point] = color
        return point

    def bridge(first, second):
        for i, start in enumerate(first):
            j = (i + 1) % len(first)
            mesh.faces.new((start, first[j], second[j], second[i]))

    def add_foot(face):
        # Inset a tapered support into the underside, joined to the rubber sheet.
        center = sum((point.co for point in face), face[0].co * 0) / len(face)
        rim, pad = [
            [vertex(*(center.lerp(point.co, scale))[:2], z, INNER_RUBBER) for point in face]
            for scale, z in ((0.68, clearance), (0.52, 0))
        ]
        bridge(face, rim)
        bridge(rim, pad)
        mesh.faces.new(pad)

    for column in range(COLUMNS):
        for row in range(ROWS):
            cx, cy = 2 * column + 1 - COLUMNS, 2 * row + 1 - ROWS
            keys = [(cx + dx, cy + dy) for dx, dy in CELL_OUTLINE]
            for x, y in keys:
                if (x, y) in top:
                    continue
                px, py = x * PITCH / 2, y * PITCH / 2
                top[x, y] = vertex(px, py, HEIGHT, RUBBER)
                # The outer skirt flares out to the pavement on all four sides.
                px += EDGE_FLARE * x / COLUMNS if abs(x) == COLUMNS else 0
                py += EDGE_FLARE * y / ROWS if abs(y) == ROWS else 0
                sole[x, y] = vertex(px, py, clearance, INNER_RUBBER)

            mouth, throat, outlet = [
                [
                    vertex(cx * PITCH / 2 + radius * dx / hypot(dx, dy),
                           cy * PITCH / 2 + radius * dy / hypot(dx, dy), z, color)
                    for dx, dy in CELL_OUTLINE
                ]
                for radius, z, color in (
                    (0.025, HEIGHT, WORN_LIP),
                    (0.022, HEIGHT - 0.003, RUBBER),
                    (0.022, clearance, INNER_RUBBER),
                )
            ]
            bridge([top[key] for key in keys], mouth)
            bridge(mouth, throat)
            bridge(throat, outlet)
            underside = [sole[key] for key in keys]
            if raised_sole:
                # Mirror the pads about the centerline and space them every two rows.
                support_side = 0 if cx < 0 else 3
                for i in range(len(outlet)):
                    j = (i + 1) % len(outlet)
                    face = (outlet[i], outlet[j], underside[j], underside[i])
                    if min(column, COLUMNS - 1 - column) % 2 == 0 and row % 2 == 0 and i == support_side:
                        add_foot(face)
                    else:
                        mesh.faces.new(face)
            else:
                bridge(outlet, underside)
            for start, end in zip(keys, keys[1:] + keys[:1]):
                border_x = start[0] == end[0] and abs(start[0]) == COLUMNS
                border_y = start[1] == end[1] and abs(start[1]) == ROWS
                if border_x or border_y:
                    mesh.faces.new((top[end], top[start], sole[start], sole[end]))

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    finalize_and_export(RAISED_FILENAME if raised_sole else FILENAME, mesh, colors, roughness=0.88,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args not in ([], ["--raised-sole"]):
        raise SystemExit("Expected no arguments or --raised-sole")
    main(raised_sole=bool(args))
