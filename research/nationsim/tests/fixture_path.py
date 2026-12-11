"""Cross language fixture for the path block (tiles.py header flag bit4):
client/fixture-tile-path.bin + client/fixture-path-expected.json. Same records as fixture_ident.py (identity block
too, so the path block sits after it) with fixed waypoints from a stub instead of roadpath.RoadPaths (no road data
needed). Checked by tests/test_paths.py (up to date) and client/test-path.mjs (JS decoder, positionAt).

Run: python research/nationsim/tests/fixture_path.py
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
import fixture_ident  # noqa: E402
from nationsim import tiles  # noqa: E402


class StubPaths:
    """roadpath.RoadPaths interface with fixed waypoints: record 0 an L shaped street route, record 2 a route whose
    third point is out of int16 range (truncated to two waypoints by the encoder)."""

    def waypoints(self, tile, ids, fx, fz, tx, tz, t0, t1, t_snap):
        ox, oz = tile[0] * 1000.0, tile[1] * 1000.0
        out = []
        for i in ids:
            if int(i) == 7:
                out.append((np.array([[ox + 100.0, oz + 205.0], [ox + 400.0, oz + 205.0], [ox + 400.0, oz + 290.0],
                                      [ox + 700.0, oz + 300.0]]), np.array([0.0, 0.3, 0.45, 0.8])))
            elif int(i) == 4000000000:
                out.append((np.array([[ox + 900.0, oz + 12.0], [ox + 2900.5, oz + 30.0], [ox + 9000.0, oz + 40.0]]),
                            np.array([0.0, 0.1, 0.2])))
            else:
                out.append(None)
        return out


QUERY_S = (0.0, 20.0, 45.0, 60.0, 90.0, 119.0, 130.0, 600.0)   # game seconds after the snapshot


def build() -> tuple[bytes, dict]:
    buf = tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, fixture_ident.records(), include="all",
                               agent_scale=258.9, estimated=True, ident=True, paths=StubPaths())
    d = tiles.decode_tile(buf)
    qs = [fixture.T_SNAP * 1000.0 + s * 1000.0 for s in QUERY_S]
    pos = [tiles.position_at(d, q) for q in qs]
    exp = {"tx": fixture.TX, "tz": fixture.TZ, "flags": d["flags"], "plain": "fixture-tile-ident.bin",
           "query_ms": qs,
           "recs": [{"id": int(d["id"][i]),
                     "path": None if d["path"][i] is None else [float(v) for v in d["path"][i].ravel()],
                     "pos": [[float(px[i]), float(pz[i])] for px, pz in pos]} for i in range(len(d["id"]))]}
    return buf, exp


def main() -> None:
    buf, exp = build()
    (fixture.CLIENT / "fixture-tile-path.bin").write_bytes(buf)
    (fixture.CLIENT / "fixture-path-expected.json").write_text(json.dumps(exp, indent=1) + "\n", "utf8")
    print(f"wrote {len(buf)} bytes, {len(exp['recs'])} records")


if __name__ == "__main__":
    main()
