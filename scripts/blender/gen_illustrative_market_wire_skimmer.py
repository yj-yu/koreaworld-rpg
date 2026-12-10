"""Export an original, unplaced wire skimmer for a generic Seoul market stall."""
import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import add_part, clear_scene, finalize_and_export, make_box


FILENAME = "seoul-market-wire-skimmer-illustrative.glb"
SLOTTED_FILENAME = "seoul-market-wire-skimmer-illustrative-hanging-slot.glb"
RIM_RADIUS = 0.082
RIM_HEIGHT = 0.034
RIM_STEPS = 32
STEEL = (0.74, 0.76, 0.77)


def wire(mesh, colors, stations, radius, *, closed=False):
    """Sweep a hexagonal wire through (x, y, z, normal angle) stations."""
    part = bmesh.new()
    rings = []
    for x, y, z, normal in stations:
        ring = []
        for index in range(6):
            angle = tau * index / 6
            offset = radius * cos(angle)
            ring.append(part.verts.new((x + offset * cos(normal),
                                        y + offset * sin(normal),
                                        z + radius * sin(angle))))
        rings.append(ring)

    next_rings = rings[1:] + (rings[:1] if closed else [])
    for first, second in zip(rings, next_rings):
        for index in range(6):
            following = (index + 1) % 6
            part.faces.new((first[index], first[following], second[following], second[index]))
    if not closed:
        part.faces.new(rings[0][::-1])
        part.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    add_part(mesh, colors, part, STEEL, smooth=True)


def add_ring(mesh, colors, radius, height, gauge, steps):
    angles = [tau * i / steps for i in range(steps)]
    wire(mesh, colors, [(radius * cos(a), radius * sin(a), height, a) for a in angles],
         gauge, closed=True)


def add_basket(mesh, colors):
    # Each cross brace runs under the rings and terminates inside the rim.
    profile = ((0.013, 0.0032, 12), (0.027, 0.0057, 16),
               (0.041, 0.0102, 24), (0.055, 0.0167, 24),
               (0.068, 0.0247, 32), (0.077, 0.0312, 32))
    for radius, height, steps in profile:
        add_ring(mesh, colors, radius, height, 0.0012, steps)

    # Rotate the three continuous braces to leave an open web between them.
    # The middle of each brace is tangent to the display plane.
    double_ended = [(-RIM_RADIUS, RIM_HEIGHT)]
    double_ended.extend((-r, z - 0.0011) for r, z, _ in reversed(profile))
    double_ended.append((0, 0.0016 * sin(tau / 6)))
    double_ended.extend((r, z - 0.0011) for r, z, _ in profile)
    double_ended.append((RIM_RADIUS, RIM_HEIGHT))
    for index in range(3):
        angle = tau * index / 6
        wire(mesh, colors, [(r * cos(angle), r * sin(angle), z, angle + tau / 4)
                            for r, z in double_ended], 0.0016)


def slotted_handle():
    """Build a solid handle with an open capsule slot and eased edges."""
    handle = bmesh.new()

    def capsule(butt_center, tip_center, radius, height):
        ring = []
        for center, start in ((tip_center, 0), (butt_center, 8)):
            for step in range(9):
                angle = tau * (start + step) / 16
                ring.append(handle.verts.new((radius * cos(angle), center + radius * sin(angle),
                                              RIM_HEIGHT + height)))
        return ring

    # Corresponding loops form the perimeter, the top and bottom faces,
    # and the slot wall. The full width stays 17 mm.
    outer = (-0.297, -0.089)
    slot = (-0.290, -0.277)
    rings = (
        capsule(*outer, 0.0077, 0.0030),
        capsule(*outer, 0.0085, 0.0022),
        capsule(*outer, 0.0085, -0.0022),
        capsule(*outer, 0.0077, -0.0030),
        capsule(*slot, 0.0041, -0.0030),
        capsule(*slot, 0.0035, -0.0024),
        capsule(*slot, 0.0035, 0.0024),
        capsule(*slot, 0.0041, 0.0030),
    )
    for first, second in zip(rings, rings[1:] + rings[:1]):
        for index in range(len(first)):
            following = (index + 1) % len(first)
            handle.faces.new((first[index], first[following], second[following], second[index]))
    bmesh.ops.recalc_face_normals(handle, faces=list(handle.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in handle.edges)
    return handle


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path)
    outputs.add_argument("--output", type=Path)
    parser.add_argument("--hanging-slot", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.hanging_slot:
        parser.error("--hanging-slot requires the finished basket")

    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_ring(mesh, colors, RIM_RADIUS, RIM_HEIGHT, 0.0026, RIM_STEPS)

    # The flattened handle overlaps the outer ring at the joint.
    if args.hanging_slot:
        handle = slotted_handle()
    else:
        handle = make_box(0.017, 0.225, 0.006, (0, -0.193, RIM_HEIGHT))
        bmesh.ops.bevel(handle, geom=list(handle.edges), offset=0.0015,
                        segments=2, affect='EDGES')
    add_part(mesh, colors, handle, STEEL)

    if args.blockout:
        # A solid fill holds the silhouette for a matched comparison.
        disk = bmesh.new()
        bmesh.ops.create_cone(disk, cap_ends=True, cap_tris=False, segments=RIM_STEPS,
                              radius1=0.016, radius2=RIM_RADIUS, depth=RIM_HEIGHT)
        bmesh.ops.translate(disk, vec=(0, 0, RIM_HEIGHT / 2), verts=list(disk.verts))
        add_part(mesh, colors, disk, STEEL)
    else:
        add_basket(mesh, colors)

    output = args.blockout or args.output
    filename = SLOTTED_FILENAME if args.hanging_slot else FILENAME
    finalize_and_export(str(output.resolve()) if output else filename, mesh, colors,
                        roughness=0.32, metallic=0.82, illustrative=True)


if __name__ == "__main__":
    main()
