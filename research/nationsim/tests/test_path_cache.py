"""RoadPaths.reserve: cache caps follow the number of encoded tiles, and cache sizes never change tile bytes."""
from nationsim import population, regions, roadpath, tiles
from nationsim.backend import Backend
from nationsim.engine import Engine

import pytest

HAVE_ROADS = roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()
needs_roads = pytest.mark.skipif(not HAVE_ROADS, reason="data/roadpath_korea.npz or public/chunks missing")


@needs_roads
def test_reserve_caps():
    rp = roadpath.RoadPaths()
    rp.reserve(0)
    assert (rp.cell_cache.cap, rp.trip_cache.cap, rp.coarse_cache.cap) == (128, 30_000, 50_000)
    rp.reserve(200)
    assert (rp.cell_cache.cap, rp.trip_cache.cap, rp.coarse_cache.cap) == (664, 51_200, 51_200)
    rp.reserve(200, 10_000_000)
    assert rp.trip_cache.cap == 512_000 and rp.coarse_cache.cap == 512_000
    rp.reserve(100_000, 10_000_000)
    assert (rp.cell_cache.cap, rp.trip_cache.cap, rp.coarse_cache.cap) == (4096, 1_000_000, 1_000_000)


@needs_roads
def test_cache_size_does_not_change_bytes():
    pop = population.build(regions.load_korea(), 200_000, seed=2026)
    eng = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    idx = tiles.TileIndex(eng)
    nb = tiles.neighborhood(0, 0)
    tiny = roadpath.RoadPaths()
    tiny.cell_cache.cap, tiny.trip_cache.cap, tiny.coarse_cache.cap, tiny.leg_cache.cap = 2, 50, 50, 50
    big = roadpath.RoadPaths()
    big.reserve(len(nb))
    a = tiles.encode_tiles(idx, nb, ident=True, paths=tiny, path_tiles=True)
    b = tiles.encode_tiles(idx, nb, ident=True, paths=big, path_tiles=True)
    assert a == b
    assert len(tiny.cell_cache) <= 2 and len(big.cell_cache) > 2
    # the second pass hits the reserved caches and still gives the same bytes
    rebuilt = big.stats["cells"]
    assert tiles.encode_tiles(idx, nb, ident=True, paths=big, path_tiles=True) == a
    assert big.stats["cells"] == rebuilt
