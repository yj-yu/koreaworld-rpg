"""Generate one original terracotta planter foot for a fictional Seoul alley."""
from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_seoul_parks_and_entries import OUT_DIR, clear_scene, finalize_and_export

FILENAME = "seoul-planter-foot-illustrative.glb"
WIDTH = 0.050

# Side profile in meters, from the inner heel toward the exposed toe.
# The low shelf supports the pot while the upturned toe locates its rim.
PROFILE = (
    (-0.045, 0.000),
    (0.041, 0.000),
    (0.045, 0.007),
    (0.045, 0.031),
    (0.036, 0.038),
    (0.021, 0.038),
    (0.012, 0.023),
    (-0.045, 0.023),
)


def main():
    clear_scene()
    mesh = bmesh.new()
    front, back = (
        [mesh.verts.new((x, y, z)) for x, z in PROFILE]
        for y in (-WIDTH / 2, WIDTH / 2)
    )
    mesh.faces.new(front)
    mesh.faces.new(reversed(back))
    for i in range(len(PROFILE)):
        j = (i + 1) % len(PROFILE)
        mesh.faces.new((front[j], front[i], back[i], back[j]))

    # A small fired-clay rounding leaves the shelf and pavement contact flat.
    bmesh.ops.bevel(mesh, geom=list(mesh.edges), offset=0.0016, segments=1,
                   affect="EDGES")
    mesh.normal_update()
    assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges)
    assert all(face.calc_area() > 1e-9 for face in mesh.faces)
    assert mesh.calc_volume(signed=True) > 0

    colors = {}
    for vertex in mesh.verts:
        # The pavement-facing band is darker, with a warmer exposed toe.
        x, _, z = vertex.co
        shade = 0.88 + 0.13 * min(z / 0.015, 1) + 0.04 * x / 0.045
        colors[vertex] = tuple(channel * shade for channel in (0.61, 0.34, 0.24))

    output = Path(sys.argv[-1]).resolve() if "--" in sys.argv else Path(OUT_DIR) / FILENAME
    finalize_and_export(str(output), mesh, colors, roughness=0.84,
                        metallic=0.0, illustrative=True)


if __name__ == "__main__":
    main()
