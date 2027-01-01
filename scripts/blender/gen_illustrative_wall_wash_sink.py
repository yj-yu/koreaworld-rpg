"""Generate an original, unplaced wash sink for a Seoul service alley.

Run with blender -b --factory-startup --python-exit-code 1 -P <this script>.
Append -- --strainer to export the separate drain-strainer variant.
Append -- --swept-waste to export the strainer variant with a curved waste outlet.
"""

from math import cos, pi, sin
from pathlib import Path
import argparse
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

FILENAME = "seoul-wall-wash-sink-illustrative.glb"
STEEL = (0.62, 0.65, 0.65)
RIM = (0.76, 0.78, 0.77)
BRACKET = (0.37, 0.41, 0.42)
WASTE = (0.23, 0.25, 0.24)
WALL_NORMAL = Matrix.Rotation(pi / 2, 3, "X")
BOWL_CENTER = -0.225


def bowl_shell(mesh, colors):
    """Build a continuous shell through the lip, sloped floor and drain bore."""
    rings = []

    def outline(width, depth, corner, height, color):
        x, y = width / 2, depth / 2
        points = (
            (x, -y + corner), (x, y - corner), (x - corner, y), (-x + corner, y),
            (-x, y - corner), (-x, -y + corner), (-x + corner, -y), (x - corner, -y),
        )
        ring = [mesh.verts.new((px, BOWL_CENTER + py, height)) for px, py in points]
        colors.update((vertex, color) for vertex in ring)
        rings.append(ring)

    def drain(radius, height, color):
        ring = []
        for i in range(8):
            angle = (i - 0.5) * pi / 4
            ring.append(mesh.verts.new((radius * cos(angle),
                                        BOWL_CENTER + radius * sin(angle), height)))
        colors.update((vertex, color) for vertex in ring)
        rings.append(ring)

    outline(.410, .270, .042, .738, STEEL)
    outline(.560, .390, .025, .890, STEEL)
    outline(.552, .382, .024, .900, RIM)
    outline(.500, .330, .030, .900, RIM)
    outline(.478, .308, .032, .887, STEEL)
    outline(.392, .252, .040, .753, STEEL)
    drain(.026, .743, STEEL)
    drain(.017, .740, WASTE)
    drain(.017, .734, WASTE)
    drain(.026, .734, STEEL)

    for i, first in enumerate(rings):
        second = rings[(i + 1) % len(rings)]
        for j in range(8):
            k = (j + 1) % 8
            mesh.faces.new((first[j], first[k], second[k], second[j]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))


def tap_spout(mesh, colors):
    """Sweep a tube through a quarter bend and fold its lip into the outlet."""
    bend_radius = .042
    profile = [(-.041, 1.011, 0, .010, STEEL)]
    for step in range(7):
        angle = step * pi / 12
        profile.append((-.150 - bend_radius * sin(angle),
                        .969 + bend_radius * cos(angle), angle, .010, STEEL))

    # Mouth shoulder, beveled lip and shallow recess share the same mesh.
    profile.extend((-.192, height, pi / 2, radius, color) for height, radius, color in (
        (.965, .010, STEEL),
        (.962, .013, RIM),
        (.956, .013, RIM),
        (.954, .011, RIM),
        (.954, .008, WASTE),
        (.960, .008, WASTE),
    ))

    sides = 12
    rings = []
    faces = []
    for y, z, turn, radius, color in profile:
        ring = []
        for side in range(sides):
            angle = side * 2 * pi / sides
            offset = radius * sin(angle)
            vertex = mesh.verts.new((radius * cos(angle),
                                     y - offset * sin(turn), z + offset * cos(turn)))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)

    for index, (first, second) in enumerate(zip(rings, rings[1:])):
        for side in range(sides):
            next_side = (side + 1) % sides
            face = mesh.faces.new((first[side], first[next_side],
                                   second[next_side], second[side]))
            face.smooth = index != len(rings) - 3  # Flat annulus at the mouth.
            faces.append(face)
    faces.extend((mesh.faces.new(rings[0]), mesh.faces.new(rings[-1])))
    bmesh.ops.recalc_face_normals(mesh, faces=faces)


def drain_strainer():
    """Stamp eight radial slots into a shallow plate seated at the drain mouth."""
    mesh = bmesh.new()
    sides = 16
    rings = [
        [
            mesh.verts.new((radius * cos(angle), BOWL_CENTER + radius * sin(angle), height))
            for angle in (side * 2 * pi / sides for side in range(sides))
        ]
        for radius, height in ((.005, .742), (.014, .742), (.019, .744), (.027, .745))
    ]
    mesh.faces.new(rings[0])
    for band, (inner, outer) in enumerate(zip(rings, rings[1:])):
        for side in range(sides):
            if band == 0 and side % 2 == 0:
                continue
            next_side = (side + 1) % sides
            mesh.faces.new((inner[side], outer[side], outer[next_side], inner[next_side]))

    top_faces = list(mesh.faces)
    boundary = [edge.link_loops[0] for edge in mesh.edges if edge.is_boundary]
    underside = {
        vertex: mesh.verts.new((vertex.co.x, vertex.co.y, vertex.co.z - .002))
        for vertex in list(mesh.verts)
    }
    for face in top_faces:
        mesh.faces.new([underside[vertex] for vertex in reversed(list(face.verts))])
    for loop in boundary:
        first, second = loop.vert, loop.link_loop_next.vert
        mesh.faces.new((second, first, underside[first], underside[second]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def swept_waste():
    """Join the drain tail and wall return with a continuous quarter bend."""
    mesh = bmesh.new()
    bend_radius = .045
    return_height = .653
    profile = [(BOWL_CENTER, .734, 0, .020)]
    for step in range(7):
        turn = step * pi / 12
        y = BOWL_CENTER + bend_radius * (1 - cos(turn))
        z = return_height + bend_radius * (1 - sin(turn))
        profile.append((y, z, turn, .019))
    profile.append((0, return_height, pi / 2, .019))

    sides = 12
    rings = []
    for y, z, turn, radius in profile:
        ring = []
        for side in range(sides):
            angle = side * 2 * pi / sides
            offset = radius * sin(angle)
            ring.append(mesh.verts.new((radius * cos(angle),
                                        y + offset * cos(turn), z + offset * sin(turn))))
        rings.append(ring)

    for first, second in zip(rings, rings[1:]):
        for side in range(sides):
            next_side = (side + 1) % sides
            mesh.faces.new((first[side], first[next_side],
                            second[next_side], second[side]))
    mesh.faces.new(rings[0])
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def main(strainer=False, with_swept_waste=False):
    clear_scene()
    mesh, colors = bmesh.new(), {}
    bowl_shell(mesh, colors)
    if strainer or with_swept_waste:
        add_part(mesh, colors, drain_strainer(), (.48, .51, .51))

    # Mounting plane is Blender Y=0. The front faces Blender -Y (glTF +Z).
    add_part(mesh, colors, make_box(.550, .029, .183, (0, -.0145, .980)), STEEL)
    for x in (-.18, .18):
        add_part(mesh, colors, make_box(.038, .018, .170, (x, -.009, .763)), BRACKET)
        brace = make_strut((x, -.016, .696), (x, -.168, .787), .013, segs=4, cap=True)
        add_part(mesh, colors, brace, BRACKET)
        fastener = make_cyl(.006, .006, .006, 6, (x, -.020, .719), WALL_NORMAL)
        add_part(mesh, colors, fastener, STEEL)

    add_part(mesh, colors,
             make_cyl(.029, .029, .020, 12, (0, -.036, 1.011), WALL_NORMAL), RIM)
    tap_spout(mesh, colors)
    add_part(mesh, colors, make_cyl(.013, .013, .021, 10, (0, -.057, 1.024)), RIM)
    add_part(mesh, colors, make_box(.064, .018, .009, (.020, -.057, 1.038)), RIM)

    if with_swept_waste:
        add_part(mesh, colors, swept_waste(), WASTE, smooth=True)
        filename = FILENAME.replace(".glb", "-swept-waste.glb")
    else:
        # Short waste tail and return disappear at the wall.
        add_part(mesh, colors, make_cyl(.020, .023, .087, 12, (0, BOWL_CENTER, .690)), WASTE)
        outlet = make_cyl(.019, .019, .222, 12, (0, -.111, .653), WALL_NORMAL)
        add_part(mesh, colors, outlet, WASTE, smooth=True)
        filename = FILENAME.replace(".glb", "-drain-strainer.glb") if strainer else FILENAME

    finalize_and_export(filename, mesh, colors, roughness=.38, metallic=.68,
                        illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--strainer", action="store_true")
    variants.add_argument("--swept-waste", action="store_true")
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = parser.parse_args(args)
    main(strainer=options.strainer, with_swept_waste=options.swept_waste)
