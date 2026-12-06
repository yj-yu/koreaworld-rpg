#!/usr/bin/env python3
"""Reconcile an independent scene inventory with a persistent JSONL review history."""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import sys

BUILDINGS = {"building", "annex", "passage"}
FACADE_COVERAGE = ("principal", "partial", "aerial_only")
VIEWS = {
    **{kind: ("east", "west", "south", "north", "top") for kind in BUILDINGS},
    "road": ("start", "end", "cross_section"),
    "trail": ("trailhead", "junction", "profile"),
    "terrain": ("overview", "profile", "seam"),
    "crossing": ("approach", "side"),
    "landmark": ("approach", "context"),
    "sports_ground": ("approach", "sideline", "top"),
    "waterbody": ("approach", "shore", "overview"),
}


def required_text(row, key):
    value = row.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"expected nonempty text in {key!r}")
    return value.strip()


def text_list(value, field):
    if not isinstance(value, list) or not all(isinstance(v, str) and v.strip() for v in value):
        raise ValueError(f"expected an array of names in {field!r}")
    if not value or len(set(value)) != len(value):
        raise ValueError(f"{field!r} must have distinct, nonempty entries")
    return value


def geojson_kind(props):
    # A building part may belong to another inventory item. Let the exporter
    # decide that relationship instead of counting each wing as a building.
    if props.get("building:part") not in (None, "no"):
        raise ValueError("group building:part with its owner or assign an explicit kind")
    if props.get("building") not in (None, "no"):
        return "building"
    highway = props.get("highway")
    if highway == "crossing":
        return "crossing"
    if highway == "path" and props.get("sac_scale"):
        return "trail"
    if highway:
        return "road"
    raise ValueError("unclassified GeoJSON feature: set kind and any custom views")


def inventory_rows(data):
    if isinstance(data, dict) and data.get("type") == "FeatureCollection":
        features = data["features"]
        if not isinstance(features, list):
            raise ValueError("GeoJSON features must be an array")
        for feature in features:
            if not isinstance(feature, dict) or feature.get("type") != "Feature":
                raise ValueError("expected a GeoJSON Feature")
            props = feature.get("properties")
            if not isinstance(props, dict):
                raise ValueError("export audit properties on each GeoJSON feature")
            row = dict(props)
            feature_id = row.get("id", feature.get("id", row.get("@id")))
            if isinstance(feature_id, (str, int)) and not isinstance(feature_id, bool):
                row["id"] = str(feature_id)
            if "kind" not in row:
                try:
                    row["kind"] = geojson_kind(row)
                except ValueError as error:
                    raise ValueError(f"feature {feature_id!r}: {error}") from error
            yield row
    elif isinstance(data, list):
        yield from data
    else:
        raise ValueError("expected an inventory array or GeoJSON FeatureCollection")


def load_inventory(path, revision):
    items = {}
    for row in inventory_rows(json.loads(path.read_text(encoding="utf-8"))):
        if not isinstance(row, dict):
            raise ValueError("inventory rows must be objects")
        key = required_text(row, "id")
        kind = required_text(row, "kind")
        if key in items:
            raise ValueError(f"duplicate inventory ID {key!r}")
        if revision and "revision" not in row:
            row["revision"] = revision
        views = text_list(row.get("views", list(VIEWS.get(kind, ()))), "views")
        items[key] = (kind, required_text(row, "revision"), views)
    if not items:
        raise ValueError("inventory is empty")
    return items


def load_reviews(path):
    latest, differences = {}, {}
    if path is None:
        return latest, differences
    for line_num, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
            if not isinstance(row, dict):
                raise ValueError("review rows must be objects")
            key = required_text(row, "id")
            required_text(row, "revision")
            if row.get("status") not in ("verified", "differs", "blocked"):
                raise ValueError("expected verified, differs or blocked")
            required_text(row, "observation")
            if "facade_coverage" in row and row["facade_coverage"] not in FACADE_COVERAGE:
                raise ValueError(f"expected facade_coverage to be one of {', '.join(FACADE_COVERAGE)}")
            if row["status"] == "blocked" and "blocked_reason" in row:
                row["blocked_reason"] = required_text(row, "blocked_reason")
            if row["status"] != "verified":
                required_text(row, "next")
            if row["status"] != "blocked":
                text_list(row.get("sources"), "sources")
                if not isinstance(row.get("views"), dict):
                    raise ValueError("expected a mapping of views to capture files")
            if row["status"] == "differs":
                differences[key] = row
            latest[key] = row
        except (ValueError, KeyError) as error:
            raise ValueError(f"{path}:{line_num}: {error}") from error
    return latest, differences


def assess(item, row, folder, prior_difference, improve):
    _, revision, views = item
    if row is None:
        return "unseen", "inspect this object"
    if row["revision"] != revision:
        return "stale", f"reviewed {row['revision']}, current {revision}"
    if row["status"] == "blocked":
        return "blocked", row["next"]
    paths = set()
    for view in views:
        name = row["views"].get(view)
        if not isinstance(name, str) or not name.strip():
            return "missing_evidence", f"capture {view}"
        file = (folder / name).resolve()
        if file in paths:
            return "missing_evidence", f"{view} reuses another view's file"
        if not file.is_file() or file.stat().st_size == 0:
            return "missing_evidence", f"missing or empty {view} capture: {name}"
        paths.add(file)
    if improve and row["status"] == "verified" and prior_difference is not None:
        view = row.get("comparison_view")
        resolution = row.get("resolution")
        if not isinstance(resolution, str) or not resolution.strip() or not isinstance(view, str):
            return "needs_recheck", "record the resolution and the matched comparison_view"
        old = prior_difference["views"].get(view)
        new = row["views"].get(view)
        if not isinstance(old, str) or not isinstance(new, str) or view not in views:
            return "needs_recheck", "capture the same named view as the reported difference"
        before = (folder / old).resolve()
        if before == (folder / new).resolve() or not before.is_file() or before.stat().st_size == 0:
            return "needs_recheck", "retain separate before and after files for the matched view"
        if digest(before) == digest((folder / new).resolve()):
            return "needs_recheck", "the matched before and after files have identical contents"
    return row["status"], row.get("next", row["observation"])


@lru_cache(maxsize=4096)
def digest(path):
    with path.open("rb") as source:
        checksum = hashlib.sha256()
        for chunk in iter(lambda: source.read(262144), b""):
            checksum.update(chunk)
        return checksum.digest()


def assess_scope(selected, history, differences, folder, improve):
    results = {}
    building_sets = defaultdict(list)
    for key, item in selected.items():
        row = history.get(key)
        results[key] = assess(item, row, folder, differences.get(key), improve)
        kind, _, views = item
        if kind in BUILDINGS and len(views) > 1 and results[key][0] in ("verified", "differs"):
            images = [digest((folder / row["views"][view]).resolve()) for view in views]
            if len(set(images)) != len(images):
                results[key] = ("missing_evidence", "different directions contain the same capture")
            else:
                building_sets[tuple(sorted(images))].append(key)
    for owners in building_sets.values():
        if len(owners) > 1:
            for key in owners:
                results[key] = ("reused_views", "check the capture target for " + ", ".join(owners))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inventory", type=Path)
    parser.add_argument("--reviews", type=Path, help="chronological JSONL; omit for the first survey")
    parser.add_argument("--revision", help="build revision for inventory items lacking their own revision")
    parser.add_argument("--scope", choices=("buildings", "map"), default="map")
    parser.add_argument("--mode", choices=("review", "improve"), default="improve")
    args = parser.parse_args()
    try:
        inventory = load_inventory(args.inventory, args.revision)
        history, differences = load_reviews(args.reviews)
        folder = args.reviews.parent if args.reviews else Path.cwd()
        selected = {k: item for k, item in inventory.items()
                    if args.scope == "map" or item[0] in BUILDINGS}
        if not selected:
            raise ValueError(f"no items within scope {args.scope!r}")
        counts, blocked_reasons, queue = Counter(), Counter(), []
        facade_coverage = Counter()
        accepted = {"verified", "differs"} if args.mode == "review" else {"verified"}
        results = assess_scope(selected, history, differences, folder, args.mode == "improve")
        for key, item in selected.items():
            status, action = results[key]
            counts[status] += 1
            if item[0] in BUILDINGS:
                row = history.get(key)
                coverage = (row.get("facade_coverage", "unreported")
                            if row and row["revision"] == item[1] else "unreported")
                facade_coverage[coverage] += 1
            if status == "blocked":
                blocked_reasons[history[key].get("blocked_reason", "unspecified")] += 1
            if status not in accepted:
                queue.append({"id": key, "kind": item[0], "state": status, "next": action})
        unmatched = sorted(history.keys() - inventory.keys())
        complete = not queue and not unmatched
        print(json.dumps({"scope": args.scope, "mode": args.mode, "total": len(selected),
                          "by_kind": Counter(item[0] for item in selected.values()),
                          "counts": counts, "facade_coverage": facade_coverage,
                          "blocked_reasons": blocked_reasons, "queue": queue, "unmatched_ids": unmatched,
                          "complete": complete}, ensure_ascii=False, indent=2))
        return 0 if complete else 1
    except (ValueError, OSError, KeyError) as error:
        print(f"Invalid audit input: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
