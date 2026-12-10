"""Generate an original, unplaced stair nosing. glTF +Z faces down the stairs.

Run with blender -b --factory-startup --python-exit-code 1 -P <this file>.
Append -- --grip-inserts or -- --recessed-fixings for a standalone variant.
"""

import argparse
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import add_part, clear_scene, finalize_and_export

GROOVE_STARTS = (0.010, 0.023, 0.036)
INSERT_COLOR = (0.15, 0.16, 0.16)
FIXING_X = (-0.34, 0.0, 0.34)
FIXING_Y = 0.0045


def extrude_profile(profile, half_width=0.45):
    mesh = bmesh.new()
    left, right = [
        [mesh.verts.new((x, depth, height)) for depth, height in profile]
        for x in (-half_width, half_width)
    ]
    mesh.faces.new(left)
    mesh.faces.new(reversed(right))
    for index in range(len(profile)):
        next_index = (index + 1) % len(profile)
        mesh.faces.new((left[index], right[index], right[next_index], left[next_index]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def add_recessed_fixings(mesh, colors, alloy):
    top = next(face for face in mesh.faces if all(
        abs(v.co.z - 0.007) < 1e-6 and -0.002 < v.co.y < 0.011 for v in face.verts
    ))
    corners = list(top.verts)
    bmesh.ops.delete(mesh, geom=[top], context="FACES_ONLY")
    points = [v.co.xy for v in corners]
    directions = [Vector((cos(i * pi / 6), sin(i * pi / 6))) for i in range(12)]
    openings = []
    for x in FIXING_X:
        openings.append(list(range(len(points), len(points) + len(directions))))
        center = Vector((x, FIXING_Y))
        points.extend(center + 0.0038 * direction for direction in directions)

    # Triangulate the top land with the countersink rims as constraints.
    # The original four corners still join the neighboring profile faces.
    coords, _, faces, source_vertices, _, source_faces = delaunay_2d_cdt(
        points, [], openings, 0, 1e-7
    )
    vertices = {}
    for coordinate, (source,) in zip(coords, source_vertices):
        if source < len(corners):
            vertices[source] = corners[source]
        else:
            vertex = mesh.verts.new((*coordinate, 0.007))
            vertices[source] = vertex
            colors[vertex] = alloy
    for face, inside_opening in zip(faces, source_faces):
        if not inside_opening:
            mesh.faces.new([vertices[source_vertices[index][0]] for index in face])

    for x, opening in zip(FIXING_X, openings):
        previous = [vertices[index] for index in opening]
        # The head sits below the tread. The inner rings model the hex socket.
        for radius, height, color, hexagonal in (
            (0.00335, 0.00625, (0.32, 0.32, 0.31), False),
            (0.00295, 0.00625, (0.53, 0.53, 0.51), False),
            (0.00135, 0.00625, (0.46, 0.46, 0.44), True),
            (0.00135, 0.00505, (0.18, 0.18, 0.18), True),
        ):
            ring = []
            for index, direction in enumerate(directions):
                scale = cos(pi / 6) if hexagonal and index % 2 else 1.0
                offset = radius * scale * direction
                vertex = mesh.verts.new((x + offset.x, FIXING_Y + offset.y, height))
                colors[vertex] = color
                ring.append(vertex)
            for i, outer in enumerate(previous):
                j = (i + 1) % len(ring)
                mesh.faces.new((outer, previous[j], ring[j], ring[i]))
            previous = ring
        # Alternate points on the socket wall lie on the six straight edges.
        mesh.faces.new(previous)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)


def main(grip_inserts=False, recessed_fixings=False):
    clear_scene()
    # Blender Y points into the tread. Its front edge and top are at zero.
    # Round the exposed corner between the original chamfer endpoints.
    # The arc is tangent to the riser lip at one end and the tread at the other.
    profile = [
        (-0.001 - 0.003 * cos(angle), 0.004 + 0.003 * sin(angle))
        for angle in (step * pi / 12 for step in range(7))
    ]
    for start in GROOVE_STARTS:
        profile.extend([
            (start, 0.007),
            (start + 0.0015, 0.004),
            (start + 0.0055, 0.004),
            (start + 0.007, 0.007),
        ])
    profile.extend([
        (0.051, 0.007), (0.058, 0.001), (0.058, 0.0),
        (0.0, 0.0), (0.0, -0.026), (-0.004, -0.026),
    ])

    mesh = extrude_profile(profile)
    alloy = (0.49, 0.49, 0.46)
    groove = (0.25, 0.25, 0.23)
    colors = {vert: groove if vert.co.y > 0.01 and 0.0039 < vert.co.z < 0.0041
              else alloy for vert in mesh.verts}
    filename = "seoul-stair-nosing-illustrative.glb"
    finishes = ()
    if recessed_fixings:
        add_recessed_fixings(mesh, colors, alloy)
        filename = "seoul-stair-nosing-illustrative-recessed-fixings.glb"
    if grip_inserts:
        for start in GROOVE_STARTS:
            # Sink the strip into the groove floor. Leave a small reveal on
            # both sides and keep the crown 0.5 mm below the metal tread.
            insert = extrude_profile([
                (start + 0.0018, 0.0038),
                (start + 0.0018, 0.0058),
                (start + 0.0013, 0.0065),
                (start + 0.0057, 0.0065),
                (start + 0.0052, 0.0058),
                (start + 0.0052, 0.0038),
            ], half_width=0.447)
            add_part(mesh, colors, insert, INSERT_COLOR)
        filename = "seoul-stair-nosing-illustrative-grip-inserts.glb"
        finishes = (("MatteGrip", (INSERT_COLOR,), 0.92, 0.0),)
    finalize_and_export(filename, mesh, colors, roughness=0.63, metallic=0.35,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--grip-inserts", action="store_true")
    variants.add_argument("--recessed-fixings", action="store_true")
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = parser.parse_args(arguments)
    main(options.grip_inserts, options.recessed_fixings)
