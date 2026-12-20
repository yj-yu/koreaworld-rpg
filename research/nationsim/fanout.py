"""Tile fan-out shared by the engine server (server.py) and the relay (relay.py). Optional dependency: websockets.

A Fanout holds client sockets, their tile subscriptions and the latest blob per tile, and delivers new blobs to
every subscriber without ever blocking the publisher:

- each client has a coalescing outbox (at most one pending blob per tile: a newer blob replaces an unsent older
  one), so memory per client is bounded by its subscription and a slow client only skips intermediate states;
- a client whose socket buffer is nearly empty and has nothing pending gets the frame written synchronously
  (websockets.broadcast, cheapest path); otherwise the blob goes to its outbox and one writer task per client
  awaits ws.send (backpressure through write_limit); a send that takes longer than send_timeout closes that
  client (code 1013), it never stalls the others;
- a new subscriber gets the cached blob of each tile at once, the source sees one subscription per tile;
- the reader task keeps reading even while pushes are pending, so pings and pongs are always processed;
- subscription messages are rate limited per client (sub_per_s, token bucket) and capped (max_sub tiles; trusted
  relay peers from relay_hosts may send {"sub": [...], "relay": true} with up to relay_max_sub tiles);
- {"stats": 1} answers with one JSON text message (the JS client ignores text frames); other JSON requests go to
  on_command (the engine server answers {"hot": n} with the n most occupied tiles);
- {"agent": id, "rid": r} (talking to an NPC, integration step 4) goes to the async on_ask callback in its own task
  (the reader keeps reading); the reply {"agent": {...} or null, "rid": r} goes back to the asking socket only. Asks
  are token bucket limited per client (ask_per_s, ask_burst) with at most ask_inflight pending; a trusted relay peer
  (relay_hosts, relay_max_sub > 0, "relay" in the message) gets relay_ask_per_s and relay_ask_inflight, because it
  forwards the asks of all its players and limits each of them itself. A refused ask is answered at once with
  {"agent": null, "rid": r, "error": "rate" | "busy" | "unsupported"}.

Protocol (unchanged): text {"sub": ["tx_tz", ...]} replaces the set; binary NSIM tile frames are pushed (tiles.py).
"""
from __future__ import annotations

import asyncio
import json
import time

from . import tiles

MAX_SUB = 25


def stop_on_stdin_close(stop):
    """Opt-in parent lifetime for platforms without asyncio signal handlers."""
    import os
    import threading

    loop = asyncio.get_running_loop()

    def watch():
        # A daemon avoids holding up ordinary signal shutdown. Read the raw
        # pipe so the thread never owns a buffered stdin lock at interpreter exit.
        try:
            while os.read(0, 4096):
                pass
        except OSError:
            pass  # A broken pipe also means the parent has gone.
        try:
            loop.call_soon_threadsafe(stop)
        except RuntimeError:
            pass  # The event loop already shut down.

    threading.Thread(target=watch, name="parent-pipe", daemon=True).start()


def parse_sub(msg: str, max_sub: int = MAX_SUB) -> list[tuple[int, int]] | None:
    """Parse a subscription message; None if invalid. Duplicates removed, order kept, at most max_sub keys."""
    try:
        data = json.loads(msg)
        keys = data["sub"]
        if not isinstance(keys, list):
            return None
        out, seen = [], set()
        for k in keys:
            if len(out) >= max_sub:
                break
            tx, tz = tiles.parse_key(str(k))
            if abs(tx) < 1 << 19 and abs(tz) < 1 << 19 and (tx, tz) not in seen:
                seen.add((tx, tz))
                out.append((tx, tz))
        return out
    except Exception:
        return None


def tile_key_of_blob(blob: bytes) -> str:
    """Tile key from an NSIM frame header (no record decoding)."""
    h = tiles.HEADER.unpack_from(blob, 0)
    if h[0] != tiles.MAGIC:
        raise ValueError("not an NSIM frame")
    return tiles.tile_key(h[4], h[5])


class Client:
    __slots__ = ("ws", "tiles", "sent", "pending", "wake", "writer", "relay", "tokens", "t_tokens", "peer",
                 "msgs", "bytes", "closed", "atokens", "t_atokens", "asking")

    def __init__(self, ws, peer: str):
        self.ws, self.peer = ws, peer
        self.tiles: set[str] = set()
        self.sent: dict[str, int] = {}        # tile key -> version delivered (or queued)
        self.pending: dict[str, bytes] = {}   # coalescing outbox
        self.wake = asyncio.Event()
        self.writer: asyncio.Task | None = None
        self.relay = False
        self.tokens, self.t_tokens = 0.0, time.monotonic()
        self.msgs = self.bytes = 0
        self.closed = False
        self.atokens, self.t_atokens, self.asking = None, time.monotonic(), 0


class Fanout:
    def __init__(self, max_sub: int = MAX_SUB, relay_max_sub: int = 0, relay_hosts=("127.0.0.1", "::1"),
                 send_timeout: float = 10.0, sub_per_s: float = 2.0, sub_burst: float = 5.0, max_clients: int = 10000,
                 on_tiles_changed=None, extra_stats=None, on_command=None, on_ask=None, ask_per_s: float = 2.0,
                 ask_burst: float = 5.0, ask_inflight: int = 4, relay_ask_per_s: float = 200.0,
                 relay_ask_inflight: int = 256):
        self.max_sub, self.relay_max_sub, self.relay_hosts = max_sub, relay_max_sub, set(relay_hosts)
        self.send_timeout, self.sub_per_s, self.sub_burst = send_timeout, sub_per_s, sub_burst
        self.max_clients = max_clients
        self.on_tiles_changed = on_tiles_changed   # callable() when the union of subscribed tiles changes
        self.extra_stats = extra_stats             # callable() -> dict merged into stats
        self.on_command = on_command               # callable(dict) -> dict | None, other text requests
        self.on_ask = on_ask                       # async callable(dict) -> dict, {"agent": id} requests
        self.ask_per_s, self.ask_burst, self.ask_inflight = ask_per_s, ask_burst, ask_inflight
        self.relay_ask_per_s, self.relay_ask_inflight = relay_ask_per_s, relay_ask_inflight
        self.clients: dict[object, Client] = {}
        self.subs: dict[str, set[Client]] = {}     # tile key -> subscribers
        self.cache: dict[str, tuple[int, bytes]] = {}  # tile key -> (version, latest blob)
        self._version = 0
        self.t_start = time.monotonic()
        self.stats = {"published": 0, "delivered": 0, "delivered_bytes": 0, "coalesced": 0, "slow_closed": 0,
                      "sub_msgs": 0, "sub_rejected": 0, "rejected_full": 0, "connections": 0,
                      "direct_writes": 0, "ask_msgs": 0, "ask_rejected": 0, "ask_answered": 0}
        self.direct_limit = 1 << 17

    # source side -----------------------------------------------------------------------------------
    def tile_keys(self) -> list[str]:
        return sorted(self.subs)

    def publish(self, key: str, blob: bytes):
        """New content for a tile: cache it and queue it for every subscriber (non blocking)."""
        self._version += 1
        v = self._version
        self.cache[key] = (v, blob)
        self.stats["published"] += 1
        fast = []
        for c in self.subs.get(key, ()):
            if c.closed or c.sent.get(key) == v:
                continue
            if not c.pending and self._writable(c):
                c.sent[key] = v
                c.msgs += 1
                c.bytes += len(blob)
                fast.append(c.ws)
            else:
                self._queue(c, key, v, blob)
        if fast:  # one synchronous write per socket, no task switch (websockets.broadcast)
            import websockets
            websockets.broadcast(fast, blob)
            self.stats["delivered"] += len(fast)
            self.stats["delivered_bytes"] += len(fast) * len(blob)
            self.stats["direct_writes"] += len(fast)

    def _writable(self, c: Client) -> bool:
        """True when the socket's kernel side buffer is small: the frame can be written at once. Otherwise the
        blob goes to the coalescing outbox and the writer task applies backpressure."""
        t = getattr(c.ws, "transport", None)
        if t is None:
            return False
        try:
            return t.get_write_buffer_size() < self.direct_limit
        except Exception:
            return False

    def forget(self, keys):
        """Drop cached blobs (for tiles nobody subscribes to any more)."""
        for k in keys:
            if k not in self.subs:
                self.cache.pop(k, None)

    def _queue(self, c: Client, key: str, v: int, blob: bytes):
        if c.closed or c.sent.get(key) == v:
            return
        if key in c.pending:
            self.stats["coalesced"] += 1
        c.sent[key] = v
        c.pending[key] = blob
        c.wake.set()

    # client side -----------------------------------------------------------------------------------
    def _peer(self, ws) -> str:
        try:
            ra = ws.remote_address
            return str(ra[0]) if ra else ""
        except Exception:
            return ""

    def _allow_sub(self, c: Client) -> bool:
        now = time.monotonic()
        c.tokens = min(self.sub_burst, c.tokens + (now - c.t_tokens) * self.sub_per_s)
        c.t_tokens = now
        if c.tokens < 1.0:
            return False
        c.tokens -= 1.0
        return True

    def _ask(self, c: Client, msg: str):
        """Start answering an {"agent": id, "rid": r} request (rate limited); never blocks the reader."""
        self.stats["ask_msgs"] += 1
        try:
            req = json.loads(msg)
            rid = req.get("rid")
        except Exception:
            return
        relay = '"relay"' in msg and self.relay_max_sub > 0 and c.peer in self.relay_hosts
        rate, burst, cap = ((self.relay_ask_per_s, self.relay_ask_per_s, self.relay_ask_inflight) if relay
                            else (self.ask_per_s, self.ask_burst, self.ask_inflight))
        now = time.monotonic()
        c.atokens = min(burst, (burst if c.atokens is None else c.atokens) + (now - c.t_atokens) * rate)
        c.t_atokens = now
        err = ("unsupported" if self.on_ask is None else "rate" if c.atokens < 1.0
               else "busy" if c.asking >= cap else None)
        if err:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(self._reply(c, {"agent": None, "rid": rid, "error": err}))
            return
        c.atokens -= 1.0
        c.asking += 1
        asyncio.ensure_future(self._answer(c, req, rid))

    async def _answer(self, c: Client, req: dict, rid):
        try:
            out = dict(await self.on_ask(req) or {"agent": None})
        except Exception as e:
            out = {"agent": None, "error": type(e).__name__}
        finally:
            c.asking -= 1
        out["rid"] = rid
        self.stats["ask_answered"] += 1
        await self._reply(c, out)

    async def _reply(self, c: Client, out: dict):
        if c.closed:
            return
        try:
            await asyncio.wait_for(c.ws.send(json.dumps(out)), self.send_timeout)
        except Exception:
            pass

    def subscribe(self, c: Client, keys: list[tuple[int, int]]):
        new = {tiles.tile_key(*k) for k in keys}
        old = c.tiles
        changed = False
        for k in old - new:
            s = self.subs.get(k)
            if s is not None:
                s.discard(c)
                if not s:
                    del self.subs[k]
                    changed = True
            c.sent.pop(k, None)
            c.pending.pop(k, None)
        for k in new - old:
            if k not in self.subs:
                self.subs[k] = set()
                changed = True
            self.subs[k].add(c)
            hit = self.cache.get(k)
            if hit is not None:
                self._queue(c, k, hit[0], hit[1])
        c.tiles = new
        if changed and self.on_tiles_changed:
            self.on_tiles_changed()

    def _remove(self, c: Client):
        c.closed = True
        self.subscribe(c, [])
        self.clients.pop(c.ws, None)
        c.wake.set()

    async def _writer(self, c: Client):
        ws = c.ws
        try:
            while not c.closed:
                await c.wake.wait()
                c.wake.clear()
                while c.pending and not c.closed:
                    key = next(iter(c.pending))
                    blob = c.pending.pop(key)
                    try:
                        await asyncio.wait_for(ws.send(blob), self.send_timeout)
                    except asyncio.TimeoutError:
                        self.stats["slow_closed"] += 1
                        c.closed = True
                        asyncio.ensure_future(ws.close(1013, "client too slow"))
                        return
                    c.msgs += 1
                    c.bytes += len(blob)
                    self.stats["delivered"] += 1
                    self.stats["delivered_bytes"] += len(blob)
        except Exception:
            c.closed = True

    def snapshot(self) -> dict:
        s = dict(self.stats)
        s.update(clients=len(self.clients), tiles=len(self.subs), cached=len(self.cache),
                 pending=sum(len(c.pending) for c in self.clients.values()),
                 uptime_s=round(time.monotonic() - self.t_start, 3))
        if self.extra_stats:
            s.update(self.extra_stats())
        return s

    async def handler(self, ws):
        if len(self.clients) >= self.max_clients:
            self.stats["rejected_full"] += 1
            await ws.close(1013, "server full")
            return
        c = Client(ws, self._peer(ws))
        c.tokens = self.sub_burst
        self.clients[ws] = c
        self.stats["connections"] += 1
        c.writer = asyncio.ensure_future(self._writer(c))
        try:
            async for msg in ws:
                if not isinstance(msg, str):
                    continue
                if msg.startswith('{"stats"'):
                    await ws.send(json.dumps({"stats": self.snapshot()}))
                    continue
                if msg.startswith('{"agent"'):
                    self._ask(c, msg)
                    continue
                if self.on_command is not None and not msg.startswith('{"sub"'):
                    try:
                        reply = self.on_command(json.loads(msg))
                    except Exception:
                        reply = None
                    if reply is not None:
                        await ws.send(json.dumps(reply))
                        continue
                self.stats["sub_msgs"] += 1
                if not self._allow_sub(c):
                    self.stats["sub_rejected"] += 1
                    continue
                limit = self.max_sub
                if '"relay"' in msg and self.relay_max_sub > 0 and c.peer in self.relay_hosts:
                    c.relay = True
                    limit = self.relay_max_sub
                keys = parse_sub(msg, limit)
                if keys is not None:
                    self.subscribe(c, keys)
        except Exception:
            pass
        finally:
            self._remove(c)
            if c.writer is not None:
                c.writer.cancel()


def ws_options(max_in: int = 1 << 16) -> dict:
    """websockets.serve / connect options used by server, relay and tests.

    ping_interval 15 s, ping_timeout 30 s: a peer is dropped after about 45 s of silence. write_limit bounds the
    per connection kernel side buffer before ws.send waits; max_queue bounds unread incoming frames."""
    return dict(ping_interval=15, ping_timeout=30, close_timeout=3, max_size=max_in, max_queue=16,
                write_limit=1 << 18)


def raise_nofile():
    """Raise the soft open file limit (many sockets)."""
    try:
        import resource
        soft, hard = resource.getrlimit(resource.RLIMIT_NOFILE)
        resource.setrlimit(resource.RLIMIT_NOFILE, (min(hard, 65536) if hard > 0 else 65536, hard))
    except Exception:
        pass
