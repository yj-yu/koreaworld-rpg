"""Generate a standalone illustrative Seoul market hand truck (Blender, metres)."""

import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl,
)

FILENAME = "seoul-market-hand-truck-illustrative.glb"
PAINT = (0.20, 0.39, 0.34)
STEEL = (0.42, 0.44, 0.43)
RUBBER = (0.15, 0.16, 0.16)
WHEEL_AXIS = Matrix.Rotation(math.pi / 2, 3, "Y")


def make_handle():
    """Sweep a tube up the uprights and around the two rounded grip corners."""
    mesh = bmesh.new()
    path = [(-0.173, 0.10), (-0.173, 0.77)]
    for side, angles in ((-1, (180, 150, 120, 90)), (1, (90, 60, 30, 0))):
        for degrees in angles:
            angle = math.radians(degrees)
            path.append((side * 0.121 + 0.052 * math.cos(angle),
                         0.95 + 0.052 * math.sin(angle)))
    path.extend(((0.173, 0.77), (0.173, 0.10)))

    rings = []
    for i, (x, z) in enumerate(path):
        before = path[max(0, i - 1)]
        after = path[min(len(path) - 1, i + 1)]
        tangent = Vector((after[0] - before[0], after[1] - before[1])).normalized()
        y = 0.09 * max(0.0, (z - 0.77) / (1.002 - 0.77))
        ring = []
        for step in range(8):
            angle = math.tau * step / 8
            radial = 0.015 * math.cos(angle)
            ring.append(mesh.verts.new((x + radial * tangent.y,
                                        y + 0.015 * math.sin(angle),
                                        z - radial * tangent.x)))
        rings.append(ring)

    for lower, upper in zip(rings, rings[1:]):
        for i in range(8):
            j = (i + 1) % 8
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(rings[0][::-1])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def build():
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, make_handle(), PAINT, smooth=True)

    # Front is Blender -Y. The toe and tires share the ground plane.
    toe = make_box(0.36, 0.255, 0.025, (0, -0.0945, 0.0125))
    bmesh.ops.bevel(toe, geom=list(toe.edges), offset=0.003, segments=1,
                   affect="EDGES")
    add_part(mesh, colors, toe, STEEL)
    for z in (0.16, 0.37, 0.59, 0.78):
        add_part(mesh, colors, make_box(0.328, 0.027, 0.032, (0, 0, z)), PAINT)

    axle = make_cyl(0.014, 0.014, 0.49, 8, (0, 0.09, 0.09), rot=WHEEL_AXIS)
    add_part(mesh, colors, axle, STEEL)
    for side in (-1, 1):
        add_part(mesh, colors,
                 make_box(0.028, 0.039, 0.120, (side * 0.162, 0, 0.080)), PAINT)
        add_part(mesh, colors,
                 make_box(0.026, 0.118, 0.045, (side * 0.173, 0.047, 0.091)), PAINT)
        tire = make_cyl(0.09, 0.09, 0.056, 16, (side * 0.222, 0.09, 0.09),
                        rot=WHEEL_AXIS)
        # Round the molded rubber shoulders while keeping the running surface
        # at the original radius and the hub seated against the sidewall.
        shoulder_edges = [edge for edge in tire.edges
                          if abs(edge.verts[0].co.x - edge.verts[1].co.x) < 1e-6]
        bmesh.ops.bevel(tire, geom=shoulder_edges, offset=0.010, segments=2,
                       affect="EDGES")
        add_part(mesh, colors, tire, RUBBER)
        hub = make_cyl(0.057, 0.057, 0.008, 16, (side * 0.250, 0.09, 0.09),
                       rot=WHEEL_AXIS)
        add_part(mesh, colors, hub, (0.58, 0.56, 0.50))
        cap = make_cyl(0.021, 0.021, 0.009, 8, (side * 0.256, 0.09, 0.09),
                       rot=WHEEL_AXIS)
        add_part(mesh, colors, cap, STEEL)
    return mesh, colors


if __name__ == "__main__":
    clear_scene()
    cart, vertex_colors = build()
    finalize_and_export(FILENAME, cart, vertex_colors, roughness=0.66, metallic=0,
                        illustrative=True)
