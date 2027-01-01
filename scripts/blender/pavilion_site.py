"""Local grade, clearance and final export for Hanbyeongnu and Gwanghallu.

All dimensions are game estimates in Blender metres. World position, bearing
and collision stay in the map. Keep survey-based parts in the generators and
test the packed, watermarked meshes in tests/regional-heritage-detail.mjs.
"""

from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory


# Only the western apron follows the fall beside Hanbyeongnu's low landing.
WEST_APRON_DROP = .38

# Along the pond, the garden path limits the front of the Yoseongak plinth.
YOSEONGAK_FRONT = -5.79
YOSEONGAK_BACK = .33


def yoseongak_profiles(y, shoe, shaft):
    """Fit the estimated front widths in depth without relocating their axes."""
    depth = y - YOSEONGAK_FRONT - .01
    # A 10 mm setback at the toe, then a shoulder below the tapered post.
    base, top = shoe
    foot, head = shaft
    return (((*base, depth), (*top, depth-.02)),
            ((*foot, depth-.04), (*head, depth-.08)))


class GardenStair:
    """Two equal flights from the rear deck to the sloping garden."""

    going = .28
    steps = 5
    low = .51  # Clears the high inner corner of the approach.

    def __init__(self, deck):
        self.rise = (deck-self.low)/(2*self.steps)
        self.middle = self.low + self.steps*self.rise
        # Keep the garden edge on its collider, 100 mm short of the posts.
        self.landings = ((5.78, 7.30, deck), (8.70, 9.85, self.middle), (11.25, 12.72, self.low))

    def stringer(self, x, start, height):
        # Measure the slope between treads. Extend the support 60 mm beyond
        # each end without raising it through the floor of either landing.
        return [(x, start+d, height-.15-d*self.rise/self.going)
                for d in (-.06, self.steps*self.going+.06)]


def publish_pavilion(raw, *options):
    """Pack and watermark under the final public ID before replacing the asset."""
    root = Path(__file__).resolve().parents[2]
    asset = Path("models/heroes") / raw.name
    output = root / "public" / asset
    with TemporaryDirectory(prefix=".pavilion-", dir=root) as directory:
        packed = Path(directory) / raw.name
        run([str(root / "node_modules/.bin/gltfpack"), "-i", str(raw),
             "-o", str(packed), *options], check=True)
        run(["node", "scripts/watermark-assets.mjs", "--file", str(packed),
             "--id", asset.as_posix()], cwd=root, check=True)
        output.parent.mkdir(parents=True, exist_ok=True)
        packed.replace(output)
