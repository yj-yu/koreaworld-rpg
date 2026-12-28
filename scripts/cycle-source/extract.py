"""Build named bicycle traces from the Geofabrik Korea extract (OSM, ODbL).

python scripts/cycle-source/extract.py south-korea-261210.osm.pbf .cache/cycle.json
"""
from cycle_tags import allow_way, metadata
from route_bake import bake, run


def extract(source):
    return bake(source, ("bicycle",), metadata, allow_way, min_path_m=100, min_total_m=500)


if __name__ == "__main__":
    run(extract, __doc__)
