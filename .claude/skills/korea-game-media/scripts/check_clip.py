"""Check a local gameplay MP4 against its planned duration and delivery settings."""

import argparse
import json
import math
import re
import subprocess
import sys
from fractions import Fraction
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def inspect(source):
    # Decode both tracks. Container frame counts can survive lost or damaged frames.
    entries = ("stream=index,codec_type,codec_name,time_base,start_pts,duration_ts,sample_rate:"
               "frame=stream_index,pts,nb_samples,width,height,pix_fmt:format_tags=major_brand")
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", entries, "-of", "json", *source],
        capture_output=True, text=True, errors="replace")
    require(not result.returncode and not result.stderr.strip(),
            result.stderr.strip()[-600:] or "Cannot decode input")
    info = json.loads(result.stdout)
    brand = info["format"]["tags"]["major_brand"].strip()
    require(brand and brand != "qt", "Expected an MP4 export")
    return info["streams"], info["frames"]


def measure_audio(source):
    result = subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-xerror", *source,
         "-map", "0:a:0", "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-"],
        capture_output=True, text=True, errors="replace")
    require(not result.returncode, result.stderr[-600:])
    report = result.stderr.rpartition("Summary:")[2]
    loudness = re.search(r"^\s*I:\s*(\S+) LUFS", report, re.M)
    peak = re.search(r"^\s*Peak:\s*(\S+) dBFS", report, re.M)
    require(loudness and peak, "Missing EBU R128 metrics")
    level, true_peak = float(loudness[1]), float(peak[1])
    require(math.isfinite(level) and level > -60, f"Silent or too quiet ({level} LUFS)")
    require(math.isfinite(true_peak) and true_peak <= -1, f"Insufficient headroom ({true_peak} dBTP)")
    return f"{level} LUFS, {true_peak} dBTP"


def check(args):
    path = args.path.resolve()
    require(path.is_file() and path.suffix.lower() == ".mp4", "Provide a local MP4 file")
    fps = args.fps
    count = round(fps * args.seconds)
    require(fps > 0 and count > 0, "Expected positive fps and at least one frame")
    duration = count / fps
    source = ["-protocol_whitelist", "file", "-f", "mov", "-enable_drefs", "0", "-i", str(path)]
    streams, frames = inspect(source)
    video = [s for s in streams if s["codec_type"] == "video"]
    audio = [s for s in streams if s["codec_type"] == "audio"]
    require(len(video) == 1 and video[0]["codec_name"] == "h264", "Expected one H.264 track")
    require(len(audio) == (0 if args.silent else 1),
            "Remove the audio track for --silent" if args.silent else "Expected one audio track")
    v = video[0]
    tick = Fraction(v["time_base"])
    images = [f for f in frames if f["stream_index"] == v["index"]]
    require(len(images) == count, f"Decoded {len(images)} frames, expected {count}")
    width, height = images[0]["width"], images[0]["height"]
    size = f"{width}x{height}"
    require(width > 0 and height > 0 and not (width % 2 or height % 2), f"Invalid size {size}")
    require(not args.size or size == args.size, f"Decoded {size}, expected {args.size}")
    require(0 < tick <= 1 / fps and v["start_pts"] == 0, "Invalid video time base or start")
    for i, frame in enumerate(images):
        require((frame["width"], frame["height"], frame["pix_fmt"]) == (width, height, "yuv420p"),
                f"Frame {i} must be {size} yuv420p")
        require(abs(frame["pts"] * tick - i / fps) <= tick / 2, f"Frame {i} is off cadence")
    require(abs(v["duration_ts"] * tick - duration) <= tick, "Wrong picture duration")

    sound = "silent export"
    if audio:
        a = audio[0]
        require(a["codec_name"] == "aac" and a["start_pts"] == 0, "Expected AAC starting at zero")
        hz, step = int(a["sample_rate"]), Fraction(a["time_base"])
        require(hz > 0 and 0 < step <= Fraction(1, hz), "Invalid audio clock")
        samples = 0
        for frame in frames:
            if frame["stream_index"] == a["index"]:
                require(abs(frame["pts"] * step * hz - samples) <= 1,
                        f"Audio discontinuity at sample {samples}")
                samples += frame["nb_samples"]
        # A decoder can retain up to one padded AAC block at the end.
        require(samples and abs(a["duration_ts"] * step - duration) <= 1 / fps
                and abs(samples - duration * hz) <= hz / fps + 1024, "Audio and picture lengths differ")
        sound = measure_audio(source)
    return f"{size}, {count} frames at {fps} fps, {float(duration):.3f} s, {sound}"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path)
    parser.add_argument("--fps", type=Fraction, required=True, help="Frame rate, e.g. 30 or 30000/1001")
    parser.add_argument("--seconds", type=Fraction, required=True, help="Cut length rounded to frames")
    parser.add_argument("--size", help="Expected decoded pixels, e.g. 1080x1920")
    parser.add_argument("--silent", action="store_true", help="Require video without audio")
    try:
        print("PASS", check(parser.parse_args()))
    except (OSError, ValueError, KeyError, TypeError, ZeroDivisionError) as error:
        sys.exit(f"FAIL {error}")
