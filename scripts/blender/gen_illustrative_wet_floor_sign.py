"""Export an illustrative, unplaced Seoul market cleaning sign.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wet_floor_sign.py
"""
import sys
from math import cos, hypot, sin, tau
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-wet-floor-sign-illustrative.glb"
YELLOW = (0.96, 0.73, 0.075)
INK = (0.16, 0.13, 0.095)
RED = (0.57, 0.11, 0.065)
HEIGHT = 0.595


def on_leaf(x, z, offset, side):
    return x, side * (0.169 - 0.245 * z + offset), z


def leaf(mesh, colors, side, blockout):
    """Extrude a tapered panel with a carry slot and two molded feet."""
    rows = (0.0, 0.054, 0.503, 0.548, HEIGHT)
    vertices = {}
    edges = {}

    def vertex(col, row, offset):
        key = col, row, offset
        if key not in vertices:
            z = rows[row]
            half_width = 0.151 - 0.041 * z / HEIGHT
            x = (-half_width, -0.054, 0.054, half_width)[col]
            vertices[key] = mesh.verts.new(on_leaf(x, z, offset, side))
        return vertices[key]

    front, rear = 0.009, -0.009
    for row in range(len(rows) - 1):
        for col in range(3):
            if not blockout and (col, row) in ((1, 0), (1, 2)):
                # The carry opening lies between the 0.503 and 0.548 m rows.
                continue
            cell = [(col, row), (col + 1, row), (col + 1, row + 1), (col, row + 1)]
            mesh.faces.new([vertex(*key, front) for key in cell])
            mesh.faces.new([vertex(*key, rear) for key in reversed(cell)])
            for a, b in zip(cell, cell[1:] + cell[:1]):
                if (b, a) in edges:
                    del edges[b, a]
                else:
                    edges[a, b] = True
    for a, b in edges:
        mesh.faces.new([vertex(*b, front), vertex(*a, front),
                        vertex(*a, rear), vertex(*b, rear)])

    leaf_vertices = set(vertices.values())
    if not blockout:
        mesh.normal_update()
        sharp_edges = [edge for edge in mesh.edges
                       if edge.verts[0] in leaf_vertices
                       and edge.is_manifold and edge.calc_face_angle() > 0.2]
        bevel = bmesh.ops.bevel(mesh, geom=sharp_edges,
                               offset=0.002, segments=1, affect="EDGES")
        leaf_vertices = {vert for vert in leaf_vertices if vert.is_valid}
        leaf_vertices.update(bevel["verts"])
    colors.update(dict.fromkeys(leaf_vertices, YELLOW))


def graphic(mesh, colors, side):
    """Draw an original slip pictogram on the outside of each panel."""
    def polygon(points, color, offset=0.0095):
        verts = [mesh.verts.new(on_leaf(x, z, offset, side)) for x, z in points]
        colors.update(dict.fromkeys(verts, color))
        mesh.faces.new(verts if side < 0 else list(reversed(verts)))

    def stroke(a, b, width, offset):
        dx, dz = b[0] - a[0], b[1] - a[1]
        scale = width / (2 * hypot(dx, dz))
        ox, oz = -dz * scale, dx * scale
        polygon([(a[0] + ox, a[1] + oz), (a[0] - ox, a[1] - oz),
                 (b[0] - ox, b[1] - oz), (b[0] + ox, b[1] + oz)], INK, offset)

    # One ring with shared corners avoids overlapping border strips.
    outer = ((0, 0.455), (-0.101, 0.24), (0.101, 0.24))
    inner = ((0, 0.428), (-0.084, 0.251), (0.084, 0.251))
    for i in range(3):
        j = (i + 1) % 3
        polygon([outer[i], outer[j], inner[j], inner[i]], RED)

    def point(x, z):
        return x * -side, z

    polygon([point(0.018 + 0.014 * cos(i * tau / 12),
                   0.365 + 0.014 * sin(i * tau / 12)) for i in range(12)], INK)
    for i, (a, b, width) in enumerate((
        ((0.007, 0.350), (-0.022, 0.306), 0.017),
        ((-0.005, 0.331), (-0.038, 0.346), 0.010),
        ((-0.003, 0.332), (0.037, 0.333), 0.010),
        ((-0.022, 0.306), (0.015, 0.290), 0.013),
        ((0.015, 0.290), (0.048, 0.296), 0.012),
        ((-0.022, 0.306), (-0.039, 0.273), 0.013),
        ((-0.060, 0.260), (0.057, 0.260), 0.005),
    )):
        stroke(point(*a), point(*b), width, 0.0095 + i * 0.0001)


def main(blockout=False):
    clear_scene()
    mesh = bmesh.new()
    colors = {}
    for side in (-1, 1):
        leaf(mesh, colors, side, blockout)
    if not blockout:
        # The molded pivot bridges the narrow gap without closing either grip.
        for x in (-0.081, 0.081):
            hinge = bmesh.ops.create_cube(mesh, size=1)["verts"]
            for vert in hinge:
                vert.co.x = x + vert.co.x * 0.046
                vert.co.y *= 0.063
                vert.co.z = 0.576 + vert.co.z * 0.028
                colors[vert] = (0.82, 0.57, 0.055)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    for side in (-1, 1):
        graphic(mesh, colors, side)
    finalize_and_export("baseline.glb" if blockout else FILENAME, mesh, colors,
                        roughness=0.62, metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
