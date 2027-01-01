"""Generate a fictional, unplaced Seoul alley electric meter bank in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_electric_meter_bank.py
Append -- --drip-hood to export the separate unplaced folded-hood variant.
"""
import sys
from math import pi
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-alley-electric-meter-bank-illustrative.glb"
DRIP_HOOD_FILENAME = "seoul-alley-electric-meter-bank-illustrative-drip-hood.glb"

BACKPLATE = (0.45, 0.47, 0.44)
HOUSING = (0.22, 0.25, 0.25)
COVER = (0.61, 0.66, 0.68)
BEZEL = (0.27, 0.32, 0.33)
LCD = (0.59, 0.68, 0.48)
INK = (0.22, 0.29, 0.21)
FASTENER = (0.71, 0.72, 0.68)
DIGIT_SEGMENTS = {
    "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd",
    "4": "fgbc", "5": "afgcd", "7": "abc",
}


def folded_hood():
    """Extrude the sloped sheet and downturned lip as one closed profile."""
    profile = (
        (0, 0.170), (-0.117, 0.153), (-0.117, 0.135),
        (-0.114, 0.135), (-0.114, 0.150), (0, 0.167),
    )
    part = bmesh.new()
    left, right = ([part.verts.new((x, y, z)) for y, z in profile]
                   for x in (-0.270, 0.270))
    part.faces.new(left)
    part.faces.new(right[::-1])
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        part.faces.new((left[index], right[index], right[next_index], left[next_index]))
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    return part


def main(drip_hood=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, bevel=0):
        part = make_box(*size, center)
        if bevel:
            bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel,
                           segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    def ink_segment(x, z, width, height):
        part = bmesh.new()
        # Place the opaque segment just in front of the LCD, facing the viewer.
        verts = [part.verts.new((x + dx * width, -0.0845, z + dz * height))
                 for dx, dz in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5))]
        part.faces.new(verts)
        add_part(mesh, colors, part, INK)

    # Rear surface meets Blender Y=0. The faces point toward glTF +Z.
    box((0.53, 0.024, 0.34), (0, -0.012, 0), BACKPLATE, 0.006)
    if drip_hood:
        add_part(mesh, colors, folded_hood(), BACKPLATE)
    else:
        box((0.54, 0.101, 0.016), (0, -0.0505, 0.160), BACKPLATE, 0.004)

    for x, reading in zip((-0.167, 0, 0.167), ("214", "307", "152")):
        box((0.133, 0.044, 0.202), (x, -0.044, 0.014), HOUSING, 0.007)
        box((0.124, 0.020, 0.123), (x, -0.072, 0.049), COVER, 0.005)
        box((0.124, 0.018, 0.060), (x, -0.071, -0.051), COVER, 0.004)

        # The frame projects past the face of the opaque LCD insert.
        for edge in (-1, 1):
            box((0.089, 0.007, 0.005), (x, -0.085, 0.062 + edge * 0.017), BEZEL)
            box((0.005, 0.007, 0.029), (x + edge * 0.042, -0.085, 0.062), BEZEL)
        box((0.079, 0.002, 0.029), (x, -0.083, 0.062), LCD)

        for digit_x, digit in zip((-0.022, 0, 0.022), reading):
            segments = DIGIT_SEGMENTS[digit]
            for name, z in zip("agd", (0.008, 0, -0.008)):
                if name in segments:
                    ink_segment(x + digit_x, 0.062 + z, 0.008, 0.0015)
            for name, dx, dz in (("f", -0.005, 0.004), ("b", 0.005, 0.004),
                                 ("e", -0.005, -0.004), ("c", 0.005, -0.004)):
                if name in segments:
                    ink_segment(x + digit_x + dx, 0.062 + dz, 0.0015, 0.005)

        screw = make_cyl(0.004, 0.004, 0.003, 8, (x, -0.080, -0.055),
                         rot=Matrix.Rotation(pi / 2, 3, "X"))
        add_part(mesh, colors, screw, FASTENER)
        neck = make_cyl(0.011, 0.011, 0.056, 10, (x, -0.045, -0.108))
        add_part(mesh, colors, neck, HOUSING)

    filename = DRIP_HOOD_FILENAME if drip_hood else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.58,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(drip_hood="--drip-hood" in args)
