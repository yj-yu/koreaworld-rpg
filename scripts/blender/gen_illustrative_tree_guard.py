"""Export an original, unplaced Seoul streetscape tree guard. SPDX-License-Identifier: ISC."""

import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

RADIUS = 0.30
HEIGHT = 0.96
UPRIGHT_RADIUS = 0.312
STEEL = (0.28, 0.34, 0.32)
HARDWARE = (0.45, 0.48, 0.45)


def band(mesh, colors, start, end, bottom, top, segments, eased_edges=False):
    part = bmesh.new()
    outer = RADIUS + 0.014
    profile = ((RADIUS, bottom), (outer, bottom), (outer, top), (RADIUS, top))
    if eased_edges:
        chamfer = 0.002
        profile = (
            (RADIUS, bottom), (outer - chamfer, bottom), (outer, bottom + chamfer),
            (outer, top - chamfer), (outer - chamfer, top), (RADIUS, top),
        )
    sections = []
    for i in range(segments + 1):
        if i == segments and end - start == math.tau:
            sections.append(sections[0])
            break
        angle = start + (end - start) * i / segments
        sections.append([
            part.verts.new((r * math.cos(angle), r * math.sin(angle), z))
            for r, z in profile
        ])
    for left, right in zip(sections, sections[1:]):
        for i in range(len(profile)):
            j = (i + 1) % len(profile)
            part.faces.new((left[i], left[j], right[j], right[i]))
    if sections[-1] is not sections[0]:
        part.faces.new(sections[0])
        part.faces.new(sections[-1])
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    add_part(mesh, colors, part, STEEL)


def bolt_down_foot(mesh, colors, angle):
    def radial_position(offset, height):
        radius = UPRIGHT_RADIUS + offset
        return (radius * math.cos(angle), radius * math.sin(angle), height)

    # The plate overlaps the upright and projects outward, away from the trunk.
    rotation = Matrix.Rotation(angle, 3, "Z")
    add_part(mesh, colors, make_box(
        0.094, 0.062, 0.008, radial_position(0.023, 0.004), rotation), STEEL)
    add_part(mesh, colors, make_cyl(
        0.014, 0.014, 0.003, 8, radial_position(0.050, 0.0094)), HARDWARE)
    add_part(mesh, colors, make_cyl(
        0.010, 0.009, 0.007, 6, radial_position(0.050, 0.0143)), HARDWARE)


def build(output, blockout, bolt_down=False, eased_edges=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    if blockout:
        band(mesh, colors, 0, math.tau, 0, HEIGHT, 24)
    else:
        for half in (0, math.pi):
            for bottom, top in ((0.11, 0.145), (0.925, HEIGHT)):
                band(mesh, colors, half + 0.035, half + math.pi - 0.035,
                     bottom, top, 12, eased_edges=eased_edges)

            for i in range(8):
                angle = half + (i + 0.5) * math.pi / 8
                bottom = 0 if i in (1, 6) else 0.12
                top = 0.95
                # Radial flats overlap both bands to suggest a welded panel.
                add_part(mesh, colors, make_box(
                    0.016, 0.024, top - bottom,
                    (UPRIGHT_RADIUS * math.cos(angle), UPRIGHT_RADIUS * math.sin(angle),
                     (top + bottom) / 2)), STEEL)
                if bolt_down and bottom == 0:
                    bolt_down_foot(mesh, colors, angle)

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
    parser.add_argument("--bolt-down", action="store_true", help="Add four mounting feet.")
    parser.add_argument("--eased-bands", action="store_true",
                        help="Add mounting feet and chamfer the outer band edges.")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and not args.output:
        parser.error("--blockout requires --output")
    if args.blockout and (args.bolt_down or args.eased_bands):
        parser.error("--blockout is incompatible with finished variants")
    suffix = ""
    if args.eased_bands:
        suffix = "-eased-bands"
    elif args.bolt_down:
        suffix = "-bolt-down-feet"
    output = args.output or (Path(__file__).resolve().parents[2] / "public/models"
                             / f"seoul-tree-guard-illustrative{suffix}.glb")
    build(output, args.blockout, args.bolt_down or args.eased_bands, args.eased_bands)
