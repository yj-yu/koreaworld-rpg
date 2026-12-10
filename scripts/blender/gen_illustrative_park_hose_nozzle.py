"""Generate an original, unplaced twist nozzle for a fictional Seoul park."""
import argparse
import math
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_seoul_street_furniture as furniture

FILENAME = "seoul-park-hose-nozzle-illustrative.glb"
BRASS = (0.71, 0.51, 0.27)
BORE = (0.30, 0.22, 0.12)
RUBBER = (0.15, 0.22, 0.19)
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


def build(blockout):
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
        (0.057, 0.0045, BRASS), (0.050, 0.003, BORE),
    )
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
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    assert all(edge.is_manifold for edge in mesh.edges)
    return mesh, colors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path)
    parser.add_argument("--blockout", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.blockout and args.preview_dir is None:
        parser.error("--blockout requires --preview-dir")

    furniture.clear_scene()
    mesh, colors = build(args.blockout)
    if args.preview_dir:
        args.preview_dir.mkdir(parents=True, exist_ok=True)
        furniture.OUT_DIR = str(args.preview_dir.resolve())
    furniture.finalize_and_export(
        "hose-nozzle-blockout.glb" if args.blockout else FILENAME,
        mesh, colors, roughness=0.42, metallic=0.72, illustrative=True,
        surface_finishes=(("Molded rubber", {"roughness": 0.78, "metallic": 0}, (RUBBER,)),),
    )


if __name__ == "__main__":
    main()
