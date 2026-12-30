"""Extract administrative polygons from the same OSM snapshot as the names."""
import json
from pathlib import Path
import sys

import osmium
from shapely import from_wkb, make_valid


def boundaries(pbf):
    factory = osmium.geom.WKBFactory()
    areas = (osmium.FileProcessor(pbf)
             .with_areas(osmium.filter.TagFilter(("boundary", "administrative")))
             .with_filter(osmium.filter.EntityFilter(osmium.osm.AREA)))
    for area in areas:
        level = area.tags.get("admin_level")
        name = area.tags.get("name:ko") or area.tags.get("name")
        if level not in {"4", "6"} or not name or area.from_way():
            continue
        geometry = from_wkb(factory.create_multipolygon(area))
        if not geometry.is_valid:
            geometry = make_valid(geometry)
        if not geometry.is_empty:
            yield [level, name, geometry.wkb_hex]


if __name__ == "__main__":
    Path(sys.argv[2]).write_text(json.dumps(list(boundaries(sys.argv[1]))), encoding="utf8")
