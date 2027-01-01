"""Original lightweight deck oven for illustrative Seoul bakery interiors.

blender -b --factory-startup -t 1 -P scripts/blender/build_bakery_oven.py

The two meshes face opposite directions so a shop can keep its clear aisle
without a mirrored scale in WebGL. Dimensions are generic, not an as-built
survey of a named business. Vertex colour carries all material variation.
"""

from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_shop_dining import Kitchen, save_pack, shade


STEEL = 'aeb8ba'
DARK = '22262a'
GLASS = '2b2420'
WARM = 'e98335'
CREAM = 'f4d59b'


def deck_oven(direction):
    """Build a centred oven whose glazed doors face direction on the X axis."""
    k = Kitchen()
    face = 0.424 * direction

    # Shadowed plinth, brushed cabinet and narrow corner seams give the body
    # readable scale at the two to five metre viewing distance used indoors.
    k.box(0, 0.06, 0, 0.74, 0.12, 1.23, '34383b', 'ftrlbu')
    k.box(0, 0.87, 0, 0.80, 1.62, 1.32, STEEL, 'ftrlbu')
    k.box(-0.407 * direction, 0.87, 0, 0.018, 1.55, 1.24, '737d80', 'ftrlbu')
    for z in (-0.61, 0.61):
        k.box(face - 0.012 * direction, 0.87, z, 0.027, 1.54, 0.045, '687174', 'ftrlbu')
    for y in (0.33, 1.0, 1.69):
        k.box(face, y, 0, 0.042, 0.042, 1.24, 'd2d6d4', 'ftrlbu')

    # Two independently framed decks. Warm glass reveals four shelf rails and
    # staggered loaves without a transparent material or another draw call.
    for deck, y in enumerate((0.62, 1.29)):
        k.box(face + 0.012 * direction, y, 0, 0.045, 0.55, 1.17, DARK, 'ftrlbu')
        k.box(face + 0.039 * direction, y - 0.018, 0, 0.014, 0.39, 1.01, GLASS, 'ftrlbu')
        k.box(face + 0.047 * direction, y - 0.015, 0, 0.008, 0.31, 0.94,
              shade(WARM, 0.67 + 0.08 * deck), 'ftrlbu')
        for z in (-0.42, -0.14, 0.14, 0.42):
            k.box(face + 0.055 * direction, y - 0.16, z, 0.011, 0.018, 0.22,
                  '9a704b', 'ftrlbu')
            # Alternating scored loaves are visible through the amber pane.
            k.box(face + 0.064 * direction, y - 0.105, z, 0.013, 0.075, 0.16,
                  'd99445' if (deck + round(z * 10)) % 2 else 'c77632', 'ftrlbu')
            for cut in (-0.04, 0.04):
                k.box(face + 0.072 * direction, y - 0.082, z + cut, 0.005,
                      0.009, 0.045, CREAM, 'ftrlbu')

        # A proper stand-off handle reads separately from the door frame.
        x = face + 0.078 * direction
        for z in (-0.49, 0.49):
            k.tube([(x - 0.02 * direction, y + 0.205, z),
                    (x, y + 0.205, z)], 0.016, '636b6d', (0, 1, 0), 6)
        k.tube([(x, y + 0.205, -0.49), (x, y + 0.205, 0.49)],
               0.018, 'd8dcda', (0, 1, 0), 8)

    # Recessed control rail with separate status lamps and knurled-looking
    # square knobs. These stay legible without text, branding or textures.
    k.box(face + 0.016 * direction, 1.66, 0, 0.052, 0.17, 1.14, '596164', 'ftrlbu')
    for i, z in enumerate((-0.43, -0.17, 0.17, 0.43)):
        k.box(face + 0.051 * direction, 1.66, z, 0.025, 0.073, 0.13,
              '292d30', 'ftrlbu')
        k.box(face + 0.068 * direction, 1.672, z, 0.012, 0.027, 0.075,
              'c2c9c7', 'ftrlbu')
        lamp = 'e64b38' if i == 0 else ('55a66b' if i == 3 else 'e6a341')
        k.box(face + 0.077 * direction, 1.71, z, 0.007, 0.022, 0.026,
              lamp, 'ftrlbu')

    # Four levelling feet preserve the thin floor shadow and keep the cabinet
    # from reading as a solid block sunk into the room.
    for z in (-0.48, 0.48):
        for x in (-0.27, 0.27):
            k.box(x, 0.025, z, 0.12, 0.05, 0.12, '2d3032', 'ftrlbu')
    return k


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    save_pack(ROOT / 'public/zones/interior-bakery-oven.glb',
              {'left': deck_oven(-1), 'right': deck_oven(1)}, 5200, 150000)
