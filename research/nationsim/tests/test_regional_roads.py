"""Direction and connectivity must agree between static routes and live road tiles."""
import json
import struct
import zlib

import numpy as np
import pytest

from nationsim import roadgraph, roadpath


def _write_macro(root, roads):
    data, directory = root / "public/data", root / "public/korea"
    directory.mkdir(parents=True)
    data.mkdir(parents=True)
    (data / "korea-atlas.json").write_text(json.dumps({"rTiles": [0, 0]}), "utf8")
    blob = bytearray(struct.pack("<H", len(roads)))
    for cls, flags, points in roads:
        blob.extend(struct.pack("<BBHH", cls, flags, 60, len(points)))
        for x, z in points:
            blob.extend(struct.pack("<hh", 10 * x - 2500, 10 * z - 2500))
    offsets = [4104] + [4104 + len(blob)] * 1024
    raw = struct.pack("<4s1025I", b"SKRR", *offsets) + blob
    co = zlib.compressobj(wbits=-15)
    (directory / "r_0_0.bin").write_bytes(co.compress(raw) + co.flush())


def test_mapped_motorway_uses_only_its_junction_and_preserves_direction(tmp_path):
    # Same bits as src/chunk-decode.js. A parallel surface street is 2 m from the bridge.
    # The only motorway exit is a ramp sharing the last vertex with it.
    _write_macro(tmp_path, [
        (0, 48 | 2 | 1, [(100, 100), (400, 100)]),
        (1, 48 | 2 | 64, [(400, 100), (400, 190)]),
        (3, 0, [(400, 190), (480, 190)]),
        (3, 0, [(100, 102), (400, 102)]),
    ])
    source = roadpath.RoadSource(tmp_path)
    national = roadgraph.read_national(tmp_path, oneway=True, topology=True)
    assert national[3].tolist() == [True, True, False, False]
    assert national[4].tolist() == [True, True, False, False]
    streets = source.box(0, 0, 499, 499, oneway=True)
    assert [ow for _, _, _, ow in streets] == national[3].tolist()
    assert np.array_equal(np.concatenate([p for _, p, _, _ in streets]), national[0])
    assert len(source.chunk(0, 0)[0]) == 3 and len(roadgraph.read_national(tmp_path)) == 3
    graph = roadpath.CellGraph(source, 0, 0)

    def vertex(x, z):
        i, = np.flatnonzero((graph.xy == [x, z]).all(axis=1))
        return int(i)

    entry, ramp, exit_ = vertex(100, 100), vertex(400, 100), vertex(480, 190)
    surface = vertex(100, 102)
    path = graph.route(entry, exit_, drive=True)
    assert path is not None and ramp in path
    assert graph.route(exit_, entry, drive=True) is None
    assert graph.route(exit_, entry) is not None
    assert graph.route(entry, surface) is None and graph.route(surface, entry, drive=True) is None
    both = roadpath.CellGraph(source, 0, 0, oneway=False)
    assert both.route(exit_, entry, drive=True) is not None and both.route(surface, entry) is None


@pytest.mark.skipif(not (roadpath.REPO / "public/korea").is_dir(), reason="no regional road tiles")
def test_mapped_regional_ramp():
    # SKRR r_8_11, chunk (259, 358). The mapped ramp runs east for about
    # 304 m. Its two ends remain connected in the undirected street graph.
    graph = roadpath.CellGraph(roadpath.RoadSource(), 129, 179)

    def vertex(x, z):
        i, = np.flatnonzero(np.isclose(graph.xy, [x, z], rtol=0, atol=1e-6).all(axis=1))
        return int(i)

    entry, exit_ = vertex(129722.6, 179141.5), vertex(129997.6, 179144.3)
    path = graph.route(entry, exit_, drive=True)
    assert path is not None
    length = np.linalg.norm(np.diff(graph.xy[path], axis=0), axis=1).sum()
    assert 303 < length < 305
    assert graph.route(exit_, entry, drive=True) is None
    assert graph.route(exit_, entry) == path[::-1]


def test_address_oneway_is_independent_of_structure_bits(tmp_path):
    _write_macro(tmp_path, [
        (1, 2, [(300, 300), (200, 300)]),
        (1, 33, [(100, 300), (200, 300)]),
        (1, 64, [(100, 300), (100, 100)]),
    ])
    data = roadgraph.read_national(tmp_path, oneway=True, topology=True)
    _, _, _, _, src, mask = roadgraph._segments_dir([data])
    assert src.tolist() == [0, 0, 0]
    assert mask.tolist() == [3, 3, 2]
    assert (roadgraph._segments_dir([data[:3]])[-1] == 3).all()


def test_reject_incomplete_regional_polyline(tmp_path):
    _write_macro(tmp_path, [(1, 2, [(20, 30)])])
    with pytest.raises(ValueError, match="SKRR"):
        roadgraph.read_national(tmp_path)
    with pytest.raises(ValueError, match="SKRR"):
        roadpath.RoadSource(tmp_path).chunk(0, 0)


def test_bad_regional_directory_or_stream_fails_in_both_readers(tmp_path):
    _write_macro(tmp_path, [(2, 2, [(30, 10), (40, 10)])])
    path = tmp_path / "public/korea/r_0_0.bin"
    original = path.read_bytes()
    raw = bytearray(zlib.decompress(original, -15))
    struct.pack_into("<I", raw, 16, 4104)  # descending offset outside the requested slot
    compress = zlib.compressobj(wbits=-15)
    source = roadpath.RoadSource(tmp_path)
    for broken in (compress.compress(raw) + compress.flush(), original[:-1], original + b"x"):
        path.write_bytes(broken)
        with pytest.raises(ValueError, match="SKRR|deflate"):
            roadgraph.read_national(tmp_path)
        with pytest.raises(ValueError, match="SKRR|deflate"):
            source.chunk(0, 0)
    path.write_bytes(original)
    assert len(source.chunk(0, 0)) == 1


def test_seoul_header_and_polyline_are_checked_in_both_readers(tmp_path):
    path = tmp_path / "public/chunks/c_-1_2.bin"
    path.parent.mkdir(parents=True)
    header = struct.pack("<4sHhhHH6x", b"SEOU", 1, -1, 2, 0, 1)
    points = struct.pack("<BBHH4h", 4, 2, 40, 2, 0, 0, 250, -20)
    source = roadpath.RoadSource(tmp_path)
    for raw in (header[:8], header + points[:-1], header + points + b"x",
                header[:6] + b"\0\0" + header[8:] + points):
        path.write_bytes(raw)
        with pytest.raises(ValueError, match="SEOU"):
            roadgraph.read_seoul(tmp_path)
        with pytest.raises(ValueError, match="SEOU"):
            source.chunk(-1, 2)
    path.write_bytes(header + points)
    assert roadgraph.read_seoul(tmp_path, oneway=True)[3].tolist() == [True]
    assert source.box(-300, 1200, -200, 1300, oneway=True)[0][-1]


def test_seoul_chunk_manifest_fails_before_partial_build(tmp_path):
    folder = tmp_path / "public/chunks"
    folder.mkdir(parents=True)
    c = dict(file="c_-1_2.bin", tx=-1, tz=2, bytes=4)
    (folder / "manifest.json").write_text(json.dumps({"chunks": {"-1,2": c}}))
    with pytest.raises(ValueError, match="manifest"):
        roadgraph.seoul_chunk_keys(tmp_path)
    (folder / c["file"]).write_bytes(b"abc")
    with pytest.raises(ValueError, match="size"):
        roadgraph.seoul_chunk_keys(tmp_path)
    (folder / c["file"]).write_bytes(b"abcd")
    assert roadgraph.seoul_chunk_keys(tmp_path) == {(-1, 2)}
