"""Export an original, unplaced alley service enclosure in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_service_box.py
Pass -- --slotted-latch to export the recessed-drive variant.
Pass -- --folded-hood to export the recessed drive with a sheet-metal hood.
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

FILENAME = "seoul-alley-service-box-illustrative.glb"
SLOTTED_FILENAME = "seoul-alley-service-box-illustrative-slotted-latch.glb"
FOLDED_FILENAME = "seoul-alley-service-box-illustrative-folded-hood.glb"
COAT = (0.54, 0.59, 0.55)
SEAM = (0.24, 0.27, 0.25)
HARDWARE = (0.37, 0.40, 0.38)


def add_slotted_latch(mesh, colors):
    # Rings progress from the back of the bezel to the floor of the drive.
    # Flatten the slot's long sides without introducing sharp corners.
    sections = (
        (-0.1480, 0.0120, 0.0120, 1, HARDWARE),
        (-0.1520, 0.0120, 0.0120, 1, HARDWARE),
        (-0.1535, 0.0105, 0.0105, 1, HARDWARE),
        (-0.1535, 0.0051, 0.0018, 0.5, HARDWARE),
        (-0.1530, 0.0047, 0.0014, 0.5, HARDWARE),
        (-0.1518, 0.0047, 0.0014, 0.5, SEAM),
    )
    rings = []
    for y, half_width, half_height, exponent, color in sections:
        ring = []
        for side in range(16):
            angle = side * math.tau / 16
            u, v = math.cos(angle), math.sin(angle)
            x = 0.113 + half_width * math.copysign(abs(u) ** exponent, u)
            z = -0.017 + half_height * math.copysign(abs(v) ** exponent, v)
            vertex = mesh.verts.new((x, y, z))
            ring.append(vertex)
            colors[vertex] = color
        rings.append(ring)

    faces = [mesh.faces.new(reversed(rings[0]))]
    for outer, inner in zip(rings, rings[1:]):
        for index in range(len(outer)):
            following = (index + 1) % len(outer)
            faces.append(mesh.faces.new(
                (outer[index], outer[following], inner[following], inner[index])))
    faces.append(mesh.faces.new(rings[-1]))
    bmesh.ops.recalc_face_normals(mesh, faces=faces)


def build(slotted_latch=False, folded_hood=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}

    def box(size, center, color, bevel=0, top_pitch=0):
        part = make_box(*size, center)
        if top_pitch:
            for vertex in part.verts:
                if vertex.co.z > center[2]:
                    vertex.co.z += top_pitch * vertex.co.y
        if bevel:
            bmesh.ops.bevel(part, geom=list(part.edges), offset=bevel,
                           segments=1, affect="EDGES")
        add_part(mesh, colors, part, color)

    # The back is flush to the Y=0 mounting plane, with the door facing -Y.
    roof_pitch = 0.115
    box((0.340, 0.128, 0.438), (0, -0.064, -0.001), COAT,
        bevel=0.004, top_pitch=roof_pitch)
    box((0.320, 0.008, 0.384), (0, -0.130, -0.017), SEAM)
    box((0.304, 0.016, 0.368), (0, -0.141, -0.017), COAT, 0.003)

    # Pitch the cap out from the wall and fold a short drip edge down at the nose.
    hood = bmesh.new()
    profile = [(0, 0.2252), (-0.169, 0.2058), (-0.169, 0.1905),
               (-0.163, 0.1905), (-0.163, 0.1975), (0, 0.2162)]
    if folded_hood:
        # Keep the outside silhouette and fold the lower edge back into a hem.
        profile = [
            (0, 0.2252), (-0.169, 0.2058), (-0.169, 0.1905),
            (-0.163, 0.1905), (-0.163, 0.1925), (-0.167, 0.1925),
            (-0.167, 0.2040), (0, 0.2232),
        ]
        # Two concealed spacers bridge the clearance above the cabinet.
        for x in (-0.118, 0.118):
            box((0.026, 0.029, 0.011), (x, -0.071, 0.210), COAT,
                top_pitch=roof_pitch)
    left, right = [[hood.verts.new((x, y, z)) for y, z in profile]
                   for x in (-0.182, 0.182)]
    hood.faces.new(left)
    hood.faces.new(right)
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        hood.faces.new((left[i], left[j], right[j], right[i]))
    bmesh.ops.recalc_face_normals(hood, faces=list(hood.faces))
    add_part(mesh, colors, hood, COAT)

    for height in (-0.139, 0.106):
        # The center knuckle follows the door. The two outer knuckles
        # attach to the cabinet, leaving narrow gaps around the shared pin.
        hinge_x, hinge_y = -0.158, -0.147
        box((0.021, 0.006, 0.014), (-0.151, hinge_y, height), HARDWARE)
        pin = make_cyl(0.003, 0.003, 0.042, 8, (hinge_x, hinge_y, height))
        add_part(mesh, colors, pin, SEAM)
        knuckle = make_cyl(0.006, 0.006, 0.016, 8, (hinge_x, hinge_y, height))
        add_part(mesh, colors, knuckle, HARDWARE)
        for offset in (-0.0145, 0.0145):
            z = height + offset
            box((0.007, 0.025, 0.009), (hinge_x, -0.135, z), HARDWARE)
            knuckle = make_cyl(0.006, 0.006, 0.010, 8, (hinge_x, hinge_y, z))
            add_part(mesh, colors, knuckle, HARDWARE)

    if slotted_latch or folded_hood:
        add_slotted_latch(mesh, colors)
    else:
        axis = Matrix.Rotation(math.pi / 2, 3, "X")
        bezel = make_cyl(0.012, 0.012, 0.004, 10, (0.113, -0.150, -0.017), rot=axis)
        add_part(mesh, colors, bezel, HARDWARE)
        box((0.009, 0.001, 0.0025), (0.113, -0.152, -0.017), SEAM)

    filename = SLOTTED_FILENAME if slotted_latch else FILENAME
    if folded_hood:
        filename = FOLDED_FILENAME
    finalize_and_export(filename, mesh, colors, roughness=0.73,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--slotted-latch", action="store_true")
    variants.add_argument("--folded-hood", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build(args.slotted_latch, args.folded_hood)
