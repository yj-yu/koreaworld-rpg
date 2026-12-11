"""Generate an unplaced Seoul-inspired hydrant marker in Blender.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_hydrant_marker.py
Append `-- --rear-saddles` for the unplaced mounting-hardware variant.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
)

FILENAME = "seoul-hydrant-marker-illustrative.glb"
SADDLE_FILENAME = "seoul-hydrant-marker-illustrative-rear-saddles.glb"
CENTER_Z = 1.17
FACE_Y = -0.037
STEEL = (0.47, 0.50, 0.52)
RIM = (0.15, 0.16, 0.17)
EDGE = (0.35, 0.36, 0.37)
RED = (0.70, 0.12, 0.15)
WHITE = (0.95, 0.94, 0.87)
ANCHOR = (0.32, 0.34, 0.35)

# Original grid lettering for 소, 화 and 전.
GLYPHS = (
    ("...#...", "..#.#..", ".#...#.", "#.....#", "...#...", "...#...", "#######"),
    (".###.#.", ".....#.", ".###.#.", ".#.#.##", ".###.#.", "..#..#.", "#####.#"),
    ("#####.#", "..#...#", ".#..###", "#..#..#", "......#", ".#.....", ".######"),
)


def outline(mesh, colors, half_width, half_height, cut, y, color):
    points = (
        (-half_width + cut, -half_height), (half_width - cut, -half_height),
        (half_width, -half_height + cut), (half_width, half_height - cut),
        (half_width - cut, half_height), (-half_width + cut, half_height),
        (-half_width, half_height - cut), (-half_width, -half_height + cut),
    )
    vertices = [mesh.verts.new((x, y, CENTER_Z + z)) for x, z in points]
    colors.update(dict.fromkeys(vertices, color))
    return vertices


def panel(mesh, colors):
    outer_back = outline(mesh, colors, 0.160, 0.090, 0.012, -0.022, RIM)
    outer_wall = outline(mesh, colors, 0.160, 0.090, 0.012, -0.040, RIM)
    bevel = outline(mesh, colors, 0.157, 0.087, 0.010, -0.043, EDGE)
    lip = outline(mesh, colors, 0.150, 0.080, 0.008, -0.043, RIM)
    recess = outline(mesh, colors, 0.150, 0.080, 0.008, FACE_Y, RIM)
    mesh.faces.new(reversed(outer_back))
    for outer, inner in zip(
        (outer_back, outer_wall, bevel, lip), (outer_wall, bevel, lip, recess)
    ):
        for i in range(8):
            j = (i + 1) % 8
            mesh.faces.new((outer[i], outer[j], inner[j], inner[i]))
    # Keep a thin dark reveal where the inset enamel ends.
    enamel = outline(mesh, colors, 0.148, 0.078, 0.007, FACE_Y, RED)
    for i in range(8):
        j = (i + 1) % 8
        mesh.faces.new((recess[i], recess[j], enamel[j], enamel[i]))
    mesh.faces.new(enamel)


def lettering(mesh, colors):
    cell = 0.009
    for glyph_index, glyph in enumerate(GLYPHS):
        left = (glyph_index * 9 - 12.5) * cell
        for row, pattern in enumerate(glyph):
            top = CENTER_Z + (3.5 - row) * cell
            for col, pixel in enumerate(pattern):
                if pixel == ".":
                    continue
                x = left + col * cell
                y = FACE_Y - 0.0004
                quad = [mesh.verts.new(point) for point in (
                    (x, y, top - cell), (x + cell, y, top - cell),
                    (x + cell, y, top), (x, y, top),
                )]
                colors.update(dict.fromkeys(quad, WHITE))
                mesh.faces.new(quad)


def mounting_foot(mesh, colors):
    # The plate sits at grade, with a chamfer that catches grazing light.
    plate = make_box(0.105, 0.105, 0.012, (0, 0, 0.006))
    top_edges = [
        edge for edge in plate.edges if all(vertex.co.z > 0.01 for vertex in edge.verts)
    ]
    bmesh.ops.bevel(plate, geom=top_edges, offset=0.003, segments=1, affect="EDGES")
    add_part(mesh, colors, plate, RIM)

    # Four low-profile hex heads seat just into the plate's flat top.
    for x, y in ((-0.036, -0.036), (-0.036, 0.036), (0.036, -0.036), (0.036, 0.036)):
        head = make_cyl(0.005, 0.004, 0.0045, 6, (x, y, 0.01375), cap_bot=False)
        add_part(mesh, colors, head, ANCHOR)


def rear_saddles(mesh, colors):
    # Two folded saddles wrap the post and fasten into the rear panel.
    # The wings start just inside the back face to avoid a visible seam.
    profile = (
        (-0.055, -0.023), (-0.022, -0.023), (-0.022, 0.023),
        (0.022, 0.023), (0.022, -0.023), (0.055, -0.023),
        (0.055, -0.018), (0.027, -0.018), (0.027, 0.023),
        (0.022, 0.028), (-0.022, 0.028), (-0.027, 0.023),
        (-0.027, -0.018), (-0.055, -0.018),
    )
    rearward = Matrix.Rotation(-math.pi / 2, 3, "X")
    for height in (CENTER_Z - 0.050, CENTER_Z + 0.035):
        saddle = bmesh.new()
        lower, upper = [
            [saddle.verts.new((x, y, height + dz)) for x, y in profile]
            for dz in (-0.009, 0.009)
        ]
        saddle.faces.new(lower)
        saddle.faces.new(reversed(upper))
        for i in range(len(profile)):
            j = (i + 1) % len(profile)
            saddle.faces.new((lower[i], upper[i], upper[j], lower[j]))
        bmesh.ops.recalc_face_normals(saddle, faces=list(saddle.faces))
        add_part(mesh, colors, saddle, EDGE)

        for x in (-0.042, 0.042):
            head = make_cyl(0.005, 0.004, 0.004, 6, (x, -0.0165, height),
                            rot=rearward, cap_bot=False)
            add_part(mesh, colors, head, STEEL)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--rear-saddles", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh = bmesh.new()
    colors = {}
    add_part(mesh, colors, make_box(0.045, 0.045, 1.23, (0, 0, 0.615)), STEEL)
    mounting_foot(mesh, colors)
    panel(mesh, colors)
    lettering(mesh, colors)
    if args.rear_saddles:
        rear_saddles(mesh, colors)
    filename = SADDLE_FILENAME if args.rear_saddles else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.48, metallic=0.15,
                        illustrative=True)


if __name__ == "__main__":
    main()
