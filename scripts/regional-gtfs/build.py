"""Compile one Korean bus timetable snapshot for the regional game planner."""

import argparse
import csv
import hashlib
import json
import os
import re
import tempfile
import zipfile
from collections import defaultdict
from pathlib import Path

from feed import bus_trips, date, open_feed, seconds, unique


def sorted_calls(feed, trips):
    calls = defaultdict(list)
    fields = "trip_id stop_sequence stop_id departure_time arrival_time"
    for row in feed.rows("stop_times", fields):
        trip = row["trip_id"]
        if trip not in trips:
            continue
        seq = int(row["stop_sequence"])
        if seq < 0:
            raise ValueError(f"Negative stop_sequence for {trip}")
        calls[trip].append((seq, row))
    for trip in sorted(trips):
        ordered = sorted(calls[trip], key=lambda entry: entry[0])
        if len(ordered) < 2 or len({seq for seq, _ in ordered}) != len(ordered):
            raise ValueError(f"Missing calls or duplicate stop_sequence for {trip}")
        yield trip, [row for _, row in ordered]


def timetable(calls):
    # The game has one minute offset per stop. Use departure for boarding,
    # arrival for the terminus, and preserve uncertainty from rounding, dwell,
    # and publisher-estimated times. Never round a departure up and let the
    # player catch a bus that has already left.
    last = len(calls) - 1
    previous = -1
    times = []
    approximate = False
    for i, row in enumerate(calls):
        if i < last and row.get("pickup_type") not in (None, "", "0"):
            raise ValueError("Restricted pickup is not supported")
        if i > 0 and row.get("drop_off_type") not in (None, "", "0"):
            raise ValueError("Restricted drop-off is not supported")
        arrival = seconds(row["arrival_time"])
        departure = seconds(row["departure_time"])
        if not previous <= arrival <= departure:
            raise ValueError("Non-monotonic times, use 24:xx:xx after midnight")
        previous = departure
        time = departure if i < last else arrival
        approximate |= bool(time % 60 or row.get("timepoint") == "0" or
                            (0 < i < last and departure != arrival))
        times.append(time // 60)
    rounded = bool(seconds(calls[0]["departure_time"]) % 60 or calls[0].get("timepoint") == "0")
    offsets = tuple(time - times[0] for time in times)
    return times[0], offsets, rounded, approximate


def direction_for(code, sequence, outbound):
    if sequence[0] == sequence[-1]:
        return "loop"
    if code not in ("0", "1", ""):
        raise ValueError("Invalid direction_id")
    # GTFS doesn't specify which direction is up. Only make this conversion
    # when the mapping is known for the selected operators and routes.
    if not code or not outbound:
        return "unknown"
    if code == "0":
        return outbound
    return "down" if outbound == "up" else "up"


def platforms(feed, used):
    rows = feed.rows("stops", "stop_id stop_name stop_lat stop_lon")
    entries = unique((row for row in rows if row["stop_id"] in used), "stop_id")
    if used - set(entries):
        raise ValueError(f"Unresolved stop_id {min(used - set(entries))}")
    for key in sorted(entries):
        row = entries[key]
        lat, lon = float(row["stop_lat"]), float(row["stop_lon"])
        if not (32 <= lat <= 39 and 124 <= lon <= 132) or not row["stop_name"]:
            raise ValueError(f"Invalid Korean bus stop {key}")
        if row.get("location_type") not in ("", None, "0"):
            raise ValueError(f"Expected a platform at {key}")
        yield {"id": key, "name": row["stop_name"], "lat": lat, "lon": lon}


def compile_pack(feed, args):
    for row in feed.rows("agency", "agency_timezone"):
        if row["agency_timezone"] != "Asia/Seoul":
            raise ValueError("Expected Asia/Seoul service times")
    routes, trips = bus_trips(feed, args.date, set(args.route_id))
    grouped = defaultdict(set)
    used = set()
    for trip_id, calls in sorted_calls(feed, trips):
        trip = trips[trip_id]
        sequence = tuple(call["stop_id"] for call in calls)
        if len(set(sequence)) < 2 or "" in sequence:
            raise ValueError(f"Invalid stop sequence for {trip_id}")
        try:
            start, offsets, rounded, approximate = timetable(calls)
        except ValueError as exc:
            raise ValueError(f"Trip {trip_id}, {exc}") from exc
        key = (trip["route_id"], trip.get("direction_id", ""), trip.get("trip_headsign", ""),
               sequence, offsets, rounded, approximate)
        grouped[key].add(start)
        used.update(sequence)
    if not grouped:
        raise ValueError("No active bus trips for the requested service day and routes")
    stops = list(platforms(feed, used))
    index = {stop["id"]: i for i, stop in enumerate(stops)}
    lines = []
    for key, departures in sorted(grouped.items()):
        route, code, headsign, sequence, offsets, rounded, approximate = key
        record = routes[route]
        name = record.get("route_short_name") or record.get("route_long_name")
        if not name:
            raise ValueError(f"No display name for route {route}")
        variant = hashlib.sha256(json.dumps(key).encode()).hexdigest()[:20]
        line = {
            "id": f"gtfs-{variant}", "name": name, "kind": args.kind,
            "direction": direction_for(code, sequence, args.direction_0),
            "stops": [index[key] for key in sequence],
            "departures": sorted(departures), "offsets": offsets,
            "routeId": route,
        }
        if code:
            line["directionId"] = code
        if headsign:
            line["headsign"] = headsign
        if rounded:
            line["departuresEstimated"] = True
        if approximate:
            line["offsetsEstimated"] = True
        lines.append(line)

    return {"id": args.id, "name": args.name, "source": args.source,
            "serviceDate": args.date.isoformat(), "stops": stops, "routes": lines}


def encode(data):
    return (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def replace(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(data)
    try:
        os.replace(temp.name, path)
    finally:
        Path(temp.name).unlink(missing_ok=True)


def publish(pack, output, overwrite, max_bytes):
    raw = encode(pack)
    if len(raw) > max_bytes:
        raise ValueError(f"Pack uses {len(raw)} bytes. Restrict --route-id or adjust --max-bytes")
    path = output / (pack["id"] + ".json")
    index = output / "index.json"
    catalog = json.loads(index.read_text(encoding="utf-8")) if index.exists() else {"regions": []}
    others = [entry for entry in catalog["regions"] if entry["id"] != pack["id"]]
    if not overwrite and (path.exists() or len(others) != len(catalog["regions"])):
        raise ValueError("Region exists, specify --replace to update it")
    xs = [stop["lon"] for stop in pack["stops"]]
    ys = [stop["lat"] for stop in pack["stops"]]
    others.append({"id": pack["id"], "name": pack["name"],
                   "stops": len(pack["stops"]), "routes": len(pack["routes"]),
                   "bbox": [min(xs), min(ys), max(xs), max(ys)]})
    catalog["regions"] = sorted(others, key=lambda row: row["id"])
    output.mkdir(parents=True, exist_ok=True)
    replace(path, raw)
    replace(index, encode(catalog))
    print(f"{path.name}: {len(xs)} platforms, {len(pack['routes'])} patterns, {len(raw)} bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feed", type=Path, help="Local ZIP or uncompressed feed directory")
    parser.add_argument("--date", type=date, required=True, help="Service day YYYYMMDD")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--id", required=True, help="Unique regional pack slug")
    parser.add_argument("--name", required=True, help="Regional display name")
    parser.add_argument("--source", required=True, help="Publisher, license, feed version and attribution")
    parser.add_argument("--kind", choices=["bus", "rural", "branch"], default="bus")
    parser.add_argument("--route-id", action="append", default=[], help="Repeat to select a route subset")
    parser.add_argument("--direction-0", choices=["up", "down"], help="Only if verified by operator")
    parser.add_argument("--max-bytes", type=int, default=2_000_000)
    parser.add_argument("--replace", action="store_true", help="Replace this region if already present")
    args = parser.parse_args()
    if not re.fullmatch("[a-z0-9][a-z0-9_-]{0,63}", args.id) or args.id == "index":
        parser.error("Invalid regional id")
    if not args.source.strip() or not args.name.strip():
        parser.error("Source and name must be nonempty")
    try:
        with open_feed(args.feed) as feed:
            pack = compile_pack(feed, args)
        publish(pack, args.output, args.replace, args.max_bytes)
    except (OSError, ValueError, csv.Error, zipfile.BadZipFile, KeyError, TypeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
