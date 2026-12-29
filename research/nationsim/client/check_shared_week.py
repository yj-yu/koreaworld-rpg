"""Optional real-process rehearsal, Linux / WSL, Node 22, NumPy and websockets >= 15.

From the repository root: python3 research/nationsim/client/check_shared_week.py
Starts only owned loopback processes and deletes only its temporary world.
"""
from contextlib import closing, contextmanager, ExitStack
import json
import os
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.request

from websockets.sync.client import connect

REPO = Path(__file__).resolve().parents[3]
WEEK = 7 * 96
ORIGIN = "http://127.0.0.1:4173"
ARGS = [
    "bash", "scripts/run-rtx5080-server.sh", "--shared-world", "--shared-origin", ORIGIN,
    "--backend", "numpy", "--device", "cpu", "--calib", "none", "--detail", "none",
    "--agents", "24000", "--travel", "line", "--no-paths", "--shared-hour-s", "1",
    "--minds-every", "0.3", "--macro-every", "1", "--social-every", "1",
    "--tick", "0.12", "--idle-tick", "0.2",
]


def ports():
    with ExitStack() as stack:
        result = {}
        for name in ("NSIM_PORT", "MINDS_PORT", "MACRO_PORT"):
            sock = stack.enter_context(socket.socket())
            sock.bind(("127.0.0.1", 0))
            result[name] = str(sock.getsockname()[1])
        return result


def read(port, path):
    with urllib.request.urlopen("http://127.0.0.1:" + port + path, timeout=10) as response:
        return json.load(response)


@contextmanager
def launch(env, *, economy):
    root = Path(env["NSIM_STATE_DIR"])
    with (root / "stack.log").open("ab") as log:
        child = subprocess.Popen(ARGS, env={**env, "ENABLE_MACRO": str(int(economy))},
                                 cwd=REPO, stdout=log, stderr=subprocess.STDOUT)
        try:
            end = time.monotonic() + 90
            while child.poll() is None and time.monotonic() < end:
                try:
                    world = read(env["NSIM_PORT"], "/api/world")
                except OSError:
                    time.sleep(.2)
                    continue
                yield world
                return
            raise RuntimeError("shared world failed to start")
        finally:
            if child.poll() is None:
                child.terminate()
            child.wait(timeout=45)
            if child.returncode not in (0, 143):
                raise RuntimeError(f"unexpected launcher exit {child.returncode}")


def mutual_ties(root):
    """Count actual reciprocal relationships after clean shutdown, without logging people or positions."""
    data = (root / "minds-cold.jsonl").read_text(encoding="utf-8")
    assert all(f'"{field}"' not in data for field in ("stopX", "stopZ", "stopStart", "stopEnd", "seenAt"))
    people = dict(json.loads(row) for row in data.splitlines() if row)
    return {(a, b) for a, person in people.items() for b, value in person.get("ties", {}).items()
            if a < b and value > 0 and people.get(b, {}).get("ties", {}).get(a, 0) > 0}


def exercise(root):
    env = {**os.environ, **ports(), "NSIM_STATE_DIR": str(root), "NSIM_PROFILE": "rtx5080-dev",
           "NSIM_HOST": "127.0.0.1", "PYTHON_BIN": sys.executable, "NSIM_TOKEN": "",
           "LLM_ENDPOINT": "", "ENABLE_MINDS": "1", "NO_PROXY": "127.0.0.1"}
    with launch(env, economy=False) as start:
        identity = start["community"]["instance"]
        print("World started, macro service offline. First slot", start["community"]["rev"], flush=True)
        other = subprocess.run(ARGS, cwd=REPO, env=env, capture_output=True, timeout=15)
        assert other.returncode == 2 and b"Cannot lock" in other.stderr
        with connect("ws://127.0.0.1:" + env["NSIM_PORT"] + "/ws", origin=ORIGIN,
                     proxy=None, open_timeout=20) as ws:
            initial = json.loads(ws.recv(timeout=20))["communityState"]
            assert initial["instance"] == identity
            ws.send(json.dumps({"sub": [f"{x}_{z}" for x in range(-1, 2) for z in range(-1, 2)]}))
            for i in range(3):
                events = [{"base": initial["rev"], "id": f"{8*i+j:032x}", "area": "서울", "kind": "walk"}
                          for j in range(8)]
                ws.send(json.dumps({"rid": i+1, "community": {"v": 1, "instance": identity, "events": events}}))
            ids, day, subscribed = set(), -1, True
            end = time.monotonic() + 310
            while time.monotonic() < end:
                raw = ws.recv(timeout=25)
                if isinstance(raw, bytes):
                    continue
                message = json.loads(raw)
                ids.update(message.get("community", {}).get("ack", []))
                if subscribed and len(ids) == 24:
                    # Leave the socket open to observe the clock, but release all tiles.
                    ws.send(json.dumps({"sub": []}))
                    subscribed = False
                slot = message.get("communityState", {}).get("rev", -1)
                if slot // 96 > day:
                    day = slot // 96
                    print("Day", day, "slot", slot, "receipts", len(ids), flush=True)
                if slot >= WEEK + 2:
                    break
            assert slot >= WEEK + 2 and len(ids) == 24
            observed = read(env["NSIM_PORT"], "/api/world")
            assert observed["minds_connected"] and not observed["macro_connected"]
            assert "_closed_weeks" not in observed
            minds = read(env["NSIM_PORT"], "/api/stats")["minds"]
            assert minds["minds_idle_samples"] > 0
            print("Unsubscribed samples", minds["minds_idle_samples"],
                  "candidate pairs", minds["minds_idle_candidate_pairs"], flush=True)
            community = read(env["MINDS_PORT"], "/healthz")["encountersByLayer"]["community"]
            print("Modelled community encounters", community, flush=True)
    first = mutual_ties(root)
    print("Distinct reciprocal ties after week one", len(first), flush=True)
    retained = set(first)
    with closing(sqlite3.connect(root / "community.sqlite3")) as db:
        played, = db.execute("SELECT played FROM world").fetchone()
        assert db.execute("SELECT COUNT(*) FROM receipts").fetchone()[0] == 24
        sealed = json.loads(db.execute("SELECT summary FROM weeks WHERE slot=?", (WEEK,)).fetchone()[0])
        assert 0 < sealed["samples"] <= WEEK
        print("Closed first week with", sealed["samples"], "observed samples", flush=True)

    for restart in (1, 2):
        with launch(env, economy=True) as state:
            assert state["community"]["instance"] == identity
            if restart == 1:
                # Only actual time spent serving since the restart can advance the clock.
                assert 0 <= state["clock"]["game_s"] - played < 4 * 3600
            end = time.monotonic() + 40
            while time.monotonic() < end:
                macro = read(env["MACRO_PORT"], "/state")
                if macro.get("served", {}).get("rev", -1) >= state["community"]["rev"]:
                    break
                time.sleep(.25)
            assert macro["served"]["instance"] == identity and macro["week"] == 1
            assert macro["served"]["rev"] >= state["community"]["rev"]
            print("Restart", restart, "week", macro["week"], "slot", macro["served"]["rev"], flush=True)
            if restart == 2:
                # The next 18:00 cutoff seals the latest completed week for day 9.
                jobs = {r["short"]: r["jobsChangePct"] for r in macro["nation"]["sido"]}
                end = time.monotonic() + 40
                while read(env["NSIM_PORT"], "/api/world")["community"]["rev"] < WEEK + 72:
                    if time.monotonic() >= end:
                        raise RuntimeError("population clock did not reach the cutoff")
                    time.sleep(.5)
        retained.intersection_update(mutual_ties(root))
        print("Reciprocal ties retained", len(retained), "of", len(first), "after restart", restart, flush=True)
    with closing(sqlite3.connect(root / "community.sqlite3")) as db:
        row = db.execute("SELECT jobs FROM outlook WHERE day = 9").fetchone()
        assert row and json.loads(row[0]) == jobs and len(jobs) == 17
        print("Day 9 employment inputs matched", len(jobs), "regions, Seoul", jobs["서울"], flush=True)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="koop-test-week-") as tmp:
        exercise(Path(tmp))
