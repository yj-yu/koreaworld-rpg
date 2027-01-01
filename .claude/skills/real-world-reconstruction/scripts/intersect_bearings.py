#!/usr/bin/env python3
"""Estimate a plan position from two horizontal bearings in one metre-based EN frame."""
import argparse
import json
import math


def direction(heading):
    angle = math.radians(heading % 360)
    return math.sin(angle), math.cos(angle)


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def intersect(rays, checks, min_angle):
    if any(not math.isfinite(value) for ray in rays + checks for value in ray):
        raise ValueError("Coordinates and headings must be finite.")
    if not 0 < min_angle <= 90:
        raise ValueError("--min-angle must be greater than 0 and at most 90 degrees.")
    (e1, n1, h1), (e2, n2, h2) = rays
    u, v = direction(h1), direction(h2)
    delta = e2 - e1, n2 - n1
    det = cross(u, v)
    angle = math.degrees(math.atan2(abs(det), abs(u[0] * v[0] + u[1] * v[1])))
    if angle + 1e-10 < min_angle or abs(det) < 1e-12:
        raise ValueError(f"Poor crossing angle ({angle:.2f} degrees). Choose another viewpoint.")
    t, s = cross(delta, v) / det, cross(delta, u) / det
    if min(t, s) <= 0:
        raise ValueError("Intersection is at or behind a camera. Check the feature and heading.")
    east, north = e1 + t * u[0], n1 + t * u[1]
    if not all(map(math.isfinite, (east, north, t, s))):
        raise ValueError("Coordinates exceed the numeric range. Use a site-local frame.")
    residuals = []
    for e, n, heading in checks:
        de, dn = east - e, north - n
        if math.hypot(de, dn) < 1e-8:
            raise ValueError("A check camera coincides with the estimated feature.")
        predicted = math.degrees(math.atan2(de, dn)) % 360
        error = (predicted - heading + 180) % 360 - 180
        residuals.append({"predicted_deg": round(predicted, 4) % 360, "error_deg": round(error, 4)})
    return {"east_m": round(east, 4), "north_m": round(north, 4),
            "crossing_deg": round(angle, 3), "range_m": [round(t, 3), round(s, 3)],
            "independent_checks": residuals}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key, help_text in [("--ray", "Fit exactly two bearings."),
                           ("--check", "Optional independent observation. Repeat as needed.")]:
        parser.add_argument(key, nargs=3, action="append", type=float, default=[],
                            metavar=("EAST_M", "NORTH_M", "HEADING_DEG"), help=help_text)
    parser.add_argument("--min-angle", type=float, default=10,
                        help="Minimum acute crossing angle in degrees (default 10).")
    args = parser.parse_args()
    if len(args.ray) != 2:
        parser.error("Supply exactly two --ray observations from different camera positions.")
    try:
        result = intersect(args.ray, args.check, args.min_angle)
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(result, allow_nan=False))


if __name__ == "__main__":
    main()
