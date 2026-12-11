import json

from nationsim import bake_static, population, regions, tiles
from nationsim.backend import Backend
from nationsim.clock import WorldClock
from nationsim.engine import Engine
from nationsim.server import TileHub, parse_sub


def test_parse_sub():
    assert parse_sub('{"sub": ["1_2", "-3_4"]}') == [(1, 2), (-3, 4)]
    assert parse_sub("nope") is None and parse_sub('{"sub": 3}') is None
    assert len(parse_sub(json.dumps({"sub": [f"{i}_0" for i in range(100)]}))) == 25


def _engine(t=8 * 3600.0):
    pop = population.build(regions.synthetic(3, 2), 5000, seed=1)
    return Engine(pop, Backend("numpy"), t_start=t)


def test_hub_pushes_only_changes():
    e = _engine()
    hub = TileHub(e, WorldClock(), push_every=2.0)
    idx = tiles.TileIndex(e)
    tx, tz, _ = max(idx.occupied(), key=lambda t: t[2])
    hub.subscribe("c1", [(tx, tz), (tx + 1, tz)])
    first = hub.collect(100.0)
    assert len(first) == 2 and all(c == "c1" for c, _ in first)
    assert hub.collect(101.0) == []           # rate limit
    assert hub.collect(102.5) == []           # nothing changed (time did not advance)
    hub.advance(e.now + 1800.0)
    assert len(hub.collect(105.0)) >= 1       # segments changed


def test_bake_static(tmp_path):
    e = _engine(0.0)
    m = bake_static.bake(e, tmp_path, day=0, hours=[3, 8])
    files = sorted(p.name for p in tmp_path.glob("nsim_*_8.bin"))
    assert files and m["hours"]["8"] == len(files)
    d = tiles.decode_tile((tmp_path / files[0]).read_bytes())
    assert d["snap_ms"] == 8 * 3600 * 1000.0
    assert json.loads((tmp_path / "manifest.json").read_text())["name"] == "nsim_{tx}_{tz}_{hour}.bin"
