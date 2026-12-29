"""Live tile server: engine on the world clock, WebSocket push of changed tiles (optional dependency: websockets).

Protocol: the client sends text {"sub": ["tx_tz", ...]} (at most MAX_SUB tiles; replaces the previous set) and
receives binary tile snapshots (tiles.py) for its tiles when the tile content changed, at most once per
push_every real seconds per tile. {"hot": n} returns the n most occupied tiles (all agents, refreshed every
10 s; for tests and load tests). A text heartbeat {"hb": game_ms, "n": clients} is sent every heartbeat_s so a
client can tell "no change" from "dead link" (the JS client ignores text frames). {"stats": 1} returns counters.
Tiles carry the identity block (tiles.py header flag bit3: home, primary place, age band) unless ident=False
(run_server --no-ident), so every client names an agent the same way (integration step 3). With paths (a
roadpath.RoadPaths, run_server --paths, off by default) they also carry the path block (flag bit4): waypoints along
roads for transit records, computed on demand for the encoded tiles only and cached (roadpath.py); a transit agent
is then listed in the tile of its route position (path_tiles), and with Engine(travel="table") subway trips go
underground between stations (flag bit5).
{"agent": id, "rid": r} returns {"agent": talk.agent_info(...), "rid": r} to the asking socket only: archetype, age
band, home, work, region names, the day context and its archetype parameters, today's closed form plan and the
current segment (integration step 4, talking to an NPC). It is computed on request in the engine thread (no per
tick cost) and rate limited per client (fanout.py); a relay forwards it and routes the reply by request id.

Concurrency model (the reason connections used to drop, see README "Live server"):
- all engine work (step, catch-up re-init, tile index, encoding) runs in ONE worker thread, never in the event
  loop, so pings, pongs and subscriptions are always served;
- pushes go through fanout.Fanout: per client coalescing outbox and writer task, a send timeout closes only the
  slow client, nothing awaits a client inside the simulation loop;
- an exception in a simulation tick is logged and counted, the server keeps running;
- encoding is per tile: one encode per tile per push_every no matter how many clients (or relays) want it.

Run: python research/nationsim/run_server.py --agents 1000000 --port 8765 (server.py main is the same CLI).
"""
from __future__ import annotations

import asyncio
import concurrent.futures
import json
import signal
import sys
import time
import traceback
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import talk, tiles  # noqa: E402
from nationsim.clock import WorldClock  # noqa: E402
from nationsim.engine import Engine  # noqa: E402
from nationsim.fanout import MAX_SUB, Fanout, parse_sub, ws_options  # noqa: E402,F401  (parse_sub re-exported)


class TileHub:
    """Keeps the engine on the world clock and encodes tiles (transport agnostic, single threaded use)."""

    def __init__(self, engine: Engine, clock: WorldClock, push_every: float = 2.0, max_catchup_s: float = 6 * 3600,
                 agent_scale: float = 1.0, max_records: int = 4096, ident: bool = True, regions=None, paths=None,
                 path_tiles: bool | None = None):
        self.engine, self.clock = engine, clock
        self.paths = paths   # roadpath.RoadPaths or None: path block per tile (tiles.py header flag bit4)
        # with paths, transit agents belong to the tile of their route position (default on with paths)
        self.path_tiles = paths is not None if path_tiles is None else bool(path_tiles)
        self.regions = regions   # regions.Regions of the population (names in {"agent": id} answers), optional
        self.ident = ident   # identity block per record (tiles.py header flag bit3): every client names agents alike
        self.push_every, self.max_catchup_s = push_every, max_catchup_s
        self.agent_scale, self.max_records = agent_scale, max_records
        self.clients: dict[object, dict] = {}
        self.tile_state: dict[str, tuple[float, str]] = {}   # key -> (last encode real time, digest)
        self.reinits = 0

    # legacy synchronous API (tests, embedding) ------------------------------------------------------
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
            e = self.engine
            self.engine = Engine(e.pop_host, e.B, e.brain, self.clock, t_start=game_s, traffic=e.traffic,
                                 travel=e.travel, schedule=e.schedule, weather_seed=e.weather_seed)
            self.reinits += 1
        elif gap > 0:
            self.engine.step(gap)

    def collect(self, now_real: float) -> list[tuple[object, bytes]]:
        """Messages to send now: (client, bytes). Per client rate limit (push_every)."""
        due = [c for c, st in self.clients.items() if st["tiles"] and now_real - st["last"] >= self.push_every]
        if not due:
            return []
        want = sorted({k for c in due for k in self.clients[c]["tiles"]})
        ring = tiles.PATH_RING if (self.paths is not None and self.path_tiles) else 0
        index = tiles.TileIndex.for_tiles(self.engine, want, ring=ring)
        enc = tiles.encode_tiles(index, want, agent_scale=self.agent_scale, max_records=self.max_records,
                                 ident=self.ident, paths=self.paths, path_tiles=self.path_tiles)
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

    # per tile API used by the live server ------------------------------------------------------------
    def encode_changed(self, keys: list[str], now_real: float) -> dict[str, bytes]:
        """Encode the tiles in keys whose last encode is at least push_every old; return those whose content
        digest changed since their previous encode (a tile seen for the first time always counts as changed)."""
        due = [k for k in keys if now_real - self.tile_state.get(k, (-1e18, ""))[0] >= self.push_every]
        if not due:
            return {}
        if self.paths is not None and hasattr(self.paths, "reserve"):   # room for every watched tile's routes
            self.paths.reserve(len(keys), int(getattr(self.engine, "n", 1_000_000)))
        due_tiles = [tiles.parse_key(k) for k in due]
        ring = tiles.PATH_RING if (self.paths is not None and self.path_tiles) else 0
        index = tiles.TileIndex.for_tiles(self.engine, due_tiles, ring=ring)
        enc = tiles.encode_tiles(index, due_tiles, agent_scale=self.agent_scale,
                                 max_records=self.max_records, ident=self.ident, paths=self.paths,
                                 path_tiles=self.path_tiles)
        out = {}
        for k in due:
            dg = tiles.digest(enc[k])
            prev = self.tile_state.get(k)
            self.tile_state[k] = (now_real, dg)
            if prev is None or prev[1] != dg:
                out[k] = enc[k]
        return out

    def forget(self, keep: set[str]):
        for k in [k for k in self.tile_state if k not in keep]:
            del self.tile_state[k]


class LiveServer:
    """Engine thread + fan-out. Use await run(host, port, ready=callback)."""

    def __init__(self, hub: TileHub, tick_real_s: float = 0.5, heartbeat_s: float = 5.0, max_sub: int = MAX_SUB,
                 relay_max_sub: int = 0, relay_hosts=("127.0.0.1", "::1"), send_timeout: float = 10.0,
                 max_clients: int = 10000, log=print):
        self.hub, self.tick_real_s, self.heartbeat_s, self.log = hub, tick_real_s, heartbeat_s, log
        self.pool = concurrent.futures.ThreadPoolExecutor(1, thread_name_prefix="nsim-engine")
        self.fan = Fanout(max_sub=max_sub, relay_max_sub=relay_max_sub, relay_hosts=relay_hosts,
                          send_timeout=send_timeout, max_clients=max_clients, extra_stats=self._extra_stats,
                          on_command=self._command, on_ask=self._ask)
        self.hot: list[list] = []        # most occupied tiles [key, agents], refreshed every hot_every_s
        self.hot_every_s, self._hot_t = 10.0, -1e9
        self.tick_ms: list[float] = []
        self.lag_ms_max = 0.0
        self.sim = {"ticks": 0, "errors": 0, "encoded_changed": 0, "game_s": 0.0, "last_error": ""}
        self._stop: asyncio.Event | None = None

    def _extra_stats(self) -> dict:
        t = sorted(self.tick_ms[-600:])
        return {"sim_ticks": self.sim["ticks"], "sim_errors": self.sim["errors"], "last_error": self.sim["last_error"],
                "tick_ms_p50": round(t[len(t) // 2], 2) if t else 0.0, "tick_ms_max": round(t[-1], 2) if t else 0.0,
                "tick_ms_p99": round(t[min(len(t) - 1, int(len(t) * 0.99))], 2) if t else 0.0,
                "loop_lag_ms_max": round(self.lag_ms_max, 2), "game_s": round(self.sim["game_s"], 1),
                "tiles_changed": self.sim["encoded_changed"], "engine_reinits": self.hub.reinits,
                "relay_clients": sum(1 for c in self.fan.clients.values() if c.relay)}

    def _command(self, req: dict):
        if "hot" in req:
            n = max(1, min(int(req["hot"]), len(self.hot) or 1))
            return {"hot": self.hot[:n]}
        return None

    async def _ask(self, req: dict) -> dict:
        """{"agent": id}: facts about one agent, computed in the engine thread (serialised with the ticks)."""
        try:
            i = int(req["agent"])
        except (KeyError, TypeError, ValueError):
            return {"agent": None, "error": "bad id"}
        info = await asyncio.get_running_loop().run_in_executor(
            self.pool, lambda: talk.agent_info(self.hub.engine, self.hub.regions, i))
        return {"agent": info} if info is not None else {"agent": None, "error": "unknown id"}

    def _work(self, game_s: float, keys: list[str], now_real: float) -> tuple[dict[str, bytes], float]:
        t0 = time.perf_counter()
        self.hub.advance(game_s)
        if now_real - self._hot_t >= self.hot_every_s:
            occ = tiles.occupied_top(self.hub.engine, limit=256)
            self.hot = [[tiles.tile_key(tx, tz), n] for tx, tz, n in occ]
            self._hot_t = now_real
        out = self.hub.encode_changed(keys, now_real) if keys else {}
        self.hub.forget(set(keys))
        return out, (time.perf_counter() - t0) * 1000.0

    async def _sim_loop(self):
        loop = asyncio.get_running_loop()
        while not self._stop.is_set():
            t_next = time.monotonic() + self.tick_real_s
            try:
                keys = self.fan.tile_keys()
                game_s = self.hub.clock.now().game_s
                changed, ms = await loop.run_in_executor(self.pool, self._work, game_s, keys, time.monotonic())
                self.sim["ticks"] += 1
                self.sim["game_s"] = game_s
                self.tick_ms.append(ms)
                if len(self.tick_ms) > 2400:
                    del self.tick_ms[:1200]
                for k, blob in changed.items():
                    self.fan.publish(k, blob)
                self.sim["encoded_changed"] += len(changed)
                self.fan.forget([k for k in list(self.fan.cache) if k not in self.fan.subs])
            except Exception as e:  # keep serving; the next tick retries
                self.sim["errors"] += 1
                self.sim["last_error"] = f"{type(e).__name__}: {e}"
                self.log("tick error: " + "".join(traceback.format_exception_only(type(e), e)).strip())
                t_next += min(10.0, self.sim["errors"] * 0.5)
            try:
                await asyncio.wait_for(self._stop.wait(), max(0.0, t_next - time.monotonic()))
            except asyncio.TimeoutError:
                pass

    async def _heartbeat(self):
        import websockets
        while not self._stop.is_set():
            try:
                await asyncio.wait_for(self._stop.wait(), self.heartbeat_s)
            except asyncio.TimeoutError:
                pass
            msg = json.dumps({"hb": round(self.sim["game_s"] * 1000.0), "n": len(self.fan.clients)})
            websockets.broadcast([c.ws for c in self.fan.clients.values() if not c.closed], msg)

    async def _lag_probe(self):
        while not self._stop.is_set():
            t = time.monotonic()
            await asyncio.sleep(0.1)
            self.lag_ms_max = max(self.lag_ms_max, (time.monotonic() - t - 0.1) * 1000.0)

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
            tasks = [asyncio.ensure_future(f()) for f in (self._sim_loop, self._heartbeat, self._lag_probe)]
            await self._stop.wait()
            for t in tasks:
                t.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            srv.close()
            await srv.wait_closed()
        self.pool.shutdown(wait=True, cancel_futures=True)


async def serve(hub: TileHub, host: str, port: int, tick_real_s: float = 0.5, **kw):
    """Backwards compatible entry point."""
    await LiveServer(hub, tick_real_s=tick_real_s, **kw).run(host, port)


def main():
    from nationsim import run_server
    run_server.main()


if __name__ == "__main__":
    main()
