"""Generate a static, unplaced illustrative Seoul park court scoreboard.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_scoreboard.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "park-scoreboard-illustrative.glb"
FRAME = (0.23, 0.27, 0.27)
HARDWARE = (0.56, 0.59, 0.60)
PIVOT_Y = -0.052
PIVOT_Z = 1.257
ROTATE_TO_X = Matrix.Rotation(math.pi / 2, 3, "Y")


def hinge_loop(x):
    """Build a small wire loop with a clear bore about the horizontal shaft."""
    loop = bmesh.new()
    rings = []
    for step in range(8):
        angle = math.tau * step / 8
        ring = []
        for side in range(4):
            section_angle = math.tau * side / 4
            radius = 0.015 + 0.003 * math.cos(section_angle)
            ring.append(loop.verts.new((
                x + 0.003 * math.sin(section_angle),
                PIVOT_Y + radius * math.cos(angle),
                PIVOT_Z + radius * math.sin(angle),
            )))
        rings.append(ring)
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for side in range(4):
            following = (side + 1) % 4
            loop.faces.new((first[side], first[following], second[following], second[side]))
    bmesh.ops.recalc_face_normals(loop, faces=list(loop.faces))
    return loop


def zero_glyph(x):
    """Make a chamfered, single-sided zero for the front face of a card."""
    glyph = bmesh.new()

    def outline(half_width, half_height, corner):
        w, h, c = half_width, half_height, corner
        return [glyph.verts.new((x + dx, -0.0695, 1.101 + dz))
                for dx, dz in ((-w + c, -h), (w - c, -h), (w, -h + c), (w, h - c),
                               (w - c, h), (-w + c, h), (-w, h - c), (-w, -h + c))]

    outer = outline(0.049, 0.087, 0.014)
    inner = outline(0.027, 0.065, 0.008)
    for i in range(8):
        j = (i + 1) % 8
        glyph.faces.new((outer[i], outer[j], inner[j], inner[i]))
    return glyph


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, position, color=FRAME):
        add_part(mesh, colors, make_box(*size, position), color)

    box((0.29, 0.27, 0.014), (0, 0, 0.007))
    box((0.065, 0.065, 0.986), (0, 0, 0.506))
    box((0.64, 0.034, 0.35), (0, 0, 1.125))
    for x in (-0.105, 0.105):
        for y in (-0.095, 0.095):
            add_part(mesh, colors, make_cyl(0.012, 0.012, 0.010, 6, (x, y, 0.018)), HARDWARE)

    for x in (-0.292, 0, 0.292):
        box((0.025, 0.058, 0.024), (x, -0.031, PIVOT_Z))
    add_part(mesh, colors,
             make_cyl(0.006, 0.006, 0.60, 8, (0, PIVOT_Y, PIVOT_Z), ROTATE_TO_X),
             HARDWARE)

    for x, color in ((-0.151, (0.19, 0.37, 0.55)), (0.151, (0.64, 0.30, 0.22))):
        # The backing leaf peeks out under the face card and bridges to the backboard.
        box((0.265, 0.026, 0.229), (x, -0.029, 1.110), (0.32, 0.34, 0.33))
        box((0.255, 0.008, 0.241), (x, -0.065, 1.124), color)
        for offset in (-0.075, 0.075):
            add_part(mesh, colors, hinge_loop(x + offset), HARDWARE)
        add_part(mesh, colors, zero_glyph(x), (0.94, 0.93, 0.85))

    finalize_and_export(FILENAME, mesh, colors, roughness=0.72, metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
