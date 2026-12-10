"""Generate an original, unplaced Seoul park sit-up bench and variants (ISC)."""
import argparse
import math
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "park-situp-bench-illustrative.glb"
SLEEVE_VARIANT = "park-situp-bench-illustrative-molded-foot-sleeves.glb"
PLUG_VARIANT = "park-situp-bench-illustrative-foot-bar-plugs.glb"
FRAME = (0.18, 0.37, 0.34)
SLATS = ((0.55, 0.37, 0.23), (0.51, 0.34, 0.21), (0.57, 0.39, 0.25))
STEEL = (0.61, 0.65, 0.65)
RUBBER = (0.20, 0.21, 0.20)
DECK_LENGTH = 1.42
DECK_ANGLE = math.radians(16)
DECK_ROTATION = Matrix.Rotation(DECK_ANGLE, 3, "X")
DECK_CENTER = Vector((0, 0, 0.47))


def deck_position(x, y, z):
    return DECK_CENTER + DECK_ROTATION @ Vector((x, y, z))


def make_foot_sleeve(center, foot_y, foot_z):
    """Turn a rubber profile with rounded shoulders and a recessed contact band."""
    # Close the profile through a bore that seats slightly into the steel bar.
    profile = (
        (-0.085, 0.017), (-0.085, 0.024), (-0.081, 0.029),
        (-0.075, 0.031), (-0.062, 0.031), (-0.054, 0.027),
        (0.054, 0.027), (0.062, 0.031), (0.075, 0.031),
        (0.081, 0.029), (0.085, 0.024), (0.085, 0.017),
    )
    sleeve = bmesh.new()
    sides = 12
    rings = [
        [sleeve.verts.new((center + x, foot_y + radius * math.cos(math.tau * i / sides),
                           foot_z + radius * math.sin(math.tau * i / sides)))
         for i in range(sides)]
        for x, radius in profile
    ]
    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for i in range(sides):
            j = (i + 1) % sides
            sleeve.faces.new((lower[i], lower[j], upper[j], upper[i]))
    bmesh.ops.recalc_face_normals(sleeve, faces=list(sleeve.faces))
    return sleeve


def build_bench(baseline, molded_sleeves=False, end_plugs=False):
    mesh, colors = bmesh.new(), {}

    def box(size, pos, color, rotation=None, bevel=0):
        part = make_box(*size, pos, rot=rotation)
        if bevel:
            bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel, segments=1)
        add_part(mesh, colors, part, color)

    for x in (-0.15, 0.15):
        box((0.05, 1.36, 0.058), deck_position(x, 0, -0.046),
            FRAME, DECK_ROTATION)

    for y in (-0.48, 0.53):
        beam = deck_position(0, y, -0.092)
        box((0.37, 0.08, 0.045), beam, FRAME, DECK_ROTATION)
        # Extend the upright into the crossmember so the joint stays closed.
        height = beam.z
        box((0.086, 0.086, height), (0, beam.y, height / 2), FRAME, bevel=0.006)
        box((0.22, 0.20, 0.018), (0, beam.y, 0.009), FRAME, bevel=0.004)

    # The high end is the foot end. The separate sleeves leave the center
    # joint and both ends of the crossbar visible.
    foot_y, foot_z = (0.58, 0.79)
    box((0.058, 0.06, foot_z - 0.57), (0, foot_y, (foot_z + 0.57) / 2), FRAME)
    across = Matrix.Rotation(math.pi / 2, 3, "Y")
    bar_length = 0.45 if end_plugs else 0.46
    add_part(mesh, colors, make_cyl(0.018, 0.018, bar_length, 12,
                                   (0, foot_y, foot_z), rot=across), STEEL)
    if end_plugs:
        # The taper begins 1 mm inside the bar and ends at the original tip.
        for side in (-1, 1):
            rotation = Matrix.Rotation(side * math.pi / 2, 3, "Y")
            add_part(mesh, colors, make_cyl(0.018, 0.015, 0.006, 12,
                                           (side * 0.227, foot_y, foot_z),
                                           rot=rotation), RUBBER)

    if baseline:
        box((0.42, DECK_LENGTH, 0.040), DECK_CENTER, SLATS[0], DECK_ROTATION)
    else:
        count, gap = 10, 0.012
        width = (DECK_LENGTH - (count - 1) * gap) / count
        for index in range(count):
            y = -DECK_LENGTH / 2 + width / 2 + index * (width + gap)
            box((0.42, width, 0.040), deck_position(0, y, 0),
                SLATS[index % len(SLATS)], DECK_ROTATION, bevel=0.004)
        for x in (-0.13, 0.13):
            if molded_sleeves:
                add_part(mesh, colors, make_foot_sleeve(x, foot_y, foot_z), RUBBER, smooth=True)
            else:
                add_part(mesh, colors, make_cyl(0.031, 0.031, 0.17, 12,
                                               (x, foot_y, foot_z), rot=across), RUBBER)

    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--baseline", type=Path, metavar="PATH")
    mode.add_argument("--molded-foot-sleeves", action="store_true")
    mode.add_argument("--foot-bar-plugs", action="store_true")
    parser.add_argument("--output", type=Path, metavar="PATH")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = build_bench(args.baseline is not None,
                               args.molded_foot_sleeves or args.foot_bar_plugs,
                               args.foot_bar_plugs)
    output = args.baseline or args.output
    filename = SLEEVE_VARIANT if args.molded_foot_sleeves else FILENAME
    if args.foot_bar_plugs:
        filename = PLUG_VARIANT
    finalize_and_export(str(output.resolve()) if output else filename, mesh, colors,
                        roughness=0.62, metallic=0.16, illustrative=True)


if __name__ == "__main__":
    main()
