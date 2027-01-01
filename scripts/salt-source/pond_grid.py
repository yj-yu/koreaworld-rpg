"""Map salt pond outlines to the farmland grid used by the web renderer."""

import math

from shapely import LineString, Polygon, box, get_parts, make_valid, polygonize_full, union_all


def polygons(geometry):
    """A repaired self-touching way may also contain collapsed edges."""
    if geometry.is_empty:
        return
    if isinstance(geometry, Polygon):
        yield geometry
    elif geometry.geom_type in ("MultiPolygon", "GeometryCollection"):
        for part in geometry.geoms:
            yield from polygons(part)


def rings(parts):
    built, cuts, dangles, invalid = polygonize_full([LineString(path) for path in parts])
    if built.is_empty or any(not x.is_empty for x in (cuts, dangles, invalid)):
        raise ValueError("Incomplete pond ring")
    return union_all(get_parts(built))


def pond(outer, inner):
    shell = rings(outer)
    if not inner:
        return shell
    holes = rings(inner)
    if not shell.covers(holes):
        raise ValueError("Hole outside salt pond")
    return shell.difference(holes)


def single(path):
    if len(path) < 4 or path[0] != path[-1]:
        raise ValueError("Open salt pond")
    shape = Polygon(path)
    return shape if shape.is_valid else union_all(list(polygons(make_valid(shape))))


def footprint(outlines, cell, areas):
    """Coverage in ten-thousandths of a block, restricted to the survey areas.

    Union before measuring so shared boundaries and nested ways never double
    the evidence. Ratios use projected area in the game's grid, not surveyed
    hectares. Include each covered block only once across overlapping areas.
    """
    geometry = union_all(outlines)
    if geometry.is_empty or not geometry.is_valid:
        raise ValueError("No valid pond geometry")
    candidates = set()
    for part in polygons(geometry):
        left, bottom, right, top = part.bounds
        for i in range(math.floor(left / cell), math.ceil(right / cell)):
            for j in range(math.floor(bottom / cell), math.ceil(top / cell)):
                x, y = (i + .5) * cell, (j + .5) * cell
                if any(math.hypot(x - a, y - b) <= radius for a, b, radius in areas):
                    candidates.add((i, j))
    result = []
    for i, j in sorted(candidates):
        bounds = box(i * cell, j * cell, (i + 1) * cell, (j + 1) * cell)
        amount = round(10000 * geometry.intersection(bounds).area / (cell * cell))
        if amount:
            result.append([i, j, amount])
    return result
