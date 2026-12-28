"""Shared geometry checks for the offline hiking and bicycle relation bakes."""
import math
import unicodedata

EARTH_RADIUS_M = 6371008.8


def distance_m(a, b):
    """Great circle distance for two (longitude, latitude) coordinates."""
    phi1, phi2 = math.radians(a[1]), math.radians(b[1])
    lat = math.sin((phi2 - phi1) / 2)
    lon = math.sin(math.radians(b[0] - a[0]) / 2)
    h = lat * lat + math.cos(phi1) * math.cos(phi2) * lon * lon
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(min(1, h)))


def length_m(path):
    # Never count gaps between unconnected paths as part of the distance.
    return math.fsum(distance_m(a, b) for a, b in zip(path, path[1:]))


def _valid(point):
    return (len(point) == 2 and -180 <= point[0] <= 180
            and -90 <= point[1] <= 90)


def _filter_paths(route, min_path_m, min_total_m):
    paths = []
    groups = []
    lengths = []
    seen = set()
    source_groups = route.get("groups")
    if source_groups is not None and len(source_groups) != len(route["paths"]):
        raise ValueError(f"Missing way provenance in {route['id']}")
    for index, original in enumerate(route["paths"]):
        if not all(_valid(point) for point in original):
            # Dropping an individual corrupt point would create a new link.
            continue
        path = []
        for point in original:
            if not path or point != path[-1]:
                path.append(point)
        if len(path) < 2:
            continue
        length = length_m(path)
        if length < min_path_m:
            continue
        if source_groups is not None:
            group = source_groups[index]
            if not group:
                raise ValueError(f"Empty way provenance in {route['id']}")
            # Reverse traversals of an entire leg share one map trace.
            key = min(tuple(group), tuple(reversed(group)))
            if key in seen:
                continue
            seen.add(key)
            groups.append(group)
        paths.append(path)
        lengths.append(length)
    if not paths or math.fsum(lengths) < min_total_m:
        return None
    result = dict(route, paths=paths)
    if source_groups is not None:
        result["groups"] = groups
        result["ways"] = list(dict.fromkeys(w for group in groups for w in group))
        if len(paths) != len(route["paths"]):
            result["partial"] = True
    return result


def clean_routes(routes, min_path_m=100, min_total_m=500):
    """Filter short fragments and same-name subrelations, preserving branches.

    One route can use the same road as another route. Keep distinct course
    names and keep both banks when their geometry uses different OSM ways.
    A subset is dropped only when covered by one other named relation.
    """
    if min_path_m < 0 or min_total_m < 0:
        raise ValueError("Negative distance threshold")
    filtered = [item for route in routes
                if (item := _filter_paths(route, min_path_m, min_total_m))]
    by_name = {}
    result = []
    for route in sorted(filtered, key=lambda r: (-len(set(r["ways"])), r["id"])):
        name = "".join(unicodedata.normalize("NFC", route["name"]).casefold().split())
        category = (route["kind"], name)
        retained = by_name.setdefault(category, [])
        ways = set(route["ways"])
        if ways and any(ways <= other for other in retained):
            continue
        retained.append(ways)
        result.append(route)
    return sorted(result, key=lambda r: r["id"])


PAVED = {
    "paved", "asphalt", "concrete", "concrete:lanes", "concrete:plates",
    "paving_stones", "sett", "unhewn_cobblestone", "cobblestone",
    "cobblestone:flattened", "metal", "wood", "bricks",
}
UNPAVED = {
    "unpaved", "compacted", "fine_gravel", "gravel", "pebblestone",
    "ground", "dirt", "earth", "grass", "mud", "rock", "sand", "clay",
    "woodchips", "grass_paver", "stone", "bare_rock",
}


def add_stats(route, ways, attributes):
    """Attach observed highway and surface lengths to each retained path.

    Do not infer pavement from the highway class or an untagged bicycle
    route. Distances use unsimplified coordinates of the original ways.
    """
    stats = []
    for group in route["groups"]:
        steps = paved = unpaved = 0.0
        for ref in group:
            tags = attributes.get(ref, {})
            length = length_m([(x, y) for _, x, y in ways[ref]])
            if tags.get("highway") == "steps":
                steps += length
            surface = tags.get("surface", "")
            if surface in PAVED:
                paved += length
            elif surface in UNPAVED:
                unpaved += length
        stats.append(dict(stepsM=round(steps), pavedM=round(paved),
                          unpavedM=round(unpaved), surfaceM=round(paved) + round(unpaved)))
    route["pathStats"] = stats
    return route
