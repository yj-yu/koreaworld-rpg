"""Select an original mapped vertex. This is not an assertion of trail access."""

from math import cos, radians


def shore_vertex(shape):
    if shape.is_empty or not shape.is_valid:
        return None
    # Use the largest component, ignoring islands and other interior rings.
    polygon = max(shape.geoms, key=lambda part: part.area)
    point = polygon.representative_point()
    scale = cos(radians(point.y))

    def distance(vertex):
        x, y = vertex
        return ((x - point.x) * scale) ** 2 + (y - point.y) ** 2

    return min(polygon.exterior.coords, key=lambda xy: (distance(xy), xy))


def waterfall_vertex(line):
    if line.is_empty or not line.length:
        return None
    point = line.interpolate(0.5, normalized=True)
    return min(line.coords, key=lambda xy: ((xy[0] - point.x)**2 + (xy[1] - point.y)**2, xy))
