"""Export an original wheelbarrow for an illustrative Seoul park service area."""
from math import cos, sin, tau
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

FILENAME = "park-wheelbarrow-illustrative.glb"
PAINT = (0.26, 0.41, 0.33)
LIP = (0.34, 0.49, 0.40)
FRAME = (0.23, 0.27, 0.25)
RUBBER = (0.10, 0.11, 0.11)
ZINC = (0.52, 0.55, 0.54)
WHEEL_Y = -0.51
AXLE_Z = 0.19


def connect_loops(mesh, rings, *, smooth=False):
    for lower, upper in zip(rings, rings[1:]):
        for index in range(len(lower)):
            following = (index + 1) % len(lower)
            face = mesh.faces.new((lower[index], lower[following],
                                   upper[following], upper[index]))
            face.smooth = smooth


def add_tray(mesh, colors):
    # Width, nose, tail, elevation and color. Trace from the underside
    # outward over the rolled lip and down to the interior floor.
    sections = (
        (.207, -.277, .251, .432, PAINT),
        (.226, -.313, .270, .450, PAINT),
        (.317, -.574, .360, .678, PAINT),
        (.326, -.587, .370, .685, LIP),
        (.326, -.587, .370, .696, LIP),
        (.318, -.577, .361, .703, LIP),
        (.307, -.563, .352, .698, LIP),
        (.303, -.554, .347, .686, PAINT),
        (.218, -.303, .259, .464, PAINT),
        (.197, -.267, .240, .448, PAINT),
    )
    rings = []
    for half_width, nose, tail, z, color in sections:
        length = tail - nose
        outline = (
            (-.60, 0), (.60, 0), (.86, .06), (1, .19), (1, .85),
            (.85, .96), (.67, 1), (-.67, 1), (-.85, .96), (-1, .85),
            (-1, .19), (-.86, .06),
        )
        ring = [mesh.verts.new((x * half_width, nose + y * length, z))
                for x, y in outline]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)
    mesh.faces.new(tuple(reversed(rings[0])))
    connect_loops(mesh, rings)
    mesh.faces.new(rings[-1])


def add_wheel(mesh, colors):
    # Closed tire cross section around the X axis. The broad central belt
    # provides a level contact strip and the shoulders roll into the rim.
    profile = (
        (-.047, .123), (-.057, .157), (-.050, .179), (-.033, .190),
        (.033, .190), (.050, .179), (.057, .157), (.047, .123),
    )
    rings = []
    for x, radius in profile:
        ring = []
        for segment in range(24):
            angle = tau * segment / 24
            vertex = mesh.verts.new((x, WHEEL_Y + radius * sin(angle),
                                     AXLE_Z - radius * cos(angle)))
            colors[vertex] = RUBBER
            ring.append(vertex)
        rings.append(ring)
    connect_loops(mesh, [*rings, rings[0]], smooth=True)

    around_x = Matrix.Rotation(tau / 4, 3, 'Y')
    add_part(mesh, colors, make_cyl(.127, .127, .098, 24,
                                   (0, WHEEL_Y, AXLE_Z), rot=around_x), FRAME)
    add_part(mesh, colors, make_cyl(.040, .040, .123, 12,
                                   (0, WHEEL_Y, AXLE_Z), rot=around_x), ZINC)
    add_part(mesh, colors, make_cyl(.014, .014, .204, 8,
                                   (0, WHEEL_Y, AXLE_Z), rot=around_x), ZINC)


def add_frame(mesh, colors):
    def tube(start, end, radius, color=FRAME):
        add_part(mesh, colors, make_strut(start, end, radius, 8, cap=True), color)

    for side in (-1, 1):
        axle = (side * .086, WHEEL_Y, AXLE_Z)
        front = (side * .148, -.243, .424)
        rear = (side * .172, .247, .424)
        grip = (side * .250, .766, .495)
        tube(axle, front, .018)
        tube(front, rear, .018)
        tube(rear, grip, .018)
        tube(grip, (side * .272, .913, .515), .022, RUBBER)

        heel = (side * .205, .342, .021)
        tube((side * .143, -.153, .424), heel, .016)
        tube(rear, heel, .016)
        add_part(mesh, colors, make_box(.062, .070, .016,
                                        (heel[0], heel[1], .008)), FRAME)
    tube((-.200, .331, .077), (.200, .331, .077), .013)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    add_tray(mesh, colors)
    add_wheel(mesh, colors)
    add_frame(mesh, colors)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    finalize_and_export(FILENAME, mesh, colors, roughness=.56, metallic=.10,
                        illustrative=True)


if __name__ == "__main__":
    main()
