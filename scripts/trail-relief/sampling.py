"""Sample trail coordinates at equal distances, then map to Terrarium pixels."""

import bisect
import math
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "cycle-source"))
from route_metrics import distance_m


ZOOM = 12
SIZE = 256
MIN_LENGTH_M = 360
MAX_SAMPLES = 200
SPACING_M = 90


def samples(path):
    """Return equally spaced points along one known continuous path.

    Include both endpoints and never span a gap between relation legs.
    """
    if len(path) < 2:
        return []
    cumulative = [0.0]
    for a, b in zip(path, path[1:]):
        if not (124 < a[0] < 132 and 32 < a[1] < 39
                and 124 < b[0] < 132 and 32 < b[1] < 39):
            raise ValueError("Expected Korean longitude and latitude")
        cumulative.append(cumulative[-1] + distance_m(a, b))
    length = cumulative[-1]
    if length < MIN_LENGTH_M:
        return []
    intervals = min(MAX_SAMPLES - 1, math.ceil(length / SPACING_M))
    result = [path[0]]
    for step in range(1, intervals):
        distance = length * step / intervals
        i = bisect.bisect_right(cumulative, distance)
        fraction = (distance - cumulative[i - 1]) / (cumulative[i] - cumulative[i - 1])
        result.append([a + (b - a) * fraction for a, b in zip(path[i - 1], path[i])])
    result.append(path[-1])
    return result


def footprint(point):
    """Four bilinear weights relative to pixel centres, including tile seams."""
    lon, lat = point
    width = SIZE * (1 << ZOOM)
    x = width * (lon + 180) / 360 - 0.5
    y = width * (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 - 0.5
    i, j = math.floor(x), math.floor(y)
    for a, wx in ((i, i + 1 - x), (i + 1, x - i)):
        for b, wy in ((j, j + 1 - y), (j + 1, y - j)):
            if wx * wy:
                yield (a // SIZE, b // SIZE), (a % SIZE, b % SIZE), wx * wy


def plan(files):
    """Reject duplicate IDs so a cycling relation cannot mask another profile."""
    import json
    routes = {}
    for file in files:
        for route in json.loads(file.read_text(encoding="utf8")):
            if route["id"] in routes:
                raise ValueError(f"Duplicate route ID {route['id']}")
            routes[route["id"]] = [samples(path) for path in route["paths"]]
    return routes


def required_tiles(routes):
    return {tile for paths in routes.values() for path in paths
            for point in path for tile, _, _ in footprint(point)}
