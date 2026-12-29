"""Keep the mapped Sinanju station square and platforms free of infill.

Coordinates are in world metres. The square (w1415628657) and the
canopy (w1573653047) follow OpenStreetMap. The platform between the
canopy and the station (w378041859) is estimated from the first track,
the wall ends, Sentinel-2 and a photograph from the train.
"""

import struct

from shapely.geometry import Polygon
from shapely.ops import unary_union

CLEAR = unary_union([
    Polygon([(-121220.55, -225775.08), (-121184.29, -225784.46),
             (-121206.17, -225863.88), (-121242.44, -225854.49)]),
    Polygon([(-121312.42, -225851.64), (-121289.13, -225857.35),
             (-121220.78, -225595.51), (-121244.13, -225589.80)]),
    Polygon([(-121227.15, -225716.61), (-121276.27, -225886.55),
             (-121293.30, -225881.62), (-121289.24, -225857.14),
             (-121250.67, -225709.72)]),
])


def clear_station(slots):
    """Filter estimates in the station tile and its eight neighbours."""
    dropped = 0
    for tz in range(-453, -450):
        for tx in range(-244, -241):
            index = (tz & 31)*32 + (tx & 31)
            group = slots.get(index)
            if not group:
                continue
            ox, oz = tx*500 - 250, tz*500 - 250
            for i in range(len(group)-1, -1, -1):
                record = group[i]
                if record[3] != 1 or record[0] & 15 != 4:
                    continue
                points = [(ox+x/64, oz+z/64) for x, z in struct.iter_unpack('<HH', record[4:])]
                if CLEAR.intersects(Polygon(points)):
                    del group[i]
                    dropped += 1
    return dropped
