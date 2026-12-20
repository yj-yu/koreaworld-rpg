"""Shared readers and publication helpers for offline tables and static tiles."""
from __future__ import annotations

import io
import json
import os
import re
import shutil
import struct
import tempfile
import zipfile
import zlib
from contextlib import contextmanager
from pathlib import Path

import numpy as np


def inflate(path: Path) -> bytes:
    data = zlib.decompressobj(-15)
    try:
        buf = data.decompress(path.read_bytes())
    except zlib.error as exc:
        raise ValueError(f"{path}: invalid deflate stream") from exc
    if not data.eof or data.unused_data:
        raise ValueError(f"{path}: incomplete or trailing deflate data")
    return buf


def read_macro(path: Path, magic: int):
    """SKRB and SKRR have the same directory of 32 by 32 chunk offsets."""
    raw = inflate(path)
    tag = magic.to_bytes(4, "little")
    if len(raw) < 4104 or raw[:4] != tag:
        raise ValueError(f"{path}: expected {tag.decode('ascii')} tile")
    offsets = struct.unpack_from("<1025I", raw, 4)
    if (offsets[0] != 4104 or offsets[-1] != len(raw) or
            any(a > b or b & 1 for a, b in zip(offsets, offsets[1:]))):
        raise ValueError(f"{path}: invalid {tag.decode('ascii')} offsets")
    return raw, offsets


def tile_jobs(repo, coords, prefix, *, atlas_order=False):
    """Validate every listed tile before starting workers. Road indices follow atlas order."""
    if not isinstance(coords, list) or not coords or len(coords) % 2 or any(type(v) is not int for v in coords):
        raise ValueError(f"invalid {prefix}Tiles coordinate list in korea-atlas.json")
    pairs = list(zip(coords[::2], coords[1::2]))
    if len(set(pairs)) != len(pairs):
        raise ValueError(f"duplicate {prefix}Tiles coordinates in korea-atlas.json")
    if not atlas_order:
        pairs.sort()
    jobs = []
    for gx, gz in pairs:
        path = repo / f"public/korea/{prefix}_{gx}_{gz}.bin"
        if not path.is_file():
            raise FileNotFoundError(f"{path}: tile listed in korea-atlas.json is missing")
        jobs.append((path, gx, gz))
    return jobs


# Both NSIM layouts are flat. Only generated names can be retired on a full rebuild.
_OUTPUTS = {
    "pack": re.compile(r"nsim_h([0-9]|1[0-9]|2[0-3])\.bin"),
    "tile": re.compile(r"nsim_-?[0-9]+_-?[0-9]+_([0-9]|1[0-9]|2[0-3])\.bin"),
}


def _previous_manifest(out: Path):
    path = out / "manifest.json"
    if path.is_symlink():
        raise ValueError(f"{path}: refusing to replace a symlink")
    if not path.exists():
        return {}
    old = json.loads(path.read_bytes())
    if not isinstance(old, dict) or old.get("format") != "NSIM" or not isinstance(old.get("hours"), dict):
        raise ValueError(f"{path}: expected an NSIM manifest")
    return old


def _publish_tiles(out: Path, stage: Path, prune: bool) -> None:
    """Install completed files, then the manifest. On failure restore files in reverse order."""
    # Reserve the output during publication. Keep backups if recovery itself fails.
    backup = out / ".nsim-previous"
    backup.mkdir()
    changed, copies = [], []
    keep_backup = False
    try:
        old = _previous_manifest(out)
        pattern = _OUTPUTS.get(old.get("layout"))
        new = {p.name for p in stage.glob("nsim_*.bin")}
        stale = set()
        if prune and pattern is not None:
            for p in out.glob("nsim_*.bin"):
                match = pattern.fullmatch(p.name)
                if match and match[1] in old["hours"] and p.name not in new:
                    stale.add(p.name)
        for name in [*sorted(new), *sorted(stale), "manifest.json"]:
            target, saved = out / name, backup / name
            if target.is_symlink() or (target.exists() and not target.is_file()):
                raise ValueError(f"{target}: expected a regular output file")
            if target.exists():
                if name != "manifest.json":
                    with target.open("rb") as f:
                        magic = f.read(4)
                    if magic != (b"NSPK" if name.startswith("nsim_h") else b"NSIM"):
                        if name in stale:
                            continue
                        raise ValueError(f"{target}: refusing to overwrite unrelated data")
                copies.append(saved)
                try:
                    os.link(target, saved)
                except OSError:
                    shutil.copy2(target, saved)
            if name in stale:
                target.unlink()
            else:
                (stage / name).replace(target)
            changed.append(name)
    except BaseException:
        errors = []
        for name in reversed(changed):
            try:
                saved, target = backup / name, out / name
                if saved.exists():
                    saved.replace(target)
                else:
                    target.unlink(missing_ok=True)
            except OSError as exc:
                errors.append(exc)
        if errors:
            keep_backup = True
            raise RuntimeError(f"Tile rollback incomplete. Previous files retained at {backup}") from errors[0]
        raise
    finally:
        if not keep_backup:
            for saved in copies:
                saved.unlink(missing_ok=True)
            backup.rmdir()


@contextmanager
def staged_tiles(out: Path, *, prune=False):
    """Build into a private directory on the output volume before touching the previous bake."""
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".nsim-stage-", dir=out) as tmp:
        stage = Path(tmp)
        yield stage
        _publish_tiles(out, stage, prune)


def save_npz(path: Path, arrays: dict, meta: dict) -> None:
    """Write a reproducible archive and replace the last usable table only after close."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    arrays = dict(arrays)
    text = json.dumps(meta, ensure_ascii=False, sort_keys=True, allow_nan=False)
    arrays["meta"] = np.frombuffer(text.encode("utf8"), np.uint8)
    tmp = tempfile.NamedTemporaryFile(dir=path.parent, suffix=".npz", delete=False)
    staged = Path(tmp.name)
    try:
        with tmp, zipfile.ZipFile(tmp, "w") as archive:
            for name in sorted(arrays):
                buf = io.BytesIO()
                np.lib.format.write_array(buf, np.ascontiguousarray(arrays[name]), allow_pickle=False)
                info = zipfile.ZipInfo(name + ".npy", date_time=(1980, 1, 1, 0, 0, 0))
                info.create_system = 3  # Use the same UNIX attributes on all build hosts, including Windows.
                info.external_attr = 0o644 << 16
                archive.writestr(info, buf.getvalue(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        staged.replace(path)
    finally:
        staged.unlink(missing_ok=True)
