"""Spatial join of offline pin inventory with independent route sections."""

import argparse
from collections import Counter, defaultdict
import json
from math import cos, hypot, radians
from pathlib import Path
import re

from shapely import LineString, Point, STRtree
from stop_tags import LIMITS


METRES = 111195
# At 39 degrees north a degree of longitude still exceeds 86 km.
RADIUS = max(radius for radius, _ in LIMITS.values()) / 85000
BICYCLE_ONLY = {"bicycle_parking", "bicycle_repair_station"}


def in_region(lon, lat):
    return 124 < lon < 132 and 33 < lat < 39


def nearby(a, b, metres):
    dx = (a["lon"] - b["lon"]) * cos(radians(a["lat"]))
    return hypot(dx, a["lat"] - b["lat"]) * METRES < metres


def thin(matches):
    """Prefer named records, then closer pins. Re-sort by path, not OSM ID."""
    accepted = defaultdict(list)

    def quality(match):
        row, cost = match
        return (not (row["name"] or row["en"]), cost[0], row["id"])

    result = []
    for row, (offset, path, progress) in sorted(matches, key=quality):
        kind = row["kind"]
        spacing = LIMITS[kind][1]
        if any(nearby(row, other, spacing) for other in accepted[kind, path]):
            continue
        accepted[kind, path].append(row)
        result.append(dict(row, pathIndex=path, distanceM=round(offset), alongM=round(progress)))
    return sorted(result, key=lambda item: (item["pathIndex"], item["alongM"], item["id"]))


def pieces(paths):
    """Overlap consecutive windows by one vertex. Never bridge distinct paths."""
    for index, path in enumerate(paths):
        if len(path) < 2 or not all(in_region(*point) for point in path):
            raise ValueError(f"Invalid path {index}")
        progress = 0
        for start in range(0, len(path) - 1, 64):
            points = path[start:start + 65]
            x0, y0 = points[len(points) // 2]
            xscale = METRES * cos(radians(y0))
            line = LineString([((x - x0) * xscale, (y - y0) * METRES) for x, y in points])
            if line.length:
                yield index, progress, points, line, x0, y0, xscale
                progress += line.length


class StopIndex:
    def __init__(self, rows):
        self.rows = rows
        points = []
        seen = set()
        for row in rows:
            fid = row["id"]
            if fid in seen or not re.fullmatch(r"[nwr][1-9][0-9]*", fid):
                raise ValueError(f"Duplicate or invalid stop ID {fid}")
            if row["kind"] not in LIMITS or not in_region(row["lon"], row["lat"]):
                raise ValueError(f"Invalid stop {fid}")
            points.append(Point(row["lon"], row["lat"]))
            seen.add(fid)
        self.tree = STRtree(points)

    def attach(self, route):
        matches = {}
        for path, start, points, line, x0, y0, xscale in pieces(route["paths"]):
            # Index in degrees, then measure lateral distance in a local plane.
            candidates = self.tree.query(LineString(points), predicate="dwithin", distance=RADIUS)
            for i in candidates:
                row = self.rows[i]
                kind = row["kind"]
                if route["kind"] != "bicycle" and kind in BICYCLE_ONLY:
                    continue
                point = Point((row["lon"] - x0) * xscale, (row["lat"] - y0) * METRES)
                offset = line.distance(point)
                if offset > LIMITS[kind][0]:
                    continue
                cost = (offset, path, start + line.project(point))
                if i not in matches or cost < matches[i]:
                    matches[i] = cost
        return thin((self.rows[i], cost) for i, cost in matches.items())


def join(folder):
    def read(name):
        return json.loads((folder / (name + ".json")).read_text(encoding="utf8"))

    index = StopIndex(read("stop-points"))
    result = {}
    for source in ("trails", "cycle"):
        for route in read(source):
            if route["id"] in result:
                raise ValueError(f"Duplicate route {route['id']}")
            result[route["id"]] = index.attach(route)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    result = join(args.folder)
    counts = Counter(s["kind"] for stops in result.values() for s in stops)
    if not counts:
        parser.error("No stops near supplied routes")
    output = args.folder / "trail-stops.json"
    output.write_text(json.dumps(result, ensure_ascii=False, sort_keys=True), encoding="utf8")
    print(f"{sum(map(bool, result.values()))}/{len(result)} routes, {sum(counts.values())} pins", counts)
