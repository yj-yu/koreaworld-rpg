"""Extract mapped walking traces, retaining separate legs and source IDs.

Python 3.10+, osmium 4, shapely 2.
python scripts/trail-source/extract.py south-korea-261210.osm.pbf .cache/trails.json

Source: OpenStreetMap contributors (ODbL 1.0), Geofabrik South Korea.
https://www.openstreetmap.org/copyright
"""

from pathlib import Path
import sys

from walking import route_metadata, walking_way

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "cycle-source"))
from route_bake import bake, run


def extract(source):
    return bake(source, ("hiking", "foot"), route_metadata, walking_way,
                min_path_m=20, min_total_m=200)


if __name__ == "__main__":
    run(extract, __doc__)
