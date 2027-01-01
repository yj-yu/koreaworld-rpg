"""Resolve exact OSM way geometry while retaining only requested references.

Coordinates are WGS84 (longitude, latitude). Administrative boundary and route
come from the same Korea extract. A rectangular exclusion would also drop
trails on neighbouring slopes.
"""

from itertools import chain

import osmium
from shapely import LineString, contains_xy, get_parts, polygonize_full, prepare, union_all


SEOUL = 2297418
WAY_ATTRIBUTES = ("highway", "surface", "bicycle", "foot", "sac_scale")
MAIN_ROLES = {"", "route", "forward", "backward"}


def filtered(source, entity, ids):
    stream = osmium.FileProcessor(str(source), entity)
    return stream.with_filter(osmium.filter.IdFilter(ids))


def seoul_outline(source):
    """Fail closed on an incomplete national extract or changed boundary schema."""
    for relation in filtered(source, osmium.osm.RELATION, [SEOUL]):
        if (relation.tags.get("boundary") != "administrative"
                or relation.tags.get("admin_level") != "4"):
            raise ValueError("Unexpected Seoul boundary metadata")
        if any(m.role == "inner" for m in relation.members):
            raise ValueError("Review Seoul boundary holes before extraction")
        return {m.ref for m in relation.members if m.type == "w" and m.role == "outer"}
    raise ValueError("Missing Seoul boundary relation")


def seoul_polygon(outline, refs, coords):
    if not outline:
        raise ValueError("Empty Seoul boundary")
    try:
        lines = [
            LineString([coords[n] for n in refs[w]])
            for w in sorted(outline)
        ]
    except KeyError as error:
        raise ValueError("Missing Seoul boundary geometry") from error
    polygons, cuts, loose, invalid = polygonize_full(lines)
    if polygons.is_empty or any(not part.is_empty for part in (cuts, loose, invalid)):
        raise ValueError("Incomplete Seoul boundary ring")
    area = union_all(get_parts(polygons))
    if not area.is_valid or not contains_xy(area, 126.978, 37.566):
        raise ValueError("Invalid Seoul boundary")
    prepare(area)
    return area


def read_ways(source, ids, allow, attributes=None):
    """Read selected ways, then their nodes, without a national location index.

    A missing node excludes its entire way, as does any intersection with
    Seoul. No segment crosses an unobserved stretch. Eligible members that
    are also boundary ways never enter the output.
    """
    ids = set(ids)
    outline = seoul_outline(source)
    refs, tags = {}, {}
    for way in filtered(source, osmium.osm.WAY, ids | outline):
        if way.id not in outline:
            if not allow(way.tags):
                continue
            if attributes is not None:
                tags[way.id] = {k: way.tags.get(k, "") for k in WAY_ATTRIBUTES}
        refs[way.id] = tuple(n.ref for n in way.nodes)

    wanted = set(chain.from_iterable(refs.values()))
    coords = {}
    for node in filtered(source, osmium.osm.NODE, wanted):
        if node.location.valid():
            coords[node.id] = (node.location.lon, node.location.lat)
    area = seoul_polygon(outline, refs, coords)
    ways = {}
    for way, nodes in refs.items():
        if way in outline or len(nodes) < 2 or any(n not in coords for n in nodes):
            continue
        geometry = LineString([coords[n] for n in nodes])
        if not geometry.length or area.intersects(geometry):
            continue
        ways[way] = [(n, *coords[n]) for n in nodes]
        if attributes is not None:
            attributes[way] = tags[way]
    return ways


def orient_start(nodes, role, following):
    """When a run starts, use the next member as evidence of orientation."""
    if role == "backward":
        return nodes[::-1]
    if role == "forward" or not following:
        return nodes
    following_nodes, following_role = following
    candidates = set()
    if following_role != "backward":
        candidates.add(following_nodes[0][0])
    if following_role != "forward":
        candidates.add(following_nodes[-1][0])
    if nodes[0][0] in candidates and nodes[-1][0] not in candidates:
        return nodes[::-1]
    return nodes


def assemble(members, ways, groups=None):
    """Keep relation order and only join adjacent members at shared node IDs.

    Optional groups associate each returned path with its own way IDs.
    A repeated way is legitimate, e.g. a return leg of a summit trail.
    """
    runs, used = [], []
    current = None
    eligible = [
        (ways[way], role) if role in MAIN_ROLES and way in ways else None
        for way, role in members
    ]
    eligible.append(None)
    for index, (way, role) in enumerate(members):
        if not eligible[index]:
            current = None
            continue
        nodes = ways[way]
        if role == "backward":
            nodes = nodes[::-1]
        if current and role not in {"forward", "backward"} and current[-1][0] == nodes[-1][0]:
            nodes = nodes[::-1]
        if current and current[-1][0] == nodes[0][0]:
            current.extend(nodes[1:])
        else:
            current = list(orient_start(ways[way], role, eligible[index + 1]))
            runs.append(current)
            if groups is not None:
                groups.append([])
        if groups is not None:
            groups[-1].append(way)
        used.append(way)
    paths = [[[lon, lat] for _, lon, lat in run] for run in runs]
    return paths, used
