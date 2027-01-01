"""Generate an illustrative, unplaced Seoul low-rise overflow scupper.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_roof_scupper.py
Add `-- --drip-lip` for the separate illustrative variant.
Add `-- --rounded-flange` for the drip lip with eased flange corners.
Add `-- --pinned-flange` for the rounded flange with visible faceplate pins.
"""
import argparse
from math import cos, pi, sin
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-roof-scupper-illustrative.glb"
DRIP_LIP_FILENAME = "seoul-roof-scupper-illustrative-drip-lip.glb"
ROUNDED_FLANGE_FILENAME = "seoul-roof-scupper-illustrative-rounded-flange.glb"
PINNED_FLANGE_FILENAME = "seoul-roof-scupper-illustrative-pinned-flange.glb"
FLANGE_CORNER_RADIUS = 0.012
FLANGE_HALF_WIDTH = 0.141
SHEET = (0.52, 0.55, 0.56)
CUT_EDGE = (0.65, 0.68, 0.69)
LINER = (0.37, 0.40, 0.41)
PIN_HEAD = (0.43, 0.46, 0.47)
FLANGE_FACE_DEPTH = 0.002


def corner_points(x, z, corner, radius):
    if not radius:
        return [(x, z)]
    x_center = x - (radius if x > 0 else -radius)
    z_center = z + (radius if corner < 2 else -radius)
    start = pi + corner * pi / 2
    return [
        (x_center + radius * cos(start + step * pi / 6),
         z_center + radius * sin(start + step * pi / 6))
        for step in range(4)
    ]


def build_sleeve(profile, flange_radius=0.0):
    """Sweep a closed sheet-metal cross section around the open passage."""
    mesh, colors = bmesh.new(), {}
    rings = []
    for depth, half_width, bottom, top, color in profile:
        radius = flange_radius if half_width == FLANGE_HALF_WIDTH else 0.0
        corners = ((-half_width, bottom), (half_width, bottom),
                   (half_width, top), (-half_width, top))
        ring = []
        for corner, (x, z) in enumerate(corners):
            vertices = [
                mesh.verts.new((px, -depth, pz))
                for px, pz in corner_points(x, z, corner, radius)
            ]
            colors.update(dict.fromkeys(vertices, color))
            ring.append(vertices)
        rings.append(ring)

    for first, second in zip(rings, rings[1:] + rings[:1]):
        for side in range(4):
            following = (side + 1) % 4
            a, b = first[side], second[side]
            mesh.faces.new((a[-1], first[following][0], second[following][0], b[-1]))
            # Join each rounded flange corner to the adjacent sleeve corner.
            for step in range(max(len(a), len(b)) - 1):
                face = (a[step], a[step + 1]) if len(a) > 1 else (a[0],)
                face += (b[step + 1], b[step]) if len(b) > 1 else (b[0],)
                mesh.faces.new(face)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--drip-lip", action="store_true")
    variants.add_argument("--rounded-flange", action="store_true")
    variants.add_argument("--pinned-flange", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    # Extend the lower fold only. The interior sill and opening stay at their
    # original elevation so the lip sits below the discharge path.
    rounded_flange = args.rounded_flange or args.pinned_flange
    lip_drop = 0.014 if args.drip_lip or rounded_flange else 0.0
    # Depth 0 is the exterior wall plane. The front faces glTF +Z.
    # The sill falls 12 mm toward the outlet, where the rim folds outward.
    mesh, colors = build_sleeve((
        (-0.180, 0.109, 0.010, 0.111, SHEET),
        (-0.002, 0.109, 0.001, 0.111, SHEET),
        (-0.002, FLANGE_HALF_WIDTH, -0.031, 0.143, SHEET),
        (FLANGE_FACE_DEPTH, FLANGE_HALF_WIDTH, -0.031, 0.143, CUT_EDGE),
        (FLANGE_FACE_DEPTH, 0.109, 0.001, 0.111, SHEET),
        (0.057, 0.109, -0.003, 0.111, SHEET),
        (0.064, 0.112, -0.007 - lip_drop, 0.114, CUT_EDGE),
        (0.067, 0.109, -0.007 - lip_drop, 0.114, CUT_EDGE),
        (0.067, 0.106, 0.002, 0.107, SHEET),
        (0.058, 0.106, 0.003, 0.107, SHEET),
        (0.002, 0.106, 0.005, 0.107, LINER),
        (-0.180, 0.106, 0.014, 0.107, LINER),
    ), flange_radius=FLANGE_CORNER_RADIUS if rounded_flange else 0.0)
    filename = DRIP_LIP_FILENAME if args.drip_lip else FILENAME
    if rounded_flange:
        filename = ROUNDED_FLANGE_FILENAME
    if args.pinned_flange:
        # The pin bases seat 1 mm into the flange. Only the 3 mm heads
        # project from the face, leaving the sleeve and drip lip clear.
        outward = Matrix.Rotation(pi / 2, 3, "X")
        for x in (-0.124, 0.124):
            for z in (-0.014, 0.126):
                head = make_cyl(0.006, 0.0045, 0.004, 8,
                                (x, -(FLANGE_FACE_DEPTH + 0.001), z), rot=outward)
                add_part(mesh, colors, head, PIN_HEAD)
        filename = PINNED_FLANGE_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.46, metallic=0.56,
                        illustrative=True)


if __name__ == "__main__":
    main()
