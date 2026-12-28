"""Build the compact regional route index and content-addressed detail pages.

Run from the repository root after the OSM, stop and elevation bakes:
python scripts/trail-atlas/pack.py
"""

from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path

from geometry import Leg, e5, encode
from regions import Regions


PAGE_BYTES = 48000
META = ("id", "name", "en", "kind", "network", "from", "to", "partial")


def serialize(obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    if any(char in text for char in ("\u2013", "\u2014", "\xb7")):
        raise ValueError("Unnormalised source text")
    return text.encode("utf8")


class Pages:
    """Keep consecutive legs together, while never combining separate routes."""

    def __init__(self, output, limit=PAGE_BYTES):
        self.output = output
        self.limit = limit
        self.entries = []
        self.size = 2
        self.keys = []

    def add(self, i, detail):
        entry = serialize(str(i)) + b":" + serialize(detail)
        if len(entry) + 2 > self.limit:
            raise ValueError(f"Single leg {i} exceeds byte budget")
        if self.size + len(entry) + bool(self.entries) > self.limit:
            self.flush()
        self.size += len(entry) + bool(self.entries)
        self.entries.append(entry)
        return len(self.keys)

    def flush(self):
        if not self.entries:
            return
        page = b"{" + b",".join(self.entries) + b"}"
        key = sha256(page).hexdigest()[:16]
        target = self.output / (key + ".json")
        if target.exists():
            if target.read_bytes() != page:
                raise ValueError(f"Page hash collision or corruption: {key}")
        else:
            target.write_bytes(page)
        self.keys.append(key)
        self.entries = []
        self.size = 2


def group_stops(stops, count):
    pins = defaultdict(list)
    for pin in stops:
        index = pin["pathIndex"]
        if not 0 <= index < count:
            raise ValueError("Stop references an unknown leg")
        pins[index].append([
            pin["kind"], pin["name"], pin["en"], e5(pin["lon"]), e5(pin["lat"]),
            pin["alongM"], pin["distanceM"], pin["id"],
        ])
    for values in pins.values():
        values.sort(key=lambda item: (item[5], item[6], item[7]))
    return pins


def pack_route(route, stops, profiles, regions, output):
    route = {"partial": False, **route}
    pages = Pages(output)
    legs = []
    paths = route["paths"]
    if not paths or len(paths) != len(profiles) or len(paths) != len(route["pathStats"]):
        raise ValueError(f"Unaligned data for {route['id']}")
    pins = group_stops(stops, len(paths))
    for i, path in enumerate(paths):
        leg = Leg(path)
        labels = regions.assign(leg.samples())
        stats = route["pathStats"][i]
        coords, tolerance = leg.simplified()
        detail = {
            "line": encode(coords),
            "tolerance": tolerance,
            "surface": [stats["pavedM"], stats["unpavedM"], stats["stepsM"]],
            "pins": pins[i],
        }
        gain = loss = None
        profile = profiles[i]
        if profile:
            detail["profile"] = profile["heights"]
            gain, loss = profile["gainM"], profile["lossM"]
        page = pages.add(i, detail)
        legs.append([round(leg.length), *map(e5, leg.midpoint), labels, len(pins[i]), page, gain, loss])
    pages.flush()
    return {**{key: route[key] for key in META}, "legs": legs, "pages": pages.keys}


def pack(cache, output):
    def load(name):
        return json.loads((cache / (name + ".json")).read_text(encoding="utf8"))

    rows = load("trails") + load("cycle")
    stops = load("trail-stops")
    relief = load("trail-relief")
    ids = {row["id"] for row in rows}
    if len(ids) != len(rows) or ids != set(stops) or ids != set(relief):
        raise ValueError("Route identities differ between inputs")
    regions = Regions(load("trail-admin"))
    output.mkdir(parents=True, exist_ok=True)
    routes = [
        pack_route(row, stops[row["id"]], relief[row["id"]], regions, output)
        for row in rows
    ]
    index = {"version": 1, "regions": regions.labels, "routes": routes}
    data = serialize(index)
    (output / "index.json").write_bytes(data)
    print(f"{len(routes)} routes, {len(regions.labels)} regions, {len(data)} index bytes")
    return index


if __name__ == "__main__":
    pack(Path(".cache"), Path("public/data/trails"))
