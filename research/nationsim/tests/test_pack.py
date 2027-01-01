import json
import struct
from pathlib import Path

import pytest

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


def _sample(x=-3, z=5, hour=10):
    data = bytearray((Path(__file__).resolve().parents[1] / "client/fixture-tile.bin").read_bytes())
    struct.pack_into("<iid", data, 8, x, z, hour * 3_600_000)
    return bytes(data)


def test_hour_directory_and_snapshot():
    unpack = bake_static.unpack_hour
    entries = {"-3_5": _sample(), "-2_5": _sample(-2)}
    pack = bake_static.pack_hour(entries, 10)
    assert unpack(pack, expected_hour=10) == entries
    assert unpack(bake_static.pack_hour({}, 0)) == {}
    with pytest.raises(ValueError):
        unpack(pack, expected_hour=11)
    with pytest.raises(ValueError):
        bake_static.pack_hour({}, 24)

    # A longer directory entry in a v1 file may carry fields this reader does not need.
    extended = bytearray(bake_static.pack_hour({"-3_5": _sample()}, 10))
    extended[32:32] = bytes(4)
    struct.pack_into("<H", extended, 6, 20)
    struct.pack_into("<I", extended, 24, 36)
    assert unpack(extended) == {"-3_5": _sample()}

    for n in range(len(pack)):
        with pytest.raises(ValueError):
            unpack(pack[:n])
    for pos, fmt, value in (
        (4, "B", 2), (6, "H", 8), (8, "I", 100), (12, "I", 24),
        (24, "I", 16), (28, "I", 1), (32, "i", -3), (40, "I", 48),
        (48 + 8, "i", 2), (48 + 16, "d", 11 * 3_600_000), (48 + 16, "d", 34 * 3_600_000),
    ):
        bad = bytearray(pack)
        struct.pack_into("<" + fmt, bad, pos, value)
        with pytest.raises(ValueError):
            unpack(bad)


def test_legacy_and_compact_tiles_reject_short_blocks():
    client = Path(__file__).resolve().parents[1] / "client"
    for file in client.glob("fixture-tile*.bin"):
        data = file.read_bytes()
        tiles.decode_tile(data)
        for n in range(len(data)):
            with pytest.raises(ValueError):
                tiles.decode_tile(data[:n])


def test_bad_path_references_fractions_and_runs():
    base = bytearray(_sample()[:76])
    base[5] = tiles.F_DPATH | tiles.F_UNDER
    struct.pack_into("<I", base, 24, 1)
    for tail in (
        [1], [0x80] * 5 + [0], [8, 2, 0], [8, 0, 0], [8, 1, 0, 1],
        [6, 2], [6, 0, 0, 1], [12, 1, 0, 0, 6, 0],
    ):
        with pytest.raises(ValueError):
            tiles.decode_tile(base + bytes(tail))
    # A path may start underground, with a zero-length first run.
    assert tiles.decode_tile(base + bytes([6, 0, 1]))["under"][0].tolist() == [True]
    base[5] |= tiles.F_PATH
    with pytest.raises(ValueError):
        tiles.decode_tile(base + bytes([0]))
