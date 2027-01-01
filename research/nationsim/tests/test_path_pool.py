"""pathpool.PathPool (route work in worker processes) gives the same tile bytes as one roadpath.RoadPaths in the
engine thread: membership by route position, one way streets, subway trips underground, the prefetched waypoints
and the on demand path (path_tiles=False), raw and delta path blocks, over two snapshots (warm caches)."""
import numpy as np
import pytest

from nationsim import population, regions, roadpath, tiles, travel
from nationsim.backend import Backend
from nationsim.engine import Engine

HAVE_ROADS = roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()
HAVE_SUBWAY = (HAVE_ROADS and travel.DEFAULT_PATH.exists()
               and (roadpath.REPO / "public/data/subway-stations.json").exists())
needs_subway = pytest.mark.skipif(not HAVE_SUBWAY, reason="road graph, chunks, travel table or stations missing")


@pytest.fixture(scope="module")
def pool():
    from nationsim.pathpool import PathPool
    p = PathPool(3)
    yield p
    p.close()


@needs_subway
def test_pool_bytes_equal_single_thread(pool):
    pop = population.build(regions.load_korea(), 200_000, seed=2026)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0, travel=travel.load())
    single = roadpath.RoadPaths()
    want = sorted({t for c in ((0, 0), (5, 7), (2, -3), (-4, 1)) for t in tiles.neighborhood(*c)})
    single.reserve(len(want), 200_000)
    pool.reserve(len(want), 200_000)
    under = 0
    for step in range(2):
        if step:
            eng.step(80.0)
        idx = tiles.TileIndex(eng)
        for codec in tiles.PATH_CODECS:                  # raw (bit4) and delta (bit6) path blocks
            a = tiles.encode_tiles(idx, want, ident=True, paths=single, path_tiles=True, path_codec=codec)
            b = tiles.encode_tiles(idx, want, ident=True, paths=pool, path_tiles=True, path_codec=codec)
            assert a == b, codec
            if codec == "raw":
                under += sum(bool(v[5] & tiles.F_UNDER) for v in a.values())
            # path_tiles=False: requests are checked against the prefetch of the call above, the rest goes to the
            # workers
            part = want[:9]
            assert (tiles.encode_tiles(idx, part, ident=True, paths=single, path_codec=codec)
                    == tiles.encode_tiles(idx, part, ident=True, paths=pool, path_codec=codec)), codec
    assert under >= 1 and single.stats["drive_legs"] > 0     # the scenario covers subway and one way vehicle legs
    assert pool.stats["prefetched"] > 0 and pool.stats["prefetch_hits"] > 0
    st = pool.worker_stats()
    assert sum(s["stats"]["drive_legs"] for s in st) > 0


@needs_subway
def test_pool_matches_roadpaths_calls(pool):
    """The RoadPaths calls directly, rows in any order, empty inputs, and a waypoints request that does not match
    the prefetch (other times) falls back to the workers."""
    rp = roadpath.RoadPaths()
    rng = np.random.default_rng(5)
    n = 400
    fx, fz = rng.uniform(-6000, 6000, n), rng.uniform(-6000, 6000, n)
    tx, tz = fx + rng.uniform(-4000, 4000, n), fz + rng.uniform(-4000, 4000, n)
    ids = rng.permutation(10_000)[:n].astype(np.int64)
    t0 = rng.uniform(0, 100, n)
    t1 = t0 + rng.uniform(300, 2000, n)
    want = set(tiles.neighborhood(0, 0, 2))
    a = rp.positions(ids, fx, fz, tx, tz, t0, t1, 400.0, want)
    b = pool.positions(ids, fx, fz, tx, tz, t0, t1, 400.0, want)
    for u, v in zip(a, b):
        assert np.array_equal(u, v) and u.dtype == v.dtype
    for tile in ((0, 0), (1, -1)):
        for ts in (400.0, 450.0):                        # 450: nothing prefetched for that time
            wa = rp.waypoints(tile, ids, fx, fz, tx, tz, t0, t1, ts)
            wb = pool.waypoints(tile, ids, fx, fz, tx, tz, t0, t1, ts)
            assert len(wa) == len(wb)
            for p, q in zip(wa, wb):
                assert (p is None) == (q is None)
                if p is not None:
                    assert len(p) == len(q) and all(np.array_equal(x, y) for x, y in zip(p, q))
    e = np.zeros(0)
    assert pool.waypoints((0, 0), e, e, e, e, e, e, e, 1.0) == []
    x, z, c = pool.positions(e.astype(np.int64), e, e, e, e, e, e, 1.0, want)
    assert x.shape == (0,) and c.dtype == np.int8
