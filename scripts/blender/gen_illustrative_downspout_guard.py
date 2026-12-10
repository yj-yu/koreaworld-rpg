"""Generate a folded-steel downspout guard for a fictional Seoul service alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_downspout_guard.py
Add `-- --eased-folds` to export the separate eased-fold variant.
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_cyl,
)

FILENAME = "seoul-downspout-guard-illustrative.glb"
EASED_FILENAME = "seoul-downspout-guard-illustrative-eased-folds.glb"
HEIGHT = 0.76
STEEL = (0.55, 0.58, 0.58)
FASTENER = (0.38, 0.40, 0.40)

# Blender +Y faces the wall, with the mounting plane at Y = 0.
# The paired profiles describe the two faces of a nominal 4 mm folded sheet.
WALL_FACE = (
    (-0.145, 0), (-0.092, 0), (-0.092, -0.116), (-0.073, -0.141),
    (0.073, -0.141), (0.092, -0.116), (0.092, 0), (0.145, 0),
)
STREET_FACE = (
    (-0.145, -0.004), (-0.096, -0.004), (-0.096, -0.118), (-0.075, -0.145),
    (0.075, -0.145), (0.096, -0.118), (0.096, -0.004), (0.145, -0.004),
)


def ease_folds(profile):
    points = [Vector(point) for point in profile]
    eased = [points[0]]
    for previous, corner, following in zip(points, points[1:], points[2:]):
        start = corner + 0.006 * (previous - corner).normalized()
        end = corner + 0.006 * (following - corner).normalized()
        # Sample a quadratic bend between the two flat faces.
        eased.extend((start, (start + 2 * corner + end) / 4, end))
    return eased + [points[-1]]


def make_shell(eased_folds=False):
    shell = bmesh.new()
    wall, street = WALL_FACE, STREET_FACE
    if eased_folds:
        wall, street = ease_folds(wall), ease_folds(street)
    profile = tuple(wall) + tuple(reversed(street))
    bottom = [shell.verts.new((x, y, 0)) for x, y in profile]
    top = [shell.verts.new((x, y, HEIGHT)) for x, y in profile]
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        shell.faces.new((bottom[i], bottom[j], top[j], top[i]))
    # Bridge only the sheet thickness. The pipe passage stays open at both ends.
    for ring in (bottom, top):
        for i in range(len(wall) - 1):
            shell.faces.new((ring[i], ring[i + 1], ring[-i - 2], ring[-i - 1]))
    bmesh.ops.recalc_face_normals(shell, faces=list(shell.faces))
    return shell


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    eased_folds = "--eased-folds" in args
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_shell(eased_folds), STEEL)
    bolt_rotation = Matrix.Rotation(math.pi / 2, 3, "X")
    for x in (-0.122, 0.122):
        for z in (0.075, HEIGHT - 0.075):
            head = make_cyl(0.010, 0.008, 0.006, 6, (x, -0.0065, z),
                            rot=bolt_rotation)
            add_part(mesh, colors, head, FASTENER)
    filename = EASED_FILENAME if eased_folds else FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.48, metallic=0.5,
                        illustrative=True)


if __name__ == "__main__":
    main()
