"""Build an original, unplaced Seoul park bag dispenser. Front is glTF +Z.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_park_bag_dispenser.py
Append -- --eased-base to export the separate beveled-base preview.
Append -- --anchor-washers to export the beveled base with seated washers.
Append -- --folded-bag to export the anchor-washer variant with a folded bag tail.
Append -- --post-saddle to export the folded-bag variant with a rear mounting saddle.
Append -- --paired-saddles to add a second rear mount below the first.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "park-bag-dispenser-illustrative.glb"
GREEN = (0.25, 0.43, 0.34)
STEEL = (0.31, 0.34, 0.33)
INNER = (0.12, 0.17, 0.15)
LABEL = (0.87, 0.86, 0.75)


def cabinet(mesh, colors):
    """Make one closed shell with a tapered draw slot and a recessed back."""
    shell = bmesh.new()
    profiles = (
        # Width, back-to-front depth coordinate, bottom, top
        (0.260, 0.055, 0.900, 1.200),
        (0.270, -0.071, 0.900, 1.200),
        (0.254, -0.084, 0.908, 1.192),
        (0.146, -0.084, 0.990, 1.042),
        (0.132, -0.073, 0.997, 1.035),
        (0.132, -0.046, 0.997, 1.035),
    )
    rings = []
    for width, y, bottom, top in profiles:
        x = width / 2
        rings.append([shell.verts.new(co) for co in
                      ((-x, y, bottom), (x, y, bottom), (x, y, top), (-x, y, top))])
    shell.faces.new(rings[0])
    shell.faces.new(rings[-1])
    for outer, inner in zip(rings, rings[1:]):
        for i, next_i in enumerate((1, 2, 3, 0)):
            shell.faces.new((outer[i], outer[next_i], inner[next_i], inner[i]))
    bmesh.ops.recalc_face_normals(shell, faces=list(shell.faces))
    # Bake a subtle cavity gradient into the vertex colors.
    light_rings = set(v for ring in rings[:-2] for v in ring)
    middle_ring = set(rings[-2])
    shell_colors = [
        GREEN if vertex in light_rings else (0.19, 0.30, 0.24) if vertex in middle_ring else INNER
        for vertex in shell.verts
    ]
    first_vertex = len(mesh.verts)
    add_part(mesh, colors, shell, GREEN)
    mesh.verts.ensure_lookup_table()
    for i, color in enumerate(shell_colors, first_vertex):
        colors[mesh.verts[i]] = color


def rain_cap():
    """Extrude the pitched cap and its folded front drip lip as one piece."""
    profile = (
        (-0.084, 0.009), (0.084, 0.009), (0.084, -0.009),
        (-0.079, -0.009), (-0.079, -0.021), (-0.084, -0.021),
    )
    pitch = Matrix.Rotation(math.radians(5), 3, 'X')
    cap = bmesh.new()
    ends = []
    for x in (-0.147, 0.147):
        end = []
        for y, z in profile:
            vertex = pitch @ Vector((x, y, z))
            vertex.y -= 0.017
            vertex.z += 1.200
            end.append(cap.verts.new(vertex))
        ends.append(end)
        cap.faces.new(end)
    left, right = ends
    for index in range(len(profile)):
        previous = index - 1
        cap.faces.new((left[previous], left[index], right[index], right[previous]))
    bmesh.ops.recalc_face_normals(cap, faces=list(cap.faces))
    return cap


def add_refill_lock(mesh, colors):
    """Seat a chamfered lock bezel with a recessed, dark keyway in the door."""
    lock = bmesh.new()
    keyway = ((0.004, 0), (0.004, 0.001), (0, 0.001), (-0.004, 0.001),
              (-0.004, 0), (-0.004, -0.001), (0, -0.001), (0.004, -0.001))
    circle = [(math.cos(i * math.pi / 4), math.sin(i * math.pi / 4)) for i in range(8)]
    profiles = (
        (-0.083, [(0.011 * x, 0.011 * z) for x, z in circle]),
        (-0.086, [(0.011 * x, 0.011 * z) for x, z in circle]),
        (-0.088, [(0.009 * x, 0.009 * z) for x, z in circle]),
        (-0.088, keyway),
        (-0.085, keyway),
    )
    rings = [[lock.verts.new((x, y, 0.947 + z)) for x, z in profile]
             for y, profile in profiles]
    lock.faces.new(rings[0])
    lock.faces.new(rings[-1])
    for outer, inner in zip(rings, rings[1:]):
        for i, following in enumerate((1, 2, 3, 4, 5, 6, 7, 0)):
            lock.faces.new((outer[i], outer[following], inner[following], inner[i]))
    bmesh.ops.recalc_face_normals(lock, faces=list(lock.faces))

    # Keep the outer face silver and shade the keyway into the bezel.
    first_vertex = len(mesh.verts)
    add_part(mesh, colors, lock, (0.68, 0.70, 0.69))
    mesh.verts.ensure_lookup_table()
    for i in range(first_vertex + 4 * len(keyway), len(mesh.verts)):
        colors[mesh.verts[i]] = (0.09, 0.10, 0.10)


def add_refill_hinges(mesh, colors):
    """Seat two three-knuckle hinges along the left edge of the refill door."""
    axis_x, axis_y = -0.136, -0.085
    for z in (0.956, 1.149):
        pin = make_cyl(0.0033, 0.0033, 0.042, 8, (axis_x, axis_y, z))
        add_part(mesh, colors, pin, (0.49, 0.51, 0.48))

        # The outer knuckles attach to the cabinet side and the middle one
        # attaches to the front leaf. The pin is visible in the two gaps.
        for offset in (-0.013, 0, 0.013):
            knuckle = make_cyl(0.0065, 0.0065, 0.012, 8, (axis_x, axis_y, z + offset))
            add_part(mesh, colors, knuckle, STEEL, smooth=True)
        for offset in (-0.013, 0.013):
            leaf = make_box(0.003, 0.030, 0.011, (-0.134, -0.069, z + offset))
            add_part(mesh, colors, leaf, STEEL)
        leaf = make_box(0.025, 0.004, 0.011, (-0.122, -0.085, z))
        add_part(mesh, colors, leaf, STEEL)


def add_folded_bag(mesh, colors):
    """Run a thin, creased bag tail from the back of the draw slot over its sill."""
    bag = bmesh.new()
    # Each row runs left to right. The middle vertex defines the fold ridge.
    sections = (
        ((-0.025, -0.045, 1.019), (0.002, -0.045, 1.022), (0.032, -0.045, 1.017)),
        ((-0.024, -0.081, 1.011), (0.004, -0.087, 1.014), (0.034, -0.081, 1.009)),
        ((-0.023, -0.093, 0.995), (0.006, -0.101, 0.998), (0.031, -0.092, 0.995)),
        ((-0.019, -0.095, 0.975), (0.008, -0.099, 0.979), (0.030, -0.091, 0.983)),
    )
    rims = []
    for offset in (0, 0.0004):
        rows = [[bag.verts.new((x, y + offset, z - offset)) for x, y, z in section]
                for section in sections]
        for upper, lower in zip(rows, rows[1:]):
            for i in range(2):
                bag.faces.new((upper[i], upper[i + 1], lower[i + 1]))
                bag.faces.new((upper[i], lower[i + 1], lower[i]))
        rims.append(rows[0] + [row[-1] for row in rows[1:-1]] +
                    rows[-1][::-1] + [row[0] for row in reversed(rows[1:-1])])
    front, back = rims
    for i in range(len(front)):
        bag.faces.new((front[i - 1], front[i], back[i], back[i - 1]))
    bmesh.ops.recalc_face_normals(bag, faces=list(bag.faces))
    add_part(mesh, colors, bag, (0.20, 0.24, 0.22))


def add_post_saddle(mesh, colors, height):
    """Wrap the rear of the square post and seat both flanges on the cabinet."""
    saddle = bmesh.new()
    # Plan section. The open side faces the cabinet at y=0.055 m.
    profile = (
        (-0.065, 0.054), (-0.065, 0.060), (-0.031, 0.060),
        (-0.031, 0.063), (-0.027, 0.067), (0.027, 0.067),
        (0.031, 0.063), (0.031, 0.060), (0.065, 0.060),
        (0.065, 0.054), (0.024, 0.054), (0.024, 0.059),
        (-0.024, 0.059), (-0.024, 0.054),
    )
    bottom, top = [
        [saddle.verts.new((x, y, z)) for x, y in profile]
        for z in (height - 0.019, height + 0.019)
    ]
    saddle.faces.new(bottom)
    saddle.faces.new(top)
    for index in range(len(profile)):
        saddle.faces.new((bottom[index - 1], bottom[index], top[index], top[index - 1]))
    bmesh.ops.recalc_face_normals(saddle, faces=list(saddle.faces))
    add_part(mesh, colors, saddle, (0.37, 0.40, 0.39))

    rearward = Matrix.Rotation(-math.pi / 2, 3, 'X')
    for x in (-0.048, 0.048):
        # Sink the base of each hex head into its flange.
        head = make_cyl(0.007, 0.006, 0.004, 6, (x, 0.061, height),
                        rearward, cap_bot=False)
        add_part(mesh, colors, head, (0.59, 0.61, 0.60))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--eased-base", action="store_true")
    variants.add_argument("--anchor-washers", action="store_true")
    variants.add_argument("--folded-bag", action="store_true")
    variants.add_argument("--post-saddle", action="store_true")
    variants.add_argument("--paired-saddles", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    clear_scene()
    mesh, colors = bmesh.new(), {}

    base = make_box(0.18, 0.18, 0.012, (0, 0.035, 0.006))
    filename = FILENAME
    post_saddle = args.post_saddle or args.paired_saddles
    folded_bag = args.folded_bag or post_saddle
    anchor_washers = args.anchor_washers or folded_bag
    if args.eased_base or anchor_washers:
        # Ease the exposed upper perimeter and retain the full ground contact face.
        top_edges = [edge for edge in base.edges if all(v.co.z > 0 for v in edge.verts)]
        bmesh.ops.bevel(base, geom=top_edges, offset=0.0025, segments=1, affect='EDGES')
        filename = "park-bag-dispenser-illustrative-eased-base.glb"
    if anchor_washers:
        filename = "park-bag-dispenser-illustrative-anchor-washers.glb"
    if folded_bag:
        filename = "park-bag-dispenser-illustrative-folded-bag.glb"
    if args.post_saddle:
        filename = "park-bag-dispenser-illustrative-post-saddle.glb"
    if args.paired_saddles:
        filename = "park-bag-dispenser-illustrative-paired-saddles.glb"
    add_part(mesh, colors, base, STEEL)
    # The post enters both the base plate and the back of the cabinet.
    add_part(mesh, colors, make_box(0.05, 0.05, 1.06, (0, 0.035, 0.54)), STEEL)
    for x in (-0.062, 0.062):
        for y in (-0.027, 0.097):
            if anchor_washers:
                # Bury the open washer underside in the plate and the head
                # underside in the washer. Keep the original top elevation.
                washer = make_cyl(0.011, 0.011, 0.002, 12, (x, y, 0.0125),
                                  cap_bot=False)
                add_part(mesh, colors, washer, (0.60, 0.62, 0.61))
                head = make_cyl(0.009, 0.007, 0.0045, 6, (x, y, 0.01525),
                                cap_bot=False)
            else:
                head = make_cyl(0.009, 0.007, 0.007, 6, (x, y, 0.014), cap_bot=False)
            add_part(mesh, colors, head, (0.51, 0.53, 0.50))

    cabinet(mesh, colors)
    add_part(mesh, colors, rain_cap(), GREEN)
    add_refill_lock(mesh, colors)
    add_refill_hinges(mesh, colors)

    if post_saddle:
        add_post_saddle(mesh, colors, 1.035)
    if args.paired_saddles:
        # Keep both flanges on the cabinet back and span the lower half.
        add_post_saddle(mesh, colors, 0.935)

    if folded_bag:
        add_folded_bag(mesh, colors)
    else:
        tab = Matrix.Rotation(math.radians(-14), 3, 'X')
        add_part(mesh, colors, make_box(0.056, 0.003, 0.042, (0.009, -0.076, 1.005), tab),
                 (0.50, 0.67, 0.49))

    # Original paw pictogram in geometry, with its bases seated in the front face.
    forward = Matrix.Rotation(math.pi / 2, 3, 'X')
    for x, z, radius in ((0, 1.101, 0.016), (-0.023, 1.117, 0.007),
                         (-0.009, 1.131, 0.008), (0.009, 1.131, 0.008),
                         (0.023, 1.117, 0.007)):
        pad = make_cyl(radius, radius, 0.003, 10, (x, -0.084, z), forward, cap_bot=False)
        add_part(mesh, colors, pad, LABEL)

    finalize_and_export(filename, mesh, colors, roughness=0.70, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
