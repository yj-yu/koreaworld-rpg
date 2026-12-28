"""Project mapped salt ponds into the fixed coastal cell budget.

Input: Geofabrik South Korea, OpenStreetMap contributors, ODbL 1.0.
https://download.geofabrik.de/asia/south-korea.html
https://www.openstreetmap.org/copyright
Requires Python 3.10+, osmium 4, Shapely 2. From the repository root:
python scripts/salt-source/extract.py south-korea-261210.osm.pbf
node scripts/bake-salt-pans.mjs
"""

import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

import osmium

from pond_grid import footprint, pond, single


ROOT = Path(__file__).resolve().parents[2]
SNAPSHOT = "67b1ae40f922426f1d5222e14e70bbc4077ea638c81f56ae6a083dfca4dc2eb5"
OUT = ROOT / "data/sea/osm-salt-overlap.json"
CELL = 240


def active(tags):
    if tags.get("landuse") != "salt_pond" or tags.get("area") == "no":
        return False
    if tags.get("salt") == "no" or "폐염전" in (tags.get("name:ko") or tags.get("name", "")):
        return False
    return all(tags.get(k) in (None, "no")
               for k in ("abandoned", "disused", "construction", "proposed"))


def outlines(source, project, stats):
    """Collect member ways, then resolve only the needed node IDs."""
    salt = osmium.filter.TagFilter(("landuse", "salt_pond"))
    relations = {}
    members = set()
    for r in osmium.FileProcessor(str(source), osmium.osm.RELATION).with_filter(salt):
        if not active(r.tags):
            continue
        if r.tags.get("type") != "multipolygon":
            raise ValueError(f"Unexpected salt pond relation r{r.id}")
        rings = []
        for m in r.members:
            if m.type != "w" or m.role not in ("inner", "outer", ""):
                raise ValueError(f"Unexpected member of r{r.id}")
            members.add(m.ref)
            rings.append((m.ref, m.role == "inner"))
        relations[r.id] = rings

    # A member's geometry is read even if it has no independent landuse tag.
    refs, singles = {}, set()
    for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(
            osmium.filter.TagFilter(("landuse", "salt_pond"))):
        if w.id in members:
            continue
        if not active(w.tags):
            stats["excludedWays"] += 1
            continue
        singles.add(w.id)
        refs[w.id] = [n.ref for n in w.nodes]
    if members:
        for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(
                osmium.filter.IdFilter(members)):
            refs[w.id] = [n.ref for n in w.nodes]

    wanted = {n for path in refs.values() for n in path}
    coords = {}
    for n in osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(
            osmium.filter.IdFilter(wanted)):
        coords[n.id] = project(n.location.lat, n.location.lon)
    if members - refs.keys() or wanted - coords.keys():
        raise ValueError("Incomplete South Korea pond extract")

    def path(way):
        return [coords[n] for n in refs[way]]

    for way in sorted(singles):
        shape = single(path(way))
        if shape.is_empty:
            raise ValueError(f"Empty salt pond w{way}")
        stats["ways"] += 1
        yield shape
    for rings in relations.values():
        stats["relations"] += 1
        yield pond([path(w) for w, inner in rings if not inner],
                   [path(w) for w, inner in rings if inner])


def build(source):
    digest = sha256()
    with source.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            digest.update(chunk)
    if digest.hexdigest() != SNAPSHOT:
        raise ValueError("Expected south-korea-261210.osm.pbf")
    origin = json.loads((ROOT / "public/chunks/manifest.json").read_bytes())["origin"]
    places = json.loads((ROOT / "data/sea/salterns.json").read_bytes())["places"]

    def project(lat, lon):
        return ((lon - origin["lon"]) * origin["kx"], (origin["lat"] - lat) * origin["kz"])

    areas = [(*project(p["lat"], p["lon"]), p["km"] * 1000) for p in places]
    stats = Counter()
    shapes = list(outlines(source, project, stats))
    cells = footprint(shapes, CELL, areas)
    if not cells:
        raise ValueError("No pond cells within surveyed regions")
    print(stats, len(cells), "overlapping cells")
    return {
        "source": "OpenStreetMap contributors, ODbL 1.0, Geofabrik south-korea-261210.osm.pbf",
        "sha256": SNAPSHOT, "origin": origin, "cell": CELL, "features": stats,
        "columns": ["i", "j", "coveredPer10000"], "cells": cells,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = json.dumps(build(args.source), separators=(",", ":"), ensure_ascii=False) + "\n"
    if args.check:
        if OUT.read_text(encoding="utf8") != data:
            raise ValueError("Regenerate osm-salt-overlap.json")
    else:
        OUT.write_text(data, encoding="utf8", newline="\n")
