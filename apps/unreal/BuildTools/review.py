"""Check the original game frames from a single UE review run, offline."""
from __future__ import annotations

import hashlib
import struct
import zlib
from pathlib import Path

VIEWS = ("city", "river", "lamp", "entrance", "night", "lab")


def image_info(file: Path):
    # The game requests ordinary SDR captures. No Pillow, cloud upload or
    # screenshot outside the game window is needed, even on a fresh machine.
    def require(ok):
        if not ok:
            raise ValueError("Invalid or empty game screenshot: " + file.name)

    require(0 < file.stat().st_size < 192 * 1024**2)
    png = file.read_bytes()
    require(png.startswith(b"\x89PNG\r\n\x1a\n"))
    data = bytearray()
    pos = 8
    w = h = stride = 0
    while pos < len(png):
        n, tag = struct.unpack_from(">I4s", png, pos)
        end = pos + 8 + n
        require(end + 4 <= len(png))
        require(zlib.crc32(png[pos+4:end]) == struct.unpack_from(">I", png, end)[0])
        if tag == b"IHDR":
            require(pos == 8 and n == 13)
            w, h, b, colour, method, mode, interlace = struct.unpack_from(">IIBBBBB", png, pos + 8)
            require(640 <= w <= 8192 and 360 <= h <= 8192 and w*h <= 33554432 and
                    b == 8 and colour in (2, 6) and method == mode == interlace == 0)
            stride = 1 + (3 if colour == 2 else 4)*w
        elif tag == b"IDAT":
            require(stride and n >= 0)
            data.extend(png[pos+8:end])
        elif tag == b"IEND":
            require(n == 0 and end+4 == len(png))
            break
        pos = end + 4
    else:
        require(False)
    decoder = zlib.decompressobj()
    raw = decoder.decompress(data, h*stride+1)
    require(decoder.eof and not decoder.unused_data and len(raw) == h*stride)
    require(all(f <= 4 for f in raw[::stride]))
    # Reject uniform scanline payloads. The pixels under the overlay still
    # require visual review for lighting, font fallback and material errors.
    sample = [raw[y*stride+1:(y+1)*stride] for y in range(0, h, max(1, h//100))]
    require(len(set(sample)) > 8 and len(set(b"".join(sample))) > 16)
    return {"width": w, "height": h, "sha256": hashlib.sha256(png).hexdigest(),
            "scanlines": hashlib.sha256(raw).hexdigest()}


def check_capture(directory: Path):
    frames = {view: image_info(directory / (view + ".png")) for view in VIEWS}
    if len({(row["width"], row["height"]) for row in frames.values()}) != 1:
        raise ValueError("Window size changed during capture")
    if len({row["scanlines"] for row in frames.values()}) != len(VIEWS):
        raise ValueError("Two game views returned identical frames")
    return frames
