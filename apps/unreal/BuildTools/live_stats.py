"""Summarize a local UE CSV Profiler capture of a live KO-OP session."""
from __future__ import annotations

import argparse
import csv
import gzip
import json
import math
from pathlib import Path

from prepare import PROJECT, ensure, metrics

INTERVAL = "KOOP/PlayIntervalMs"
PEAKS = ("ResidentTiles", "StreetHeads", "StreetShadows", "LitVehicles", "TrafficShadows")
TOTALS = ("FrameBytesRead", "SkippedFrames", "ReadAhead", "ActorBatchWrites", "ActorBatchReuses")


def summarize(path: Path):
    # UE can append columns during capture and put the complete header at
    # the end. Stream it twice so unrelated engine counters stay off heap.
    opener = gzip.open if path.suffix.lower() == ".gz" else open
    with opener(path, "rt", encoding="utf-8-sig", newline="") as stream:
        columns = {}
        for row in csv.reader(stream):
            if INTERVAL in row:
                columns = {name: i for i, name in enumerate(row) if name.startswith("KOOP/")}
                ensure(len(columns) == sum(name.startswith("KOOP/") for name in row), "Duplicate KOOP column")
        ensure(INTERVAL in columns, "No live KO-OP play intervals in this capture")
        stream.seek(0)
        times, stale = [], 0
        scales, gpu, changes, previous = {}, [], 0, 0
        totals = {key: 0 for key in TOTALS if "KOOP/" + key in columns}
        peaks = {key: 0 for key in PEAKS if "KOOP/" + key in columns}
        for row in csv.reader(stream):
            if not row or INTERVAL in row or row[0].startswith("["):
                continue

            def value(name):
                index = columns[name]
                if index >= len(row) or not row[index].strip():
                    return 0.
                number = float(row[index])
                ensure(math.isfinite(number) and number >= 0, "Invalid sample for " + name)
                return number

            interval = value(INTERVAL)
            if not interval:  # Missing initial column or a foreground transition
                previous = 0
                continue
            times.append(interval)
            late = "KOOP/SourceAgeMs" in columns and value("KOOP/SourceAgeMs") > 500
            if late:
                stale += 1
            if "KOOP/PrimaryPercent" in columns:
                percent = 0. if late else value("KOOP/PrimaryPercent")
                ensure(percent.is_integer() and percent <= 100, "Invalid primary resolution percentage")
                if percent:
                    key = str(int(percent))
                    scales[key] = scales.get(key, 0) + 1
                    changes += int(previous > 0 and previous != percent)
                    if "KOOP/RenderGpuMs" in columns:
                        sample = value("KOOP/RenderGpuMs")
                        ensure(sample < 250., "Invalid GPU timer")
                        if sample:
                            gpu.append(sample)
                previous = percent
            for name in peaks:
                peaks[name] = max(peaks[name], int(value("KOOP/" + name)))
            for name in totals:
                totals[name] += int(value("KOOP/" + name))

    ensure(times, "Capture focused live play in the Unreal window first")
    result = {"foreground": metrics(times), "totals": totals, "peaks": peaks}
    if "KOOP/SourceAgeMs" in columns:
        result["sourceOlderThan500ms"] = stale
    if scales:
        play = {"framesByPrimaryPercent": scales, "changes": changes, "gpuSamples": len(gpu)}
        if gpu:
            # GPU work can overlap CPU work. Never present 1000 / GPU ms as delivered fps.
            stats = metrics(gpu)
            play.update(gpuP50ms=stats["p50ms"], gpuP95ms=stats["p95ms"],
                        gpuOverBudget=sum(t > 1000/60 for t in gpu))
        result["realtime"] = play
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("capture", nargs="?", type=Path, help="Defaults to the latest CSV in Saved/Profiling/CSV")
    args = parser.parse_args()
    try:
        path = args.capture
        if path is None:
            root = PROJECT / "Saved/Profiling/CSV"
            path = max((p for p in root.glob("*.csv*") if p.name.endswith((".csv", ".csv.gz")) and p.is_file()),
                       key=lambda p: p.stat().st_mtime_ns, default=None)
            ensure(path, "No CSV capture found in Saved/Profiling/CSV")
        print(json.dumps(summarize(path), indent=2))
    except (OSError, EOFError, ValueError, csv.Error) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
