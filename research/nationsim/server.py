"""Minimal asyncio WebSocket tile server (optional dependency: websockets).

Protocol: the client sends text {"sub": ["tx_tz", ...]} (at most MAX_SUB tiles; replaces the previous set) and
receives binary tile snapshots (tiles.py) for its tiles, only when the tile content changed and at most every
push_every real seconds. The simulation follows the authoritative world clock (clock.py).

Run (not started by tests):
    python research/nationsim/server.py --agents 1000000 --port 8765 [--device cuda]
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
import time
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import population, regions, tiles  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.clock import WorldClock  # noqa: E402
from nationsim.engine import Engine  # noqa: E402

MAX_SUB = 25


def parse_sub(msg: str) -> list[tuple[int, int]] | None:
    """Parse a subscription message; None if invalid."""
    try:
        data = json.loads(msg)
        keys = data["sub"]
        if not isinstance(keys, list):
            return None
        out = []
        for k in keys[:MAX_SUB]:
            tx, tz = tiles.parse_key(str(k))
            if abs(tx) < 1 << 19 and abs(tz) < 1 << 19:
                out.append((tx, tz))
        return out
    except Exception:
        return None


class TileHub:
    """Keeps the engine on the world clock and pushes changed tiles to subscribers (transport agnostic)."""

    def __init__(self, engine: Engine, clock: WorldClock, push_every: float = 2.0, max_catchup_s: float = 6 * 3600,
                 agent_scale: float = 1.0):
        self.engine, self.clock = engine, clock
        self.push_every, self.max_catchup_s = push_every, max_catchup_s
        self.agent_scale = agent_scale
        self.clients: dict[object, dict] = {}

    def subscribe(self, client, keys: list[tuple[int, int]]):
        st = self.clients.setdefault(client, {"tiles": [], "sent": {}, "last": 0.0})
        st["tiles"] = keys
        st["sent"] = {k: v for k, v in st["sent"].items() if tiles.parse_key(k) in keys}
        st["last"] = 0.0

    def drop(self, client):
        self.clients.pop(client, None)

    def advance(self, game_s: float):
        gap = game_s - self.engine.now
        if gap > self.max_catchup_s:  # far behind (server was paused): restart from the closed form state
            self.engine = Engine(self.engine.pop_host, self.engine.B, self.engine.brain, self.clock, t_start=game_s)
        elif gap > 0:
            self.engine.step(gap)

    def collect(self, now_real: float) -> list[tuple[object, bytes]]:
        """Messages to send now: (client, bytes)."""
        due = [c for c, st in self.clients.items() if st["tiles"] and now_real - st["last"] >= self.push_every]
        if not due:
            return []
        index = tiles.TileIndex(self.engine)
        want = sorted({k for c in due for k in self.clients[c]["tiles"]})
        enc = tiles.encode_tiles(index, want, agent_scale=self.agent_scale)
        out = []
        for c in due:
            st = self.clients[c]
            st["last"] = now_real
            for k in st["tiles"]:
                key = tiles.tile_key(*k)
                dg = tiles.digest(enc[key])
                if st["sent"].get(key) != dg:
                    st["sent"][key] = dg
                    out.append((c, enc[key]))
        return out


async def serve(hub: TileHub, host: str, port: int, tick_real_s: float = 1.0):
    import websockets  # optional dependency

    async def handler(ws):
        try:
            async for msg in ws:
                if isinstance(msg, str):
                    keys = parse_sub(msg)
                    if keys is not None:
                        hub.subscribe(ws, keys)
        finally:
            hub.drop(ws)

    async def loop():
        while True:
            hub.advance(hub.clock.now().game_s)
            for c, buf in hub.collect(time.monotonic()):
                try:
                    await c.send(buf)
                except Exception:
                    hub.drop(c)
            await asyncio.sleep(tick_real_s)

    async with websockets.serve(handler, host, port, max_size=1 << 16):
        await loop()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--agents", type=int, default=200_000)
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--backend", default="auto")
    ap.add_argument("--device", default=None)
    ap.add_argument("--push-every", type=float, default=2.0)
    a = ap.parse_args()
    R = regions.load_korea()
    pop = population.build(R, a.agents, a.seed)
    clock = WorldClock()
    eng = Engine(pop, Backend(a.backend, a.device), clock=clock, t_start=clock.now().game_s)
    hub = TileHub(eng, clock, a.push_every, agent_scale=pop.meta["agent_scale"])
    print(f"nationsim server ws://{a.host}:{a.port} agents={a.agents} backend={eng.B}")
    asyncio.run(serve(hub, a.host, a.port))


if __name__ == "__main__":
    main()
