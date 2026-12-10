"""Generate an unplaced, illustrative manual reel for a Seoul service courtyard."""

import argparse
from math import copysign, cos, pi, sin, tau
from pathlib import Path
import sys

import bmesh
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import (
    add_part, clear_scene, finalize_and_export, make_box, make_cyl, make_strut,
)

FILENAME = "seoul-hose-reel-illustrative.glb"
FORMED_FILENAME = "seoul-hose-reel-illustrative-formed-flanges.glb"
MOLDED_GRIP_FILENAME = "seoul-hose-reel-illustrative-molded-grip.glb"
RECESSED_COUPLING_FILENAME = "seoul-hose-reel-illustrative-recessed-coupling.glb"
GROOVED_COLLAR_FILENAME = "seoul-hose-reel-illustrative-grooved-collar.glb"
BRASS_SOCKET_FILENAME = "seoul-hose-reel-illustrative-brass-socket.glb"
AXLE = Matrix.Rotation(pi / 2, 3, "Y")
WALL_NORMAL = Matrix.Rotation(pi / 2, 3, "X")
CENTER_Y = -0.198
HOSE_RADIUS = 0.011
FRAME = (0.28, 0.31, 0.31)
FLANGE = (0.34, 0.41, 0.37)
HOSE = (0.46, 0.61, 0.30)
GRIP = (0.19, 0.20, 0.18)
BRASS = (0.69, 0.53, 0.31)
SATIN_BRASS = (0.80, 0.66, 0.43)


def wound_hose():
    """Sweep one continuous tube around the drum and down to the coupling."""
    turns, sides, steps_per_turn = 5, 6, 20
    segments = turns * steps_per_turn
    # Lead the fixed end into the drum so the helix has no exposed cut end.
    points = [Vector((-0.075, CENTER_Y - 0.104, 0.054)),
              Vector((-0.070, CENTER_Y - 0.130, 0.031))]
    for step in range(segments + 1):
        progress = step / segments
        angle = turns * tau * progress
        points.append(Vector((-0.0675 + 0.135 * progress,
                              CENTER_Y - 0.135 * cos(angle),
                              -0.135 * sin(angle))))
    for x, y, z in (
        (0.068, -0.333, -0.027),
        (0.074, -0.338, -0.061),
        (0.082, -0.346, -0.100),
        (0.085, -0.349, -0.141),
        (0.085, -0.349, -0.185),
    ):
        points.append(Vector((x, y, z)))

    mesh = bmesh.new()
    rings = []
    axle = Vector((1, 0, 0))
    for i, point in enumerate(points):
        tangent = points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]
        tangent.normalize()
        radial = axle.cross(tangent).normalized()
        across = tangent.cross(radial)
        ring = []
        for side in range(sides):
            angle = tau * side / sides
            offset = HOSE_RADIUS * (cos(angle) * radial + sin(angle) * across)
            ring.append(mesh.verts.new(point + offset))
        rings.append(ring)

    for lower, upper in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(tuple(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def formed_flange(center_x):
    """Form a thin web with a raised, eased retaining rim."""
    mesh = bmesh.new()
    outward = copysign(1, center_x)
    sides = 24
    # Walk from the hose side to the exterior. Keep the outer envelope of
    # the flat disc and leave room for the axle boss and wall bracket.
    profile = (
        (0.163, -0.009),
        (0.166, -0.006),
        (0.166, 0.006),
        (0.163, 0.009),
        (0.151, 0.009),
        (0.143, 0.000),
    )
    angles = [tau * side / sides for side in range(sides)]
    rings = [
        [mesh.verts.new((center_x + outward * offset,
                         CENTER_Y + radius * cos(angle), radius * sin(angle)))
         for angle in angles]
        for radius, offset in profile
    ]
    mesh.faces.new(tuple(reversed(rings[0])))
    for inner, outer in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((inner[side], inner[following], outer[following], outer[side]))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def molded_crank_grip():
    """Turn a continuous grip profile around the crank pin's X axis."""
    mesh = bmesh.new()
    sides = 12
    profile = (
        (0.1435, 0.015),
        (0.1480, 0.020),
        (0.1560, 0.021),
        (0.1690, 0.0175),
        (0.1930, 0.0175),
        (0.2100, 0.021),
        (0.2170, 0.020),
        (0.2225, 0.015),
    )
    angles = [tau * side / sides for side in range(sides)]
    rings = [
        [mesh.verts.new((x, CENTER_Y + radius * cos(angle),
                         0.101 + radius * sin(angle))) for angle in angles]
        for x, radius in profile
    ]
    for inner, outer in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            mesh.faces.new((inner[i], inner[j], outer[j], outer[i]))
    mesh.faces.new(tuple(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def recessed_coupling():
    """Model a chamfered socket inside the existing brass tip envelope."""
    mesh = bmesh.new()
    sides = 12
    profile = (
        (0.0130, -0.206),
        (0.0100, -0.224),
        (0.0075, -0.224),
        (0.0060, -0.222),
        (0.0060, -0.210),
    )
    angles = [tau * side / sides for side in range(sides)]
    rings = [
        [mesh.verts.new((0.085 + radius * cos(angle),
                         -0.349 + radius * sin(angle), z)) for angle in angles]
        for radius, z in profile
    ]
    for outer, inner in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((outer[side], outer[following], inner[following], inner[side]))
    mesh.faces.new(tuple(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def grooved_collar():
    """Cut six axial grip recesses with tapered ends into the collar profile."""
    mesh = bmesh.new()
    sides = 24
    rings = []
    for z, radius, groove_depth in (
        (-0.208, 0.014, 0),
        (-0.204, 0.0145, 0.0018),
        (-0.186, 0.0165, 0.0018),
        (-0.182, 0.017, 0),
    ):
        ring = []
        for side in range(sides):
            angle = tau * side / sides
            grip_radius = radius - groove_depth if side % 4 < 2 else radius
            ring.append(mesh.verts.new((
                0.085 + grip_radius * cos(angle), -0.349 + grip_radius * sin(angle), z,
            )))
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:]):
        for side in range(sides):
            following = (side + 1) % sides
            mesh.faces.new((lower[side], lower[following], upper[following], upper[side]))
    mesh.faces.new(tuple(reversed(rings[0])))
    mesh.faces.new(rings[-1])
    return mesh


def main():
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--formed-flanges", action="store_true")
    variants.add_argument("--molded-grip", action="store_true")
    variants.add_argument("--recessed-coupling", action="store_true")
    variants.add_argument("--grooved-collar", action="store_true")
    variants.add_argument("--brass-socket", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    use_grooved_collar = args.grooved_collar or args.brass_socket
    use_recessed_coupling = args.recessed_coupling or use_grooved_collar
    use_molded_grip = args.molded_grip or use_recessed_coupling
    clear_scene()
    mesh, colors = bmesh.new(), {}

    # Local y=0 is the wall face. The wall and supply plumbing are separate.
    for x in (-0.117, 0.117):
        add_part(mesh, colors, make_box(0.043, 0.018, 0.268, (x, -0.009, 0)), FRAME)
        add_part(mesh, colors, make_box(0.024, 0.194, 0.037, (x, -0.107, 0)), FRAME)
        brace = make_strut((x, -0.012, -0.101), (x, -0.158, 0),
                           0.013, segs=4, cap=True)
        add_part(mesh, colors, brace, FRAME)
        for z in (-0.111, 0.112):
            anchor = make_cyl(0.009, 0.009, 0.008, 6, (x, -0.019, z), WALL_NORMAL)
            add_part(mesh, colors, anchor, BRASS)

    drum = make_cyl(0.126, 0.126, 0.175, 24, (0, CENTER_Y, 0), AXLE)
    add_part(mesh, colors, drum, FRAME)
    for x in (-0.093, 0.093):
        if args.formed_flanges or use_molded_grip:
            disc = formed_flange(x)
        else:
            disc = make_cyl(0.166, 0.166, 0.018, 24, (x, CENTER_Y, 0), AXLE)
        add_part(mesh, colors, disc, FLANGE)
        boss = make_cyl(0.035, 0.035, 0.032, 16, (x, CENTER_Y, 0), AXLE)
        add_part(mesh, colors, boss, FRAME)

    spindle = make_cyl(0.014, 0.014, 0.047, 12, (0.124, CENTER_Y, 0), AXLE)
    add_part(mesh, colors, spindle, FRAME)
    add_part(mesh, colors, make_box(0.022, 0.026, 0.128, (0.143, CENTER_Y, 0.053)), FRAME)
    grip = (molded_crank_grip() if use_molded_grip else
            make_cyl(0.021, 0.019, 0.079, 12, (0.183, CENTER_Y, 0.101), AXLE))
    add_part(mesh, colors, grip, GRIP, smooth=use_molded_grip)

    add_part(mesh, colors, wound_hose(), HOSE, smooth=True)
    collar = (grooved_collar() if use_grooved_collar else
              make_cyl(0.017, 0.014, 0.026, 12, (0.085, -0.349, -0.195)))
    tip = (recessed_coupling() if use_recessed_coupling else
           make_cyl(0.010, 0.013, 0.018, 12, (0.085, -0.349, -0.215)))
    add_part(mesh, colors, collar, GRIP)
    add_part(mesh, colors, tip, SATIN_BRASS if args.brass_socket else BRASS)

    filename = FILENAME
    if args.formed_flanges:
        filename = FORMED_FILENAME
    elif args.molded_grip:
        filename = MOLDED_GRIP_FILENAME
    elif args.recessed_coupling:
        filename = RECESSED_COUPLING_FILENAME
    elif args.grooved_collar:
        filename = GROOVED_COLLAR_FILENAME
    elif args.brass_socket:
        filename = BRASS_SOCKET_FILENAME
    finishes = (("Satin brass socket", (SATIN_BRASS,), 0.40, 1.0),) if args.brass_socket else ()
    finalize_and_export(filename, mesh, colors, roughness=0.64, metallic=0.0,
                        illustrative=True, finishes=finishes)


if __name__ == "__main__":
    main()
