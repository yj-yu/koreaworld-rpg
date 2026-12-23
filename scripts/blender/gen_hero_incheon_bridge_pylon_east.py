"""Incheon Bridge, east pylon with its half of the stays.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-bridge-pylon-east.
Same pylon as the west one, 799 m along the deck, with the main span behind it.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_bridge_pylon_west import AXIS, build


if __name__ == '__main__':
    build('incheon-bridge-pylon-east', AXIS, -1, (206, 233, 260))
