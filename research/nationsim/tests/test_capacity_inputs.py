"""Exercise the current writers' binary layouts without any external data."""
import json
import struct
import zlib
from pathlib import Path

import numpy as np
import pytest

from nationsim import capacity as cap


def _deflate(path, raw):
    obj = zlib.compressobj(wbits=-15)
    path.write_bytes(obj.compress(raw) + obj.flush())
    return path


def _macro(*slots):
    offset = 4104
    offsets = [offset]
    for slot in slots:
        offset += len(slot)
        offsets.append(offset)
    offsets.extend([offset] * (1025 - len(offsets)))
    return struct.pack("<4s1025I", b"SKRB", *offsets) + b"".join(slots)


def _slot(n):
    # 20 m by 10 m factory at (100, 200) m. Each slot ends in sign count and alignment padding.
    return struct.pack("<H", n) + struct.pack("<HBBHHBB", 6 << 4, 24, 0, 22400, 28800, 40, 20) * n + b"\0\0"


def _cover():
    return struct.pack("<4sHH", b"SKLC", 400, 40) + bytes(400 * 400)


def _scap(n=1, flags=1, scale=2.0):
    return (struct.pack("<4sHHIffI", b"SCAP", 1, flags, n, scale, 3.0, 0)
            + struct.pack("<hhIIIHH", 0, 0, 40, 60, 7, 0, 0))


def test_macro_limits_and_half_storeys(tmp_path):
    p = _deflate(tmp_path / "m", _macro(_slot(440), _slot(441), _slot(900)))
    x, z, kind, h, area, limits, signs = cap.decode_macro(p, 0, 0)
    assert len(x) == 1781 and (x[0], z[0]) == (100, 200)
    assert limits == [(250, 250), (1250, 250)] and not signs
    assert (area == 200).all() and (kind == 6).all() and (h == 12).all()
    # Math.round(12 / 4.8) == 3 and Math.round(60 / 4.8) == 13 in the Seoul builder.
    res, jobs, students, net = cap.building_capacity(kind[:2], np.array([h[0], 60.0]), area[:2])
    assert net.tolist() == [480.0, 2080.0]
    assert jobs.tolist() == [9.6, 41.6] and not res.any() and not students.any()


def test_polygon_and_sign_at_negative_tile(tmp_path):
    q = [16000, 16000, 16640, 16000, 16000, 17280]
    triangle = struct.pack("<HHBB6H", 1, (1 << 4) | 3, 181, 0, *q)
    sign = struct.pack("<BHHBB", 1, 0, 0, 2, 3) + "집".encode()
    p = _deflate(tmp_path / "m", _macro(triangle + sign))
    x, z, kind, h, area, limits, signs = cap.decode_macro(p, -1, -1)
    assert (x[0], z[0]) == (-16000 + 10 / 3, -16000 + 20 / 3)
    assert (kind[0], h[0], area[0]) == (1, 95, 100)
    assert not limits and signs == [(-15750, -15750)]


@pytest.mark.parametrize("slot", [
    b"\x01\0", _slot(1)[:-2], _slot(1)[:-2] + b"\1\0",
    _slot(1)[:2] + b"\x1f" + _slot(1)[3:], _slot(1) + b"\0\0",
])
def test_slot_cannot_consume_the_next_chunk(tmp_path, slot):
    with pytest.raises(ValueError, match="SKRB"):
        cap.decode_macro(_deflate(tmp_path / "m", _macro(slot, _slot(1))), 0, 0)


def test_bad_offsets_and_truncated_stream(tmp_path):
    bad = bytearray(_macro(_slot(1)))
    struct.pack_into("<I", bad, 8, len(bad) + 4)
    p = _deflate(tmp_path / "m", bad)
    with pytest.raises(ValueError, match="SKRB"):
        cap.decode_macro(p, 0, 0)
    p = _deflate(p, _macro(_slot(1)))
    p.write_bytes(p.read_bytes()[:-1])
    with pytest.raises(ValueError, match="deflate"):
        cap.decode_macro(p, 0, 0)


def test_landcover_retains_optional_sea_bitmap(tmp_path):
    for tail in (b"", bytes(20000)):
        x, z, built, land = cap.decode_landcover(_deflate(tmp_path / "lc", _cover() + tail), 1, -1)
        assert (x, z) == (16, -16) and built.shape == (16, 16)
        assert (built == 1e6).all() and np.array_equal(land, built)
    for raw in (_cover()[:-1], _cover() + bytes(19999), b"SKLC", b"SKLC" + bytes(160004)):
        with pytest.raises(ValueError, match="SKLC"):
            cap.decode_landcover(_deflate(tmp_path / "lc", raw), 0, 0)


@pytest.mark.parametrize("raw", [
    _scap(n=2), _scap(flags=0), _scap(scale=0), _scap(scale=float("nan")),
    _scap(n=2) + _scap()[24:], _scap()[:-1], _scap() + b"\0",
])
def test_invalid_seoul_records(tmp_path, raw):
    p = tmp_path / "scap"
    p.write_bytes(raw)
    with pytest.raises(ValueError, match="SCAP"):
        cap.decode_scap(p)


def test_bake_needs_every_listed_tile_and_saves_atomically(tmp_path, monkeypatch):
    directory = tmp_path / "public"
    korea = directory / "korea"
    korea.mkdir(parents=True)
    data = directory / "data"
    (data / "citizens").mkdir(parents=True)
    atlas = data / "korea-atlas.json"
    (data / "citizens/capacity.bin").write_bytes(_scap())

    def bake():
        return cap.bake(tmp_path, workers=1, verbose=False)

    for coords in ([0], [0, 0, 0, 0], [0, 0.5]):
        atlas.write_text(json.dumps(dict(mTiles=coords, lcTiles=[0, 0])))
        with pytest.raises(ValueError, match="mTiles"):
            bake()
    atlas.write_text(json.dumps(dict(mTiles=[0, 0], lcTiles=[0, 0])))
    with pytest.raises(FileNotFoundError, match="m_0_0.bin"):
        bake()
    _deflate(korea / "m_0_0.bin", _macro(_slot(1)))
    with pytest.raises(FileNotFoundError, match="lc_0_0.bin"):
        bake()
    _deflate(korea / "lc_0_0.bin", _cover())
    table = bake()
    out = tmp_path / "bakes/capacity.npz"
    table.save(out)
    previous = out.read_bytes()
    loaded = cap.load(out)
    assert loaded.meta["estimated"] is True and loaded.meta["buildings"] == 1
    assert np.allclose((loaded.res[0], loaded.jobs[0], loaded.students[0]), [20, 29.6, 7])

    def fail(*args, **kwargs):
        raise OSError("disk full")

    monkeypatch.setattr(Path, "replace", fail)
    with pytest.raises(OSError, match="disk full"):
        table.save(out)
    assert out.read_bytes() == previous and list(out.parent.iterdir()) == [out]
