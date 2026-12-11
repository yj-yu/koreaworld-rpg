"""Builds the cross language fixture: client/fixture-tile.bin + client/fixture-expected.json.

Run: python research/nationsim/tests/fixture.py   (pytest checks that the committed files are up to date)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))

from nationsim import tiles  # noqa: E402

CLIENT = HERE.parent / "client"
TX, TZ = -3, 5
T_SNAP = 10 * 3600.0  # game seconds (hour 10 of day 0)
T_QUERY_MS = (T_SNAP + 30.0) * 1000.0


def records() -> dict:
    ox, oz = TX * 1000.0, TZ * 1000.0
    return {
        "id": np.array([7, 123456, 4000000000, 42, 99], np.uint32),
        "act": np.array([5, 3, 5, 4, 0]), "dest": np.array([1, 3, 0, 4, 0]), "arch": np.array([3, 17, 40, 63, 0]),
        # trips: from (segment start) may be far away; x, z = position at snapshot (inside the tile)
        "fx": np.array([ox - 5000.0, ox + 250.5, ox + 900.0, ox + 10.0, ox + 999.9]),
        "fz": np.array([oz + 100.0, oz + 750.25, oz - 20000.0, oz + 20.0, oz + 0.1]),
        "tx": np.array([ox + 800.0, ox + 250.5, ox + 60000.0, ox + 10.0, ox + 999.9]),
        "tz": np.array([oz + 300.0, oz + 750.25, oz + 120000.0, oz + 20.0, oz + 0.1]),
        "x": np.array([ox + 100.0, ox + 250.5, ox + 900.0, ox + 10.0, ox + 999.9]),
        "z": np.array([oz + 200.0, oz + 750.25, oz + 10.0, oz + 20.0, oz + 0.1]),
        "t0": np.array([T_SNAP - 600.0, T_SNAP - 1200.0, T_SNAP - 50.0, T_SNAP - 40000.0, T_SNAP - 3600.0]),
        "t1": np.array([T_SNAP + 120.0, T_SNAP + 900.0, T_SNAP + 7200.0, T_SNAP + 60.0, T_SNAP + 80000.0]),
    }


def build() -> tuple[bytes, dict]:
    buf = tiles.encode_records(TX, TZ, T_SNAP, records(), include="all", agent_scale=258.9, estimated=True)
    d = tiles.decode_tile(buf)
    px, pz = tiles.position_at(d, T_QUERY_MS)
    exp = {
        "tx": TX, "tz": TZ, "snap_ms": d["snap_ms"], "flags": d["flags"], "density": d["density"],
        "agent_scale": 258.9, "query_ms": T_QUERY_MS, "hour": 10,
        "recs": [{"id": int(d["id"][i]), "act": int(d["act"][i]), "arch": int(d["arch"][i]), "dest": int(d["dest"][i]),
                  "flags": int(d["rflags"][i]), "fx": float(d["fx"][i]), "fz": float(d["fz"][i]),
                  "tx": float(d["tx_m"][i]), "tz": float(d["tz_m"][i]), "t0": float(d["t0_ms"][i]),
                  "t1": float(d["t1_ms"][i]), "px": float(px[i]), "pz": float(pz[i])} for i in range(len(d["id"]))],
    }
    return buf, exp


def main() -> None:
    buf, exp = build()
    (CLIENT / "fixture-tile.bin").write_bytes(buf)
    (CLIENT / "fixture-expected.json").write_text(json.dumps(exp, indent=1) + "\n", "utf8")
    print(f"wrote {len(buf)} bytes, {len(exp['recs'])} records")


if __name__ == "__main__":
    main()
