"""Generate an illustrative timber water bar for a Seoul hillside trail.

blender --background --python-exit-code 1 --python scripts/blender/gen_illustrative_trail_water_bar.py
"""
import sys
from math import cos, sin, tau
from pathlib import Path

import bmesh
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    clear_scene, finalize_and_export, make_box,
)

FILENAME = "seoul-trail-water-bar-illustrative.glb"
LENGTH, WIDTH, HEIGHT = 1.56, 0.16, 0.15
CREST = 0.045
TIMBER = (0.43, 0.33, 0.24)
WORN_TIMBER = (0.52, 0.43, 0.32)
PIN_COLOR = (0.29, 0.28, 0.26)


def inlay_pin_heads(mesh, colors):
    """Replace the flat crest with a tessellated surface and two flush pin heads."""
    crest_face = next(face for face in mesh.faces
                      if all(abs(v.co.z - CREST) < 1e-6 for v in face.verts))
    rim = list(crest_face.verts)
    points = [v.co.to_2d() for v in rim]
    edge_loops = []
    pin_loops = []
    for x in (-0.57, 0.57):
        first = len(points)
        for side in range(8):
            angle = side * tau / 8
            points.append(Vector((x + 0.012 * cos(angle), 0.02 + 0.012 * sin(angle))))
        pin_loops.append(range(first, len(points)))
        edge_loops.extend((first + side, first + (side + 1) % 8) for side in range(8))

    vertices, _, faces, origins, _, _ = delaunay_2d_cdt(
        points, edge_loops, [list(range(len(rim)))], 1, 1e-6,
    )
    mesh.faces.remove(crest_face)
    # Give each pin its own vertex colors along the shared surface boundary.
    surface_vertices = {}
    for face in faces:
        source_indices = [origins[index][0] for index in face]
        is_pin = any(all(index in loop for index in source_indices) for loop in pin_loops)
        corners = []
        for index, source_index in zip(face, source_indices):
            if source_index < len(rim):
                corners.append(rim[source_index])
                continue
            key = (index, is_pin)
            if key not in surface_vertices:
                x, y = vertices[index]
                vertex = mesh.verts.new((x, y, CREST))
                colors[vertex] = PIN_COLOR if is_pin else WORN_TIMBER
                surface_vertices[key] = vertex
            corners.append(surface_vertices[key])
        mesh.faces.new(corners)


def main():
    clear_scene()
    mesh = make_box(LENGTH, WIDTH, HEIGHT, (0, 0, CREST - HEIGHT / 2))
    colors = {}
    bmesh.ops.bevel(mesh, geom=list(mesh.edges), offset=0.014,
                   segments=1, affect="EDGES")

    for vertex in mesh.verts:
        x, _, z = vertex.co
        colors[vertex] = TIMBER
        if abs(x) > LENGTH / 2 - 0.001:
            colors[vertex] = (0.49, 0.38, 0.27)
        elif z > CREST - 0.001:
            colors[vertex] = WORN_TIMBER
        elif z < 0:
            colors[vertex] = (0.33, 0.26, 0.19)

    inlay_pin_heads(mesh, colors)
    mesh.normal_update()
    finalize_and_export(FILENAME, mesh, colors, roughness=0.83,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
