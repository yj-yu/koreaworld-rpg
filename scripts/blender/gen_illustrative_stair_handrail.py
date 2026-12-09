"""Generate one unplaced wall-mounted Seoul stair handrail in meters."""
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_cyl, make_strut,
)

FILENAME = "seoul-stair-handrail-illustrative.glb"
TUBE_RADIUS = 0.018
WALL_OFFSET = 0.090
SIDES = 12
STEEL = (0.57, 0.60, 0.62)
MOUNT = (0.42, 0.45, 0.46)


def return_path(end_x, height, side):
    """Quarter-circle turn from the landing grip, followed by a wall stub."""
    radius = 0.060
    arc = [
        (end_x + side * radius * sin(step * pi / 12),
         -WALL_OFFSET + radius * (1 - cos(step * pi / 12)), height)
        for step in range(7)
    ]
    return [*arc, (end_x + side * radius, 0, height)]


def rail_path():
    # X runs uphill. Blender Z=0 is the lower landing and Y=0 is the wall.
    lower = return_path(-0.32, 0.85, -1)
    upper = return_path(1.92, 1.81, 1)
    return [*reversed(lower), (0, -WALL_OFFSET, 0.85),
            (1.60, -WALL_OFFSET, 1.81), *upper]


def make_rail(points):
    mesh = bmesh.new()
    centers = [Vector(point) for point in points]
    directions = [(b - a).normalized() for a, b in zip(centers, centers[1:])]
    tangents = [directions[0],
                *((a + b).normalized() for a, b in zip(directions, directions[1:])),
                directions[-1]]

    rings = []
    for center, tangent in zip(centers, tangents):
        across = Vector((0, 0, 1)).cross(tangent).normalized()
        up = tangent.cross(across)
        rings.append([
            mesh.verts.new(center + TUBE_RADIUS * (
                across * cos(i * 2 * pi / SIDES) + up * sin(i * 2 * pi / SIDES)))
            for i in range(SIDES)
        ])

    for near, far in zip(rings, rings[1:]):
        for i in range(SIDES):
            j = (i + 1) % SIDES
            mesh.faces.new((near[i], near[j], far[j], far[i]))
    mesh.faces.new(list(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_rail(rail_path()), STEEL, smooth=True)

    wall_rotation = Matrix.Rotation(pi / 2, 3, "X")
    for x in (0.22, 0.80, 1.38):
        height = 0.85 + 0.60 * x
        plate = make_cyl(0.025, 0.023, 0.006, SIDES, (x, -0.003, height - 0.058),
                         rot=wall_rotation, cap_bot=False)
        arm = make_strut((x, -0.005, height - 0.058), (x, -WALL_OFFSET, height - 0.009),
                         0.008, segs=8)
        add_part(mesh, colors, plate, MOUNT)
        add_part(mesh, colors, arm, STEEL, smooth=True)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.39, metallic=0.66,
                        illustrative=True)


if __name__ == "__main__":
    main()
