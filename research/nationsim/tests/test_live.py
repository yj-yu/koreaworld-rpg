"""Live server, fan-out and relay tests. The multi process tests start real subprocesses on free localhost ports
(port 0, the port is read from the ready line), are bounded in time and only ever kill the PIDs they started."""
import asyncio
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

from nationsim import tiles
from nationsim.clock import WorldClock
from nationsim.tests.service_process import close_service, ready_line, request_stop, start_service
from nationsim.fanout import Fanout, parse_sub, tile_key_of_blob

ROOT = Path(__file__).resolve().parents[1]          # research/nationsim
CLIENT = Path(__file__).resolve().parent / "ws_client.py"


# ---------------------------------------------------------------------------------------------- fan-out unit
class FakeWS:
    def __init__(self, peer="10.0.0.5", stall=False):
        self.remote_address = (peer, 1234)
        self.sent, self.stall, self.closed_with = [], stall, None
        self.inbox: asyncio.Queue = asyncio.Queue()

    async def send(self, m):
        if self.stall:
            await asyncio.sleep(3600)
        self.sent.append(m)

    async def close(self, code=1000, reason=""):
        self.closed_with = code
        await self.inbox.put(None)

    def __aiter__(self):
        return self

    async def __anext__(self):
        m = await self.inbox.get()
        if m is None:
            raise StopAsyncIteration
        return m


def _blob(tx, tz, n=0):
    import numpy as np
    return tiles._pack(tx, tz, 1.0 + n, np.zeros(0, tiles.REC), np.full(6, n, np.uint32), 0, 1.0)


def test_parse_sub_relay_limit_and_dupes():
    keys = json.dumps({"sub": [f"{i}_0" for i in range(100)] + ["0_0"]})
    assert len(parse_sub(keys)) == 25 and len(parse_sub(keys, 4096)) == 100
    assert parse_sub('{"sub": ["1_1", "1_1", "x"]}') is None
    assert tile_key_of_blob(_blob(-3, 7)) == "-3_7"


def test_fanout_cache_coalesce_and_slow_client():
    async def run():
        changes = []
        fan = Fanout(send_timeout=0.3, on_tiles_changed=lambda: changes.append(1))
        good, slow = FakeWS(), FakeWS(stall=True)
        tg = asyncio.ensure_future(fan.handler(good))
        ts = asyncio.ensure_future(fan.handler(slow))
        fan.publish("0_0", _blob(0, 0, 1))              # cached before anyone subscribes
        await good.inbox.put('{"sub": ["0_0", "1_0"]}')
        await slow.inbox.put('{"sub": ["0_0"]}')
        await asyncio.sleep(0.05)
        assert fan.tile_keys() == ["0_0", "1_0"] and changes
        assert len(good.sent) == 1                       # cached blob delivered at once
        for n in range(2, 6):                            # slow client: only the newest is pending
            fan.publish("0_0", _blob(0, 0, n))
        fan.publish("1_0", _blob(1, 0, 9))
        await asyncio.sleep(0.05)
        assert len(good.sent) >= 3                       # the stalled peer does not block the good one
        await asyncio.sleep(0.5)
        assert slow.closed_with == 1013 and fan.stats["slow_closed"] == 1
        await good.inbox.put('{"stats": 1}')
        await asyncio.sleep(0.05)
        st = json.loads(good.sent[-1])["stats"]
        assert st["published"] == 6 and st["clients"] >= 1
        await good.inbox.put(None)
        await asyncio.gather(tg, ts)
        assert fan.tile_keys() == [] and not fan.clients

    asyncio.run(run())


def test_fanout_sub_rate_limit():
    async def run():
        fan = Fanout(sub_per_s=0.0, sub_burst=2.0)
        ws = FakeWS()
        t = asyncio.ensure_future(fan.handler(ws))
        for i in range(5):
            await ws.inbox.put(json.dumps({"sub": [f"{i}_0"]}))
        await asyncio.sleep(0.05)
        assert fan.stats["sub_rejected"] == 3 and fan.tile_keys() == ["1_0"]
        await ws.inbox.put(None)
        await t

    asyncio.run(run())


def test_relay_sub_needs_trusted_peer():
    async def run():
        fan = Fanout(relay_max_sub=100, relay_hosts=("127.0.0.1",))
        outsider, relay = FakeWS("10.1.1.1"), FakeWS("127.0.0.1")
        t1 = asyncio.ensure_future(fan.handler(outsider))
        t2 = asyncio.ensure_future(fan.handler(relay))
        await outsider.inbox.put(json.dumps({"sub": [f"{i}_1" for i in range(60)], "relay": True}))
        await relay.inbox.put(json.dumps({"sub": [f"{i}_2" for i in range(60)], "relay": True}))
        await asyncio.sleep(0.05)
        assert len(fan.tile_keys()) == 25 + 60
        for w in (outsider, relay):
            await w.inbox.put(None)
        await asyncio.gather(t1, t2)

    asyncio.run(run())


# ---------------------------------------------------------------------------------------------- processes
def _start(args, ready_word, timeout=60.0):
    env = dict(os.environ, PYTHONUNBUFFERED="1")
    p = start_service(args, stderr=subprocess.STDOUT, env=env, start_new_session=os.name != "nt")
    try:
        line = ready_line(p, ready_word, timeout)
        url = line.split("ws://", 1)[1].split()[0]
        return p, int(url.rsplit(":", 1)[1])
    except BaseException:
        close_service(p)
        raise


def _stop_clean(p) -> int:
    request_stop(p)
    return p.wait(15)

def _client(port, seconds, extra=()):
    out = subprocess.run([sys.executable, str(CLIENT), "--port", str(port), "--seconds", str(seconds), *extra],
                         capture_output=True, text=True, timeout=seconds + 30)
    assert out.returncode == 0, out.stdout + out.stderr
    return json.loads(out.stdout.strip().splitlines()[-1])


SERVER_ARGS = ["--agents", "40000", "--seed", "3", "--synthetic", "4x3", "--backend", "numpy", "--rate", "2",
               "--tick", "0.25", "--heartbeat", "1", "--port", "0"]


def _start_daytime_server():
    # At night the selected tiles can stay empty. Identical frames are
    # correctly suppressed, so a push-count test must start during activity.
    # Use the same Thursday noon as test-two-players.mjs, including for latency.
    origin = round(time.time() * 1000 - WorldClock().utc_ms(3 * 86400 + 12 * 3600))
    clock_args = ["--origin-utc-ms", str(origin)]
    server, port = _start([str(ROOT / "run_server.py"), *SERVER_ARGS, *clock_args], "nationsim listening")
    return server, port, clock_args


def test_server_multiprocess_pushes_and_clean_shutdown():
    pytest.importorskip("websockets")
    srv, port, clock_args = _start_daytime_server()
    try:
        res = _client(port, 10.0, [*clock_args, "--busiest", "9"])
        assert res["error"] is None, res
        assert res["records"] > 0 and res["bad"] == 0, res
        assert res["decoded"] >= 20, res            # at least N tile pushes decoded over about 10 s
        assert res["heartbeats"] >= 5
        assert res["stats"]["sim_errors"] == 0 and res["stats"]["loop_lag_ms_max"] < 2000
        assert srv.poll() is None                   # still alive after the client left
        code = _stop_clean(srv)
        assert code == 0
        assert "nationsim stopped" in srv.stdout.read()
    finally:
        close_service(srv)


def test_relay_multiprocess_one_upstream_per_tile():
    pytest.importorskip("websockets")
    srv, port, clock_args = _start_daytime_server()
    rel = None
    try:
        rel, rport = _start([str(ROOT / "relay.py"), "--upstream", f"ws://127.0.0.1:{port}", "--port", "0"],
                            "relay listening")
        res = _client(rport, 8.0, [*clock_args, "--busiest", "9", "--conns", "6", "--upstream-port", str(port)])
        assert res["error"] is None, res
        assert res["records"] > 0 and res["bad"] == 0, res
        assert res["decoded"] >= 6 * 10, res
        assert res["stats"]["upstream_connects"] == 1 and res["stats"]["upstream_tiles"] == 9
        up = res["upstream_stats"]
        assert up["relay_clients"] == 1 and up["tiles"] == 9    # the engine sees one subscriber per tile
        assert _stop_clean(rel) == 0
        assert _stop_clean(srv) == 0
    finally:
        close_service(rel)
        close_service(srv)
