"""Export an original, unplaced market scrub brush in Blender background mode.

Append -- --palm-grip to export the wider molded grip variant.
"""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box

FILENAME = "seoul-market-scrub-brush-illustrative.glb"
PALM_GRIP_FILENAME = "seoul-market-scrub-brush-illustrative-palm-grip.glb"
PLASTIC = (0.16, 0.47, 0.44)
BRISTLES = ((0.83, 0.75, 0.57), (0.72, 0.65, 0.49), (0.89, 0.81, 0.65))
SOLE = ((0.085, 0.009), (0.070, 0.025), (-0.068, 0.030), (-0.085, 0.018),
        (-0.085, -0.018), (-0.068, -0.030), (0.070, -0.025), (0.085, -0.009))


def add_loft(mesh, colors, sections, tint, smooth=False):
    rings = [tuple(mesh.verts.new(point) for point in section) for section in sections]
    colors.update(dict.fromkeys((vertex for ring in rings for vertex in ring), tint))
    mesh.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            nxt = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[nxt], upper[nxt], upper[index])).smooth = smooth
    mesh.faces.new(rings[-1])


def grip_sections(palm_grip):
    # Half ellipse in side view. The end caps seat inside the brush block.
    for step in range(13):
        sweep = pi * step / 12
        # Widen the middle under the palm and taper smoothly into both feet.
        half_width = 0.012 + (0.004 * sin(sweep) ** 2 if palm_grip else 0)
        yield [
            ((0.055 + 0.008 * cos(angle)) * cos(sweep),
             half_width * sin(angle),
             0.033 + (0.043 + 0.008 * cos(angle)) * sin(sweep))
            for angle in (pi * index / 4 for index in range(8))
        ]


def tuft_sections(x, y):
    # Flare toward the working face, with the edge rows splayed outward.
    for z, radius, spread in ((0, 0.0052, 1.13), (0.025, 0.0038, 1)):
        yield [
            (x * spread + radius * cos(angle), y * spread + radius * sin(angle), z)
            for angle in (pi * index / 3 for index in range(6))
        ]


def build(blockout, palm_grip=False):
    mesh, colors = bmesh.new(), {}
    add_loft(mesh, colors, (
        [(x * scale, y * scale, z) for x, y in SOLE]
        for z, scale in ((0.023, 0.93), (0.026, 1), (0.035, 0.98), (0.038, 0.90))
    ), PLASTIC)
    if blockout:
        add_part(mesh, colors, make_box(0.126, 0.024, 0.051, (0, 0, 0.0585)), PLASTIC)
        add_part(mesh, colors, make_box(0.150, 0.049, 0.025, (0, 0, 0.0125)), BRISTLES[0])
    else:
        add_loft(mesh, colors, grip_sections(palm_grip), PLASTIC, smooth=True)
        for row, y in enumerate((-0.016, 0, 0.016)):
            for column in range(9):
                x = (column - 4) * 0.016 + (0.003 if row == 1 else 0)
                add_loft(mesh, colors, tuft_sections(x, y), BRISTLES[(column + 2 * row) % 3])

    bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the early massing to this GLB")
    parser.add_argument("--output", type=Path, help="Override the final GLB path")
    outputs.add_argument("--palm-grip", action="store_true",
                         help="Export a widened, tapered handle")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output:
        parser.error("--blockout already specifies the output path")

    clear_scene()
    mesh, colors = build(args.blockout is not None, args.palm_grip)
    output = args.blockout or args.output
    filename = PALM_GRIP_FILENAME if args.palm_grip else FILENAME
    finalize_and_export(str(output.resolve()) if output else filename, mesh, colors,
                        roughness=0.43, metallic=0, illustrative=True,
                        surface_finishes=(("SyntheticBristles", {
                            "roughness": 0.78, "metallic": 0,
                        }, BRISTLES),))


if __name__ == "__main__":
    main()
