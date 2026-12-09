"""Generate an unplaced Seoul façade downspout in meters.

blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_illustrative_downspout.py
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_box, make_cyl

FILENAME = "seoul-facade-downspout-illustrative.glb"
PIPE = (0.32, 0.35, 0.36)
BAND = (0.25, 0.28, 0.29)
FASTENER = (0.41, 0.43, 0.43)


def rectangular_tube(sections, half_width, half_depth, thickness):
    """Build a hollow shell from rings with optional profile expansion in meters."""
    mesh = bmesh.new()

    def make_rings(width, depth):
        rings = []
        for offset, elevation, angle_degrees, *profile in sections:
            expansion = profile[0] if profile else 0
            ring_width = width + expansion
            ring_depth = depth + expansion
            # Stretch the miter section to preserve the bore through the bend.
            angle = math.radians(angle_degrees)
            miter_depth = ring_depth / math.cos(angle) if angle_degrees == 22.5 else ring_depth
            rings.append([
                mesh.verts.new((x, -offset + d * math.cos(angle),
                                elevation - d * math.sin(angle)))
                for x, d in ((-ring_width, -miter_depth), (ring_width, -miter_depth),
                             (ring_width, miter_depth), (-ring_width, miter_depth))
            ])
        return rings

    def bridge(first, second):
        for i in range(4):
            j = (i + 1) % 4
            mesh.faces.new((first[i], first[j], second[j], second[i]))

    outside = make_rings(half_width, half_depth)
    bore = make_rings(half_width - thickness, half_depth - thickness)
    for rings in (outside, bore):
        for first, second in zip(rings, rings[1:]):
            bridge(first, second)
    bridge(outside[0], bore[0])
    bridge(outside[-1], bore[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Wall plane Y=0; the exterior faces -Y in Blender (+Z after export).
    # The reduced end of the straight run nests inside the elbow's flared mouth.
    # Open rings preserve the bore through the 40 mm overlap.
    add_part(mesh, colors, rectangular_tube(
        [(0.065, 2.50, 0), (0.065, 0.468, 0), (0.065, 0.461, 0, -0.004),
         (0.065, 0.425, 0, -0.004)],
        half_width=0.047, half_depth=0.040, thickness=0.003), PIPE)
    # The bottom leg descends and projects 135 mm from the bend at 45 degrees.
    add_part(mesh, colors, rectangular_tube(
        [(0.065, 0.465, 0, 0.003), (0.065, 0.453, 0, 0.003),
         (0.065, 0.443, 0), (0.065, 0.285, 22.5), (0.200, 0.150, 45)],
        half_width=0.047, half_depth=0.040, thickness=0.003), PIPE)

    wall_normal = Matrix.Rotation(math.pi / 2, 3, 'X')
    for height in (0.61, 1.48, 2.35):
        add_part(mesh, colors, rectangular_tube(
            [(0.065, height + 0.014, 0), (0.065, height - 0.014, 0)],
            half_width=0.051, half_depth=0.044, thickness=0.005), BAND)
        # The plate sits flush to the wall. Its ears expose the anchor heads
        # beside the collar, and the bridge seats into the back of the collar.
        add_part(mesh, colors, make_box(0.148, 0.005, 0.030, (0, -0.0025, height)), BAND)
        add_part(mesh, colors, make_box(0.046, 0.020, 0.022, (0, -0.013, height)), BAND)
        for x in (-0.063, 0.063):
            head = make_cyl(0.006, 0.005, 0.005, 6, (x, -0.0065, height),
                            rot=wall_normal, cap_bot=False)
            add_part(mesh, colors, head, FASTENER)

    finalize_and_export(FILENAME, mesh, colors, roughness=0.69, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
