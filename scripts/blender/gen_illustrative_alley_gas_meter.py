"""Generate an unplaced, illustrative Seoul alley gas meter in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_gas_meter.py
"""
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-alley-gas-meter-illustrative.glb"

CASTING = (0.63, 0.65, 0.64)
GASKET = (0.27, 0.30, 0.29)
PIPE_PAINT = (0.68, 0.51, 0.23)
UNION = (0.49, 0.49, 0.44)
BEZEL = (0.26, 0.28, 0.27)
REGISTER = (0.11, 0.13, 0.13)
DIGIT = (0.85, 0.86, 0.81)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, bevel=0):
        part = make_box(*size, center)
        if bevel:
            bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel,
                           segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    def cylinder(x, z, radius, depth, sides, color):
        part = make_cyl(radius, radius, depth, sides, (x, -0.064, z))
        add_part(mesh, colors, part, color)

    # Wall plane at Y=0. The register faces -Y (glTF +Z).
    for x in (-0.073, 0.073):
        box((0.037, 0.018, 0.116), (x, -0.009, -0.008), GASKET, 0.003)

    box((0.214, 0.053, 0.164), (0, -0.0415, 0), CASTING, 0.010)
    box((0.224, 0.006, 0.176), (0, -0.071, 0), GASKET, 0.002)
    box((0.217, 0.058, 0.167), (0, -0.101, 0), CASTING, 0.009)

    for x in (-0.065, 0.065):
        cylinder(x, 0.087, 0.024, 0.022, 12, CASTING)
        cylinder(x, 0.127, 0.014, 0.096, 12, PIPE_PAINT)
        cylinder(x, 0.112, 0.021, 0.018, 6, UNION)
        cylinder(x, 0.126, 0.017, 0.010, 12, UNION)

    # Four trim strips surround an opaque register face set 4.5 mm back.
    reading_z = 0.020
    box((0.125, 0.005, 0.030), (0, -0.132, reading_z), REGISTER)
    for edge in (-1, 1):
        box((0.131, 0.010, 0.006), (0, -0.134, reading_z + edge * 0.018), BEZEL, 0.001)
        box((0.008, 0.010, 0.030), (edge * 0.0615, -0.134, reading_z), BEZEL, 0.001)

    # Original segment geometry for a fictional reading.
    for center_x, segments in zip((-0.036, -0.012, 0.012, 0.036),
                                  ("abcdef", "bc", "abged", "abgcd")):
        for name, z in zip("agd", (0.009, 0, -0.009)):
            if name in segments:
                box((0.0068, 0.0008, 0.0015), (center_x, -0.1347, reading_z + z), DIGIT)
        for name, x, z in (("f", -0.004, 0.0045), ("b", 0.004, 0.0045),
                           ("e", -0.004, -0.0045), ("c", 0.004, -0.0045)):
            if name in segments:
                box((0.0015, 0.0008, 0.0065), (center_x + x, -0.1347, reading_z + z), DIGIT)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.55,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
