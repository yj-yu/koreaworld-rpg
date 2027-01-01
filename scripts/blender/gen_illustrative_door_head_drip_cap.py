"""Export an original, unplaced Seoul alley door-head drip cap.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_door_head_drip_cap.py
Append -- /tmp/drip-cap-baseline.glb --blockout for the plain slab comparison.
"""
import argparse
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-door-head-drip-cap-illustrative.glb"
WIDTH = 1.060
COATED_SHEET = (0.40, 0.43, 0.44)

# Cross section in (distance from wall, height above the lowest fold), in meters.
# Start at the top of the rear wall leg and follow the outside of the folds.
FOLDED_PROFILE = (
    (0, 0.090), (0, 0.033), (0.118, 0.020),
    (0.118, 0.006), (0.130, 0), (0.131, 0.002),
    (0.120, 0.0075), (0.120, 0.022), (0.002, 0.035), (0.002, 0.090),
)
SLAB_PROFILE = ((0, 0.018), (0, 0.024), (0.131, 0.024), (0.131, 0.018))


def generate(output, blockout):
    clear_scene()
    mesh = bmesh.new()
    profile = SLAB_PROFILE if blockout else FOLDED_PROFILE
    # Blender -Y projects away from the wall and exports to glTF +Z.
    left, right = [
        [mesh.verts.new((x, -depth, height)) for depth, height in profile]
        for x in (-WIDTH / 2, WIDTH / 2)
    ]
    mesh.faces.new(left)
    mesh.faces.new(reversed(right))
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        mesh.faces.new((left[following], left[index], right[index], right[following]))

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    mesh.normal_update()
    if (not all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
            or any(face.calc_area() <= 0 for face in mesh.faces)
            or mesh.calc_volume(signed=True) <= 0):
        raise ValueError("Drip cap must be a closed, outward-wound mesh")

    colors = dict.fromkeys(mesh.verts, COATED_SHEET)
    finalize_and_export(str(output.resolve()), mesh, colors, roughness=0.43,
                        metallic=0.38, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path, nargs="?")
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires an explicit output path")
    generate(args.output or Path(__file__).resolve().parents[2] / "public/models" / FILENAME,
             args.blockout)
