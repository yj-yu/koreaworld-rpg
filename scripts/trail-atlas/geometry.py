"""Meter-space display geometry for a single continuous source path."""

from bisect import bisect_right
from itertools import accumulate
import math
from pathlib import Path
import sys

from shapely import LineString

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "cycle-source"))
from route_metrics import distance_m, EARTH_RADIUS_M


MAX_VERTICES = 2000
MIN_TOLERANCE = 2
METRES_PER_DEGREE = math.pi * EARTH_RADIUS_M / 180


def e5(value):
    return round(value * 100000)


def encode(coords):
    """Google-style signed delta stream in game order, longitude first."""
    out = []
    previous = [0, 0]
    for pair in coords:
        for axis, value in enumerate(pair):
            delta = value - previous[axis]
            previous[axis] = value
            n = 2 * delta if delta >= 0 else -2 * delta - 1
            while n >= 32:
                out.append(chr(63 + 32 + (n & 31)))
                n >>= 5
            out.append(chr(63 + n))
    return "".join(out)


class Leg:
    def __init__(self, path):
        lengths = (distance_m(a, b) for a, b in zip(path, path[1:]))
        self.offsets = list(accumulate(lengths, initial=0.0))
        self.length = self.offsets[-1]
        if not math.isfinite(self.length) or self.length <= 0:
            raise ValueError("Invalid path length")
        self.path = path
        self.midpoint = self.at(self.length / 2)

    def at(self, distance):
        if distance <= 0:
            return self.path[0]
        if distance >= self.length:
            return self.path[-1]
        i = bisect_right(self.offsets, distance)
        ratio = (distance - self.offsets[i - 1]) / (self.offsets[i] - self.offsets[i - 1])
        return [a + (b - a) * ratio for a, b in zip(self.path[i - 1], self.path[i])]

    def samples(self, spacing=250):
        yield self.path[0]
        for distance in range(spacing, math.ceil(self.length), spacing):
            yield self.at(distance)
        yield self.path[-1]

    def simplified(self):
        """Preserve endpoints and use a coarser stroke only for very long legs."""
        lon, lat = self.midpoint
        ky = METRES_PER_DEGREE
        kx = ky * math.cos(math.radians(lat))
        line = LineString([((x - lon) * kx, (y - lat) * ky) for x, y in self.path])
        tolerance = MIN_TOLERANCE
        while True:
            # Keep a mapped loop, even if its start and end share a coordinate.
            reduced = line.simplify(tolerance, preserve_topology=False)
            if len(reduced.coords) <= MAX_VERTICES:
                break
            tolerance += 1
        coords = []
        for x, y in reduced.coords:
            point = (e5(x / kx + lon), e5(y / ky + lat))
            if not coords or coords[-1] != point:
                coords.append(point)
        if len(coords) < 2:
            raise ValueError("Path lost at E5 precision")
        return coords, tolerance
