"""Generate an illustrative, unplaced Seoul market display table.

Blender coordinates are in meters, with the front at -Y.
Pass -- --output /absolute/path.glb --blockout for the comparison model.
Pass -- --plywood-edge to export the separate exposed-ply variant.
Pass -- --pivot-washers to export the exposed-ply variant with seated hardware.
Pass -- --molded-feet to export the seated-hardware variant with angled shoes.
Pass -- --satin-pivots to export the molded-feet variant with satin steel hardware.
"""

import argparse
from math import pi
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    OUT_DIR,
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
)

TOP_COLOR = (0.60, 0.46, 0.30)
BASE_FILENAME = "market-trestle-illustrative.glb"
PLYWOOD_FILENAME = "market-trestle-illustrative-plywood-edge.glb"
PIVOT_FILENAME = "market-trestle-illustrative-pivot-washers.glb"
FEET_FILENAME = "market-trestle-illustrative-molded-feet.glb"
SATIN_FILENAME = "market-trestle-illustrative-satin-pivots.glb"


def add_plywood_top(mesh, colors):
    face_veneer = (0.65, 0.50, 0.34)
    light_ply = (0.72, 0.57, 0.39)
    dark_ply = (0.53, 0.38, 0.24)
    rings = [(0.705, 0.004, TOP_COLOR), (0.709, 0, face_veneer)]
    # Seven plies share one closed shell. Short transitions between vertex
    # colors keep the edge bands legible without separate coplanar surfaces.
    plies = (face_veneer, dark_ply, light_ply, dark_ply, light_ply, dark_ply, face_veneer)
    for index, (lower, upper) in enumerate(zip(plies, plies[1:])):
        seam = 0.709 + (index + 1) * (0.027 / len(plies))
        rings.extend(((seam - 0.0003, 0, lower), (seam + 0.0003, 0, upper)))
    rings.extend(((0.736, 0, face_veneer), (0.740, 0.004, TOP_COLOR)))

    sections = []
    for z, inset, color in rings:
        x, y = 0.45 - inset, 0.25 - inset
        clip = 0.004
        outline = (
            (-x + clip, -y), (x - clip, -y), (x, -y + clip), (x, y - clip),
            (x - clip, y), (-x + clip, y), (-x, y - clip), (-x, -y + clip),
        )
        section = [mesh.verts.new((px, py, z)) for px, py in outline]
        colors.update(dict.fromkeys(section, color))
        sections.append(section)

    mesh.faces.new(sections[0][::-1])
    for lower, upper in zip(sections, sections[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(sections[-1])


def square_tube(start, end):
    lower, upper = Vector(start), Vector(end)
    span = upper - lower
    rotation = Vector((0, 0, 1)).rotation_difference(span.normalized())
    return make_box(0.025, 0.025, span.length, (lower + upper) / 2, rotation.to_matrix())


def add_molded_shoe(mesh, colors, lower, upper, rubber):
    """Follow the angled tube while keeping a horizontal contact patch."""
    x, y, z = lower
    rise = upper[2] - z
    run = upper[1] - y
    sections = []
    for height, width, depth, color in (
        (0.000, 0.017, 0.020, rubber),
        (0.004, 0.019, 0.022, (0.18, 0.19, 0.18)),
        (0.012, 0.019, 0.022, rubber),
        (0.043, 0.016, 0.018, rubber),
        (0.046, 0.015, 0.017, (0.17, 0.18, 0.17)),
    ):
        center_y = y + run * (height - z) / rise
        clip = 0.003
        outline = (
            (-width + clip, -depth), (width - clip, -depth),
            (width, -depth + clip), (width, depth - clip),
            (width - clip, depth), (-width + clip, depth),
            (-width, depth - clip), (-width, -depth + clip),
        )
        section = [mesh.verts.new((x + dx, center_y + dy, height)) for dx, dy in outline]
        colors.update(dict.fromkeys(section, color))
        sections.append(section)

    mesh.faces.new(sections[0][::-1])
    for bottom, top in zip(sections, sections[1:]):
        for index in range(len(bottom)):
            following = (index + 1) % len(bottom)
            mesh.faces.new((bottom[index], bottom[following], top[following], top[index]))
    mesh.faces.new(sections[-1])


def generate(output, blockout, plywood_edge=False, pivot_washers=False,
             molded_feet=False, satin_pivots=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    painted_steel = (0.24, 0.34, 0.31)
    rubber = (0.13, 0.15, 0.14)
    hardware = (0.45, 0.49, 0.47)
    washer = (0.35, 0.38, 0.37)

    if plywood_edge or pivot_washers:
        add_plywood_top(mesh, colors)
    else:
        top = make_box(0.90, 0.50, 0.035, (0, 0, 0.7225))
        if not blockout:
            bmesh.ops.bevel(top, geom=list(top.edges), offset=0.004, segments=1, affect="EDGES")
        add_part(mesh, colors, top, TOP_COLOR)

    if blockout:
        for x in (-0.30, 0.30):
            add_part(mesh, colors, make_box(0.10, 0.44, 0.706, (x, 0, 0.353)), painted_steel)
    else:
        pin_rotation = Matrix.Rotation(pi / 2, 3, "Y")
        base_y, top_y = 0.205, 0.188
        base_z, top_z = 0.018, 0.684
        # The leg centerlines cross at Y=0 in side elevation.
        pivot_z = base_z + (top_z - base_z) * base_y / (base_y + top_y)
        for side in (-1, 1):
            # Offset the crossing tubes laterally so the pivot has room to turn.
            for slope in (-1, 1):
                x = side * (0.30 + 0.014 * slope)
                lower = (x, slope * base_y, base_z)
                upper = (x, -slope * top_y, top_z)
                add_part(mesh, colors, square_tube(lower, upper), painted_steel)
                if molded_feet:
                    add_molded_shoe(mesh, colors, lower, upper, rubber)
                else:
                    add_part(mesh, colors,
                             make_box(0.032, 0.039, 0.043, (x, slope * 0.205, 0.0215)), rubber)

            if pivot_washers:
                center_x = side * 0.30
                add_part(mesh, colors,
                         make_cyl(0.0085, 0.0085, 0.064, 10, (center_x, 0, pivot_z),
                                  pin_rotation), hardware)
                # Each disc spans the tube face at X = center_x ± 26.5 mm.
                # The pin hides the solid center of the washer proxy.
                for offset in (-0.027, 0.027):
                    add_part(mesh, colors,
                             make_cyl(0.0125, 0.0125, 0.003, 10,
                                      (center_x + offset, 0, pivot_z), pin_rotation),
                             washer)
            else:
                add_part(mesh, colors,
                         make_cyl(0.011, 0.011, 0.059, 10, (side * 0.30, 0.0085, 0.351),
                                  pin_rotation), hardware)

        # Upper rails meet the underside of the top. Lower ties connect each
        # pair of legs into a rigid frame.
        for slope in (-1, 1):
            width = 2 * (0.30 + 0.014 * slope)
            add_part(mesh, colors,
                     make_box(width, 0.030, 0.026, (0, -slope * 0.186, 0.695)), painted_steel)
            add_part(mesh, colors,
                     make_box(width, 0.025, 0.025, (0, slope * 0.154, 0.104)), painted_steel)

    finishes = (("SatinPivotSteel", (hardware, washer), 0.36, 0.82),) if satin_pivots else ()
    finalize_and_export(str(output), mesh, colors, roughness=0.66,
                        metallic=0.05, illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--blockout", action="store_true")
    mode.add_argument("--plywood-edge", action="store_true")
    mode.add_argument("--pivot-washers", action="store_true")
    mode.add_argument("--molded-feet", action="store_true")
    mode.add_argument("--satin-pivots", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    baseline = (Path(OUT_DIR) / BASE_FILENAME).resolve()
    variant = (Path(OUT_DIR) / PLYWOOD_FILENAME).resolve()
    pivot_variant = (Path(OUT_DIR) / PIVOT_FILENAME).resolve()
    feet_variant = (Path(OUT_DIR) / FEET_FILENAME).resolve()
    satin_variant = (Path(OUT_DIR) / SATIN_FILENAME).resolve()
    default_output = baseline
    if args.plywood_edge:
        default_output = variant
    if args.pivot_washers:
        default_output = pivot_variant
    if args.molded_feet:
        default_output = feet_variant
    if args.satin_pivots:
        default_output = satin_variant
    output = args.output.resolve() if args.output else default_output
    if output in (baseline, variant, pivot_variant, feet_variant, satin_variant) and (
        args.blockout or output != default_output
    ):
        parser.error("This mode requires a separate --output")
    molded_feet = args.molded_feet or args.satin_pivots
    generate(output, args.blockout, args.plywood_edge,
             args.pivot_washers or molded_feet, molded_feet, args.satin_pivots)
