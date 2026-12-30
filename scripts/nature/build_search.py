"""Bake all regional names using a single OSM snapshot."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from subprocess import run
import sys

ROOT = Path(__file__).resolve().parents[2]
REFERENCE = "67b1ae40f922426f1d5222e14e70bbc4077ea638c81f56ae6a083dfca4dc2eb5"


def digest(path):
    checksum = sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1 << 20), b""):
            checksum.update(block)
    return checksum.hexdigest()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--sha256", default=REFERENCE, help="Pin a reviewed replacement snapshot")
    args = parser.parse_args()
    pbf = args.snapshot.resolve(strict=True)
    if digest(pbf) != args.sha256.lower():
        parser.error("Snapshot checksum mismatch")
    cache = ROOT / ".cache" / "nature"
    cache.mkdir(parents=True, exist_ok=True)

    def extract(script, *args):
        run([sys.executable, "-B", "scripts/" + script, *args], cwd=ROOT, check=True)

    for source in ("upland", "coast", "inland"):
        extract(source + "-source/extract.py", pbf, cache / (source + ".json"))
    extract("nature/boundaries.py", pbf, cache / "admin.json")
    extract("nature/join.py", cache)
    run(["node", "scripts/nature/pack-search.mjs", cache / "nature.json"], cwd=ROOT, check=True)
    run(["node", "tests/nature-search.mjs"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
