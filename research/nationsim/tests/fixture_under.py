"""Cross language fixture for the underground block (tiles.py header flag bit5): client/fixture-tile-under.bin +
client/fixture-under-expected.json. Same records as fixture_path.py; the stub marks part of record 7's waypoints as
underground (a subway ride between two stations) and the truncated record 4000000000 as underground at its first
waypoint. Checked by tests/test_path_tiles.py (up to date) and client/test-under.mjs (JS decoder, underAt).

Run: python research/nationsim/tests/fixture_under.py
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
import fixture_path  # noqa: E402
from nationsim import tiles  # noqa: E402


class StubUnder(fixture_path.StubPaths):
    """fixture_path.StubPaths plus underground flags: record 7 walks to a station (waypoint 1), rides underground
    to the next station (waypoints 1 to 3: hold, ride), then walks; record 4000000000 starts underground."""

    def waypoints(self, tile, ids, fx, fz, tx, tz, t0, t1, t_snap, sub=None, speed=None):
        out = []
        for i, w in zip(ids, super().waypoints(tile, ids, fx, fz, tx, tz, t0, t1, t_snap)):
            if w is None:
                out.append(None)
            elif int(i) == 7:
                out.append((w[0], w[1], np.array([False, True, True, False])))
            else:
                out.append((w[0], w[1], np.array([True, False, False])))
        return out


QUERY_S = (0.0, 20.0, 40.0, 45.0, 60.0, 90.0, 100.0, 119.0, 130.0, 600.0)   # game seconds after the snapshot


def build() -> tuple[bytes, dict]:
    buf = tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, fixture_ident.records(), include="all",
                               agent_scale=258.9, estimated=True, ident=True, paths=StubUnder())
    d = tiles.decode_tile(buf)
    qs = [fixture.T_SNAP * 1000.0 + s * 1000.0 for s in QUERY_S]
    pos = [tiles.position_at(d, q) for q in qs]
    und = [tiles.under_at(d, q) for q in qs]
    exp = {"tx": fixture.TX, "tz": fixture.TZ, "flags": d["flags"], "plain": "fixture-tile-path.bin",
           "query_ms": qs,
           "recs": [{"id": int(d["id"][i]),
                     "path": None if d["path"][i] is None else [float(v) for v in d["path"][i].ravel()],
                     "ug": None if d["under"][i] is None else [int(v) for v in d["under"][i]],
                     "pos": [[float(px[i]), float(pz[i])] for px, pz in pos],
                     "under": [bool(u[i]) for u in und]} for i in range(len(d["id"]))]}
    return buf, exp


def main() -> None:
    buf, exp = build()
    (fixture.CLIENT / "fixture-tile-under.bin").write_bytes(buf)
    (fixture.CLIENT / "fixture-under-expected.json").write_text(json.dumps(exp, indent=1) + "\n", "utf8")
    print(f"wrote {len(buf)} bytes, {len(exp['recs'])} records")


if __name__ == "__main__":
    main()
