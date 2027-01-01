"""Generate an illustrative, unplaced Seoul trailhead dust-off station.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_trail_dust_station.py
"""

import math
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
)

FILENAME = "seoul-trail-dust-station-illustrative.glb"
GREEN = (0.30, 0.43, 0.34)
DARK = (0.18, 0.22, 0.20)
RUBBER = (0.14, 0.15, 0.14)
ALLOY = (0.62, 0.65, 0.62)


def hose(center_x):
    """Sweep a tube down one leg, around the bend and up to the nozzle."""
    turn_z, bend_radius, front_y = 0.49, 0.098, -0.204
    profile = [(center_x - bend_radius, 0.87, math.pi)]
    for step in range(13):
        angle = math.pi + math.pi * step / 12
        profile.append((center_x + bend_radius * math.cos(angle),
                        turn_z + bend_radius * math.sin(angle), angle))
    profile.append((center_x + bend_radius, 0.845, 2 * math.pi))

    mesh = bmesh.new()
    rings = []
    sides = 8
    for x, z, angle in profile:
        ring = []
        for side in range(sides):
            phase = 2 * math.pi * side / sides
            radial = 0.010 * math.cos(phase)
            ring.append(mesh.verts.new((x + radial * math.cos(angle),
                                        front_y + 0.010 * math.sin(phase),
                                        z + radial * math.sin(angle))))
        rings.append(ring)
    mesh.faces.new(rings[0])
    for back, front in zip(rings, rings[1:]):
        for index in range(sides):
            next_index = (index + 1) % sides
            mesh.faces.new((back[index], back[next_index], front[next_index], front[index]))
    mesh.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    parts = (
        ((0.70, 0.32, 0.044), (0, 0, 0.022), DARK, 0.004),
        ((0.64, 0.28, 1.056), (0, 0, 0.565), GREEN, 0.012),
        ((0.68, 0.32, 0.058), (0, 0, 1.111), GREEN, 0.009),
        ((0.60, 0.016, 0.72), (0, -0.143, 0.665), (0.36, 0.47, 0.38), 0.004),
        ((0.46, 0.009, 0.118), (0, -0.143, 0.205), DARK, 0.003),
    )
    for dimensions, location, color, chamfer in parts:
        part = make_box(*dimensions, location)
        bmesh.ops.bevel(part, geom=list(part.edges), offset=chamfer,
                        segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    for row in range(5):
        add_part(mesh, colors, make_box(0.438, 0.013, 0.010,
                                       (0, -0.150, 0.165 + 0.020 * row)), GREEN)

    front_axis = Matrix.Rotation(math.pi / 2, 3, "X")
    for center_x in (-0.144, 0.144):
        add_part(mesh, colors, hose(center_x), RUBBER, smooth=True)
        supply_x, dock_x = center_x - 0.098, center_x + 0.098
        coupling = make_cyl(0.022, 0.022, 0.072, 10,
                            (supply_x, -0.179, 0.875), front_axis)
        add_part(mesh, colors, coupling, ALLOY)
        add_part(mesh, colors, make_box(0.055, 0.065, 0.052,
                                       (dock_x, -0.180, 0.918)), DARK)
        grip = make_cyl(0.014, 0.017, 0.095, 8, (dock_x, -0.204, 0.892))
        add_part(mesh, colors, grip, RUBBER)
        wand = make_cyl(0.008, 0.006, 0.071, 8, (dock_x, -0.204, 0.972))
        add_part(mesh, colors, wand, ALLOY)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.64, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
