"""Generate an original, unplaced twist nozzle for a fictional Seoul park.

Append `-- --recessed-jet` to export the variant with a recessed spray outlet.
"""
import argparse
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-park-hose-nozzle-illustrative.glb"
SEALED_FILENAME = "seoul-park-hose-nozzle-illustrative-inlet-washer.glb"
JET_FILENAME = "seoul-park-hose-nozzle-illustrative-recessed-jet.glb"
BRASS = (0.71, 0.51, 0.27)
BORE = (0.30, 0.22, 0.12)
RUBBER = (0.15, 0.22, 0.19)
WASHER = (0.14, 0.13, 0.12)
SIDES = 32
AXIS_HEIGHT = 0.019


def add_profile(mesh, colors, profile, *, sleeve=False):
    """Revolve an axial profile in meters about the horizontal X axis."""
    rings = []
    for x, radius, color, fluted in profile:
        ring = []
        for side in range(SIDES):
            angle = side * math.tau / SIDES
            # Eight shallow longitudinal grip ribs, molded into the sleeve.
            r = radius - (0.002 if fluted and side % 4 in (0, 3) else 0)
            vertex = mesh.verts.new((x, r * math.cos(angle), AXIS_HEIGHT + r * math.sin(angle)))
            colors[vertex] = color
            ring.append(vertex)
        rings.append(ring)
    following = rings[1:] + rings[:1] if sleeve else rings[1:]
    for left, right in zip(rings, following):
        for side in range(SIDES):
            next_side = (side + 1) % SIDES
            face = mesh.faces.new((left[side], left[next_side], right[next_side], right[side]))
            face.smooth = left[0].co.x != right[0].co.x
            for edge in face.edges:
                if edge.verts[0].co.x == edge.verts[1].co.x:
                    edge.smooth = False
    if not sleeve:
        mesh.faces.new(list(reversed(rings[0])))
        mesh.faces.new(rings[-1])


def build(blockout, *, inlet_washer=False, recessed_jet=False):
    mesh, colors = bmesh.new(), {}
    # From hose inlet (left) to spray outlet (right). The short blind cavities
    # show wall thickness and keep the prop closed for ordinary rendering.
    body = (
        (-0.048, 0.009, BORE), (-0.057, 0.011, BRASS),
        (-0.057, 0.015, BRASS), (-0.055, 0.017, BRASS),
        (-0.041, 0.017, BRASS), (-0.039, 0.0135, BRASS),
        (0.022, 0.0135, BRASS), (0.024, 0.016, BRASS),
        (0.033, 0.016, BRASS), (0.038, 0.014, BRASS),
        (0.056, 0.009, BRASS), (0.057, 0.0075, BRASS),
        (0.057, 0.0045, BRASS),
    )
    if recessed_jet:
        # Turn the rim back to a recessed annular seat and a smaller jet bore.
        # The pocket is blind because only the exposed outlet is modeled.
        body += ((0.0545, 0.0041, BRASS), (0.0545, 0.0021, BRASS),
                 (0.0540, 0.0016, BRASS), (0.0510, 0.0016, BORE))
    else:
        body += ((0.050, 0.003, BORE),)
    if blockout:
        body = ((-0.057, 0.017, BRASS), (-0.039, 0.0135, BRASS),
                (0.024, 0.0135, BRASS), (0.057, 0.009, BRASS))
    add_profile(mesh, colors, [(*point, False) for point in body])

    sleeve = (
        (-0.036, 0.013, False), (-0.036, 0.016, False),
        (-0.032, 0.019, False), (-0.029, 0.019, not blockout),
        (0.016, 0.019, not blockout), (0.019, 0.019, False),
        (0.023, 0.016, False), (0.023, 0.013, False),
    )
    add_profile(mesh, colors, [(x, r, RUBBER, fluted) for x, r, fluted in sleeve], sleeve=True)
    if inlet_washer:
        # The outer edge seats into the tapered pocket. Ease the inner edge
        # facing the hose while leaving the water opening clear.
        washer = (
            (-0.054, 0.0105), (-0.052, 0.0101),
            (-0.052, 0.0068), (-0.0536, 0.0068), (-0.054, 0.0072),
        )
        add_profile(mesh, colors, [(x, r, WASHER, False) for x, r in washer], sleeve=True)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold for edge in mesh.edges)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path)
    variants = parser.add_mutually_exclusive_group()
    variants.add_argument("--blockout", action="store_true")
    variants.add_argument("--inlet-washer", action="store_true")
    variants.add_argument("--recessed-jet", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.preview_dir is None:
        parser.error("--blockout requires --preview-dir")

    furniture.clear_scene()
    mesh, colors = build(args.blockout, inlet_washer=args.inlet_washer,
                         recessed_jet=args.recessed_jet)
    if args.preview_dir:
        args.preview_dir.mkdir(parents=True, exist_ok=True)
        furniture.OUT_DIR = str(args.preview_dir.resolve())
    filename = FILENAME
    if args.blockout:
        filename = "hose-nozzle-blockout.glb"
    elif args.inlet_washer:
        filename = SEALED_FILENAME
    elif args.recessed_jet:
        filename = JET_FILENAME
    furniture.finalize_and_export(
        filename,
        mesh, colors, roughness=0.42, metallic=0.72, illustrative=True,
        surface_finishes=(("Molded rubber", {"roughness": 0.78, "metallic": 0}, (RUBBER, WASHER)),),
    )


if __name__ == "__main__":
    main()
