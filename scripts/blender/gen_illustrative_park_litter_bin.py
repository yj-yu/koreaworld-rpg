"""Generate an illustrative, unplaced Seoul park-path litter bin.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_park_litter_bin.py
"""
from math import pi
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "park-litter-bin-illustrative-side-entry.glb"


def rectangle(mesh, half_width, depth, bottom, top):
    return [
        mesh.verts.new((x, depth, z))
        for x, z in ((-half_width, bottom), (half_width, bottom),
                     (half_width, top), (-half_width, top))
    ]


def join_loops(mesh, outer, inner):
    for index in range(4):
        following = (index + 1) % 4
        mesh.faces.new((outer[index], outer[following], inner[following], inner[index]))


def make_shell():
    mesh = bmesh.new()
    back = rectangle(mesh, 0.28, 0.21, 0.057, 1.0)
    front = rectangle(mesh, 0.28, -0.21, 0.057, 1.0)

    # Ease the rim into a hooded side opening. The lower return slopes into
    # the pocket and the recessed back stops sightlines through the shell.
    mouth = rectangle(mesh, 0.191, -0.21, 0.710, 0.920)
    throat = rectangle(mesh, 0.180, -0.198, 0.721, 0.909)
    pocket = rectangle(mesh, 0.180, 0.055, 0.575, 0.909)
    for outer, inner in ((back, front), (front, mouth), (mouth, throat), (throat, pocket)):
        join_loops(mesh, outer, inner)
    # Cut a shallow, continuous reveal around the closed rear service panel.
    frame_edge = rectangle(mesh, 0.235, 0.210, 0.119, 0.917)
    reveal_outer = rectangle(mesh, 0.233, 0.202, 0.121, 0.915)
    reveal_inner = rectangle(mesh, 0.229, 0.202, 0.125, 0.911)
    panel_edge = rectangle(mesh, 0.227, 0.209, 0.127, 0.909)
    for outer, inner in zip((back, frame_edge, reveal_outer, reveal_inner),
                            (frame_edge, reveal_outer, reveal_inner, panel_edge)):
        join_loops(mesh, outer, inner)
    mesh.faces.new(panel_edge)
    mesh.faces.new(pocket)
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    return mesh


def make_lid():
    mesh = bmesh.new()

    def perimeter(half_width, half_depth, z):
        return [
            mesh.verts.new((x, y, z))
            for x, y in ((-half_width, -half_depth), (half_width, -half_depth),
                         (half_width, half_depth), (-half_width, half_depth))
        ]

    # Keep the overhang and break its lower edge with a narrow return.
    underside = perimeter(0.294, 0.224, 0.997)
    lower_edge = perimeter(0.300, 0.230, 1.003)
    eave = perimeter(0.300, 0.230, 1.010)
    join_loops(mesh, underside, lower_edge)
    join_loops(mesh, lower_edge, eave)
    mesh.faces.new(underside)

    # A shallow ridge pitches the cap outward on all four sides.
    left = mesh.verts.new((-0.19, 0, 1.04))
    right = mesh.verts.new((0.19, 0, 1.04))
    mesh.faces.new((eave[0], eave[1], right, left))
    mesh.faces.new((eave[1], eave[2], right))
    mesh.faces.new((eave[2], eave[3], left, right))
    mesh.faces.new((eave[3], eave[0], left))
    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_box(0.50, 0.36, 0.06, (0, 0, 0.03)), (0.23, 0.25, 0.24))
    add_part(mesh, colors, make_shell(), (0.36, 0.42, 0.39))
    add_part(mesh, colors, make_lid(), (0.29, 0.34, 0.31))
    latch = make_cyl(0.014, 0.012, 0.005, 8, (0.185, 0.2105, 0.62),
                     Matrix.Rotation(-pi / 2, 3, 'X'), cap_bot=False)
    add_part(mesh, colors, latch, (0.48, 0.49, 0.46))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.57, metallic=0.12,
                        illustrative=True)


if __name__ == "__main__":
    main()
