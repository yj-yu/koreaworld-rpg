"""Export an original, unplaced Seoul streetscape tree guard. SPDX-License-Identifier: ISC."""

import argparse
import math
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box

RADIUS = 0.30
HEIGHT = 0.96
STEEL = (0.28, 0.34, 0.32)
HARDWARE = (0.45, 0.48, 0.45)


def band(mesh, colors, start, end, bottom, top, segments):
    part = bmesh.new()
    sections = []
    for i in range(segments + 1):
        if i == segments and end - start == math.tau:
            sections.append(sections[0])
            break
        angle = start + (end - start) * i / segments
        sections.append([
            part.verts.new((r * math.cos(angle), r * math.sin(angle), z))
            for r, z in ((RADIUS, bottom), (RADIUS + 0.014, bottom),
                         (RADIUS + 0.014, top), (RADIUS, top))
        ])
    for left, right in zip(sections, sections[1:]):
        for i in range(4):
            j = (i + 1) % 4
            part.faces.new((left[i], left[j], right[j], right[i]))
    if sections[-1] is not sections[0]:
        part.faces.new(sections[0])
        part.faces.new(sections[-1])
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    add_part(mesh, colors, part, STEEL)


def build(output, blockout):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    if blockout:
        band(mesh, colors, 0, math.tau, 0, HEIGHT, 24)
    else:
        for half in (0, math.pi):
            for bottom, top in ((0.11, 0.145), (0.925, HEIGHT)):
                band(mesh, colors, half + 0.035, half + math.pi - 0.035,
                     bottom, top, 12)

            for i in range(8):
                angle = half + (i + 0.5) * math.pi / 8
                bottom = 0 if i in (1, 6) else 0.12
                top = 0.95
                # Radial flats overlap both bands to suggest a welded panel.
                add_part(mesh, colors, make_box(
                    0.016, 0.024, top - bottom,
                    (0.312 * math.cos(angle), 0.312 * math.sin(angle),
                     (top + bottom) / 2)), STEEL)

        # Back the two assembly seams with small splice plates.
        for x in (-0.301, 0.301):
            for z in (0.1275, 0.9425):
                add_part(mesh, colors, make_box(0.014, 0.079, 0.026, (x, 0, z)), STEEL)
                for y in (-0.028, 0.028):
                    outer_x = math.copysign(0.315, x)
                    add_part(mesh, colors, make_box(0.008, 0.009, 0.009,
                                                   (outer_x, y, z)), HARDWARE)

    finalize_and_export(str(output.resolve()), mesh, colors,
                        roughness=0.68, metallic=0.15, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires --output")
    output = args.output or (Path(__file__).resolve().parents[2]
                             / "public/models/seoul-tree-guard-illustrative.glb")
    build(output, args.blockout)
