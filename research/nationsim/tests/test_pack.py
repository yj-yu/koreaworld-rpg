import json

from nationsim import bake_static, population, regions, tiles
from nationsim.backend import Backend
from nationsim.engine import Engine


def test_hour_pack_matches_per_tile(tmp_path):
    pop = population.build(regions.load_korea(), 20000, seed=7)
    a, b = tmp_path / "tile", tmp_path / "pack"
    bake_static.bake(Engine(pop, Backend("numpy")), a, day=0, hours=[8])
    m = bake_static.bake(Engine(pop, Backend("numpy")), b, day=0, hours=[8], layout="pack")
    assert sorted(p.name for p in b.glob("nsim_*.bin")) == ["nsim_h8.bin"]
    assert json.loads((b / "manifest.json").read_text())["name"] == "nsim_h{hour}.bin" and m["layout"] == "pack"
    packed = bake_static.unpack_hour((b / "nsim_h8.bin").read_bytes())
    per_tile = {p.name[5:-6]: p.read_bytes() for p in a.glob("nsim_*_8.bin")}
    assert packed == per_tile and len(packed) == m["hours"]["8"] > 0
    for key, blob in packed.items():
        t = tiles.decode_tile(blob)
        assert f"{t['tx']}_{t['tz']}" == key
