"""Generate an original, unplaced watering can for a Seoul park service area."""

import argparse
import math
import sys
from pathlib import Path

import bmesh
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gen_seoul_street_furniture as furniture
from gen_illustrative_dock_bumper import ring_solid

FILENAME = "seoul-park-watering-can-illustrative.glb"
RECESSED_ROSE = "seoul-park-watering-can-illustrative-recessed-rose.glb"
ROUNDED_GRIP = "seoul-park-watering-can-illustrative-rounded-grip.glb"
RECESSED_BASE = "seoul-park-watering-can-illustrative-recessed-base.glb"
GREEN = (0.26, 0.46, 0.36)
CHARCOAL = (0.24, 0.26, 0.25)


def reservoir(open_top, recessed_base=False):
    """Make an elliptical body with a rolled fill lip and a recessed interior."""
    # X radius, Y radius, height, center X.
    profile = [
        (0.115, 0.081, 0.000, 0),
        (0.126, 0.090, 0.011, 0),
        (0.129, 0.093, 0.152, 0),
        (0.122, 0.087, 0.184, 0),
        (0.109, 0.077, 0.201, 0),
        (0.057, 0.048, 0.208, 0.023),
        (0.056, 0.047, 0.218, 0.023),
        (0.052, 0.043, 0.221, 0.023),
    ]
    if recessed_base:
        # Trace the underside outward across a flat contact ring, then
        # roll the outer edge into the existing lower body.
        profile[:1] = [
            (0.098, 0.067, 0.005, 0),
            (0.104, 0.073, 0.000, 0),
            (0.115, 0.081, 0.000, 0),
            (0.119, 0.085, 0.002, 0),
            (0.122, 0.087, 0.006, 0),
        ]
    if open_top:
        profile.extend([
            (0.047, 0.038, 0.219, 0.023),
            (0.046, 0.037, 0.207, 0.023),
            (0.112, 0.078, 0.176, 0),
            (0.119, 0.083, 0.149, 0),
            (0.116, 0.081, 0.022, 0),
            (0.107, 0.074, 0.011, 0),
        ])
    return ring_solid([
        [(x + rx * math.cos(angle), ry * math.sin(angle), z)
         for angle in (math.tau * i / 20 for i in range(20))]
        for rx, ry, z, x in profile
    ])


def grip(rounded):
    """Sweep an oval tube along a C-shaped carrying grip."""
    sections = []
    arc_segments = 20 if rounded else 10
    for step in range(arc_segments + 1):
        angle = math.radians(-12 + 262 * step / arc_segments)
        center = Vector((-0.123 - 0.099 * math.sin(angle), 0,
                         0.159 - 0.117 * math.cos(angle)))
        normal = Vector((-0.117 * math.sin(angle), 0,
                         -0.099 * math.cos(angle))).normalized()
        sections.append([
            center + normal * (0.010 * math.cos(side * math.tau / 8))
            + Vector((0, 0.015 * math.sin(side * math.tau / 8), 0))
            for side in range(8)
        ])
    return ring_solid(sections)


def circle(center, radius, sides):
    return [Vector((center[0] + radius * math.cos(math.tau * i / sides),
                    center[1] + radius * math.sin(math.tau * i / sides)))
            for i in range(sides)]


def cut_spray_recesses(rose):
    """Replace the flat cap with a triangulated face and nine blind pockets."""
    cap = next(face for face in rose.faces
               if all(abs(vert.co.z - 0.035) < 1e-6 for vert in face.verts))
    rim = list(cap.verts)
    rose.faces.remove(cap)
    points = [vert.co.xy for vert in rim]
    loops = [list(range(len(rim)))]
    for center in [(0, 0), *circle((0, 0), 0.020, 8)]:
        start = len(points)
        points.extend(circle(center, 0.0028, 6))
        loops.append(list(range(start, len(points))))

    coords, _, triangles, source_vertices, _, source_faces = delaunay_2d_cdt(
        points, [], loops, 1, 1e-7)
    vertices = [rim[ids[0]] if ids[0] < len(rim)
                else rose.verts.new((*point, 0.035))
                for ids, point in zip(source_vertices, coords)]
    by_input = dict(zip((ids[0] for ids in source_vertices), vertices))
    for triangle, sources in zip(triangles, source_faces):
        if sources == [0]:
            rose.faces.new([vertices[index] for index in triangle])

    for loop in loops[1:]:
        mouth = [by_input[index] for index in loop]
        floor = [rose.verts.new((vert.co.x, vert.co.y, 0.030)) for vert in mouth]
        for i in range(len(loop)):
            j = (i + 1) % len(loop)
            rose.faces.new((mouth[i], mouth[j], floor[j], floor[i]))
        rose.faces.new(floor)

    bmesh.ops.recalc_face_normals(rose, faces=list(rose.faces))
    if not all(edge.is_manifold and edge.is_contiguous for edge in rose.edges):
        raise ValueError("Spray head must form a closed, consistently wound shell")


def main(output_dir, blockout, recessed_rose=False, rounded_grip=False,
         recessed_base=False):
    furniture.clear_scene()
    mesh, colors = bmesh.new(), {}
    rounded_grip = rounded_grip or recessed_base
    furniture.add_part(mesh, colors, reservoir(not blockout, recessed_base),
                       GREEN, smooth=True)
    furniture.add_part(mesh, colors, grip(rounded_grip), GREEN, smooth=True)

    root = Vector((0.113, 0, 0.065))
    outlet = Vector((0.310, 0, 0.252))
    axis = (outlet - root).normalized()
    rotation = Vector((0, 0, 1)).rotation_difference(axis).to_matrix()
    stem = furniture.make_cyl(0.027, 0.014, (outlet - root).length, 12,
                              (root + outlet) / 2, rot=rotation)
    furniture.add_part(mesh, colors, stem, GREEN, smooth=True)

    # Broad spray head with a shallow inset face.
    rose = ring_solid([
        [Vector((*point, z)) for point in circle((0, 0), r, 16)]
        for r, z in ((0.0145, -0.004), (0.018, 0.014), (0.039, 0.030),
                     (0.039, 0.037), (0.035, 0.039), (0.032, 0.035))
    ])
    if recessed_rose or rounded_grip:
        cut_spray_recesses(rose)
    for vert in rose.verts:
        vert.co = outlet + rotation @ vert.co
    furniture.add_part(mesh, colors, rose, CHARCOAL)

    output_dir.mkdir(parents=True, exist_ok=True)
    furniture.OUT_DIR = str(output_dir)
    filename = RECESSED_ROSE if recessed_rose else FILENAME
    if recessed_base:
        filename = RECESSED_BASE
    elif rounded_grip:
        filename = ROUNDED_GRIP
    elif blockout:
        filename = "watering-can-blockout.glb"
    furniture.finalize_and_export(filename, mesh, colors, roughness=0.58,
                                  metallic=0, illustrative=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path(furniture.OUT_DIR))
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--recessed-rose", action="store_true")
    variants.add_argument("--rounded-grip", action="store_true",
                          help="Export the recessed-rose can with a finer grip sweep")
    variants.add_argument("--recessed-base", action="store_true",
                          help="Export the rounded-grip can with a molded contact ring")
    main(**vars(parser.parse_args(args)))
