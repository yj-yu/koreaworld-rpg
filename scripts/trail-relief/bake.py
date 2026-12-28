"""Bake profiles in route order, with null for legs without reliable samples.

Install Pillow, requests. From the repository root run:
python scripts/trail-relief/bake.py
python scripts/trail-relief/bake.py --offline

Source: Mapzen Terrain Tiles, accessed 2026-12-27.
https://registry.opendata.aws/terrain-tiles/
https://github.com/tilezen/joerd/blob/master/docs/attribution.md
"""

import argparse
from hashlib import sha256
import json
from pathlib import Path

from profile_estimate import profile, tile_reader
from sampling import plan, required_tiles
from terrain_cache import BASE, cache_tiles


def bake(directory, offline):
    files = [directory / name for name in ("trails.json", "cycle.json")]
    routes = plan(files)
    tiles = required_tiles(routes)
    if not tiles:
        raise ValueError("No trail geometry")
    storage = directory / "trail-terrarium"
    sources = cache_tiles(tiles, storage, offline)
    read = tile_reader(storage)
    profiles = {
        key: [profile(path, read) for path in paths]
        for key, paths in routes.items()
    }
    provenance = {
        "source": BASE,
        "inputs": {file.name: sha256(file.read_bytes()).hexdigest() for file in files},
        "tiles": sources,
    }
    output = directory / "trail-relief.json"
    data = json.dumps(profiles, separators=(",", ":"), allow_nan=False).encode()
    provenance["output"] = sha256(data).hexdigest()
    report = directory / "trail-relief-sources.json"
    report.write_text(json.dumps(provenance, indent=2, sort_keys=True), encoding="utf8")
    temp = output.with_suffix(".part")
    temp.write_bytes(data)
    temp.replace(output)
    total = sum(len(paths) for paths in routes.values())
    eligible = sum(bool(path) for paths in routes.values() for path in paths)
    valid = sum(bool(p) for row in profiles.values() for p in row)
    print(f"{len(tiles)} tiles, {valid} profiles, {eligible} eligible legs, {total} total")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true", help="require cached tiles")
    args = parser.parse_args()
    bake(Path(".cache"), args.offline)
