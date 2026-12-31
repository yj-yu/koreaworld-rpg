"""Offline meal-stop evidence, coordinate frames and filtering."""
import json
import math
import os
from pathlib import Path
import struct
import zlib

import numpy as np
import pytest

from nationsim import build_meeting_places as places
from nationsim.bake_io import read_macro
from nationsim.capacity import SKRB_MAGIC, foreign_mask


def _tile(path, body):
    compressor = zlib.compressobj(wbits=-15)
    path.write_bytes(compressor.compress(body) + compressor.flush())


def _macro(path, slot, signs):
    # Include a box and triangle before the shop tail. Coordinates below are
    # relative to the chunk's south-east grid, with 250 m extra on each side.
    body = bytearray(struct.pack("<HHBBHHBBHBB6H", 2, 0, 10, 0, 10, 20, 1, 1, 3, 10, 0, 0, 0, 0, 1, 1, 0))
    body.append(len(signs))
    for x, z, kind, name in signs:
        text = name.encode("utf8")
        body.extend(struct.pack("<HHBB", int((x + 250) * 64), int((z + 250) * 64), kind, len(text)))
        body.extend(text)
    if len(body) % 2:
        body.append(0)
    offsets = [4104] * (slot + 1) + [4104 + len(body)] * (1024 - slot)
    _tile(path, struct.pack("<4s1025I", b"SKRB", *offsets) + body)


def test_actual_points_and_two_coordinate_frames(tmp_path):
    public = tmp_path / "public"
    chunks, korea = public / "chunks", public / "korea"
    for path in (chunks, korea, public / "data"):
        path.mkdir(parents=True)
    atlas = {"mTiles": [0, 0, -1, -1], "lcTiles": [0, 0, -1, -1]}
    (public / "data/korea-atlas.json").write_text(json.dumps(atlas))
    manifest = {"chunkSize": 500, "chunks": {"1,0": {"sFile": "s_1_0.json"}}}
    (chunks / "manifest.json").write_text(json.dumps(manifest))
    signs = [
        [510, 10, 0, 0, "식당"], [551, 81, 0, 0, "김밥"], [550, 82, 0, 0, "분식"],
        [639.9, 30, 0, 0, "국밥"], [679.6, 10, 0, 0, "한식"],  # rounding into and out of water
        [720, 50, 0, 0, "식당"], [810, 50, 0, 0, "식당"],  # vegetation and unknown
        [550, 300, 0, 1, "국밥"], [750, 260, 0, 0, "카페"], [900, 340, 0, 0, "치킨호프"],
    ]
    (chunks / "s_1_0.json").write_text(json.dumps(signs))
    _macro(korea / "m_0_0.bin", 1, [(390, 420, 0, "파스타")])  # superseded by the Seoul chunk
    _macro(korea / "m_-1_-1.bin", 1023, [(430.5, 220, 0, "분식"), (20, 40, 4, "식당")])
    header = struct.pack("<4sHH", b"SKLC", 400, 40)
    cover = bytearray(160000)
    cover[16], cover[400 + 18], cover[400 + 20] = 13, 1, 255
    _tile(korea / "lc_0_0.bin", header + cover)
    _tile(korea / "lc_-1_-1.bin", header + bytes(180000))

    arrays, meta = places.bake(tmp_path)
    # No centroid, one corroborating pixel even with two labels at that pixel.
    assert list(zip(arrays["x"], arrays["z"], arrays["w"])) == [(-69, -280, 1), (510, 10, 3)]
    assert meta["eligible_signs"] == {"seoul": 3, "regional": 1}
    (chunks / "s_1_0.json").write_text(json.dumps(signs[::-1]))
    again, other = places.bake(tmp_path)
    assert other == meta and all(np.array_equal(again[k], v) for k, v in arrays.items())

    _tile(korea / "lc_0_0.bin", header + cover[:-1])
    with pytest.raises(ValueError, match="SKLC"):
        places.bake(tmp_path)


def test_server_table():
    assert places.OUT.stat().st_size <= 500_000
    with np.load(places.OUT, allow_pickle=False) as data:
        assert set(data) == {"x", "z", "w", "meta"}
        x, z, w = data["x"], data["z"], data["w"]
        meta = json.loads(data["meta"].tobytes())
    assert x.ndim == 1 and x.shape == z.shape == w.shape
    assert x.dtype == z.dtype == np.dtype("<i4") and w.dtype == np.uint8
    assert 1 <= w.min() <= w.max() <= 5
    assert len(x) == meta["points"] >= 3000 and meta["estimated"]
    assert meta["coordinates"] == "world_m" and meta["cell_m"] == places.CELL
    assert meta["source"] and meta["schema"] == "meeting-places/1"
    assert not foreign_mask(x, z).any()
    assert ((x[:-1] < x[1:]) | ((x[:-1] == x[1:]) & (z[:-1] < z[1:]))).all()
    assert len(set(zip(x // places.CELL, z // places.CELL))) == len(x)


def _regional_points(tile, tx, tz):
    # Independently read just one requested slot, including negative tiles.
    raw, offsets = read_macro(tile, SKRB_MAGIC)
    slot = (tz % 32) * 32 + tx % 32
    off = offsets[slot]
    assert off < offsets[slot + 1]
    count, = struct.unpack_from("<H", raw, off)
    off += 2
    for _ in range(count):
        vertices = raw[off] % 16
        off += 4 + (4 * vertices or 6)
    n = raw[off]
    off += 1
    for _ in range(n):
        x, z, kind, length = struct.unpack_from("<HHBB", raw, off)
        off += 6 + length
        if kind == 0 and length:
            yield tx * 500 + (x + 32) // 64 - 250, tz * 500 + (z + 32) // 64 - 250


def test_existing_map_signs():
    # Map files can be in another checkout when running the sparse server tests.
    public = Path(os.environ.get("NATIONSIM_MAP_ROOT", places.REPO)) / "public"
    if not (public / "korea").is_dir():
        pytest.skip("regional map tiles absent from this checkout")
    with np.load(places.OUT, allow_pickle=False) as data:
        x, z = data["x"], data["z"]
    # Four Seoul chunks and five regional ones across both axes. Choose an
    # existing point in each, allowing later rebakes to select another shop.
    seoul = [(-1, -1), (-10, 7), (7, 0), (1, -1)]
    regional = [(9, 67), (396, 379), (370, 529), (-79, 902), (132, -70)]
    for tx, tz in seoul + regional:
        idx = np.flatnonzero((x // 500 == tx) & (z // 500 == tz))
        assert idx.size, (tx, tz)
        point = int(x[idx[0]]), int(z[idx[0]])
        gx, gz = tx // 32, tz // 32
        if (tx, tz) in seoul:
            rows = json.loads((public / f"chunks/s_{tx}_{tz}.json").read_bytes())
            assert point in {(math.floor(r[0] + .5), math.floor(r[1] + .5)) for r in rows if r[3] == 0 and r[4]}
        else:
            assert point in set(_regional_points(public / f"korea/m_{gx}_{gz}.bin", tx, tz))
        cover = places._cover(public / f"korea/lc_{gx}_{gz}.bin")
        assert cover[(point[1] // 40 % 400) * 400 + point[0] // 40 % 400] == 0
