"""Estimated homes at Rimhan-ri. See docs/NORTH_PHOTOS.md#rimhan-ri.

Ten metre samples can pick out the rows more reliably than a corner.
The rows below are fitted houses, never surveyed footprints or a count
of households. Unlike the image tiles, the estimates travel in SKRB.
"""
import math
import struct
from shapely.geometry import Polygon

# House types, inferred separately from peak positions.
# height, width, depth, roof colour, form
TYPES = ((10, 12.5, 14.8, 11, 2), (6, 17.5, 8.6, 11, 1), (4.5, 18.8, 8.6, 14, 0))
RIMHAN = (
    # Three paired arches, a fourth beyond the lane. Two low blocks stand
    # in front. The bend beyond the end house falls towards the fields.
    (14.5, 1, 0, -39), (40, 4.2, 0, -39), (65.5, 7.4, 0, -39),
    (-11, -2.2, 0, -39), (34.5, 27.5, 2, -39), (63.5, 30.9, 2, -39),
    (-59, -8.4, 1, -39), (-35, -5.4, 1, -39),
    (-77, -38, 1, -41), (-51.5, -35.6, 1, -41),
    # Upper lane and ridge.
    (-101, -112, 0, -70), (-85, -79, 0, -70),
    (-129, -96, 0, -70), (-101, -142, 0, -70),
    # Eastern yards.
    (56, -28, 2, -42), (84.5, -25.8, 2, -42), (112.5, -23.6, 2, -42), (141, -21.4, 2, -42),
    (52.5, -52.5, 1, -42), (81, -50.3, 1, -42), (109, -48.1, 1, -42), (137.5, -45.9, 1, -42),
    (136, 3.5, 1, -42), (134, 26, 1, -42),
    (157, 52, 0, -42), (182, 54, 0, -42),
)


def footprint(east, south, kind, angle):
    # The field and road frame is turned 46.3 degrees in the game plane.
    a = math.radians(-46.3)
    x = -30027.7 + math.cos(a)*east - math.sin(a)*south
    z = -26545.82 + math.sin(a)*east + math.cos(a)*south
    a = math.radians(angle)
    w, d = TYPES[kind][1:3]
    c, s = math.cos(a), math.sin(a)
    return [(x + c*u - s*v, z + s*u + c*v)
            for u, v in [(-w/2, d/2), (w/2, d/2), (w/2, -d/2), (-w/2, -d/2)]]


def add_rows(slots):
    """Preserve any mapped footprints in a later survey, including overhangs."""
    nearby = []
    for tx in range(-62, -58):
        for tz in range(-55, -52):
            ox, oz = tx*500 - 250, tz*500 - 250
            for item in slots.get((tz & 31)*32 + (tx & 31), ()):
                pts = [(ox+x/64, oz+z/64) for x, z in struct.iter_unpack('<HH', item[4:])]
                nearby.append(Polygon(pts))
    added = 0
    for row in RIMHAN:
        pts = footprint(*row)
        poly = Polygon(pts)
        if any(other.distance(poly) < 2 for other in nearby):
            continue
        height, _, _, roof, shape = TYPES[row[2]]
        tx, tz = math.floor(poly.centroid.x/500), math.floor(poly.centroid.y/500)
        assert (tx >> 5, tz >> 5) == (-2, -2)
        ox, oz = tx*500 - 250, tz*500 - 250
        pairs = [(round((x-ox)*64), round((z-oz)*64)) for x, z in pts]
        # Estimated footprint, height and roof. Keep the front edge first.
        head = 4 | (2 << 4) | (roof << 8) | (1 << 12) | (shape << 13) | (1 << 15)
        item = struct.pack('<HBB8H', head, round(2*height), 1, *(v for p in pairs for v in p))
        slots.setdefault((tz & 31)*32 + (tx & 31), []).append(item)
        nearby.append(poly)
        added += 1
    return added
