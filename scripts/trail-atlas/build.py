"""Rebuild the regional trail atlas from a pinned OSM extract and terrain.

See docs/TRAIL-ATLAS.md for dependencies, input provenance and cache policy.
"""

import argparse
import hashlib
import importlib.metadata
import json
from pathlib import Path
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache"
OUTPUT = ROOT / "public" / "data" / "trails"
PBF_SHA256 = "67b1ae40f922426f1d5222e14e70bbc4077ea638c81f56ae6a083dfca4dc2eb5"
TILES_SHA256 = "195678eb447b65a54c19315e896bd5d9bbedfb05d605e12aebce2b6003b402f8"
DEPENDENCIES = ("osmium", "shapely", "numpy", "Pillow", "requests")


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def check_environment():
    if sys.version_info < (3, 10):
        raise RuntimeError("Python 3.10 or later is required")
    for package in DEPENDENCIES:
        try:
            version = importlib.metadata.version(package)
        except importlib.metadata.PackageNotFoundError as error:
            raise RuntimeError(f"Missing {package}, see docs/TRAIL-ATLAS.md") from error
        print(package, version)


def run(script, *args):
    print("Running", script, flush=True)
    subprocess.run([sys.executable, "-B", ROOT / "scripts" / script, *args],
                   check=True, cwd=ROOT)


def sources(pbf, offline):
    if digest(pbf) != PBF_SHA256:
        raise ValueError("Expected Geofabrik south-korea-261210.osm.pbf, SHA-256 mismatch")
    CACHE.mkdir(exist_ok=True)
    # Keep only one national extract reader in memory at a time.
    run("trail-source/extract.py", pbf, CACHE / "trails.json")
    run("cycle-source/extract.py", pbf, CACHE / "cycle.json")
    run("nature/boundaries.py", pbf, CACHE / "trail-admin.json")
    run("trail-stops/extract.py", pbf, CACHE / "stop-points.json")
    run("trail-stops/join.py", CACHE)
    run("trail-relief/bake.py", *(["--offline"] if offline else []))
    report = json.loads((CACHE / "trail-relief-sources.json").read_text(encoding="utf8"))
    tiles = json.dumps(report["tiles"], sort_keys=True, separators=(",", ":")).encode()
    if hashlib.sha256(tiles).hexdigest() != TILES_SHA256:
        raise ValueError("Terrain inputs changed. Inspect .cache/trail-relief-sources.json")


def check_pages(directory, index):
    expected = {"index.json"} | {
        f"{key}.json" for route in index["routes"] for key in route["pages"]
    }
    actual = {file.name for file in directory.glob("*.json")}
    if actual != expected:
        raise ValueError(f"Missing or unreferenced pages: {sorted(actual ^ expected)}")
    for name in sorted(expected - {"index.json"}):
        page = directory / name
        if page.stat().st_size > 48000 or digest(page)[:16] != page.stem:
            raise ValueError(f"Invalid page {name}")
    return sorted(expected)


def build(pbf, offline, check):
    check_environment()
    from pack import pack
    sources(pbf, offline)
    with tempfile.TemporaryDirectory(dir=CACHE) as folder:
        stage = Path(folder)
        index = pack(CACHE, stage)
        files = check_pages(stage, index)
        if check:
            check_pages(OUTPUT, index)
            for name in files:
                if (stage / name).read_bytes() != (OUTPUT / name).read_bytes():
                    raise ValueError(f"Different baked data: {name}")
        else:
            OUTPUT.mkdir(parents=True, exist_ok=True)
            # Commit the index last so it only references complete files.
            for name in files:
                if name != "index.json":
                    (stage / name).replace(OUTPUT / name)
            (stage / "index.json").replace(OUTPUT / "index.json")
        print(len(files), "files verified" if check else "files written")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path, help="south-korea-261210.osm.pbf")
    parser.add_argument("--offline", action="store_true", help="require cached terrain")
    parser.add_argument("--check", action="store_true", help="compare without changing public files")
    options = parser.parse_args()
    build(options.pbf.resolve(), options.offline, options.check)
