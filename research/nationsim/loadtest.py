"""Local load test: engine server + relay + many simulated clients, all on 127.0.0.1.

    python research/nationsim/loadtest.py --clients 2000 --procs 4 --seconds 30 --agents 1000000 [--mode relay]

Starts run_server.py (numpy backend by default) and, in relay mode, relay.py as subprocesses, asks the engine for
its most occupied tiles, then starts --procs client processes holding --clients WebSocket connections in total.
Each connection subscribes to the 3x3 tiles around one of the hot tiles (players cluster where people are). It
samples CPU and RSS of the server and relay from /proc every second and prints one JSON summary:
engine side messages and bytes (what the engine had to send), relay deliveries, delivery latency (receive wall
time minus the UTC time of the snapshot's game time), CPU percent of one core, peak RSS. Only the PIDs started
here are ever signalled. Mode "direct" connects the clients to the engine server instead (baseline).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import random
import signal
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
if __package__ in (None, ""):
    sys.path.insert(0, str(HERE.parent))

CLK_TCK = os.sysconf("SC_CLK_TCK") if hasattr(os, "sysconf") else 100


def children(pid: int) -> tuple[int, ...]:
    """Child pids of a process (the server's route workers, run_server --path-workers), from /proc."""
    out = []
    try:
        for t in os.listdir(f"/proc/{pid}/task"):
            with open(f"/proc/{pid}/task/{t}/children") as f:
                out += [int(v) for v in f.read().split()]
    except OSError:
        pass
    return tuple(sorted(set(out)))


def proc_sample(pid) -> tuple[float, int, int]:
    """(cpu seconds user+system, rss kB, peak rss kB) of a pid from /proc; a tuple of pids: the sums."""
    if isinstance(pid, tuple):
        v = [proc_sample(p) for p in pid]
        return sum(x[0] for x in v), sum(x[1] for x in v), sum(x[2] for x in v)
    with open(f"/proc/{pid}/stat") as f:
        parts = f.read().rsplit(")", 1)[1].split()
    cpu = (int(parts[11]) + int(parts[12])) / CLK_TCK
    rss = hwm = 0
    with open(f"/proc/{pid}/status") as f:
        for line in f:
            if line.startswith("VmRSS:"):
                rss = int(line.split()[1])
            elif line.startswith("VmHWM:"):
                hwm = int(line.split()[1])
    return cpu, rss, hwm


def start(args: list[str], word: str, timeout: float = 180.0):
    p = subprocess.Popen([sys.executable, *args], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                         env=dict(os.environ, PYTHONUNBUFFERED="1"), start_new_session=True)
    t0 = time.time()
    while time.time() - t0 < timeout:
        line = p.stdout.readline()
        if not line and p.poll() is not None:
            break
        if word in line:
            return p, int(line.split("ws://", 1)[1].split()[0].rsplit(":", 1)[1])
    stop(p)
    raise RuntimeError(f"{args[0]} did not start")


def stop(p, timeout: float = 15.0) -> int | None:
    if p is None or p.poll() is not None:
        return None if p is None else p.returncode
    p.send_signal(signal.SIGTERM)
    try:
        return p.wait(timeout)
    except subprocess.TimeoutExpired:
        p.kill()
        return p.wait(5)


# ------------------------------------------------------------------------------------------------- client
async def client_main(port: int, centers: list[str], n: int, seconds: float, seed: int, ramp_s: float,
                      origin_utc_ms: int = 0) -> dict:
    import websockets
    from nationsim import tiles
    from nationsim.clock import WorldClock
    clock = WorldClock(origin_utc_ms=origin_utc_ms)
    rng = random.Random(seed)
    res = {"conns": n, "connected": 0, "connect_errors": 0, "drops": 0, "decoded": 0, "first": 0, "bytes": 0, "lat": []}

    async def one(i: int):
        await asyncio.sleep(ramp_s * i / max(n, 1))
        tx, tz = tiles.parse_key(rng.choice(centers))
        keys = [tiles.tile_key(*k) for k in tiles.neighborhood(tx, tz)]
        seen = set()
        try:
            async with websockets.connect(f"ws://127.0.0.1:{port}", max_size=1 << 22, open_timeout=30) as ws:
                res["connected"] += 1
                await ws.send(json.dumps({"sub": keys}))
                t_end = t_stop
                while True:
                    left = t_end - time.time()
                    if left <= 0:
                        return
                    try:
                        m = await asyncio.wait_for(ws.recv(), left)
                    except asyncio.TimeoutError:
                        return
                    if isinstance(m, str):
                        continue
                    h = tiles.HEADER.unpack_from(m, 0)
                    res["decoded"] += 1
                    res["bytes"] += len(m)
                    if (h[4], h[5]) not in seen:   # first frame of a tile may be the relay's cached copy
                        seen.add((h[4], h[5]))
                        res["first"] += 1
                    elif len(res["lat"]) < 200000:
                        res["lat"].append(time.time() * 1000.0 - clock.utc_ms(h[6] / 1000.0))
        except websockets.ConnectionClosed:
            res["drops"] += 1
        except Exception:
            res["connect_errors"] += 1

    t_stop = time.time() + ramp_s + seconds
    await asyncio.gather(*[one(i) for i in range(n)])
    return res


def run_client(a):
    from nationsim.fanout import raise_nofile
    raise_nofile()
    res = asyncio.run(client_main(a.port, a.centers.split(","), a.n, a.seconds, a.seed, a.ramp, a.origin))
    print(json.dumps(res), flush=True)


# ------------------------------------------------------------------------------------------------- driver
async def ask(port: int, req: dict, key: str):
    import websockets
    async with websockets.connect(f"ws://127.0.0.1:{port}", max_size=1 << 22) as ws:
        await ws.send(json.dumps(req))
        while True:
            m = await asyncio.wait_for(ws.recv(), 20)
            if isinstance(m, str) and key in m[:12]:
                return json.loads(m)[key]


def pct(v: list[float], q: float):
    return round(v[min(len(v) - 1, int(len(v) * q))], 1) if v else None


def drive(a) -> dict:
    srv = rel = None
    clients = []
    origin = 0
    if a.origin_utc_ms:   # explicit clock origin (game day 0 00:00 in UTC ms) wins over --game-hour
        origin = a.origin_utc_ms
    elif a.game_hour >= 0:  # start at that hour of a Wednesday (game day 2), so runs are comparable
        from nationsim.clock import WorldClock
        target_s = 2 * 86400 + a.game_hour * 3600 + 60.0   # the engine build takes a little real time
        origin = int(time.time() * 1000 - target_s * WorldClock().real_ms_per_game_second)
    try:
        srv_args = [str(HERE / "run_server.py"), "--agents", str(a.agents), "--seed", "2026", "--backend",
                    a.backend, "--rate", str(a.rate), "--port", "0", "--max-clients", str(a.clients + 100),
                    "--origin-utc-ms", str(origin)]
        if a.device:
            srv_args += ["--device", a.device]
        if a.calib != "none":
            srv_args += ["--calib", a.calib]
        if a.paths:
            srv_args += ["--paths"]
            if a.path_workers:
                srv_args += ["--path-workers", str(a.path_workers)]
        if a.travel != "line":
            srv_args += ["--travel", a.travel]
        if a.no_ident:
            srv_args += ["--no-ident"]
        if a.max_records:
            srv_args += ["--max-records", str(a.max_records)]
        srv, sport = start(srv_args, "nationsim listening")
        port = sport
        if a.mode == "relay":
            rel, port = start([str(HERE / "relay.py"), "--upstream", f"ws://127.0.0.1:{sport}", "--port", "0"],
                              "relay listening")
        hot = []
        for _ in range(40):
            hot = asyncio.run(ask(sport, {"hot": a.hot}, "hot"))
            if hot:
                break
            time.sleep(0.5)
        centers = ",".join(k for k, _ in hot)
        per = [a.clients // a.procs + (1 if i < a.clients % a.procs else 0) for i in range(a.procs)]
        e0 = asyncio.run(ask(sport, {"stats": 1}, "stats"))
        pids = {"server": srv.pid, **({"relay": rel.pid} if rel else {})}
        kids = children(srv.pid)
        if kids:
            pids["workers"] = kids             # route worker processes of the server (summed)
        base = {k: proc_sample(p) for k, p in pids.items()}
        t0 = time.time()
        for i, n in enumerate(per):
            clients.append(subprocess.Popen(
                [sys.executable, str(HERE / "loadtest.py"), "client", "--port", str(port), f"--centers={centers}",
                 "--n", str(n), "--seconds", str(a.seconds), "--seed", str(i), "--ramp", str(a.ramp),
                 "--origin", str(origin)],
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True))
        peak = {k: 0 for k in pids}
        cpu_series = {k: [] for k in pids}
        last = dict(base)
        mid = None
        mid_stats = None
        while any(c.poll() is None for c in clients) and time.time() - t0 < a.ramp + a.seconds + 60:
            time.sleep(1.0)
            for k, p in pids.items():
                s = proc_sample(p)
                cpu_series[k].append((s[0] - last[k][0]) / 1.0 * 100.0)
                last[k] = s
                peak[k] = max(peak[k], s[1])
            if mid is None and time.time() - t0 > a.ramp + 2:
                mid = ({k: proc_sample(p) for k, p in pids.items()}, time.time())
            if mid_stats is None and time.time() - t0 > a.ramp + a.seconds / 2:
                mid_stats = asyncio.run(ask(sport, {"stats": 1}, "stats"))
                mid_relay = asyncio.run(ask(port, {"stats": 1}, "stats")) if rel else None
            if mid is not None and mid_stats is not None and len(mid) == 2 and time.time() - t0 > a.ramp + a.seconds:
                mid = (mid[0], mid[1], {k: proc_sample(p) for k, p in pids.items()}, time.time())
        outs = []
        for c in clients:
            try:
                o, _ = c.communicate(timeout=60)
                outs.append(json.loads(o.strip().splitlines()[-1]))
            except Exception as e:
                outs.append({"error": str(e)})
        t_end = time.time()
        end = {k: proc_sample(p) for k, p in pids.items()}
        e1 = asyncio.run(ask(sport, {"stats": 1}, "stats"))
        r1 = asyncio.run(ask(port, {"stats": 1}, "stats")) if rel else None
        lat = sorted(x for o in outs for x in o.get("lat", []))
        if mid is not None and len(mid) == 2:
            mid = (mid[0], mid[1], end, t_end)
        steady_s = mid[3] - mid[1] if mid else 1.0
        tot = lambda key: sum(o.get(key, 0) for o in outs)  # noqa: E731
        summary = {
            "mode": a.mode, "agents": a.agents, "backend": a.backend, "clients": a.clients, "procs": a.procs,
            "seconds": a.seconds, "rate": a.rate, "game_hour_start": None if a.origin_utc_ms else a.game_hour,
            "game_clock_start": "%02d:%02d" % divmod(int(e0.get("game_s", 0) % 86400) // 60, 60), "hot_centers": len(hot),
            "connected": tot("connected"), "connect_errors": tot("connect_errors"), "drops": tot("drops"),
            "client_msgs": tot("decoded"), "client_mbytes": round(tot("bytes") / 1e6, 2),
            "client_msgs_per_s": round(tot("decoded") / (a.ramp + a.seconds), 1),
            "client_mb_per_s": round(tot("bytes") / 1e6 / (a.ramp + a.seconds), 2),
            "calib": a.calib, "paths": a.paths, "travel": a.travel, "ident": not a.no_ident, "origin_utc_ms": origin,
            "max_records": a.max_records or None,
            "lat_note": "after the first frame per tile", "lat_ms_p50": pct(lat, 0.5), "lat_ms_p90": pct(lat, 0.9), "lat_ms_p99": pct(lat, 0.99),
            "lat_ms_max": round(lat[-1], 1) if lat else None,
            "engine_msgs": e1["delivered"] - e0["delivered"],
            "engine_mbytes": round((e1["delivered_bytes"] - e0["delivered_bytes"]) / 1e6, 2),
            "engine_mb_per_s": round((e1["delivered_bytes"] - e0["delivered_bytes"]) / 1e6 / (a.ramp + a.seconds), 2),
            "engine_tick_ms_p99": e1.get("tick_ms_p99"),
            "engine_tiles_subscribed_mid": mid_stats["tiles"] if mid_stats else None,
            "engine_clients_mid": mid_stats["clients"] if mid_stats else None,
            "first_frames": tot("first"), "engine_tick_ms_p50": e1["tick_ms_p50"],
            "engine_tick_ms_max": e1["tick_ms_max"], "engine_loop_lag_ms_max": e1["loop_lag_ms_max"],
            "engine_sim_errors": e1["sim_errors"], "engine_slow_closed": e1["slow_closed"],
        }
        for k in pids:
            cs = (mid[2][k][0] - mid[0][k][0]) / steady_s * 100.0 if mid else None
            summary[f"{k}_cpu_pct_steady"] = round(cs, 1) if cs is not None else None
            summary[f"{k}_cpu_pct_peak_1s"] = round(max(cpu_series[k]), 1) if cpu_series[k] else None
            summary[f"{k}_rss_mb_peak"] = round(max(peak[k], end[k][2]) / 1024, 1)
        if r1:
            summary.update(relay_upstream_msgs=r1["upstream_msgs"], relay_delivered=r1["delivered"],
                           relay_coalesced=r1["coalesced"], relay_slow_closed=r1["slow_closed"],
                           relay_upstream_tiles_mid=mid_relay["upstream_tiles"] if mid_stats else None, relay_upstream_sub_msgs=r1["upstream_sub_msgs"])
        return summary
    finally:
        for c in clients:
            stop(c, 5)
        rc_rel = stop(rel)
        rc_srv = stop(srv)
        print(json.dumps({"server_exit": rc_srv, "relay_exit": rc_rel}), file=sys.stderr, flush=True)


def main(argv=None):
    if (argv or sys.argv[1:])[:1] == ["client"]:
        ap = argparse.ArgumentParser()
        ap.add_argument("cmd")
        ap.add_argument("--port", type=int)
        ap.add_argument("--centers")
        ap.add_argument("--n", type=int)
        ap.add_argument("--seconds", type=float)
        ap.add_argument("--seed", type=int, default=0)
        ap.add_argument("--ramp", type=float, default=5.0)
        ap.add_argument("--origin", type=int, default=0)
        return run_client(ap.parse_args(argv))
    ap = argparse.ArgumentParser(description="NationSim relay load test (localhost)")
    ap.add_argument("--clients", type=int, default=1000)
    ap.add_argument("--procs", type=int, default=4)
    ap.add_argument("--seconds", type=float, default=30.0)
    ap.add_argument("--ramp", type=float, default=5.0)
    ap.add_argument("--agents", type=int, default=1_000_000)
    ap.add_argument("--backend", default="numpy")
    ap.add_argument("--device", default=None)
    ap.add_argument("--rate", type=float, default=0.5)
    ap.add_argument("--hot", type=int, default=32, help="number of hot tiles players gather around")
    ap.add_argument("--mode", choices=("relay", "direct"), default="relay")
    ap.add_argument("--game-hour", type=float, default=12.0,
                    help="game hour at the start (Wednesday; clock origin shifted); -1 = shared world clock")
    ap.add_argument("--origin-utc-ms", type=int, default=0,
                    help="world clock origin passed to the server and clients (overrides --game-hour); 0 = use --game-hour")
    ap.add_argument("--calib", choices=("none", "kosis"), default="none", help="server population calibration")
    ap.add_argument("--paths", action="store_true", help="server path block (waypoints along roads)")
    ap.add_argument("--path-workers", type=int, default=0, help="server route worker processes (with --paths)")
    ap.add_argument("--travel", choices=("line", "table"), default="line", help="server trip durations")
    ap.add_argument("--no-ident", action="store_true", help="server without the identity block")
    ap.add_argument("--max-records", type=int, default=0, help="server records per tile cap (0: server default)")
    ap.add_argument("--out", default="")
    a = ap.parse_args(argv)
    s = drive(a)
    print(json.dumps(s, indent=1), flush=True)
    if a.out:
        Path(a.out).write_text(json.dumps(s, indent=1))


if __name__ == "__main__":
    main()
