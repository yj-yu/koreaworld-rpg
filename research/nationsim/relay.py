"""Fan-out relay: many client sockets, ONE upstream subscription per tile to the engine server.

    python research/nationsim/relay.py --upstream ws://127.0.0.1:8765 --host 127.0.0.1 --port 8766

Clients speak the same protocol as the engine server ({"sub": [...]} in, NSIM tile frames out, text heartbeat
and {"stats": 1}). The relay keeps one upstream WebSocket and subscribes it to the union of all client tiles
({"sub": [...], "relay": true}; the engine server accepts up to --relay-max-sub tiles from loopback peers), so
the engine encodes and sends each tile once however many players watch it. The latest blob per tile is cached:
a client joining a busy zone gets every tile at once without an engine round trip. Tiles nobody watches are
dropped from the upstream set after --linger seconds (avoids churn when players walk across a tile border).
Upstream loss: clients stay connected, the relay reconnects with backoff and resubscribes.

This is the "fan-out per zone" box of docs/research/NATION-SIM-GPU.md section 6 as a plain process; a
Cloudflare Durable Object per zone would implement the same three things (union subscription, cache, fan-out).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import signal
import sys
import time
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim.fanout import MAX_SUB, Fanout, raise_nofile, tile_key_of_blob, ws_options  # noqa: E402


class Relay:
    def __init__(self, upstream: str, max_sub: int = MAX_SUB, upstream_max_sub: int = 4096, linger_s: float = 10.0,
                 heartbeat_s: float = 5.0, send_timeout: float = 10.0, max_clients: int = 20000, log=print):
        self.upstream, self.upstream_max_sub, self.linger_s = upstream, upstream_max_sub, linger_s
        self.heartbeat_s, self.log = heartbeat_s, log
        self.fan = Fanout(max_sub=max_sub, send_timeout=send_timeout, max_clients=max_clients,
                          on_tiles_changed=self._tiles_changed, extra_stats=self._extra)
        self.up_ws = None
        self.up_tiles: dict[str, float] = {}     # tile -> time it lost its last client (0 while watched)
        self.sent_set: list[str] | None = None
        self._dirty = asyncio.Event()
        self.up = {"upstream_msgs": 0, "upstream_bytes": 0, "upstream_sub_msgs": 0, "upstream_connects": 0,
                   "upstream_dupes": 0, "game_ms": 0}
        self._stop: asyncio.Event | None = None

    def _extra(self) -> dict:
        d = dict(self.up)
        d["upstream_tiles"] = len(self.sent_set or [])
        d["upstream_connected"] = self.up_ws is not None
        return d

    def _tiles_changed(self):
        self._dirty.set()

    def _wanted(self, now: float) -> list[str]:
        watched = set(self.fan.subs)
        for k in watched:
            self.up_tiles[k] = 0.0
        for k, t in list(self.up_tiles.items()):
            if k in watched:
                continue
            if t == 0.0:
                self.up_tiles[k] = now
            elif now - t >= self.linger_s:
                del self.up_tiles[k]
        keys = sorted(self.up_tiles)
        if len(keys) > self.upstream_max_sub:  # keep watched tiles first
            keys = sorted(watched)[:self.upstream_max_sub]
        return keys

    async def _sync_loop(self):
        """Send the union subscription upstream when it changes (debounced 100 ms) and expire lingering tiles."""
        while not self._stop.is_set():
            try:
                await asyncio.wait_for(self._dirty.wait(), 1.0)
            except asyncio.TimeoutError:
                pass
            self._dirty.clear()
            await asyncio.sleep(0.1)
            keys = self._wanted(time.monotonic())
            ws = self.up_ws
            if ws is not None and keys != self.sent_set:
                try:
                    await ws.send(json.dumps({"sub": keys, "relay": True}))
                    self.sent_set = keys
                    self.up["upstream_sub_msgs"] += 1
                except Exception:
                    pass
            self.fan.forget([k for k in list(self.fan.cache) if k not in self.up_tiles])

    async def _upstream_loop(self):
        import websockets
        backoff = 0.5
        while not self._stop.is_set():
            try:
                async with websockets.connect(self.upstream, **ws_options(max_in=1 << 22)) as ws:
                    self.up_ws, self.sent_set = ws, None
                    self.up["upstream_connects"] += 1
                    backoff = 0.5
                    self._dirty.set()
                    async for msg in ws:
                        if isinstance(msg, str):
                            if msg.startswith('{"hb"'):
                                try:
                                    self.up["game_ms"] = json.loads(msg)["hb"]
                                except Exception:
                                    pass
                            continue
                        self.up["upstream_msgs"] += 1
                        self.up["upstream_bytes"] += len(msg)
                        try:
                            key = tile_key_of_blob(msg)
                        except Exception:
                            continue
                        hit = self.fan.cache.get(key)
                        if hit is not None and hit[1] == msg:
                            self.up["upstream_dupes"] += 1   # same bytes after an upstream reconnect
                            continue
                        self.fan.publish(key, msg)
            except asyncio.CancelledError:
                raise
            except Exception as e:
                self.log(f"upstream {self.upstream}: {type(e).__name__}: {e}; retry in {backoff:.1f}s")
            self.up_ws = None
            try:
                await asyncio.wait_for(self._stop.wait(), backoff)
            except asyncio.TimeoutError:
                pass
            backoff = min(5.0, backoff * 2)

    async def _heartbeat(self):
        import websockets
        while not self._stop.is_set():
            try:
                await asyncio.wait_for(self._stop.wait(), self.heartbeat_s)
            except asyncio.TimeoutError:
                pass
            msg = json.dumps({"hb": self.up["game_ms"], "n": len(self.fan.clients), "up": self.up_ws is not None})
            websockets.broadcast([c.ws for c in self.fan.clients.values() if not c.closed], msg)

    def stop(self):
        if self._stop is not None:
            self._stop.set()

    async def run(self, host: str, port: int, ready=None):
        import websockets
        self._stop = asyncio.Event()
        loop = asyncio.get_running_loop()
        for sig in (signal.SIGINT, signal.SIGTERM):
            try:
                loop.add_signal_handler(sig, self.stop)
            except (NotImplementedError, RuntimeError):
                pass
        async with websockets.serve(self.fan.handler, host, port, **ws_options()) as srv:
            bound = srv.sockets[0].getsockname()[1] if srv.sockets else port
            if ready:
                ready(bound)
            tasks = [asyncio.ensure_future(f()) for f in (self._upstream_loop, self._sync_loop, self._heartbeat)]
            await self._stop.wait()
            for t in tasks:
                t.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            srv.close()
            await srv.wait_closed()


def main(argv=None):
    ap = argparse.ArgumentParser(description="NationSim fan-out relay")
    ap.add_argument("--upstream", default="ws://127.0.0.1:8765")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8766)
    ap.add_argument("--max-sub", type=int, default=MAX_SUB)
    ap.add_argument("--upstream-max-sub", type=int, default=4096)
    ap.add_argument("--linger", type=float, default=10.0)
    ap.add_argument("--max-clients", type=int, default=20000)
    ap.add_argument("--send-timeout", type=float, default=10.0)
    a = ap.parse_args(argv)
    raise_nofile()
    r = Relay(a.upstream, a.max_sub, a.upstream_max_sub, a.linger, send_timeout=a.send_timeout,
              max_clients=a.max_clients, log=lambda m: print(m, flush=True))
    asyncio.run(r.run(a.host, a.port, ready=lambda p: print(f"nationsim relay listening ws://{a.host}:{p} "
                                                             f"upstream={a.upstream}", flush=True)))
    print(f"nationsim relay stopped delivered={r.fan.stats['delivered']}", flush=True)


if __name__ == "__main__":
    main()
