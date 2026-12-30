"""Reproduce a matched, offline sample of simulated stops. Print counts only."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from nationsim import engine, meeting_places, minds_bridge as mb, population, regions  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.plans import DAY  # noqa: E402
from nationsim.schedule import DaySchedule  # noqa: E402


def observe(p, r, schedule, evening=True, *, rollover=False, replace_all=False, follow=False):
    # Normal closed-form days. No fixed identities, jobs, partners, prior
    # ties or edits to individual stops. Include time alone after work.
    minutes = list(range(715, 817, 6))
    if evening:
        minutes.extend(range(1080, 1320, 6))
    days = range(21, 35) if rollover else range(84 if follow else 28)
    e = engine.Engine(p, Backend("numpy"), schedule=schedule, t_start=days.start * DAY + 714 * 60)
    hub = mb.MindsTileHub(e, e.clock, regions=r)
    bridge = mb.MindsBridge(hub, None, state_path="", shared=True)
    try:
        for day in days:
            if replace_all and day == 28:
                # Identical first week. At renewal, period two changes
                # both waves from the initial sample. The normal period
                # one changes only the second, to that same new wave.
                bridge._panel = mb._regulars(p, mb.IDLE_PROBE, 2)
                bridge._panel_period = 1
                bridge._observed.clear()
            for minute in minutes:
                e.advance_to(day * DAY + minute * 60)
                profiles = bridge._idle_profiles()
                if len(profiles) > 8:
                    raise AssertionError("idle profile budget exceeded")
                if profiles:
                    yield [int(e.now), list(profiles.values())]
                    # Local pipe. A failed consumer invalidates the entire run.
                    for i, profile in profiles.items():
                        bridge._acknowledge(i, profile)
    finally:
        bridge.net.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seeds", type=int, nargs="+", default=[3])
    parser.add_argument("--lunch-only", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--rollover", action="store_true",
                      help="compare panel renewal at lunch for a week on each side of day 28")
    mode.add_argument("--follow", action="store_true",
                      help="follow the neighbourhood for 84 days, including reunions after a conflict")
    args = parser.parse_args()
    r = regions.load_korea()
    for seed in args.seeds:
        # Same population, minds and hours in both arms. Only the placement
        # of existing stops and sampling of returning visitors change.
        arms = ("wholesale", "staggered") if args.rollover else ("rotating", "neighbourhood")
        if args.follow:
            arms = ("follow",)
        for arm in arms:
            p = population.build(r, 96_000 if args.rollover else 24_000, seed=seed)
            if arm != "rotating":
                p.meta["lunch_revision"], p.lunch = meeting_places.load()
            cmd = ["node", Path(__file__).with_name("summarize-neighborhood.mjs"), arm, str(seed)]
            with subprocess.Popen(cmd, stdin=subprocess.PIPE, text=True, encoding="utf8") as proc:
                for row in observe(p, r, DaySchedule.for_regions(r), evening=not (args.lunch_only or args.rollover),
                                   rollover=args.rollover, replace_all=arm == "wholesale", follow=args.follow):
                    proc.stdin.write(json.dumps(row, ensure_ascii=False) + "\n")
            if proc.returncode:
                raise SystemExit(proc.returncode)


if __name__ == "__main__":
    main()
