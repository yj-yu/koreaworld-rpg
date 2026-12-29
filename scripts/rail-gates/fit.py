"""Fit a unique existing road through one continuous ground-level railway."""
from math import dist, floor, hypot
from tiles import nearby_roads, nearby_tracks, encode


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def sub(a, b):
    return a[0] - b[0], a[1] - b[1]


def intersect(a, b, p, q):
    rail, road = sub(b, a), sub(q, p)
    det = cross(rail, road)
    if abs(det) < 1e-5:
        return
    d = sub(p, a)
    u, v = cross(d, road) / det, cross(d, rail) / det
    if not (0 <= u <= 1 and 0 <= v <= 1):
        return
    point = a[0] + rail[0] * u, a[1] + rail[1] * u
    return point, u, abs(det) / (hypot(*rail) * hypot(*road))


def mark(points, station, reach):
    # Work in distance along the original polyline. Keep the original
    # vertices. Add two inner and two outer samples only where needed
    # to make the entry and exit unambiguous at the game's 5 m spacing.
    lengths = [0.]
    for a, b in zip(points, points[1:]):
        lengths.append(lengths[-1] + dist(a[:2], b[:2]))
    if station - reach < 4 or lengths[-1] - station - reach < 4:
        return
    out = []
    for s, point in zip(lengths, points):
        d = abs(s - station)
        if d < reach + 18 and point[2] % 4:
            return
        x, z, h = point
        out.append((s, (x, z, h + (2 if d <= reach else 0))))
    for sign in (-1, 1):
        for inside, shift in ((True, -.38), (False, .8)):
            pos = station + sign * (reach + shift)
            if any(abs(s - pos) < .33 for s in lengths):
                continue
            i = next(i for i, s in enumerate(lengths) if s > pos)
            a, b = points[i - 1:i + 1]
            if a[2] % 4 or b[2] % 4 or a[2] != b[2]:
                return
            k = (pos - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
            x, z = (round(a[j] + (b[j] - a[j]) * k, 1) for j in [0, 1])
            out.append((pos, (x, z, a[2] + (2 if inside else 0))))
    changed = [point for _, point in sorted(out)]
    if any(dist(a[:2], b[:2]) < .2 for a, b in zip(changed, changed[1:])):
        return
    return changed


def bank_meetings(points, roads):
    # rail-bank stores one ground-level cut per metre. Preserve those
    # locations despite interpolation onto the 0.1 m railway grid.
    meetings = set()
    for a, b in zip(points, points[1:]):
        if a[2] % 4 == 1 or b[2] % 4 == 1:
            continue
        for p, q, _, flags, _ in roads:
            if flags & 64:
                continue
            hit = intersect(a, b, p, q)
            if hit:
                meetings.add(tuple(floor(v + .5) for v in hit[0]))
    return meetings


def select(x, z, restored):
    origin = x, z
    roads = list(nearby_roads(x, z))
    if not roads:
        return
    matched = []
    for key, index, kind, points in nearby_tracks(x, z, restored):
        if any(p[2] % 4 and dist(p[:2], origin) < 28 for p in points):
            return
        station = 0
        for a, b in zip(points, points[1:]):
            length = dist(a[:2], b[:2])
            if dist(a[:2], origin) <= length + 16:
                for p, q, cls, flags, width in roads:
                    hit = intersect(a, b, p, q)
                    if not hit or dist(origin, hit[0]) > 16:
                        continue
                    point, u, sine = hit
                    if kind or flags or cls not in (3, 4) or sine < .7 or not 30 <= width <= 76:
                        return
                    matched.append((key, index, points, station + u * length,
                                    point, width / (20 * sine)))
            station += length
    if not matched:
        return
    key, index, before, station, point, radius = matched[0]
    if dist(origin, point) > 12 or radius > 5:
        return
    for rk, ri, _, _, other, r in matched[1:]:
        if (rk, ri) != (key, index) or dist(point, other) > .3 or abs(radius - r) > .15:
            return
    after = mark(before, station, radius)
    if after and bank_meetings(before, roads) == bank_meetings(after, roads):
        return key, index, encode(before), encode(after), tuple(round(k, 1) for k in point)
