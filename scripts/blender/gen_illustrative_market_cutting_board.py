"""Generate an illustrative, unplaced market cutting board in Blender."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-market-cutting-board-illustrative.glb"
CARRY_SLOT_FILENAME = "seoul-market-cutting-board-illustrative-carry-slot.glb"
ROUNDED_SLOT_FILENAME = "seoul-market-cutting-board-illustrative-rounded-slot.glb"
GRIP_FEET_FILENAME = "seoul-market-cutting-board-illustrative-grip-feet.glb"
HALF_LENGTH, HALF_DEPTH = 0.215, 0.140
CORNER_RADIUS = 0.023
COLOR = (0.42, 0.57, 0.46)


def add_carry_slot(mesh, bottom, top, rounded_slot):
    """Fill the caps around a through-slot with eased entry edges."""
    slot = []
    lip, bore, thickness = 0.0015, 0.013, 0.022
    lower_profile = [(0.0, bore + lip), (lip, bore)]
    if rounded_slot:
        # Sample a quarter round from the board face to the straight bore.
        lower_profile.insert(1, (lip * (1 - cos(pi / 4)), bore + lip * (1 - sin(pi / 4))))
    profile = lower_profile + [
        (thickness - height, radius) for height, radius in reversed(lower_profile)
    ]
    for height, radius in profile:
        ring = []
        for end in range(2):
            for step in range(7):
                angle = (end + step / 6) * pi
                center_y = 0.025 if end == 0 else -0.025
                ring.append(mesh.verts.new((0.157 + radius * cos(angle),
                                            center_y + radius * sin(angle), height)))
        slot.append(ring)

    for lower, upper in zip(slot, slot[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            face = mesh.faces.new((lower[index], upper[index], upper[following], lower[following]))
            face.smooth = rounded_slot

    for outline, opening, underside in ((bottom, slot[0], True), (top, slot[-1], False)):
        vertices = outline + opening
        loops = [list(range(len(outline))), list(range(len(outline), len(vertices)))]
        _, _, triangles, source_vertices, _, source_faces = delaunay_2d_cdt(
            [vert.co.xy for vert in vertices], [], loops, 1, 1e-7)
        for triangle, sources in zip(triangles, source_faces):
            if sources == [0]:
                face = [vertices[source_vertices[index][0]] for index in triangle]
                mesh.faces.new(face[::-1] if underside else face)


def build(blockout, carry_slot=False, rounded_slot=False, grip_feet=False):
    mesh = bmesh.new()
    # Each section is an inset from the same rounded outline, in metres.
    sections = [(0.002, 0.0), (0.0, 0.002), (0.0, 0.020), (0.002, 0.022)]
    if not blockout:
        # A rim surrounds the recessed floor and the sloped inner shoulder.
        sections.extend([(0.012, 0.022), (0.015, 0.017),
                         (0.019, 0.017), (0.022, 0.022)])
    rings = []
    for inset, height in sections:
        radius = CORNER_RADIUS - inset
        ring = []
        for quadrant, (x_sign, y_sign) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            center_x = x_sign * (HALF_LENGTH - CORNER_RADIUS)
            center_y = y_sign * (HALF_DEPTH - CORNER_RADIUS)
            for step in range(5):
                angle = (quadrant + step / 4) * pi / 2
                ring.append(mesh.verts.new((center_x + radius * cos(angle),
                                            center_y + radius * sin(angle), height)))
        rings.append(ring)

    if carry_slot:
        add_carry_slot(mesh, rings[0], rings[-1], rounded_slot)
    else:
        mesh.faces.new(rings[0][::-1])
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[following], upper[following], upper[index]))
    if not carry_slot:
        mesh.faces.new(rings[-1])
    colors = dict.fromkeys(mesh.verts, COLOR)
    if grip_feet:
        # Seat the pads 1 mm into the body, with their flat soles at Z=0.
        for vertex in mesh.verts:
            vertex.co.z += 0.004
        for x in (-0.179, 0.179):
            for y in (-0.105, 0.105):
                pad = make_cyl(0.009, 0.011, 0.005, 12, (x, y, 0.0025))
                add_part(mesh, colors, pad, (0.19, 0.23, 0.21))
    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", type=Path, help="Export the flat-top baseline")
    variants.add_argument("--carry-slot", action="store_true", help="Export the through-slot variant")
    variants.add_argument("--rounded-slot", action="store_true", help="Export the roundover slot variant")
    variants.add_argument("--grip-feet", action="store_true", help="Export the raised anti-slip foot variant")
    parser.add_argument("--output", type=Path, help="Export the finished board to this path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    rounded_slot = args.rounded_slot or args.grip_feet
    mesh, colors = build(args.blockout is not None, args.carry_slot or rounded_slot,
                         rounded_slot, args.grip_feet)
    output = args.blockout or args.output
    default_filename = CARRY_SLOT_FILENAME if args.carry_slot else FILENAME
    if rounded_slot:
        default_filename = ROUNDED_SLOT_FILENAME
    if args.grip_feet:
        default_filename = GRIP_FEET_FILENAME
    filename = str(output.resolve()) if output else default_filename
    finalize_and_export(filename, mesh, colors, roughness=0.68, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
