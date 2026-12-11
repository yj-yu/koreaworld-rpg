"""Integration step 3 (two players see the same NPCs): the identity block of the wire format (tiles.py header flag
bit3) carries what the server knows about each listed agent (home, primary place, age band), backward compatible
with v1 readers; the live server sends it by default. The last test runs the two player JS check
(client/test-two-players.mjs: engine + relay subprocesses, two feed clients) when node and websockets exist."""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest

from nationsim import population, regions, tiles
from nationsim.backend import Backend
from nationsim.clock import WorldClock
from nationsim.engine import Engine
from nationsim.server import TileHub

HERE = Path(__file__).resolve().parent
CLIENT = HERE.parent / "client"


@pytest.fixture(scope="module")
def engine():
    pop = population.build(regions.synthetic(4, 7), 20000, seed=3)
    e = Engine(pop, Backend("numpy"), t_start=8 * 3600.0)
    e.run_until(8.25 * 3600.0)
    return e


def test_ident_block_matches_population(engine):
    idx = tiles.TileIndex(engine)
    keys = [(tx, tz) for tx, tz, _ in sorted(idx.occupied(), key=lambda t: -t[2])[:6]]
    plain = tiles.encode_tiles(idx, keys, include="all", max_records=10**6)
    full = tiles.encode_tiles(idx, keys, include="all", max_records=10**6, ident=True)
    vis = tiles.encode_tiles(idx, keys, ident=True)
    pop = engine.pop_host
    total = 0
    for k in plain:
        a, b = plain[k], full[k]
        n = tiles.HEADER.unpack_from(a, 0)[7]
        total += n
        assert len(b) == len(a) + n * tiles.IDENT.itemsize
        assert b[5] == a[5] | tiles.F_IDENT and b[:5] == a[:5] and b[6:len(a)] == a[6:]  # records untouched
        assert tiles.digest(a) == tiles.digest(b)
        d = tiles.decode_tile(b)
        ids = d["id"].astype(np.int64)
        for got, src in (("home_x", "home_x"), ("home_z", "home_z"), ("work_x", "work_x"), ("work_z", "work_z")):
            assert np.abs(d[got] - getattr(pop, src)[ids]).max() <= 5.0 + 1e-3, got
        assert (d["age_band"] == pop.age[ids]).all() and (d["arch"] == pop.arch[ids]).all()
        assert "home_x" not in tiles.decode_tile(a)
        dv = tiles.decode_tile(vis[k])
        assert dv["flags"] & tiles.F_IDENT and len(dv["home_x"]) == len(dv["id"])
    assert total > 100
    empty = tiles.decode_tile(tiles.encode_tiles(idx, [(9999, 9999)], ident=True)["9999_9999"])
    assert empty["flags"] == tiles.F_IDENT and len(empty["home_x"]) == 0


def test_live_hub_sends_ident_by_default(engine):
    hub = TileHub(engine, WorldClock(), push_every=0.0)
    key = tiles.tile_key(*max(tiles.TileIndex(engine).occupied(), key=lambda t: t[2])[:2])
    blob = hub.encode_changed([key], 1.0)[key]
    assert tiles.decode_tile(blob)["flags"] & tiles.F_IDENT
    off = TileHub(engine, WorldClock(), push_every=0.0, ident=False)
    assert not tiles.decode_tile(off.encode_changed([key], 1.0)[key])["flags"] & tiles.F_IDENT


def test_ident_fixture_up_to_date():
    sys.path.insert(0, str(HERE))
    import fixture_ident
    buf, exp = fixture_ident.build()
    assert (CLIENT / "fixture-tile-ident.bin").read_bytes() == buf
    assert json.loads((CLIENT / "fixture-ident-expected.json").read_text("utf8")) == exp
    assert buf[:56 + 5 * 20][6:] == (CLIENT / "fixture-tile.bin").read_bytes()[6:]  # same records as fixture.py


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_js_ident_decoder():
    out = subprocess.run(["node", str(CLIENT / "test-ident.mjs")], capture_output=True, text=True, timeout=60)
    assert out.returncode == 0, out.stdout + out.stderr


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_two_players_see_the_same_npcs():
    pytest.importorskip("websockets")
    env = dict(os.environ, NSIM_PY=sys.executable)
    out = subprocess.run(["node", str(CLIENT / "test-two-players.mjs")], capture_output=True, text=True, timeout=180,
                         env=env)
    assert out.returncode == 0, out.stdout + out.stderr
    assert out.stdout.startswith("ok:") or "skip:" in out.stdout, out.stdout
