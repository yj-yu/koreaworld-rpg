"""Bake 2025 station passenger counts and verified dates for the regional ticket book."""

import argparse
from collections import Counter
import json
from math import hypot
from pathlib import Path
import subprocess

from rail_history import events
from rail_sources import COUNTS, STATIONS, register

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/journey/rail-ledger.json"


def unique(rows, field):
    names = [row[field].strip().removesuffix("역") for row in rows]
    counts = Counter(names)
    return {name: row for name, row in zip(names, rows) if name and counts[name] == 1}


def close_to(record, lat, lon):
    # Use the game's projection and original station coordinates. The point
    # a player can walk to after a trip can be on the other side of the hall.
    try:
        dx = (float(record["경도좌표"]) - lon) * 88237.38064104556
        dz = (float(record["위도좌표"]) - lat) * 110950
    except (TypeError, ValueError):
        return False
    return hypot(dx, dz) <= 400


def build(stations, traffic, history):
    records, totals = unique(history, "역이름"), unique(traffic, "역명")
    names = Counter(name.removesuffix("역") for name, *_ in stations)
    included, rows = set(), []
    for key, lat, lon, area in stations:
        name = key.removesuffix("역")
        # Do not guess renamed stations, merge aliases or strip regional
        # qualifiers. The two Pangyo records refer to different stations.
        if not area or area.startswith("서울") or names[name] != 1 or name not in totals:
            continue
        profile = totals[name]
        board, alight = profile["승차인원"], profile["하차인원"]
        if profile["단위"] != "명" or not board.isdecimal() or not alight.isdecimal():
            raise ValueError("Expected annual passenger counts in persons")
        row = [key, int(board), int(alight)]
        source = records.get(name)
        if source and close_to(source, lat, lon):
            for day, kind in events(source["역연혁"], name):
                row.extend([day, kind])
        rows.append(row)
        included.add(area)
    print(len(rows), "stations", len(included), "districts",
          sum(len(row) > 3 for row in rows), "with events", sum((len(r)-3)//2 for r in rows), "dates")
    return rows


def encode(rows):
    data = {"version": 1, "year": 2025, "rows": rows}
    body = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if not 190 <= len(rows) <= 240 or len(body) > 12288:
        raise ValueError("Review station coverage or mobile budget")
    return body


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", required=True, action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    game = json.loads(subprocess.check_output(["node", "scripts/journey/rail-ledger-input.mjs"], cwd=ROOT))
    result = encode(build(game, register(COUNTS), register(STATIONS)))
    if args.check:
        if OUTPUT.read_bytes() != result:
            raise ValueError("Railway ledger needs a reviewed refresh")
    else:
        OUTPUT.write_bytes(result)
    print(len(result), "bytes")
