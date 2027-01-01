"""Generate a fictional Seoul service-frontage dock bumper in background Blender.

Pass -- --satin-hardware to export the standalone material variant.
"""

import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_street_furniture import (
    add_part, clear_scene, finalize_and_export, make_cyl,
)

FILENAME = "seoul-dock-bumper-illustrative.glb"
WASHER = (0.40, 0.42, 0.42)
FASTENER = (0.44, 0.46, 0.45)


def ring_solid(sections):
    """Join matching polygon rings into a capped solid."""
    shell = bmesh.new()
    rings = [[shell.verts.new(point) for point in section] for section in sections]
    shell.faces.new(rings[0][::-1])
    for left, right in zip(rings, rings[1:]):
        for i in range(len(left)):
            j = (i + 1) % len(left)
            shell.faces.new((left[i], left[j], right[j], right[i]))
    shell.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(shell, faces=list(shell.faces))
    return shell


def rubber_stack():
    # Eight vertical laminations. Recessed seam rings keep the core continuous.
    sections = [(-0.20, 0)]
    for seam in range(1, 8):
        x = -0.20 + seam * 0.05
        sections.extend(((x - 0.0015, 0), (x, 0.002), (x + 0.0015, 0)))
    sections.append((0.20, 0))
    rings = []
    for x, inset in sections:
        front, back = -0.12 + inset, -0.008 - inset
        bottom, top = 0.007 + inset, 0.233 - inset
        clip = 0.007
        rings.append([
            (x, y, z) for y, z in (
                (front + clip, bottom), (back - clip, bottom),
                (back, bottom + clip), (back, top - clip),
                (back - clip, top), (front + clip, top),
                (front, top - clip), (front, bottom + clip),
            )
        ])
    return ring_solid(rings)


def rubber_finish(x):
    """Shade the existing grooves and give each recycled pad a charcoal tone."""
    pad_tones = (0.210, 0.232, 0.199, 0.221, 0.206, 0.229, 0.202, 0.218)
    pad_position = (x + 0.20) / 0.05
    seam = round(pad_position)
    if 0 < seam < len(pad_tones) and abs(pad_position - seam) < 1e-5:
        return (0.145, 0.145, 0.140)
    tone = pad_tones[min(len(pad_tones) - 1, max(0, math.floor(pad_position)))]
    return (tone, tone, tone - 0.01)


def main(anchor_washers=False, satin_hardware=False):
    anchor_washers = anchor_washers or satin_hardware
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_part(mesh, colors, rubber_stack(), (0.21, 0.21, 0.20))
    if anchor_washers:
        for vertex in mesh.verts:
            colors[vertex] = rubber_finish(vertex.co.x)

    # Blender Y=0 is the wall plane. The rubber projects toward -Y.
    profile = ((0.20, -0.095), (0.209, -0.095), (0.209, -0.009),
               (0.26, -0.009), (0.26, 0), (0.20, 0))
    anchor_axis = Matrix.Rotation(math.pi / 2, 3, "X")
    for side in (-1, 1):
        angle = ring_solid([
            [(side * x, y, z) for x, y in profile] for z in (0, 0.24)
        ])
        bmesh.ops.bevel(angle, geom=list(angle.edges), offset=0.0015,
                        segments=1, affect="EDGES")
        add_part(mesh, colors, angle, (0.31, 0.34, 0.34))

        tie_axis = Matrix.Rotation(side * math.pi / 2, 3, "Y")
        for z in (0.048, 0.192):
            anchor_x = side * 0.235
            anchor_y = -0.0115
            if anchor_washers:
                # Seat the washer into the wall-facing flange. Its narrower
                # outer face leaves a tapered rim around the visible hex head.
                washer = make_cyl(0.014, 0.0135, 0.003, 12,
                                  (anchor_x, -0.010, z), rot=anchor_axis)
                add_part(mesh, colors, washer, WASHER)
                anchor_y = -0.014
            anchor = make_cyl(0.010, 0.0085, 0.006, 6,
                              (anchor_x, anchor_y, z), rot=anchor_axis)
            tie_end = make_cyl(0.010, 0.0085, 0.007, 6,
                               (side * 0.212, -0.067, z), rot=tie_axis)
            for head in (anchor, tie_end):
                add_part(mesh, colors, head, FASTENER)

    filename = FILENAME
    if anchor_washers:
        filename = "seoul-dock-bumper-illustrative-anchor-washers.glb"
    finishes = ()
    if satin_hardware:
        filename = "seoul-dock-bumper-illustrative-satin-hardware.glb"
        finishes = (
            ("SatinSteel", {"roughness": 0.38, "metallic": 0.82}, (WASHER, FASTENER)),
        )
    finalize_and_export(filename, mesh, colors, roughness=0.83,
                        metallic=0.0, illustrative=True, surface_finishes=finishes)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(anchor_washers="--anchor-washers" in args,
         satin_hardware="--satin-hardware" in args)
