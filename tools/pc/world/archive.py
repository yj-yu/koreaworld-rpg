"""Build an independent, read-only game pack from the entire release build."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / "out/pc-world"
PREFIX = "KO-OP-Korea/"


def check(condition, message):
    if not condition:
        raise ValueError(message)


def entry(name, compressed=True, executable=False):
    info = ZipInfo(name, (2020, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.compress_type = ZIP_DEFLATED if compressed else ZIP_STORED
    info.external_attr = (0o100755 if executable else 0o100644) << 16
    return info


def files(source):
    for item in sorted(source.rglob("*")):
        name = item.relative_to(source).as_posix()
        check(not item.is_symlink(), "Unexpected symlink " + name)
        if not item.is_file():
            continue
        check(not any(p.startswith(".") and p != ".well-known" for p in item.relative_to(source).parts)
              and item.suffix not in {".key", ".pem", ".env"} and "\\" not in name,
              "Unexpected private file " + name)
        yield name, item


def pack(source, output):
    check((source / "index.html").is_file() and (source / "assets").is_dir()
          and (source / "chunks/manifest.json").is_file(), "Build the web client first")
    hashes = {}
    with ZipFile(output, "w") as game:
        for name, item in files(source):
            payload = item.read_bytes()
            hashes[name] = hashlib.sha256(payload).hexdigest()
            # Already compressed files and audio can be read directly by byte range.
            store = item.suffix in {".jpg", ".webp", ".mp3", ".ogg", ".mp4", ".png", ".woff2"}
            game.writestr(entry(name, not store), payload, compresslevel=None if store else 3)
    return hashes


def verify(source, game, hashes):
    expected = dict(files(source))
    with ZipFile(game) as archive:
        check(len(expected) == len(archive.namelist()) and set(expected) == set(hashes) == set(archive.namelist()),
              "Game file list does not match the build")
        for name, path in expected.items():
            raw = archive.read(name)
            check(raw == path.read_bytes() and hashlib.sha256(raw).hexdigest() == hashes[name],
                  "Content mismatch " + name)
    print(f"Verified all {len(expected):,} game files against the build")


def build(source, out):
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out) as work:
        data = Path(work) / "World.zip"
        hashes = pack(source, data)
        verify(source, data, hashes)
        record = {"schema": 1, "world": json.loads((ROOT / "world.json").read_bytes())["id"],
                  "source": "https://github.com/yj-yu/koreaworld-rpg/tree/" + revision, "files": hashes}
        manifest = Path(work) / "Contents.json"
        manifest.write_text(json.dumps(record, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        os.replace(data, out / data.name)
        os.replace(manifest, out / manifest.name)
    print("Built", (out / data.name).stat().st_size, "bytes")


def release(out):
    # The same pack is used by the local compatibility client on all three OSes.
    with tempfile.TemporaryDirectory(dir=out) as work:
        target = Path(work) / "KO-OP-Korea.zip"
        with ZipFile(target, "w") as archive:
            archive.write(out / "World.zip", PREFIX + "World.zip", compress_type=ZIP_STORED)
            for source in (out / "Contents.json", HERE / "play.py", HERE / "README.md",
                           ROOT / "LICENSE", ROOT / "LICENSE-DATA.md", ROOT / "NOTICE"):
                archive.writestr(entry(PREFIX + source.name), source.read_bytes())
            for name in ("docs/ASSETS.md", "docs/OPEN-SOURCE-CREDITS.md"):
                archive.writestr(entry(PREFIX + name), (ROOT / name).read_bytes())
            for name in ("Play.command", "play.sh"):
                archive.writestr(entry(PREFIX + name, executable=True),
                                 '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec python3 play.py --open\n')
            archive.writestr(entry(PREFIX + "Play.bat"),
                             '@echo off\r\ncd /d "%~dp0"\r\npy -3 play.py --open\r\nif errorlevel 1 pause\r\n')
        with ZipFile(target) as archive:
            check(archive.testzip() is None, "Damaged output archive")
        os.replace(target, out / target.name)
        print("Ready", out / target.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["build", "verify", "release"])
    parser.add_argument("--dist", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    if args.action == "build":
        build(args.dist, OUT)
    else:
        verify(args.dist, OUT / "World.zip", json.loads((OUT / "Contents.json").read_bytes())["files"])
        if args.action == "release":
            release(OUT)
