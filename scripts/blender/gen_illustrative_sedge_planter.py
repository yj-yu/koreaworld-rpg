"""Generate an unplaced illustrative Seoul sidewalk planter. SPDX-License-Identifier: ISC.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_sedge_planter.py
Pass -- --folded-leaves to export the folded-blade variant.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box,
)

SOIL_HEIGHT = 0.362


def cast_basin(mesh, colors):
    # Each course specifies half-length, half-depth, height and corner chamfer.
    profile = (
        (0.602, 0.249, 0.045, 0.027),
        (0.624, 0.272, 0.068, 0.029),
        (0.670, 0.310, 0.431, 0.039),
        (0.659, 0.299, 0.448, 0.037),
        (0.573, 0.213, 0.448, 0.027),
        (0.561, 0.201, 0.432, 0.025),
        (0.551, 0.191, SOIL_HEIGHT, 0.023),
    )
    rings = []
    for x, y, z, bevel in profile:
        corners = ((-x + bevel, -y), (x - bevel, -y), (x, -y + bevel),
                   (x, y - bevel), (x - bevel, y), (-x + bevel, y),
                   (-x, y - bevel), (-x, -y + bevel))
        ring = [mesh.verts.new((px, py, z)) for px, py in corners]
        colors.update(dict.fromkeys(ring, (0.67, 0.63, 0.57)))
        rings.append(ring)

    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            next_i = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[next_i], upper[next_i], upper[i]))

    # Duplicate the rim's bottom edge so the soil has a sharp color boundary.
    soil = [mesh.verts.new(v.co) for v in rings[-1]]
    colors.update(dict.fromkeys(soil, (0.29, 0.22, 0.16)))
    mesh.faces.new(soil)


def sedge_tuft(mesh, colors, index, x, y, folded_leaves):
    for blade in range(9):
        angle = blade * math.tau / 9 + index * 0.68
        direction = Vector((math.cos(angle), math.sin(angle), 0))
        cross = Vector((-direction.y, direction.x, 0))
        root = Vector((x, y, SOIL_HEIGHT - 0.001)) + 0.014 * direction
        height = 0.23 + 0.035 * ((blade * 7 + index * 3) % 5)
        spread = 0.14 + 0.024 * ((blade + index) % 4)
        tint = 0.014 * ((blade + index * 2) % 5)
        sections = []
        for distance, lift, width, color in (
            (0, 0, 0.006, (0.22, 0.30, 0.12)),
            (spread * 0.32, height * 0.74, 0.013, (0.30 + tint, 0.41 + tint, 0.16)),
            (spread * 0.69, height, 0.008, (0.36 + tint, 0.48 + tint, 0.20)),
        ):
            center = root + distance * direction + Vector((0, 0, lift))
            edge = [mesh.verts.new(center + sign * width * cross) for sign in (-1, 1)]
            if folded_leaves:
                # Sink the midvein into the blade to give its two faces different normals.
                crease = center + 0.45 * width * (direction - Vector((0, 0, 1)))
                edge.insert(1, mesh.verts.new(crease))
            colors.update(dict.fromkeys(edge, color))
            sections.append(edge)
        for lower, upper in zip(sections, sections[1:]):
            for i in range(len(lower) - 1):
                mesh.faces.new((lower[i], lower[i + 1], upper[i + 1], upper[i]))
        tip = mesh.verts.new(root + spread * direction + Vector((0, 0, height - 0.022)))
        colors[tip] = (0.49 + tint, 0.55 + tint, 0.26)
        if folded_leaves:
            left, crease, right = sections[-1]
            mesh.faces.new((left, crease, tip))
            mesh.faces.new((crease, right, tip))
        else:
            mesh.faces.new((*sections[-1], tip))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folded-leaves", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    cast_basin(mesh, colors)
    add_part(mesh, colors, make_box(1.17, 0.46, 0.046, (0, 0, 0.023)),
             (0.42, 0.38, 0.34))
    for index, (x, y) in enumerate(((-0.39, 0.025), (-0.15, -0.04),
                                   (0.13, 0.045), (0.37, -0.025))):
        sedge_tuft(mesh, colors, index, x, y, args.folded_leaves)
    variant = "folded-leaves" if args.folded_leaves else "cast-rim"
    finalize_and_export(f"sedge-planter-illustrative-{variant}.glb", mesh, colors,
                        roughness=0.8, metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
