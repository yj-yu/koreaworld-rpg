"""Generate a folded-steel downspout guard for a fictional Seoul service alley.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_downspout_guard.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_cyl,
)

FILENAME = "seoul-downspout-guard-illustrative.glb"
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


def make_shell():
    shell = bmesh.new()
    profile = WALL_FACE + STREET_FACE[::-1]
    bottom = [shell.verts.new((x, y, 0)) for x, y in profile]
    top = [shell.verts.new((x, y, HEIGHT)) for x, y in profile]
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        shell.faces.new((bottom[i], bottom[j], top[j], top[i]))
    # Bridge only the sheet thickness. The pipe passage stays open at both ends.
    for ring in (bottom, top):
        for i in range(len(WALL_FACE) - 1):
            shell.faces.new((ring[i], ring[i + 1], ring[-i - 2], ring[-i - 1]))
    bmesh.ops.recalc_face_normals(shell, faces=list(shell.faces))
    return shell


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_shell(), STEEL)
    bolt_rotation = Matrix.Rotation(math.pi / 2, 3, "X")
    for x in (-0.122, 0.122):
        for z in (0.075, HEIGHT - 0.075):
            head = make_cyl(0.010, 0.008, 0.006, 6, (x, -0.0065, z),
                            rot=bolt_rotation)
            add_part(mesh, colors, head, FASTENER)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.48, metallic=0.5,
                        illustrative=True)


if __name__ == "__main__":
    main()
