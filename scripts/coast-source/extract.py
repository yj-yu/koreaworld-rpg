"""Bake named coastal features from a South Korea OSM PBF (ODbL)."""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path

from coast_geometry import read_features
from coast_tags import select_feature


def write_features(features, destination):
    records = [item for feature in features if (item := select_feature(*feature))]
    if not records:
        raise ValueError("No named coastal features in extract")
    records.sort(key=lambda row: row["id"])
    destination.parent.mkdir(exist_ok=True, parents=True)
    destination.write_text(json.dumps(records, ensure_ascii=False, separators=(",", ":")),
                           encoding="utf-8")
    print(dict(Counter(row["kind"] for row in records)))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    write_features(read_features(args.pbf), args.output)
