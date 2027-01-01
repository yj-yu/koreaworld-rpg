"""Export a muted timber crown for an unplaced illustrative Seoul park bollard."""

import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from gen_illustrative_timber_bollard import CROWN, build_bollard
from gen_seoul_parks_and_entries import clear_scene, finalize_and_export

FILENAME = "seoul-park-timber-bollard-illustrative-weathered-crown.glb"
WEATHERED_CROWN = (0.45, 0.37, 0.29)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=lambda path: Path(path).resolve())
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    clear_scene()
    mesh, colors = build_bollard(
        end_grain=True,
        weathered_base=True,
        eased_groove=True,
        eased_crown=True,
        shaft_grain=True,
        rounded_rim=True,
        growth_rings=True,
    )
    bevel_bottom, crown_top = 0.776, 0.780
    for vertex, color in colors.items():
        if vertex.co.z <= bevel_bottom:
            continue

        # Blend the weathered color across the crown bevel, then soften
        # the cut-face grain while retaining the original ring pattern.
        weathering = min(1.0, (vertex.co.z - bevel_bottom) / (crown_top - bevel_bottom))
        shade = 1.0 + 0.40 * (color[0] / CROWN[0] - 1.0)
        colors[vertex] = tuple(
            original + weathering * (weathered * shade - original)
            for original, weathered in zip(color, WEATHERED_CROWN)
        )

    finalize_and_export(str(args.output) if args.output else FILENAME, mesh, colors, roughness=0.78, metallic=0, illustrative=True)


if __name__ == "__main__":
    main()
