"""Generate an unplaced snow pusher for a fictional Seoul park maintenance area.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Use -- --blockout /absolute/path.glb to export the comparison model elsewhere.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_strut,
)

FILENAME = "seoul-snow-pusher-illustrative.glb"
POLYMER = (0.77, 0.25, 0.09)
GRIP = (0.20, 0.22, 0.23)
WOOD = (0.64, 0.46, 0.28)
STEEL = (0.57, 0.61, 0.64)


def add_blade(mesh, colors):
    # Working face curves back toward the shaft. Rows narrow at the shoulder.
    profile = (
        (0.267, -0.096, 0.010),
        (0.267, -0.069, 0.043),
        (0.263, -0.035, 0.094),
        (0.257, -0.009, 0.153),
        (0.246, 0.006, 0.216),
        (0.228, 0.013, 0.261),
        (0.209, 0.015, 0.275),
    )
    front = [(x, y, z) for width, y, z in profile for x in (-width, width)]
    back = [(x, y + 0.005, z) for x, y, z in front]
    vertices = [mesh.verts.new(co) for co in front + back]
    for vertex in vertices:
        colors[vertex] = POLYMER

    offset = len(front)
    for row in range(0, offset - 2, 2):
        a, b, c, d = range(row, row + 4)
        for indices in ((a, b, d, c), (a + offset, c + offset, d + offset, b + offset)):
            mesh.faces.new([vertices[index] for index in indices]).smooth = True
        for indices in ((a, c, c + offset, a + offset), (b, b + offset, d + offset, d)):
            mesh.faces.new([vertices[index] for index in indices])
    for a, b in ((0, 1), (offset - 1, offset - 2)):
        mesh.faces.new([vertices[index] for index in (b, a, a + offset, b + offset)])

    # The replaceable wear strip follows the lowest slope of the polymer blade.
    edge = make_box(0.534, 1, 1, (0, 0, 0))
    for vertex in edge.verts:
        height = (vertex.co.z + 0.5) * 0.028
        vertex.co.y = -0.105 + 0.82 * height + 0.009 * (vertex.co.y + 0.5)
        vertex.co.z = height
    add_part(mesh, colors, edge, STEEL)


def add_grip(mesh, colors):
    outer = (
        (-0.014, 1.060), (0.014, 1.060), (0.056, 1.092), (0.072, 1.148),
        (0.060, 1.174), (-0.060, 1.174), (-0.072, 1.148), (-0.056, 1.092),
    )
    inner = (
        (-0.008, 1.089), (0.008, 1.089), (0.038, 1.111), (0.048, 1.140),
        (0.043, 1.149), (-0.043, 1.149), (-0.048, 1.140), (-0.038, 1.111),
    )
    rings = [[mesh.verts.new((x, depth, z)) for x, z in outline]
             for depth in (0.022, 0.054) for outline in (outer, inner)]
    front_outer, front_inner, back_outer, back_inner = rings
    for ring in rings:
        for vertex in ring:
            colors[vertex] = GRIP
    for index in range(len(outer)):
        following = (index + 1) % len(outer)
        for first, second in (
            (front_outer, front_inner), (front_inner, back_inner),
            (back_inner, back_outer), (back_outer, front_outer),
        ):
            mesh.faces.new((first[index], first[following], second[following], second[index]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--blockout", type=Path, help="Write the temporary comparison GLB")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_strut((0, 0.038, 0.21), (0, 0.038, 1.074),
                                      0.016, segs=12, cap=True), WOOD, smooth=True)
    if args.blockout:
        add_part(mesh, colors, make_box(0.534, 0.010, 0.275, (0, 0.015, 0.1375)), POLYMER)
        add_part(mesh, colors, make_box(0.144, 0.032, 0.114, (0, 0.038, 1.117)), GRIP)
    else:
        add_blade(mesh, colors)
        add_grip(mesh, colors)
        # The molded rear socket straddles the bottom of the shaft.
        add_part(mesh, colors, make_strut((0, 0.022, 0.17), (0, 0.043, 0.30),
                                          0.021, segs=12, cap=True), POLYMER, smooth=True)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold for edge in mesh.edges)
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    finalize_and_export(str(args.blockout.resolve()) if args.blockout else FILENAME,
                        mesh, colors, roughness=0.59, metallic=0, illustrative=True,
                        finishes=(("WearStrip", (STEEL,), 0.48, 0.72),))


if __name__ == "__main__":
    main()
