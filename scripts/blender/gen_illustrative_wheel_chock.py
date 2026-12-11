"""Generate an original rubber wheel chock for a generic Seoul loading area.

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_illustrative_wheel_chock.py
Append -- --baseline-dir /tmp/preview to export the smooth comparison blockout there.
Append -- --finger-recess to export the rear-grip variant.
Append -- --cored-bottom to export the molded underside variant.
Append -- --cored-grip to export the cored chock with a recessed rear grip.
Append -- --contoured-ramp to export the cored-grip chock with a curved tire seat.
Append -- --rounded-tread to export the curved seat with rounded rib crowns.
Append -- --visibility-strips to add yellow side markings to the rounded-tread chock.
"""
import argparse
import sys
from pathlib import Path

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_parks_and_entries as common

FILENAME = "seoul-wheel-chock-illustrative.glb"
RECESS_FILENAME = "seoul-wheel-chock-illustrative-finger-recess.glb"
CORE_FILENAME = "seoul-wheel-chock-illustrative-cored-bottom.glb"
CORED_GRIP_FILENAME = "seoul-wheel-chock-illustrative-cored-grip.glb"
CONTOURED_RAMP_FILENAME = "seoul-wheel-chock-illustrative-contoured-ramp.glb"
ROUNDED_TREAD_FILENAME = "seoul-wheel-chock-illustrative-rounded-tread.glb"
VISIBILITY_STRIPS_FILENAME = "seoul-wheel-chock-illustrative-visibility-strips.glb"
RUBBER = (0.23, 0.24, 0.245)
STRIP_YELLOW = (0.89, 0.64, 0.075)


def add_finger_recess(mesh, rear):
    """Replace the rear face with a molded lip and a blind pocket."""
    wall = next(face for face in mesh.faces
                if all(abs(vertex.co.y - rear) < 1e-6 for vertex in face.verts))
    perimeter = list(wall.verts)
    corners = [(vertex.co.x > 0, vertex.co.z > 0) for vertex in perimeter]
    mesh.faces.remove(wall)
    for half_width, low, high, depth in (
        (0.064, 0.038, 0.092, 0),
        (0.060, 0.042, 0.088, 0.004),
        (0.054, 0.048, 0.083, 0.036),
    ):
        ring = [
            mesh.verts.new((half_width if right else -half_width,
                            rear - depth, high if upper else low))
            for right, upper in corners
        ]
        for index in range(4):
            following = (index + 1) % 4
            mesh.faces.new((perimeter[index], perimeter[following], ring[following], ring[index]))
        perimeter = ring
    mesh.faces.new(perimeter)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))


def add_bottom_core(mesh):
    """Inset a tapered mold cavity while keeping a flat perimeter on the ground."""
    sole = next(face for face in mesh.faces if all(v.co.z == 0 for v in face.verts))
    perimeter = list(sole.verts)
    corners = [(v.co.x > 0, v.co.y > 0) for v in perimeter]
    mesh.faces.remove(sole)
    for half_width, front, rear, height in (
        (0.083, -0.072, 0.110, 0),
        (0.078, -0.067, 0.105, 0.004),
        (0.066, -0.038, 0.092, 0.036),
    ):
        ring = [
            mesh.verts.new((half_width if right else -half_width,
                            rear if back else front, height))
            for right, back in corners
        ]
        for index in range(4):
            following = (index + 1) % 4
            mesh.faces.new((perimeter[index], perimeter[following], ring[following], ring[index]))
        perimeter = ring
    mesh.faces.new(perimeter)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))


def add_visibility_strips(mesh, colors):
    # Clipped corners suggest die-cut tape. The 0.35 mm offset keeps it
    # clear of the underlying rubber face without adding visible thickness.
    profile = ((0.006, 0.019), (0.102, 0.019), (0.105, 0.022),
               (0.105, 0.043), (0.102, 0.046), (0.006, 0.046),
               (0.003, 0.043), (0.003, 0.022))
    for side in (-1, 1):
        outline = profile if side > 0 else reversed(profile)
        vertices = [mesh.verts.new((side * 0.11035, y, z)) for y, z in outline]
        mesh.faces.new(vertices)
        colors.update(dict.fromkeys(vertices, STRIP_YELLOW))


def build(baseline, finger_recess, cored_bottom=False, contoured_ramp=False,
          rounded_tread=False, visibility_strips=False):
    common.clear_scene()
    mesh = bmesh.new()
    front, shoulder = -0.135, 0.075
    ramp = [(front, 0.012)]
    if not baseline:
        # Shape the grip ribs into the ramp cross section as one closed shell.
        rib_profile = ((0, 0), (0.004, 0.005), (0.009, 0.005), (0.013, 0))
        if rounded_tread:
            # Retain the footprint and peak rise while easing the crown.
            rib_profile = ((0, 0), (0.003, 0.0036), (0.0065, 0.005),
                           (0.010, 0.0036), (0.013, 0))
        for y in (-0.101, -0.066, -0.031, 0.004, 0.039):
            for offset, height in rib_profile:
                station = y + offset
                elevation = 0.012 + (station - front) * 0.6
                if contoured_ramp:
                    # Keep the nose and shoulder fixed and let the seat
                    # curve inward by up to 10 mm between them.
                    progress = (station - front) / (shoulder - front)
                    elevation -= 0.040 * progress * (1 - progress)
                ramp.append((station, elevation + height))
    outline = [(front, 0), (0.135, 0), (0.135, 0.113), (0.107, 0.138),
               (shoulder, 0.138), *reversed(ramp)]
    left, right = (
        [mesh.verts.new((x, y, z)) for y, z in outline]
        for x in (-0.11, 0.11)
    )
    mesh.faces.new(left[::-1])
    mesh.faces.new(right)
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        mesh.faces.new((left[i], left[j], right[j], right[i]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    # Keep floor contact flat and round the exposed mold edges.
    exposed = [edge for edge in mesh.edges if all(v.co.z > 0 for v in edge.verts)]
    filename = "wheel-chock-blockout.glb" if baseline else FILENAME
    if finger_recess:
        add_finger_recess(mesh, rear=0.135)
        filename = RECESS_FILENAME
    if cored_bottom:
        add_bottom_core(mesh)
        filename = CORED_GRIP_FILENAME if finger_recess else CORE_FILENAME
    if contoured_ramp:
        filename = ROUNDED_TREAD_FILENAME if rounded_tread else CONTOURED_RAMP_FILENAME
    bmesh.ops.bevel(mesh, geom=exposed, offset=0.0008, segments=1, affect='EDGES')
    if finger_recess and any(not edge.is_manifold for edge in mesh.edges):
        raise ValueError("The finger recess must form a closed shell with the chock")
    if cored_bottom and any(not edge.is_manifold for edge in mesh.edges):
        raise ValueError("The bottom core must form a closed shell with the chock")
    colors = dict.fromkeys(mesh.verts, RUBBER)
    if visibility_strips:
        add_visibility_strips(mesh, colors)
        filename = VISIBILITY_STRIPS_FILENAME
    common.finalize_and_export(filename, mesh, colors, roughness=0.88, metallic=0,
                               illustrative=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--baseline-dir", type=Path)
    variants.add_argument("--finger-recess", action="store_true")
    variants.add_argument("--cored-bottom", action="store_true")
    variants.add_argument("--cored-grip", action="store_true")
    variants.add_argument("--contoured-ramp", action="store_true")
    variants.add_argument("--rounded-tread", action="store_true")
    variants.add_argument("--visibility-strips", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.baseline_dir:
        common.OUT_DIR = args.baseline_dir.resolve(strict=True)
    rounded_tread = args.rounded_tread or args.visibility_strips
    curved_seat = args.contoured_ramp or rounded_tread
    build(args.baseline_dir is not None,
          args.finger_recess or args.cored_grip or curved_seat,
          args.cored_bottom or args.cored_grip or curved_seat,
          curved_seat, rounded_tread=rounded_tread,
          visibility_strips=args.visibility_strips)
