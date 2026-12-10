"""Export an original, unplaced split-ring pipe bracket for a Seoul alley."""
import argparse
from math import cos, pi, radians, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    OUT_DIR, add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-alley-pipe-bracket-illustrative.glb"
FINISH_FILENAME = "seoul-alley-pipe-bracket-illustrative-metal-rubber.glb"
CENTER_Y = -0.068
STEEL = (0.61, 0.63, 0.62)
HARDWARE = (0.46, 0.49, 0.48)
LINER = (0.16, 0.17, 0.16)


def band(start, end, segments, inner, outer, half_height, closed=False):
    """Sweep a rectangular section around the vertical pipe axis."""
    mesh = bmesh.new()
    section = ((inner, -half_height), (outer, -half_height),
               (outer, half_height), (inner, half_height))
    stations = []
    for i in range(segments if closed else segments + 1):
        angle = radians(start + (end - start) * i / segments)
        stations.append([
            mesh.verts.new((radius * cos(angle), CENTER_Y + radius * sin(angle), z))
            for radius, z in section
        ])

    following = stations[1:] + stations[:1] if closed else stations[1:]
    for first, second in zip(stations, following):
        for j in range(4):
            k = (j + 1) % 4
            mesh.faces.new((first[j], first[k], second[k], second[j]))
    if not closed:
        mesh.faces.new(stations[0])
        mesh.faces.new(stations[-1][::-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def build(output, blockout, separate_finishes):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    facing = Matrix.Rotation(pi / 2, 3, "X")

    def box(size, center, color):
        add_part(mesh, colors, make_box(*size, center), color)

    def hex_head(center, radius, depth, rotation=None):
        add_part(mesh, colors,
                 make_cyl(radius, radius * 0.87, depth, 6, center, rot=rotation),
                 HARDWARE)

    # Wall plane at Y=0. The bracket projects toward Blender -Y (glTF +Z).
    box((0.046, 0.005, 0.076), (0, -0.0025, 0), STEEL)
    add_part(mesh, colors, make_cyl(0.008, 0.008, 0.025, 8,
                                   (0, -0.015, 0), rot=facing), HARDWARE)
    for z in (-0.026, 0.026):
        hex_head((0, -0.0075, z), 0.006, 0.005, facing)

    if blockout:
        add_part(mesh, colors, band(0, 360, 24, 0.038, 0.043, 0.011, closed=True), STEEL)
    else:
        for start, end in ((4, 176), (184, 356)):
            add_part(mesh, colors, band(start, end, 12, 0.040, 0.043, 0.011), STEEL)
            # The liner meets the steel wall and projects past both band edges.
            add_part(mesh, colors, band(start + 0.25, end - 0.25, 12, 0.038, 0.0402, 0.0125), LINER)
        for x in (-0.051, 0.051):
            for offset in (-0.006, 0.006):
                box((0.021, 0.007, 0.016), (x, CENTER_Y + offset, 0), STEEL)
            add_part(mesh, colors,
                     make_cyl(0.003, 0.003, 0.022, 6, (x, CENTER_Y, 0), rot=facing),
                     HARDWARE)
            hex_head((x, CENTER_Y - 0.012, 0), 0.0055, 0.004, facing)
            hex_head((x, CENTER_Y + 0.012, 0), 0.0055, 0.004, facing)

    mesh.normal_update()
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    # The coating and the liner respond differently to a grazing light.
    finishes = (("Matte EPDM liner", (LINER,), 0.88, 0.0),) if separate_finishes else ()
    finalize_and_export(
        str(output), mesh, colors, roughness=0.46 if separate_finishes else 0.63,
        metallic=0.72 if separate_finishes else 0.15,
        illustrative=True, finishes=finishes,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", action="store_true")
    mode.add_argument("--separate-finishes", action="store_true",
                      help="export the coated metal and matte liner variant")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires a separate output path")
    filename = FINISH_FILENAME if args.separate_finishes else FILENAME
    build((args.output or Path(OUT_DIR) / filename).resolve(),
          args.blockout, args.separate_finishes)


if __name__ == "__main__":
    main()
