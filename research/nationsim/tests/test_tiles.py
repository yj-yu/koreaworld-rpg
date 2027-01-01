import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from nationsim import population, regions, tiles
from nationsim.engine import Engine
from nationsim.plans import TRANSIT

HERE = Path(__file__).resolve().parent


@pytest.fixture(scope="module")
def engine():
    from nationsim.backend import Backend
    pop = population.build(regions.synthetic(4, 7), 20000, seed=3)
    e = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    e.run_until(8.25 * 3600.0)
    return e


def test_roundtrip_positions(engine):
    idx = tiles.TileIndex(engine)
    occ = sorted(idx.occupied(), key=lambda t: -t[2])[:5]
    keys = [(tx, tz) for tx, tz, _ in occ]
    enc = tiles.encode_tiles(idx, keys, include="all", max_records=10**6)
    for (tx, tz, n) in occ:
        d = tiles.decode_tile(enc[tiles.tile_key(tx, tz)])
        assert (d["tx"], d["tz"]) == (tx, tz) and len(d["id"]) == n == sum(d["density"])
        ids = d["id"].astype(np.int64)
        for dt in (0.0, 20.0, 90.0):
            t = engine.now + dt
            px, pz = tiles.position_at(d, t * 1000.0)
            ex, ez = (engine.B.to_numpy(v) for v in engine.positions(t, ids))
            seg_t1 = engine.B.to_numpy(engine.segments(ids)["t1"])
            ok = seg_t1 >= t  # only while the segment is current
            # 5 cm from decimeters, plus up to 0.5 s of time rounding at vehicle speed for t1
            assert np.max(np.hypot(px - ex, pz - ez)[ok]) < 6.0
        assert np.all(np.hypot(d["fx"] - tx * 1000 - 500, d["fz"] - tz * 1000 - 500) < 800)  # from inside tile


def test_filter_and_sampling(engine):
    idx = tiles.TileIndex(engine)
    tx, tz, n = max(idx.occupied(), key=lambda t: t[2])
    vis = tiles.decode_tile(tiles.encode_tiles(idx, [(tx, tz)])[tiles.tile_key(tx, tz)])
    assert np.isin(vis["act"], tiles.VISIBLE_ACTS).all()
    assert sum(vis["density"]) == n
    capped = tiles.decode_tile(tiles.encode_tiles(idx, [(tx, tz)], include="all", max_records=10)[tiles.tile_key(tx, tz)])
    assert len(capped["id"]) == min(10, n) and (capped["flags"] & tiles.F_SAMPLED or n <= 10)
    empty = tiles.decode_tile(tiles.encode_tiles(idx, [(9999, 9999)])["9999_9999"])
    assert len(empty["id"]) == 0 and sum(empty["density"]) == 0


def test_trips_rebased(engine):
    idx = tiles.TileIndex(engine)
    keys = [(tx, tz) for tx, tz, _ in idx.occupied()]
    enc = tiles.encode_tiles(idx, keys, include="all", max_records=10**6)
    found = False
    for buf in enc.values():
        d = tiles.decode_tile(buf)
        trip = d["act"] == TRANSIT
        if trip.any():
            found = True
            assert np.all(d["rflags"][trip] & tiles.R_REBASED)
            assert np.all(d["t0_ms"][trip] == d["snap_ms"])
    assert found


def test_fixture_up_to_date():
    import fixture
    buf, exp = fixture.build()
    assert (fixture.CLIENT / "fixture-tile.bin").read_bytes() == buf
    assert json.loads((fixture.CLIENT / "fixture-expected.json").read_text("utf8")) == json.loads(json.dumps(exp))


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_js_decoder():
    r = subprocess.run(["node", str(HERE.parent / "client" / "test-decode.mjs")], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
