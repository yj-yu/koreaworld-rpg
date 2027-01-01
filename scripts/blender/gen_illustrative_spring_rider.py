"""Generate a standalone, unplaced spring rider for Seoul playground scenery.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_spring_rider.py
Blender Z=0 is grade. The rider faces Blender +X (glTF +X).
"""
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-spring-rider-illustrative.glb"
BODY = (0.90, 0.63, 0.16)
BEAK = (0.78, 0.37, 0.12)
COATED_STEEL = (0.23, 0.27, 0.29)
SPRING = (0.31, 0.38, 0.41)
GRIP = (0.14, 0.17, 0.18)


def add_profile(mesh, colors, outline, half_width, color):
    """Extrude an X/Z silhouette with a bevel along its exposed edges."""
    part = bmesh.new()
    left, right = [
        [part.verts.new((x, y, z)) for x, z in outline]
        for y in (-half_width, half_width)
    ]
    part.faces.new(left)
    part.faces.new(right[::-1])
    for index in range(len(left)):
        following = (index + 1) % len(left)
        part.faces.new((left[index], right[index], right[following], left[following]))
    bmesh.ops.recalc_face_normals(part, faces=list(part.faces))
    bmesh.ops.bevel(part, geom=list(part.edges), offset=0.009, segments=1, affect="EDGES")
    add_part(mesh, colors, part, color)


def add_spring(mesh, colors):
    """Sweep a round section along a four-turn helix between the two mounts."""
    turns, steps_per_turn, sides = 4, 10, 6
    radius, wire_radius = 0.081, 0.016
    rise = 0.310
    previous = None
    for step in range(turns * steps_per_turn + 1):
        angle = math.tau * step / steps_per_turn
        radial = Vector((math.cos(angle), math.sin(angle), 0))
        tangent = Vector((-radius * math.sin(angle), radius * math.cos(angle),
                          rise / (math.tau * turns))).normalized()
        across = radial.cross(tangent)
        center = radius * radial + Vector((0, 0, 0.030 + rise * step / (turns * steps_per_turn)))
        ring = []
        for side in range(sides):
            phase = math.tau * side / sides
            vertex = mesh.verts.new(center + wire_radius *
                                    (math.cos(phase) * radial + math.sin(phase) * across))
            colors[vertex] = SPRING
            ring.append(vertex)
        # Both open ends sit inside their respective mounting plates.
        if previous is not None:
            for side in range(sides):
                following = (side + 1) % sides
                mesh.faces.new((previous[side], previous[following],
                                ring[following], ring[side])).smooth = True
        previous = ring


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_cyl(0.137, 0.137, 0.048, 16, (0, 0, 0.024)), COATED_STEEL)
    add_part(mesh, colors, make_cyl(0.107, 0.107, 0.039, 16, (0, 0, 0.3395)), COATED_STEEL)
    add_part(mesh, colors, make_box(0.142, 0.109, 0.045, (0, 0, 0.367)), COATED_STEEL)
    add_spring(mesh, colors)

    # The lowered back creates a seat. The upright head supports the handgrip.
    add_profile(mesh, colors, (
        (-0.351, 0.502), (-0.307, 0.567), (-0.245, 0.555), (-0.213, 0.482),
        (0.015, 0.482), (0.076, 0.528), (0.105, 0.644), (0.157, 0.704),
        (0.231, 0.716), (0.294, 0.680), (0.318, 0.622), (0.283, 0.545),
        (0.202, 0.435), (0.099, 0.383), (-0.180, 0.383), (-0.281, 0.424),
    ), 0.071, BODY)
    add_profile(mesh, colors, (
        (0.272, 0.595), (0.362, 0.595), (0.388, 0.616),
        (0.367, 0.646), (0.282, 0.656),
    ), 0.052, BEAK)

    crosswise = Matrix.Rotation(math.pi / 2, 3, "X")
    for x, z, span, radius in ((0.154, 0.560, 0.302, 0.018),
                                (0.132, 0.427, 0.340, 0.025)):
        add_part(mesh, colors, make_cyl(radius, radius, span, 10,
                                       (x, 0, z), rot=crosswise), GRIP)
    for y in (-0.071, 0.071):
        add_part(mesh, colors, make_cyl(0.013, 0.013, 0.010, 10,
                                       (0.235, y, 0.661), rot=crosswise), GRIP)

    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    finalize_and_export(FILENAME, mesh, colors, roughness=0.70, metallic=0.0,
                        illustrative=True)


if __name__ == "__main__":
    main()
