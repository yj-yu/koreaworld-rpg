"""Tile membership by route position (tiles.encode_tiles(path_tiles=True)), subway trips underground (tiles.py
header flag bit5, roadpath.subway_pairs), the compiled A* against the Python loop, default bytes unchanged, old
readers, determinism."""
import hashlib
import json
import math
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
import fixture_ident  # noqa: E402
import fixture_under  # noqa: E402

CLIENT = HERE.parent / "client"
HAVE_ROADS = roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()
HAVE_SUBWAY = (HAVE_ROADS and travel.DEFAULT_PATH.exists()
               and (roadpath.REPO / "public/data/subway-stations.json").exists())
needs_roads = pytest.mark.skipif(not HAVE_ROADS, reason="data/roadpath_korea.npz or public/chunks missing")
needs_subway = pytest.mark.skipif(not HAVE_SUBWAY, reason="travel table or subway stations missing")


# ------------------------------------------------------------------------------------------ wire format (no data)
def test_fixture_up_to_date():
    buf, exp = fixture_under.build()
    assert (CLIENT / "fixture-tile-under.bin").read_bytes() == buf, "run tests/fixture_under.py"
    assert json.loads((CLIENT / "fixture-under-expected.json").read_text("utf8")) == json.loads(json.dumps(exp))


def test_under_block_old_readers():
    p = fixture_ident.records()
    args = (fixture.TX, fixture.TZ, fixture.T_SNAP, p)
    full = tiles.encode_records(*args, include="all", ident=True, paths=fixture_under.StubUnder())
    plain = tiles.encode_records(*args, include="all", ident=True, paths=fixture_under.StubUnder.__mro__[1]())
    # everything up to the end of the path block is the tile without underground flags, only flag bit5 differs
    assert full[5] == plain[5] | tiles.F_UNDER and full[6:len(plain)] == plain[6:] and len(full) > len(plain)
    assert tiles.digest(full) == tiles.digest(plain)
    d, d0 = tiles.decode_tile(full), tiles.decode_tile(plain)
    assert "under" not in d0
    for k in ("id", "act", "fx", "fz", "tx_m", "tz_m", "t0_ms", "t1_ms"):
        assert np.array_equal(d[k], d0[k]), k
    for a, b in zip(d["path"], d0["path"]):
        assert (a is None and b is None) or np.array_equal(a, b)
    # a path reader that ignores bit5 decodes the same records and waypoints
    old = bytearray(full)
    old[5] &= ~tiles.F_UNDER & 0xFF
    d1 = tiles.decode_tile(bytes(old))
    assert "under" not in d1 and all(np.array_equal(d1[k], d0[k]) for k in d0 if isinstance(d0[k], np.ndarray))
    # a v1 reader: header + records
    n = tiles.HEADER.unpack_from(full, 0)[7]
    r = np.frombuffer(full, tiles.REC, n, tiles.HEADER.size)
    assert r.tobytes() == tiles.encode_records(*args, include="all")[tiles.HEADER.size:]
    # under_at: record 7 is underground between its waypoints 1 and 3 (g 0.3 to 0.8 of 120 s)
    i = list(d["id"]).index(7)
    for s, want in ((10.0, False), (40.0, True), (90.0, True), (100.0, False), (200.0, False)):
        assert tiles.under_at(d, (fixture.T_SNAP + s) * 1000.0)[i] == want, s
    assert not tiles.under_at(d0, (fixture.T_SNAP + 40.0) * 1000.0).any()


def test_default_bytes_unchanged():
    """No paths: the same bytes as before this change (digest recorded with origin/main), path_tiles is ignored."""
    pop = population.build(regions.synthetic(3, 3), 20_000, seed=5)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    occ = [(tx, tz) for tx, tz, n in idx.occupied()]
    h = hashlib.sha256()
    for ident in (False, True):
        e = tiles.encode_tiles(idx, occ, ident=ident)
        assert e == tiles.encode_tiles(idx, occ, ident=ident, path_tiles=True)
        for k in sorted(e):
            h.update(e[k])
    assert h.hexdigest() == "7f0294130da326a66d74d93a693a0cab7ab9f990933eeb908aa5dc6a9fc9e8ec"


# ------------------------------------------------------------------------------------------ with road data
@pytest.fixture(scope="module")
def korea():
    return population.build(regions.load_korea(), 200_000, seed=2026)


@needs_roads
def test_membership_by_route_position(korea):
    eng = Engine(korea, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    rp = roadpath.RoadPaths()
    nb = tiles.neighborhood(0, 0)
    old = tiles.encode_tiles(idx, nb, ident=True, paths=rp)
    new = tiles.encode_tiles(idx, nb, ident=True, paths=rp, path_tiles=True)
    outside_old = outside_new = trips = 0
    ids_new = []
    for (tx, tz) in nb:
        key = tiles.tile_key(tx, tz)
        lo, hi = (tx * 1000.0 - 0.05, tx * 1000.0 + 1000.05), (tz * 1000.0 - 0.05, tz * 1000.0 + 1000.05)
        do, dn = tiles.decode_tile(old[key]), tiles.decode_tile(new[key])
        for w in do["path"]:
            if w is not None and not (lo[0] <= w[0, 0] <= lo[1] and hi[0] <= w[0, 1] <= hi[1]):
                outside_old += 1
        x, z = tiles.position_at(dn, dn["snap_ms"])
        for i, w in enumerate(dn["path"]):
            ids_new.append(int(dn["id"][i]))
            if dn["act"][i] != 5:
                continue
            trips += 1
            # the record starts at the route position, which lies in the tile
            assert lo[0] <= x[i] <= lo[1] and hi[0] <= z[i] <= hi[1], (key, x[i], z[i])
            if w is not None:
                assert abs(w[0, 0] - dn["fx"][i]) <= 0.1 and abs(w[0, 1] - dn["fz"][i]) <= 0.1
                outside_new += not (lo[0] <= w[0, 0] <= lo[1] and hi[0] <= w[0, 1] <= hi[1])
    assert trips > 100 and outside_new == 0 and outside_old > 0.1 * trips, (trips, outside_old)
    assert len(ids_new) == len(set(ids_new)), "an agent is listed in one tile only"
    # agents whose straight line position is outside the 3 x 3 but whose route position is inside are listed
    line_in = set()
    for lo_, hi_ in idx.bounds(nb):
        line_in |= set(np.asarray(idx.order[lo_:hi_]).tolist())
    assert len(set(ids_new) - line_in) > 10
    # membership does not depend on which tiles are encoded together (a member's straight line tile is within
    # PATH_RING of its tile): overlapping requests give the same bytes
    other = tiles.encode_tiles(idx, tiles.neighborhood(1, 1), ident=True, paths=rp, path_tiles=True)
    for k in set(other) & set(new):
        assert other[k] == new[k], k
    single = tiles.encode_tiles(idx, [(0, 0)], ident=True, paths=roadpath.RoadPaths(), path_tiles=True)
    assert single["0_0"] == new["0_0"]


@needs_roads
def test_path_tiles_determinism_and_old_readers(korea):
    eng = Engine(korea, Backend("numpy"), t_start=12 * 3600.0)
    idx = tiles.TileIndex(eng)
    nb = tiles.neighborhood(2, 1)
    a = tiles.encode_tiles(idx, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True)
    b = tiles.encode_tiles(idx, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True)
    assert a == b
    for buf in a.values():
        d = tiles.decode_tile(buf)
        n = tiles.HEADER.unpack_from(buf, 0)[7]
        r = np.frombuffer(buf, tiles.REC, n, tiles.HEADER.size)       # v1 reader
        assert np.array_equal(r["id"], d["id"]) and np.array_equal(r["act"], d["act"])
        old = bytearray(buf)
        old[5] &= ~(tiles.F_PATH | tiles.F_UNDER) & 0xFF                  # identity block reader
        d1 = tiles.decode_tile(bytes(old))
        assert np.array_equal(d1["fx"], d["fx"]) and np.array_equal(d1["home_x"], d["home_x"])


def test_compiled_astar_matches_python():
    """_Search: the compiled helper (when a C compiler is present) and the Python loop return the same routes."""
    if roadpath._native() is None:
        pytest.skip("no C compiler: Python loop only")
    rng = np.random.default_rng(11)
    n = 3000
    x, z = rng.uniform(0, 5000, n), rng.uniform(0, 5000, n)
    # random geometric graph (k nearest within a grid), duplicate edges included
    u = np.repeat(np.arange(n), 4)
    v = np.concatenate([np.argsort(np.hypot(x - x[i], z - z[i]))[1:5] for i in range(n)])
    w = np.hypot(x[u] - x[v], z[u] - z[v]) * rng.uniform(1.0, 1.6, u.shape[0])
    a, b, ww = np.concatenate([u, v]), np.concatenate([v, u]), np.concatenate([w, w])
    o = np.lexsort((b, a))
    a, b, ww = a[o], b[o], ww[o]
    st = np.searchsorted(a, np.arange(n + 1))
    fast, slow = roadpath._Search(st, b, a, ww, x, z), roadpath._Search(st, b, a, ww, x, z)
    slow.f = None
    for k in range(400):
        s, t = (int(q) for q in rng.integers(0, n, 2))
        inv = (1.0, 1.25, 2.0)[k % 3]
        assert fast.run(s, t, inv) == slow.run(s, t, inv), (s, t, inv)


@needs_roads
def test_compiled_astar_same_routes_on_roads():
    rp = roadpath.RoadPaths()
    if rp._search.f is None:
        pytest.skip("no C compiler")
    rng = np.random.default_rng(5)
    g = rp.cell(0, 0)
    py_c, py_g = roadpath._Search(*rp._search.np), roadpath._Search(*g.search.np)
    py_c.f = py_g.f = None
    for _ in range(100):
        fx, fz = rng.uniform(-20000, 20000), rng.uniform(-15000, 15000)
        o, d = rp.node_of(fx, fz), rp.node_of(fx + rng.uniform(-9000, 9000), fz + rng.uniform(-9000, 9000))
        if o >= 0 and d >= 0 and o != d:
            assert rp._search.run(o, d, rp._hinv) == py_c.run(o, d, rp._hinv)
        s, t = (int(q) for q in rng.integers(0, g.n, 2))
        assert g.search.run(s, t, 1.0 / roadpath.H_SPEED) == py_g.run(s, t, 1.0 / roadpath.H_SPEED)


def _xz(lat, lon):
    x, z = regions.to_xz(np.array([lat]), np.array([lon]))
    return float(np.ravel(x)[0]), float(np.ravel(z)[0])


def _seg_dist(p, a, b):
    ab = b - a
    t = min(max(float((p - a) @ ab) / max(float(ab @ ab), 1e-9), 0.0), 1.0)
    return float(np.hypot(*(a + t * ab - p)))


@pytest.fixture(scope="module")
def table():
    return travel.load() if HAVE_SUBWAY else None


@needs_subway
def test_subway_trip_goes_underground_between_stations(table):
    rp = roadpath.RoadPaths(window=60, max_wp=255)
    sw = rp._subway()
    # near Jamsil -> near Konkuk University (across the Han; the table sends it by subway, README spot checks),
    # walks of about 170 m and 120 m to and from the stations
    (fx, fz), (tx, tz) = _xz(37.5120, 127.0990), _xz(37.5415, 127.0705)
    sub = rp.subway_pairs(table, [fx], [fz], [tx], [tz], [1.0])
    assert (sub >= 0).all(), "the table should choose the subway for this trip"
    s, e = int(sub[0, 0]), int(sub[0, 1])
    chain, ride = rp.station_chain(s, e)
    assert abs(ride - float(table.a["st_r"][s, e])) <= 1.0          # same station graph as the table
    U = np.stack([sw["x"][list(chain)], sw["z"][list(chain)]], 1)
    S, E = U[0], U[-1]
    dur = float(table.trip_duration(Backend("numpy"), np.array([fx]), np.array([fz]), np.array([tx]),
                                    np.array([tz]), np.array([1.0]))[0][0])
    w = rp.waypoints((math.floor(fx / 1000), math.floor(fz / 1000)), [1], [fx], [fz], [tx], [tz], [0.0], [dur],
                     0.0, sub=sub, speed=[1.0])[0]
    assert w is not None and len(w) == 3
    P, G, F = w
    ug = np.flatnonzero(F)
    assert ug.shape[0] >= 3
    # the underground stretch starts at the entry station and ends at the exit station
    assert np.hypot(*(P[ug[0]] - S)) < 1.0
    assert np.hypot(*(P[ug[-1] + 1] - E)) < 1.0 if ug[-1] + 1 < P.shape[0] else True
    # every underground point lies on the station chain (straight between stations)
    for k in ug:
        assert min(_seg_dist(P[k], U[i], U[i + 1]) for i in range(U.shape[0] - 1)) < 1.0
    # walking parts are above ground and the walk to the station takes walk / duration of the trip
    assert not F[0] and not F[-1]
    assert abs(G[ug[0]] - math.hypot(fx - S[0], fz - S[1]) * 1.3 / 1.3 / dur) < 0.02
    # positions through the whole trip are continuous (no jump over 600 m between consecutive waypoints)
    assert np.hypot(*np.diff(P, axis=0).T).max() < 600.0


@needs_subway
def test_engine_tiles_with_subway(korea, table):
    eng = Engine(korea, Backend("numpy"), t_start=8 * 3600.0, travel=table)
    idx = tiles.TileIndex(eng)
    rp = roadpath.RoadPaths()
    sw = rp._subway()
    seg = set()
    st, nb, owner = sw["start"], sw["nbr"], sw["owner"]
    for a in range(2 * sw["S"], len(st) - 1):          # station line nodes: ride edges join two stations
        for k in range(st[a], st[a + 1]):
            if nb[k] >= 2 * sw["S"] and owner[nb[k]] != owner[a]:
                seg.add((min(owner[a], owner[nb[k]]), max(owner[a], owner[nb[k]])))
    seg = [(np.array([sw["x"][i], sw["z"][i]]), np.array([sw["x"][j], sw["z"][j]])) for i, j in seg]
    found = 0
    for c in ((0, 0), (5, 7), (2, -3)):
        enc = tiles.encode_tiles(idx, tiles.neighborhood(*c), ident=True, paths=rp, path_tiles=True)
        again = tiles.encode_tiles(idx, tiles.neighborhood(*c), ident=True, paths=roadpath.RoadPaths(),
                                   path_tiles=True)
        assert enc == again
        for buf in enc.values():
            d = tiles.decode_tile(buf)
            if not d["flags"] & tiles.F_UNDER:
                continue
            for w, u in zip(d["path"], d["under"]):
                if u is None or not u.any():
                    continue
                found += 1
                for k in np.flatnonzero(u):
                    q = w[k, :2]
                    nxt = w[k + 1, :2] if k + 1 < w.shape[0] else None
                    # an underground point is on a station link (decimeter quantisation), or the stretch is a hold
                    if nxt is not None and np.hypot(*(nxt - q)) < 0.2:
                        continue
                    assert min(_seg_dist(q, a, b) for a, b in seg) < 1.0, q
    assert found >= 3, found
