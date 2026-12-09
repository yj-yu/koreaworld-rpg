"""Generate an original, unplaced market storefront shutter. Front is glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_market_shutter.py
"""

import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl


def horizontal_extrusion(width, profile):
    """Extrude a closed (Blender Y, Z) section across the storefront."""
    part = bmesh.new()
    left = [part.verts.new((-width / 2, y, z)) for y, z in profile]
    right = [part.verts.new((width / 2, y, z)) for y, z in profile]
    part.faces.new(left)
    part.faces.new(right)
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        part.faces.new((left[index], right[index], right[following], left[following]))
    bmesh.ops.recalc_face_normals(part, faces=part.faces)
    return part


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    curtain = (0.49, 0.53, 0.50)
    frame = (0.32, 0.38, 0.34)
    hardware = (0.38, 0.42, 0.39)
    rubber = (0.18, 0.20, 0.19)

    # A continuous curtain has recessed joints and catches grazing light.
    # Both curtain ends run behind the guide lips.
    slat_count, pitch, sill = 36, 0.0585, 0.054
    section = [(-0.073, sill)]
    for index in range(slat_count):
        bottom = sill + pitch * index
        section.extend((y, bottom + z) for y, z in (
            (-0.101, 0.008), (-0.103, 0.044), (-0.093, 0.053), (-0.073, pitch),
        ))
    top = sill + slat_count * pitch
    section.extend(((-0.056, top), (-0.056, sill)))
    add_part(mesh, colors, horizontal_extrusion(2.43, section), curtain)

    # The folded hood covers the upper end of the curtain.
    hood = [(0, 2.15), (-0.185, 2.15), (-0.24, 2.208),
            (-0.24, 2.402), (-0.183, 2.46), (0, 2.46)]
    add_part(mesh, colors, horizontal_extrusion(2.56, hood), frame)

    head_axis = Matrix.Rotation(math.pi / 2, 3, "X")
    for x in (-1.212, 1.212):
        add_part(mesh, colors, make_box(0.086, 0.115, 2.16, (x, -0.0575, 1.08)), frame)
        add_part(mesh, colors, make_box(0.022, 0.028, 2.13,
                                       (x * 0.975, -0.110, 1.067)), hardware)
        for z in (0.22, 1.13, 2.02):
            head = make_cyl(0.009, 0.009, 0.005, 6, (x, -0.115, z), head_axis)
            add_part(mesh, colors, head, hardware)

    add_part(mesh, colors, make_box(2.34, 0.078, 0.056, (0, -0.079, 0.037)), frame)
    add_part(mesh, colors, make_box(2.33, 0.046, 0.012, (0, -0.082, 0.006)), rubber)
    for x in (-0.19, 0.19):
        for offset in (-0.044, 0.044):
            foot = make_box(0.016, 0.049, 0.021, (x + offset, -0.139, 0.043))
            add_part(mesh, colors, foot, rubber)
        grip = make_box(0.102, 0.017, 0.016, (x, -0.160, 0.043))
        add_part(mesh, colors, grip, rubber)

    finalize_and_export("seoul-market-shutter-illustrative.glb", mesh, colors,
                        roughness=0.52, metallic=0.40, illustrative=True)


if __name__ == "__main__":
    main()
