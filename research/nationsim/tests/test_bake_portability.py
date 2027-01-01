"""Small cross-platform examples from the offline nationwide bakes."""
import math
import multiprocessing as mp
import zipfile

import numpy as np
import pytest

from nationsim import roadgraph, travel


def test_collinear_busan_snap_keeps_the_same_cost():
    # A dangling point on the 8.2 m by 8.2 m diagonal in cell (183, 268). A one-bit
    # difference in the connector costs selected a different route in the 10:00 pack.
    p = np.array([[0, 0], [82, 82], [53, 53]], np.int64) + [1833092, 2684725]
    u, v = np.array([0]), np.array([1])
    a, b, lengths, _ = roadgraph._snap_to_segments(
        p, u, v, np.array([3]), np.zeros(3, np.int8), np.array([2]), 5.0)
    assert list(zip(a, b)) == [(2, 0), (2, 1)]
    assert lengths.tolist() == [math.sqrt(2 * k * k) * 0.1 for k in (53, 29)]
    assert roadgraph._seglen(p, u, v).tolist() == [math.sqrt(2 * 82**2) * 0.1]


def test_snap_boundary_and_ties():
    p = np.array([[0, 0], [100, 0], [0, 100], [100, 100], [50, 50]], np.int64)
    args = (p, np.array([0, 2]), np.array([1, 3]), np.array([3, 4]), np.zeros(5, np.int8), np.array([4]))
    assert roadgraph._snap_to_segments(*args, 4.99)[0].size == 0
    a, b, lengths, _ = roadgraph._snap_to_segments(*args, 5.0)
    assert list(zip(a, b)) == [(4, 0), (4, 1)] and lengths.tolist() == [10.0, 10.0]


def test_spawn_shares_worker_input_and_preserves_batch_order(monkeypatch):
    # This path must work without inherited module globals, even on a host with fork.
    ctx = mp.get_context("spawn")
    monkeypatch.setattr(mp, "get_context", lambda: ctx)
    batches = [np.array([3, 1]), np.array([0, 2]), np.array([4, 5])]
    for offset in (20, 40):
        data = np.array([offset, offset + 1])
        want = roadgraph._pool_map(np.add, batches, 1, data)
        got = roadgraph._pool_map(np.add, batches, 2, data)
        assert np.array_equal(got, want)


def test_archive_is_portable_and_never_publishes_partial_data(tmp_path):
    out = tmp_path / "table.npz"
    arrays = {"z": np.array([4.0, 2.0]), "x": np.array([0, 5], np.int16)}
    meta = {"version": travel.VERSION, "estimated": True}
    travel.save_npz(out, arrays, meta)
    ref = out.read_bytes()
    travel.save_npz(out, dict(reversed(list(arrays.items()))), dict(reversed(list(meta.items()))))
    assert out.read_bytes() == ref
    with zipfile.ZipFile(out) as archive:
        assert all(item.create_system == 3 and item.date_time == (1980, 1, 1, 0, 0, 0)
                   for item in archive.infolist())
    with pytest.raises(ValueError):
        travel.save_npz(out, {"x": arrays["x"], "z": np.array([None], object)}, meta)
    assert out.read_bytes() == ref and list(tmp_path.iterdir()) == [out]
