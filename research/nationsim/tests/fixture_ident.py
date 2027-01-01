"""Cross language fixture for the identity block (tiles.py header flag bit3):
client/fixture-tile-ident.bin + client/fixture-ident-expected.json. Same records as fixture.py plus home, primary
place and age band. Checked by tests/test_ident.py (up to date) and client/test-ident.mjs (JS decoder).

Run: python research/nationsim/tests/fixture_ident.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parents[1]))

import fixture  # noqa: E402
from nationsim import tiles  # noqa: E402


def records() -> dict:
    p = fixture.records()
    ox, oz = fixture.TX * 1000.0, fixture.TZ * 1000.0
    p["home_x"] = np.array([ox - 4996.0, ox + 300.0, ox + 900.0, ox - 400000.0, ox + 999.9])  # 4th: clamped
    p["home_z"] = np.array([oz + 104.0, oz + 700.0, oz - 20000.0, oz + 25.0, oz + 0.1])
    p["work_x"] = np.array([ox + 800.0, ox + 12345.0, ox + 60000.0, ox + 10.0, ox + 999.9])
    p["work_z"] = np.array([oz + 300.0, oz - 31000.0, oz + 120000.0, oz + 20.0, oz + 0.1])
    p["age"] = np.array([5, 13, 0, 3, 12])
    return p


def build() -> tuple[bytes, dict]:
    buf = tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, records(), include="all", agent_scale=258.9,
                               estimated=True, ident=True)
    d = tiles.decode_tile(buf)
    exp = {"tx": fixture.TX, "tz": fixture.TZ, "flags": d["flags"], "plain": "fixture-tile.bin",
           "recs": [{"id": int(d["id"][i]), "hx": float(d["home_x"][i]), "hz": float(d["home_z"][i]),
                     "wx": float(d["work_x"][i]), "wz": float(d["work_z"][i]), "age": int(d["age_band"][i])}
                    for i in range(len(d["id"]))]}
    return buf, exp


def main() -> None:
    buf, exp = build()
    (fixture.CLIENT / "fixture-tile-ident.bin").write_bytes(buf)
    (fixture.CLIENT / "fixture-ident-expected.json").write_text(json.dumps(exp, indent=1) + "\n", "utf8")
    print(f"wrote {len(buf)} bytes, {len(exp['recs'])} records")


if __name__ == "__main__":
    main()
