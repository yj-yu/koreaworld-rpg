"""Read coastal search candidates from a Geofabrik South Korea OSM extract.

Run with Python 3.10+, osmium 4.4 and Shapely 2.1. No OSM geometry is
shipped. Areas are represented by an interior label point, never the
bounding box centre (often in the sea for crescent-shaped islands).
"""
import osmium
import shapely

TAGS = (
    ("place", "island"), ("place", "islet"),
    ("natural", "cape"), ("natural", "beach"),
    ("amenity", "ferry_terminal"), ("harbour", "yes"),
    ("landuse", "harbour"), ("seamark:type", "harbour"),
    ("leisure", "marina"),
    ("water", "harbour"), ("waterway", "dock"),
    ("man_made", "pier"),
)


def label_point(area):
    shape = shapely.from_wkb(area)
    if not shape.is_valid:
        shape = shapely.make_valid(shape)
    # A remote, smaller rock should not become the anchor for an archipelago.
    pieces = [g for g in shapely.get_parts(shape) if g.area > 0]
    if not pieces:
        return None
    main = max(pieces, key=lambda g: g.area)
    centroid = main.centroid
    anchor = centroid if main.contains(centroid) else main.representative_point()
    return anchor.x, anchor.y


def read_features(path):
    factory = osmium.geom.WKBFactory()
    stream = (
        osmium.FileProcessor(str(path))
        .with_locations("sparse_mem_array")
        .with_areas(osmium.filter.TagFilter(*TAGS))
        .with_filter(osmium.filter.TagFilter(*TAGS))
        .with_filter(osmium.filter.KeyFilter("name", "name:ko"))
    )
    for feature in stream:
        if feature.is_node():
            key = f"n{feature.id}"
            point = (feature.location.lon, feature.location.lat)
        elif feature.is_area():
            key = ("w" if feature.from_way() else "r") + str(feature.orig_id())
            try:
                point = label_point(factory.create_multipolygon(feature))
            except (RuntimeError, shapely.GEOSException):
                continue
        elif feature.is_way() and not feature.is_closed():
            # An open coastline fragment is not an island outline.
            if not (feature.tags.get("natural") == "beach"
                    or feature.tags.get("man_made") == "pier"):
                continue
            if not all(n.location.valid() for n in feature.nodes) or len(feature.nodes) < 2:
                continue
            key = f"w{feature.id}"
            line = shapely.LineString([(n.lon, n.lat) for n in feature.nodes])
            mid = line.interpolate(0.5, normalized=True)
            point = (mid.x, mid.y)
        else:
            continue
        if point:
            yield key, dict(feature.tags), *point
