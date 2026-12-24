"""Stdlib unittest suite for GPU-native TileIndex.for_tiles, occupied_top, and the RTX 5080 backbone.

Runnable without pytest, websockets, or torch:
    python3 -m unittest research/nationsim/tests/test_backbone.py -v
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import http.server
import json
import math
import os
import re
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import types
import unittest
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np

RESEARCH_DIR = str(Path(__file__).resolve().parents[2])
if RESEARCH_DIR not in sys.path:
    sys.path.insert(0, RESEARCH_DIR)

from nationsim import backbone, minds_bridge, plans, population, regions, roadpath, tiles  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.clock import WorldClock  # noqa: E402
from nationsim.engine import Engine  # noqa: E402
from nationsim.server import TileHub  # noqa: E402
from nationsim.tests.service_process import close_service, ready_line, request_stop, start_service  # noqa: E402

BACKBONE_SCRIPT = str(Path(__file__).resolve().parents[1] / "backbone.py")


# ------------------------------------------------------------------------------ Pure stdlib RFC 6455 test client
class _MiniWSClient:
    """Minimal blocking RFC 6455 client over stdlib socket for loopback E2E testing."""

    def __init__(self, host: str, port: int, path: str = "/", extra_headers: dict[str, str] | None = None):
        self.sock = socket.create_connection((host, port), timeout=5.0)
        self.sock.settimeout(5.0)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        hdrs = [
            f"GET {path} HTTP/1.1",
            f"Host: {host}:{port}",
            "Upgrade: websocket",
            "Connection: Upgrade",
            f"Sec-WebSocket-Key: {key}",
            "Sec-WebSocket-Version: 13",
        ]
        for k, v in (extra_headers or {}).items():
            hdrs.append(f"{k}: {v}")
        self.sock.sendall(("\r\n".join(hdrs) + "\r\n\r\n").encode("ascii"))
        self.buf = bytearray()
        while b"\r\n\r\n" not in self.buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("EOF during WS handshake")
            self.buf.extend(chunk)
        idx = self.buf.index(b"\r\n\r\n")
        head = bytes(self.buf[:idx]).decode("iso-8859-1")
        del self.buf[:idx + 4]
        status_line = head.splitlines()[0]
        self.status_code = int(status_line.split(" ")[1])
        self.headers = {}
        for line in head.splitlines()[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                self.headers[k.strip().lower()] = v.strip()
        if self.status_code == 101:
            expected = base64.b64encode(
                hashlib.sha1((key + backbone.WS_GUID).encode("ascii")).digest()
            ).decode("ascii")
            if self.headers.get("sec-websocket-accept") != expected:
                raise AssertionError("Sec-WebSocket-Accept mismatch")

    def _read_exact(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(max(4096, n - len(self.buf)))
            if not chunk:
                raise EOFError("socket closed")
            self.buf.extend(chunk)
        out = bytes(self.buf[:n])
        del self.buf[:n]
        return out

    def send_frame(self, opcode: int, payload: bytes, fin: bool = True):
        mask = os.urandom(4)
        b0 = (0x80 if fin else 0x00) | (opcode & 0x0F)
        n = len(payload)
        if n < 126:
            hdr = bytes((b0, 0x80 | n))
        elif n < 65536:
            hdr = struct.pack("!BBH", b0, 0x80 | 126, n)
        else:
            hdr = struct.pack("!BBQ", b0, 0x80 | 127, n)
        masked = bytes(b ^ mask[i & 3] for i, b in enumerate(payload))
        self.sock.sendall(hdr + mask + masked)

    def send_text(self, text: str):
        self.send_frame(0x1, text.encode("utf-8"), fin=True)

    def send_json(self, obj: dict):
        self.send_text(json.dumps(obj))

    def recv_frame(self, timeout: float = 5.0) -> tuple[int, bytes]:
        self.sock.settimeout(timeout)
        h = self._read_exact(2)
        op = h[0] & 0x0F
        ln = h[1] & 0x7F
        if ln == 126:
            ln = struct.unpack("!H", self._read_exact(2))[0]
        elif ln == 127:
            ln = struct.unpack("!Q", self._read_exact(8))[0]
        payload = self._read_exact(ln) if ln else b""
        return op, payload

    def close(self):
        try:
            self.send_frame(0x8, struct.pack("!H", 1000))
        except Exception:
            pass
        try:
            self.sock.close()
        except Exception:
            pass


# ------------------------------------------------------------------------------ Mock Mind Service HTTP server
class _MockMindHandler(http.server.BaseHTTPRequestHandler):
    chat_calls: list[dict] = []
    stats_calls: int = 0
    chat_delay: float = 0.0

    def log_message(self, fmt, *args):
        return

    def _send(self, code: int, obj: dict):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path.startswith("/stats"):
            type(self).stats_calls += 1
            self._send(200, {"hot": 3, "cold": 0, "brain": "pooled:rule", "ticks": 1, "failures": 0})
            return
        self._send(404, {"error": "not found"})

    def do_POST(self):
        clen = int(self.headers.get("Content-Length", "0"))
        body = json.loads((self.rfile.read(clen) if clen else b"{}").decode("utf-8") or "{}")
        if self.path == "/chat":
            if type(self).chat_delay > 0.0:
                time.sleep(type(self).chat_delay)
            type(self).chat_calls.append(body)
            self._send(200, {
                "reply": f"안녕하세요, {body.get('id')}입니다. 오늘 잘 지내시나요?",
                "knows": len(type(self).chat_calls) > 1,
                "memories": ["이전 대화 기억"],
            })
            return
        if self.path == "/tick":
            ids = body.get("ids") or []
            self._send(200, {i: {"thought": "날씨가 괜찮네요", "mood": 0.2, "memories": 1, "reflections": 0} for i in ids})
            return
        if self.path == "/observe":
            self._send(200, {"ok": True})
            return
        self._send(404, {"error": "not found"})


def _raw_http(
    host: str,
    port: int,
    raw_req: bytes,
    timeout: float = 5.0,
    half_close: bool = False,
) -> tuple[int, dict[str, str], bytes]:
    with socket.create_connection((host, port), timeout=timeout) as sock:
        sock.settimeout(timeout)
        sock.sendall(raw_req)
        if half_close:
            sock.shutdown(socket.SHUT_WR)
        chunks = []
        while True:
            try:
                data = sock.recv(4096)
            except socket.timeout:
                break
            if not data:
                break
            chunks.append(data)
    resp = b"".join(chunks)
    sep = resp.find(b"\r\n\r\n")
    if sep < 0:
        raise RuntimeError(f"incomplete HTTP response: {resp!r}")
    head_lines = resp[:sep].decode("iso-8859-1").split("\r\n")
    status = int(head_lines[0].split(" ")[1])
    hdrs: dict[str, str] = {}
    for line in head_lines[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            hdrs[k.strip().lower()] = v.strip()
    return status, hdrs, resp[sep + 4:]


def _http_req(url: str, method: str = "GET", body: dict | None = None, headers: dict[str, str] | None = None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    hdrs = dict(headers or {})
    if data is not None:
        hdrs.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5.0) as r:
            raw = r.read().decode("utf-8")
            return r.status, dict(r.headers), (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            parsed = json.loads(raw) if raw else None
        except Exception:
            parsed = raw
        return e.code, dict(e.headers), parsed


# ------------------------------------------------------------------------------ Part 1: TileIndex & Engine Tests
class TestSpatialFiltering(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reg = regions.synthetic(5, 5)
        cls.pop = population.build(cls.reg, 30_000, seed=77)
        cls.eng = Engine(cls.pop, Backend("numpy"), t_start=8.2 * 3600.0)
        cls.eng.run_until(8.35 * 3600.0)
        cls.full_idx = tiles.TileIndex(cls.eng)
        cls.occ = sorted(cls.full_idx.occupied(), key=lambda t: -t[2])

    def test_engine_positions_bit_identical_to_segments(self):
        sg = self.eng.segments()
        ref_x, ref_z = plans.lerp_position(self.eng.B, sg["fx"], sg["fz"], sg["tx"], sg["tz"], sg["t0"], sg["t1"], self.eng.now)
        got_x, got_z = self.eng.positions()
        self.assertTrue(np.array_equal(got_x, ref_x))
        self.assertTrue(np.array_equal(got_z, ref_z))

        ids = np.array([0, 7, 123, 9999], dtype=np.int64)
        sg_sub = self.eng.segments(ids)
        rx2, rz2 = plans.lerp_position(self.eng.B, sg_sub["fx"], sg_sub["fz"], sg_sub["tx"], sg_sub["tz"],
                                       sg_sub["t0"], sg_sub["t1"], self.eng.now + 30.0)
        gx2, gz2 = self.eng.positions(self.eng.now + 30.0, ids=ids)
        self.assertTrue(np.array_equal(gx2, rx2))
        self.assertTrue(np.array_equal(gz2, rz2))

    def test_for_tiles_dense_sparse_empty_ident_and_sampled_bit_identical(self):
        top_tx, top_tz, _ = self.occ[0]
        dense_nb = tiles.neighborhood(top_tx, top_tz, r=1)
        idx_dense = tiles.TileIndex.for_tiles(self.eng, dense_nb)
        self.assertIsNone(idx_dense.x)
        self.assertIsNone(idx_dense.z)
        self.assertEqual(
            tiles.encode_tiles(idx_dense, dense_nb, ident=True),
            tiles.encode_tiles(self.full_idx, dense_nb, ident=True),
        )
        # String keys accepted identically
        str_keys = [tiles.tile_key(tx, tz) for tx, tz in dense_nb]
        idx_str = tiles.TileIndex.for_tiles(self.eng, str_keys)
        self.assertEqual(
            tiles.encode_tiles(idx_str, dense_nb, ident=True, include="all"),
            tiles.encode_tiles(self.full_idx, dense_nb, ident=True, include="all"),
        )
        # Sparse multi-region tiles (non-rectangular set)
        sparse = [(tx, tz) for tx, tz, _ in (self.occ[0], self.occ[min(5, len(self.occ) - 1)], self.occ[-1])]
        idx_sparse = tiles.TileIndex.for_tiles(self.eng, sparse)
        self.assertEqual(
            tiles.encode_tiles(idx_sparse, sparse, ident=True),
            tiles.encode_tiles(self.full_idx, sparse, ident=True),
        )
        # F_SAMPLED cap hit
        self.assertEqual(
            tiles.encode_tiles(idx_dense, [(top_tx, top_tz)], include="all", max_records=12, ident=True),
            tiles.encode_tiles(self.full_idx, [(top_tx, top_tz)], include="all", max_records=12, ident=True),
        )
        # Empty want_keys and zero-match out-of-bounds tiles
        idx_empty = tiles.TileIndex.for_tiles(self.eng, [])
        self.assertEqual(len(idx_empty.order), 0)
        oob = [(9999, 9999), (-9999, -9999)]
        idx_oob = tiles.TileIndex.for_tiles(self.eng, oob)
        self.assertEqual(len(idx_oob.order), 0)
        self.assertEqual(
            tiles.encode_tiles(idx_oob, oob, ident=True),
            tiles.encode_tiles(self.full_idx, oob, ident=True),
        )

    def test_for_tiles_overlay_engine_bit_identical(self):
        view = minds_bridge.OverlayEngine(self.eng)
        top_tx, top_tz, _ = self.occ[0]
        ids = self.full_idx.slice(top_tx, top_tz)
        aid = int(ids[0])
        view.set_override({
            "agent": aid,
            "kind": "shop",
            "day": int(self.eng.now // plans.DAY),
            "t0": self.eng.now - 10.0,
            "t1": self.eng.now + 600.0,
            "segments": [{
                "fx": float(top_tx * 1000 + 250.0),
                "fz": float(top_tz * 1000 + 250.0),
                "tx": float(top_tx * 1000 + 450.0),
                "tz": float(top_tz * 1000 + 450.0),
                "t0": self.eng.now - 10.0,
                "t1": self.eng.now + 600.0,
                "act": plans.TRANSIT,
                "dest": plans.SHOP,
            }],
        })
        nb = tiles.neighborhood(top_tx, top_tz, r=1)
        self.assertEqual(
            tiles.encode_tiles(tiles.TileIndex.for_tiles(view, nb), nb, ident=True),
            tiles.encode_tiles(tiles.TileIndex(view), nb, ident=True),
        )

    def test_for_tiles_paths_raw_delta_and_auto_guard(self):
        if not (roadpath.DEFAULT_PATH.exists() and (roadpath.REPO / "public/chunks").is_dir()):
            self.skipTest("roadpath_korea.npz or public/chunks not present")
        pop_kr = population.build(regions.load_korea(), 50_000, seed=2026)
        eng_kr = Engine(pop_kr, Backend("numpy"), t_start=8 * 3600.0)
        nb = tiles.neighborhood(0, 0, r=1)
        full = tiles.TileIndex(eng_kr)
        for codec in ("raw", "delta"):
            rp_a = roadpath.RoadPaths()
            rp_b = roadpath.RoadPaths()
            idx_ring = tiles.TileIndex.for_tiles(eng_kr, nb, ring=tiles.PATH_RING)
            a = tiles.encode_tiles(idx_ring, nb, ident=True, paths=rp_a, path_tiles=True, path_codec=codec)
            b = tiles.encode_tiles(full, nb, ident=True, paths=rp_b, path_tiles=True, path_codec=codec)
            self.assertEqual(a, b, f"mismatch for path_codec={codec}")
        # Auto-guard when caller forgets ring=PATH_RING
        idx_noring = tiles.TileIndex.for_tiles(eng_kr, nb, ring=0)
        guarded = tiles.encode_tiles(idx_noring, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True, path_codec="delta")
        expected = tiles.encode_tiles(full, nb, ident=True, paths=roadpath.RoadPaths(), path_tiles=True, path_codec="delta")
        self.assertEqual(guarded, expected)

    def test_for_tiles_speedup_benchmark(self):
        pop_big = population.build(regions.synthetic(8, 8), 150_000, seed=9)
        eng_big = Engine(pop_big, Backend("numpy"), t_start=8.2 * 3600.0)
        want = tiles.neighborhood(0, 0, r=1)
        # Warm once
        tiles.TileIndex(eng_big)
        tiles.TileIndex.for_tiles(eng_big, want)
        t0 = time.perf_counter()
        full_i = tiles.TileIndex(eng_big)
        t_full = time.perf_counter() - t0
        t1 = time.perf_counter()
        fast_i = tiles.TileIndex.for_tiles(eng_big, want)
        t_fast = time.perf_counter() - t1
        self.assertEqual(
            tiles.encode_tiles(fast_i, want, ident=True),
            tiles.encode_tiles(full_i, want, ident=True),
        )
        self.assertLess(t_fast, t_full, f"expected for_tiles ({t_fast:.4f}s) faster than full ({t_full:.4f}s)")

    def test_occupied_top_fast_and_fallback_parity(self):
        expected = self.occ[:10]
        got_fast = tiles.occupied_top(self.eng, limit=10)
        got_cls = tiles.TileIndex.occupied_top(self.eng, limit=10)
        self.assertEqual(got_fast, expected)
        self.assertEqual(got_cls, expected)
        self.assertEqual(tiles.occupied_top(self.eng, limit=0), [])

        # Exercise span > _OCCUPIED_BINCOUNT_SPAN fallback branch explicitly
        old_span = tiles._OCCUPIED_BINCOUNT_SPAN
        try:
            tiles._OCCUPIED_BINCOUNT_SPAN = 1
            got_fallback = tiles.occupied_top(self.eng, limit=10)
            self.assertEqual(got_fallback, expected)
        finally:
            tiles._OCCUPIED_BINCOUNT_SPAN = old_span

    def test_tilehub_encode_changed_collect_and_minds_candidates_parity(self):
        hub = TileHub(self.eng, WorldClock(), push_every=1.0, ident=True)
        keys = [tiles.tile_key(tx, tz) for tx, tz, _ in self.occ[:4]]
        changed = hub.encode_changed(keys, 100.0)
        expected = tiles.encode_tiles(self.full_idx, [tiles.parse_key(k) for k in keys], ident=True)
        self.assertEqual(changed, expected)

        # TileHub.collect() parity
        hub2 = TileHub(self.eng, WorldClock(), push_every=1.0, ident=True)
        coords = [tiles.parse_key(k) for k in keys]
        hub2.subscribe("c1", coords)
        msgs = hub2.collect(100.0)
        self.assertEqual(len(msgs), len(coords))
        by_key = {tiles.tile_key(tiles.decode_tile(b)["tx"], tiles.decode_tile(b)["tz"]): b for _, b in msgs}
        self.assertEqual(by_key, expected)

        # MindsBridge.candidates() uses TileIndex.for_tiles cleanly
        mhub = minds_bridge.MindsTileHub(self.eng, WorldClock(), push_every=1.0)
        br = minds_bridge.MindsBridge(mhub, minds_bridge.MindClient("http://127.0.0.1:1"))
        cands = br.candidates(keys)
        self.assertIsInstance(cands, list)
        self.assertLessEqual(len(cands), br.l1_max)


# ------------------------------------------------------------------------------ Part 2: Profiles & Preflight Tests
class TestProfilesAndPreflight(unittest.TestCase):
    def test_rtx5080_profiles_and_16gb_budget_invariants(self):
        for name in ("rtx5080-balanced", "rtx5080-mega", "rtx5080-dev"):
            self.assertIn(name, backbone.PROFILES)
            p = backbone.PROFILES[name]
            resident_gb = (p["agents"] * 52) / (1024 ** 3)
            self.assertLess(resident_gb, p["est_vram_gb"])
            self.assertLess(p["est_vram_gb"], p["vram_limit_gb"])
            self.assertLess(p["vram_limit_gb"], backbone.RTX5080_TOTAL_VRAM_GB)
        # Balanced profile must leave >= 10 GB VRAM on 16 GB RTX 5080 for co-resident LLM
        bal = backbone.PROFILES["rtx5080-balanced"]
        self.assertGreaterEqual(backbone.RTX5080_TOTAL_VRAM_GB - bal["vram_limit_gb"], 10.0)
        self.assertEqual(bal["agents"], 2_000_000)
        self.assertTrue(bal["paths"])
        self.assertEqual(bal["path_codec"], "delta")
        self.assertEqual(backbone.PROFILES["rtx5080-mega"]["agents"], 10_000_000)

    def test_preflight_mock_cuda_success_and_memory_fraction(self):
        recorded = {}

        class _FakeTensor:
            def __init__(self, arr):
                self._a = arr

            def __add__(self, v):
                return _FakeTensor(self._a + v)

            def sum(self):
                return _FakeTensor(self._a.sum())

            def item(self):
                return int(self._a)

        fake_cuda = types.SimpleNamespace(
            is_available=lambda: True,
            get_device_name=lambda i=0: "NVIDIA GeForce RTX 5080",
            get_device_capability=lambda i=0: (12, 0),
            get_device_properties=lambda i=0: types.SimpleNamespace(total_memory=16 * 1024 ** 3),
            mem_get_info=lambda i=0: (15 * 1024 ** 3, 16 * 1024 ** 3),
            memory_allocated=lambda i=0: 0,
            memory_reserved=lambda i=0: 0,
            set_per_process_memory_fraction=lambda frac, i=0: recorded.update(frac=frac, dev=i),
            get_arch_list=lambda: ["sm_89", "sm_90", "sm_120"],
        )
        fake_torch = types.SimpleNamespace(
            __version__="2.7.0+cu128",
            version=types.SimpleNamespace(cuda="12.8"),
            cuda=fake_cuda,
            arange=lambda n, device=None: _FakeTensor(np.arange(n, dtype=np.int64)),
        )
        res = backbone.preflight_gpu(backend="torch", device="cuda", vram_limit_gb=5.0, torch_mod=fake_torch)
        self.assertTrue(res["ok"])
        self.assertEqual((res["backend"], res["device"]), ("torch", "cuda"))
        self.assertEqual(res["gpu"]["compute_cap"], "sm_120")
        self.assertAlmostEqual(recorded["frac"], 5.0 / 16.0, places=4)

    def test_preflight_sm120_missing_guidance_and_cpu_fallback(self):
        fake_cuda = types.SimpleNamespace(
            is_available=lambda: True,
            get_device_name=lambda i=0: "NVIDIA GeForce RTX 5080",
            get_device_capability=lambda i=0: (12, 0),
            get_device_properties=lambda i=0: types.SimpleNamespace(total_memory=16 * 1024 ** 3),
            mem_get_info=lambda i=0: (15 * 1024 ** 3, 16 * 1024 ** 3),
            memory_allocated=lambda i=0: 0,
            memory_reserved=lambda i=0: 0,
            set_per_process_memory_fraction=lambda frac, i=0: None,
            get_arch_list=lambda: ["sm_80", "sm_89"],  # missing sm_120
        )
        fake_torch = types.SimpleNamespace(
            __version__="2.5.1+cu124",
            version=types.SimpleNamespace(cuda="12.4"),
            cuda=fake_cuda,
            arange=lambda n, device=None: (_ for _ in ()).throw(RuntimeError("no kernel image is available")),
        )
        strict = backbone.preflight_gpu(backend="torch", device="cuda", allow_cpu_fallback=False, torch_mod=fake_torch)
        self.assertFalse(strict["ok"])
        self.assertIn("cu128", strict["guidance"])

        fb = backbone.preflight_gpu(backend="torch", device="cuda", allow_cpu_fallback=True, torch_mod=fake_torch)
        self.assertTrue(fb["ok"])
        self.assertTrue(fb["fallback"])
        self.assertEqual((fb["backend"], fb["device"]), ("numpy", None))
        self.assertIn("cu128", fb["guidance"])

    def test_preflight_nvidia_smi_when_no_torch(self):
        smi = lambda: {"source": "nvidia-smi", "name": "RTX 5080", "vram_total_mb": 16303.0,
                       "vram_free_mb": 15900.0, "vram_used_mb": 403.0, "compute_cap": "sm_120"}
        from unittest.mock import patch
        fake = types.SimpleNamespace(__version__="local-cpu", cuda=types.SimpleNamespace(is_available=lambda: False))
        with patch.dict(sys.modules, torch=fake):
            detected = backbone.preflight_gpu(backend="auto", device=None, nvidia_smi_fn=smi)
            res = backbone.preflight_gpu(backend="auto", device=None, torch_mod=None, nvidia_smi_fn=smi)
        self.assertEqual(detected["torch_version"], "local-cpu")
        self.assertIsNone(res["torch_version"])
        self.assertIn("not installed", res["guidance"])
        self.assertTrue(res["ok"])
        self.assertEqual(res["backend"], "numpy")
        self.assertEqual(res["gpu"]["compute_cap"], "sm_120")


# ------------------------------------------------------------------------------ Part 3: Live Loopback Server E2E
class TestLiveBackboneLoopback(unittest.TestCase):
    def _spawn_backbone(self, extra_args: list[str], env_extra: dict[str, str] | None = None, *, pipe=False):
        env = os.environ.copy()
        env["PYTHONPATH"] = RESEARCH_DIR + (os.pathsep + env["PYTHONPATH"] if env.get("PYTHONPATH") else "")
        if env_extra:
            env.update(env_extra)
        proc = start_service([BACKBONE_SCRIPT, *extra_args], stderr=subprocess.PIPE, env=env, pipe=pipe)
        try:
            line = ready_line(proc, "nationsim backbone listening ", 15.0)
            m = re.search(r"http://([^:\s]+):(\d+)\s+ws://([^:\s]+):(\d+)", line)
            self.assertIsNotNone(m, f"unexpected ready line: {line}")
            return proc, m.group(1), int(m.group(2)), line
        except BaseException:
            close_service(proc)
            raise

    def test_parent_pipe_flushes_checkpoint(self):
        with tempfile.TemporaryDirectory() as state:
            proc, _, _, _ = self._spawn_backbone([
                "--profile", "rtx5080-dev", "--backend", "numpy", "--synthetic", "2x2",
                "--agents", "64", "--port", "0", "--state-dir", state,
            ], pipe=True)
            try:
                self.assertIsNotNone(proc.stdin)
                request_stop(proc)
                self.assertEqual(proc.wait(timeout=5.0), 0)
                saved = json.loads((Path(state) / "backbone-state.json").read_text("utf-8"))
                self.assertEqual(saved["agents"], 64)
                self.assertEqual(list(Path(state).glob("*.tmp")), [])
            finally:
                close_service(proc)

    def test_full_http_ws_minds_idle_active_and_checkpoint(self):
        _MockMindHandler.chat_calls = []
        _MockMindHandler.stats_calls = 0
        mind_srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _MockMindHandler)
        mind_port = mind_srv.server_address[1]
        mind_thread = threading.Thread(target=mind_srv.serve_forever, daemon=True)
        mind_thread.start()

        with tempfile.TemporaryDirectory() as tmpdir:
            proc = None
            try:
                proc, host, port, ready_line = self._spawn_backbone([
                    "--profile", "rtx5080-dev",
                    "--synthetic", "4x4",
                    "--agents", "2000",
                    "--host", "127.0.0.1",
                    "--port", "0",
                    "--tick", "0.1",
                    "--idle-tick", "1.5",
                    "--rate", "5.0",
                    "--heartbeat", "2.0",
                    "--minds", f"http://127.0.0.1:{mind_port}",
                    "--state-dir", tmpdir,
                    "--checkpoint-every", "60.0",
                ])
                self.assertIn("profile=rtx5080-dev", ready_line)
                self.assertIn("agents=2000", ready_line)

                base = f"http://{host}:{port}"

                # 1. CORS OPTIONS preflight -> 204
                code, hdrs, _ = _http_req(f"{base}/api/world", method="OPTIONS")
                self.assertEqual(code, 204)
                self.assertEqual(hdrs.get("Access-Control-Allow-Origin"), "*")

                # 2. GET /healthz (idle before any WS client)
                code, hdrs, hz = _http_req(f"{base}/healthz")
                self.assertEqual(code, 200)
                self.assertTrue(hz["ok"])
                self.assertEqual(hz["mode"], "idle")
                self.assertEqual(hz["agents"], 2000)
                self.assertEqual(hz["clients"], 0)
                self.assertEqual(hdrs.get("Access-Control-Allow-Origin"), "*")

                # 3. GET /api/world
                code, _, wd = _http_req(f"{base}/api/world")
                self.assertEqual(code, 200)
                self.assertTrue(wd["estimated"])
                self.assertIn("disclaimer", wd)
                self.assertEqual(sum(wd["activities"].values()), 2000)
                self.assertGreater(len(wd["hot_tiles"]), 0)

                # 4. POST /api/chat -> proxies to mock mind-service
                code, _, ch = _http_req(f"{base}/api/chat", method="POST", body={"id": 0, "text": "안녕하세요"})
                self.assertEqual(code, 200)
                self.assertTrue(ch["ok"] and ch["available"] and ch["estimated"])
                self.assertEqual(ch["mind_id"], "nsim:0:0")
                self.assertIn("nsim:0:0", ch["reply"])

                # 5. Stdlib RFC 6455 WS on /ws + instant idle -> active transition
                ws = _MiniWSClient(host, port, "/ws")
                self.assertEqual(ws.status_code, 101)
                try:
                    # Wait briefly for active mode transition
                    deadline = time.monotonic() + 2.0
                    mode_seen = "idle"
                    while time.monotonic() < deadline:
                        _, _, hz2 = _http_req(f"{base}/healthz")
                        mode_seen = hz2["mode"]
                        if mode_seen == "active":
                            break
                        time.sleep(0.05)
                    self.assertEqual(mode_seen, "active")

                    # Ping -> Pong control frame
                    ws.send_frame(0x9, b"ping-rtx5080")
                    got_pong = False
                    # Subscribe to hottest tile using a fragmented text frame to test RFC 6455 fragmentation
                    hot_key = wd["hot_tiles"][0][0]
                    sub_bytes = json.dumps({"sub": [hot_key]}).encode("utf-8")
                    mid_pt = len(sub_bytes) // 2
                    ws.send_frame(0x1, sub_bytes[:mid_pt], fin=False)
                    ws.send_frame(0x0, sub_bytes[mid_pt:], fin=True)

                    ws.send_json({"agent": 0, "rid": 11})
                    ws.send_json({"world": 1, "rid": 12})
                    ws.send_json({"chat": {"id": 0, "text": "날씨 좋죠?"}, "rid": 13})
                    ws.send_json({"stats": 1})

                    got_tile = got_agent = got_world = got_chat = got_stats = False
                    t_end = time.monotonic() + 6.0
                    while time.monotonic() < t_end and not (got_pong and got_tile and got_agent and got_world and got_chat and got_stats):
                        op, payload = ws.recv_frame(timeout=3.0)
                        if op == 0xA and payload == b"ping-rtx5080":
                            got_pong = True
                        elif op == 0x2:
                            dec = tiles.decode_tile(payload)
                            self.assertEqual(tiles.tile_key(dec["tx"], dec["tz"]), hot_key)
                            got_tile = True
                        elif op == 0x1:
                            msg = json.loads(payload.decode("utf-8"))
                            if msg.get("rid") == 11 and "agent" in msg:
                                self.assertEqual(msg["agent"]["id"], 0)
                                got_agent = True
                            elif msg.get("rid") == 12 and "world" in msg:
                                self.assertTrue(msg["world"]["estimated"])
                                got_world = True
                            elif msg.get("rid") == 13 and "chat" in msg:
                                self.assertTrue(msg["chat"]["ok"])
                                self.assertTrue(msg["chat"]["knows"])
                                got_chat = True
                            elif "stats" in msg:
                                self.assertGreaterEqual(msg["stats"]["clients"], 1)
                                got_stats = True
                    self.assertTrue(got_pong, "missing pong")
                    self.assertTrue(got_tile, "missing binary NSIM tile")
                    self.assertTrue(got_agent, "missing agent reply")
                    self.assertTrue(got_world, "missing world reply")
                    self.assertTrue(got_chat, "missing chat reply")
                    self.assertTrue(got_stats, "missing stats reply")
                finally:
                    ws.close()

                # Also verify WS on "/" works and closing returns to idle
                ws_root = _MiniWSClient(host, port, "/")
                self.assertEqual(ws_root.status_code, 101)
                ws_root.close()

                deadline = time.monotonic() + 2.0
                while time.monotonic() < deadline:
                    _, _, hz3 = _http_req(f"{base}/healthz")
                    if hz3["mode"] == "idle" and hz3["clients"] == 0:
                        break
                    time.sleep(0.05)
                self.assertEqual(hz3["mode"], "idle")

                # GET /api/stats check
                code, _, st = _http_req(f"{base}/api/stats")
                self.assertEqual(code, 200)
                self.assertIn("tick_ms_p50", st)
                self.assertIn("tick_ms_p99", st)
                self.assertIn("checkpoint", st)
                self.assertTrue(st["minds"]["connected"])

                # 6. Clean exit 0 and atomic checkpoint verification
                request_stop(proc)
                rc = proc.wait(timeout=10.0)
                close_service(proc)
                proc = None
                self.assertEqual(rc, 0, f"expected clean exit 0, got {rc}")

                ckpt_file = Path(tmpdir) / "backbone-state.json"
                self.assertTrue(ckpt_file.exists(), "checkpoint file missing after shutdown")
                tmp_files = list(Path(tmpdir).glob("*.tmp"))
                self.assertEqual(tmp_files, [], f"stray .tmp files left behind: {tmp_files}")
                ckpt = json.loads(ckpt_file.read_text("utf-8"))
                self.assertEqual(ckpt["version"], 1)
                self.assertEqual(ckpt["agents"], 2000)
                self.assertTrue(ckpt["estimated"])
                self.assertGreaterEqual(ckpt["ticks"], 1)
            finally:
                close_service(proc)
                mind_srv.shutdown()
                mind_srv.server_close()

    def test_token_auth_and_offline_minds_503(self):
        secret = "unit-test-bearer-token-value"
        proc = None
        try:
            proc, host, port, _ = self._spawn_backbone([
                "--profile", "rtx5080-dev",
                "--synthetic", "3x3",
                "--agents", "500",
                "--host", "127.0.0.1",
                "--port", "0",
                "--token", secret,
            ])
            base = f"http://{host}:{port}"

            # /healthz reachable without token and never leaks token
            code, _, hz = _http_req(f"{base}/healthz")
            self.assertEqual(code, 200)
            self.assertTrue(hz["auth"])
            self.assertNotIn(secret, json.dumps(hz))

            # /api/world blocked without token -> 401
            code, _, _ = _http_req(f"{base}/api/world")
            self.assertEqual(code, 401)

            # /api/world allowed with Bearer header and with ?token=
            code, _, wd = _http_req(f"{base}/api/world", headers={"Authorization": f"Bearer {secret}"})
            self.assertEqual(code, 200)
            self.assertEqual(wd["agents"], 500)

            code, _, _ = _http_req(f"{base}/api/stats?token={secret}")
            self.assertEqual(code, 200)

            # POST /api/chat with no --minds configured -> clean 503 structured JSON
            code, _, ch = _http_req(
                f"{base}/api/chat",
                method="POST",
                body={"id": 1, "text": "hello"},
                headers={"Authorization": f"Bearer {secret}"},
            )
            self.assertEqual(code, 503)
            self.assertFalse(ch["ok"])
            self.assertFalse(ch["available"])
            self.assertEqual(ch["error"], "minds_unavailable")
            self.assertTrue(ch["estimated"])

            # WS upgrade blocked without token -> 401
            ws_bad = _MiniWSClient(host, port, "/ws")
            self.assertEqual(ws_bad.status_code, 401)
            ws_bad.close()

            # WS upgrade allowed with ?token= -> 101
            ws_ok = _MiniWSClient(host, port, f"/ws?token={secret}")
            self.assertEqual(ws_ok.status_code, 101)
            ws_ok.close()

            request_stop(proc)
            rc = proc.wait(timeout=10.0)
            close_service(proc)
            proc = None
            self.assertEqual(rc, 0)
        finally:
            close_service(proc)


# ------------------------------------------------------------------------------ Part 4: Hardening Regressions
class TestBackboneHardeningRegressions(unittest.TestCase):
    def _spawn(self, extra_args: list[str], env_extra: dict[str, str] | None = None):
        return TestLiveBackboneLoopback._spawn_backbone(self, extra_args, env_extra=env_extra)

    def test_stdlib_ws_close_returns_quickly_on_stuck_drain_and_locked_send(self):
        class _StuckWriter:
            def __init__(self, unblock_ev: asyncio.Event):
                self._ev = unblock_ev
                self.closed = False
                self.writes: list[bytes] = []

            def get_extra_info(self, key, default=None):
                return ("127.0.0.1", 55555) if key == "peername" else default

            def write(self, data: bytes):
                self.writes.append(data)

            async def drain(self):
                await self._ev.wait()

            def close(self):
                self.closed = True

        async def _run():
            ev1 = asyncio.Event()
            w1 = _StuckWriter(ev1)
            ws1 = backbone.StdlibWS(asyncio.StreamReader(), w1)
            t0 = time.monotonic()
            await ws1.close(1013, "slow client")
            dt1 = time.monotonic() - t0
            self.assertLess(dt1, 1.0, f"close() on stuck drain took {dt1:.3f}s")
            self.assertTrue(ws1.closed)
            self.assertTrue(w1.closed)

            # Also verify close() returns quickly when _send_lock is already held indefinitely
            ev2 = asyncio.Event()
            w2 = _StuckWriter(ev2)
            ws2 = backbone.StdlibWS(asyncio.StreamReader(), w2)
            await ws2._send_lock.acquire()
            try:
                t1 = time.monotonic()
                await ws2.close(1001, "server shutting down")
                dt2 = time.monotonic() - t1
                self.assertLess(dt2, 1.0, f"close() with held _send_lock took {dt2:.3f}s")
                self.assertTrue(ws2.closed)
                self.assertTrue(w2.closed)
            finally:
                ws2._send_lock.release()

        asyncio.run(_run())

    def test_rfc6455_framing_rejections_and_non_ascii_ws_key(self):
        secret = "rfc6455-test-token"
        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--synthetic", "3x3",
                "--agents", "400",
                "--host", "127.0.0.1",
                "--port", "0",
                "--token", secret,
            ])

            # 1. Non-ASCII Sec-WebSocket-Key -> HTTP 400 (never 500)
            bad_key_req = (
                f"GET /ws?token={secret} HTTP/1.1\r\n"
                f"Host: {host}:{port}\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                "Sec-WebSocket-Key: "
            ).encode("ascii") + b"\xff\xfe\r\nSec-WebSocket-Version: 13\r\n\r\n"
            status, _, _ = _raw_http(host, port, bad_key_req)
            self.assertEqual(status, 400)

            def _assert_close_1002(raw_frame: bytes, label: str):
                ws = _MiniWSClient(host, port, f"/ws?token={secret}")
                self.assertEqual(ws.status_code, 101, label)
                try:
                    ws.sock.sendall(raw_frame)
                    op, payload = ws.recv_frame(timeout=3.0)
                    self.assertEqual(op, 0x8, f"{label}: expected close frame, got opcode {op}")
                    self.assertGreaterEqual(len(payload), 2, f"{label}: missing close code")
                    close_code = struct.unpack("!H", payload[:2])[0]
                    self.assertEqual(close_code, 1002, f"{label}: expected 1002, got {close_code}")
                finally:
                    ws.close()

            # 2. Unmasked client text frame (MASK=0)
            unmasked_payload = b'{"stats":1}'
            _assert_close_1002(bytes((0x81, len(unmasked_payload))) + unmasked_payload, "unmasked frame")

            # 3. Masked frame with RSV1=1 (0xC1)
            mask = b"\x12\x34\x56\x78"
            masked_stats = bytes(b ^ mask[i & 3] for i, b in enumerate(unmasked_payload))
            _assert_close_1002(bytes((0xC1, 0x80 | len(unmasked_payload))) + mask + masked_stats, "RSV1=1")

            # 4. Fragmented Ping (FIN=0, opcode=0x9)
            ping_data = b"hi"
            masked_ping = bytes(b ^ mask[i & 3] for i, b in enumerate(ping_data))
            _assert_close_1002(bytes((0x09, 0x80 | len(ping_data))) + mask + masked_ping, "fragmented ping")

            # 5. 200-byte Ping (control payload > 125)
            big_ping = b"x" * 200
            masked_big = bytes(b ^ mask[i & 3] for i, b in enumerate(big_ping))
            _assert_close_1002(struct.pack("!BBH", 0x89, 0x80 | 126, len(big_ping)) + mask + masked_big, "200-byte ping")

            # 6. 64-bit payload length with MSB set (1 << 63)
            _assert_close_1002(struct.pack("!BBQ", 0x82, 0x80 | 127, 1 << 63) + mask, "64-bit MSB length")
        finally:
            close_service(proc)

    def test_non_ascii_auth_tokens_and_chunked_post_chat(self):
        secret = "chunked-auth-token"
        _MockMindHandler.chat_calls = []
        _MockMindHandler.stats_calls = 0
        _MockMindHandler.chat_delay = 0.0
        mind_srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _MockMindHandler)
        mind_port = mind_srv.server_address[1]
        threading.Thread(target=mind_srv.serve_forever, daemon=True).start()

        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--synthetic", "3x3",
                "--agents", "400",
                "--host", "127.0.0.1",
                "--port", "0",
                "--token", secret,
                "--minds", f"http://127.0.0.1:{mind_port}",
            ])

            # 1. Non-ASCII query token -> 401 (never 500)
            status, _, _ = _raw_http(
                host,
                port,
                f"GET /api/world?token=%ED%95%9C%EA%B8%80 HTTP/1.1\r\nHost: {host}:{port}\r\n\r\n".encode("ascii"),
            )
            self.assertEqual(status, 401)

            # 2. Non-ASCII Authorization Bearer header -> 401 (never 500)
            raw_bearer = (
                f"GET /api/world HTTP/1.1\r\nHost: {host}:{port}\r\nAuthorization: Bearer "
            ).encode("ascii") + b"\xc3\xa9\r\n\r\n"
            status, _, _ = _raw_http(host, port, raw_bearer)
            self.assertEqual(status, 401)

            # 3. POST /api/chat with Transfer-Encoding: chunked (multi-chunk + extension + trailer) -> 200
            p1 = b'{"id": 0, '
            p2 = '"text": "안녕하세요"}'.encode("utf-8")
            chunked_body = (
                f"{len(p1):x};ext=1\r\n".encode("ascii") + p1 + b"\r\n"
                + f"{len(p2):x}\r\n".encode("ascii") + p2 + b"\r\n"
                + b"0\r\nX-Trailer: ok\r\n\r\n"
            )
            chunked_req = (
                f"POST /api/chat HTTP/1.1\r\n"
                f"Host: {host}:{port}\r\n"
                f"Authorization: Bearer {secret}\r\n"
                "Content-Type: application/json\r\n"
                "Transfer-Encoding: chunked\r\n\r\n"
            ).encode("ascii") + chunked_body
            status, _, resp_body = _raw_http(host, port, chunked_req)
            self.assertEqual(status, 200, f"chunked POST /api/chat failed: {resp_body!r}")
            parsed = json.loads(resp_body.decode("utf-8"))
            self.assertTrue(parsed["ok"] and parsed["available"] and parsed["estimated"])
            self.assertEqual(parsed["mind_id"], "nsim:0:0")

            # 4. Malformed chunked framing -> 400
            bad_chunk_req = (
                f"POST /api/chat HTTP/1.1\r\n"
                f"Host: {host}:{port}\r\n"
                f"Authorization: Bearer {secret}\r\n"
                "Transfer-Encoding: chunked\r\n\r\n"
                "ZZZ\r\nhello\r\n0\r\n\r\n"
            ).encode("ascii")
            status, _, _ = _raw_http(host, port, bad_chunk_req)
            self.assertEqual(status, 400)

            # 5. Oversized chunked payload (> 65536) -> 413
            big_chunk_req = (
                f"POST /api/chat HTTP/1.1\r\n"
                f"Host: {host}:{port}\r\n"
                f"Authorization: Bearer {secret}\r\n"
                "Transfer-Encoding: chunked\r\n\r\n"
                "10001\r\n"
            ).encode("ascii")
            status, _, _ = _raw_http(host, port, big_chunk_req)
            self.assertEqual(status, 413)
        finally:
            close_service(proc)
            mind_srv.shutdown()
            mind_srv.server_close()

    def test_slow_minds_does_not_stall_sim_loop_during_periodic_checkpoint(self):
        _MockMindHandler.chat_calls = []
        _MockMindHandler.stats_calls = 0
        _MockMindHandler.chat_delay = 1.6
        mind_srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _MockMindHandler)
        mind_port = mind_srv.server_address[1]
        threading.Thread(target=mind_srv.serve_forever, daemon=True).start()

        with tempfile.TemporaryDirectory() as tmpdir:
            proc = None
            ws = None
            try:
                proc, host, port, _ = self._spawn([
                    "--profile", "rtx5080-dev",
                    "--synthetic", "3x3",
                    "--agents", "600",
                    "--host", "127.0.0.1",
                    "--port", "0",
                    "--tick", "0.1",
                    "--idle-tick", "2.0",
                    "--checkpoint-every", "1.0",
                    "--state-dir", tmpdir,
                    "--minds", f"http://127.0.0.1:{mind_port}",
                ])
                base = f"http://{host}:{port}"
                ws = _MiniWSClient(host, port, "/ws")
                self.assertEqual(ws.status_code, 101)

                # Wait until active mode is running
                deadline = time.monotonic() + 2.0
                while time.monotonic() < deadline:
                    _, _, hz = _http_req(f"{base}/healthz")
                    if hz["mode"] == "active":
                        break
                    time.sleep(0.05)

                # Fire 5 concurrent slow POST /api/chat requests saturating all 4 threads of http_pool
                results: list[int] = []

                def _slow_chat(idx: int):
                    c, _, _ = _http_req(f"{base}/api/chat", method="POST", body={"id": idx, "text": "hello"})
                    results.append(c)

                threads = [threading.Thread(target=_slow_chat, args=(i,)) for i in range(5)]
                for t in threads:
                    t.start()

                # Sample /api/stats across the periodic checkpoint window while slow chats hold http_pool
                time.sleep(0.15)
                _, _, st0 = _http_req(f"{base}/api/stats")
                prev_ticks = st0["sim_ticks"]
                max_stall_ticks = 0
                ckpt_seen_during_window = False
                for _ in range(7):
                    time.sleep(0.22)
                    _, _, st = _http_req(f"{base}/api/stats")
                    if st["sim_ticks"] == prev_ticks:
                        max_stall_ticks += 1
                    else:
                        max_stall_ticks = 0
                        prev_ticks = st["sim_ticks"]
                    if st["checkpoint"]["count"] >= 1:
                        ckpt_seen_during_window = True

                _, _, st_end = _http_req(f"{base}/api/stats")
                self.assertGreaterEqual(
                    st_end["sim_ticks"] - st0["sim_ticks"],
                    6,
                    f"sim_loop stalled during slow chats + checkpoint: {st0['sim_ticks']} -> {st_end['sim_ticks']}",
                )
                self.assertLessEqual(max_stall_ticks, 2, "sim_loop froze while http_pool was saturated")
                self.assertTrue(ckpt_seen_during_window or st_end["checkpoint"]["count"] >= 1,
                                "periodic checkpoint did not complete on dedicated ckpt_pool")

                for t in threads:
                    t.join(timeout=6.0)
                self.assertEqual(len(results), 5)
                self.assertTrue(all(code == 200 for code in results), f"unexpected chat codes: {results}")
            finally:
                if ws is not None:
                    ws.close()
                close_service(proc)
                _MockMindHandler.chat_delay = 0.0
                mind_srv.shutdown()
                mind_srv.server_close()

    def test_mid_work_idle_to_active_wakeup_race_and_sub_wakeup(self):
        reg = regions.synthetic(3, 3)
        pop = population.build(reg, 400, seed=19)
        eng = Engine(pop, Backend("numpy"), t_start=8.0 * 3600.0)
        hub = TileHub(eng, WorldClock(), push_every=0.2)

        async def _run():
            srv = backbone.BackboneServer(
                hub,
                profile="rtx5080-dev",
                tick_real_s=0.1,
                idle_tick_s=4.0,
                heartbeat_s=60.0,
            )
            srv._stop = asyncio.Event()
            srv._wake = asyncio.Event()

            orig_work = srv._work
            in_idle_work = threading.Event()
            active_tick_t: list[float] = []
            calls = {"n": 0}

            def _wrapped_work(game_s, keys, now_real):
                calls["n"] += 1
                if calls["n"] == 1:
                    in_idle_work.set()
                    time.sleep(0.15)
                elif srv.mode == "active":
                    active_tick_t.append(time.monotonic())
                return orig_work(game_s, keys, now_real)

            srv._work = _wrapped_work
            loop = asyncio.get_running_loop()
            sim_task = asyncio.ensure_future(srv._sim_loop())
            try:
                # Wait until _sim_loop is inside the first idle _work() call
                await loop.run_in_executor(None, lambda: in_idle_work.wait(2.0))
                self.assertTrue(in_idle_work.is_set(), "_sim_loop did not enter idle _work")

                # Connect Client #1 mid-_work() (the exact race window)
                t_connect = time.monotonic()
                srv._on_client_change(1)

                deadline = time.monotonic() + 1.5
                while not active_tick_t and time.monotonic() < deadline:
                    await asyncio.sleep(0.02)
                self.assertTrue(active_tick_t, "no active tick ran after mid-_work connect")
                elapsed = active_tick_t[0] - t_connect
                self.assertLess(elapsed, 0.5, f"mid-_work idle->active stalled for {elapsed:.3f}s (idle_tick_s=4.0)")

                # Also verify tile subscription wakes active sleep promptly (tick_real_s=3.0)
                srv.tick_real_s = 3.0
                await asyncio.sleep(0.15)
                before_sub = len(active_tick_t)
                t_sub = time.monotonic()
                srv.fan.subs["0_0"] = set()
                srv._on_tiles_changed()
                deadline2 = time.monotonic() + 1.5
                while len(active_tick_t) == before_sub and time.monotonic() < deadline2:
                    await asyncio.sleep(0.02)
                self.assertGreater(len(active_tick_t), before_sub, "tile sub did not wake active sleep")
                self.assertLess(active_tick_t[before_sub] - t_sub, 0.5, "tile sub wakeup stalled for tick_real_s")
            finally:
                srv.stop()
                sim_task.cancel()
                await asyncio.gather(sim_task, return_exceptions=True)
                srv.ckpt_pool.shutdown(wait=True, cancel_futures=True)
                srv.pool.shutdown(wait=True, cancel_futures=True)
                srv.http_pool.shutdown(wait=True, cancel_futures=True)

        asyncio.run(_run())

    def test_chat_invalid_ids_return_400_and_preserve_minds_connected(self):
        _MockMindHandler.chat_calls = []
        _MockMindHandler.stats_calls = 0
        _MockMindHandler.chat_delay = 0.0
        mind_srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _MockMindHandler)
        mind_port = mind_srv.server_address[1]
        threading.Thread(target=mind_srv.serve_forever, daemon=True).start()

        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--synthetic", "3x3",
                "--agents", "400",
                "--host", "127.0.0.1",
                "--port", "0",
                "--minds", f"http://127.0.0.1:{mind_port}",
            ])
            base = f"http://{host}:{port}"

            # Wait until initial _minds_probe_loop marks minds_connected == True
            deadline = time.monotonic() + 3.0
            connected = False
            while time.monotonic() < deadline:
                _, _, wd = _http_req(f"{base}/api/world")
                if wd["minds_connected"]:
                    connected = True
                    break
                time.sleep(0.05)
            self.assertTrue(connected, "mock mind-service did not become connected")

            for bad_id in ("", "   ", True, -1):
                code, _, res = _http_req(
                    f"{base}/api/chat",
                    method="POST",
                    body={"id": bad_id, "text": "hello"},
                )
                self.assertEqual(code, 400, f"expected 400 for id={bad_id!r}, got {code} ({res})")
                self.assertEqual(res["error"], "bad_request")
                self.assertFalse(res["ok"])

            # Non-finite float id (1e309 -> Infinity) must return strict JSON without Infinity
            raw_inf_req = urllib.request.Request(
                f"{base}/api/chat",
                data='{"id": 1e309, "text": "안녕"}'.encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with self.assertRaises(urllib.error.HTTPError) as inf_ctx:
                urllib.request.urlopen(raw_inf_req, timeout=5.0)
            self.assertEqual(inf_ctx.exception.code, 400)
            inf_body = inf_ctx.exception.read().decode("utf-8")
            self.assertNotIn("Infinity", inf_body)
            inf_parsed = json.loads(inf_body, parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c)))
            self.assertEqual(inf_parsed["error"], "bad_request")
            self.assertIsNone(inf_parsed["id"])

            _, _, wd_after = _http_req(f"{base}/api/world")
            self.assertTrue(wd_after["minds_connected"], "invalid chat ids must not poison minds_connected")
            self.assertEqual(_MockMindHandler.chat_calls, [], "invalid chat ids must not call mind-service")
        finally:
            close_service(proc)
            mind_srv.shutdown()
            mind_srv.server_close()

    def test_corrupt_checkpoint_logs_warning_and_rejects_bool_saved_utc_ms(self):
        # Case A: Corrupt JSON logs warning to stderr and boots cleanly
        with tempfile.TemporaryDirectory() as tmpdir1:
            ckpt1 = Path(tmpdir1) / "backbone-state.json"
            ckpt1.write_text("{CORRUPT_JSON!!!", encoding="utf-8")
            proc = None
            try:
                proc, host, port, _ = self._spawn([
                    "--profile", "rtx5080-dev",
                    "--backend", "numpy",
                    "--synthetic", "3x3",
                    "--agents", "300",
                    "--host", "127.0.0.1",
                    "--port", "0",
                    "--state-dir", tmpdir1,
                ])
                code, _, st = _http_req(f"http://{host}:{port}/api/stats")
                self.assertEqual(code, 200)
                self.assertIsNone(st["checkpoint"]["restored_from_utc_ms"])

                request_stop(proc)
                rc = proc.wait(timeout=10.0)
                stderr_text = proc.stderr.read()
                close_service(proc)
                proc = None
                self.assertEqual(rc, 0)
                self.assertIn("warning", stderr_text.lower(), f"expected warning in stderr, got: {stderr_text!r}")
                repaired = json.loads(ckpt1.read_text("utf-8"))
                self.assertEqual(repaired["version"], 1)
            finally:
                close_service(proc)

        # Case B: Boolean saved_utc_ms: true is rejected (restored_from_utc_ms is None)
        with tempfile.TemporaryDirectory() as tmpdir2:
            ckpt2 = Path(tmpdir2) / "backbone-state.json"
            ckpt2.write_text(json.dumps({"version": 1, "saved_utc_ms": True}), encoding="utf-8")
            proc = None
            try:
                proc, host, port, _ = self._spawn([
                    "--profile", "rtx5080-dev",
                    "--backend", "numpy",
                    "--synthetic", "3x3",
                    "--agents", "300",
                    "--host", "127.0.0.1",
                    "--port", "0",
                    "--state-dir", tmpdir2,
                ])
                code, _, st = _http_req(f"http://{host}:{port}/api/stats")
                self.assertEqual(code, 200)
                self.assertIsNone(st["checkpoint"]["restored_from_utc_ms"])

                request_stop(proc)
                rc = proc.wait(timeout=10.0)
                stderr_text = proc.stderr.read()
                close_service(proc)
                proc = None
                self.assertEqual(rc, 0)
                self.assertIn("warning", stderr_text.lower(), f"expected warning for bool saved_utc_ms: {stderr_text!r}")
            finally:
                close_service(proc)

    def test_chunked_truncated_eof_strict_rfc9112_and_unicode_chat_id(self):
        _MockMindHandler.chat_calls = []
        _MockMindHandler.stats_calls = 0
        _MockMindHandler.chat_delay = 0.0
        mind_srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _MockMindHandler)
        mind_port = mind_srv.server_address[1]
        threading.Thread(target=mind_srv.serve_forever, daemon=True).start()

        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--backend", "numpy",
                "--synthetic", "3x3",
                "--agents", "400",
                "--host", "127.0.0.1",
                "--port", "0",
                "--minds", f"http://127.0.0.1:{mind_port}",
            ])
            base = f"http://{host}:{port}"
            req_head = (
                f"POST /api/chat HTTP/1.1\r\n"
                f"Host: {host}:{port}\r\n"
                "Content-Type: application/json\r\n"
                "Transfer-Encoding: chunked\r\n\r\n"
            ).encode("ascii")

            # 1. All 5 half-closed (SHUT_WR) truncated chunked EOF cases -> HTTP 400 bad_chunked_encoding
            truncated_cases = (
                ("eof_mid_size", b"5"),
                ("eof_mid_data", b"a\r\nhello"),
                ("eof_missing_crlf", b"5\r\nhello"),
                ("eof_after_zero_chunk", b"5\r\nhello\r\n0\r\n"),
                ("eof_mid_trailer", b"5\r\nhello\r\n0\r\nX-Tr: 1\r\n"),
            )
            for label, body in truncated_cases:
                status, _, resp_body = _raw_http(host, port, req_head + body, half_close=True)
                self.assertEqual(status, 400, f"{label}: expected 400, got {status} ({resp_body!r})")
                parsed = json.loads(resp_body.decode("utf-8"))
                self.assertEqual(parsed.get("error"), "bad_chunked_encoding", f"{label}: {parsed}")

            # 2. Valid 20-byte JSON with malformed chunk-size lines or bare CR/LF in trailer -> HTTP 400
            valid_json = b'{"id":0,"text":"ok"}'
            self.assertEqual(len(valid_json), 0x14)
            bad_size_lines = (
                ("bare_lf", b"14\n\r\n"),
                ("bare_cr", b"14\r\r\n"),
                ("vertical_tab", b"14\x0b\r\n"),
                ("leading_space", b" 14\r\n"),
                ("leading_tab", b"\t14\r\n"),
                ("trailing_space_no_ext", b"14 \r\n"),
            )
            for label, size_line in bad_size_lines:
                payload = size_line + valid_json + b"\r\n0\r\n\r\n"
                status, _, resp_body = _raw_http(host, port, req_head + payload)
                self.assertEqual(status, 400, f"{label}: expected 400, got {status} ({resp_body!r})")
                parsed = json.loads(resp_body.decode("utf-8"))
                self.assertEqual(parsed.get("error"), "bad_chunked_encoding", f"{label}: {parsed}")

            bad_trailer = b"14\r\n" + valid_json + b"\r\n0\r\nX-Tr: a\nb\r\n\r\n"
            status, _, resp_body = _raw_http(host, port, req_head + bad_trailer)
            self.assertEqual(status, 400, f"bare_lf_trailer: got {status} ({resp_body!r})")
            self.assertEqual(json.loads(resp_body.decode("utf-8")).get("error"), "bad_chunked_encoding")

            # Valid optional BWS immediately before chunk extension -> HTTP 200
            valid_ext_payload = b"14 ;ext=1\r\n" + valid_json + b"\r\n0\r\n\r\n"
            status, _, resp_body = _raw_http(host, port, req_head + valid_ext_payload)
            self.assertEqual(status, 200, f"valid ext chunk failed: {status} ({resp_body!r})")
            ok_parsed = json.loads(resp_body.decode("utf-8"))
            self.assertTrue(ok_parsed["ok"] and ok_parsed["available"])
            self.assertEqual(ok_parsed["mind_id"], "nsim:0:0")

            # 3. Unsupported Transfer-Encoding codings -> HTTP 501
            for te_hdr in (
                "Transfer-Encoding: gzip\r\n",
                "Transfer-Encoding: chunked, gzip\r\n",
                "Transfer-Encoding: gzip\r\nTransfer-Encoding: chunked\r\n",
            ):
                raw_te = (
                    f"POST /api/chat HTTP/1.1\r\n"
                    f"Host: {host}:{port}\r\n"
                    f"{te_hdr}\r\n"
                ).encode("ascii")
                status, _, resp_body = _raw_http(host, port, raw_te)
                self.assertEqual(status, 501, f"TE {te_hdr!r}: expected 501, got {status} ({resp_body!r})")
                self.assertEqual(json.loads(resp_body.decode("utf-8")).get("error"), "unsupported_transfer_encoding")

            # 4. Unicode superscript digit id ("\u00b2") -> never 500 (handled as opaque mind id)
            code, _, res = _http_req(
                f"{base}/api/chat",
                method="POST",
                body={"id": "\u00b2", "text": "hello"},
            )
            self.assertNotEqual(code, 500)
            self.assertEqual(code, 200, f"unexpected status for superscript id: {code} ({res})")
            self.assertTrue(res["ok"])
            self.assertEqual(res["mind_id"], "\u00b2")
        finally:
            close_service(proc)
            mind_srv.shutdown()
            mind_srv.server_close()

    def test_sigterm_with_idle_half_open_http_socket_exits_promptly_and_checkpoints(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            proc = None
            idle_sock = None
            try:
                proc, host, port, _ = self._spawn([
                    "--profile", "rtx5080-dev",
                    "--backend", "numpy",
                    "--synthetic", "3x3",
                    "--agents", "300",
                    "--host", "127.0.0.1",
                    "--port", "0",
                    "--state-dir", tmpdir,
                    "--checkpoint-every", "60.0",
                ])

                # Open an idle half-open HTTP TCP socket holding incomplete headers
                idle_sock = socket.create_connection((host, port), timeout=5.0)
                idle_sock.sendall(b"GET /healthz HTTP/1.1\r\n")

                # Confirm server is up and accepted the socket before requesting shutdown
                code, _, hz = _http_req(f"http://{host}:{port}/healthz")
                self.assertEqual(code, 200)
                self.assertTrue(hz["ok"])

                t0 = time.monotonic()
                request_stop(proc)
                rc = proc.wait(timeout=5.0)
                elapsed = time.monotonic() - t0
                close_service(proc)
                proc = None

                self.assertEqual(rc, 0, f"expected clean exit 0, got {rc}")
                self.assertLess(elapsed, 3.0, f"Shutdown with idle HTTP socket took {elapsed:.3f}s (>= 3.0s)")

                ckpt_file = Path(tmpdir) / "backbone-state.json"
                self.assertTrue(ckpt_file.exists(), "backbone-state.json missing after shutdown")
                ckpt = json.loads(ckpt_file.read_text("utf-8"))
                self.assertEqual(ckpt["version"], 1)
                self.assertEqual(ckpt["agents"], 300)
            finally:
                if idle_sock is not None:
                    try:
                        idle_sock.close()
                    except Exception:
                        pass
                close_service(proc)

    def test_context_and_oracle_proxy_without_key_leak(self):
        from http.server import BaseHTTPRequestHandler, HTTPServer

        secret_key = "sk-ant-super-secret-do-not-leak-999"
        seen = {}

        class FakeClaudeHandler(BaseHTTPRequestHandler):
            def log_message(self, fmt, *args):
                return

            def do_POST(self):
                length = int(self.headers.get("Content-Length", "0"))
                body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
                seen["path"] = self.path
                seen["api_key"] = self.headers.get("x-api-key")
                seen["model"] = body.get("model")
                seen["system"] = body.get("system", "")
                out = json.dumps({
                    "model": body.get("model", "claude-sonnet-4-6"),
                    "content": [{"type": "text", "text": "한국 지역소멸과 수도권 격차를 실측과 추정으로 구분해 설명합니다."}],
                }).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(out)))
                self.end_headers()
                self.wfile.write(out)

        fake_srv = HTTPServer(("127.0.0.1", 0), FakeClaudeHandler)
        fake_port = fake_srv.server_address[1]
        t = threading.Thread(target=fake_srv.serve_forever, daemon=True)
        t.start()

        proc = None
        old_key = os.environ.get("ANTHROPIC_API_KEY")
        os.environ["ANTHROPIC_API_KEY"] = secret_key
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--backend", "numpy",
                "--synthetic", "2x2",
                "--agents", "120",
                "--host", "127.0.0.1",
                "--port", "0",
                "--oracle-provider", "anthropic",
                "--oracle-url", f"http://127.0.0.1:{fake_port}/v1/messages",
                "--oracle-model", "claude-sonnet-4-6",
            ])

            code, _, ctx = _http_req(f"http://{host}:{port}/api/context")
            self.assertEqual(code, 200)
            self.assertTrue(ctx["ok"])
            self.assertEqual(ctx["oracle"]["provider"], "claude")
            self.assertTrue(ctx["oracle"]["upstream_configured"])
            self.assertNotIn(secret_key, json.dumps(ctx))

            code, _, stats = _http_req(f"http://{host}:{port}/api/stats")
            self.assertEqual(code, 200)
            self.assertNotIn(secret_key, json.dumps(stats))

            code, _, res = _http_req(
                f"http://{host}:{port}/api/oracle",
                method="POST",
                body={"prompt": "한국의 핵심 구조 문제를 짚어 줘", "scope": "nation"},
            )
            self.assertEqual(code, 200)
            self.assertTrue(res["ok"])
            self.assertEqual(res["provider"], "claude")
            self.assertIn("실측과 추정", res["reply"])
            self.assertEqual(seen.get("api_key"), secret_key)
            self.assertNotIn(secret_key, json.dumps(res))
        finally:
            if old_key is None:
                os.environ.pop("ANTHROPIC_API_KEY", None)
            else:
                os.environ["ANTHROPIC_API_KEY"] = old_key
            close_service(proc)
            fake_srv.shutdown()
            fake_srv.server_close()

    def test_oracle_local_reply_and_snapshot_numeric_hardening(self):
        # 1. Direct unit check of _oracle_local_reply, _macro_summary, and _build_world_snapshot
        #    with hostile non-numeric, NaN, Inf, huge-int, and banned-punctuation inputs
        stub = backbone.BackboneServer.__new__(backbone.BackboneServer)
        stub._repo_context = {
            "koreaIssues": {
                "extinctionAndAging": {"measured": {"sigunguCount": 228, "extinctionRiskUnits": float("nan")}},
                "seoulCityStructure": {"measured": {"publicSafetyAndCareFacts": "bad"}},
            },
            "digitalTwin": {"measured": {"buildings": 10**400}},
        }
        stub._calibration_summary = lambda: {"cycles": "bad"}
        stub.hub = types.SimpleNamespace(
            engine=types.SimpleNamespace(n=400),
            agent_scale=1.0,
            clock=WorldClock(),
        )
        stub.sim = {"game_s": 43200.0}
        stub._activities = {"home": 200, "work": 200}
        stub.hot = []
        stub.minds_proxy = None
        stub.macro_client = None
        stub.mode = "idle"
        stub.profile = "rtx5080-dev"
        stub.coupler = types.SimpleNamespace(
            macro_state={
                "week": 5,
                "gameDay": 35,
                "city": {"economy": {"cpiYoY": float("nan"), "unemployment": 3.4}, "governance": {"sat": float("inf")}},
                "nation": {"economy": {"cpiYoY": 2.3, "rate": 10**400}, "governance": {"sat": True}},
                "demography": {
                    "nationalTfr": float("nan"),
                    "seoulTfr": 0.58,
                    "age65SharePct": float("inf"),
                    "extinctionRisk": {"units": 228, "riskUnits": 144, "highRiskUnits": "bad", "meanRiskIndex": float("nan")},
                },
            },
            sentiment={
                "sampleCount": "50",
                "meanMood": float("nan"),
                "lonelyRate": "bad",
                "stressRate": 10**400,
                "contacts": {
                    "totalPerDay": float("inf"),
                    "byLayer": {"household": float("nan"), "work": 1.5, "school": 10**400},
                    "tvdVsTargetShares": float("nan"),
                },
            },
            news=[],
            audit_report=None,
            panel_survey=None,
            cognition={
                "sampleCount": "48",
                "roles": {"neighbor_helper": 10, "bad\u2014role": float("nan")},
                "roleShares": {"neighbor_helper": float("inf"), "senior_care_ally": 10**400},
                "norms": {"mutual_aid": float("nan"), "senior_check_in": 0.61},
                "civicNorms": {"mutualAid": 0.58, "seniorCare": float("inf")},
                "replanCountTotal": 10**400,
                "replannedMinds": "bad",
                "replanRate": float("nan"),
                "lastShockTrigger": "heatwave\u2014alert",
            },
        )

        snap = stub._build_world_snapshot()
        # Strict JSON serialization with allow_nan=False must succeed
        snap_json = json.dumps(snap, allow_nan=False)
        self.assertIsNone(snap["macro_summary"]["seoul"]["cpiYoY"])
        self.assertEqual(snap["macro_summary"]["seoul"]["unemployment"], 3.4)
        self.assertIsNone(snap["macro_summary"]["nation"]["rate"])
        self.assertIsNone(snap["macro_summary"]["nation"]["sat"])
        self.assertIsNone(snap["macro_summary"]["demography"]["nationalTfr"])
        self.assertIsNone(snap["sentiment"]["lonelyRate"])
        self.assertIsNone(snap["sentiment"]["stressRate"])
        self.assertIsNone(snap["sentiment"]["contacts"]["totalPerDay"])
        self.assertIsNone(snap["sentiment"]["contacts"]["byLayer"]["household"])
        self.assertEqual(snap["sentiment"]["contacts"]["byLayer"]["work"], 1.5)
        self.assertEqual(snap["cognition_summary"]["sampleCount"], 48)
        self.assertIsNone(snap["cognition_summary"]["roleShares"]["neighbor_helper"])
        self.assertIsNone(snap["cognition_summary"]["roleShares"]["senior_care_ally"])
        self.assertIsNone(snap["cognition_summary"]["norms"]["mutual_aid"])
        self.assertEqual(snap["cognition_summary"]["norms"]["senior_check_in"], 0.61)
        self.assertIsNone(snap["cognition_summary"]["replanCountTotal"])
        self.assertNotIn("\u2014", snap["cognition_summary"]["lastShockTrigger"])
        self.assertNotIn("NaN", snap_json)
        self.assertNotIn("Infinity", snap_json)

        hostile_world = {
            "agents": 10**400,
            "agent_scale": "bad",
            "clock": {"hour": float("nan")},
            "activities": {"home": 10**400, "work": "bad"},
            "macro_summary": {
                "week": "bad",
                "seoul": {"cpiYoY": float("nan"), "unemployment": float("inf"), "sat": 62.0},
                "nation": {"cpiYoY": 2.3, "unemployment": "bad", "rate": 10**400},
                "activeShocks": "bad",
                "demography": {
                    "nationalTfr": float("nan"),
                    "seoulTfr": float("inf"),
                    "age65SharePct": "bad",
                    "youthRetentionIndex": 1.05,
                    "extinctionRiskUnits": 144,
                    "units": 228,
                    "highRiskUnits": 10**400,
                    "meanRiskIndex": float("nan"),
                },
            },
            "sentiment": {
                "sampleCount": "42",
                "meanMood": float("nan"),
                "lonelyRate": "bad",
                "stressRate": 10**400,
                "contacts": {
                    "totalPerDay": "4.81",
                    "byLayer": {"household": float("nan"), "work": 1.5, "school": "bad", "community": 10**400, "transit": 0.15},
                    "tvdVsTargetShares": float("inf"),
                },
            },
            "panel_summary": {
                "sampleCount": "30",
                "weightedLifeSat": float("nan"),
                "sdRatioVsRef": 10**400,
                "modeCollapseRisk": "low",
                "testRetestConsistency": float("inf"),
            },
            "cognition_summary": {
                "sampleCount": "48",
                "roleShares": {"neighbor_helper": float("nan"), "senior_care_ally": 10**400},
                "norms": {"mutual_aid": float("inf"), "senior_check_in": "bad"},
                "replanCountTotal": 10**400,
            },
            "audit_summary": {"status": "ok", "score": float("nan"), "gapCount": "bad"},
        }
        banned_prompt = "서울\u00b7수도권 \u2014 지역소멸 \u2013 진단"
        for scope in ("nation", "city", "repo"):
            reply = stub._oracle_local_reply(banned_prompt, scope, hostile_world)
            self.assertIsInstance(reply, str)
            self.assertGreater(len(reply), 20)
            self.assertIn("시민 인지 및 역할, 동적 재계획 [모형 추정", reply)
            for ch in ("\u2013", "\u2014", "\u00b7"):
                self.assertNotIn(ch, reply)
            self.assertNotIn("nan", reply.lower())
            self.assertNotIn("inf", reply.lower())

        # 2. Live loopback POST /api/oracle with banned punctuation in prompt -> HTTP 200 and clean reply
        #    and GET /api/cognition (503 when minds not configured, 400 on empty/banned-punct id)
        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--backend", "numpy",
                "--synthetic", "2x2",
                "--agents", "120",
                "--host", "127.0.0.1",
                "--port", "0",
                "--oracle-provider", "local",
            ])
            code, _, res = _http_req(
                f"http://{host}:{port}/api/oracle",
                method="POST",
                body={"prompt": banned_prompt, "scope": "nation"},
            )
            self.assertEqual(code, 200)
            self.assertTrue(res["ok"])
            for ch in ("\u2013", "\u2014", "\u00b7"):
                self.assertNotIn(ch, res["reply"])
            self.assertNotIn("nan", res["reply"].lower())
            self.assertNotIn("inf", res["reply"].lower())

            c503, _, r503 = _http_req(f"http://{host}:{port}/api/cognition")
            self.assertEqual(c503, 503)
            self.assertFalse(r503["ok"])
            self.assertEqual(r503["error"], "minds_not_configured")

            c400_empty, _, _ = _http_req(f"http://{host}:{port}/api/cognition?id=")
            self.assertEqual(c400_empty, 400)
            c400_ws, _, _ = _http_req(f"http://{host}:{port}/api/cognition?id=%20%20")
            self.assertEqual(c400_ws, 400)
            c400_punct, _, _ = _http_req(f"http://{host}:{port}/api/cognition?id=bad%E2%80%94id")
            self.assertEqual(c400_punct, 400)
        finally:
            close_service(proc)

        # 3. Direct unit check of _get_cognition_payload validation on whitespace, non-str, and banned punct
        stub.minds_url = "http://127.0.0.1:9999"
        stub.mind_social_client = types.SimpleNamespace(get_cognition=lambda _mid=None: {"ok": True})
        stub.http_pool = None

        async def _check_bad_mids():
            for bad in ("   ", "", 123, ["x"], "bad\u2014id", "bad\u2013id", "bad\u00b7id"):
                code, payload = await stub._get_cognition_payload(bad)
                self.assertEqual(code, 400, f"expected 400 for mid={bad!r}, got {code}")
                self.assertFalse(payload["ok"])
                self.assertEqual(payload["error"], "bad_request")
                self.assertTrue(payload["estimated"])

        asyncio.run(_check_bad_mids())

    def test_social_problems_policy_advise_and_oracle_enrichment(self):
        # 1. Strict _validate_policy_advise_payload parity checks
        self.assertIsNone(backbone._validate_policy_advise_payload({}))
        self.assertIsNone(backbone._validate_policy_advise_payload({"objective": "fertility", "weeks": 12, "maxCandidates": 6}))
        self.assertIsNone(
            backbone._validate_policy_advise_payload(
                {
                    "objective": "social_resilience",
                    "weeks": 8,
                    "packageIds": ["care_and_resilience"],
                    "customCandidates": [
                        {"id": "c1", "policy": {"seoul": {"wfh": 0.3, "share": {"safety": 0.25}}, "nation": {"share": {"welfare": 0.38}}}}
                    ],
                }
            )
        )
        # Explicit null on optional-nullable fields remains valid (parity with policy-advisor.mjs)
        self.assertIsNone(
            backbone._validate_policy_advise_payload(
                {"seed": None, "shocks": None, "packageIds": None, "customCandidates": None}
            )
        )
        bad_payloads = (
            {"weeks": 0},
            {"weeks": 27},
            {"weeks": True},
            {"weeks": None},
            {"maxCandidates": 0},
            {"maxCandidates": 9},
            {"maxCandidates": None},
            {"objective": "bogus"},
            {"objective": None},
            {"calibrationMode": "invalid"},
            {"calibrationMode": None},
            {"seed": 10**400},
            {"shocks": [{"kind": "heatwave"}] * 5},
            {"packageIds": ["unknown_pkg"]},
            {"packageIds": []},
            {"customCandidates": [{"id": "c1", "nameKo": None, "policy": {}}]},
            {"customCandidates": [{"id": "c1", "nameEn": None, "policy": {}}]},
            {"customCandidates": [{"id": "bad", "policy": {"seoul": {"share": {"welfare": 0.3}}}}]},
            {"customCandidates": [{"id": "bad2", "policy": {"seoul": {"unknownLever": 1}}}]},
            {"customCandidates": [{"id": "dup", "policy": {}}, {"id": "dup", "policy": {}}]},
            {"__proto__": {"polluted": 1}},
        )
        for bad in bad_payloads:
            err = backbone._validate_policy_advise_payload(bad)
            self.assertIsNotNone(err, f"expected validation error for {bad}")

        # 2. Oracle policy objective inference
        self.assertEqual(backbone._infer_oracle_policy_objective("저출산과 어린이집 대책은?"), "fertility")
        self.assertEqual(backbone._infer_oracle_policy_objective("물가와 월세 안정 방안"), "inflation")
        self.assertEqual(backbone._infer_oracle_policy_objective("독거노인 고립 해소 정책"), "isolation")
        self.assertEqual(backbone._infer_oracle_policy_objective("지방 소멸위험 대응"), "extinction_risk")
        self.assertEqual(backbone._infer_oracle_policy_objective("폭염 쉼터와 반지하 침수 대책"), "social_resilience")
        self.assertEqual(backbone._infer_oracle_policy_objective("파레토 최적 정책 비교"), "balanced")
        self.assertIsNone(backbone._infer_oracle_policy_objective("오늘 날씨가 맑네요"))

        # 3. Live loopback without macro configured: 503 on /api/social-problems & valid /api/policy/advise,
        #    400 on invalid /api/policy/advise, and graceful 200 on policy /api/oracle even when macro is offline!
        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--backend", "numpy",
                "--synthetic", "2x2",
                "--agents", "120",
                "--host", "127.0.0.1",
                "--port", "0",
                "--oracle-provider", "local",
            ])
            base = f"http://{host}:{port}"
            c_sp, _, r_sp = _http_req(f"{base}/api/social-problems")
            self.assertEqual(c_sp, 503)
            self.assertEqual(r_sp["error"], "macro_not_configured")

            c_pa400, _, r_pa400 = _http_req(
                f"{base}/api/policy/advise",
                method="POST",
                body={"weeks": 999},
            )
            self.assertEqual(c_pa400, 400)
            self.assertEqual(r_pa400["error"], "bad_request")

            # Explicit null fields must return HTTP 400 even when macro is unconfigured/offline
            for null_body in (
                {"weeks": None},
                {"maxCandidates": None},
                {"objective": None},
                {"calibrationMode": None},
                {"customCandidates": [{"id": "c1", "nameKo": None, "policy": {}}]},
                {"customCandidates": [{"id": "c1", "nameEn": None, "policy": {}}]},
            ):
                c_null, _, r_null = _http_req(
                    f"{base}/api/policy/advise",
                    method="POST",
                    body=null_body,
                )
                self.assertEqual(c_null, 400, f"expected HTTP 400 for {null_body}, got {c_null} ({r_null})")
                self.assertEqual(r_null["error"], "bad_request")

            c_pa503, _, r_pa503 = _http_req(
                f"{base}/api/policy/advise",
                method="POST",
                body={"objective": "balanced", "weeks": 6},
            )
            self.assertEqual(c_pa503, 503)
            self.assertEqual(r_pa503["error"], "macro_not_configured")

            c_orc, _, r_orc = _http_req(
                f"{base}/api/oracle",
                method="POST",
                body={"prompt": "저출산 정책 대안을 비교해 주세요", "scope": "nation"},
            )
            self.assertEqual(c_orc, 200)
            self.assertTrue(r_orc["ok"])
            self.assertNotIn("policy_advice", r_orc)

            # 4. Regression: POST /api/oracle with RFC 8259 overflow max_tokens (1e309 / -1e309 / Infinity / bool)
            #    must return HTTP 200 (never HTTP 500 OverflowError)
            for raw_json in (
                '{"prompt": "정책 알려줘", "max_tokens": 1e309}',
                '{"prompt": "정책 알려줘", "max_tokens": -1e309}',
                '{"prompt": "정책 알려줘", "max_tokens": Infinity}',
                '{"prompt": "정책 알려줘", "max_tokens": -Infinity}',
                '{"prompt": "정책 알려줘", "max_tokens": true}',
            ):
                req_raw = urllib.request.Request(
                    f"{base}/api/oracle",
                    data=raw_json.encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req_raw, timeout=5.0) as resp:
                    self.assertEqual(resp.status, 200)
                    parsed = json.loads(resp.read().decode("utf-8"))
                    self.assertTrue(parsed["ok"])

            # GET /api/news with overflow/invalid limit returns HTTP 200
            for lim in ("1e309", "-1e309", "Infinity", "bad"):
                c_news, _, r_news = _http_req(f"{base}/api/news?limit={lim}")
                self.assertEqual(c_news, 200)
                self.assertTrue(r_news["ok"])

            # 5. Offline validation parity: depth 11 and scrubText-normalized duplicate custom candidate IDs return HTTP 400 (not 503)
            deep_11: dict = {"x": 1}
            for _ in range(10):
                deep_11 = {"n": deep_11}
            for parity_bad in (
                {"customCandidates": [{"id": "a b", "policy": {}}, {"id": "a  b", "policy": {}}]},
                {"customCandidates": [{"id": "x" * 48 + "1", "policy": {}}, {"id": "x" * 48 + "2", "policy": {}}]},
                {"customCandidates": [{"id": "a\u2014b", "policy": {}}, {"id": "a,b", "policy": {}}]},
                {"customCandidates": [{"id": "a\u2013b", "policy": {}}, {"id": "a,b", "policy": {}}]},
                {"customCandidates": [{"id": "a\u00b7b", "policy": {}}, {"id": "a,b", "policy": {}}]},
                deep_11,
            ):
                self.assertIsNotNone(backbone._validate_policy_advise_payload(parity_bad))
                c_par, _, r_par = _http_req(f"{base}/api/policy/advise", method="POST", body=parity_bad)
                self.assertEqual(c_par, 400, f"expected HTTP 400 for {parity_bad}, got {c_par} ({r_par})")
                self.assertEqual(r_par["error"], "bad_request")
        finally:
            close_service(proc)

        # Direct unit check: _safe_int and WS _command/_ask with float('inf') / bool never raise OverflowError
        self.assertEqual(backbone._safe_int(float("inf"), 900), 900)
        self.assertEqual(backbone._safe_int(float("-inf"), 900), 900)
        self.assertEqual(backbone._safe_int(float("nan"), 900), 900)
        self.assertEqual(backbone._safe_int(True, 900), 900)
        self.assertEqual(backbone._safe_int("512", 900), 512)
        stub = backbone.BackboneServer.__new__(backbone.BackboneServer)
        stub.hot = [{"tile": "0_0", "agents": 10}]
        stub.coupler = types.SimpleNamespace(news=[], macro_state=None)
        ws_news = stub._command({"news": 1, "limit": float("inf")})
        self.assertTrue(ws_news["news"]["ok"])
        ws_hot = stub._command({"hot": float("inf")})
        self.assertEqual(len(ws_hot["hot"]), 1)
        ask_inf = asyncio.run(stub._ask({"agent": float("inf")}))
        self.assertEqual(ask_inf["error"], "bad id")
        ask_bool = asyncio.run(stub._ask({"agent": True}))
        self.assertEqual(ask_bool["error"], "bad id")

    def test_epidemiology_shock_parity_and_oracle_hardening(self):
        # 1. influenza_surge accepted in experiment, policy_advise, and shock validators
        self.assertIsNone(
            backbone._validate_experiment_payload(
                {
                    "weeks": 6,
                    "treatment": {
                        "shocks": [{"kind": "influenza_surge", "region": "서울", "severity": 0.7, "durationDays": 14}]
                    },
                }
            )
        )
        self.assertIsNone(
            backbone._validate_policy_advise_payload(
                {
                    "objective": "social_resilience",
                    "weeks": 6,
                    "shocks": [{"kind": "influenza_surge", "region": "서울", "severity": 0.7, "durationDays": 14}],
                }
            )
        )
        self.assertIsNone(backbone._validate_shock_payload({"kind": "influenza_surge", "region": "서울", "severity": 0.7}))
        self.assertIsNone(backbone._validate_shock_payload({"action": "clear_all"}))
        self.assertIsNone(backbone._validate_shock_payload({"action": "clear", "kind": "influenza_surge"}))

        for bad_shock in (
            {},
            {"kind": "bogus_flu"},
            {"action": "invalid"},
            {"kind": "influenza_surge", "severity": float("nan")},
            {"kind": "influenza_surge", "severity": float("inf")},
            {"kind": "influenza_surge", "__proto__": {"x": 1}},
        ):
            err = backbone._validate_shock_payload(bad_shock)
            self.assertIsNotNone(err, f"expected shock validation error for {bad_shock}")
            for ch in ("\u2013", "\u2014", "\u00b7"):
                self.assertNotIn(ch, err)

        # 2. Oracle public-health / flu / hospital-surge / heat-cold illness routing to social_resilience
        for prompt in (
            "서울 독감 유행과 응급실 병상 대응은?",
            "온열질환과 한랭질환 취약계층 보호 대책",
            "flu outbreak hospital surge vaccination response",
            "heat illness and cold illness public health burden",
        ):
            self.assertEqual(backbone._infer_oracle_policy_objective(prompt), "social_resilience")

        # 3. Hostile NaN/Inf/huge/banned-punctuation epidemiology state in _macro_summary & _oracle_local_reply
        stub = backbone.BackboneServer.__new__(backbone.BackboneServer)
        stub.coupler = types.SimpleNamespace(
            macro_state={
                "week": 4,
                "gameDay": 28,
                "city": {"economy": {"cpiYoY": 2.4, "unemployment": 3.5}, "governance": {"sat": 61.0, "approval": 0.6}},
                "nation": {"economy": {"cpiYoY": 2.4, "unemployment": 3.5, "rate": 2.5}, "governance": {"sat": 60.0}},
                "epidemiology": {
                    "seoul": {
                        "rEff": float("nan"),
                        "iliPer1000": float("inf"),
                        "epidemicThresholdPer1000": 8.6,
                        "erSurgeUtilizationPct": 10**400,
                        "absenteeismSharePct": "bad",
                        "vaccinatedSharePct": 38.5,
                        "temperatureIllnessIndex": 14.2,
                        "topHubGu": "중구\u2014도심",
                        "topResidentialLagGu": "은평구\u00b7외곽",
                    },
                    "nation": {"rEff": 1.05, "iliPer1000": 11.4},
                },
            },
            sentiment=None,
            panel_survey=None,
            cognition=None,
            audit_report=None,
            news=[],
        )
        stub._calibration_summary = lambda: None
        msum = stub._macro_summary()
        self.assertIsInstance(msum.get("epidemiology"), dict)
        json.dumps(msum, allow_nan=False)
        self.assertIsNone(msum["epidemiology"]["rEff"])
        self.assertIsNone(msum["epidemiology"]["iliPer1000"])
        self.assertIsNone(msum["epidemiology"]["erSurgeUtilizationPct"])
        self.assertEqual(msum["epidemiology"]["vaccinatedSharePct"], 38.5)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, msum["epidemiology"]["topHubGu"])
            self.assertNotIn(ch, msum["epidemiology"]["topResidentialLagGu"])

        stub._repo_context = {}
        reply = stub._oracle_local_reply(
            prompt="독감 대응",
            scope="city",
            world={"agents": 4000, "clock": {"day": 1, "hhmm": "09:00"}, "macro_summary": msum},
        )
        self.assertIn("공중보건, 역학 [모형 추정]", reply)
        self.assertNotIn("nan", reply.lower())
        self.assertNotIn("inf", reply.lower())
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, reply)

        # 4. Live loopback without --macro: offline 400 shock parity & 503 /api/epidemiology
        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--backend", "numpy",
                "--synthetic", "2x2",
                "--agents", "120",
                "--host", "127.0.0.1",
                "--port", "0",
                "--oracle-provider", "local",
            ])
            base = f"http://{host}:{port}"
            c_epi, _, r_epi = _http_req(f"{base}/api/epidemiology")
            self.assertEqual(c_epi, 503)
            self.assertEqual(r_epi["error"], "macro_not_configured")

            c_bad, _, r_bad = _http_req(f"{base}/api/shock", method="POST", body={"kind": "bogus_flu"})
            self.assertEqual(c_bad, 400)
            self.assertEqual(r_bad["error"], "bad_request")

            c_ok, _, r_ok = _http_req(
                f"{base}/api/shock",
                method="POST",
                body={"kind": "influenza_surge", "region": "서울", "severity": 0.6},
            )
            self.assertEqual(c_ok, 503)
            self.assertEqual(r_ok["error"], "macro_not_configured")

            c_orc, _, r_orc = _http_req(
                f"{base}/api/oracle",
                method="POST",
                body={"prompt": "서울 독감 유행과 응급실 병상 대응은?", "scope": "city"},
            )
            self.assertEqual(c_orc, 200)
            self.assertTrue(r_orc["ok"])
        finally:
            close_service(proc)

    def test_epidemiology_iteration2_hardening(self):
        import asyncio

        # 1. Shock action/kind parity with JS applyShock
        self.assertIsNone(backbone._validate_shock_payload({"action": " " * 30 + "clear_all"}))
        self.assertIsNone(backbone._validate_shock_payload({"kind": " " * 25 + "influenza_surge", "severity": 0.6}))
        for bad in (
            {"action": "", "kind": "influenza_surge"},
            {"action": "   ", "kind": "influenza_surge"},
            {"action": None, "kind": "influenza_surge"},
            {"action": True, "kind": "influenza_surge"},
            {"action": "delete", "kind": "influenza_surge"},
        ):
            self.assertIsNotNone(backbone._validate_shock_payload(bad), f"must reject {bad!r}")

        # 2. Huge non-string topHubGu / topResidentialLagGu (10**5000) never raises ValueError
        stub = backbone.BackboneServer.__new__(backbone.BackboneServer)
        stub.coupler = types.SimpleNamespace(
            macro_state={
                "week": 2,
                "gameDay": 14,
                "epidemiology": {
                    "seoul": {
                        "rEff": float("nan"),
                        "iliPer1000": float("inf"),
                        "topHubGu": 10**5000,
                        "topResidentialLagGu": 10**5000,
                    },
                },
            },
            sentiment=None,
            panel_survey=None,
            cognition=None,
            audit_report=None,
            news=[],
        )
        stub._calibration_summary = lambda: None
        msum = stub._macro_summary()
        self.assertIsNone(msum["epidemiology"]["topHubGu"])
        self.assertIsNone(msum["epidemiology"]["topResidentialLagGu"])
        json.dumps(msum, allow_nan=False)

        # 3. _format_oracle_policy_advice scrubs banned punctuation & huge non-string IDs
        block, summary = stub._format_oracle_policy_advice({
            "ok": True,
            "objective": "social_resilience",
            "weeks": 4,
            "candidateCount": 2,
            "paretoCount": 2,
            "paretoFrontier": [{"id": "pkg\u20141"}, {"id": "pkg\u00b72"}, {"id": 10**5000}],
            "recommended": {
                "id": "pkg\u20141\u2013a\u00b7b",
                "nameKo": "패키지\u20141",
                "nameEn": "Pkg\u20131",
                "tradeOffs": {"cpiYoY": 2.4},
            },
        })
        self.assertIsInstance(block, str)
        self.assertIsInstance(summary, dict)
        serialized = json.dumps({"block": block, "summary": summary}, ensure_ascii=False, allow_nan=False)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, serialized)
        self.assertEqual(len(summary["paretoFrontierIds"]), 2)

        # 4. _get_epidemiology_payload and _send_http_json sanitize NaN/Inf under allow_nan=False
        stub.macro_url = "http://127.0.0.1:8788"
        stub.macro_client = object()
        code, epi_payload = asyncio.run(stub._get_epidemiology_payload())
        self.assertEqual(code, 200)
        self.assertIsNone(epi_payload["seoul"]["rEff"])
        self.assertIsNone(epi_payload["seoul"]["iliPer1000"])
        json.dumps(epi_payload, allow_nan=False)

        written = bytearray()

        class _FakeWriter:
            def write(self, data):
                written.extend(data)

            async def drain(self):
                return None

        asyncio.run(stub._send_http_json(_FakeWriter(), 200, {"ok": True, "bad": float("nan"), "inf": float("inf")}))
        body_bytes = bytes(written).split(b"\r\n\r\n", 1)[1]

        def _reject_const(tok):
            raise ValueError(f"non-RFC8259 constant: {tok}")

        parsed = json.loads(body_bytes.decode("utf-8"), parse_constant=_reject_const)
        self.assertEqual(parsed, {"ok": True, "bad": None, "inf": None})

    def test_climate_energy_parity_oracle_and_hardening(self):
        """Wave 2: fine_dust/cold_wave/climate_energy parity, Oracle routing, hostile sanitization, and offline 503/400."""
        # 1. Validator parity across experiment, policy advise, and shock validators
        self.assertIn("fine_dust", backbone._EXPERIMENT_SHOCK_KINDS)
        self.assertIn("cold_wave", backbone._EXPERIMENT_SHOCK_KINDS)
        self.assertIn("climate_energy", backbone._POLICY_ADVISE_OBJECTIVES)
        self.assertIn("clean_grid_and_cool_city", backbone._POLICY_ADVISE_PACKAGE_IDS)

        self.assertIsNone(backbone._validate_shock_payload({"kind": "fine_dust", "region": "서울", "severity": 0.8, "durationDays": 7}))
        self.assertIsNone(backbone._validate_shock_payload({"kind": " cold_wave ", "region": "all", "severity": 0.7}))
        self.assertIsNotNone(backbone._validate_shock_payload({"kind": "bogus_dust"}))
        self.assertIsNotNone(backbone._validate_shock_payload({"action": "", "kind": "fine_dust"}))
        self.assertIsNotNone(backbone._validate_shock_payload({"action": None, "kind": "fine_dust"}))
        self.assertIsNotNone(backbone._validate_shock_payload({"action": True, "kind": "fine_dust"}))

        self.assertIsNone(backbone._validate_policy_advise_payload({
            "objective": "climate_energy",
            "weeks": 6,
            "maxCandidates": 5,
            "packageIds": ["clean_grid_and_cool_city"],
            "shocks": [{"kind": "fine_dust", "region": "서울", "severity": 0.75}],
        }))
        self.assertIsNotNone(backbone._validate_policy_advise_payload({
            "objective": "climate_energy",
            "packageIds": ["bogus_climate_pkg"],
        }))
        bad_obj_err = backbone._validate_policy_advise_payload({"objective": "bogus_climate"})
        self.assertIsNotNone(bad_obj_err)
        self.assertIn("climate_energy", bad_obj_err)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, bad_obj_err)

        # 2. Oracle routing: climate/UHI/PM2.5/power-grid -> climate_energy without breaking social_resilience
        for p in (
            "서울 도시열섬과 초미세먼지 대응 정책을 비교해 주세요",
            "폭염전력 예비율 급락 시 정전 예방과 재생에너지 전환 방안",
            "Analyze Seoul UHI heat island, PM2.5 air quality, and power grid reserve margin",
            "How can we reduce grid carbon intensity and boost clean energy?",
        ):
            self.assertEqual(backbone._infer_oracle_policy_objective(p), "climate_energy", f"expected climate_energy for: {p}")
        self.assertEqual(backbone._infer_oracle_policy_objective("폭염 쉼터와 반지하 침수 대책"), "social_resilience")
        self.assertEqual(backbone._infer_oracle_policy_objective("온열질환과 한랭질환 취약계층 보호 대책"), "social_resilience")
        self.assertIsNone(backbone._infer_oracle_policy_objective("오늘 날씨가 맑네요"))

        # 3. Hostile NaN/Inf/10**5000/banned-punctuation sanitization across _macro_summary, _oracle_local_reply, _format_oracle_policy_advice, _get_climate_energy_payload, WS
        stub = backbone.BackboneServer.__new__(backbone.BackboneServer)
        stub.macro_url = "http://127.0.0.1:8788"
        stub.macro_client = object()
        stub.http_pool = None
        stub.coupler = types.SimpleNamespace(
            macro_state={
                "week": 3,
                "city": {"economy": {"cpiYoY": 2.4}, "governance": {"sat": 61.0}},
                "nation": {"economy": {"cpiYoY": 2.3}, "governance": {"sat": 59.0}},
                "climateEnergy": {
                    "schema": "koop-climate-energy-live-v1",
                    "guCount": 25,
                    "sidoCount": 17,
                    "seoul": {
                        "uhiMeanAnomalyC": float("nan"),
                        "uhiMaxAnomalyC": float("inf"),
                        "pm25UgM3": 10**5000,
                        "pm25BandKo": "보통\u2014테스트",
                        "pm25BandEn": 10**5000,
                        "hottestGu": "중구\u00b7핵심",
                        "coolestGu": 10**5000,
                        "worstPm25Gu": "강남구\u2013역삼",
                        "airQualityAlertActive": False,
                    },
                    "grid": {
                        "peakLoadGw": float("-inf"),
                        "supplyCapacityGw": 106.5,
                        "reserveMarginPct": float("nan"),
                        "reserveStatus": "normal\u2013ok",
                        "reserveStatusKo": "정상\u00b7안정",
                        "renewableSharePct": 11.2,
                        "carbonIntensityGPerKwh": 412.0,
                    },
                    "nation": {"pm25UgM3": 17.4},
                    "estimated": True,
                },
            },
            audit_report=None,
            news=None,
            calibration=None,
        )
        msum = stub._macro_summary()
        self.assertIn("climateEnergy", msum)
        ce_sum = msum["climateEnergy"]
        self.assertIsNone(ce_sum["uhiMeanAnomalyC"])
        self.assertIsNone(ce_sum["pm25UgM3"])
        self.assertIsNone(ce_sum["peakLoadGw"])
        self.assertIsNone(ce_sum["coolestGu"])
        self.assertIsNone(ce_sum["pm25BandEn"])
        msum_json = json.dumps(msum, ensure_ascii=False, allow_nan=False)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, msum_json)

        # _oracle_local_reply with climateEnergy block
        import asyncio
        stub._repo_context = {}
        stub._calibration_summary = lambda: {}
        reply = stub._oracle_local_reply(
            prompt="전력망 예비율 현황 알려줘",
            scope="city",
            world={"agents": 4000, "clock": {"day": 1, "hhmm": "09:00"}, "macro_summary": msum},
        )
        self.assertIn("기후, 대기질, 전력망 [모형 추정]:", reply)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, reply)
        self.assertNotIn("nan", reply.lower())
        self.assertNotIn("inf", reply.lower())

        # _format_oracle_policy_advice with climate_energy deltas & hostile fields
        block, summary = stub._format_oracle_policy_advice({
            "ok": True,
            "objective": "climate_energy",
            "weeks": 6,
            "candidateCount": 6,
            "paretoCount": 2,
            "paretoFrontier": [{"id": "clean_grid_and_cool_city\u20141"}, {"id": 10**5000}],
            "recommended": {
                "id": "clean_grid_and_cool_city\u00b7v1",
                "nameKo": "전력망 안정\u2014저열섬",
                "nameEn": "Clean Grid\u2013City",
                "tradeOffs": {
                    "cpiYoY": 2.3,
                    "cpiYoYDelta": 0.02,
                    "gridReserveMarginPctDelta": 3.4,
                    "seoulPm25UgM3Delta": -2.8,
                    "carbonIntensityGPerKwhDelta": -18.5,
                    "seoulUhiAnomalyCDelta": float("nan"),
                },
            },
        })
        self.assertIn("전력예비율 변화", block)
        self.assertEqual(summary["recommended"]["tradeOffs"]["gridReserveMarginPctDelta"], 3.4)
        self.assertIsNone(summary["recommended"]["tradeOffs"]["seoulUhiAnomalyCDelta"])
        adv_json = json.dumps({"block": block, "summary": summary}, ensure_ascii=False, allow_nan=False)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, adv_json)

        # _get_climate_energy_payload and WS {"climate_energy": 1} sanitize NaN/Inf/10**5000, -0.0, and banned punctuation
        stub.coupler.macro_state["climateEnergy"]["seoul"]["outdoorActivityModifier"] = -0.0
        stub.coupler.macro_state["climateEnergy"]["grid"]["storageSharePct"] = -0.0
        code, ce_http = asyncio.run(stub._get_climate_energy_payload())
        self.assertEqual(code, 200)
        self.assertIsNone(ce_http["seoul"]["uhiMeanAnomalyC"])
        self.assertIsNone(ce_http["seoul"]["pm25UgM3"])
        self.assertIsNone(ce_http["grid"]["peakLoadGw"])
        self.assertEqual(math.copysign(1.0, ce_http["seoul"]["outdoorActivityModifier"]), 1.0)
        self.assertEqual(math.copysign(1.0, ce_http["grid"]["storageSharePct"]), 1.0)
        ce_http_wire = json.dumps(ce_http, ensure_ascii=False, allow_nan=False)
        self.assertNotIn("-0.0", ce_http_wire)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, ce_http_wire)

        ws_ce = stub._command({"climate_energy": 1, "rid": 77})
        self.assertEqual(ws_ce["rid"], 77)
        self.assertTrue(ws_ce["climate_energy"]["ok"])
        self.assertIsNone(ws_ce["climate_energy"]["seoul"]["uhiMeanAnomalyC"])
        self.assertEqual(math.copysign(1.0, ws_ce["climate_energy"]["seoul"]["outdoorActivityModifier"]), 1.0)
        self.assertEqual(math.copysign(1.0, ws_ce["climate_energy"]["grid"]["storageSharePct"]), 1.0)
        ws_ce_wire = json.dumps(ws_ce, ensure_ascii=False, allow_nan=False)
        self.assertNotIn("-0.0", ws_ce_wire)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, ws_ce_wire)

        # 4. Live loopback without --macro: 503 offline vs 400 invalid
        proc = None
        try:
            proc, host, port, _ = self._spawn([
                "--profile", "rtx5080-dev",
                "--backend", "numpy",
                "--synthetic", "2x2",
                "--agents", "120",
                "--host", "127.0.0.1",
                "--port", "0",
                "--oracle-provider", "local",
            ])
            base = f"http://{host}:{port}"
            st_ce, _, j_ce = _http_req(f"{base}/api/climate-energy")
            self.assertEqual(st_ce, 503)
            self.assertEqual(j_ce["error"], "macro_not_configured")

            st_sh_ok, _, _ = _http_req(f"{base}/api/shock", method="POST", body={"kind": "fine_dust", "severity": 0.8})
            self.assertEqual(st_sh_ok, 503)
            st_sh_cold, _, _ = _http_req(f"{base}/api/shock", method="POST", body={"kind": "cold_wave", "severity": 0.7})
            self.assertEqual(st_sh_cold, 503)
            st_sh_bad, _, _ = _http_req(f"{base}/api/shock", method="POST", body={"kind": "bogus_dust"})
            self.assertEqual(st_sh_bad, 400)

            st_pa_ok, _, _ = _http_req(f"{base}/api/policy/advise", method="POST", body={"objective": "climate_energy", "weeks": 4})
            self.assertEqual(st_pa_ok, 503)
            st_pa_bad, _, _ = _http_req(f"{base}/api/policy/advise", method="POST", body={"objective": "bogus_climate"})
            self.assertEqual(st_pa_bad, 400)

            st_or, _, j_or = _http_req(f"{base}/api/oracle", method="POST", body={"prompt": "전력예비율과 미세먼지 대응책 알려줘", "scope": "city"})
            self.assertEqual(st_or, 200)
            self.assertTrue(j_or["ok"])
        finally:
            close_service(proc)

    def test_wave3_housing_transit_parity_oracle_and_hardening(self):
        """Wave 3: port_disruption parity (10 kinds), housing/transit HTTP/WS/Oracle enrichment, routing preservation, hostile sanitization."""
        import asyncio
        import math
        import types

        # 1. port_disruption accepted across shock/experiment/policy-advise validators (10 shock kinds)
        self.assertEqual(len(backbone._EXPERIMENT_SHOCK_KINDS), 10)
        self.assertIn("port_disruption", backbone._EXPERIMENT_SHOCK_KINDS)
        self.assertIsNone(backbone._validate_shock_payload({"kind": "port_disruption", "region": "부산", "severity": 0.85, "durationDays": 14}))
        self.assertIsNone(backbone._validate_experiment_payload({
            "weeks": 8,
            "treatment": {"shocks": [{"kind": "port_disruption", "region": "all", "severity": 0.8}]},
        }))
        self.assertIsNone(backbone._validate_policy_advise_payload({
            "objective": "balanced",
            "weeks": 6,
            "shocks": [{"kind": "port_disruption", "region": "부산", "severity": 0.8}],
        }))

        # 2. Oracle routing preservation + Wave 3 keyword enrichment
        self.assertEqual(backbone._infer_oracle_policy_objective("물가와 월세 안정 방안"), "inflation")
        self.assertEqual(backbone._infer_oracle_policy_objective("서울 전세와 전월세전환율, 가계 DSR 부담 완화"), "inflation")
        self.assertEqual(backbone._infer_oracle_policy_objective("지하철 혼잡도와 부산항 물류 공급망 파업 대응"), "social_resilience")
        self.assertEqual(backbone._infer_oracle_policy_objective("서울 도시열섬과 초미세먼지 대응 정책"), "climate_energy")
        self.assertIsNone(backbone._infer_oracle_policy_objective("오늘 날씨가 맑네요"))

        # 3. Hostile NaN/Inf/10**5000/-0.0/banned-punctuation scrubbing across _macro_summary, _oracle_local_reply,
        #    _format_oracle_policy_advice, _get_housing_credit_payload, _get_transit_logistics_payload, WS
        stub = backbone.BackboneServer.__new__(backbone.BackboneServer)
        stub.macro_url = "http://127.0.0.1:8788"
        stub.macro_client = object()
        stub.http_pool = None
        stub.coupler = types.SimpleNamespace(
            macro_state={
                "week": 4,
                "city": {"economy": {"cpiYoY": 2.6}, "governance": {"sat": 60.0}},
                "nation": {"economy": {"cpiYoY": 2.5}, "governance": {"sat": 58.0}},
                "housingCredit": {
                    "schema": "koop-housing-credit-live-v1",
                    "guCount": 25,
                    "sidoCount": 17,
                    "seoul": {
                        "jeonseIdx": 0.96,
                        "wolseIdx": float("nan"),
                        "divergencePp": -0.0,
                        "conversionRatePct": 4.65,
                        "wolseSharePct": 10**5000,
                        "dsrStressPct": 37.2,
                        "highDsrSharePct": 21.7,
                        "youthRirPct": 31.0,
                        "highestStressGu": "강남구\u2014역삼",
                        "rateHikeStressActive": True,
                    },
                    "nation": {
                        "jeonseIdx": 0.97,
                        "wolseIdx": 1.03,
                        "dsrStressPct": float("inf"),
                        "seoulNonCapitalRirGapPp": 6.4,
                    },
                    "estimated": True,
                },
                "transitLogistics": {
                    "schema": "koop-transit-logistics-live-v1",
                    "hubCount": 12,
                    "seoul": {
                        "peakSubwayCrowdingPct": 152.3,
                        "busCrowdingPct": float("nan"),
                        "transitDelayMin": -0.0,
                        "crowdingLevel": "high\u2013test",
                        "mostCrowdedHub": "서울역\u00b7본선",
                    },
                    "ports": {"throughputIndex": 88.2, "dwellDays": 5.1},
                    "rail": {"ktxReliabilityPct": 91.5, "ktxDelayMin": 10**5000},
                    "supplyChain": {
                        "resilienceIndex": 74.2,
                        "freightCostIndex": 114.0,
                        "backlogIndex": 28.0,
                        "logisticsAlertLevel": "warning",
                        "logisticsAlertLevelKo": "주의\u2014물류",
                        "portDisruptionActive": True,
                        "transitStrikeActive": False,
                    },
                    "estimated": True,
                },
            },
            audit_report=None,
            news=None,
            calibration=None,
        )

        msum = stub._macro_summary()
        self.assertIn("housingCredit", msum)
        self.assertIn("transitLogistics", msum)
        self.assertIsNone(msum["housingCredit"]["seoulWolseIdx"])
        self.assertIsNone(msum["housingCredit"]["seoulWolseSharePct"])
        self.assertIsNone(msum["housingCredit"]["nationDsrStressPct"])
        self.assertIsNone(msum["transitLogistics"]["busCrowdingPct"])
        self.assertIsNone(msum["transitLogistics"]["ktxDelayMin"])
        msum_wire = json.dumps(msum, ensure_ascii=False, allow_nan=False)
        self.assertNotIn("-0.0", msum_wire)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, msum_wire)

        stub._repo_context = {}
        stub._calibration_summary = lambda: {}
        reply = stub._oracle_local_reply(
            prompt="서울 전월세 전환율과 항만 물류 현황 알려줘",
            scope="city",
            world={"agents": 4000, "clock": {"day": 1, "hhmm": "09:00"}, "macro_summary": msum},
        )
        self.assertIn("주거, 가계부채 [모형 추정]:", reply)
        self.assertIn("교통, 국가물류 [모형 추정]:", reply)
        self.assertNotIn("nan", reply.lower())
        self.assertNotIn("inf", reply.lower())
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, reply)

        # HTTP payload getters and WS commands sanitize NaN/Inf/10**5000, -0.0, and banned punctuation
        code_hc, hc_http = asyncio.run(stub._get_housing_credit_payload())
        self.assertEqual(code_hc, 200)
        self.assertIsNone(hc_http["seoul"]["wolseIdx"])
        self.assertIsNone(hc_http["seoul"]["wolseSharePct"])
        self.assertEqual(math.copysign(1.0, hc_http["seoul"]["divergencePp"]), 1.0)
        hc_wire = json.dumps(hc_http, ensure_ascii=False, allow_nan=False)
        self.assertNotIn("-0.0", hc_wire)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, hc_wire)

        code_tl, tl_http = asyncio.run(stub._get_transit_logistics_payload())
        self.assertEqual(code_tl, 200)
        self.assertIsNone(tl_http["seoul"]["busCrowdingPct"])
        self.assertIsNone(tl_http["rail"]["ktxDelayMin"])
        self.assertEqual(math.copysign(1.0, tl_http["seoul"]["transitDelayMin"]), 1.0)
        tl_wire = json.dumps(tl_http, ensure_ascii=False, allow_nan=False)
        self.assertNotIn("-0.0", tl_wire)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, tl_wire)

        ws_hc = stub._command({"housing_credit": 1, "rid": 88})
        self.assertEqual(ws_hc["rid"], 88)
        self.assertTrue(ws_hc["housing_credit"]["ok"])
        ws_tl = stub._command({"transit_logistics": 1, "rid": 89})
        self.assertEqual(ws_tl["rid"], 89)
        self.assertTrue(ws_tl["transit_logistics"]["ok"])

        # Offline 503 when macro_url is empty
        stub.macro_url = ""
        stub.macro_client = None
        c503_hc, r503_hc = asyncio.run(stub._get_housing_credit_payload())
        c503_tl, r503_tl = asyncio.run(stub._get_transit_logistics_payload())
        self.assertEqual(c503_hc, 503)
        self.assertEqual(r503_hc["error"], "macro_not_configured")
        self.assertEqual(c503_tl, 503)
        self.assertEqual(r503_tl["error"], "macro_not_configured")


if __name__ == "__main__":
    unittest.main()
