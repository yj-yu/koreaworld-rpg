"""Export an original, unplaced portable pedestrian barricade from Blender.

Run in background with --python-exit-code 1 --python <this script>.
Pass -- --output /tmp/barricade.glb --blockout for the comparison model.
Pass -- --open-foot-sockets to export the variant with bored steel sockets.
"""
import argparse
import sys
from math import atan2, cos, pi, sin, tau
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_strut,
)

FILENAME = "seoul-pedestrian-barricade-illustrative.glb"
OPEN_SOCKET_FILENAME = "seoul-pedestrian-barricade-illustrative-open-foot-sockets.glb"
STEEL = (0.66, 0.68, 0.69)
FOOT = (0.46, 0.48, 0.49)
HARDWARE = (0.56, 0.58, 0.59)
VISIBILITY_YELLOW = (0.98, 0.75, 0.12)
POST = 0.98
BOTTOM_RAIL = 0.19
TOP_RAIL = 1.06
FRAME_RADIUS = 0.017


def add_swept_tube(mesh, colors, points, radius, sides, plane_normal, color):
    """Sweep a capped round section along a planar centerline."""
    points = list(map(Vector, points))
    normal = Vector(plane_normal)
    rings = []
    for i, point in enumerate(points):
        tangent = Vector((0, 0, 0))
        if i > 0:
            tangent += (point - points[i - 1]).normalized()
        if i < len(points) - 1:
            tangent += (points[i + 1] - point).normalized()
        radial = normal.cross(tangent.normalized())
        rings.append([
            mesh.verts.new(point + radius * (cos(tau * j / sides) * radial
                                             + sin(tau * j / sides) * normal))
            for j in range(sides)
        ])
        colors.update(dict.fromkeys(rings[-1], color))
    mesh.faces.new(reversed(rings[0]))
    for lower, upper in zip(rings, rings[1:]):
        for j in range(sides):
            k = (j + 1) % sides
            face = mesh.faces.new((lower[j], lower[k], upper[k], upper[j]))
            face.smooth = True
    mesh.faces.new(rings[-1])


def add_frame(mesh, colors):
    bend = 0.115
    shoulder = TOP_RAIL - bend
    left_corner = [
        (-POST + bend - bend * cos(pi * i / 10), 0,
         shoulder + bend * sin(pi * i / 10))
        for i in range(6)
    ]
    right_corner = [(-x, y, z) for x, y, z in reversed(left_corner)]
    centerline = [(-POST, 0, 0.041), *left_corner, *right_corner, (POST, 0, 0.041)]
    add_swept_tube(mesh, colors, centerline, FRAME_RADIUS, 10, (0, 1, 0), STEEL)
    add_part(mesh, colors, make_strut((-POST, 0, BOTTOM_RAIL), (POST, 0, BOTTOM_RAIL),
                                     FRAME_RADIUS, 10), STEEL, smooth=True)


def add_end_fittings(mesh, colors, height):
    # Hook points down on the right. The left receiver is open through its top.
    hook = [(POST + dx, 0, height + dz)
            for dx, dz in ((0.012, 0), (0.052, 0), (0.071, -0.007), (0.075, -0.021),
                           (0.075, -0.043))]
    eye = [(-POST - dx, y, height - 0.026)
           for dx, y in ((0.011, -0.010), (0.044, -0.018), (0.058, -0.012),
                         (0.062, 0), (0.058, 0.012), (0.044, 0.018), (0.011, 0.010))]
    add_swept_tube(mesh, colors, hook, 0.007, 8, (0, 1, 0), HARDWARE)
    add_swept_tube(mesh, colors, eye, 0.006, 8, (0, 0, 1), HARDWARE)


def add_visibility_bands(mesh, colors):
    # Wrap both straight uprights above the link hardware. Reuse the frame's
    # radial segments so the thin overlay stays clear of the underlying tube.
    for x in (-POST, POST):
        add_swept_tube(mesh, colors, [(x, 0, 0.850), (x, 0, 0.930)],
                       FRAME_RADIUS + 0.0008, 10, (0, 1, 0), VISIBILITY_YELLOW)


def add_foot_plate(mesh, colors, x):
    """Build a chamfered plate with two open bores and a shared center seam."""
    half_width = 0.053
    end_center = 0.230 - half_width
    hole_center = 0.167
    hole_radius = 0.008
    layers = ((0, half_width), (0.008, half_width), (0.012, half_width - 0.004))
    seam = [(mesh.verts.new((x + radius, 0, z)), mesh.verts.new((x - radius, 0, z)))
            for z, radius in layers]
    plate_verts = [vertex for pair in seam for vertex in pair]
    for end in (1, -1):
        outer = []
        for (z, radius), ends in zip(layers, seam):
            right, left = ends if end == 1 else reversed(ends)
            arc = [mesh.verts.new((x + end * radius * cos(pi * i / 6),
                                   end * (end_center + radius * sin(pi * i / 6)), z))
                   for i in range(7)]
            plate_verts.extend(arc)
            outer.append([right, *arc, left])

        # Match the bore's vertices to rays through the top outline so the
        # top and bottom quads run around the opening without crossing.
        angles = [atan2(end * v.co.y - hole_center, end * (v.co.x - x))
                  for v in outer[-1]]
        bottom, top = [
            [mesh.verts.new((x + end * hole_radius * cos(angle),
                             end * (hole_center + hole_radius * sin(angle)), z))
             for angle in angles]
            for z in (layers[0][0], layers[-1][0])
        ]
        plate_verts.extend(bottom)
        plate_verts.extend(top)
        for i in range(len(angles)):
            j = (i + 1) % len(angles)
            if j != 0:  # Both halves share the edge across the middle.
                for lower, upper in zip(outer, outer[1:]):
                    mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
            mesh.faces.new((outer[0][j], outer[0][i], bottom[i], bottom[j]))
            mesh.faces.new((outer[-1][i], outer[-1][j], top[j], top[i]))
            mesh.faces.new((bottom[j], bottom[i], top[i], top[j]))
    colors.update(dict.fromkeys(plate_verts, FOOT))


def make_open_foot_socket(x):
    """Make a chamfered steel collar with a through bore and eased mouth."""
    mesh = bmesh.new()
    # Side midpoints keep the bore's flats outside the 17 mm tube radius.
    outline = ((23, 0), (23, 20), (20, 23), (0, 23), (-20, 23), (-23, 20),
               (-23, 0), (-23, -20), (-20, -23), (0, -23), (20, -23), (23, -20))
    directions = [Vector(point).normalized() for point in outline]
    profiles = (
        (0.010, outline),
        (0.059, outline),
        (0.062, [(px * 20 / 23, py * 20 / 23) for px, py in outline]),
        (0.062, [direction * 19.5 for direction in directions]),
        (0.060, [direction * 18.5 for direction in directions]),
        (0.010, [direction * 18.5 for direction in directions]),
    )
    rings = [[mesh.verts.new((x + px / 1000, py / 1000, z)) for px, py in profile]
             for z, profile in profiles]
    for lower, upper in zip(rings, rings[1:] + rings[:1]):
        for i in range(len(outline)):
            j = (i + 1) % len(outline)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def build(output, blockout, open_foot_sockets=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    if blockout:
        add_part(mesh, colors, make_box(1.96, 0.034, 0.034, (0, 0, TOP_RAIL)), STEEL)
        add_part(mesh, colors, make_box(1.96, 0.034, 0.034, (0, 0, BOTTOM_RAIL)), STEEL)
    else:
        add_frame(mesh, colors)
        add_visibility_bands(mesh, colors)
        for height in (0.38, 0.79):
            add_end_fittings(mesh, colors, height)

    for x in (-POST, POST):
        if blockout:
            add_part(mesh, colors, make_box(0.106, 0.46, 0.012, (x, 0, 0.006)), STEEL)
            post_height = TOP_RAIL - 0.012
            post = make_box(0.034, 0.034, post_height, (x, 0, 0.012 + post_height / 2))
            add_part(mesh, colors, post, STEEL)
        else:
            add_foot_plate(mesh, colors, x)
            if open_foot_sockets:
                socket = make_open_foot_socket(x)
            else:
                socket = make_box(0.046, 0.046, 0.052, (x, 0, 0.036))
                bmesh.ops.bevel(socket, geom=list(socket.edges), offset=0.003,
                                segments=1, affect='EDGES')
            add_part(mesh, colors, socket, FOOT)
            pin = make_strut((x - 0.028, 0, 0.032), (x + 0.027, 0, 0.032), 0.007, 8, cap=True)
            add_part(mesh, colors, pin, HARDWARE)

    for i in range(-7, 8):
        x = i * 0.112
        if blockout:
            height = TOP_RAIL - BOTTOM_RAIL - 0.03
            picket = make_box(0.016, 0.016, height, (x, 0, (TOP_RAIL + BOTTOM_RAIL) / 2))
        else:
            picket = make_strut((x, 0, BOTTOM_RAIL + 0.010),
                                (x, 0, TOP_RAIL - 0.010), 0.008, 8)
        add_part(mesh, colors, picket, STEEL, smooth=not blockout)
    # The pavement-contact assemblies look duller than the exposed steel tubes.
    finishes = () if blockout else (
        ("WornFootSteel", (FOOT,), 0.83, 0.78),
        ("YellowVisibilityFilm", (VISIBILITY_YELLOW,), 0.43, 0.0),
    )
    roughness = 0.49 if blockout else 0.36
    finalize_and_export(str(output), mesh, colors, roughness=roughness, metallic=0.78,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--blockout", action="store_true")
    variant.add_argument("--open-foot-sockets", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.output is None:
        parser.error("--blockout requires an explicit --output")
    filename = OPEN_SOCKET_FILENAME if args.open_foot_sockets else FILENAME
    build(args.output.resolve() if args.output else filename, args.blockout, args.open_foot_sockets)
