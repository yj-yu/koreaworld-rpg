"""Generate an unplaced Seoul street postbox with recessed mail slots.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_postbox.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_quad_xz,
)
from gen_seoul_r13_props import make_vault_cap

FILENAME = "seoul-postbox-illustrative-recessed.glb"
RED = (0.74, 0.11, 0.11)
EDGE = (0.53, 0.08, 0.09)
RETURN = (0.31, 0.055, 0.06)
INTERIOR = (0.075, 0.045, 0.048)
STEEL = (0.16, 0.18, 0.20)
FLAP = (0.61, 0.64, 0.65)
FRONT = -0.195
BACK = -0.110
SLOT_LOW, SLOT_HIGH = 0.958, 1.023
SLOTS = ((-0.189, -0.035), (0.035, 0.189))


def slot_pocket(left, right):
    """Build the four inward-facing returns of one slot."""
    mesh = bmesh.new()
    outer = [(left, FRONT, SLOT_LOW), (right, FRONT, SLOT_LOW),
             (right, FRONT, SLOT_HIGH), (left, FRONT, SLOT_HIGH)]
    inner = [(x, BACK, z) for x, _, z in outer]
    rim = [mesh.verts.new(point) for point in outer]
    back = [mesh.verts.new(point) for point in inner]
    for i in range(4):
        j = (i + 1) % 4
        mesh.faces.new((rim[i], rim[j], back[j], back[i]))
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    add_part(mesh, colors, make_cyl(.145, .135, .32, 8, (0, 0, -.14)),
             (.46, .46, .45), smooth=True)
    add_part(mesh, colors, make_cyl(.155, .145, .042, 8, (0, 0, .036)), STEEL, smooth=True)
    add_part(mesh, colors, make_cyl(.072, .068, .43, 8, (0, 0, .26)), STEEL, smooth=True)
    add_part(mesh, colors, make_box(.47, .41, .042, (0, 0, .491)), EDGE)

    # The body has an open front. Its face is partitioned around both slot mouths.
    turn = Matrix.Rotation(math.pi, 3, "Z")
    add_part(mesh, colors, make_box(.45, .39, .64, (0, 0, .832), rot=turn, omit="r"), RED)
    for lo, hi, z0, z1 in (
        (-.225, .225, .512, SLOT_LOW),
        (-.225, .225, SLOT_HIGH, 1.152),
        (-.225, SLOTS[0][0], SLOT_LOW, SLOT_HIGH),
        (SLOTS[0][1], SLOTS[1][0], SLOT_LOW, SLOT_HIGH),
        (SLOTS[1][1], .225, SLOT_LOW, SLOT_HIGH),
    ):
        add_part(mesh, colors, make_quad_xz(lo, hi, z0, z1, FRONT, -1), RED)

    hood_tilt = Matrix.Rotation(math.radians(-22), 3, "X")
    for left, right in SLOTS:
        center = (left + right) / 2
        add_part(mesh, colors, slot_pocket(left, right), RETURN)
        add_part(mesh, colors, make_quad_xz(left, right, SLOT_LOW, SLOT_HIGH, BACK, -1), INTERIOR)
        add_part(mesh, colors, make_box(.190, .068, .024, (center, -.224, 1.052),
                                       rot=hood_tilt), RED)
        # A shallow flap near the ceiling leaves the lower half visually open.
        add_part(mesh, colors, make_box(.142, .014, .024, (center, -.137, 1.007),
                                       rot=hood_tilt), FLAP)

    add_part(mesh, colors, make_box(.48, .44, .028, (0, 0, 1.148)), EDGE)
    add_part(mesh, colors, make_vault_cap(.24, .22, 1.158, .122), RED, smooth=True)

    # Blank collection card uses original geometry and no postal branding.
    add_part(mesh, colors, make_box(.224, .014, .113, (0, -.198, .655)), EDGE)
    add_part(mesh, colors, make_quad_xz(-.101, .101, .609, .701, -.206, -1),
             (.83, .81, .75))

    finalize_and_export(FILENAME, mesh, colors, roughness=.43, metallic=.22,
                        illustrative=True)


if __name__ == "__main__":
    main()
