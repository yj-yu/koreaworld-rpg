"""Generate an unplaced Seoul façade downspout in meters.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_downspout.py
Append -- --cleanout to export the separate closed cleanout variant.
Append -- --split-clamps to export the separate two-piece clamp variant.
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-facade-downspout-illustrative.glb"
CLEANOUT_FILENAME = "seoul-facade-downspout-illustrative-cleanout.glb"
CLAMP_FILENAME = "seoul-facade-downspout-illustrative-split-clamps.glb"
PIPE = (0.32, 0.35, 0.36)
BAND = (0.25, 0.28, 0.29)
FASTENER = (0.41, 0.43, 0.43)
PIPE_CHAMFER = 0.005


def rectangular_tube(sections, half_width, half_depth, thickness, *, chamfer=0.0):
    """Build a hollow shell from rings with optional profile expansion in meters."""
    mesh = bmesh.new()

    def make_rings(width, depth, corner):
        rings = []
        for offset, elevation, angle_degrees, *profile in sections:
            expansion = profile[0] if profile else 0
            ring_width = width + expansion
            ring_depth = depth + expansion
            # Stretch the miter section to preserve the bore through the bend.
            angle = math.radians(angle_degrees)
            stretch = 1 / math.cos(angle) if angle_degrees == 22.5 else 1
            w, d = ring_width, ring_depth
            if corner:
                outline = ((-w + corner, -d), (w - corner, -d),
                           (w, -d + corner), (w, d - corner),
                           (w - corner, d), (-w + corner, d),
                           (-w, d - corner), (-w, -d + corner))
            else:
                outline = ((-w, -d), (w, -d), (w, d), (-w, d))
            rings.append([
                mesh.verts.new((x, -offset + depth_pos * stretch * math.cos(angle),
                                elevation - depth_pos * stretch * math.sin(angle)))
                for x, depth_pos in outline
            ])
        return rings

    def bridge(first, second):
        for i in range(len(first)):
            j = (i + 1) % len(first)
            mesh.faces.new((first[i], first[j], second[j], second[i]))

    # Offset the diagonal by the same wall thickness as the four flat faces.
    inner_corner = chamfer - thickness * (2 - math.sqrt(2)) if chamfer else 0
    outside = make_rings(half_width, half_depth, chamfer)
    bore = make_rings(half_width - thickness, half_depth - thickness, inner_corner)
    for rings in (outside, bore):
        for first, second in zip(rings, rings[1:]):
            bridge(first, second)
    bridge(outside[0], bore[0])
    bridge(outside[-1], bore[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def add_cleanout(mesh, colors, wall_normal):
    """Seat a removable, closed cover against the flat face of the pipe."""
    height = 0.88
    pipe_front = -0.105
    # A dark backing extends 2 mm past the cover to define its perimeter.
    add_part(mesh, colors, make_box(0.080, 0.004, 0.206,
                                   (0, pipe_front, height)), BAND)
    cover = make_box(0.076, 0.006, 0.202, (0, pipe_front - 0.004, height))
    bmesh.ops.bevel(cover, geom=list(cover.edges), offset=0.0015,
                   segments=1, affect='EDGES')
    add_part(mesh, colors, cover, (0.36, 0.39, 0.40))
    for offset in (-0.079, 0.079):
        head = make_cyl(0.005, 0.004, 0.003, 6,
                        (0, pipe_front - 0.008, height + offset), rot=wall_normal)
        add_part(mesh, colors, head, FASTENER)


def add_split_clamp(mesh, colors, height, wall_normal):
    """Form two sheet-metal jaws with flared ears and exposed screw heads."""
    def half_outline(width, depth, corner, ear_depth):
        return [(width, ear_depth), (width, depth - corner),
                (width - corner, depth), (-width + corner, depth),
                (-width, depth - corner), (-width, ear_depth)]

    outer = half_outline(0.051, 0.044, 0.009, 0.005)
    inner = half_outline(0.046, 0.039, 0.009 - 0.005 * (2 - math.sqrt(2)), 0.001)
    # Turn each end outward to form a 12 mm fastening ear.
    outline = [(0.063, 0.001), *inner, (-0.063, 0.001),
               (-0.063, 0.005), *reversed(outer), (0.063, 0.005)]
    for side in (-1, 1):
        jaw = bmesh.new()
        lower, upper = [
            [jaw.verts.new((x, -0.065 + side * depth, z)) for x, depth in outline]
            for z in (height - 0.014, height + 0.014)
        ]
        jaw.faces.new(lower[::-1])
        jaw.faces.new(upper)
        for index in range(len(outline)):
            following = (index + 1) % len(outline)
            jaw.faces.new((lower[index], lower[following], upper[following], upper[index]))
        bmesh.ops.recalc_face_normals(jaw, faces=list(jaw.faces))
        add_part(mesh, colors, jaw, BAND)
    for x in (-0.057, 0.057):
        add_part(mesh, colors, make_cyl(0.002, 0.002, 0.012, 8,
                                       (x, -0.065, height), rot=wall_normal), FASTENER)
        add_part(mesh, colors, make_cyl(0.004, 0.0035, 0.003, 6,
                                       (x, -0.071, height), rot=wall_normal), FASTENER)


def main(*, cleanout=False, split_clamps=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Wall plane Y=0; the exterior faces -Y in Blender (+Z after export).
    # The reduced end of the straight run nests inside the elbow's flared mouth.
    # Open rings preserve the bore through the 40 mm overlap.
    add_part(mesh, colors, rectangular_tube(
        [(0.065, 2.50, 0), (0.065, 0.468, 0), (0.065, 0.461, 0, -0.004),
         (0.065, 0.425, 0, -0.004)],
        half_width=0.047, half_depth=0.040, thickness=0.003, chamfer=PIPE_CHAMFER), PIPE)
    # The bottom leg descends and projects 135 mm from the bend at 45 degrees.
    # Flare the last 10 mm outward, then turn the rim back slightly to give
    # the cut edge a formed lip while leaving the discharge opening clear.
    add_part(mesh, colors, rectangular_tube(
        [(0.065, 0.465, 0, 0.003), (0.065, 0.453, 0, 0.003),
         (0.065, 0.443, 0), (0.065, 0.285, 22.5),
         (0.193, 0.157, 45), (0.198, 0.152, 45, 0.005),
         (0.200, 0.150, 45, 0.003)],
        half_width=0.047, half_depth=0.040, thickness=0.003, chamfer=PIPE_CHAMFER), PIPE)

    wall_normal = Matrix.Rotation(math.pi / 2, 3, 'X')
    for height in (0.61, 1.48, 2.35):
        # Form the strap around the clipped pipe corners. The bore overlaps
        # the pipe slightly so the band seats without a visible corner gap.
        if split_clamps:
            add_split_clamp(mesh, colors, height, wall_normal)
        else:
            add_part(mesh, colors, rectangular_tube(
                [(0.065, height + 0.014, 0), (0.065, height - 0.014, 0)],
                half_width=0.051, half_depth=0.044, thickness=0.005,
                chamfer=0.009), BAND)
        # The plate sits flush to the wall. Its ears expose the anchor heads
        # beside the collar, and the bridge seats into the back of the collar.
        add_part(mesh, colors, make_box(0.148, 0.005, 0.030, (0, -0.0025, height)), BAND)
        add_part(mesh, colors, make_box(0.046, 0.020, 0.022, (0, -0.013, height)), BAND)
        for x in (-0.063, 0.063):
            head = make_cyl(0.006, 0.005, 0.005, 6, (x, -0.0065, height),
                            rot=wall_normal, cap_bot=False)
            add_part(mesh, colors, head, FASTENER)

    if cleanout:
        add_cleanout(mesh, colors, wall_normal)
    filename = CLEANOUT_FILENAME if cleanout else FILENAME
    if split_clamps:
        filename = CLAMP_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.69, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--cleanout", action="store_true")
    variant.add_argument("--split-clamps", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(cleanout=args.cleanout, split_clamps=args.split_clamps)
