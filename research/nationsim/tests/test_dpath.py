"""Compact path block (tiles.py header flag bit6, path_codec="delta"): fixture up to date, round trip against the
bit4 codec (same records, waypoints within 0.55 m per axis, same fractions and underground flags), old readers,
varints, recode, codec selection, determinism, and positions within 1 m of the bit4 codec over real Seoul trips
(road and subway)."""
import json
import sys
from pathlib import Path

import numpy as np
import pytest

from nationsim import population, regions, roadpath, tiles, travel
from nationsim.backend import Backend
from nationsim.engine import Engine

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import fixture  # noqa: E402
import fixture_dpath  # noqa: E402
import fixture_path  # noqa: E402

CLIENT = HERE.parent / "client"
HAVE_ROADS = roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()
HAVE_SUBWAY = (HAVE_ROADS and travel.DEFAULT_PATH.exists()
               and (roadpath.REPO / "public/data/subway-stations.json").exists())
needs_roads = pytest.mark.skipif(not HAVE_ROADS, reason="data/roadpath_korea.npz or public/chunks missing")
needs_subway = pytest.mark.skipif(not HAVE_SUBWAY, reason="travel table or subway stations missing")
REC_KEYS = ("id", "act", "dest", "arch", "rflags", "fx", "fz", "tx_m", "tz_m", "t0_ms", "t1_ms", "density")


def same_as_raw(raw: bytes, dlt: bytes, tol: float = 0.55 + 1e-9) -> int:
    """Asserts that a compact tile carries the bit4 tile's records and paths; returns the number of waypoints."""
    a, b = tiles.decode_tile(raw), tiles.decode_tile(dlt)
    assert raw[:5] == dlt[:5] and raw[6:56] == dlt[6:56]
    assert dlt[5] == (raw[5] & ~tiles.F_PATH) | tiles.F_DPATH if raw[5] & tiles.F_PATH else dlt[5] == raw[5]
    n = tiles.HEADER.unpack_from(raw, 0)[7]
    end = 56 + n * (tiles.REC.itemsize + (tiles.IDENT.itemsize if raw[5] & tiles.F_IDENT else 0))
    assert raw[56:end] == dlt[56:end], "records and identity block unchanged"
    for k in REC_KEYS:
        assert np.array_equal(a[k], b[k]), k
    assert ("under" in a) == ("under" in b)
    wps = 0
    for i, (p, q) in enumerate(zip(a.get("path") or [None] * n, b.get("path") or [None] * n)):
        assert (p is None) == (q is None), i
        if p is None:
            continue
        assert p.shape == q.shape and np.array_equal(p[:, 2], q[:, 2]), i
        assert np.abs(p[:, :2] - q[:, :2]).max() <= tol, i
        if "under" in a:
            assert np.array_equal(a["under"][i], b["under"][i]), i
        wps += p.shape[0]
    return wps


# ------------------------------------------------------------------------------------------ wire format (no data)
def test_fixture_up_to_date():
    buf, raw, exp = fixture_dpath.build()
    assert (CLIENT / "fixture-tile-dpath.bin").read_bytes() == buf, "run tests/fixture_dpath.py"
    assert (CLIENT / "fixture-tile-dpath-raw.bin").read_bytes() == raw, "run tests/fixture_dpath.py"
    assert json.loads((CLIENT / "fixture-dpath-expected.json").read_text("utf8")) == json.loads(json.dumps(exp))


def test_round_trip_against_raw():
    buf, raw, _ = fixture_dpath.build()
    assert same_as_raw(raw, buf) >= 25 and len(buf) < len(raw)
    d = tiles.decode_tile(buf)
    assert d["flags"] & tiles.F_DPATH and not d["flags"] & tiles.F_PATH and d["flags"] & tiles.F_UNDER
    assert tiles.digest(buf) == tiles.digest(raw)
    # without underground waypoints: no bit5 and no "under", as with the bit4 codec
    args = (fixture.TX, fixture.TZ, fixture.T_SNAP, fixture_dpath.records())
    p0 = tiles.encode_records(*args, include="all", ident=True, paths=fixture_path.StubPaths(), path_codec="delta")
    r0 = tiles.encode_records(*args, include="all", ident=True, paths=fixture_path.StubPaths())
    same_as_raw(r0, p0)
    assert not p0[5] & tiles.F_UNDER and "under" not in tiles.decode_tile(p0)
    # the stub's record 4000000000 leaves int16 range at its third waypoint: truncated alike
    i = list(tiles.decode_tile(p0)["id"]).index(4000000000)
    assert tiles.decode_tile(p0)["path"][i].shape[0] == 2


def test_old_readers():
    buf, raw, _ = fixture_dpath.build()
    n = tiles.HEADER.unpack_from(buf, 0)[7]
    r = np.frombuffer(buf, tiles.REC, n, tiles.HEADER.size)          # v1 reader
    assert r.tobytes() == np.frombuffer(raw, tiles.REC, n, tiles.HEADER.size).tobytes()
    old = bytearray(buf)
    old[5] &= ~tiles.F_DPATH & 0xFF                                   # a reader without bit6 (bit5 alone is ignored)
    d1, d = tiles.decode_tile(bytes(old)), tiles.decode_tile(raw)
    assert "path" not in d1 and "under" not in d1
    for k in REC_KEYS + ("home_x", "home_z", "work_x", "work_z", "age_band"):
        assert np.array_equal(d1[k], d[k]), k


def test_varints_and_zigzag():
    v = np.array([0, 1, 127, 128, 300, 16383, 16384, 2 ** 31, 2 ** 53], np.int64)
    b = tiles._varints(v)
    assert b[:4] == bytes([0, 1, 127, 128]) and b[4] == 1 and len(b) == 1 + 1 + 1 + 2 + 2 + 2 + 3 + 5 + 8
    assert list(tiles._zz(np.array([0, -1, 1, -2, 2]))) == [0, 1, 2, 3, 4]
    assert tiles._varints(np.zeros(0, np.int64)) == b""


def test_recode_and_codec_selection():
    buf, raw, _ = fixture_dpath.build()
    rec = tiles.recode(raw)
    same_as_raw(raw, rec)
    assert tiles.recode(raw, "raw") == raw and tiles.recode(buf) == buf
    assert tiles.recode(fixture_path.build()[0])[5] & tiles.F_DPATH
    args = (fixture.TX, fixture.TZ, fixture.T_SNAP, fixture_dpath.records())
    stub = fixture_dpath.StubShared()
    stub.path_codec = "delta"                                         # run_server --path-codec delta sets this
    kw = dict(include="all", agent_scale=258.9, ident=True, paths=stub)
    assert tiles.encode_records(*args, **kw) == buf
    assert tiles.encode_records(*args, path_codec="raw", **kw) == raw
    with pytest.raises(ValueError):
        tiles.encode_records(*args, include="all", paths=stub, path_codec="zip")


def test_empty_and_no_path_tiles():
    pop = population.build(regions.synthetic(3, 3), 5_000, seed=5)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)

    class NoRoutes:
        def waypoints(self, tile, ids, *a, **k):
            return [None] * len(ids)
    far = [(900, 900)]
    for want in (far, tiles.neighborhood(1, 1)):
        a = tiles.encode_tiles(idx, want, ident=True, paths=NoRoutes())
        b = tiles.encode_tiles(idx, want, ident=True, paths=NoRoutes(), path_codec="delta")
        for k in a:
            same_as_raw(a[k], b[k])
            assert len(a[k]) == len(b[k])                              # one zero byte per record in both


# ------------------------------------------------------------------------------------------ real Seoul trips
@pytest.fixture(scope="module")
def korea():
    return population.build(regions.load_korea(), 200_000, seed=2026)


def _positions_close(raw, dlt):
    a, b = tiles.decode_tile(raw), tiles.decode_tile(dlt)
    worst = 0.0
    for f in (0.0, 0.1, 0.25, 0.5, 0.75, 0.9, 1.0):
        t = a["t0_ms"] + f * (a["t1_ms"] - a["t0_ms"])
        for q in np.unique(t)[:: max(1, len(t) // 50)]:
            (ax, az), (bx, bz) = tiles.position_at(a, q), tiles.position_at(b, q)
            worst = max(worst, float(np.hypot(ax - bx, az - bz).max(initial=0.0)))
            assert np.array_equal(tiles.under_at(a, q), tiles.under_at(b, q))
    return worst


@needs_roads
def test_real_trips_within_a_meter(korea):
    eng = Engine(korea, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    rp = roadpath.RoadPaths()
    # Include the next column east to keep over 5,000 waypoints after the capacity refresh.
    nb = tiles.neighborhood(0, 0) + tiles.neighborhood(4, 7) + [(6, z) for z in range(6, 9)]
    raw = tiles.encode_tiles(idx, nb, ident=True, paths=rp, path_tiles=True)
    dlt = tiles.encode_tiles(idx, nb, ident=True, paths=rp, path_tiles=True, path_codec="delta")
    wps = sum(same_as_raw(raw[k], dlt[k]) for k in raw)
    assert wps > 5000, wps
    assert max(_positions_close(raw[k], dlt[k]) for k in raw) <= 1.0
    assert sum(map(len, dlt.values())) < 0.8 * sum(map(len, raw.values()))
    # recode of the bit4 tiles: the same check (rounded from decimeters)
    for k in raw:
        same_as_raw(raw[k], tiles.recode(raw[k]))
    # determinism: a fresh RoadPaths, and overlapping requests, give the same bytes
    again = tiles.encode_tiles(idx, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True, path_codec="delta")
    assert again == dlt
    one = tiles.encode_tiles(idx, [(0, 0)], ident=True, paths=rp, path_tiles=True, path_codec="delta")
    assert one["0_0"] == dlt["0_0"]


@needs_subway
def test_real_subway_trips_underground_preserved(korea):
    eng = Engine(korea, Backend("numpy"), t_start=8 * 3600.0, travel=travel.load())
    idx = tiles.TileIndex(eng)
    rp = roadpath.RoadPaths()
    found = 0
    for c in ((0, 0), (5, 7)):
        nb = tiles.neighborhood(*c)
        raw = tiles.encode_tiles(idx, nb, ident=True, paths=rp, path_tiles=True)
        dlt = tiles.encode_tiles(idx, nb, ident=True, paths=rp, path_tiles=True, path_codec="delta")
        for k in raw:
            same_as_raw(raw[k], dlt[k])
            assert _positions_close(raw[k], dlt[k]) <= 1.0
            d = tiles.decode_tile(dlt[k])
            found += sum(int(u.any()) for u in d.get("under") or () if u is not None)
    assert found >= 3, found
