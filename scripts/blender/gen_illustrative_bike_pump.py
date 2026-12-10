"""Generate illustrative Seoul bicycle pumps.

Pass -- --illustrative-rounded-hose for the unplaced rounded-hose variant.
"""

from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

FILENAME = "seoul-bike-pump-illustrative.glb"
COAT = (0.18, 0.40, 0.39)
DARK = (0.15, 0.17, 0.18)
STEEL = (0.60, 0.63, 0.64)
HOSE_Y = -0.042
# In profile, the hose drops from the lower fitting and returns to its dock.
HOSE_PROFILE = (
    (-0.078, 0.272), (-0.105, 0.253), (-0.124, 0.221),
    (-0.152, 0.192), (-0.185, 0.191), (-0.212, 0.215),
    (-0.224, 0.253), (-0.225, 0.332), (-0.218, 0.437),
    (-0.202, 0.549), (-0.176, 0.631), (-0.146, 0.681),
    (-0.119, 0.703), (-0.092, 0.708),
)


def make_hose(*, rounded=False):
    mesh = bmesh.new()
    centers = [Vector((x, HOSE_Y, z)) for x, z in HOSE_PROFILE]
    if rounded:
        # Sample the midpoint of a Catmull–Rom span between each pair of
        # rings. Keep the end rings at their original fittings.
        controls = [2 * centers[0] - centers[1], *centers,
                    2 * centers[-1] - centers[-2]]
        refined = []
        for before, start, end, after in zip(controls, controls[1:], controls[2:], controls[3:]):
            midpoint = (start + end) / 2 + (start - before + end - after) / 16
            refined.extend((start, midpoint))
        centers = [*refined, centers[-1]]
    sides = 8
    radius = 0.009
    rings = []
    for i, center in enumerate(centers):
        tangent = centers[min(i + 1, len(centers) - 1)] - centers[max(i - 1, 0)]
        if rounded and i == 0:
            tangent = centers[2] - center
        elif rounded and i == len(centers) - 1:
            tangent = center - centers[-3]
        normal = Vector((-tangent.z, 0, tangent.x)).normalized()
        ring = []
        for side in range(sides):
            angle = tau * side / sides
            offset = radius * (normal * cos(angle) + Vector((0, sin(angle), 0)))
            ring.append(mesh.verts.new(center + offset))
        rings.append(ring)
    mesh.faces.new(rings[0])
    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def make_grip(side):
    """Molded sleeve with a rounded outer end and a raised inner flange."""
    mesh = bmesh.new()
    sides = 12
    profile = (
        (0.035, 0.016), (0.039, 0.019), (0.046, 0.019),
        (0.053, 0.0165), (0.138, 0.0165), (0.146, 0.015),
        (0.150, 0.011),
    )
    rings = [
        [mesh.verts.new((side * x, radius * cos(tau * i / sides),
                         1.022 + radius * sin(tau * i / sides)))
         for i in range(sides)]
        for x, radius in profile
    ]
    mesh.faces.new(rings[0])
    for inner, outer in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            mesh.faces.new((inner[i], inner[j], outer[j], outer[i]))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    rounded_hose = "--illustrative-rounded-hose" in args
    molded_grips = rounded_hose or "--illustrative-molded-grips" in args
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_box(0.24, 0.20, 0.022, (0, 0, 0.011)), (0.24, 0.27, 0.28))
    for x in (-0.087, 0.087):
        for y in (-0.071, 0.071):
            add_part(mesh, colors, make_cyl(0.012, 0.012, 0.010, 6, (x, y, 0.024)), STEEL)
    add_part(mesh, colors, make_cyl(0.072, 0.058, 0.09, 16, (0, 0, 0.063)), DARK)
    add_part(mesh, colors, make_cyl(0.055, 0.055, 0.84, 16, (0, 0, 0.52)), COAT)
    add_part(mesh, colors, make_cyl(0.060, 0.053, 0.036, 16, (0, 0, 0.945)), DARK)
    add_part(mesh, colors, make_cyl(0.013, 0.013, 0.066, 12, (0, 0, 0.981)), STEEL)
    add_part(mesh, colors, make_strut((-0.137, 0, 1.022), (0.137, 0, 1.022),
                                     0.012, segs=12, cap=True), STEEL)
    for side in (-1, 1):
        if molded_grips:
            add_part(mesh, colors, make_grip(side), DARK, smooth=True)
        else:
            add_part(mesh, colors, make_strut((side * 0.035, 0, 1.022), (side * 0.15, 0, 1.022),
                                             0.019, segs=12, cap=True), DARK)

    add_part(mesh, colors, make_box(0.044, 0.027, 0.045, (-0.047, HOSE_Y, 0.285)), DARK)
    add_part(mesh, colors, make_strut((-0.052, HOSE_Y, 0.292), (-0.087, HOSE_Y, 0.265),
                                     0.014, segs=8, cap=True), STEEL)
    add_part(mesh, colors, make_hose(rounded=rounded_hose), DARK, smooth=True)
    add_part(mesh, colors, make_box(0.060, 0.030, 0.046, (-0.054, HOSE_Y, 0.723)), COAT)
    add_part(mesh, colors, make_strut((-0.103, HOSE_Y, 0.706), (-0.074, HOSE_Y, 0.714),
                                     0.013, segs=8, cap=True), STEEL)
    add_part(mesh, colors, make_box(0.024, 0.017, 0.009, (-0.084, HOSE_Y, 0.731)), DARK)

    filename = "seoul-bike-pump-illustrative-molded-grips.glb" if molded_grips else FILENAME
    if rounded_hose:
        filename = "seoul-bike-pump-illustrative-rounded-hose.glb"
    finalize_and_export(filename, mesh, colors, roughness=0.55, metallic=0.20,
                        illustrative=True)


if __name__ == "__main__":
    main()
