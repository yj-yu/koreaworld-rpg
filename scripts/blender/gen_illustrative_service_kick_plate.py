"""Export an unplaced, illustrative kick plate for a Seoul market service door."""

import argparse
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export


FILENAME = "seoul-service-kick-plate-illustrative.glb"
WIDTH, HEIGHT, THICKNESS = 0.76, 0.22, 0.003
STEEL = (0.58, 0.60, 0.61)
DRIVE = (0.29, 0.30, 0.31)


def build(blockout):
    mesh = bmesh.new()
    colors = {}

    def rectangle(inset, depth):
        x, y = WIDTH / 2 - inset, HEIGHT / 2 - inset
        return [mesh.verts.new((u, v, depth)) for u, v in
                ((-x, -y), (x, -y), (x, y), (-x, y))]

    def bridge(lower, upper):
        for index in range(len(lower)):
            next_index = (index + 1) % len(lower)
            mesh.faces.new((lower[index], lower[next_index],
                            upper[next_index], upper[index]))

    back = rectangle(0, 0)
    mesh.faces.new(back[::-1])
    if blockout:
        face = rectangle(0, THICKNESS)
        bridge(back, face)
        mesh.faces.new(face)
    else:
        shoulder = rectangle(0, 0.0018)
        face = rectangle(0.0012, THICKNESS)
        bridge(back, shoulder)
        bridge(shoulder, face)

        def circle(x, y, radius, depth):
            return [mesh.verts.new((x + radius * cos(tau * i / 12),
                                    y + radius * sin(tau * i / 12), depth))
                    for i in range(12)]

        openings = []
        for y in (-0.093, 0.093):
            for x in (-0.362, 0, 0.362):
                # The seated head is represented by a shallow annulus around
                # an inset drive. The back of the plate remains closed.
                lip = circle(x, y, 0.0045, THICKNESS)
                head = circle(x, y, 0.0034, 0.0024)
                drive = circle(x, y, 0.0015, 0.00155)
                bridge(lip, head)
                bridge(head, drive)
                mesh.faces.new(drive)
                colors.update(dict.fromkeys(drive, DRIVE))
                openings.append(lip)

        vertices, loops = [], []
        for ring in [face, *openings]:
            loops.append(list(range(len(vertices), len(vertices) + len(ring))))
            vertices.extend(ring)
        _, _, triangles, source_vertices, _, source_faces = delaunay_2d_cdt(
            [vertex.co.xy for vertex in vertices], [], loops, 1, 1e-8)
        for triangle, sources in zip(triangles, source_faces):
            if sources == [0]:
                mesh.faces.new([vertices[source_vertices[index][0]] for index in triangle])

    # Mounting plane at Blender Y=0, face toward -Y (glTF +Z).
    # The origin is centered at the bottom of the back face.
    for vertex in mesh.verts:
        x, height, depth = vertex.co
        vertex.co = (x, -depth, height + HEIGHT / 2)
        colors.setdefault(vertex, STEEL)

    assert all(face.calc_area() > 0 for face in mesh.faces)
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert mesh.calc_volume(signed=True) > 0
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    outputs = parser.add_mutually_exclusive_group()
    outputs.add_argument("--blockout", type=Path, help="Export the plain plate comparison")
    outputs.add_argument("--output", type=Path, help="Override the candidate export path")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = build(blockout=args.blockout is not None)
    output = args.blockout or args.output
    finalize_and_export(str(output.resolve()) if output else FILENAME, mesh, colors,
                        roughness=0.47, metallic=0.78, illustrative=True)


if __name__ == "__main__":
    main()
