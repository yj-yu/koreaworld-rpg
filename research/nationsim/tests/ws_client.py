"""Test and load test client (separate process). Prints one JSON line with what it received.

    python ws_client.py --port P --seconds 10 [--busiest 9] [--conns 1] [--upstream-port Q] [--tiles a_b,c_d]

Each connection subscribes to the same tiles (the busiest ones reported by the engine server's {"hot": n}, asked
on --upstream-port or --port), decodes every binary frame and checks it is one of its tiles. Latency is the
receive wall time minus the UTC time of the snapshot's game time (world clock), so it includes the engine tick,
the relay and the socket. At the end {"stats": 1} is asked on --port (and on --upstream-port).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

import websockets  # noqa: E402

from nationsim import tiles  # noqa: E402
from nationsim.clock import WorldClock  # noqa: E402


async def ask(port: int, req: dict, key: str, timeout: float = 10.0):
    async with websockets.connect(f"ws://127.0.0.1:{port}", max_size=1 << 22) as ws:
        await ws.send(json.dumps(req))
        t0 = time.time()
        while time.time() - t0 < timeout:
            m = await asyncio.wait_for(ws.recv(), timeout)
            if isinstance(m, str):
                d = json.loads(m)
                if key in d:
                    return d[key]
    return None


async def one(port, keys, seconds, res, clock):
    want = set(keys)
    try:
        async with websockets.connect(f"ws://127.0.0.1:{port}", max_size=1 << 22) as ws:
            await ws.send(json.dumps({"sub": keys}))
            t_end = time.time() + seconds
            while True:
                left = t_end - time.time()
                if left <= 0:
                    break
                try:
                    m = await asyncio.wait_for(ws.recv(), left)
                except asyncio.TimeoutError:
                    break
                if isinstance(m, str):
                    if m.startswith('{"hb"'):
                        res["heartbeats"] += 1
                    continue
                d = tiles.decode_tile(m)
                k = tiles.tile_key(d["tx"], d["tz"])
                if k not in want:
                    res["bad"] += 1
                    continue
                res["decoded"] += 1
                res["bytes"] += len(m)
                res["records"] += len(d["id"])
                res["lat"].append(time.time() * 1000.0 - clock.utc_ms(d["snap_ms"] / 1000.0))
    except Exception as e:
        res["error"] = f"{type(e).__name__}: {e}"


async def main(a):
    clock = WorldClock(origin_utc_ms=a.origin_utc_ms)
    hot_port = a.upstream_port or a.port
    if a.tiles:
        keys = a.tiles.split(",")
    else:
        keys = []
        for _ in range(20):  # the server computes hot tiles after its first tick
            hot = await ask(hot_port, {"hot": a.busiest}, "hot")
            if hot:
                keys = [k for k, _ in hot]
                break
            await asyncio.sleep(0.5)
    res = {"decoded": 0, "bad": 0, "bytes": 0, "records": 0, "heartbeats": 0, "error": None, "lat": [],
           "tiles": keys}
    await asyncio.gather(*[one(a.port, keys, a.seconds, res, clock) for _ in range(a.conns)])
    lat = sorted(res.pop("lat"))
    res["lat_ms_p50"] = round(lat[len(lat) // 2], 1) if lat else None
    res["lat_ms_p99"] = round(lat[int(len(lat) * 0.99)], 1) if lat else None
    res["stats"] = await ask(a.port, {"stats": 1}, "stats")
    if a.upstream_port:
        res["upstream_stats"] = await ask(a.upstream_port, {"stats": 1}, "stats")
    print(json.dumps(res), flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, required=True)
    ap.add_argument("--origin-utc-ms", type=int, default=0, help="match the engine clock for latency")
    ap.add_argument("--seconds", type=float, default=10.0)
    ap.add_argument("--busiest", type=int, default=9)
    ap.add_argument("--conns", type=int, default=1)
    ap.add_argument("--upstream-port", type=int, default=0)
    ap.add_argument("--tiles", default="")
    asyncio.run(main(ap.parse_args()))
