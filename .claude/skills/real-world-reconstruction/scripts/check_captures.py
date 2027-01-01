#!/usr/bin/env python3
"""Compare before/after camera metadata in a JSON capture ledger (X/Z ground, Y up, metres)."""
import argparse
import json
import math
from pathlib import Path
import sys


def number(value):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError(f"Expected a finite number, got {value!r}")
    return value


def vector(value, size):
    if not isinstance(value, list) or len(value) != size:
        raise ValueError(f"Expected an array of {size} numbers")
    return tuple(map(number, value))


def viewport_size(frame):
    size = vector(frame["viewport_px"], 2)
    if any(v < 1 or v != int(v) for v in size):
        raise ValueError("Viewport must have positive integer dimensions")
    return tuple(map(int, size))


def camera(frame, walking):
    eye = vector(frame["eye_m"], 3)
    target = vector(frame["look_at_m"], 3)
    delta = tuple(b - a for a, b in zip(eye, target))
    length = math.hypot(*delta)
    if length == 0:
        raise ValueError("Look-at point coincides with the camera")
    vfov = number(frame["vertical_fov_deg"])
    if not 0 < vfov < 180:
        raise ValueError("Vertical FOV must be between 0 and 180 degrees")
    viewport = viewport_size(frame)
    height = eye[1] - number(frame["surface_y_m"]) if walking else eye[1]
    return eye, height, tuple(d / length for d in delta), vfov, viewport


def street_camera(reference):
    x, z = vector(reference["xz_m"], 2)
    eye_height = number(reference["eye_above_surface_m"])
    heading = math.radians(number(reference["heading_deg"]) % 360)
    pitch = number(reference["pitch_deg"])
    hfov = number(reference["horizontal_fov_deg"])
    if not -90 <= pitch <= 90 or not 0 < hfov < 180:
        raise ValueError("Expected pitch in [-90, 90] and horizontal FOV in (0, 180)")
    pitch = math.radians(pitch)
    direction = (math.sin(heading) * math.cos(pitch), math.sin(pitch),
                 -math.cos(heading) * math.cos(pitch))
    width, height = viewport_size(reference)
    vfov = math.degrees(2 * math.atan(math.tan(math.radians(hfov) / 2) * height / width))
    return (x, 0, z), eye_height, direction, vfov, (width, height)


def compare(a, b, name, metres, degrees, check_aspect=False):
    eye_a, height_a, direction_a, fov_a, size_a = a
    eye_b, height_b, direction_b, fov_b, size_b = b
    horizontal = math.hypot(eye_a[0] - eye_b[0], eye_a[2] - eye_b[2])
    # The unit-vector chord is stable near zero and across the north meridian.
    angle = math.degrees(2 * math.asin(min(1, math.dist(direction_a, direction_b) / 2)))
    gaps = [("horizontal metres", horizontal, metres), ("eye height metres", abs(height_a - height_b), metres),
            ("view angle degrees", angle, degrees), ("vertical FOV degrees", abs(fov_a - fov_b), degrees)]
    problems = [f"{name}: {label} differ by {gap:.5g} (limit {limit:g})"
                for label, gap, limit in gaps if gap > limit]
    if check_aspect:
        if size_a[0] * size_b[1] != size_b[0] * size_a[1]:
            problems.append(f"{name}: viewport aspect ratios differ")
    elif size_a != size_b:
        problems.append(f"{name}: viewport changed")
    return problems


def check(rows, metres, degrees):
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected a non-empty JSON list of capture pairs")
    ids, problems = set(), []
    for index, row in enumerate(rows):
        name = f"row {index + 1}"
        try:
            name = row["id"]
            if not isinstance(name, str) or not name.strip() or name in ids:
                raise ValueError("Expected a unique non-empty string ID")
            ids.add(name)
            mode = row["mode"]
            if mode not in ("walking", "fixed"):
                raise ValueError("Mode must be walking or fixed")
            a, b = [camera(row[side], mode == "walking") for side in ("before", "after")]
            problems.extend(compare(a, b, name, metres, degrees))
            if "reference" in row:
                if mode != "walking":
                    raise ValueError("A street reference uses walking mode and height above the surface")
                ref = street_camera(row["reference"])
                for side, frame in (("before", a), ("after", b)):
                    problems.extend(compare(frame, ref, f"{name}: {side} vs reference", metres, degrees,
                                            check_aspect=True))
        except (KeyError, TypeError, ValueError) as error:
            problems.append(f"{name}: invalid capture: {error}")
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ledger", type=Path)
    parser.add_argument("--metres", type=float, default=.03, help="Position tolerance (default 0.03 m)")
    parser.add_argument("--degrees", type=float, default=.10, help="Angle tolerance (default 0.10°)")
    args = parser.parse_args()
    if any(not math.isfinite(v) or v < 0 for v in (args.metres, args.degrees)):
        parser.error("Tolerances must be finite and nonnegative")
    try:
        rows = json.loads(args.ledger.read_text(encoding="utf-8"))
        issues = check(rows, args.metres, args.degrees)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    if issues:
        print("\n".join(issues), file=sys.stderr)
        return 1
    print(f"{len(rows)} capture pair(s) matched.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
