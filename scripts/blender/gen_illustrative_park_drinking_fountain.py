"""Generate an unplaced, illustrative drinking fountain for a Seoul park.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_park_drinking_fountain.py
Append `-- --recessed-nozzle` to export the unplaced variant instead.
Append `-- --drain-grid` to export the recessed nozzle variant with a basin grid.
Append `-- --rounded-basin-rim` to export the grid variant with a rounded rim.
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
    add_part,
    clear_scene,
    finalize_and_export,
    make_box,
    make_cyl,
    make_strut,
)

FILENAME = "park-drinking-fountain-illustrative.glb"
VARIANT_FILENAME = "park-drinking-fountain-illustrative-recessed-nozzle.glb"
DRAIN_GRID_FILENAME = "park-drinking-fountain-illustrative-drain-grid.glb"
ROUNDED_RIM_FILENAME = "park-drinking-fountain-illustrative-rounded-basin-rim.glb"
COATED_STEEL = (0.23, 0.34, 0.35)
BASE = (0.29, 0.35, 0.35)
STAINLESS = (0.65, 0.69, 0.71)


def add_basin(mesh, colors, *, rounded_rim=False):
    # Trace the cross-section from the underside to the recessed drain.
    # Radii, height and fore-aft center are in Blender meters.
    profile = (
        (0.175, 0.170, 0.805, 0.000),
        (0.248, 0.206, 0.868, -0.070),
        (0.255, 0.212, 0.897, -0.070),
        (0.249, 0.206, 0.905, -0.070),
        (0.195, 0.141, 0.905, -0.070),
        (0.178, 0.128, 0.878, -0.070),
        (0.085, 0.060, 0.853, -0.070),
        (0.022, 0.022, 0.847, -0.070),
        (0.017, 0.017, 0.844, -0.070),
        (0.017, 0.017, 0.836, -0.070),
    )
    if rounded_rim:
        # Round both shoulders of the formed rim. Keep its outer radius,
        # maximum height and nozzle mounting land within the baseline envelope.
        profile = profile[:3] + (
            (0.254, 0.211, 0.901, -0.070),
            (0.251, 0.208, 0.904, -0.070),
            (0.246, 0.203, 0.905, -0.070),
            (0.204, 0.152, 0.905, -0.070),
            (0.196, 0.143, 0.902, -0.070),
            (0.190, 0.137, 0.895, -0.070),
        ) + profile[5:]
    basin = bmesh.new()
    sides = 20
    angles = [math.tau * i / sides for i in range(sides)]
    rings = [
        [basin.verts.new((rx * math.cos(angle), cy + ry * math.sin(angle), z))
         for angle in angles]
        for rx, ry, z, cy in profile
    ]
    for outer, inner in zip(rings, rings[1:]):
        for i in range(sides):
            following = (i + 1) % sides
            basin.faces.new((outer[i], outer[following], inner[following], inner[i]))
    basin.faces.new(rings[0][::-1])
    basin.faces.new(rings[-1])
    drain_start = len(mesh.verts) + (len(rings) - 2) * sides
    first_face = len(mesh.faces)
    add_part(mesh, colors, basin, STAINLESS, smooth=rounded_rim)
    if rounded_rim:
        # The underside and blind drain floor are planar caps.
        mesh.faces.ensure_lookup_table()
        mesh.faces[first_face + (len(rings) - 1) * sides].smooth = False
        mesh.faces[len(mesh.faces) - 1].smooth = False

    # Darken the drain throat with opaque vertex color on the same material.
    mesh.verts.ensure_lookup_table()
    for index in range(drain_start, len(mesh.verts)):
        colors[mesh.verts[index]] = (0.13, 0.16, 0.17)


def add_push_button(mesh, colors):
    # The rear of the bezel seats inside the pedestal's front face at Y=-0.122.
    height = 0.735
    for back, front, radius, color in (
        (-0.120, -0.128, 0.022, STAINLESS),
        (-0.127, -0.130, 0.017, (0.10, 0.13, 0.13)),
        (-0.129, -0.134, 0.013, STAINLESS),
    ):
        part = make_strut((0, back, height), (0, front, height),
                          radius, segs=12, cap=True)
        add_part(mesh, colors, part, color)


def add_drain_grid(mesh, colors):
    # Seat three crossbars in the throat wall below the drain lip.
    # The gaps expose the darker basin recess underneath.
    for offset in (-0.008, 0.0, 0.008):
        span = 2 * math.sqrt(0.019 ** 2 - offset ** 2)
        bar = make_box(span, 0.004, 0.002, (0, -0.070 + offset, 0.8425))
        add_part(mesh, colors, bar, (0.53, 0.57, 0.59))


def add_nozzle(mesh, colors):
    # Keep the original seat and tip. Turn the front face into a beveled
    # opening with a blind recess so no underlying spout faces show through.
    seat = Vector((0, 0.065, 0.997))
    tip = Vector((0, 0.052, 1.004))
    axis = (tip - seat).normalized()
    rotation = Vector((0, 0, 1)).rotation_difference(axis)
    sides = 12
    nozzle = bmesh.new()
    rings = []
    for center, radius in (
        (seat, 0.009),
        (tip, 0.009),
        (tip, 0.0055),
        (tip - axis * 0.0015, 0.004),
        (tip - axis * 0.006, 0.004),
    ):
        ring = []
        for index in range(sides):
            angle = math.tau * index / sides
            radial = Vector((radius * math.cos(angle), radius * math.sin(angle), 0))
            ring.append(nozzle.verts.new(center + rotation @ radial))
        rings.append(ring)

    nozzle.faces.new(rings[0][::-1])
    for back, front in zip(rings, rings[1:]):
        for index in range(sides):
            following = (index + 1) % sides
            nozzle.faces.new((back[index], back[following], front[following], front[index]))
    nozzle.faces.new(rings[-1])
    throat_start = len(mesh.verts) + 3 * sides
    add_part(mesh, colors, nozzle, STAINLESS)
    mesh.verts.ensure_lookup_table()
    for index in range(throat_start, len(mesh.verts)):
        colors[mesh.verts[index]] = (0.14, 0.16, 0.17)


def main(recessed_nozzle=False, drain_grid=False, rounded_rim=False):
    drain_grid = drain_grid or rounded_rim
    clear_scene()
    mesh, colors = bmesh.new(), {}

    base = make_box(0.300, 0.330, 0.050, (0, 0, 0.025))
    bmesh.ops.bevel(base, geom=list(base.edges), offset=0.006, segments=1, affect="EDGES")
    add_part(mesh, colors, base, BASE)

    pedestal = make_box(0.218, 0.244, 0.777, (0, 0, 0.4275))
    bmesh.ops.bevel(pedestal, geom=list(pedestal.edges), offset=0.012, segments=1, affect="EDGES")
    add_part(mesh, colors, pedestal, COATED_STEEL)
    add_push_button(mesh, colors)
    add_basin(mesh, colors, rounded_rim=rounded_rim)
    if drain_grid:
        add_drain_grid(mesh, colors)

    # Seat the outlet collar on the rear rim. Blender -Y becomes glTF +Z.
    add_part(mesh, colors, make_cyl(0.027, 0.023, 0.013, 12, (0, 0.107, 0.908)), STAINLESS)
    add_part(mesh, colors, make_strut((0, 0.107, 0.910), (0, 0.107, 0.981),
                                      0.014, segs=12, cap=True), STAINLESS)
    add_part(mesh, colors, make_strut((0, 0.112, 0.975), (0, 0.062, 0.998),
                                      0.015, segs=12, cap=True), STAINLESS)
    if recessed_nozzle or drain_grid:
        add_nozzle(mesh, colors)
    else:
        add_part(mesh, colors, make_strut((0, 0.065, 0.997), (0, 0.052, 1.004),
                                          0.009, segs=12, cap=True), BASE)

    filename = VARIANT_FILENAME if recessed_nozzle else FILENAME
    if drain_grid:
        filename = DRAIN_GRID_FILENAME
    if rounded_rim:
        filename = ROUNDED_RIM_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.43, metallic=0.28,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--recessed-nozzle", action="store_true")
    variant.add_argument("--drain-grid", action="store_true")
    variant.add_argument("--rounded-basin-rim", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(recessed_nozzle=args.recessed_nozzle, drain_grid=args.drain_grid,
         rounded_rim=args.rounded_basin_rim)
