"""Generate an illustrative, unplaced upright dustpan for a Seoul service entry.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Append -- --blockout /tmp/before.glb to export the comparison blockout.
Append -- --hanging-eye to export the grip variant.
Append -- --sweep-lip to export the floor-contact variant.
Append -- --flared-socket to export the molded handle socket variant.
Append -- --rounded-grip to export the flared-socket variant with a molded grip.
Append -- --rounded-grip-sweep-lip to add a rubber floor edge to that variant.
"""
import argparse
import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_box, make_strut,
)

FILENAME = "seoul-service-dustpan-illustrative.glb"
HANGING_EYE_FILENAME = "seoul-service-dustpan-illustrative-hanging-eye.glb"
SWEEP_LIP_FILENAME = "seoul-service-dustpan-illustrative-sweep-lip.glb"
FLARED_SOCKET_FILENAME = "seoul-service-dustpan-illustrative-flared-socket.glb"
ROUNDED_GRIP_FILENAME = "seoul-service-dustpan-illustrative-rounded-grip.glb"
ROUNDED_GRIP_SWEEP_LIP_FILENAME = "seoul-service-dustpan-illustrative-rounded-grip-sweep-lip.glb"
PAN = (0.31, 0.42, 0.50)
GRIP = (0.18, 0.26, 0.32)
SHAFT = (0.58, 0.61, 0.61)
RUBBER = (0.16, 0.18, 0.19)


def molded_pan():
    """Build the pan as a closed shell with an open basin and a low mouth."""
    mesh = bmesh.new()
    # The two forward corners form the sweep edge. The following corners
    # start the retaining walls. The rear corners support the handle socket.
    perimeter = (
        (-0.158, -0.132, 0.003), (0.158, -0.132, 0.003),
        (0.173, -0.104, 0.011), (0.169, -0.061, 0.043),
        (0.152, 0.102, 0.110), (0.132, 0.132, 0.122),
        (-0.132, 0.132, 0.122), (-0.152, 0.102, 0.110),
        (-0.169, -0.061, 0.043), (-0.173, -0.104, 0.011),
    )
    bottom = [mesh.verts.new((0.96 * x, y, 0)) for x, y, _ in perimeter]
    rim = [mesh.verts.new((x, y, z)) for x, y, z in perimeter]
    inner = [mesh.verts.new((0.955 * x, 0.95 * y, z)) for x, y, z in perimeter]
    # The front inside edge rises gently into the flat collection floor.
    floor = [mesh.verts.new((0.918 * x, 0.79 * y + 0.012, 0.009))
             for x, y, _ in perimeter]
    mesh.faces.new(bottom[::-1])
    mesh.faces.new(floor)
    for outer, inset in ((bottom, rim), (rim, inner), (inner, floor)):
        for index in range(len(perimeter)):
            nxt = (index + 1) % len(perimeter)
            mesh.faces.new((outer[index], outer[nxt], inset[nxt], inset[index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    return mesh


def hanging_eye(center):
    """Mold a beveled through-hole in a tab aligned with the grip."""
    mesh = bmesh.new()
    segments = 16
    # Cross-section travels around the solid from outer wall to bore.
    profile = (
        (0.018, -0.010), (0.016, -0.012),
        (0.010, -0.012), (0.008, -0.010),
        (0.008, 0.010), (0.010, 0.012),
        (0.016, 0.012), (0.018, 0.010),
    )
    rings = [
        [mesh.verts.new(center + Vector((radius * cos(tau * i / segments),
                                        depth,
                                        radius * sin(tau * i / segments))))
         for i in range(segments)]
        for radius, depth in profile
    ]
    for index, ring in enumerate(rings):
        adjacent = rings[(index + 1) % len(rings)]
        for i in range(segments):
            j = (i + 1) % segments
            mesh.faces.new((ring[i], ring[j], adjacent[j], adjacent[i]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def sweep_lip():
    """Build a tapered rubber strip that seats inside the pan mouth."""
    mesh = bmesh.new()
    # The rounded nose meets the floor. The rear end is buried in the shell
    # so the visible top of the strip runs into the existing interior ramp.
    profile = (
        (-0.146, 0.0), (-0.121, 0.0006), (-0.116, 0.0044),
        (-0.132, 0.0040), (-0.146, 0.0015), (-0.147, 0.0006),
    )
    left, right = [
        [mesh.verts.new((x, y, z)) for y, z in profile]
        for x in (-0.149, 0.149)
    ]
    mesh.faces.new(left)
    mesh.faces.new(right[::-1])
    for index in range(len(profile)):
        following = (index + 1) % len(profile)
        mesh.faces.new((left[index], right[index], right[following], left[following]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def flared_socket(base, top):
    """Seat a flared molded boss at the bowl floor and bevel the shaft entry."""
    mesh = bmesh.new()
    axis = (top - base).normalized()
    cross = Vector((0, axis.z, -axis.y))
    segments = 12
    # Set the foot forward into the pan, then align the mouth with the shaft.
    # Each ring gives the distance along the shaft, forward offset and radius.
    profile = (
        (-0.095, -0.022, 0.028),
        (-0.055, -0.018, 0.029),
        (0.012, -0.008, 0.025),
        (0.050, 0.000, 0.018),
        (0.062, 0.000, 0.017),
        (0.067, 0.000, 0.014),
        (0.067, 0.000, 0.011),
        (0.064, 0.000, 0.0105),
        (0.048, 0.000, 0.0105),
    )
    rings = []
    for height, offset, radius in profile:
        center = base + axis * height + cross * offset
        rings.append([
            mesh.verts.new(center + radius * (
                Vector((cos(tau * i / segments), 0, 0))
                + cross * sin(tau * i / segments)
            ))
            for i in range(segments)
        ])
    for ring, adjacent in zip(rings, rings[1:]):
        for i in range(segments):
            following = (i + 1) % segments
            mesh.faces.new((ring[i], ring[following], adjacent[following], adjacent[i]))
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def rounded_grip(base, top):
    """Make one molded sleeve with a tapered shaft entry and rounded crown."""
    mesh = bmesh.new()
    axis = (top - base).normalized()
    cross = Vector((0, axis.z, -axis.y))
    segments = 12
    # Axial distance from the shaft tip and outer radius, both in metres.
    profile = (
        (-0.110, 0.0108), (-0.108, 0.0120), (-0.101, 0.0145),
        (-0.083, 0.0158), (-0.024, 0.0160), (-0.008, 0.0148),
        (-0.003, 0.0124), (0.0, 0.0085),
    )
    rings = [
        [mesh.verts.new(top + axis * offset + radius * (
            Vector((cos(tau * i / segments), 0, 0))
            + cross * sin(tau * i / segments)
        )) for i in range(segments)]
        for offset, radius in profile
    ]
    for ring, adjacent in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            mesh.faces.new((ring[i], ring[j], adjacent[j], adjacent[i]))
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", type=Path)
    variants.add_argument("--hanging-eye", action="store_true")
    variants.add_argument("--sweep-lip", action="store_true")
    variants.add_argument("--flared-socket", action="store_true")
    variants.add_argument("--rounded-grip", action="store_true")
    variants.add_argument("--rounded-grip-sweep-lip", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    use_rounded_grip = args.rounded_grip or args.rounded_grip_sweep_lip
    clear_scene()
    mesh, colors = bmesh.new(), {}
    base, top = Vector((0, 0.122, 0.099)), Vector((0, 0.160, 0.932))

    def handle_part(start, end, radius, color):
        part = make_strut(base.lerp(top, start), base.lerp(top, end),
                          radius, segs=12, cap=True)
        add_part(mesh, colors, part, color)

    if args.blockout:
        pan = make_box(0.346, 0.264, 0.122, (0, 0, 0.061))
    else:
        pan = molded_pan()
        if args.flared_socket or use_rounded_grip:
            add_part(mesh, colors, flared_socket(base, top), PAN, smooth=True)
        else:
            # Both the shaft and its socket extend inside the back of the pan.
            handle_part(-0.01, 0.076, 0.021, PAN)
        if args.hanging_eye:
            add_part(mesh, colors, hanging_eye(base.lerp(top, 0.979)), GRIP)
        elif not use_rounded_grip:
            handle_part(0.982, 1.0, 0.013, GRIP)
    add_part(mesh, colors, pan, PAN)
    handle_part(0.0, 0.960 if args.hanging_eye else 0.99, 0.010, SHAFT)
    if use_rounded_grip:
        add_part(mesh, colors, rounded_grip(base, top), GRIP, smooth=True)
    else:
        handle_part(0.869, 0.965 if args.hanging_eye else 0.987, 0.016, GRIP)
    filename = HANGING_EYE_FILENAME if args.hanging_eye else FILENAME
    if args.sweep_lip or args.rounded_grip_sweep_lip:
        add_part(mesh, colors, sweep_lip(), RUBBER)
        filename = SWEEP_LIP_FILENAME
    if args.flared_socket:
        filename = FLARED_SOCKET_FILENAME
    if args.rounded_grip:
        filename = ROUNDED_GRIP_FILENAME
    if args.rounded_grip_sweep_lip:
        filename = ROUNDED_GRIP_SWEEP_LIP_FILENAME
    if args.blockout:
        filename = str(args.blockout.resolve())
    finalize_and_export(filename, mesh, colors, roughness=0.69, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
