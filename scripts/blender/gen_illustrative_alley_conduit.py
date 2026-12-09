"""Export an original, unplaced Seoul alley conduit bend in meters.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_alley_conduit.py
"""
import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export, make_cyl

FILENAME = "seoul-alley-conduit-illustrative.glb"
PIPE_RADIUS = 0.016
BEND_RADIUS = 0.105
CROSS_SECTION = 12
PIPE = (0.52, 0.54, 0.53)
STRAP = (0.61, 0.62, 0.59)
FASTENER = (0.39, 0.41, 0.40)


def bridge(mesh, first, second, smooth=False):
    for index in range(len(first)):
        previous = index - 1
        face = mesh.faces.new((first[previous], first[index], second[index], second[previous]))
        face.smooth = smooth


def pipe_mesh():
    # The sweep lies in the wall plane XZ, starting upward and turning right.
    # Each section uses the local in-plane normal and the fixed depth axis.
    stations = [(0, -0.260, 0)]
    for index in range(9):
        turn = pi * index / 16
        stations.append((BEND_RADIUS * (1 - cos(turn)), BEND_RADIUS * sin(turn), turn))
    stations.append((0.350, BEND_RADIUS, pi / 2))

    mesh = bmesh.new()

    def rings(radius):
        result = []
        for x, z, turn in stations:
            ring = []
            for index in range(CROSS_SECTION):
                angle = tau * index / CROSS_SECTION
                offset = radius * cos(angle)
                ring.append(mesh.verts.new((x + offset * cos(turn),
                                            -PIPE_RADIUS + radius * sin(angle),
                                            z - offset * sin(turn))))
            result.append(ring)
        return result

    outer = rings(PIPE_RADIUS)
    inner = rings(PIPE_RADIUS - 0.002)
    for first, second in zip(outer, outer[1:]):
        bridge(mesh, first, second, smooth=True)
    for first, second in zip(inner, inner[1:]):
        bridge(mesh, second, first, smooth=True)
    bridge(mesh, inner[0], outer[0])
    bridge(mesh, outer[-1], inner[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    for edge in mesh.edges:
        edge.smooth = all(face.smooth for face in edge.link_faces)
    return mesh


def add_saddle(mesh, colors, x, z, horizontal=False):
    # Two flat ears meet the wall (Blender Y=0). Between them the stamped
    # strap wraps the exposed half of the conduit.
    width = 0.046
    thickness = 0.003
    clearance = PIPE_RADIUS - 0.0006
    def arch(radius, shoulder, floor):
        points = [(-width, floor), (-shoulder, floor)]
        for index in range(9):
            angle = pi * index / 8
            points.append((-radius * cos(angle), -PIPE_RADIUS - radius * sin(angle)))
        return points + [(shoulder, floor), (width, floor)]

    inner = arch(clearance, 0.023, 0)
    outer = arch(clearance + thickness, 0.025, -thickness)

    def location(offset, depth, along):
        if horizontal:
            return (x + along, depth, z + offset)
        return (x + offset, depth, z + along)

    strap = bmesh.new()
    profile = inner + outer[::-1]
    first, second = [
        [strap.verts.new(location(offset, depth, along)) for offset, depth in profile]
        for along in (-0.011, 0.011)
    ]
    bridge(strap, first, second)
    strap.faces.new(first[::-1])
    strap.faces.new(second)
    bmesh.ops.recalc_face_normals(strap, faces=list(strap.faces))
    add_part(mesh, colors, strap, STRAP)

    facing = Matrix.Rotation(pi / 2, 3, "X")
    for offset in (-0.033, 0.033):
        head = make_cyl(0.006, 0.005, 0.004, 6, location(offset, -0.0045, 0), rot=facing)
        add_part(mesh, colors, head, FASTENER)


def build():
    clear_scene()
    mesh, colors = pipe_mesh(), {}
    colors.update((vertex, PIPE) for vertex in mesh.verts)
    add_saddle(mesh, colors, 0, -0.157)
    add_saddle(mesh, colors, 0.248, BEND_RADIUS, horizontal=True)
    finalize_and_export(FILENAME, mesh, colors, roughness=0.58,
                        metallic=0.35, illustrative=True)


if __name__ == "__main__":
    build()
