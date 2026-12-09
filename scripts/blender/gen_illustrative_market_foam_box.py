"""Generate an unplaced illustrative Seoul seafood-market foam box."""

from pathlib import Path
import sys

import bmesh

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-market-foam-box-illustrative.glb"
FOAM = (0.87, 0.87, 0.83)
BASE = (0.78, 0.79, 0.76)

# Half width, half depth, corner cut, height (meters), and vertex color.
# Travel from the underside up the outside, over the lip, then down to the
# interior floor. Shared rings keep the hollow body a single closed shell.
PROFILE = (
    (0.261, 0.151, 0.015, 0.000, BASE),
    (0.269, 0.159, 0.018, 0.008, BASE),
    (0.287, 0.177, 0.019, 0.193, FOAM),
    (0.300, 0.190, 0.020, 0.200, FOAM),
    (0.300, 0.190, 0.020, 0.222, FOAM),
    (0.292, 0.182, 0.016, 0.230, FOAM),
    (0.265, 0.155, 0.012, 0.230, FOAM),
    (0.259, 0.149, 0.011, 0.224, FOAM),
    (0.240, 0.130, 0.010, 0.041, FOAM),
    (0.232, 0.122, 0.008, 0.033, FOAM),
)


def main():
    clear_scene()
    mesh, colors = bmesh.new(), {}
    rings = []
    for x, y, cut, z, color in PROFILE:
        outline = (
            (-x + cut, -y), (x - cut, -y), (x, -y + cut), (x, y - cut),
            (x - cut, y), (-x + cut, y), (-x, y - cut), (-x, -y + cut),
        )
        ring = [mesh.verts.new((px, py, z)) for px, py in outline]
        colors.update(dict.fromkeys(ring, color))
        rings.append(ring)

    mesh.faces.new(tuple(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(len(lower)):
            j = (i + 1) % len(lower)
            mesh.faces.new((lower[i], lower[j], upper[j], upper[i]))
    mesh.faces.new(rings[-1])

    finalize_and_export(FILENAME, mesh, colors, roughness=0.88, metallic=0,
                        illustrative=True)


if __name__ == "__main__":
    main()
