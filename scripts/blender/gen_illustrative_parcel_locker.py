"""Generate an unplaced illustrative Seoul parcel locker. SPDX-License-Identifier: ISC.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_parcel_locker.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

STEEL = (0.29, 0.34, 0.36)
PLINTH = (0.16, 0.19, 0.20)
DOOR = (0.77, 0.77, 0.71)
TERMINAL = (0.41, 0.47, 0.47)
RECESS = (0.12, 0.15, 0.16)
SCREEN = (0.25, 0.45, 0.48)


def add_panel(mesh, colors, x, z, terminal):
    """Build a continuous panel face that turns inward around its pocket."""
    panel = bmesh.new()
    panel_color = TERMINAL if terminal else DOOR
    pocket_x = x if terminal else x + 0.125
    pocket_z = z + 0.043 if terminal else z
    pocket_width, pocket_height = (0.205, 0.104) if terminal else (0.056, 0.087)

    def rectangle(cx, cz, width, height, y):
        return [panel.verts.new((cx + sx * width / 2, y, cz + sz * height / 2))
                for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    rear = rectangle(x, z, 0.397, 0.343, -0.237)
    face = rectangle(x, z, 0.397, 0.343, -0.278)
    opening = rectangle(pocket_x, pocket_z, pocket_width, pocket_height, -0.278)
    inset = rectangle(pocket_x, pocket_z, pocket_width - 0.012,
                      pocket_height - 0.012, -0.258)

    panel.faces.new(reversed(rear))
    for outer, inner in ((rear, face), (face, opening), (opening, inset)):
        for side in range(4):
            following = (side + 1) % 4
            panel.faces.new((outer[side], outer[following], inner[following], inner[side]))
    panel.faces.new(inset)
    bmesh.ops.recalc_face_normals(panel, faces=panel.faces)
    first_new_vertex = len(mesh.verts)
    # add_part copies vertices in source order.
    panel.verts.index_update()
    inset_indices = {vertex.index for vertex in inset}
    add_part(mesh, colors, panel, panel_color)
    mesh.verts.ensure_lookup_table()
    for index in inset_indices:
        colors[mesh.verts[first_new_vertex + index]] = RECESS

    if terminal:
        add_part(mesh, colors, make_box(0.165, 0.005, 0.068,
                                        (pocket_x, -0.261, pocket_z)), SCREEN)
        add_part(mesh, colors, make_box(0.063, 0.006, 0.017,
                                        (x, -0.279, z - 0.061)), RECESS)
    else:
        add_part(mesh, colors, make_box(0.044, 0.009, 0.014,
                                        (pocket_x, -0.270, pocket_z + 0.023)), panel_color)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_box(1.24, 0.46, 0.12, (0, 0, 0.06)), PLINTH)
    add_part(mesh, colors, make_box(1.31, 0.48, 1.66, (0, 0, 0.95)), STEEL)

    # Keep the original roof envelope and pitch the cap toward the rear.
    cap = make_box(1.40, 0.58, 0.072, (0, 0, 1.804))
    for vertex in cap.verts:
        vertex.co.z -= 0.018 * vertex.co.y / 0.58
    add_part(mesh, colors, cap, STEEL)

    for column, x in enumerate((-0.43, 0, 0.43)):
        for row, z in enumerate((0.33, 0.70, 1.07, 1.44)):
            add_panel(mesh, colors, x, z, terminal=(column == 2 and row == 3))

    finalize_and_export("parcel-locker-illustrative-recessed.glb", mesh, colors,
                        roughness=0.49, metallic=0.20, illustrative=True)


if __name__ == "__main__":
    main()
