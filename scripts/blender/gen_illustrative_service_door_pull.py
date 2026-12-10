"""Generate an original recessed pull for an unplaced Seoul alley service door.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_service_door_pull.py
"""
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export


FILENAME = "seoul-service-door-pull-illustrative.glb"
# X/Z span, corner radius, depth, vertical offset and sRGB shade, in profile order.
# The mounting plane is Y=0 and the visible face points toward Blender -Y.
FLANGE = (
    (0.132, 0.058, 0.008, 0.0, 0.0, 0.21),
    (0.132, 0.058, 0.008, -0.002, 0.0, 0.28),
    (0.128, 0.054, 0.006, -0.004, 0.0, 0.34),
    (0.100, 0.034, 0.006, -0.004, -0.004, 0.34),
)
POCKET = (
    (0.096, 0.030, 0.006, -0.001, -0.004, 0.31),
    # The deeper cup rises behind the upper lip to leave room to hook fingers.
    (0.092, 0.040, 0.007, 0.010, 0.003, 0.25),
    (0.082, 0.032, 0.007, 0.022, 0.004, 0.24),
    (0.074, 0.024, 0.006, 0.026, 0.004, 0.26),
)
REAR = (
    (0.102, 0.048, 0.008, 0.0, 0.003, 0.21),
    (0.096, 0.046, 0.008, 0.013, 0.004, 0.21),
    (0.082, 0.032, 0.007, 0.028, 0.004, 0.21),
)


def rounded_loop(mesh, colors, profile):
    width, height, radius, depth, offset, shade = profile
    loop = []
    for corner, (x_sign, z_sign) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        center_x = x_sign * (width / 2 - radius)
        center_z = offset + z_sign * (height / 2 - radius)
        for segment in range(4):
            angle = (corner + segment / 3) * pi / 2
            vertex = mesh.verts.new((center_x + radius * cos(angle), depth,
                                     center_z + radius * sin(angle)))
            colors[vertex] = (shade * 0.94, shade * 0.98, shade)
            loop.append(vertex)
    return loop


def build_pull(profiles, rear_profiles):
    mesh, colors = bmesh.new(), {}
    front = [rounded_loop(mesh, colors, profile) for profile in profiles]
    back = [front[0], *(rounded_loop(mesh, colors, profile) for profile in rear_profiles)]
    for inner, outer in ((front, False), (back, True)):
        for start, end in zip(inner, inner[1:]):
            for index in range(len(start)):
                following = (index + 1) % len(start)
                face = (start[index], start[following], end[following], end[index])
                mesh.faces.new(face[::-1] if outer else face)
        mesh.faces.new(inner[-1] if outer else inner[-1][::-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    bmesh.ops.triangulate(mesh, faces=list(mesh.faces))
    return mesh, colors


def main():
    clear_scene()
    mesh, colors = build_pull(FLANGE + POCKET, REAR)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.64, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
