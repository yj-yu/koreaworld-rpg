"""Positions along roads (tiles.py path block, header flag bit4; roadpath.py). Wire format round trip with a stub
(no data needed), old readers, determinism, and with the baked node graph plus the repo's road chunks: sampled
Seoul trips stay on road polylines, Han river crossings use a bridge, engine tiles carry paths for transit records."""
import json
import math
import sys
from pathlib import Path

import numpy as np
import pytest

from nationsim import population, regions, roadpath, tiles
from nationsim.backend import Backend
from nationsim.engine import Engine

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import fixture  # noqa: E402
import fixture_ident  # noqa: E402
import fixture_path  # noqa: E402

CLIENT = HERE.parent / "client"
HAVE_ROADS = roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()
needs_roads = pytest.mark.skipif(not HAVE_ROADS, reason="data/roadpath_korea.npz or public/chunks missing")


def test_fixture_up_to_date():
    buf, exp = fixture_path.build()
    assert (CLIENT / "fixture-tile-path.bin").read_bytes() == buf, "run tests/fixture_path.py"
    assert json.loads((CLIENT / "fixture-path-expected.json").read_text("utf8")) == json.loads(json.dumps(exp))


@pytest.mark.parametrize("ident", [False, True])
def test_round_trip_stub(ident):
    p = fixture_ident.records()
    plain = tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, p, include="all", ident=ident)
    full = tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, p, include="all", ident=ident,
                                paths=fixture_path.StubPaths())
    # header and records (and identity block) unchanged, only flag bit4 and the trailing block are new
    assert full[5] == plain[5] | tiles.F_PATH and full[:5] == plain[:5] and full[6:len(plain)] == plain[6:]
    assert tiles.digest(full) == tiles.digest(plain)
    d, d0 = tiles.decode_tile(full), tiles.decode_tile(plain)
    for k in ("id", "act", "fx", "fz", "tx_m", "tz_m", "t0_ms", "t1_ms"):
        assert np.array_equal(d[k], d0[k]), k
    assert "path" not in d0
    stub = fixture_path.StubPaths().waypoints((fixture.TX, fixture.TZ), d["id"], *([None] * 6), fixture.T_SNAP)
    assert [w is None for w in d["path"]] == [False, True, False, True, True]
    for w, s in zip(d["path"], stub):
        if w is None:
            continue
        n = w.shape[0]
        assert n == min(s[0].shape[0], 2 if s[0].shape[0] == 3 else 99)      # out of int16 range: truncated
        assert np.abs(w[:, :2] - s[0][:n]).max() <= 0.05 + 1e-9
        assert np.abs(w[:, 2] - s[1][:n]).max() <= 1 / 65535 + 1e-12 and w[0, 2] == 0.0
    # positions: at a waypoint's fraction the agent is at that waypoint; at the end at 'to'; before t0 at the start
    i = 0
    w = d["path"][i]
    span = d["t1_ms"][i] - d["t0_ms"][i]
    for k in range(w.shape[0]):
        x, z = tiles.position_at(d, d["t0_ms"][i] + w[k, 2] * span)
        assert abs(x[i] - w[k, 0]) < 1e-6 and abs(z[i] - w[k, 1]) < 1e-6
    x, z = tiles.position_at(d, d["t1_ms"][i] + 1000.0)
    assert (x[i], z[i]) == (d["tx_m"][i], d["tz_m"][i])
    x, z = tiles.position_at(d, d["t0_ms"][i] - 1000.0)
    assert (x[i], z[i]) == (w[0, 0], w[0, 1])


def test_old_reader_sees_same_records():
    p = fixture_ident.records()
    full = bytearray(tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, p, include="all", ident=True,
                                          paths=fixture_path.StubPaths()))
    n = tiles.HEADER.unpack_from(full, 0)[7]
    # a v1 reader: header + records only
    r = np.frombuffer(bytes(full), tiles.REC, n, tiles.HEADER.size)
    plain = tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, p, include="all")
    assert r.tobytes() == plain[tiles.HEADER.size:]
    # an identity block reader that ignores bit4
    full[5] &= ~tiles.F_PATH & 0xFF
    d = tiles.decode_tile(bytes(full))
    d1 = tiles.decode_tile(tiles.encode_records(fixture.TX, fixture.TZ, fixture.T_SNAP, p, include="all", ident=True))
    assert "path" not in d and all(np.array_equal(d[k], d1[k]) for k in d1 if isinstance(d1[k], np.ndarray))


def test_empty_tile_with_paths():
    pop = population.build(regions.synthetic(2, 2), 500, seed=1)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    d = tiles.decode_tile(tiles.encode_tiles(idx, [(9999, 9999)], paths=fixture_path.StubPaths())["9999_9999"])
    assert d["flags"] & tiles.F_PATH and d["path"] == [] and len(d["id"]) == 0


# ------------------------------------------------------------------------------------------ with road data
@pytest.fixture(scope="module")
def rp():
    return roadpath.RoadPaths()


def _xz(lat, lon):
    x, z = regions.to_xz(np.array([lat]), np.array([lon]))
    return float(np.ravel(x)[0]), float(np.ravel(z)[0])


class Roads:
    """Distance from a point to the nearest road polyline of the repo chunks (and tunnels)."""

    def __init__(self, src):
        self.src, self.cache = src, {}

    def dist(self, x, z):
        k = (math.floor(x / 500), math.floor(z / 500))
        if k not in self.cache:
            A, B = [], []
            for dz in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    for _c, pts, _s in self.src.chunk(k[0] + dx, k[1] + dz):
                        q = pts * 0.1
                        A.append(q[:-1])
                        B.append(q[1:])
            for _c, pts in self.src.tunnels():
                q = pts * 0.1
                A.append(q[:-1])
                B.append(q[1:])
            self.cache[k] = (np.concatenate(A), np.concatenate(B))
        A, B = self.cache[k]
        ab = B - A
        t = np.clip(((x - A[:, 0]) * ab[:, 0] + (z - A[:, 1]) * ab[:, 1]) / np.maximum((ab * ab).sum(1), 1e-9), 0, 1)
        return float(np.sqrt(((A[:, 0] + t * ab[:, 0] - x) ** 2 + (A[:, 1] + t * ab[:, 1] - z) ** 2).min()))


def _samples(P, step=10.0):
    out = []
    for i in range(P.shape[0] - 1):
        n = max(1, int(np.hypot(*(P[i + 1] - P[i])) / step))
        for u in np.arange(n) / n:
            out.append(P[i] + (P[i + 1] - P[i]) * u)
    out.append(P[-1])
    return np.array(out)


@needs_roads
def test_positions_stay_on_roads_in_seoul(rp):
    roads = Roads(rp.src)
    rng = np.random.default_rng(7)
    dist, trips = [], 0
    for k in range(80):
        fx, fz = rng.uniform(-12000, 12000), rng.uniform(-8000, 10000)
        L, a = rng.uniform(400, 8000), rng.uniform(0, 2 * math.pi)
        tx, tz = fx + L * math.cos(a), fz + L * math.sin(a)
        fs = rng.uniform(0.05, 0.9)
        lx, lz = fx + (tx - fx) * fs, fz + (tz - fz) * fs
        w = rp.waypoints((math.floor(lx / 1000), math.floor(lz / 1000)), [k], [fx], [fz], [tx], [tz], [0.0],
                         [1800.0], fs * 1800.0)[0]
        if w is None:
            continue
        trips += 1
        for x, z in _samples(w[0]):      # the waypoints (after the last one the trip has left the window)
            if math.hypot(x - fx, z - fz) > 150 and math.hypot(x - tx, z - tz) > 150:   # doorsteps are off road
                dist.append(roads.dist(x, z))
    dist = np.array(dist)
    assert trips >= 60 and dist.shape[0] > 5000
    assert np.percentile(dist, 50) <= 2.0 and np.percentile(dist, 95) <= 10.0, np.percentile(dist, [50, 95, 99])
    assert (dist <= 25.0).mean() >= 0.99, (dist > 25.0).mean()


def _river():
    d = json.loads((roadpath.REPO / "public/data/han-river.json").read_text("utf8"))
    sp = np.array(d["spine"], np.float64)
    sx, sz = regions.to_xz(sp[:, 0], sp[:, 1])
    br = []
    for b in d["bridges"]:
        ax, az = _xz(b[1], b[2])
        bx, bz = _xz(b[3], b[4])
        br.append((ax, az, bx, bz, float(b[5])))
    return np.stack([np.ravel(sx), np.ravel(sz)], 1), sp[:, 2], br


def _seg_dist(x, z, ax, az, bx, bz):
    ex, ez = bx - ax, bz - az
    t = min(max(((x - ax) * ex + (z - az) * ez) / max(ex * ex + ez * ez, 1e-9), 0.0), 1.0)
    return math.hypot(ax + t * ex - x, az + t * ez - z)


def _in_water(x, z, spine, width):
    best = (1e18, 0.0)
    for i in range(spine.shape[0] - 1):
        d = _seg_dist(x, z, *spine[i], *spine[i + 1])
        if d < best[0]:
            best = (d, 0.5 * (width[i] + width[i + 1]))
    return best[0] < 0.3 * best[1]


def _near_bridge(x, z, br):
    return min(_seg_dist(x, z, ax, az, bx, bz) - 0.5 * w for ax, az, bx, bz, w in br) <= 40.0


@needs_roads
def test_cross_river_trips_use_bridges():
    full = roadpath.RoadPaths(window=60, max_wp=255)   # refine every leg (whole Seoul): the whole crossing
    roads = Roads(full.src)
    spine, width, br = _river()
    pairs = [((37.5133, 127.1001), (37.5404, 127.0692)),    # Jamsil -> Konkuk University
             ((37.5219, 126.9245), (37.5536, 126.9482)),    # Yeouido -> Mapo
             ((37.4979, 127.0276), (37.5665, 126.9780)),    # Gangnam station -> City Hall
             ((37.5602, 126.8254), (37.6340, 126.8330)),    # Magok -> Hwajeong, Goyang (west, outside Seoul)
             ((37.5446, 127.0559), (37.5271, 127.0286))]    # Seongsu -> Apgujeong
    for k, (a, b) in enumerate(pairs):
        (fx, fz), (tx, tz) = _xz(*a), _xz(*b)
        line = _samples(np.array([[fx, fz], [tx, tz]]), 20.0)
        wet_line = [p for p in line if _in_water(p[0], p[1], spine, width)]
        assert wet_line, f"pair {k}: the straight line must cross the river"
        w = full.waypoints((math.floor(fx / 1000), math.floor(fz / 1000)), [k], [fx], [fz], [tx], [tz], [0.0],
                           [3600.0], 0.0)[0]
        assert w is not None, f"pair {k}: no path"
        wet = [p for p in _samples(w[0], 10.0) if _in_water(p[0], p[1], spine, width)]
        assert wet, f"pair {k}: the route must cross the river"
        # over water the route is on a mapped road (a bridge; tunnels count too) and, inside Seoul, on one of the
        # 27 Han bridges of public/data/han-river.json (the Goyang pair crosses west of the listed ones)
        off = [p for p in wet if roads.dist(p[0], p[1]) > 15.0]
        assert not off, f"pair {k}: {len(off)} route points over open water, e.g. {off[0]}"
        far = [p for p in wet if not _near_bridge(p[0], p[1], br)]
        assert k == 3 or not far, f"pair {k}: {len(far)} route points over water away from the bridges: {far[0]}"


@needs_roads
def test_determinism_and_snapshot_consistency():
    rng = np.random.default_rng(3)
    n = 40
    fx, fz = rng.uniform(-6000, 6000, n), rng.uniform(-4000, 6000, n)
    tx, tz = fx + rng.uniform(-5000, 5000, n), fz + rng.uniform(-5000, 5000, n)
    t0, t1 = np.full(n, 8 * 3600.0), 8 * 3600.0 + rng.uniform(900, 2400, n)

    def tile_of(ts):
        f = (ts - t0) / (t1 - t0)
        return np.floor((fx + (tx - fx) * f) / 1000).astype(int), np.floor((fz + (tz - fz) * f) / 1000).astype(int)

    def enc(paths, ts):
        cx, cz = tile_of(ts)
        out = []
        for k in range(n):
            p = {"id": np.array([k], np.uint32), "act": np.array([5]), "dest": np.array([1]), "arch": np.array([3]),
                 "fx": fx[k:k + 1], "fz": fz[k:k + 1], "tx": tx[k:k + 1], "tz": tz[k:k + 1], "t0": t0[k:k + 1],
                 "t1": t1[k:k + 1], "x": np.array([cx[k] * 1000.0 + 500]), "z": np.array([cz[k] * 1000.0 + 500])}
            out.append(tiles.encode_records(int(cx[k]), int(cz[k]), ts, p, include="all", paths=paths))
        return out
    ts = 8 * 3600.0 + 300.0
    a, b = enc(roadpath.RoadPaths(), ts), enc(roadpath.RoadPaths(), ts)
    assert a == b                                   # two server instances send the same bytes
    with_path = sum(tiles.decode_tile(x)["path"][0] is not None for x in a)
    assert with_path >= n // 2
    # a later snapshot of the same trip (other tile, other cut) places the agent at the same point at the same time
    later = enc(roadpath.RoadPaths(), ts + 240.0)
    gaps = []
    for x, y in zip(a, later):
        da, db = tiles.decode_tile(x), tiles.decode_tile(y)
        if da["path"][0] is None or db["path"][0] is None:
            continue
        for q in (ts + 260.0, ts + 300.0, ts + 400.0):
            if q >= db["t1_ms"][0] / 1000.0:
                continue
            pa, pb = tiles.position_at(da, q * 1000.0), tiles.position_at(db, q * 1000.0)
            # only where both records still walk their waypoints (not the straight tail after the window)
            if q * 1000.0 <= da["t0_ms"][0] + da["path"][0][-1, 2] * (da["t1_ms"][0] - da["t0_ms"][0]):
                gaps.append(math.hypot(pa[0][0] - pb[0][0], pa[1][0] - pb[1][0]))
    # street routes are cached per trip and leg, so both records walk the same points (up to quantisation)
    gaps = np.array(gaps)
    assert gaps.shape[0] >= 20 and np.median(gaps) <= 1.0 and gaps.max() <= 5.0, \
        np.percentile(gaps, [50, 95, 100]) if gaps.shape[0] else None


@needs_roads
def test_engine_tiles_with_paths(rp):
    pop = population.build(regions.load_korea(), 200_000, seed=2026)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    nb = tiles.neighborhood(0, 0)
    plain = tiles.encode_tiles(idx, nb, ident=True)
    full = tiles.encode_tiles(idx, nb, ident=True, paths=rp)
    trips = withp = 0
    for k in nb:
        key = tiles.tile_key(*k)
        a, b = plain[key], full[key]
        assert b[6:len(a)] == a[6:] and tiles.digest(a) == tiles.digest(b)
        d = tiles.decode_tile(b)
        for act, w in zip(d["act"], d["path"]):
            assert w is None or act == 5                      # only trips get waypoints
            trips += act == 5
            withp += w is not None
    assert trips > 50 and withp >= 0.7 * trips, (trips, withp)
