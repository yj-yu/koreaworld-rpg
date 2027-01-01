"""Generate an unplaced Seoul stair handrail or one of its variants."""
import argparse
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
COLLAR_FILENAME = "seoul-stair-handrail-illustrative-wall-collars.glb"
ROUNDED_FILENAME = "seoul-stair-handrail-illustrative-rounded-transitions.glb"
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


def rail_path(rounded_transitions=False):
    # X runs uphill. Blender Z=0 is the lower landing and Y=0 is the wall.
    blend = 0.08 if rounded_transitions else 0.0
    lower = return_path(-0.32 - blend, 0.85, -1)
    upper = return_path(1.92 + blend, 1.81, 1)
    corners = [(0, -WALL_OFFSET, 0.85), (1.60, -WALL_OFFSET, 1.81)]
    if rounded_transitions:
        # Each quadratic is tangent to both adjoining centerline segments.
        # Extend the ends by the blend setback to retain 320 mm of level grip.
        bends = []
        for index, (x, y, height) in enumerate(corners):
            for step in range(7):
                t = step / 6
                rise = t**2 if index == 0 else -(1 - t)**2
                bends.append((x + blend * (2 * t - 1), y, height + 0.60 * blend * rise))
        corners = bends
    return [*reversed(lower), *corners, *upper]


def make_rail(points, *, wall_collars=False):
    mesh = bmesh.new()
    centers = [Vector(point) for point in points]
    radii = [TUBE_RADIUS] * len(centers)
    if wall_collars:
        # From the wall face toward the grip, in meters.
        profile = ((0.0, 0.031), (-0.005, 0.031), (-0.011, TUBE_RADIUS))
        lower, upper = centers[0], centers[-1]
        centers = (
            [Vector((lower.x, y, lower.z)) for y, _ in profile]
            + centers[1:-1]
            + [Vector((upper.x, y, upper.z)) for y, _ in reversed(profile)]
        )
        radii = [radius for _, radius in profile] + radii[1:-1] + [
            radius for _, radius in reversed(profile)
        ]
    directions = [(b - a).normalized() for a, b in zip(centers, centers[1:])]
    tangents = [directions[0],
                *((a + b).normalized() for a, b in zip(directions, directions[1:])),
                directions[-1]]

    rings = []
    for center, tangent, radius in zip(centers, tangents, radii):
        across = Vector((0, 0, 1)).cross(tangent).normalized()
        up = tangent.cross(across)
        rings.append([
            mesh.verts.new(center + radius * (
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


def main(wall_collars=False, rounded_transitions=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    rail = make_rail(rail_path(rounded_transitions), wall_collars=wall_collars or rounded_transitions)
    add_part(mesh, colors, rail, STEEL, smooth=True)

    wall_rotation = Matrix.Rotation(pi / 2, 3, "X")
    for x in (0.22, 0.80, 1.38):
        height = 0.85 + 0.60 * x
        plate = make_cyl(0.025, 0.023, 0.006, SIDES, (x, -0.003, height - 0.058),
                         rot=wall_rotation, cap_bot=False)
        arm = make_strut((x, -0.005, height - 0.058), (x, -WALL_OFFSET, height - 0.009),
                         0.008, segs=8)
        add_part(mesh, colors, plate, MOUNT)
        add_part(mesh, colors, arm, STEEL, smooth=True)

    filename = COLLAR_FILENAME if wall_collars else FILENAME
    if rounded_transitions:
        filename = ROUNDED_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.39, metallic=0.66,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--wall-collars", action="store_true")
    variants.add_argument("--rounded-transitions", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(wall_collars=args.wall_collars, rounded_transitions=args.rounded_transitions)
