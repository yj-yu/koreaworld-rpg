"""Project the mapped tree rows for scripts/north/windbreaks.mjs."""
import json
from pathlib import Path

import numpy as np
import osmium
import shapely as geom

from sources import FILES, country, project, verified


def roots():
    name = 'north-korea.osm.pbf'
    verified((name, FILES[name]))
    north = country()
    geom.prepare(north)
    candidates, blocked = [], []
    lines = (osmium.FileProcessor(name).with_locations('flex_mem')
             .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
             .with_filter(osmium.filter.TagFilter(
                 ('natural', 'tree_row'), ('railway', 'rail'), ('railway', 'tram'),
                 ('power', 'line'), ('power', 'minor_line'), ('waterway', 'canal'),
                 ('waterway', 'river'), ('waterway', 'ditch'), ('waterway', 'stream'))))
    for way in lines:
        points = [(n.lon, n.lat) for n in way.nodes if n.location.valid()]
        if len(points) < 2:
            continue
        path = project(geom.LineString(points))
        if way.tags.get('natural') == 'tree_row':
            if all(geom.contains_xy(north, x, y) for x, y in points):
                candidates.append([way.id, np.round(path.coords, 2).tolist()])
        else:
            blocked.append(path)
    # Withhold roots near mapped lines and open water. Only pass the
    # short exclusion corridors near a mapped row to the street sampler.
    index = geom.STRtree(blocked)
    ids = set()
    for _, points in candidates:
        ids.update(index.query(geom.LineString(points), predicate='dwithin', distance=6))
    lengths = [np.round(blocked[i].coords, 2).tolist() for i in sorted(ids)]
    return [candidates, lengths]


if __name__ == '__main__':
    Path('rows-and-gaps.json').write_text(json.dumps(roots(), separators=(',', ':')))
