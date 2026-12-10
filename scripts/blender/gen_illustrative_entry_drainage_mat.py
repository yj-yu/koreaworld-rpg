"""Generate an original, unplaced rubber drainage mat for a Seoul shop entrance.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_entry_drainage_mat.py
"""
import sys
from math import hypot
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-entry-drainage-mat-illustrative.glb"
COLUMNS, ROWS = 10, 6
PITCH = 0.070
HEIGHT = 0.018
EDGE_FLARE = 0.015
# Counterclockwise corners and midpoints of each square cell.
CELL_OUTLINE = ((1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1))
RUBBER = (0.24, 0.24, 0.23)
WORN_LIP = (0.29, 0.28, 0.26)
INNER_RUBBER = (0.17, 0.17, 0.16)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    top, sole = {}, {}

    def vertex(x, y, z, color):
        point = mesh.verts.new((x, y, z))
        colors[point] = color
        return point

    def bridge(first, second):
        for i, start in enumerate(first):
            j = (i + 1) % len(first)
            mesh.faces.new((start, first[j], second[j], second[i]))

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
                sole[x, y] = vertex(px, py, 0, INNER_RUBBER)

            mouth, throat, outlet = [
                [
                    vertex(cx * PITCH / 2 + radius * dx / hypot(dx, dy),
                           cy * PITCH / 2 + radius * dy / hypot(dx, dy), z, color)
                    for dx, dy in CELL_OUTLINE
                ]
                for radius, z, color in (
                    (0.025, HEIGHT, WORN_LIP),
                    (0.022, HEIGHT - 0.003, RUBBER),
                    (0.022, 0, INNER_RUBBER),
                )
            ]
            bridge([top[key] for key in keys], mouth)
            bridge(mouth, throat)
            bridge(throat, outlet)
            bridge(outlet, [sole[key] for key in keys])
            for start, end in zip(keys, keys[1:] + keys[:1]):
                border_x = start[0] == end[0] and abs(start[0]) == COLUMNS
                border_y = start[1] == end[1] and abs(start[1]) == ROWS
                if border_x or border_y:
                    mesh.faces.new((top[end], top[start], sole[start], sole[end]))

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.88,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
