"""Join the national park classification to reviewed urban park pins."""

import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import runpy

from portal_source import LICENSE, Table, download

DATA = Path(__file__).resolve().parents[2] / "data/places"
TABLE = Table(15012890, "전국도시공원정보표준데이터", "공원명", 12000)
TYPES = ["어린이공원", "근린공원", "소공원", "문화공원", "수변공원", "체육공원", "역사공원", "도시농업공원"]
validate = runpy.run_path(str(Path(__file__).with_name("import-portal.py")))["validate"]


def classify(group, records):
    if group["url"] != TABLE.url or group["license"] != LICENSE:
        raise ValueError("Review urban park terms")
    types = defaultdict(set)
    for record in records:
        point = validate(record)
        if point:
            date, name, lat, lon = point
            if not group["dates"][0] <= date <= group["dates"][1]:
                raise ValueError("Refresh portal-leisure.json first")
            types[name, lat, lon].add(record["type"])

    # Align with the original reviewed rows, including those outside the game
    # world. Zero means conflicting, missing or unsupported classification.
    codes = []
    for pin in group["rows"]:
        known = types[tuple(pin)]
        category = next(iter(known)) if len(known) == 1 else None
        codes.append(str(TYPES.index(category) + 1) if category in TYPES else "0")
    raw = json.dumps(group["rows"], ensure_ascii=False, separators=(",", ":")).encode()
    return {"version": 1, "url": TABLE.url, "types": TYPES,
            "sha256": hashlib.sha256(raw).hexdigest(), "codes": "".join(codes)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    group = json.loads((DATA / "portal-leisure.json").read_bytes())["groups"]["park"]
    result = classify(group, download(TABLE, park_types=True))
    matched = len(result["codes"]) - result["codes"].count("0")
    print(matched, "of", len(group["rows"]), "pins with an unambiguous park type")
    if matched < 14000:
        raise ValueError("Check new park classifications before updating")
    target = DATA / "park-types.json"
    payload = (json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if target.read_bytes().replace(b"\r\n", b"\n") != payload:
            raise SystemExit("Park classifications changed")
    else:
        target.write_bytes(payload)


if __name__ == "__main__":
    main()
