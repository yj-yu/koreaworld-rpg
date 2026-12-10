"""Generate an original, unplaced Seoul-style round utility cover.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_utility_cover.py
Append `-- --worn-tread` to export the unplaced wear study.
Append `-- --eased-key-recess` to export the unplaced recess variant.
Append `-- --eased-tread-edges` to add cast shoulders to the recess variant.
"""
import argparse
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-utility-cover-illustrative.glb"
WORN_FILENAME = "seoul-utility-cover-illustrative-worn-tread.glb"
EASED_RECESS_FILENAME = "seoul-utility-cover-illustrative-eased-key-recess.glb"
EASED_TREAD_FILENAME = "seoul-utility-cover-illustrative-eased-tread-edges.glb"
# Keep the rim and recessed seam round in near-field views.
SEGMENTS = 64
LID = (0.31, 0.30, 0.28)
FRAME = (0.36, 0.35, 0.33)
SEAM = (0.15, 0.14, 0.13)
TREAD = (0.37, 0.35, 0.32)
TREAD_ROOT = (0.30, 0.28, 0.26)
TREAD_CROWN = (0.43, 0.41, 0.38)


def add_lid_with_key_recess(mesh, colors, rim, eased_recess):
    # Round the cast corners and keep the draft continuous down to the blind floor.
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    profile = [
        (0.026, 0.013, 0.007, 0.0, LID),
        (0.023, 0.010, 0.004, -0.012, SEAM),
    ]
    if eased_recess:
        # Break the exposed edge with a 2 mm bevel above the steeper draft.
        profile.insert(1, (0.024, 0.011, 0.005, -0.002, LID))
    rings = []
    for half_x, half_y, radius, z, color in profile:
        ring = []
        for quadrant, (sign_x, sign_y) in enumerate(corners):
            for step in range(4):
                angle = math.pi * (quadrant / 2 + step / 6)
                x = sign_x * (half_x - radius) + radius * math.cos(angle)
                y = sign_y * (half_y - radius) + radius * math.sin(angle)
                vertex = mesh.verts.new((x, y, z))
                colors[vertex] = color
                ring.append(vertex)
        rings.append(ring)
    lip = rings[0]

    stride = SEGMENTS // len(lip)
    for index in range(len(lip)):
        adjacent = (index + 1) % len(lip)
        start = index * stride
        arc = [rim[i % SEGMENTS] for i in range(start, start + stride + 1)]
        mesh.faces.new([*arc, lip[adjacent], lip[index]])
        for upper, lower in zip(rings, rings[1:]):
            mesh.faces.new((upper[index], upper[adjacent], lower[adjacent], lower[index]))
    mesh.faces.new(rings[-1])


def add_casting(mesh, colors, eased_recess):
    # Radius, height relative to paving, color. The seam is a blind recess.
    profile = (
        (0.360, -0.055, FRAME),
        (0.360, -0.003, FRAME),
        (0.357, 0.000, FRAME),
        (0.332, 0.000, FRAME),
        (0.329, -0.003, SEAM),
        (0.329, -0.007, SEAM),
        (0.324, -0.007, SEAM),
        (0.324, -0.003, LID),
        (0.321, 0.000, LID),
    )
    rings = []
    for radius, height, color in profile:
        ring = []
        for index in range(SEGMENTS):
            angle = math.tau * index / SEGMENTS
            vertex = mesh.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for outer, inner in zip(rings, rings[1:]):
        for index in range(SEGMENTS):
            adjacent = (index + 1) % SEGMENTS
            mesh.faces.new((outer[index], outer[adjacent], inner[adjacent], inner[index]))
    add_lid_with_key_recess(mesh, colors, rings[-1], eased_recess)


def add_tread(mesh, colors, x, y, horizontal, worn, eased_edges):
    rings = []
    # Keep the root 1 mm inside the lid. Clip the corners along the
    # full draft so the crown reads as a worn casting under grazing light.
    profile = [
        (0.0295, 0.0095, 0.006, -0.001, TREAD_ROOT),
        (0.0225, 0.0070, 0.005, 0.005, TREAD_CROWN),
    ]
    if eased_edges:
        # Keep the footprint and crown height. The last 1.5 mm of rise
        # rolls inward to break the sharp edge around the contact surface.
        profile[1:] = [
            (0.02425, 0.007625, 0.00525, 0.0035, TREAD),
            (0.0210, 0.0055, 0.004, 0.005, TREAD_CROWN),
        ]
    for half_length, half_width, clip, z, tone in profile:
        outline = (
            (-half_length + clip, -half_width), (half_length - clip, -half_width),
            (half_length, -half_width + clip), (half_length, half_width - clip),
            (half_length - clip, half_width), (-half_length + clip, half_width),
            (-half_length, half_width - clip), (-half_length, -half_width + clip),
        )
        ring = []
        for along, across in outline:
            dx, dy = (along, across) if horizontal else (-across, along)
            vertex = mesh.verts.new((x + dx, y + dy, z))
            # Interpolate from dark cast roots to lighter contact surfaces.
            colors[vertex] = tone if worn else TREAD
            ring.append(vertex)
        rings.append(ring)

    mesh.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    mesh.faces.new(rings[-1])


def main():
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--worn-tread", action="store_true")
    variants.add_argument("--eased-key-recess", action="store_true")
    variants.add_argument("--eased-tread-edges", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_casting(mesh, colors, args.eased_key_recess or args.eased_tread_edges)
    for column in range(-3, 4):
        for row in range(-3, 4):
            if 0 < column * column + row * row <= 10:
                add_tread(mesh, colors, column * 0.081, row * 0.081,
                          (column + row) % 2 == 0, args.worn_tread, args.eased_tread_edges)
    filename = WORN_FILENAME if args.worn_tread else FILENAME
    if args.eased_key_recess:
        filename = EASED_RECESS_FILENAME
    if args.eased_tread_edges:
        filename = EASED_TREAD_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.72, metallic=0.30,
                        illustrative=True)


if __name__ == "__main__":
    main()
