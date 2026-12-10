"""Generate an illustrative, unplaced Seoul low-rise overflow scupper.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_roof_scupper.py
Add `-- --drip-lip` for the separate illustrative variant.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-roof-scupper-illustrative.glb"
DRIP_LIP_FILENAME = "seoul-roof-scupper-illustrative-drip-lip.glb"
SHEET = (0.52, 0.55, 0.56)
CUT_EDGE = (0.65, 0.68, 0.69)
LINER = (0.37, 0.40, 0.41)


def build_sleeve(profile):
    """Sweep a closed sheet-metal cross section around the open passage."""
    mesh, colors = bmesh.new(), {}
    rings = []
    for depth, half_width, bottom, top, color in profile:
        ring = [
            mesh.verts.new((x, -depth, z))
            for x, z in ((-half_width, bottom), (half_width, bottom),
                         (half_width, top), (-half_width, top))
        ]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    for first, second in zip(rings, rings[1:] + rings[:1]):
        for side in range(4):
            following = (side + 1) % 4
            mesh.faces.new((first[side], first[following], second[following], second[side]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--drip-lip", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    # Extend the lower fold only. The interior sill and opening stay at their
    # original elevation so the lip sits below the discharge path.
    lip_drop = 0.014 if args.drip_lip else 0.0
    # Depth 0 is the exterior wall plane. The front faces glTF +Z.
    # The sill falls 12 mm toward the outlet, where the rim folds outward.
    mesh, colors = build_sleeve((
        (-0.180, 0.109, 0.010, 0.111, SHEET),
        (-0.002, 0.109, 0.001, 0.111, SHEET),
        (-0.002, 0.141, -0.031, 0.143, SHEET),
        (0.002, 0.141, -0.031, 0.143, CUT_EDGE),
        (0.002, 0.109, 0.001, 0.111, SHEET),
        (0.057, 0.109, -0.003, 0.111, SHEET),
        (0.064, 0.112, -0.007 - lip_drop, 0.114, CUT_EDGE),
        (0.067, 0.109, -0.007 - lip_drop, 0.114, CUT_EDGE),
        (0.067, 0.106, 0.002, 0.107, SHEET),
        (0.058, 0.106, 0.003, 0.107, SHEET),
        (0.002, 0.106, 0.005, 0.107, LINER),
        (-0.180, 0.106, 0.014, 0.107, LINER),
    ))
    filename = DRIP_LIP_FILENAME if args.drip_lip else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.46, metallic=0.56,
                        illustrative=True)


if __name__ == "__main__":
    main()
