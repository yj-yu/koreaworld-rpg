"""Cross language fixture for the compact path block (tiles.py header flag bit6, path_codec="delta"):
client/fixture-tile-dpath.bin (compact block), client/fixture-tile-dpath-raw.bin (the same records and waypoints with
the bit4 and bit5 blocks) and client/fixture-dpath-expected.json. Records: fixture_ident.py's plus four transit agents
whose stub routes share streets, so the entries use every token (new points, earlier points of the table, runs of
successors), a first waypoint away from 'from', a zero length step, underground runs and the int16 truncation.
Checked by tests/test_dpath.py (up to date) and client/test-dpath.mjs (JS decoder, positionAt, underAt).

Run: python research/nationsim/tests/fixture_dpath.py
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
import fixture_under  # noqa: E402
from nationsim import tiles  # noqa: E402

OX, OZ = fixture.TX * 1000.0, fixture.TZ * 1000.0
# extra transit agents: id -> (position at the snapshot, route after it (meters from the tile origin), fractions,
# underground flags or None)
EXTRA = {
    8: ((-50.0, 120.0), [(-50.0, 120.0), (400.0, 205.0), (400.0, 290.0), (700.0, 300.0), (700.0, 612.4)],
        [0.0, 0.2, 0.31, 0.52, 0.7], None),
    9: ((380.2, 330.0), [(390.6, 300.4), (400.0, 290.0), (700.0, 300.0), (700.0, 612.4), (905.5, 612.0)],
        [0.0, 0.05, 0.4, 0.6, 0.9], None),
    10: ((700.0, 612.4), [(700.0, 612.4), (905.5, 612.0), (905.5, 612.0), (905.5, 640.0), (1300.0, 640.0),
                          (1800.0, 700.0)],
         [0.0, 0.1, 0.25, 0.27, 0.5, 0.75], [False, True, True, True, False, False]),
    11: ((400.0, 205.0), [(400.0, 205.0), (400.0, 290.0), (700.0, 300.0), (700.0, 612.4), (905.5, 612.0)],
         [0.0, 0.1, 0.33, 0.6, 0.61], [True, True, False, False, False]),
}


def records() -> dict:
    p = fixture_ident.records()
    ids = list(EXTRA)
    add = {"id": ids, "act": [5] * 4, "dest": [1, 2, 0, 4], "arch": [5, 6, 7, 8],
           "x": [OX + EXTRA[i][0][0] for i in ids], "z": [OZ + EXTRA[i][0][1] for i in ids],
           "fx": [OX - 900.0, OX - 300.0, OX + 650.0, OX + 410.0], "fz": [OZ + 100.0, OZ + 400.0, OZ + 600.0, OZ + 100.0],
           "tx": [OX + 1500.0, OX + 1000.0, OX + 2500.0, OX + 990.0], "tz": [OZ + 800.0, OZ + 650.0, OZ + 900.0, OZ + 700.0],
           "t0": [fixture.T_SNAP - 100.0] * 4, "t1": [fixture.T_SNAP + 300.0, fixture.T_SNAP + 200.0,
                                                    fixture.T_SNAP + 900.0, fixture.T_SNAP + 450.0],
           "home_x": [OX] * 4, "home_z": [OZ] * 4, "work_x": [OX + 1000.0] * 4, "work_z": [OZ + 1000.0] * 4,
           "age": [4, 5, 6, 7]}
    return {k: np.concatenate([np.asarray(v), np.asarray(add[k], np.asarray(v).dtype)]) for k, v in p.items()}


class StubShared(fixture_under.StubUnder):
    """fixture_under.StubUnder (records 7 and 4000000000) plus the EXTRA routes."""

    def waypoints(self, tile, ids, fx, fz, tx, tz, t0, t1, t_snap, sub=None, speed=None):
        out = []
        for i, w in zip(ids, super().waypoints(tile, ids, fx, fz, tx, tz, t0, t1, t_snap)):
            e = EXTRA.get(int(i))
            if e is None:
                out.append(w)
                continue
            P = np.array(e[1]) + [OX, OZ]
            U = np.zeros(len(e[2]), bool) if e[3] is None else np.array(e[3])
            out.append((P, np.array(e[2]), U))
        return out


QUERY_S = (0.0, 10.0, 20.0, 40.0, 45.0, 60.0, 90.0, 100.0, 119.0, 130.0, 200.0, 400.0, 600.0)


def build() -> tuple[bytes, bytes, dict]:
    args = (fixture.TX, fixture.TZ, fixture.T_SNAP, records())
    kw = dict(include="all", agent_scale=258.9, estimated=True, ident=True, paths=StubShared())
    buf = tiles.encode_records(*args, path_codec="delta", **kw)
    raw = tiles.encode_records(*args, path_codec="raw", **kw)
    d = tiles.decode_tile(buf)
    qs = [fixture.T_SNAP * 1000.0 + s * 1000.0 for s in QUERY_S]
    pos = [tiles.position_at(d, q) for q in qs]
    und = [tiles.under_at(d, q) for q in qs]
    exp = {"tx": fixture.TX, "tz": fixture.TZ, "flags": d["flags"], "raw": "fixture-tile-dpath-raw.bin",
           "query_ms": qs,
           "recs": [{"id": int(d["id"][i]),
                     "path": None if d["path"][i] is None else [float(v) for v in d["path"][i].ravel()],
                     "ug": None if d["under"][i] is None else [int(v) for v in d["under"][i]],
                     "pos": [[float(px[i]), float(pz[i])] for px, pz in pos],
                     "under": [bool(u[i]) for u in und]} for i in range(len(d["id"]))]}
    return buf, raw, exp


def main() -> None:
    buf, raw, exp = build()
    (fixture.CLIENT / "fixture-tile-dpath.bin").write_bytes(buf)
    (fixture.CLIENT / "fixture-tile-dpath-raw.bin").write_bytes(raw)
    (fixture.CLIENT / "fixture-dpath-expected.json").write_text(json.dumps(exp, indent=1) + "\n", "utf8")
    print(f"wrote {len(buf)} bytes (raw codec {len(raw)}), {len(exp['recs'])} records")


if __name__ == "__main__":
    main()
