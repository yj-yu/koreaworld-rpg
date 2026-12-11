"""Generate an unplaced, illustrative Seoul stair-side bicycle wheel channel.

Pass `-- --folded-lugs` to export the separate folded mounting lug variant.
Pass `-- --matte-liner` for folded lugs with a separate grip-tape finish.
Pass `-- --seated-washers` for the matte liner variant with lug washers.
"""
from argparse import ArgumentParser
from math import atan, hypot
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-bicycle-runnel-illustrative.glb"
FOLDED_LUGS_FILENAME = "seoul-bicycle-runnel-illustrative-folded-lugs.glb"
MATTE_LINER_FILENAME = "seoul-bicycle-runnel-illustrative-matte-liner.glb"
SEATED_WASHERS_FILENAME = "seoul-bicycle-runnel-illustrative-seated-washers.glb"
FLOOR = (0.44, 0.47, 0.48)
STEEL = (0.53, 0.56, 0.57)
RIM = (0.59, 0.62, 0.63)
LUG = (0.36, 0.39, 0.40)
FASTENER = (0.66, 0.68, 0.69)
GRIP_LINER = (0.20, 0.21, 0.21)
RISE_PER_METER = 0.5
FLOOR_HEIGHT = 0.006


def channel_section(lip_height, flare):
    """Closed profile in across-channel and vertical coordinates, in meters."""
    return (
        (-0.093, 0.000, STEEL),
        (0.093, 0.000, STEEL),
        (0.093, lip_height - 0.003, STEEL),
        (0.090, lip_height, RIM),
        (0.083 + flare, lip_height, RIM),
        (0.075 + flare, FLOOR_HEIGHT, FLOOR),
        (-0.075 - flare, FLOOR_HEIGHT, FLOOR),
        (-0.083 - flare, lip_height, RIM),
        (-0.090, lip_height, RIM),
        (-0.093, lip_height - 0.003, STEEL),
    )


def make_grip_liner():
    """A trimmed strip with tapered ends, buried slightly into the steel floor."""
    liner = bmesh.new()
    sections = []
    for x, half_width, height in (
        (0.055, 0.0375, 0.0003),
        (0.085, 0.0525, 0.001),
        (1.715, 0.0525, 0.001),
        (1.745, 0.0375, 0.0003),
    ):
        floor = x * RISE_PER_METER + FLOOR_HEIGHT
        top = floor + height * hypot(1, RISE_PER_METER)
        sections.append([
            liner.verts.new((x, -half_width, floor - 0.001)),
            liner.verts.new((x, half_width, floor - 0.001)),
            liner.verts.new((x, half_width, top)),
            liner.verts.new((x, -half_width, top)),
        ])

    for lower, upper in zip(sections, sections[1:]):
        # The steel hides the underside.
        for i in (1, 2, 3):
            j = (i + 1) % 4
            liner.faces.new((lower[i], lower[j], upper[j], upper[i]))
    liner.faces.new(list(reversed(sections[0])))
    liner.faces.new(sections[-1])
    return liner


def make_folded_lug(center, slope):
    lug = bmesh.new()
    # Keep the bolt seat flat and turn the outside edge down below it.
    right_edge = (
        (0.126, 0.004), (0.131, 0.003), (0.137, -0.002), (0.138, -0.010),
        (0.133, -0.010), (0.132, -0.004), (0.128, -0.003), (0.123, -0.004),
    )
    profile = right_edge + tuple((-y, z) for y, z in reversed(right_edge))
    front, back = [
        [lug.verts.new(center + slope @ Vector((x, y, z))) for y, z in profile]
        for x in (-0.030, 0.030)
    ]
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        lug.faces.new((front[i], back[i], back[j], front[j]))
    lug.faces.new(front)
    lug.faces.new(back[::-1])
    bmesh.ops.recalc_face_normals(lug, faces=list(lug.faces))
    return lug


def main(folded_lugs=False, matte_liner=False, seated_washers=False):
    matte_liner = matte_liner or seated_washers
    clear_scene()
    mesh, colors, sections = bmesh.new(), {}, []
    # X rises from the lower landing. Flare each low lip toward its landing.
    for x, lip_height, flare in (
        (0, 0.010, 0.005),
        (0.12, 0.035, 0),
        (1.68, 0.035, 0),
        (1.8, 0.010, 0.005),
    ):
        section = []
        for y, z, color in channel_section(lip_height, flare):
            vertex = mesh.verts.new((x, y, x * RISE_PER_METER + z))
            colors[vertex] = color
            section.append(vertex)
        sections.append(section)

    for lower, upper in zip(sections, sections[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(list(reversed(sections[0])))
    mesh.faces.new(sections[-1])

    slope = Matrix.Rotation(-atan(RISE_PER_METER), 3, 'Y')
    add_part(mesh, colors, make_grip_liner(), GRIP_LINER)

    # The plates straddle the underside, with the hex heads outside the lips.
    for x in (0.14, 1.66):
        center_z = x * RISE_PER_METER
        center = Vector((x, 0, center_z))
        if folded_lugs or matte_liner:
            lug = make_folded_lug(center, slope)
        else:
            lug = make_box(0.060, 0.276, 0.008, center, rot=slope)
        add_part(mesh, colors, lug, LUG)
        for y in (-0.117, 0.117):
            head_height = 0.006
            if seated_washers:
                # Seat the washer into the lug's 4 mm top face in slope-local space.
                washer_center = center + slope @ Vector((0, y, 0.005))
                washer = make_cyl(0.011, 0.0105, 0.003, 12, washer_center, rot=slope)
                add_part(mesh, colors, washer, STEEL)
                head_height += 0.0025
            head_center = center + slope @ Vector((0, y, head_height))
            add_part(mesh, colors, make_cyl(0.008, 0.007, 0.005, 6,
                                            head_center, rot=slope), FASTENER)

    filename = FOLDED_LUGS_FILENAME if folded_lugs else FILENAME
    finishes = ()
    if matte_liner:
        filename = SEATED_WASHERS_FILENAME if seated_washers else MATTE_LINER_FILENAME
        finishes = (("MatteGripTape", (GRIP_LINER,), 0.90, 0.0),)
    finalize_and_export(filename, mesh, colors, roughness=0.52, metallic=0.55,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--folded-lugs", action="store_true")
    variants.add_argument("--matte-liner", action="store_true")
    variants.add_argument("--seated-washers", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(args.folded_lugs, args.matte_liner, args.seated_washers)
