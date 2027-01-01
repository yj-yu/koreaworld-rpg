"""A failed static bake should leave the last complete demo usable."""
import json
from pathlib import Path

import pytest

from nationsim import bake_io, bake_seoul_tiles, bake_static, population, regions
from nationsim.backend import Backend
from nationsim.engine import Engine


def _engine():
    return Engine(population.build(regions.synthetic(2, 2), 150, seed=9), Backend("numpy"))


def _snapshot(folder):
    return {path.name: path.read_bytes() for path in folder.iterdir()}


@pytest.fixture
def previous(tmp_path):
    out = tmp_path / "이전 자료"
    bake_static.bake(_engine(), out, hours=[0, 1], layout="pack")
    (out / "nsim_local_backup.bin").write_bytes(b"unrelated backup")
    (out / "notes.txt").write_text("keep")
    return out


def test_bad_input_and_missing_graph_preserve_demo(previous, monkeypatch):
    from nationsim import roadpath
    before = _snapshot(previous)
    with pytest.raises(SystemExit) as e:
        bake_seoul_tiles.main(["--agents", "-1", "--out", str(previous)])
    assert e.value.code == 2
    assert _snapshot(previous) == before
    monkeypatch.setattr(roadpath.RoadPaths, "load", lambda: None)
    with pytest.raises(SystemExit, match="--paths"):
        bake_seoul_tiles.main(["--agents", "100", "--paths", "--out", str(previous)])
    assert _snapshot(previous) == before


def test_encode_and_manifest_failure_preserve_demo(previous, monkeypatch):
    before = _snapshot(previous)
    original = bake_static.pack_hour

    def fail_hour(blobs, hour):
        if hour == 1:
            raise OSError("full disk")
        return original(blobs, hour)

    with monkeypatch.context() as m:
        m.setattr(bake_static, "pack_hour", fail_hour)
        with pytest.raises(OSError, match="full disk"):
            bake_static.bake(_engine(), previous, hours=[0, 1], layout="pack")
    assert _snapshot(previous) == before

    def bad_metadata(meta, stage):
        assert len(list(stage.glob("nsim_h*.bin"))) == 2
        meta["seed"] = float("nan")

    with pytest.raises(ValueError):
        bake_static.bake(_engine(), previous, hours=[0, 1], layout="pack", finalize=bad_metadata)
    assert _snapshot(previous) == before


@pytest.mark.parametrize("layout", ["tile", "pack"])
def test_failed_commit_restores_new_old_and_retired_files(previous, monkeypatch, layout):
    before = _snapshot(previous)
    replace = Path.replace

    def fail_manifest(src, dst):
        if dst == previous / "manifest.json":
            # Exercise rollback after writes and removal of the old h1 pack.
            assert not (previous / "nsim_h1.bin").exists()
            assert list(previous.glob("nsim_*.bin"))
            raise PermissionError("manifest busy")
        return replace(src, dst)

    monkeypatch.setattr(Path, "replace", fail_manifest)
    with pytest.raises(PermissionError, match="manifest busy"):
        bake_static.bake(_engine(), previous, hours=[0, 2], layout=layout, ident=True, prune=True)
    assert _snapshot(previous) == before


def test_switch_layout_preserves_unrelated_files(previous, monkeypatch):
    # Simulate a volume without hard links and a file with a similar name.
    def no_links(*args):
        raise OSError("no links")

    monkeypatch.setattr(bake_io.os, "link", no_links)
    extra = previous / "nsim_1_2_0.bin"
    extra.write_bytes(b"not an NSIM tile")
    before = _snapshot(previous)
    manifest = bake_static.bake(_engine(), previous, hours=[2], layout="tile", prune=True)
    files = list(previous.glob("nsim_*_*_2.bin"))
    assert len(files) == manifest["hours"]["2"] > 0
    assert not list(previous.glob("nsim_h*.bin"))
    bake_static.bake(_engine(), previous, hours=[0], layout="pack", prune=True)
    assert not any(p.exists() for p in files)
    after = _snapshot(previous)
    assert after["nsim_h0.bin"] == before["nsim_h0.bin"]
    for name in ("nsim_local_backup.bin", "nsim_1_2_0.bin", "notes.txt"):
        assert after[name] == before[name]


def test_demo_totals_exclude_backups(previous):
    bake_seoul_tiles.main(["--agents", "100", "--out", str(previous)])
    files = list(previous.glob("nsim_h*.bin"))
    raw = (previous / "manifest.json").read_bytes()
    manifest = json.loads(raw)
    assert b"\r" not in raw
    assert manifest["files"] == len(files) == 24
    assert manifest["bytes"] == sum(f.stat().st_size for f in files)
    assert (previous / "nsim_local_backup.bin").read_bytes() == b"unrelated backup"


def test_unrelated_output_and_pending_recovery_are_protected(previous):
    conflict = previous / "nsim_h2.bin"
    conflict.write_bytes(b"unrelated")
    before = _snapshot(previous)
    with pytest.raises(ValueError, match="unrelated"):
        bake_static.bake(_engine(), previous, hours=[0, 2], layout="pack", ident=True)
    assert _snapshot(previous) == before
    held = previous / ".nsim-previous"
    held.mkdir()
    (held / "saved").write_bytes(b"pending")
    with pytest.raises(FileExistsError):
        bake_static.bake(_engine(), previous, hours=[0], layout="pack")
    assert (held / "saved").read_bytes() == b"pending"


def test_rollback_error_preserves_backups_and_restores_other_hours(previous, monkeypatch):
    before = _snapshot(previous)
    replace = Path.replace

    def fail_twice(src, dst):
        if dst.name == "manifest.json" or (src.parent.name == ".nsim-previous" and dst.name == "nsim_h1.bin"):
            raise PermissionError("test lock")
        return replace(src, dst)

    monkeypatch.setattr(Path, "replace", fail_twice)
    with pytest.raises(RuntimeError, match="rollback incomplete"):
        bake_static.bake(_engine(), previous, hours=[0, 1], layout="pack", ident=True)
    assert (previous / ".nsim-previous/nsim_h1.bin").read_bytes() == before["nsim_h1.bin"]
    assert (previous / "nsim_h0.bin").read_bytes() == before["nsim_h0.bin"]
    assert (previous / "manifest.json").read_bytes() == before["manifest.json"]


def test_partial_bake_and_unrelated_manifest(previous):
    # A library caller can request a subset of hours. Keep other packs by default.
    before = _snapshot(previous)
    bake_static.bake(_engine(), previous, hours=[1], layout="pack", ident=True)
    assert (previous / "nsim_h0.bin").read_bytes() == before["nsim_h0.bin"]
    (previous / "manifest.json").write_bytes(b'{"format":"other"}')
    before = _snapshot(previous)
    with pytest.raises(ValueError, match="NSIM manifest"):
        bake_static.bake(_engine(), previous, hours=[1], layout="pack")
    assert _snapshot(previous) == before


def test_invalid_batch_rejected_before_writing(previous):
    before = _snapshot(previous)
    for options in (dict(hours=[]), dict(hours=[0, 24]), dict(hours=[1, 0]), dict(hours=[0, 0]),
                    dict(tick=float("nan")), dict(tick=0), dict(layout="other"), dict(day=-1),
                    dict(bbox=[0, 0, 1]), dict(bbox=[1, 0, 1, 2]), dict(bbox=[0, 0, float("inf"), 1])):
        with pytest.raises(ValueError):
            bake_static.bake(_engine(), previous, **options)
        assert _snapshot(previous) == before
