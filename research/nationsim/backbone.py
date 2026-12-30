"""Unified RTX 5080 workstation GPU simulation server backbone (single-port HTTP + RFC 6455 WebSocket).

Builds directly on the existing NationSim engine (engine.py, tiles.py, server.py, fanout.py, minds_bridge.py)
and connects optionally to research/seoulsim/society/mind-service.mjs for L1/L3 citizen minds and chat.

Key properties:
- Pure Python 3.12 stdlib asyncio HTTP + RFC 6455 WebSocket server on a single TCP port (zero crash when the
  optional `websockets` package is absent; reports availability in /healthz and /api/stats).
- Hardware profiles tailored for a single 16 GB VRAM RTX 5080 (Blackwell sm_120, CUDA 12.8+, PyTorch 2.7+):
  rtx5080-balanced (default, 2M agents, 5 GB VRAM cap, leaves ~10+ GB for a local LLM),
  rtx5080-mega (10M agents, 11 GB VRAM cap), and rtx5080-dev (200k agents, fast boot, auto CUDA/NumPy).
- Adaptive active/idle simulation loop: fast ticks when >= 1 client is connected, quiet background ticks when
  idle, with instant asyncio.Event wakeup on first client connect.
- Periodic atomic JSON checkpointing (--state-dir, temp file + os.replace) plus clean flush on SIGTERM/SIGINT.
- Single-port HTTP API (/healthz, /api/stats, /api/world, POST /api/chat) + backward-compatible WebSocket
  (/ and /ws: NSIM binary tiles, sub, agent, hot, stats, world, chat) with CORS and optional --token auth.

All simulation outputs are model estimates based on synthetic or calibrated population schedules, not real-time
census counts or predictions.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import concurrent.futures
import hashlib
import hmac
import importlib.util
import json
import math
import os
import re
import signal
import struct
import subprocess
import sys
import threading
import time
import traceback
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

import numpy as np

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim import population, regions, talk, tiles  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.clock import WorldClock  # noqa: E402
from nationsim.engine import Engine  # noqa: E402
from nationsim.fanout import MAX_SUB, Client, Fanout, parse_sub, raise_nofile, stop_on_stdin_close  # noqa: E402
from nationsim.kr_calibrator import KoreanStatsCalibrator  # noqa: E402
from nationsim.macro_bridge import MacroCoupler, MacroHttpClient, MindSocialClient  # noqa: E402
from nationsim.plans import ACT_NAMES  # noqa: E402
from nationsim.schedule import DaySchedule  # noqa: E402
from nationsim.server import TileHub  # noqa: E402
from nationsim.sim_audit import RealityAuditor  # noqa: E402

RTX5080_TOTAL_VRAM_GB = 16.0
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
CU128_INSTALL_CMD = "pip install --upgrade torch --index-url https://download.pytorch.org/whl/cu128"
WORLD_DISCLAIMER = (
    "Model estimate based on synthetic or calibrated population schedules, "
    "not a real-time census or prediction."
)


def _safe_finite_float(val: Any, *, max_abs: float = 1e12) -> float | None:
    if isinstance(val, bool) or val is None:
        return None
    try:
        f = float(val)
    except (TypeError, ValueError, OverflowError):
        return None
    if not math.isfinite(f) or abs(f) > max_abs:
        return None
    return 0.0 if f == 0.0 else f


def _clean_json_num(val: Any, *, max_abs: float = 1e12) -> int | float | None:
    if isinstance(val, bool) or val is None:
        return None
    if isinstance(val, (int, np.integer)):
        iv = int(val)
        return iv if abs(iv) <= max_abs else None
    if isinstance(val, (float, np.floating)):
        try:
            f = float(val)
        except (TypeError, ValueError, OverflowError):
            return None
        if not math.isfinite(f) or abs(f) > max_abs:
            return None
        return 0.0 if f == 0.0 else f
    return None


def _fmt_oracle_num(
    val: Any,
    default: str = "-",
    *,
    digits: int | None = None,
    comma: bool = False,
    scale: float = 1.0,
    max_abs: float = 1e12,
) -> str:
    f = _safe_finite_float(val, max_abs=max_abs)
    if f is None:
        return default
    scaled = f * scale
    if not math.isfinite(scaled) or abs(scaled) > max_abs * max(1.0, abs(scale)):
        return default
    if scaled == 0.0:
        scaled = 0.0
    if comma:
        return f"{int(round(scaled)):,}"
    if digits is not None:
        r = round(scaled, digits)
        if r == 0.0:
            r = 0.0
        return f"{r:.{digits}f}"
    if isinstance(val, (int, np.integer)) and not isinstance(val, bool) and scale == 1.0:
        return str(int(val))
    return str(scaled)

PROFILES: dict[str, dict] = {
    "rtx5080-balanced": {
        "agents": 2_000_000,
        "backend": "torch",
        "device": "cuda",
        "calib": "kosis",
        "detail": "metro",
        "paths": True,
        "path_codec": "delta",
        "path_workers": 4,
        "travel": "table",
        "tick": 0.25,
        "rate": 1.0,
        "idle_tick": 2.0,
        "vram_limit_gb": 5.0,
        "est_vram_gb": 1.4,
        "description": "RTX 5080 16 GB balanced (2M citizens, ~10+ GB free for local 4B-8B LLM)",
    },
    "rtx5080-mega": {
        "agents": 10_000_000,
        "backend": "torch",
        "device": "cuda",
        "calib": "kosis",
        "detail": "metro",
        "paths": False,
        "path_codec": "delta",
        "path_workers": 0,
        "travel": "table",
        "tick": 0.5,
        "rate": 0.5,
        "idle_tick": 5.0,
        "vram_limit_gb": 11.0,
        "est_vram_gb": 5.0,
        "description": "RTX 5080 16 GB mega (10M nationwide citizens on a single GPU)",
    },
    "rtx5080-dev": {
        "agents": 200_000,
        "backend": "auto",
        "device": None,
        "calib": "none",
        "detail": "none",
        "paths": False,
        "path_codec": "raw",
        "path_workers": 0,
        "travel": "line",
        "tick": 0.25,
        "rate": 2.0,
        "idle_tick": 2.0,
        "vram_limit_gb": 2.0,
        "est_vram_gb": 0.6,
        "description": "Fast development and test profile (200k agents, auto CUDA or NumPy CPU)",
    },
}


def has_websockets_pkg() -> bool:
    """True when the optional third-party `websockets` package is importable."""
    try:
        return importlib.util.find_spec("websockets") is not None
    except Exception:
        return False


# ------------------------------------------------------------------------------ GPU preflight & telemetry
def _query_nvidia_smi() -> dict | None:
    try:
        r = subprocess.run(
            [
                "nvidia-smi",
                "--query-gpu=name,memory.total,memory.free,memory.used,compute_cap",
                "--format=csv,noheader,nounits",
            ],
            capture_output=True,
            text=True,
            timeout=3.0,
            check=False,
        )
        if r.returncode != 0 or not r.stdout.strip():
            return None
        line = r.stdout.strip().splitlines()[0]
        parts = [p.strip() for p in line.split(",")]
        if len(parts) < 5:
            return None
        cap_parts = parts[4].split(".")
        cap_str = f"sm_{cap_parts[0]}{cap_parts[1]}" if len(cap_parts) == 2 else parts[4]
        return {
            "source": "nvidia-smi",
            "name": parts[0],
            "vram_total_mb": round(float(parts[1]), 1),
            "vram_free_mb": round(float(parts[2]), 1),
            "vram_used_mb": round(float(parts[3]), 1),
            "compute_cap": cap_str,
        }
    except Exception:
        return None


_DETECT_TORCH = object()


def preflight_gpu(
    backend: str = "auto",
    device: str | None = None,
    vram_limit_gb: float = 0.0,
    allow_cpu_fallback: bool = False,
    torch_mod=_DETECT_TORCH,
    nvidia_smi_fn=None,
) -> dict:
    """Inspect PyTorch CUDA / nvidia-smi, enforce optional VRAM fraction, verify sm_120 kernel execution,
    and decide the effective (backend, device) pair with actionable guidance on mismatch.
    Omit torch_mod for auto-detection. An explicit None models a host without PyTorch."""
    smi_fn = _query_nvidia_smi if nvidia_smi_fn is None else nvidia_smi_fn
    if torch_mod is _DETECT_TORCH:
        try:
            import torch as torch_mod
        except Exception:
            torch_mod = None

    info: dict = {
        "ok": True,
        "requested_backend": backend,
        "requested_device": device,
        "backend": backend,
        "device": device,
        "fallback": False,
        "torch_version": getattr(torch_mod, "__version__", None) if torch_mod is not None else None,
        "cuda_version": getattr(getattr(torch_mod, "version", None), "cuda", None) if torch_mod is not None else None,
        "cuda_available": False,
        "gpu": None,
        "vram_limit_gb": float(vram_limit_gb or 0.0),
        "vram_fraction": None,
        "warnings": [],
        "guidance": None,
        "error": None,
    }

    wants_cuda = (backend == "auto" and device != "cpu") or (backend == "torch" and (device is None or str(device).startswith("cuda")))
    smi_info = None

    if backend == "numpy":
        info["backend"] = "numpy"
        info["device"] = None
        return info

    cuda_avail = bool(torch_mod is not None and hasattr(torch_mod, "cuda") and torch_mod.cuda.is_available())
    info["cuda_available"] = cuda_avail

    if cuda_avail:
        dev_idx = 0
        if isinstance(device, str) and ":" in device:
            try:
                dev_idx = int(device.split(":", 1)[1])
            except ValueError:
                dev_idx = 0
        try:
            name = str(torch_mod.cuda.get_device_name(dev_idx))
            cap = torch_mod.cuda.get_device_capability(dev_idx)
            cap_str = f"sm_{cap[0]}{cap[1]}"
            props = torch_mod.cuda.get_device_properties(dev_idx)
            total_b = int(getattr(props, "total_memory", 0))
            free_b, mem_total_b = (0, total_b)
            if hasattr(torch_mod.cuda, "mem_get_info"):
                try:
                    free_b, mem_total_b = torch_mod.cuda.mem_get_info(dev_idx)
                except Exception:
                    free_b, mem_total_b = 0, total_b
            total_b = max(total_b, int(mem_total_b))
            gpu = {
                "source": "torch.cuda",
                "index": dev_idx,
                "name": name,
                "compute_cap": cap_str,
                "vram_total_mb": round(total_b / (1024 * 1024), 1),
                "vram_free_mb": round(free_b / (1024 * 1024), 1),
                "vram_allocated_mb": round(float(torch_mod.cuda.memory_allocated(dev_idx)) / (1024 * 1024), 1)
                if hasattr(torch_mod.cuda, "memory_allocated") else 0.0,
                "vram_reserved_mb": round(float(torch_mod.cuda.memory_reserved(dev_idx)) / (1024 * 1024), 1)
                if hasattr(torch_mod.cuda, "memory_reserved") else 0.0,
                "vram_limit_gb": float(vram_limit_gb or 0.0),
            }
            info["gpu"] = gpu

            if wants_cuda:
                if vram_limit_gb and vram_limit_gb > 0 and total_b > 0 and hasattr(torch_mod.cuda, "set_per_process_memory_fraction"):
                    frac = min(0.95, max(0.05, (float(vram_limit_gb) * (1024 ** 3)) / float(total_b)))
                    torch_mod.cuda.set_per_process_memory_fraction(frac, dev_idx)
                    info["vram_fraction"] = round(frac, 4)

                arch_list = []
                if hasattr(torch_mod.cuda, "get_arch_list"):
                    try:
                        arch_list = list(torch_mod.cuda.get_arch_list() or [])
                    except Exception:
                        arch_list = []
                # Blackwell sm_120 check + live kernel probe
                dev_str = device or f"cuda:{dev_idx}" if dev_idx else "cuda"
                probe_err = None
                if cap[0] >= 12 and arch_list and not any(a.startswith(f"sm_{cap[0]}") or a.startswith("compute_12") for a in arch_list):
                    probe_err = f"PyTorch build {info['torch_version']} lacks {cap_str} kernels (arch_list={arch_list})"
                else:
                    try:
                        t = torch_mod.arange(1024, device=dev_str)
                        s = int((t + 1).sum().item())
                        if s != 1024 * 1025 // 2:
                            probe_err = f"CUDA kernel sanity sum mismatch: {s}"
                    except Exception as ex:
                        probe_err = f"{type(ex).__name__}: {ex}"

                if probe_err is not None:
                    guidance = (
                        f"CUDA kernel verification failed on {name} ({cap_str}): {probe_err}. "
                        f"For RTX 5080 Blackwell ({cap_str}), install PyTorch 2.7+ with CUDA 12.8: {CU128_INSTALL_CMD}"
                    )
                    info["guidance"] = guidance
                    if allow_cpu_fallback or backend == "auto":
                        info["warnings"].append(guidance)
                        info["backend"] = "numpy"
                        info["device"] = None
                        info["fallback"] = True
                        return info
                    info["ok"] = False
                    info["error"] = probe_err
                    return info

                info["backend"] = "torch"
                info["device"] = device or "cuda"
                return info
        except Exception as ex:
            err = f"CUDA preflight error: {type(ex).__name__}: {ex}"
            guidance = f"{err}. For RTX 5080 Blackwell (sm_120), install PyTorch 2.7+ with CUDA 12.8: {CU128_INSTALL_CMD}"
            info["guidance"] = guidance
            if allow_cpu_fallback or backend == "auto":
                info["warnings"].append(guidance)
                info["backend"] = "numpy"
                info["device"] = None
                info["fallback"] = True
                return info
            info["ok"] = False
            info["error"] = err
            return info

    # CUDA not available via PyTorch
    smi_info = smi_fn()
    if smi_info is not None:
        info["gpu"] = smi_info

    if backend == "torch" and device == "cpu":
        if torch_mod is not None:
            info["backend"] = "torch"
            info["device"] = "cpu"
            return info
        msg = "PyTorch CPU backend requested but torch is not installed."
        if allow_cpu_fallback:
            info["warnings"].append(msg + " Falling back to NumPy CPU.")
            info["backend"] = "numpy"
            info["device"] = None
            info["fallback"] = True
            return info
        info["ok"] = False
        info["error"] = msg
        info["guidance"] = f"Install PyTorch 2.7+ with CUDA 12.8: {CU128_INSTALL_CMD}"
        return info

    if wants_cuda:
        reason = (
            "PyTorch is not installed."
            if torch_mod is None
            else "PyTorch CUDA is unavailable (torch.cuda.is_available() is False)."
        )
        if smi_info is not None:
            reason += f" Detected GPU via nvidia-smi: {smi_info['name']} ({smi_info['compute_cap']})."
        guidance = f"{reason} For RTX 5080 (sm_120), install PyTorch 2.7+ with CUDA 12.8: {CU128_INSTALL_CMD}"
        info["guidance"] = guidance
        if allow_cpu_fallback or backend == "auto":
            info["warnings"].append(guidance + " Falling back to NumPy CPU.")
            info["backend"] = "numpy"
            info["device"] = None
            info["fallback"] = True
            return info
        info["ok"] = False
        info["error"] = reason
        return info

    info["backend"] = "numpy"
    info["device"] = None
    return info


def live_gpu_telemetry(base_gpu: dict | None, vram_limit_gb: float = 0.0) -> dict | None:
    """Refresh live torch.cuda memory counters when running on CUDA."""
    if base_gpu is None:
        return None
    out = dict(base_gpu)
    out["vram_limit_gb"] = float(vram_limit_gb or 0.0)
    try:
        import torch
        if torch.cuda.is_available():
            idx = int(out.get("index", 0))
            out["vram_allocated_mb"] = round(float(torch.cuda.memory_allocated(idx)) / (1024 * 1024), 1)
            out["vram_reserved_mb"] = round(float(torch.cuda.memory_reserved(idx)) / (1024 * 1024), 1)
            if hasattr(torch.cuda, "max_memory_allocated"):
                out["vram_peak_allocated_mb"] = round(float(torch.cuda.max_memory_allocated(idx)) / (1024 * 1024), 1)
            if hasattr(torch.cuda, "mem_get_info"):
                free_b, total_b = torch.cuda.mem_get_info(idx)
                out["vram_free_mb"] = round(float(free_b) / (1024 * 1024), 1)
                out["vram_total_mb"] = round(float(total_b) / (1024 * 1024), 1)
    except Exception:
        pass
    return out


# ------------------------------------------------------------------------------ Pure stdlib RFC 6455 WS
def _unmask(data: bytes, mask: bytes) -> bytes:
    if not data:
        return b""
    if len(data) >= 64:
        a = np.frombuffer(data, dtype=np.uint8)
        m = np.frombuffer(mask, dtype=np.uint8)
        return np.bitwise_xor(a, m[np.arange(len(a)) & 3]).tobytes()
    return bytes(b ^ mask[i & 3] for i, b in enumerate(data))


def _encode_ws_frame(opcode: int, payload: bytes, fin: bool = True) -> bytes:
    b0 = (0x80 if fin else 0x00) | (opcode & 0x0F)
    n = len(payload)
    if n < 126:
        hdr = bytes((b0, n))
    elif n < 65536:
        hdr = struct.pack("!BBH", b0, 126, n)
    else:
        hdr = struct.pack("!BBQ", b0, 127, n)
    return hdr + payload


def ws_accept_key(client_key: str) -> str:
    key = client_key.strip()
    if not key or any(ord(ch) < 0x21 or ord(ch) > 0x7E for ch in key):
        raise ValueError("invalid Sec-WebSocket-Key")
    digest = hashlib.sha1((key + WS_GUID).encode("ascii")).digest()
    return base64.b64encode(digest).decode("ascii")


class StdlibWS:
    """RFC 6455 WebSocket adapter over asyncio StreamReader/StreamWriter.

    Intentionally omits `.transport` so Fanout._writable() returns False and routes all outgoing frames
    through `await ws.send(...)` without ever importing `websockets`.
    """

    def __init__(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter, max_size: int = 65536):
        self._reader = reader
        self._writer = writer
        self._max_size = int(max_size)
        self._send_lock = asyncio.Lock()
        self.closed = False
        peer = writer.get_extra_info("peername")
        self.remote_address = tuple(peer[:2]) if isinstance(peer, (tuple, list)) and len(peer) >= 2 else ("", 0)

    async def _write_frame(self, opcode: int, payload: bytes):
        if self.closed:
            raise ConnectionResetError("websocket closed")
        frame = _encode_ws_frame(opcode, payload, fin=True)
        async with self._send_lock:
            if self.closed:
                raise ConnectionResetError("websocket closed")
            self._writer.write(frame)
            await self._writer.drain()

    async def send(self, data: str | bytes):
        if isinstance(data, str):
            await self._write_frame(0x1, data.encode("utf-8"))
        elif isinstance(data, (bytes, bytearray, memoryview)):
            await self._write_frame(0x2, bytes(data))
        else:
            raise TypeError(f"unsupported ws payload type: {type(data).__name__}")

    async def close(self, code: int = 1000, reason: str = "", timeout: float = 0.5):
        if self.closed:
            return
        self.closed = True
        payload = struct.pack("!H", int(code)) + reason.encode("utf-8")[:123]

        async def _flush_close():
            async with self._send_lock:
                self._writer.write(_encode_ws_frame(0x8, payload, fin=True))
                await self._writer.drain()

        try:
            await asyncio.wait_for(_flush_close(), timeout=min(1.0, max(0.05, float(timeout))))
        except Exception:
            pass
        finally:
            try:
                self._writer.close()
            except Exception:
                pass

    async def _read_frame(self) -> tuple[bool, int, bytes] | None:
        try:
            hdr = await self._reader.readexactly(2)
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            return None
        b0, b1 = hdr[0], hdr[1]
        if b0 & 0x70:
            await self.close(1002, "rsv bits set")
            return None
        fin = bool(b0 & 0x80)
        opcode = b0 & 0x0F
        masked = bool(b1 & 0x80)
        if not masked:
            await self.close(1002, "unmasked client frame")
            return None
        length = b1 & 0x7F
        try:
            if length == 126:
                length = struct.unpack("!H", await self._reader.readexactly(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", await self._reader.readexactly(8))[0]
                if length >= (1 << 63):
                    await self.close(1002, "invalid length")
                    return None
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            return None
        if (opcode & 0x08) and (not fin or length > 125):
            await self.close(1002, "invalid control frame")
            return None
        if length > self._max_size:
            await self.close(1009, "message too big")
            return None
        try:
            mask = await self._reader.readexactly(4)
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            return None
        try:
            payload = await self._reader.readexactly(length) if length else b""
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            return None
        payload = _unmask(payload, mask)
        return fin, opcode, payload

    async def __aiter__(self):
        frag_op: int | None = None
        frag_chunks: list[bytes] = []
        frag_size = 0
        while not self.closed:
            frame = await self._read_frame()
            if frame is None:
                break
            fin, opcode, payload = frame
            # Control frames (may appear between fragmented data frames)
            if opcode == 0x8:
                await self.close(1000, "")
                break
            if opcode == 0x9:
                try:
                    await self._write_frame(0xA, payload[:125])
                except Exception:
                    break
                continue
            if opcode == 0xA:
                continue
            # Data frames
            if opcode in (0x1, 0x2):
                if frag_op is not None:
                    await self.close(1002, "unexpected data frame during fragmentation")
                    break
                if fin:
                    if opcode == 0x1:
                        try:
                            yield payload.decode("utf-8")
                        except UnicodeDecodeError:
                            await self.close(1007, "invalid utf-8")
                            break
                    else:
                        yield payload
                else:
                    frag_op = opcode
                    frag_chunks = [payload]
                    frag_size = len(payload)
            elif opcode == 0x0:
                if frag_op is None:
                    await self.close(1002, "unexpected continuation frame")
                    break
                frag_size += len(payload)
                if frag_size > self._max_size:
                    await self.close(1009, "message too big")
                    break
                frag_chunks.append(payload)
                if fin:
                    full = b"".join(frag_chunks)
                    op = frag_op
                    frag_op = None
                    frag_chunks = []
                    frag_size = 0
                    if op == 0x1:
                        try:
                            yield full.decode("utf-8")
                        except UnicodeDecodeError:
                            await self.close(1007, "invalid utf-8")
                            break
                    else:
                        yield full
            else:
                await self.close(1002, "unsupported opcode")
                break


# ------------------------------------------------------------------------------ Mind Service HTTP helper
class MindHttpProxy:
    """Thin stdlib HTTP proxy for mind-service.mjs (GET /stats, POST /chat). Never raises."""

    def __init__(self, url: str, timeout: float = 8.0, stats_timeout: float = 2.0):
        self.url = url.rstrip("/")
        self.timeout = float(timeout)
        self.stats_timeout = float(stats_timeout)
        self.errors = 0
        self.connected = False
        self.brain = ""
        self.last_stats: dict | None = None

    def probe_stats(self) -> dict | None:
        if not self.url:
            self.connected = False
            return None
        try:
            req = urllib.request.Request(self.url + "/stats", method="GET")
            with urllib.request.urlopen(req, timeout=self.stats_timeout) as r:
                data = json.loads(r.read().decode("utf-8") or "{}")
            self.connected = True
            self.brain = str(data.get("brain") or "")
            self.last_stats = data
            return data
        except Exception:
            self.connected = False
            self.errors += 1
            return None

    def chat(self, mid: str, t_hours: float, text: str, profile: dict | None = None) -> dict | None:
        if not self.url:
            return None
        body = {"id": mid, "t": float(t_hours), "text": str(text)[:300]}
        if profile:
            body["profile"] = profile
        try:
            req = urllib.request.Request(
                self.url + "/chat",
                data=json.dumps(body).encode("utf-8"),
                headers={"content-type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                data = json.loads(r.read().decode("utf-8") or "{}")
            self.connected = True
            return data
        except Exception:
            self.connected = False
            self.errors += 1
            return None


# ------------------------------------------------------------------------------ Extended Fanout
_EXPERIMENT_DANGEROUS_KEYS = frozenset({
    "__proto__",
    "constructor",
    "prototype",
    "toString",
    "valueOf",
    "hasOwnProperty",
})


def _validate_mind_query_id(raw_mid: Any) -> tuple[str | None, str | None]:
    """Validate optional mind-service ?id= query param with strict JS parseValidId parity."""
    if raw_mid is None:
        return None, None
    if not isinstance(raw_mid, str):
        return None, "valid id required"
    if len(raw_mid) > 512 or (len(raw_mid.encode("utf-16-le", "surrogatepass")) // 2) > 512:
        return None, "id exceeds maximum raw length"
    # Check C0/DEL/C1 control characters and BOM BEFORE strip so smuggling and JS/Python trim mismatches are rejected.
    if any(ord(ch) < 0x20 or 0x7F <= ord(ch) <= 0x9F or ch == "\ufeff" for ch in raw_mid):
        return None, "id contains control characters"
    mid = raw_mid.strip()
    if not mid:
        return None, "valid id required"
    if len(mid) > 128 or (len(mid.encode("utf-16-le", "surrogatepass")) // 2) > 128:
        return None, "id exceeds 128 characters"
    if mid in _EXPERIMENT_DANGEROUS_KEYS:
        return None, "invalid id"
    if any(ch in mid for ch in ("\u2013", "\u2014", "\u00b7")):
        return None, "id contains disallowed punctuation"
    if ".." in mid or "/" in mid or "\\" in mid:
        return None, "id contains disallowed path characters"
    return mid, None
_EXPERIMENT_SHOCK_KINDS = frozenset({
    "weather",
    "festival",
    "heatwave",
    "transit_strike",
    "inflation_shock",
    "fiscal_stimulus",
    "influenza_surge",
    "fine_dust",
    "cold_wave",
    "port_disruption",
})
_SEOUL_SHARE_KEYS = frozenset({"safety", "health", "edu", "transit", "admin"})
_NATION_SHARE_KEYS = frozenset({"welfare", "health", "edu", "safety", "soc", "admin", "defense", "industry"})


_MAX_SAFE_JS_INT = 9007199254740991


def _is_finite_num(v: Any) -> bool:
    if not isinstance(v, (int, float)) or isinstance(v, bool):
        return False
    try:
        return math.isfinite(float(v))
    except OverflowError:
        return False


def _safe_int(val: Any, default: int) -> int:
    """Parse a finite non-boolean numeric value or numeric string into int, else return default."""
    if isinstance(val, bool) or val is None:
        return default
    if isinstance(val, float) and not math.isfinite(val):
        return default
    if isinstance(val, str):
        s = val.strip()
        if not s:
            return default
        val = s
    try:
        return int(val)
    except (TypeError, ValueError, OverflowError):
        return default


def _scrub_validation_detail(text: str, max_len: int = 240) -> str:
    return (
        _sanitize_surrogates(str(text or ""))
        .replace("\u2013", ",")
        .replace("\u2014", ",")
        .replace("\u00b7", ",")
        .strip()[:max_len]
    )


def _scrub_policy_text(text: Any, max_len: int = 240) -> str:
    if not isinstance(text, str):
        return ""
    cleaned = (
        _sanitize_surrogates(text)
        .replace("\u2013", ",")
        .replace("\u2014", ",")
        .replace("\u00b7", ",")
    )
    return " ".join(cleaned.split())[:max_len]


_FORBIDDEN_JSON_KEYS = frozenset({
    "__proto__",
    "constructor",
    "prototype",
    "toString",
    "valueOf",
    "hasOwnProperty",
    "isPrototypeOf",
    "propertyIsEnumerable",
    "toLocaleString",
    "__defineGetter__",
    "__defineSetter__",
    "__lookupGetter__",
    "__lookupSetter__",
})


def _has_lone_surrogate(s: str) -> bool:
    for ch in s:
        o = ord(ch)
        if 0xD800 <= o <= 0xDFFF:
            return True
    return False


def _has_control_chars(s: str) -> bool:
    for ch in s:
        o = ord(ch)
        if o < 0x20 or 0x7F <= o <= 0x9F or ch == "\ufeff":
            return True
    return False


def _check_mind_json_tree(
    val: Any,
    path: str = "spec",
    depth: int = 0,
    max_depth: int = 10,
    counter: list[int] | None = None,
    max_nodes: int = 20000,
) -> str | None:
    if counter is None:
        counter = [0]
    if depth > max_depth:
        return f"payload nesting too deep at {path}"
    counter[0] += 1
    if counter[0] > max_nodes:
        return f"payload exceeds maximum node budget at {path}"
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        if not _is_finite_num(val):
            return f"{path} must be a finite number"
        return None
    if isinstance(val, str):
        if _has_lone_surrogate(val):
            return f"{path} contains invalid surrogate characters"
        return None
    if isinstance(val, list):
        for i, item in enumerate(val):
            err = _check_mind_json_tree(item, f"{path}[{i}]", depth + 1, max_depth=max_depth, counter=counter, max_nodes=max_nodes)
            if err is not None:
                return err
        return None
    if isinstance(val, dict):
        for k, v in val.items():
            if not isinstance(k, str):
                return f"non-string key in payload at {path}"
            if k in _FORBIDDEN_JSON_KEYS:
                return f"forbidden key in payload: {path}.{k}"
            if _has_lone_surrogate(k):
                return f"{path} key contains invalid surrogate characters"
            err = _check_mind_json_tree(v, f"{path}.{k}", depth + 1, max_depth=max_depth, counter=counter, max_nodes=max_nodes)
            if err is not None:
                return err
        return None
    return f"{path} has unsupported value type"


_DECISION_STUDIO_TEMPLATE_IDS = frozenset({
    "seoul_transit_climate_card",
    "retail_dining_price_promo",
    "youth_housing_jeonse_wolse",
    "digital_ai_subscription",
    "senior_smart_care",
    "regional_relocation_incentive",
})
_DECISION_STUDIO_DOMAINS = frozenset({"spending", "commute", "housing", "civic", "media", "micro_econ"})
_DECISION_STUDIO_NORMS = frozenset({
    "mutual_aid",
    "senior_check_in",
    "heat_safety",
    "transit_etiquette",
    "shop_solidarity",
})
_COHORT_STRING_FILTER_KEYS = (
    "sido",
    "gu",
    "ageBand",
    "sex",
    "incomeTier",
    "housingTenure",
    "householdType",
    "ksic",
    "ksco",
    "role",
    "speechRegister",
)
_MAX_ABS_PPI_VALUE = 1e12
_KNOWN_BENCHMARK_CELL_IDS = frozenset({
    "kostat_2024_life_satisfaction",
    "kosis_life_satisfaction",
    "life_satisfaction",
    "kostat_2024_loneliness_rate",
    "kosis_loneliness_rate",
    "loneliness_rate",
    "kdca_2024_stress_perception_rate",
    "kdca_stress_perception",
    "stress_perception_rate",
    "son2025_daily_contacts_mean",
    "son2025_daily_contacts",
    "daily_contacts_mean",
    "kmp_2024_2025_generative_ai_use",
    "kmp_generative_ai_use",
    "generative_ai_use",
    "kmp_2024_2025_short_form_video_use",
    "kmp_short_form_video_use",
    "short_form_video_use",
    "mois_2024_adult_age_band_shares",
    "kosis_adult_age_band_shares",
    "kostat_2024_one_person_household_share",
    "one_person_household_share",
    "kostat_2025_housing_tenure_shares",
    "housing_tenure_shares",
    "kostat_2024_fertility_tfr",
    "fertility_tfr",
    "kostat_2025_seoul_employment_rate",
    "seoul_employment_rate",
    "kostat_2024_affect_by_income",
    "affect_by_income",
})
_JS_CONTROL_CHAR_RE = re.compile(r"[\x00-\x1f\x7f-\x9f\ufeff]")
_JS_BANNED_PUNCT_RE = re.compile("[\u2013\u2014\u00b7]")
_ORACLE_RCT_WORD_RE = re.compile(r"\brct\b")


def _utf16_len(s: str) -> int:
    return len(s.encode("utf-16-le", errors="surrogatepass")) // 2


def _is_js_int(val: Any) -> bool:
    if isinstance(val, bool):
        return False
    if isinstance(val, int):
        return abs(val) <= _MAX_SAFE_JS_INT
    if isinstance(val, float):
        return math.isfinite(val) and val.is_integer() and abs(val) <= _MAX_SAFE_JS_INT
    return False


def _slice_utf16_safe(s: str, max_units: int) -> str:
    if _utf16_len(s) <= max_units:
        return s
    units = 0
    out: list[str] = []
    for ch in s:
        u = 2 if ord(ch) > 0xFFFF else 1
        if units + u > max_units:
            break
        out.append(ch)
        units += u
    return "".join(out)


def _scrub_js_text(raw: str, max_units: int = 160) -> str:
    cleaned = _JS_BANNED_PUNCT_RE.sub(",", raw)
    cleaned = _JS_CONTROL_CHAR_RE.sub(" ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return _slice_utf16_safe(cleaned, max_units).strip()


def _validate_decision_studio_payload(payload: Any) -> str | None:
    if not isinstance(payload, dict):
        return "decision studio payload must be a JSON object"
    tree_err = _check_mind_json_tree(payload, "decision_studio", max_depth=10)
    if tree_err is not None:
        return _scrub_validation_detail(tree_err)

    waves = payload.get("waves")
    if waves is not None:
        if not _is_js_int(waves) or int(waves) < 1 or int(waves) > 12:
            return _scrub_validation_detail("waves must be an integer in [1, 12]")

    seeds = payload.get("seeds")
    if seeds is not None:
        if not isinstance(seeds, list) or len(seeds) < 1 or len(seeds) > 5:
            return _scrub_validation_detail("seeds must be an array of 1 to 5 integers")
        for i, sv in enumerate(seeds):
            if not _is_js_int(sv):
                return _scrub_validation_detail(f"seeds[{i}] must be a safe integer")
    else:
        seed = payload.get("seed")
        if seed is not None:
            if not _is_js_int(seed):
                return _scrub_validation_detail("seed must be a safe integer")

    raw_tpl = payload["templateId"] if "templateId" in payload else payload.get("template")
    raw_arms = payload.get("arms")
    has_arms = raw_arms is not None

    template_id = "seoul_transit_climate_card"
    if raw_tpl is not None:
        if not isinstance(raw_tpl, str) or not raw_tpl.strip() or _utf16_len(raw_tpl) > 64:
            return _scrub_validation_detail("templateId must be a non-empty string up to 64 characters")
        trimmed_tpl = raw_tpl.strip()
        template_id = _scrub_js_text(trimmed_tpl, 64)
        if not template_id:
            return _scrub_validation_detail("templateId must be a non-empty string up to 64 characters")
        if trimmed_tpl in _FORBIDDEN_JSON_KEYS or template_id in _FORBIDDEN_JSON_KEYS:
            return _scrub_validation_detail(f"templateId '{template_id}' is forbidden")
    elif has_arms:
        template_id = "custom"

    raw_target = payload.get("targetOptionId")
    if raw_target is not None:
        if not isinstance(raw_target, str):
            return _scrub_validation_detail("targetOptionId must be a string")
        if raw_target.strip():
            trimmed_tid = raw_target.strip()
            clean_tid = _scrub_js_text(trimmed_tid, 48)
            if trimmed_tid in _FORBIDDEN_JSON_KEYS or clean_tid in _FORBIDDEN_JSON_KEYS:
                return _scrub_validation_detail(f"targetOptionId '{clean_tid}' is forbidden")

    if template_id == "custom" or has_arms:
        raw_domain = payload.get("domain")
        if raw_domain is not None:
            if not isinstance(raw_domain, str) or raw_domain not in _DECISION_STUDIO_DOMAINS:
                return _scrub_validation_detail("domain must be a valid behavioral domain")
        raw_norm = payload.get("primaryNorm")
        if raw_norm is not None:
            if not isinstance(raw_norm, str) or raw_norm not in _DECISION_STUDIO_NORMS:
                return _scrub_validation_detail("primaryNorm must be a valid civic norm")
        if not isinstance(raw_arms, list) or len(raw_arms) < 1 or len(raw_arms) > 4:
            return _scrub_validation_detail("arms must be an array of 1 to 4 arm objects")
        seen_arm_ids: set[str] = set()
        for i, arm in enumerate(raw_arms):
            if not isinstance(arm, dict):
                return _scrub_validation_detail(f"arms[{i}] must be a plain object")
            raw_aid = arm.get("id")
            arm_id = "control" if i == 0 else f"treatment_{i}"
            if isinstance(raw_aid, str) and raw_aid.strip():
                trimmed_aid = raw_aid.strip()
                cleaned_aid = re.sub(r"\s+", "_", _scrub_js_text(trimmed_aid, 48))
                if trimmed_aid in _FORBIDDEN_JSON_KEYS or cleaned_aid in _FORBIDDEN_JSON_KEYS:
                    return _scrub_validation_detail(f"arms[{i}].id '{cleaned_aid}' is forbidden")
                if cleaned_aid:
                    arm_id = cleaned_aid
            if arm_id in seen_arm_ids:
                return _scrub_validation_detail(f"duplicate arm id: {arm_id}")
            seen_arm_ids.add(arm_id)
            opts = arm.get("options")
            if not isinstance(opts, list) or len(opts) < 2 or len(opts) > 6:
                return _scrub_validation_detail(f"arms[{i}].options must contain 2 to 6 options")
            seen_opt_ids: set[str] = set()
            for j, opt in enumerate(opts):
                if not isinstance(opt, dict):
                    return _scrub_validation_detail(f"option[{j}] must be a plain object")
                raw_oid = opt.get("id")
                opt_id = f"opt_{j + 1}"
                if isinstance(raw_oid, str) and raw_oid.strip():
                    trimmed_oid = raw_oid.strip()
                    cleaned_oid = re.sub(r"\s+", "_", _scrub_js_text(trimmed_oid, 48))
                    if trimmed_oid in _FORBIDDEN_JSON_KEYS or cleaned_oid in _FORBIDDEN_JSON_KEYS:
                        return _scrub_validation_detail(f"option[{j}].id '{cleaned_oid}' is forbidden")
                    if cleaned_oid:
                        opt_id = cleaned_oid
                if opt_id in seen_opt_ids:
                    return _scrub_validation_detail(f"duplicate option id '{opt_id}' in arm '{arm_id}'")
                seen_opt_ids.add(opt_id)
    else:
        if template_id not in _DECISION_STUDIO_TEMPLATE_IDS:
            return _scrub_validation_detail(f"unknown templateId '{template_id}'")

    cohort = payload.get("cohort")
    cohort_dict: dict[str, Any] = {}
    if cohort is not None:
        if not isinstance(cohort, dict):
            return _scrub_validation_detail("cohort must be a plain object")
        cohort_dict = cohort
        for fk in _COHORT_STRING_FILTER_KEYS:
            fv = cohort_dict.get(fk)
            if fv is not None:
                arr = fv if isinstance(fv, list) else [fv]
                if len(arr) > 32:
                    return _scrub_validation_detail(f"cohort.{fk} exceeds 32 items")
                for idx, item in enumerate(arr):
                    if not isinstance(item, str):
                        return _scrub_validation_detail(f"cohort.{fk}[{idx}] must be a string")
        emp = cohort_dict.get("employed")
        if emp is not None and not isinstance(emp, bool):
            return _scrub_validation_detail("cohort.employed must be a boolean")
        panel = cohort_dict.get("panel")
        weighting = cohort_dict.get("weighting")
        w_raw = panel if panel is not None else (weighting if weighting is not None else "kosis_adult")
        if w_raw not in ("kosis_adult", "unweighted"):
            return _scrub_validation_detail("cohort.panel must be 'kosis_adult' or 'unweighted'")
        src_raw = cohort_dict.get("source")
        s_raw = src_raw if src_raw is not None else "deep_personas"
        if s_raw not in ("deep_personas", "live_minds", "hybrid"):
            return _scrub_validation_detail("cohort.source must be 'deep_personas', 'live_minds', or 'hybrid'")

    raw_max = payload.get("maxCitizens") if payload.get("maxCitizens") is not None else cohort_dict.get("maxCitizens")
    if raw_max is not None:
        if not _is_js_int(raw_max) or int(raw_max) < 1 or int(raw_max) > 360:
            return _scrub_validation_detail("maxCitizens must be an integer in [1, 360]")

    return None


def _validate_ppi_calibrate_payload(payload: Any) -> str | None:
    if not isinstance(payload, dict):
        return "ppi calibrate payload must be a JSON object"
    tree_err = _check_mind_json_tree(payload, "ppi_calibrate", max_depth=10)
    if tree_err is not None:
        return _scrub_validation_detail(tree_err)

    alpha = payload.get("alpha")
    if alpha is not None:
        if isinstance(alpha, bool) or not isinstance(alpha, (int, float)) or not _is_finite_num(alpha) or float(alpha) < 0.001 or float(alpha) > 0.5:
            return _scrub_validation_detail("alpha must be a finite number in [0.001, 0.5]")

    seed = payload.get("seed")
    if seed is not None:
        if not _is_js_int(seed):
            return _scrub_validation_detail("seed must be a safe integer")

    inc_cov = payload.get("includeCoverageCheck")
    if inc_cov is not None and not isinstance(inc_cov, bool):
        return _scrub_validation_detail("includeCoverageCheck must be a boolean")

    cov_trials = payload.get("coverageTrials")
    if cov_trials is not None:
        if not _is_js_int(cov_trials) or int(cov_trials) < 50 or int(cov_trials) > 500:
            return _scrub_validation_detail("coverageTrials must be an integer in [50, 500]")

    cell_id = payload["benchmarkCellId"] if "benchmarkCellId" in payload else payload.get("cellId")
    cell_resolved = False
    if cell_id is not None:
        if not isinstance(cell_id, str) or not cell_id.strip() or _utf16_len(cell_id) > 64:
            return _scrub_validation_detail("benchmarkCellId must be a non-empty string up to 64 characters")
        if cell_id.strip() not in _KNOWN_BENCHMARK_CELL_IDS:
            return _scrub_validation_detail(f"unknown benchmarkCellId: {cell_id.strip()[:48]}")
        cell_resolved = True

    scale_type = payload.get("scaleType")
    if scale_type is not None and scale_type not in ("proportion", "percent", "likert10", "continuous"):
        return _scrub_validation_detail("scaleType must be one of proportion, percent, likert10, continuous")

    for num_key in ("priorWaveMean", "currentWaveMean"):
        v = payload.get(num_key)
        if v is not None:
            if isinstance(v, bool) or not isinstance(v, (int, float)) or not _is_finite_num(v) or abs(float(v)) > _MAX_ABS_PPI_VALUE:
                return _scrub_validation_detail(f"{num_key} must be a finite number within allowed magnitude")

    def _pick_first(keys: tuple[str, ...]) -> tuple[bool, str | None, Any]:
        for k in keys:
            if k in payload:
                return True, k, payload[k]
        return False, None, None

    has_unlab, k_unlab, v_unlab = _pick_first(("yHatUnlab", "unlabeledPredictions", "twinPredictions"))
    has_ylab, k_ylab, v_ylab = _pick_first(("yLab", "humanObserved", "labeledObserved"))
    has_yhatlab, k_yhatlab, v_yhatlab = _pick_first(("yHatLab", "labeledPredictions", "twinLabeledPredictions"))
    has_direct_arrays = has_ylab or has_yhatlab or has_unlab

    mode = payload.get("mode")
    if mode is not None:
        if mode not in ("direct", "benchmark"):
            return _scrub_validation_detail("mode must be 'direct' or 'benchmark'")
        resolved_mode = mode
    elif not has_direct_arrays and cell_resolved:
        resolved_mode = "benchmark"
    else:
        resolved_mode = "direct"

    if resolved_mode == "benchmark" and not has_direct_arrays:
        small_n = payload.get("n")
        if small_n is not None:
            if not _is_js_int(small_n) or int(small_n) < 2 or int(small_n) > 2000:
                return _scrub_validation_detail("n must be an integer in [2, 2000]")

        big_n = payload.get("N")
        if big_n is not None:
            if not _is_js_int(big_n) or int(big_n) < 1 or int(big_n) > 5000:
                return _scrub_validation_detail("N must be an integer in [1, 5000]")

        corr = payload.get("correlation")
        if corr is not None:
            if isinstance(corr, bool) or not isinstance(corr, (int, float)) or not _is_finite_num(corr) or float(corr) < -1.0 or float(corr) > 1.0:
                return _scrub_validation_detail("correlation must be a finite number in [-1, 1]")

        twin_bias = payload.get("twinBias")
        if twin_bias is not None:
            if isinstance(twin_bias, bool) or not isinstance(twin_bias, (int, float)) or not _is_finite_num(twin_bias) or abs(float(twin_bias)) > _MAX_ABS_PPI_VALUE:
                return _scrub_validation_detail("twinBias must be a finite number within allowed magnitude")
    else:
        if not has_ylab or not has_yhatlab:
            return _scrub_validation_detail("at least 2 paired labeled observations (yLab, yHatLab) are required")
        if not has_unlab:
            return _scrub_validation_detail("at least 1 unlabeled twin prediction (yHatUnlab) are required")

        if not isinstance(v_ylab, list) or len(v_ylab) < 2 or len(v_ylab) > 2000:
            return _scrub_validation_detail(f"{k_ylab} length must be between 2 and 2000")
        for i, item in enumerate(v_ylab):
            if isinstance(item, bool) or not isinstance(item, (int, float)) or not _is_finite_num(item) or abs(float(item)) > _MAX_ABS_PPI_VALUE:
                return _scrub_validation_detail(f"{k_ylab}[{i}] must be a finite number within allowed magnitude")

        if not isinstance(v_yhatlab, list) or len(v_yhatlab) < 2 or len(v_yhatlab) > 2000:
            return _scrub_validation_detail(f"{k_yhatlab} length must be between 2 and 2000")
        for i, item in enumerate(v_yhatlab):
            if isinstance(item, bool) or not isinstance(item, (int, float)) or not _is_finite_num(item) or abs(float(item)) > _MAX_ABS_PPI_VALUE:
                return _scrub_validation_detail(f"{k_yhatlab}[{i}] must be a finite number within allowed magnitude")

        if len(v_ylab) != len(v_yhatlab):
            return _scrub_validation_detail(f"{k_ylab} length ({len(v_ylab)}) must equal {k_yhatlab} length ({len(v_yhatlab)})")

        if not isinstance(v_unlab, list) or len(v_unlab) < 1 or len(v_unlab) > 5000:
            return _scrub_validation_detail(f"{k_unlab} length must be between 1 and 5000")
        for i, item in enumerate(v_unlab):
            if isinstance(item, bool) or not isinstance(item, (int, float)) or not _is_finite_num(item) or abs(float(item)) > _MAX_ABS_PPI_VALUE:
                return _scrub_validation_detail(f"{k_unlab}[{i}] must be a finite number within allowed magnitude")

        demo = payload.get("demographics")
        if demo is not None:
            if not isinstance(demo, list) or len(demo) > 2000 or not all(isinstance(x, dict) for x in demo):
                return _scrub_validation_detail("demographics must be a list of up to 2000 objects")
            if len(demo) != len(v_ylab):
                return _scrub_validation_detail(f"demographics length ({len(demo)}) must match labeled sample length ({len(v_ylab)})")

        unlab_demo = payload.get("unlabeledDemographics")
        if unlab_demo is not None:
            if not isinstance(unlab_demo, list) or len(unlab_demo) > 5000 or not all(isinstance(x, dict) for x in unlab_demo):
                return _scrub_validation_detail("unlabeledDemographics must be a list of up to 5000 objects")
            if len(unlab_demo) != len(v_unlab):
                return _scrub_validation_detail(f"unlabeledDemographics length ({len(unlab_demo)}) must match unlabeled sample length ({len(v_unlab)})")

    return None


_TWIN_AUDIT_SOURCES = frozenset({"deep_personas", "live_minds", "hybrid"})
_PAPER_EXPERIMENT_IDS = (
    "E1_seoul_mobility_climate",
    "E2_rate_hike_housing_shield",
    "E3_national_regional_balance",
    "E4_compound_crisis_resilience",
)
_PAPER_EXPERIMENT_ID_SET = frozenset(_PAPER_EXPERIMENT_IDS)
_OFFLINE_PAPER_PROTOCOL_CATALOG = (
    {
        "id": "E1_seoul_mobility_climate",
        "scale": "city_seoul_25gu",
        "titleKo": "서울 기후동행카드, 대중교통 투자 및 재택근무 패키지",
        "titleEn": "Seoul Climate-Card Transit and WFH Package",
        "primaryBranches": ["transit_logistics", "climate_energy", "epidemiology_contacts", "social_problems", "governance_opinion"],
    },
    {
        "id": "E2_rate_hike_housing_shield",
        "scale": "coupled_city_nation_housing",
        "titleKo": "기준금리 +1.5%p 인상 스트레스 대비 청년 전월세 및 주거공급 완충 패키지",
        "titleEn": "BOK +1.5pp Rate-Hike Stress vs Youth Jeonse/Wolse and Housing Supply Shield",
        "primaryBranches": ["housing_credit", "macro_economy", "demography_sigungu", "governance_opinion"],
    },
    {
        "id": "E3_national_regional_balance",
        "scale": "nation_17sido_228sigungu",
        "titleKo": "전국 17개 시도 및 228개 시군구 균형발전, 보건의료 및 SOC 패키지",
        "titleEn": "National 17-Sido and 228-Sigungu Regional Balance, Healthcare, and SOC Package",
        "primaryBranches": ["demography_sigungu", "transit_logistics", "governance_opinion", "macro_economy"],
    },
    {
        "id": "E4_compound_crisis_resilience",
        "scale": "compound_city_nation_crisis",
        "titleKo": "복합위기(폭염, 인플루엔자 유행, 교통 및 항만 차질, 공급발 물가충격) 회복탄력성 스트레스 테스트",
        "titleEn": "Compound Crisis Stress Test (Heatwave, Influenza Surge, Transit/Port Disruption, Supply CPI Shock)",
        "primaryBranches": ["climate_energy", "epidemiology_contacts", "social_problems", "transit_logistics", "macro_economy"],
    },
)


def _validate_twin_audit_query(q_all: dict[str, list[str]]) -> tuple[dict[str, Any], str | None]:
    allowed = {"source", "seed", "maxSample", "refresh", "token"}
    parsed: dict[str, Any] = {}
    for k, vals in q_all.items():
        if k == "token":
            continue
        if k not in allowed:
            return {}, _scrub_validation_detail("unknown query parameter")
        if len(vals) != 1:
            return {}, _scrub_validation_detail(f"duplicate {k} parameter")
        raw_v = vals[0]
        if not isinstance(raw_v, str) or _utf16_len(raw_v) > 512:
            return {}, _scrub_validation_detail(f"{k} exceeds maximum length")
        if _has_control_chars(raw_v) or _has_lone_surrogate(raw_v) or any(ch in raw_v for ch in ("\u2013", "\u2014", "\u00b7")):
            return {}, _scrub_validation_detail(f"{k} contains invalid characters")
        v = raw_v.strip()
        if k == "source":
            if v not in _TWIN_AUDIT_SOURCES:
                return {}, _scrub_validation_detail("source must be one of: deep_personas, live_minds, hybrid")
            parsed["source"] = v
        elif k == "seed":
            if not re.fullmatch(r"-?[0-9]+", v):
                return {}, _scrub_validation_detail("seed must be an integer")
            sv = int(v)
            if abs(sv) > _MAX_SAFE_JS_INT:
                return {}, _scrub_validation_detail("seed must be a safe integer")
            parsed["seed"] = sv
        elif k == "maxSample":
            if not re.fullmatch(r"[0-9]+", v):
                return {}, _scrub_validation_detail("maxSample must be an integer in [12, 360]")
            mv = int(v)
            if mv < 12 or mv > 360:
                return {}, _scrub_validation_detail("maxSample must be an integer in [12, 360]")
            parsed["max_sample"] = mv
        elif k == "refresh":
            low = v.lower()
            if low in ("1", "true", "yes"):
                parsed["refresh"] = True
            elif low in ("0", "false", "no"):
                parsed["refresh"] = False
            else:
                return {}, _scrub_validation_detail("refresh must be boolean")
    return parsed, None


_PERSONA_SAMPLE_FORMATS = ("prose", "nemotron", "full")
_BAD_PERCENT_RE = re.compile(r"%(?:$|[^0-9A-Fa-f]|[0-9A-Fa-f](?:$|[^0-9A-Fa-f]))")


def _parse_strict_query(raw_query: str) -> tuple[dict[str, list[str]], str | None]:
    if not raw_query:
        return {}, None
    if any(ord(ch) < 0x20 or ord(ch) >= 0x7F for ch in raw_query) or _BAD_PERCENT_RE.search(raw_query):
        return {}, _scrub_validation_detail("malformed query encoding")
    try:
        return urllib.parse.parse_qs(raw_query, keep_blank_values=True, errors="strict"), None
    except UnicodeDecodeError:
        return {}, _scrub_validation_detail("malformed query encoding")


def _validate_persona_sample_query(q_all: dict[str, list[str]]) -> tuple[dict[str, Any], str | None]:
    allowed = {"id", "format", "token"}
    parsed: dict[str, Any] = {}
    for k, vals in q_all.items():
        if k == "token":
            continue
        if k not in allowed:
            return {}, _scrub_validation_detail("unknown query parameter")
        if len(vals) != 1:
            return {}, _scrub_validation_detail(f"duplicate {k} parameter")
        raw_v = vals[0]
        if not isinstance(raw_v, str) or _utf16_len(raw_v) > 512:
            return {}, _scrub_validation_detail(f"{k} exceeds maximum length")
        if _has_control_chars(raw_v) or _has_lone_surrogate(raw_v) or any(ch in raw_v for ch in ("\u2013", "\u2014", "\u00b7")):
            return {}, _scrub_validation_detail(f"{k} contains invalid characters")
        if k == "id":
            clean_id, id_err = _validate_mind_query_id(raw_v)
            if id_err is not None or not clean_id:
                return {}, _scrub_validation_detail("valid id required")
            parsed["id"] = clean_id
        elif k == "format":
            v = raw_v.strip()
            if v not in _PERSONA_SAMPLE_FORMATS:
                return {}, _scrub_validation_detail("format must be one of: prose, nemotron, full")
            parsed["format"] = v
    return parsed, None


def _validate_paper_experiments_payload(payload: Any) -> str | None:
    if not isinstance(payload, dict):
        return _scrub_validation_detail("paper experiments payload must be a JSON object")
    tree_err = _check_mind_json_tree(payload, "paper_experiments", max_depth=8)
    if tree_err is not None:
        return _scrub_validation_detail(tree_err)
    allowed = {"seeds", "weeks", "experiments", "calibrationMode", "includePerSeed"}
    for k in payload.keys():
        if k not in allowed:
            return _scrub_validation_detail(f"unknown parameter: {k}")
    if "seeds" in payload and payload["seeds"] is not None:
        raw_seeds = payload["seeds"]
        if not isinstance(raw_seeds, list) or len(raw_seeds) < 1 or len(raw_seeds) > 5:
            return _scrub_validation_detail("seeds must be an array of 1 to 5 safe integers")
        seen_s: set[int] = set()
        for idx, sv in enumerate(raw_seeds):
            if not _is_js_int(sv):
                return _scrub_validation_detail(f"seeds[{idx}] must be a safe integer")
            iv = int(sv)
            if iv in seen_s:
                return _scrub_validation_detail(f"duplicate seed: {iv}")
            seen_s.add(iv)
    if "weeks" in payload and payload["weeks"] is not None:
        w = payload["weeks"]
        if not _is_js_int(w) or int(w) < 4 or int(w) > 52:
            return _scrub_validation_detail("weeks must be an integer in [4, 52]")
    if "experiments" in payload and payload["experiments"] is not None:
        exps = payload["experiments"]
        if not isinstance(exps, list) or len(exps) < 1 or len(exps) > len(_PAPER_EXPERIMENT_IDS):
            return _scrub_validation_detail("experiments must contain 1 to 4 canonical experiment IDs")
        seen_e: set[str] = set()
        for idx, eid in enumerate(exps):
            if not isinstance(eid, str) or eid not in _PAPER_EXPERIMENT_ID_SET:
                return _scrub_validation_detail(f"unknown experiment ID at experiments[{idx}]")
            if eid in seen_e:
                return _scrub_validation_detail(f"duplicate experiment ID: {eid}")
            seen_e.add(eid)
    if "calibrationMode" in payload and payload["calibrationMode"] is not None:
        if payload["calibrationMode"] not in ("off", "inherit"):
            return _scrub_validation_detail("calibrationMode must be 'off' or 'inherit'")
    if "includePerSeed" in payload and payload["includePerSeed"] is not None:
        if not isinstance(payload["includePerSeed"], bool):
            return _scrub_validation_detail("includePerSeed must be a boolean")
    return None


def _infer_oracle_decision_studio_spec(prompt: str) -> dict | None:
    if not isinstance(prompt, str) or not prompt.strip():
        return None
    p = prompt.strip().lower()

    if any(k in p for k in (
        "기후동행카드", "교통요금", "대중교통 요금", "지하철 요금", "버스 요금", "정기권",
        "climate card", "transit fare", "transit pass", "subway fare",
    )):
        return {"templateId": "seoul_transit_climate_card", "cohort": {"sido": "서울"}, "waves": 4, "seeds": [2026], "maxCitizens": 90}

    # Check specific subscription/SaaS tier pricing before generic "pricing"
    if any(k in p for k in (
        "구독", "구독료", "요금제", "디지털 서비스", "ai 서비스", "멤버십",
        "subscription", "saas pricing", "tier pricing", "ai service", "membership fee",
    )):
        return {"templateId": "digital_ai_subscription", "waves": 4, "seeds": [2026], "maxCitizens": 90}

    if any(k in p for k in (
        "청년 주거 지원", "월세 지원", "전세 지원", "청년 임차", "전월세 지원",
        "youth housing support", "rent subsidy", "jeonse subsidy", "wolse subsidy",
    )):
        return {"templateId": "youth_housing_jeonse_wolse", "waves": 4, "seeds": [2026], "maxCitizens": 90}

    if any(k in p for k in (
        "스마트 돌봄", "어르신 돌봄", "노인 돌봄 프로그램", "돌봄 참여",
        "smart care", "senior care program", "elderly care adoption",
    )):
        return {"templateId": "senior_smart_care", "waves": 4, "seeds": [2026], "maxCitizens": 90}

    if any(k in p for k in (
        "지방 이주", "지역 이주", "이주 인센티브", "정착 지원금", "귀촌", "비수도권 이주",
        "relocation incentive", "regional relocation", "moving subsidy",
    )):
        return {"templateId": "regional_relocation_incentive", "waves": 4, "seeds": [2026], "maxCitizens": 90}

    if any(k in p for k in (
        "가격 인상", "가격 탄력", "프로모션", "할인", "소비자 반응", "구매 의향", "외식 가격", "유통", "시장 반응", "매출", "마케팅",
        "pricing", "price elasticity", "promotion", "consumer reaction", "market reaction", "retail", "willingness to pay",
    )):
        return {"templateId": "retail_dining_price_promo", "waves": 4, "seeds": [2026], "maxCitizens": 90}

    if (
        _ORACLE_RCT_WORD_RE.search(p) is not None
        or any(k in p for k in (
            "의사결정 스튜디오", "코호트", "무작위 대조", "a/b 테스트", "다중 웨이브", "확산 반응", "정책 반응", "시장 실험", "소비자 실험",
            "decision studio", "cohort rct", "randomized controlled", "a/b test", "multi-wave diffusion", "policy reaction", "consumer panel",
        ))
    ):
        return {"templateId": "retail_dining_price_promo", "waves": 4, "seeds": [2026], "maxCitizens": 90}

    return None


def _check_experiment_tree(val: Any, path: str = "spec", depth: int = 0, max_depth: int = 12) -> str | None:
    if depth > max_depth:
        return f"experiment payload nesting too deep at {path}"
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if not _is_finite_num(val):
            return f"{path} must be a finite number"
        return None
    if isinstance(val, list):
        for i, item in enumerate(val):
            err = _check_experiment_tree(item, f"{path}[{i}]", depth + 1, max_depth=max_depth)
            if err is not None:
                return err
        return None
    if isinstance(val, dict):
        for k, v in val.items():
            if k in _EXPERIMENT_DANGEROUS_KEYS:
                return f"forbidden key in experiment payload: {path}.{k}"
            err = _check_experiment_tree(v, f"{path}.{k}", depth + 1, max_depth=max_depth)
            if err is not None:
                return err
    return None


def _validate_experiment_policy(raw: Any, arm_label: str) -> str | None:
    if raw is None:
        return None
    if not isinstance(raw, dict):
        return f"{arm_label}.policy must be a JSON object"
    for sub in ("seoul", "nation", "economy"):
        if sub not in raw:
            continue
        sub_obj = raw[sub]
        if not isinstance(sub_obj, dict):
            return f"{arm_label}.policy.{sub} must be a JSON object"
        for k, v in sub_obj.items():
            if sub in ("seoul", "nation") and k == "share":
                if not isinstance(v, dict):
                    return f"{arm_label}.policy.{sub}.share must be a JSON object"
                allowed = _SEOUL_SHARE_KEYS if sub == "seoul" else _NATION_SHARE_KEYS
                for sk, sv in v.items():
                    if sk not in allowed:
                        return f"{arm_label}.policy.{sub}.share has unsupported sector key: {sk}"
                    if not _is_finite_num(sv):
                        return f"{arm_label}.policy.{sub}.share.{sk} must be a finite number"
            elif sub == "seoul" and k == "housing":
                if not (isinstance(v, bool) or _is_finite_num(v)):
                    return f"{arm_label}.policy.seoul.housing must be a boolean or finite number"
            elif sub == "economy" and k == "autoRate":
                if not isinstance(v, bool):
                    return f"{arm_label}.policy.economy.autoRate must be a boolean"
            elif sub == "economy":
                if v is not None and not _is_finite_num(v):
                    return f"{arm_label}.policy.economy.{k} must be a finite number or null"
            else:
                if not _is_finite_num(v):
                    return f"{arm_label}.policy.{sub}.{k} must be a finite number"
    return None


def _validate_experiment_shocks(raw: Any, arm_label: str) -> str | None:
    if raw is None:
        return None
    if not isinstance(raw, list):
        return f"{arm_label}.shocks must be a list"
    if len(raw) > 16:
        return f"{arm_label}.shocks cannot exceed 16 entries"
    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            return f"{arm_label}.shocks[{idx}] must be a JSON object"
        kind = item.get("kind")
        if not isinstance(kind, str) or kind.strip() not in _EXPERIMENT_SHOCK_KINDS:
            return f"{arm_label}.shocks[{idx}].kind is invalid"
        for skey in ("region", "label", "id"):
            if skey in item and not isinstance(item[skey], str):
                return f"{arm_label}.shocks[{idx}].{skey} must be a string"
        for nkey in ("severity", "durationDays", "startDay"):
            if nkey in item and not _is_finite_num(item[nkey]):
                return f"{arm_label}.shocks[{idx}].{nkey} must be a finite number"
    return None


def _validate_experiment_payload_raw(payload: Any) -> str | None:
    if not isinstance(payload, dict):
        return "experiment payload must be a JSON object"
    tree_err = _check_experiment_tree(payload, "spec")
    if tree_err is not None:
        return tree_err
    if "weeks" in payload:
        w = payload["weeks"]
        if isinstance(w, bool) or not isinstance(w, int) or w < 1 or w > 104:
            return "weeks must be an integer between 1 and 104"
    if "calibrationMode" in payload:
        cm = payload["calibrationMode"]
        if cm not in ("off", "inherit"):
            return 'calibrationMode must be "off" or "inherit"'
    if "seed" in payload and payload["seed"] is not None:
        s = payload["seed"]
        if isinstance(s, bool) or not isinstance(s, int) or not _is_finite_num(s) or abs(s) > _MAX_SAFE_JS_INT:
            return "seed must be a finite safe integer"
    for bkey in ("includeTrajectory", "includeSectors"):
        if bkey in payload and not isinstance(payload[bkey], bool):
            return f"{bkey} must be a boolean"
    if "name" in payload and not isinstance(payload["name"], str):
        return "name must be a string"
    if "policy" in payload:
        err = _validate_experiment_policy(payload["policy"], "policy")
        if err is not None:
            return err
    if "shocks" in payload:
        err = _validate_experiment_shocks(payload["shocks"], "shocks")
        if err is not None:
            return err
    for arm_key in ("control", "treatment"):
        if arm_key in payload and payload[arm_key] is not None:
            arm = payload[arm_key]
            if not isinstance(arm, dict):
                return f"{arm_key} must be a JSON object"
            if "policy" in arm:
                err = _validate_experiment_policy(arm["policy"], arm_key)
                if err is not None:
                    return err
            if "shocks" in arm:
                err = _validate_experiment_shocks(arm["shocks"], arm_key)
                if err is not None:
                    return err
    return None


def _validate_experiment_payload(payload: Any) -> str | None:
    """Strictly validate POST /api/experiment and WS experiment payloads before calling macro-service."""
    err = _validate_experiment_payload_raw(payload)
    return _scrub_validation_detail(err) if err is not None else None


_POLICY_ADVISE_OBJECTIVES = frozenset({
    "balanced",
    "fertility",
    "inflation",
    "isolation",
    "extinction_risk",
    "social_resilience",
    "climate_energy",
})
_POLICY_ADVISE_PACKAGE_IDS = frozenset({
    "balanced_region",
    "cost_of_living_relief",
    "care_and_resilience",
    "commute_and_housing",
    "fiscal_stability",
    "fertility_and_childcare",
    "inflation_stabilizer",
    "senior_isolation_shield",
    "regional_extinction_defense",
    "urban_safety_resilience",
    "clean_grid_and_cool_city",
})
_SEOUL_POLICY_KEYS = frozenset({"wfh", "fare", "transitFare", "tax", "localTax", "housing", "equity", "share"})
_NATION_POLICY_KEYS = frozenset({"tax", "local", "balance", "share"})
_ECON_POLICY_KEYS = frozenset({
    "baseRate",
    "interestRate",
    "minWage",
    "vat",
    "incomeTaxScale",
    "basicPension",
    "rentCapPct",
    "commRentCapPct",
    "smallBizSubsidy",
    "autoRate",
    "wfh",
})


def _validate_strict_candidate_policy(raw: Any, label: str) -> str | None:
    if not isinstance(raw, dict):
        return f"{label}.policy must be a JSON object"
    for k, sub_obj in raw.items():
        if k not in ("seoul", "nation", "economy"):
            return f"{label}.policy has unsupported section: {k}"
        if not isinstance(sub_obj, dict):
            return f"{label}.policy.{k} must be a JSON object"
        allowed_top = _SEOUL_POLICY_KEYS if k == "seoul" else (_NATION_POLICY_KEYS if k == "nation" else _ECON_POLICY_KEYS)
        for pk in sub_obj.keys():
            if pk not in allowed_top:
                return f"{label}.policy.{k} has unsupported key: {pk}"
    return _validate_experiment_policy(raw, label)


def _validate_policy_advise_payload_raw(payload: Any) -> str | None:
    if not isinstance(payload, dict):
        return "policy advise payload must be a JSON object"
    tree_err = _check_experiment_tree(payload, "spec", max_depth=10)
    if tree_err is not None:
        return tree_err
    if "weeks" in payload:
        w = payload["weeks"]
        if isinstance(w, bool) or not isinstance(w, int) or w < 1 or w > 26:
            return "weeks must be an integer between 1 and 26"
    if "maxCandidates" in payload:
        mc = payload["maxCandidates"]
        if isinstance(mc, bool) or not isinstance(mc, int) or mc < 1 or mc > 8:
            return "maxCandidates must be an integer between 1 and 8"
    if "objective" in payload:
        obj = payload["objective"]
        if not isinstance(obj, str) or obj.strip() not in _POLICY_ADVISE_OBJECTIVES:
            return "objective must be one of: balanced, fertility, inflation, isolation, extinction_risk, social_resilience, climate_energy"
    if "calibrationMode" in payload:
        cm = payload["calibrationMode"]
        if cm not in ("off", "inherit"):
            return 'calibrationMode must be "off" or "inherit"'
    if "seed" in payload and payload["seed"] is not None:
        s = payload["seed"]
        if isinstance(s, bool) or not isinstance(s, int) or not _is_finite_num(s) or abs(s) > _MAX_SAFE_JS_INT:
            return "seed must be a finite safe integer"
    if "shocks" in payload and payload["shocks"] is not None:
        shocks = payload["shocks"]
        if not isinstance(shocks, list):
            return "shocks must be a list"
        if len(shocks) > 4:
            return "shocks cannot exceed 4 entries"
        err = _validate_experiment_shocks(shocks, "spec")
        if err is not None:
            return err
    has_pkg_ids = False
    pkg_count = 0
    if "packageIds" in payload and payload["packageIds"] is not None:
        has_pkg_ids = True
        pids = payload["packageIds"]
        if not isinstance(pids, list):
            return "packageIds must be a list"
        if len(pids) > 8:
            return "packageIds cannot exceed 8 entries"
        for idx, pid in enumerate(pids):
            if not isinstance(pid, str) or pid.strip() not in _POLICY_ADVISE_PACKAGE_IDS:
                return f"packageIds[{idx}] is unknown"
        pkg_count = len(pids)
    custom_count = 0
    if "customCandidates" in payload and payload["customCandidates"] is not None:
        cands = payload["customCandidates"]
        if not isinstance(cands, list):
            return "customCandidates must be a list"
        if len(cands) > 8:
            return "customCandidates cannot exceed 8 entries"
        seen_ids: set[str] = set()
        for idx, item in enumerate(cands):
            if not isinstance(item, dict):
                return f"customCandidates[{idx}] must be a JSON object"
            cid = item.get("id")
            cid_s = _scrub_policy_text(cid, 48)
            if not isinstance(cid, str) or not cid_s:
                return f"customCandidates[{idx}].id must be a non-empty string"
            if cid_s in seen_ids:
                return f"customCandidates contains duplicate id: {cid_s}"
            seen_ids.add(cid_s)
            for nkey in ("nameKo", "nameEn"):
                if nkey in item and not isinstance(item[nkey], str):
                    return f"customCandidates[{idx}].{nkey} must be a string"
            perr = _validate_strict_candidate_policy(item.get("policy"), f"customCandidates[{idx}]")
            if perr is not None:
                return perr
        custom_count = len(cands)
    if has_pkg_ids and pkg_count == 0 and custom_count == 0:
        return "at least one candidate policy is required"
    return None


def _validate_policy_advise_payload(payload: Any) -> str | None:
    """Strictly validate POST /api/policy/advise and WS policy_advise payloads before calling macro-service."""
    err = _validate_policy_advise_payload_raw(payload)
    return _scrub_validation_detail(err) if err is not None else None


def _sanitize_surrogates(s: str) -> str:
    if any(0xD800 <= ord(ch) <= 0xDFFF for ch in s):
        return s.encode("utf-8", errors="replace").decode("utf-8")
    return s


def _sanitize_json_numbers(obj: Any, depth: int = 0, *, scrub_banned_punct: bool = False) -> Any:
    """Recursively sanitize floats (NaN/Inf/-Inf -> None, -0.0 -> 0.0), lone surrogates, and optionally banned punctuation."""
    if depth > 32:
        return None
    if isinstance(obj, bool) or obj is None:
        return obj
    if isinstance(obj, str):
        clean_s = _sanitize_surrogates(obj)
        if scrub_banned_punct:
            return clean_s.replace("\u2013", ",").replace("\u2014", ",").replace("\u00b7", ",")
        return clean_s
    if isinstance(obj, float):
        if not math.isfinite(obj):
            return None
        return 0.0 if obj == 0.0 else obj
    if isinstance(obj, int):
        try:
            return obj if math.isfinite(float(obj)) else None
        except OverflowError:
            return None
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if isinstance(k, str):
                clean_k = _sanitize_surrogates(k)
                if scrub_banned_punct:
                    clean_k = clean_k.replace("\u2013", ",").replace("\u2014", ",").replace("\u00b7", ",")
            else:
                clean_k = k
            out[clean_k] = _sanitize_json_numbers(v, depth + 1, scrub_banned_punct=scrub_banned_punct)
        return out
    if isinstance(obj, (list, tuple)):
        return [_sanitize_json_numbers(v, depth + 1, scrub_banned_punct=scrub_banned_punct) for v in obj]
    return obj


def _validate_shock_payload_raw(payload: Any) -> str | None:
    if not isinstance(payload, dict) or not payload:
        return "shock payload must be a non-empty JSON object"
    tree_err = _check_experiment_tree(payload, "shock", max_depth=8)
    if tree_err is not None:
        return tree_err
    if "action" in payload:
        raw_action = payload["action"]
        if not isinstance(raw_action, str):
            return "shock action must be a string"
        action = raw_action.strip().lower()
    else:
        action = "add"
    if action not in ("add", "clear", "clear_all"):
        return "shock action must be add, clear, or clear_all"
    if action in ("clear", "clear_all"):
        for skey in ("id", "kind", "region"):
            if skey in payload and payload[skey] is not None:
                if not isinstance(payload[skey], str) or (skey == "kind" and not payload[skey].strip()):
                    return f"shock.{skey} must be a non-empty string"
        return None
    kind = payload.get("kind")
    if not isinstance(kind, str) or kind.strip() not in _EXPERIMENT_SHOCK_KINDS:
        return f"unsupported shock kind: {kind!r}"
    for skey in ("region", "label", "id"):
        if skey in payload and payload[skey] is not None and not isinstance(payload[skey], str):
            return f"shock.{skey} must be a string"
    for skey in ("weather", "event"):
        if skey in payload and payload[skey] is not None and not isinstance(payload[skey], str):
            return f"shock.{skey} must be a string or null"
    for nkey in ("severity", "durationDays", "startDay", "day"):
        if nkey in payload and payload[nkey] is not None and not _is_finite_num(payload[nkey]):
            return f"shock.{nkey} must be a finite number"
    return None


def _validate_shock_payload(payload: Any) -> str | None:
    """Strictly validate POST /api/shock and WS shock payloads with offline 400 parity."""
    err = _validate_shock_payload_raw(payload)
    return _scrub_validation_detail(err) if err is not None else None


def _infer_oracle_policy_objective(prompt: str) -> str | None:
    """Infer a counterfactual policy objective when an Oracle prompt asks a policy or social-problem question."""
    text = str(prompt or "").strip().lower()
    if not text:
        return None
    rules = (
        ("fertility", ("출산", "저출산", "저출생", "보육", "어린이집", "fertility", "birthrate", "childcare", "daycare")),
        (
            "inflation",
            (
                "물가", "인플레", "금리", "월세", "임대료", "생활비",
                "전세", "전월세", "전환율", "월세화", "dsr", "주거비", "주거사다리", "rir",
                "inflation", "cpi", "rent", "cost of living", "interest rate",
                "jeonse", "wolse", "housing ladder", "mortgage stress",
            ),
        ),
        ("isolation", ("고립", "외로움", "독거", "고독", "어르신", "노인", "isolation", "lonely", "loneliness", "elderly", "senior")),
        ("extinction_risk", ("소멸", "지방균형", "균형발전", "인구감소", "청년유출", "extinction", "regional balance", "rural")),
        (
            "climate_energy",
            (
                "열섬", "도시열섬", "미세먼지", "초미세먼지", "대기질", "공기질",
                "전력", "전력망", "전력예비율", "예비율", "예비력", "정전", "블랙아웃",
                "최대전력", "피크전력", "폭염전력", "냉방전력",
                "재생에너지", "신재생", "태양광", "풍력", "청정에너지", "에너지전환",
                "탄소", "탄소집약도", "온실가스", "기후",
                "uhi", "heat island", "pm2.5", "pm25", "air quality", "fine dust",
                "power grid", "peak load", "reserve margin", "blackout", "electricity",
                "renewable", "clean energy", "solar", "carbon", "emissions", "climate",
            ),
        ),
        (
            "social_resilience",
            (
                "폭염", "침수", "반지하", "심정지", "구급", "응급", "119", "출퇴근", "통근", "사회문제", "소아과",
                "독감", "인플루엔자", "감염", "전염", "유행", "방역", "백신", "접종", "응급실", "병상",
                "온열질환", "한랭질환", "보건", "공중보건", "역학",
                "혼잡도", "지하철", "항만", "물류", "공급망", "컨테이너", "ktx", "srt", "파업",
                "heatwave", "flood", "cardiac", "ems", "commute", "social problem", "resilience",
                "flu", "influenza", "epidemic", "outbreak", "r_eff", "ili", "vaccine", "vaccination",
                "hospital surge", "er surge", "public health", "heat illness", "cold illness",
                "port disruption", "supply chain", "subway crowding", "freight", "logistics",
            ),
        ),
        ("balanced", ("정책", "대안", "최적", "파레토", "반사실", "예산", "재정", "처방", "해법", "policy", "recommend", "pareto", "counterfactual", "trade-off", "budget")),
    )
    for obj, keywords in rules:
        if any(kw in text for kw in keywords):
            return obj
    return None


class BackboneFanout(Fanout):
    """Fanout subclass adding async {"chat": ...}, {"oracle": ...}, {"policy": ...}, {"shock": ...}, {"experiment": ...}, {"policy_advise": ...} routing,
    order-independent JSON command dispatch, and client count change notification for active/idle wakeup."""

    def __init__(self, *args, on_chat=None, on_oracle=None, on_policy=None, on_shock=None, on_calibrate=None, on_panel=None, on_experiment=None, on_policy_advise=None, on_client_change=None, on_community=None, community_state=None, **kwargs):
        super().__init__(*args, **kwargs)
        self.on_community = on_community
        self.community_state = community_state
        self.on_chat = on_chat
        self.on_oracle = on_oracle
        self.on_policy = on_policy
        self.on_shock = on_shock
        self.on_calibrate = on_calibrate
        self.on_panel = on_panel
        self.on_experiment = on_experiment
        self.on_policy_advise = on_policy_advise
        self.on_client_change = on_client_change

    def _consume_ask_budget(self, c: Client, relay: bool) -> str | None:
        rate, burst, cap = (
            (self.relay_ask_per_s, self.relay_ask_per_s, self.relay_ask_inflight)
            if relay
            else (self.ask_per_s, self.ask_burst, self.ask_inflight)
        )
        now = time.monotonic()
        c.atokens = min(burst, (burst if c.atokens is None else c.atokens) + (now - c.t_atokens) * rate)
        c.t_atokens = now
        if c.atokens < 1.0:
            return "rate"
        if c.asking >= cap:
            return "busy"
        c.atokens -= 1.0
        c.asking += 1
        return None

    def _start_chat(self, c: Client, data: dict):
        self.stats["ask_msgs"] += 1
        rid = data.get("rid")
        if self.on_chat is None:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(
                self._reply(c, {"chat": {"ok": False, "available": False, "error": "unsupported", "estimated": True}, "rid": rid})
            )
            return
        relay = "relay" in data and self.relay_max_sub > 0 and c.peer in self.relay_hosts
        err = self._consume_ask_budget(c, relay)
        if err:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(
                self._reply(c, {"chat": {"ok": False, "available": False, "error": err, "estimated": True}, "rid": rid})
            )
            return
        asyncio.ensure_future(self._answer_chat(c, data, rid))

    async def _answer_chat(self, c: Client, req: dict, rid):
        try:
            payload = req.get("chat")
            if not isinstance(payload, dict):
                res = {"ok": False, "available": False, "error": "bad_request", "estimated": True}
            else:
                res = await self.on_chat(payload)
        except Exception as e:
            res = {"ok": False, "available": False, "error": type(e).__name__, "estimated": True}
        finally:
            c.asking -= 1
        self.stats["ask_answered"] += 1
        out = {"chat": res}
        if rid is not None:
            out["rid"] = rid
        await self._reply(c, out)

    def _start_oracle(self, c: Client, data: dict):
        self.stats["ask_msgs"] += 1
        rid = data.get("rid")
        if self.on_oracle is None:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(
                self._reply(c, {"oracle": {"ok": False, "available": False, "error": "unsupported", "estimated": True}, "rid": rid})
            )
            return
        relay = "relay" in data and self.relay_max_sub > 0 and c.peer in self.relay_hosts
        err = self._consume_ask_budget(c, relay)
        if err:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(
                self._reply(c, {"oracle": {"ok": False, "available": False, "error": err, "estimated": True}, "rid": rid})
            )
            return
        asyncio.ensure_future(self._answer_oracle(c, data, rid))

    async def _answer_oracle(self, c: Client, req: dict, rid):
        try:
            payload = req.get("oracle")
            if not isinstance(payload, dict):
                res = {"ok": False, "available": False, "error": "bad_request", "estimated": True}
            else:
                res = await self.on_oracle(payload)
        except Exception as e:
            res = {"ok": False, "available": False, "error": type(e).__name__, "estimated": True}
        finally:
            c.asking -= 1
        self.stats["ask_answered"] += 1
        out = {"oracle": res}
        if rid is not None:
            out["rid"] = rid
        await self._reply(c, out)

    def _start_macro_cmd(self, c: Client, key: str, handler, data: dict):
        self.stats["ask_msgs"] += 1
        rid = data.get("rid")
        if handler is None:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(
                self._reply(c, {key: {"ok": False, "available": False, "error": "unsupported", "estimated": True}, "rid": rid})
            )
            return
        relay = "relay" in data and self.relay_max_sub > 0 and c.peer in self.relay_hosts
        err = self._consume_ask_budget(c, relay)
        if err:
            self.stats["ask_rejected"] += 1
            asyncio.ensure_future(
                self._reply(c, {key: {"ok": False, "available": False, "error": err, "estimated": True}, "rid": rid})
            )
            return
        asyncio.ensure_future(self._answer_macro_cmd(c, key, handler, data, rid))

    async def _answer_macro_cmd(self, c: Client, key: str, handler, req: dict, rid):
        try:
            payload = req.get(key)
            if not isinstance(payload, dict):
                res = {"ok": False, "available": False, "error": "bad_request", "estimated": True}
            else:
                res = await handler(payload)
        except Exception as e:
            res = {"ok": False, "available": False, "error": type(e).__name__, "estimated": True}
        finally:
            c.asking -= 1
        self.stats["ask_answered"] += 1
        out = {key: res}
        if rid is not None:
            out["rid"] = rid
        await self._reply(c, out)

    async def handler(self, ws):
        if len(self.clients) >= self.max_clients:
            self.stats["rejected_full"] += 1
            await ws.close(1013, "server full")
            return
        c = Client(ws, self._peer(ws))
        c.tokens = self.sub_burst
        self.clients[ws] = c
        self.stats["connections"] += 1
        if self.on_client_change is not None:
            self.on_client_change(len(self.clients))
        c.writer = asyncio.ensure_future(self._writer(c))
        try:
            if self.community_state:
                await self._reply(c, {"communityState": self.community_state()})
            async for msg in ws:
                if not isinstance(msg, str):
                    continue
                try:
                    data = json.loads(msg)
                except Exception:
                    continue
                if not isinstance(data, dict):
                    continue
                if "stats" in data:
                    await self._reply(c, {"stats": self.snapshot()})
                    continue
                if "agent" in data:
                    self._ask(c, msg)
                    continue
                if "chat" in data:
                    self._start_chat(c, data)
                    continue
                if "oracle" in data:
                    self._start_oracle(c, data)
                    continue
                if "community" in data:
                    self._start_macro_cmd(c, "community", self.on_community, data)
                    continue
                if "policy" in data:
                    self._start_macro_cmd(c, "policy", self.on_policy, data)
                    continue
                if "shock" in data:
                    self._start_macro_cmd(c, "shock", self.on_shock, data)
                    continue
                if "calibrate" in data:
                    self._start_macro_cmd(c, "calibrate", self.on_calibrate, data)
                    continue
                if "panel" in data:
                    self._start_macro_cmd(c, "panel", self.on_panel, data)
                    continue
                if "experiment" in data:
                    self._start_macro_cmd(c, "experiment", self.on_experiment, data)
                    continue
                if "policy_advise" in data:
                    self._start_macro_cmd(c, "policy_advise", self.on_policy_advise, data)
                    continue
                if "sub" in data:
                    self.stats["sub_msgs"] += 1
                    if not self._allow_sub(c):
                        self.stats["sub_rejected"] += 1
                        continue
                    limit = self.max_sub
                    if "relay" in data and self.relay_max_sub > 0 and c.peer in self.relay_hosts:
                        c.relay = True
                        limit = self.relay_max_sub
                    keys = parse_sub(msg, limit)
                    if keys is not None:
                        self.subscribe(c, keys)
                    continue
                if self.on_command is not None:
                    try:
                        reply = self.on_command(data)
                    except Exception:
                        reply = None
                    if reply is not None:
                        await self._reply(c, reply)
        except Exception:
            pass
        finally:
            self._remove(c)
            if self.on_client_change is not None:
                self.on_client_change(len(self.clients))
            if c.writer is not None:
                c.writer.cancel()


# ------------------------------------------------------------------------------ Unified Backbone Server
CORS_HEADERS = (
    "Access-Control-Allow-Origin: *\r\n"
    "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
    "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
)

HTTP_STATUS = {
    200: "OK",
    204: "No Content",
    400: "Bad Request",
    401: "Unauthorized",
    404: "Not Found",
    413: "Payload Too Large",
    500: "Internal Server Error",
    501: "Not Implemented",
    503: "Service Unavailable",
}


class BackboneServer:
    """Single-port HTTP + RFC 6455 WebSocket workstation simulation server."""

    def __init__(
        self,
        hub: TileHub,
        *,
        profile: str = "rtx5080-balanced",
        tick_real_s: float = 0.25,
        idle_tick_s: float = 2.0,
        heartbeat_s: float = 5.0,
        max_sub: int = MAX_SUB,
        relay_max_sub: int = 4096,
        relay_hosts=("127.0.0.1", "::1"),
        send_timeout: float = 10.0,
        max_clients: int = 10000,
        token: str = "",
        preflight: dict | None = None,
        vram_limit_gb: float = 0.0,
        minds_url: str = "",
        bridge=None,
        macro_url: str = "",
        macro_every: float = 15.0,
        social_every: float = 20.0,
        audit_every: float = 30.0,
        calibrate_every: float = 60.0,
        panel_every: float = 45.0,
        auto_calibrate: bool = True,
        anchors_path: str = "",
        state_dir: str = "",
        checkpoint_every: float = 60.0,
        seed: int = 2026,
        oracle_provider: str = "auto",
        oracle_url: str = "",
        oracle_model: str = "",
        repo_context_path: str = "",
        log=print,
    ):
        self.hub = hub
        self.profile = profile
        self.tick_real_s = float(tick_real_s)
        self.idle_tick_s = float(idle_tick_s)
        self.heartbeat_s = float(heartbeat_s)
        self.token = str(token or "")
        self.preflight = preflight or {}
        self.vram_limit_gb = float(vram_limit_gb or 0.0)
        self.minds_url = str(minds_url or "").rstrip("/")
        self.minds_proxy = MindHttpProxy(self.minds_url) if self.minds_url else None
        self.bridge = bridge
        self.macro_url = str(macro_url or "").rstrip("/")
        self.macro_every = max(1.0, float(macro_every))
        self.social_every = max(1.0, float(social_every))
        self.audit_every = max(2.0, float(audit_every))
        self.calibrate_every = max(2.0, float(calibrate_every))
        self.panel_every = max(2.0, float(panel_every))
        self.auto_calibrate = bool(auto_calibrate)
        self.anchors_path = str(anchors_path or "").strip()
        self.auditor = RealityAuditor(anchors_path=self.anchors_path or None)
        self.calibrator = KoreanStatsCalibrator(anchors_path=self.anchors_path or None)
        self.macro_client = MacroHttpClient(self.macro_url, token=self.token) if self.macro_url else None
        self.mind_social_client = MindSocialClient(self.minds_url, token=self.token) if self.minds_url else None
        self.coupler = MacroCoupler(
            self.macro_client,
            mind_social_client=self.mind_social_client,
            auditor=None,  # RealityAuditor runs on self.pool to avoid racing engine state
            calibrator=self.calibrator,
            macro_every_s=self.macro_every,
            social_every_s=self.social_every,
            audit_every_s=self.audit_every,
            calibrate_every_s=self.calibrate_every,
            panel_every_s=self.panel_every,
            auto_calibrate=self.auto_calibrate,
        )
        self._last_audit_mono: float = -1e9
        self.state_dir = str(state_dir or "")
        self.checkpoint_every = max(1.0, float(checkpoint_every))
        self.seed = int(seed)
        self.oracle_provider = str(oracle_provider or "auto").strip().lower()
        self.oracle_url = str(oracle_url or "").strip().rstrip("/")
        self.oracle_model = str(oracle_model or "").strip()
        default_repo_ctx = Path(__file__).resolve().parents[2] / "public" / "data" / "repo-context.json"
        self.repo_context_path = Path(repo_context_path) if repo_context_path else default_repo_ctx
        self._repo_context: dict | None = self._load_repo_context()
        self.log = log

        self.websockets_pkg = has_websockets_pkg()
        self.pool = concurrent.futures.ThreadPoolExecutor(1, thread_name_prefix="nsim-backbone")
        self.http_pool = concurrent.futures.ThreadPoolExecutor(4, thread_name_prefix="nsim-http")
        self.ckpt_pool = concurrent.futures.ThreadPoolExecutor(1, thread_name_prefix="nsim-ckpt")
        self.shared = getattr(hub, "shared_world", None)
        self._community = self.shared.snapshot() if self.shared else None
        self._ckpt_lock = threading.Lock()
        self.fan = BackboneFanout(
            max_sub=max_sub,
            relay_max_sub=relay_max_sub,
            relay_hosts=relay_hosts,
            send_timeout=send_timeout,
            max_clients=max_clients,
            on_tiles_changed=self._on_tiles_changed,
            extra_stats=self._extra_stats,
            on_command=self._command,
            on_ask=self._ask,
            on_chat=self._chat,
            on_oracle=self._oracle,
            on_policy=self._policy,
            on_shock=self._shock,
            on_calibrate=self._calibrate,
            on_panel=self._panel,
            on_experiment=self._experiment_ws,
            on_policy_advise=self._policy_advise_ws,
            on_client_change=self._on_client_change,
            on_community=self._community_ws if self.shared else None,
            community_state=self._community_state if self.shared else None,
        )

        self.mode = "idle"
        self.hot: list[list] = []
        self.hot_every_s = 10.0
        self._hot_t = -1e9
        self.tick_ms: list[float] = []
        self.lag_ms_max = 0.0
        self.t_start = time.monotonic()
        self.sim = {
            "ticks": 0,
            "errors": 0,
            "encoded_changed": 0,
            "game_s": float(self.hub.engine.now),
            "last_error": "",
        }
        self._activities: dict[str, int] = {name: 0 for name in ACT_NAMES}
        self._completed = (self.sim["game_s"], self._activities)
        self._stop: asyncio.Event | None = None
        self._wake: asyncio.Event | None = None
        self._http_writers: set[asyncio.StreamWriter] = set()

        # Checkpoint metadata
        self._ckpt_path = os.path.join(self.state_dir, "backbone-state.json") if self.state_dir else ""
        self._ckpt_count = 0
        self._ckpt_last_utc_ms: int | None = None
        self._ckpt_restored_from: int | None = None
        self._ckpt_last_mono = time.monotonic()
        if self._ckpt_path:
            try:
                os.makedirs(self.state_dir, exist_ok=True)
            except OSError as e:
                self.log(f"nationsim warning: failed to create state_dir {self.state_dir}: {e}")
            self._load_checkpoint_meta()

    # -------------------------------------------------------------------------- state & telemetry
    def _load_checkpoint_meta(self):
        try:
            with open(self._ckpt_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except FileNotFoundError:
            return
        except Exception as e:
            self.log(f"nationsim warning: ignoring corrupt checkpoint {self._ckpt_path}: {type(e).__name__}: {e}")
            return
        if not isinstance(data, dict):
            self.log(f"nationsim warning: ignoring non-object checkpoint {self._ckpt_path}")
            return
        val = data.get("saved_utc_ms")
        if isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(val):
            self._ckpt_restored_from = int(val)
        elif val is not None:
            self.log(f"nationsim warning: ignoring invalid saved_utc_ms in checkpoint {self._ckpt_path}")

    def _checkpoint_payload(self) -> dict:
        gt = self.hub.clock.from_game_seconds(self.sim["game_s"])
        return {
            "version": 1,
            "saved_utc_ms": int(time.time() * 1000.0),
            "profile": self.profile,
            "seed": self.seed,
            "agents": int(self.hub.engine.n),
            "agent_scale": float(self.hub.agent_scale),
            "clock": {
                "origin_utc_ms": int(self.hub.clock.origin_utc_ms),
                "game_s": round(float(gt.game_s), 3),
                "day": int(gt.day),
                "hour": round(float(gt.hour), 4),
                "weekday": int(gt.weekday),
            },
            "ticks": int(self.sim["ticks"]),
            "activities": dict(self._activities),
            "hot_tiles": self.hot[:32],
            "minds": {
                "url": self.minds_url,
                "connected": bool(self.minds_proxy and self.minds_proxy.connected),
                "brain": self.minds_proxy.brain if self.minds_proxy else "",
            },
            "macro": self._macro_summary(),
            "audit": self._audit_summary(),
            "estimated": True,
        }

    def save_checkpoint(self) -> bool:
        if not self._ckpt_path:
            return False
        tmp = f"{self._ckpt_path}.{os.getpid()}.{threading.get_ident()}.tmp"
        with self._ckpt_lock:
            try:
                os.makedirs(self.state_dir, exist_ok=True)
                payload = self._checkpoint_payload()
                with open(tmp, "w", encoding="utf-8") as f:
                    json.dump(payload, f, ensure_ascii=False, indent=2, sort_keys=True)
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(tmp, self._ckpt_path)
                self._ckpt_count += 1
                self._ckpt_last_utc_ms = payload["saved_utc_ms"]
                self._ckpt_last_mono = time.monotonic()
                return True
            except OSError:
                try:
                    if os.path.exists(tmp):
                        os.unlink(tmp)
                except OSError:
                    pass
                return False

    def _on_client_change(self, count: int):
        prev = self.mode
        self.mode = "active" if count > 0 else "idle"
        if prev == "idle" and self.mode == "active" and self._wake is not None:
            self._wake.set()

    def _on_tiles_changed(self):
        if self.fan.subs and self._wake is not None:
            self._wake.set()

    def _gpu_info(self) -> dict | None:
        return live_gpu_telemetry(self.preflight.get("gpu"), self.vram_limit_gb)

    def _minds_info(self) -> dict:
        base = {
            "configured": bool(self.minds_url),
            "url": self.minds_url,
            "connected": bool(self.minds_proxy and self.minds_proxy.connected),
            "brain": self.minds_proxy.brain if self.minds_proxy else "",
            "errors": self.minds_proxy.errors if self.minds_proxy else 0,
        }
        if self.bridge is not None:
            base.update(self.bridge.snapshot())
        return base

    def _macro_summary(self) -> dict | None:
        st = self.coupler.macro_state
        if not isinstance(st, dict):
            return None
        city = st.get("city") if isinstance(st.get("city"), dict) else {}
        nation = st.get("nation") if isinstance(st.get("nation"), dict) else {}
        ce = city.get("economy") if isinstance(city.get("economy"), dict) else {}
        cg = city.get("governance") if isinstance(city.get("governance"), dict) else {}
        ne = nation.get("economy") if isinstance(nation.get("economy"), dict) else {}
        ng = nation.get("governance") if isinstance(nation.get("governance"), dict) else {}
        shocks = st.get("shocks") if isinstance(st.get("shocks"), list) else []
        out = {
            "week": _clean_json_num(st.get("week")),
            "gameDay": _clean_json_num(st.get("gameDay")),
            "seoul": {
                "cpiYoY": _clean_json_num(ce.get("cpiYoY")),
                "unemployment": _clean_json_num(ce.get("unemployment")),
                "sat": _clean_json_num(cg.get("sat")),
                "approval": _clean_json_num(cg.get("approval")),
                "commuteMin": _clean_json_num(cg.get("commuteMin")),
            },
            "nation": {
                "cpiYoY": _clean_json_num(ne.get("cpiYoY")),
                "unemployment": _clean_json_num(ne.get("unemployment")),
                "sat": _clean_json_num(ng.get("sat")),
                "approval": _clean_json_num(ng.get("approval")),
                "rate": _clean_json_num(ne.get("rate")),
            },
            "activeShocks": len(shocks),
            "estimated": True,
        }
        demo = st.get("demography")
        if isinstance(demo, dict):
            ext = demo.get("extinctionRisk") if isinstance(demo.get("extinctionRisk"), dict) else {}
            units_val = _clean_json_num(ext.get("units", 228))
            out["demography"] = {
                "nationalTfr": _clean_json_num(demo.get("nationalTfr", demo.get("tfr"))),
                "seoulTfr": _clean_json_num(demo.get("seoulTfr")),
                "age65SharePct": _clean_json_num(demo.get("age65SharePct")),
                "sigunguAge65SharePct": _clean_json_num(demo.get("sigunguAge65SharePct")),
                "extinctionRiskUnits": _clean_json_num(ext.get("riskUnits")),
                "highRiskUnits": _clean_json_num(ext.get("highRiskUnits")),
                "units": units_val if units_val is not None else 228,
                "meanRiskIndex": _clean_json_num(ext.get("meanRiskIndex")),
                "youthRetentionIndex": _clean_json_num(demo.get("youthRetentionIndex")),
                "estimated": True,
            }
        sp = st.get("socialProblems")
        if isinstance(sp, dict):
            doms = sp.get("domains") if isinstance(sp.get("domains"), dict) else {}
            ems_d = doms.get("ems") if isinstance(doms.get("ems"), dict) else {}
            lonely_d = doms.get("lonely") if isinstance(doms.get("lonely"), dict) else {}
            heat_d = doms.get("heat") if isinstance(doms.get("heat"), dict) else {}
            comm_d = doms.get("commute") if isinstance(doms.get("commute"), dict) else {}
            flood_d = doms.get("flood") if isinstance(doms.get("flood"), dict) else {}
            out["socialProblems"] = {
                "vulnerabilityIndex": _clean_json_num(sp.get("vulnerabilityIndex")),
                "emsSurvivalPct": _clean_json_num(ems_d.get("survivalPct")),
                "emsArrivalMin": _clean_json_num(ems_d.get("arrivalMeanMin")),
                "isoSurveyEqRate": _clean_json_num(lonely_d.get("surveyEquivalentIsolationRate")),
                "isoSimNoTieRate": _clean_json_num(lonely_d.get("simNoTieRate1Week")),
                "heatUncovered": _clean_json_num(heat_d.get("uncovered")),
                "commuteMeanMin": _clean_json_num(comm_d.get("meanMin")),
                "floodWeakFar": _clean_json_num(flood_d.get("weakFar")),
                "estimated": True,
            }
        epi = st.get("epidemiology")
        if isinstance(epi, dict):
            se_epi = epi.get("seoul") if isinstance(epi.get("seoul"), dict) else {}
            na_epi = epi.get("nation") if isinstance(epi.get("nation"), dict) else (
                epi.get("national") if isinstance(epi.get("national"), dict) else {}
            )
            out["epidemiology"] = {
                "rEff": _clean_json_num(se_epi.get("rEff", epi.get("rEff"))),
                "iliPer1000": _clean_json_num(se_epi.get("iliPer1000", epi.get("iliPer1000"))),
                "nationReff": _clean_json_num(na_epi.get("rEff")),
                "nationIliPer1000": _clean_json_num(na_epi.get("iliPer1000")),
                "epidemicThresholdPer1000": _clean_json_num(se_epi.get("epidemicThresholdPer1000", 8.6)),
                "aboveEpidemicThreshold": bool(se_epi.get("aboveEpidemicThreshold", epi.get("aboveEpidemicThreshold", False))),
                "erSurgeUtilizationPct": _clean_json_num(
                    se_epi.get("erSurgeUtilizationPct", se_epi.get("erOccupancyPct", epi.get("erSurgeUtilizationPct")))
                ),
                "absenteeismSharePct": _clean_json_num(
                    se_epi.get("absenteeismSharePct", se_epi.get("absenteeismPct", epi.get("absenteeismSharePct")))
                ),
                "vaccinatedSharePct": _clean_json_num(
                    se_epi.get("vaccinatedSharePct", epi.get("vaccinatedSharePct"))
                ),
                "heatIllnessIndex": _clean_json_num(se_epi.get("heatIllnessIndex", epi.get("heatIllnessIndex"))),
                "coldIllnessIndex": _clean_json_num(se_epi.get("coldIllnessIndex", epi.get("coldIllnessIndex"))),
                "temperatureIllnessIndex": _clean_json_num(
                    se_epi.get("temperatureIllnessIndex", epi.get("temperatureIllnessIndex"))
                ),
                "hubLeadLagWeeks": _clean_json_num(se_epi.get("hubLeadLagWeeks")),
                "topHubGu": (
                    self._sanitize_oracle_text(se_epi.get("topHubGu"), 32) or None
                    if isinstance(se_epi.get("topHubGu"), str)
                    else None
                ),
                "topResidentialLagGu": (
                    self._sanitize_oracle_text(se_epi.get("topResidentialLagGu"), 32) or None
                    if isinstance(se_epi.get("topResidentialLagGu"), str)
                    else None
                ),
                "estimated": True,
            }
        ce = st.get("climateEnergy")
        if isinstance(ce, dict):
            se_ce = ce.get("seoul") if isinstance(ce.get("seoul"), dict) else {}
            na_ce = ce.get("nation") if isinstance(ce.get("nation"), dict) else (
                ce.get("national") if isinstance(ce.get("national"), dict) else {}
            )
            gr_ce = ce.get("grid") if isinstance(ce.get("grid"), dict) else (
                na_ce.get("grid") if isinstance(na_ce.get("grid"), dict) else {}
            )
            aq_ce = ce.get("airQuality") if isinstance(ce.get("airQuality"), dict) else {}

            def _clean_ce_str(val: Any) -> str | None:
                return (self._sanitize_oracle_text(val, 32) or None) if isinstance(val, str) else None

            out["climateEnergy"] = {
                "uhiMeanAnomalyC": _clean_json_num(se_ce.get("uhiMeanAnomalyC", se_ce.get("uhiAnomalyC", ce.get("uhiAnomalyC")))),
                "uhiMaxAnomalyC": _clean_json_num(se_ce.get("uhiMaxAnomalyC")),
                "pm25UgM3": _clean_json_num(se_ce.get("pm25UgM3", aq_ce.get("pm25UgM3", ce.get("pm25UgM3")))),
                "nationPm25UgM3": _clean_json_num(na_ce.get("pm25UgM3")),
                "outdoorActivityModifier": _clean_json_num(se_ce.get("outdoorActivityModifier", ce.get("outdoorActivityModifier"))),
                "outdoorModerationPct": _clean_json_num(
                    se_ce.get("outdoorModerationPct", aq_ce.get("outdoorModerationPct", ce.get("outdoorModerationPct")))
                ),
                "peakLoadGw": _clean_json_num(gr_ce.get("peakLoadGw", na_ce.get("peakLoadGw", ce.get("peakLoadGw")))),
                "supplyCapacityGw": _clean_json_num(
                    gr_ce.get("supplyCapacityGw", na_ce.get("supplyCapacityGw", ce.get("supplyCapacityGw")))
                ),
                "reserveMarginPct": _clean_json_num(
                    gr_ce.get("reserveMarginPct", na_ce.get("reserveMarginPct", ce.get("reserveMarginPct")))
                ),
                "renewableSharePct": _clean_json_num(
                    gr_ce.get("renewableSharePct", na_ce.get("renewableSharePct", ce.get("renewableSharePct")))
                ),
                "storageSharePct": _clean_json_num(
                    gr_ce.get("storageSharePct", na_ce.get("storageSharePct", ce.get("storageSharePct")))
                ),
                "carbonIntensityGPerKwh": _clean_json_num(
                    gr_ce.get("carbonIntensityGPerKwh", na_ce.get("carbonIntensityGPerKwh", ce.get("carbonIntensityGPerKwh")))
                ),
                "carbonIntensityIndex": _clean_json_num(
                    gr_ce.get("carbonIntensityIndex", na_ce.get("carbonIntensityIndex", ce.get("carbonIntensityIndex")))
                ),
                "pm25BandKo": _clean_ce_str(
                    se_ce.get("pm25BandKo", se_ce.get("pm25GradeKo", aq_ce.get("pm25BandKo", ce.get("pm25BandKo"))))
                ),
                "pm25BandEn": _clean_ce_str(
                    se_ce.get("pm25BandEn", se_ce.get("pm25GradeEn", aq_ce.get("pm25BandEn", ce.get("pm25BandEn"))))
                ),
                "reserveStatusKo": _clean_ce_str(gr_ce.get("reserveStatusKo", gr_ce.get("kpxAlertStage"))),
                "gridAlertLevel": _clean_ce_str(
                    gr_ce.get("reserveStatus", gr_ce.get("alertLevel", gr_ce.get("gridAlertLevel", na_ce.get("gridAlertLevel", ce.get("gridAlertLevel")))))
                ),
                "hottestGu": _clean_ce_str(se_ce.get("hottestGu")),
                "coolestGu": _clean_ce_str(se_ce.get("coolestGu")),
                "worstPm25Gu": _clean_ce_str(se_ce.get("worstPm25Gu")),
                "dustAlertActive": bool(se_ce.get("airQualityAlertActive", ce.get("airQualityAlertActive", False))),
                "gridWarningActive": bool(gr_ce.get("warningActive", ce.get("warningActive", False))),
                "gridAlertActive": bool(gr_ce.get("alertActive", ce.get("alertActive", False))),
                "estimated": True,
            }
        hc = st.get("housingCredit")
        if isinstance(hc, dict):
            se_hc = hc.get("seoul") if isinstance(hc.get("seoul"), dict) else {}
            na_hc = hc.get("nation") if isinstance(hc.get("nation"), dict) else (
                hc.get("national") if isinstance(hc.get("national"), dict) else {}
            )

            def _clean_hc_str(val: Any) -> str | None:
                return (self._sanitize_oracle_text(val, 32) or None) if isinstance(val, str) else None

            out["housingCredit"] = {
                "seoulJeonseIdx": _clean_json_num(se_hc.get("jeonseIdx")),
                "seoulWolseIdx": _clean_json_num(se_hc.get("wolseIdx")),
                "seoulDivergencePp": _clean_json_num(se_hc.get("divergencePp")),
                "seoulConversionRatePct": _clean_json_num(se_hc.get("conversionRatePct")),
                "seoulWolseSharePct": _clean_json_num(se_hc.get("wolseSharePct")),
                "seoulDsrStressPct": _clean_json_num(se_hc.get("dsrStressPct")),
                "seoulHighDsrSharePct": _clean_json_num(se_hc.get("highDsrSharePct")),
                "seoulYouthRirPct": _clean_json_num(se_hc.get("youthRirPct")),
                "seoulOneRoomWolseKrw": _clean_json_num(se_hc.get("oneRoomWolseKrw")),
                "highestStressGu": _clean_hc_str(se_hc.get("highestStressGu")),
                "nationJeonseIdx": _clean_json_num(na_hc.get("jeonseIdx")),
                "nationWolseIdx": _clean_json_num(na_hc.get("wolseIdx")),
                "nationConversionRatePct": _clean_json_num(na_hc.get("conversionRatePct")),
                "nationWolseSharePct": _clean_json_num(na_hc.get("wolseSharePct")),
                "nationDsrStressPct": _clean_json_num(na_hc.get("dsrStressPct")),
                "nationYouthRirPct": _clean_json_num(na_hc.get("youthRirPct")),
                "seoulNonCapitalRirGapPp": _clean_json_num(na_hc.get("seoulNonCapitalRirGapPp")),
                "rateHikeStressActive": bool(se_hc.get("rateHikeStressActive", False)),
                "estimated": True,
            }
        tl = st.get("transitLogistics")
        if isinstance(tl, dict):
            se_tl = tl.get("seoul") if isinstance(tl.get("seoul"), dict) else {}
            pt_tl = tl.get("ports") if isinstance(tl.get("ports"), dict) else {}
            rl_tl = tl.get("rail") if isinstance(tl.get("rail"), dict) else {}
            sc_tl = tl.get("supplyChain") if isinstance(tl.get("supplyChain"), dict) else {}

            def _clean_tl_str(val: Any) -> str | None:
                return (self._sanitize_oracle_text(val, 32) or None) if isinstance(val, str) else None

            out["transitLogistics"] = {
                "peakSubwayCrowdingPct": _clean_json_num(se_tl.get("peakSubwayCrowdingPct")),
                "busCrowdingPct": _clean_json_num(se_tl.get("busCrowdingPct")),
                "transitDelayMin": _clean_json_num(se_tl.get("transitDelayMin")),
                "crowdingLevel": _clean_tl_str(se_tl.get("crowdingLevel")),
                "crowdingLevelKo": _clean_tl_str(se_tl.get("crowdingLevelKo")),
                "mostCrowdedHub": _clean_tl_str(se_tl.get("mostCrowdedHub")),
                "portThroughputIndex": _clean_json_num(pt_tl.get("throughputIndex")),
                "portDwellDays": _clean_json_num(pt_tl.get("dwellDays")),
                "ktxReliabilityPct": _clean_json_num(rl_tl.get("ktxReliabilityPct")),
                "ktxDelayMin": _clean_json_num(rl_tl.get("ktxDelayMin")),
                "resilienceIndex": _clean_json_num(sc_tl.get("resilienceIndex")),
                "freightCostIndex": _clean_json_num(sc_tl.get("freightCostIndex")),
                "backlogIndex": _clean_json_num(sc_tl.get("backlogIndex")),
                "logisticsAlertLevel": _clean_tl_str(sc_tl.get("logisticsAlertLevel")),
                "logisticsAlertLevelKo": _clean_tl_str(sc_tl.get("logisticsAlertLevelKo")),
                "portDisruptionActive": bool(sc_tl.get("portDisruptionActive", False)),
                "transitStrikeActive": bool(sc_tl.get("transitStrikeActive", False)),
                "estimated": True,
            }
        return out

    def _news_items(self, limit: int = 20) -> list[dict]:
        raw = self.coupler.news
        items: list = []
        if isinstance(raw, dict) and isinstance(raw.get("items"), list):
            items = raw["items"]
        elif isinstance(raw, list):
            items = raw
        elif isinstance(self.coupler.macro_state, dict) and isinstance(self.coupler.macro_state.get("news"), list):
            items = self.coupler.macro_state["news"]
        n = max(1, min(_safe_int(limit, 20), 60))
        return [x for x in items[:n] if isinstance(x, dict)]

    def _audit_summary(self) -> dict | None:
        rep = self.coupler.audit_report
        if not isinstance(rep, dict):
            return None
        gaps = rep.get("gaps") if isinstance(rep.get("gaps"), list) else []
        return {
            "status": rep.get("status"),
            "score": rep.get("score"),
            "gapCount": len(gaps),
            "topGap": gaps[0].get("id") if gaps and isinstance(gaps[0], dict) else None,
            "evaluated_utc_ms": rep.get("evaluated_utc_ms"),
        }

    def _panel_summary(self) -> dict | None:
        ps = self.coupler.panel_survey
        if not isinstance(ps, dict) or not ps.get("sampleCount"):
            return None
        w = ps.get("weighted") if isinstance(ps.get("weighted"), dict) else {}
        div = ps.get("diversity") if isinstance(ps.get("diversity"), dict) else {}
        games = ps.get("behavioralGames") if isinstance(ps.get("behavioralGames"), dict) else {}
        return {
            "sampleCount": ps.get("sampleCount"),
            "weighting": ps.get("weighting"),
            "weightedLifeSat": w.get("meanLifeSat"),
            "weightedLonelyRate": w.get("lonelyRate"),
            "weightedStressRate": w.get("stressRate"),
            "sdRatioVsRef": div.get("sdRatioVsRef"),
            "modeCollapseRisk": div.get("modeCollapseRisk"),
            "testRetestConsistency": div.get("testRetestConsistency"),
            "dictatorShareMean": games.get("dictatorShareMean"),
            "publicGoodsContribMean": games.get("publicGoodsContribMean"),
            "estimated": True,
        }

    def _cognition_summary(self) -> dict | None:
        raw = getattr(self.coupler, "cognition", None)
        if not isinstance(raw, dict):
            sent = getattr(self.coupler, "sentiment", None)
            if isinstance(sent, dict) and isinstance(sent.get("cognition"), dict):
                raw = sent.get("cognition")
        if not isinstance(raw, dict):
            return None
        sc_f = _safe_finite_float(raw.get("sampleCount"))
        if sc_f is None or sc_f <= 0:
            return None

        def _clean_map(val: Any) -> dict | None:
            if not isinstance(val, dict):
                return None
            cleaned: dict[str, int | float | None] = {}
            for k, v in val.items():
                ck = self._sanitize_oracle_text(str(k), 48)
                if ck:
                    cleaned[ck] = _clean_json_num(v)
            return cleaned

        raw_trigger = raw.get("lastShockTrigger")
        last_trigger = self._sanitize_oracle_text(raw_trigger, 48) if isinstance(raw_trigger, str) and raw_trigger.strip() else None
        return {
            "sampleCount": int(round(sc_f)),
            "roles": _clean_map(raw.get("roles")),
            "roleShares": _clean_map(raw.get("roleShares")),
            "norms": _clean_map(raw.get("norms")),
            "civicNorms": _clean_map(raw.get("civicNorms")),
            "activeGoals": _clean_map(raw.get("activeGoals")),
            "replanCountTotal": _clean_json_num(raw.get("replanCountTotal")),
            "replannedMinds": _clean_json_num(raw.get("replannedMinds")),
            "replanRate": _clean_json_num(raw.get("replanRate")),
            "avgReplansPerMind": _clean_json_num(raw.get("avgReplansPerMind")),
            "normSpreadCount": _clean_json_num(raw.get("normSpreadCount")),
            "lastShockTrigger": last_trigger,
            "estimated": True,
        }

    def _calibration_summary(self) -> dict:
        snap = self.calibrator.snapshot()
        return {
            "auto_calibrate": self.auto_calibrate,
            "cycles": snap.get("cycles", 0),
            "base_gain_k": snap.get("base_gain_k"),
            "latest": snap.get("latest"),
            "estimated": True,
        }

    def _run_audit_sync(self) -> dict:
        """Run RealityAuditor on the simulation thread (self.pool) so reading engine arrays never races."""
        snap = self._build_world_snapshot()
        with self.coupler._lock:
            m_state = self.coupler.macro_state
            c_sent = self.coupler.sentiment
            p_surv = self.coupler.panel_survey
            t_audit = self.coupler.twin_audit
        report = self.auditor.evaluate(
            snap,
            macro_state=m_state,
            sentiment=c_sent,
            panel_survey=p_surv,
            twin_audit=t_audit,
            engine=self.hub.engine,
            regions_obj=self.hub.regions,
        )
        with self.coupler._lock:
            self.coupler.audit_report = report
        self._last_audit_mono = time.monotonic()
        return report

    def _extra_stats(self) -> dict:
        t = sorted(self.tick_ms[-600:])
        out = {
            "profile": self.profile,
            "mode": self.mode,
            "backend": str(self.hub.engine.B),
            "agents": int(self.hub.engine.n),
            "tick_real_s": self.tick_real_s,
            "idle_tick_s": self.idle_tick_s,
            "sim_ticks": self.sim["ticks"],
            "sim_errors": self.sim["errors"],
            "last_error": self.sim["last_error"],
            "tick_ms_p50": round(t[len(t) // 2], 2) if t else 0.0,
            "tick_ms_max": round(t[-1], 2) if t else 0.0,
            "tick_ms_p99": round(t[min(len(t) - 1, int(len(t) * 0.99))], 2) if t else 0.0,
            "loop_lag_ms_max": round(self.lag_ms_max, 2),
            "game_s": round(self.sim["game_s"], 1),
            "tiles_changed": self.sim["encoded_changed"],
            "engine_reinits": self.hub.reinits,
            "relay_clients": sum(1 for c in self.fan.clients.values() if c.relay),
            "gpu": self._gpu_info(),
            "checkpoint": {
                "path": self._ckpt_path,
                "count": self._ckpt_count,
                "last_saved_utc_ms": self._ckpt_last_utc_ms,
                "restored_from_utc_ms": self._ckpt_restored_from,
            },
            "minds": self._minds_info(),
            "macro": self.coupler.status(),
            "calibration": self._calibration_summary(),
            "oracle": self._oracle_info(),
            "websockets_pkg": self.websockets_pkg,
        }
        return out

    def _healthz_payload(self) -> dict:
        return {
            "ok": True,
            "status": "ok",
            "profile": self.profile,
            "mode": self.mode,
            "backend": str(self.hub.engine.B),
            "gpu": self._gpu_info(),
            "agents": int(self.hub.engine.n),
            "clients": len(self.fan.clients),
            "uptime_s": round(time.monotonic() - self.t_start, 3),
            "websockets_pkg": self.websockets_pkg,
            "auth": bool(self.token),
            "macro_connected": bool(self.macro_client and self.macro_client.connected),
            "audit_status": (self.coupler.audit_report or {}).get("status") if isinstance(self.coupler.audit_report, dict) else None,
            "calibration_cycles": int(self.coupler.calibration_cycles),
        }

    def _community_state(self):
        # Only completed ticks set the clock. Socket reads never wait on disk.
        return {**self._community, "gameS": round(self.sim["game_s"], 3)}

    async def _community_ws(self, payload):
        return await asyncio.get_running_loop().run_in_executor(self.ckpt_pool, self.shared.receive, payload)

    async def _advance_community(self):
        def persist(played, activities):
            advanced = self.shared.advance(played, activities, sentiment=self.coupler.sentiment,
                                           macro=self.coupler.macro_state)
            return self.shared.snapshot() if advanced else None

        state = await asyncio.get_running_loop().run_in_executor(self.ckpt_pool, persist, *self._completed)
        if state is None:
            return
        self._community = state
        self._publish_community.set()

    async def _community_loop(self):
        # A slow connection may skip an intermediate snapshot, never a simulation step.
        while not self._stop.is_set():
            await self._publish_community.wait()
            self._publish_community.clear()
            msg = {"communityState": self._community_state()}
            await asyncio.gather(*(self.fan._reply(c, msg) for c in list(self.fan.clients.values())))

    def _build_world_snapshot(self) -> dict:
        gt = self.hub.clock.from_game_seconds(self.sim["game_s"])
        out = {
            "clock": {
                "utc_ms": round(self.hub.clock.utc_ms(gt.game_s), 1),
                "game_s": round(float(gt.game_s), 3),
                "day": int(gt.day),
                "hour": round(float(gt.hour), 4),
                "weekday": int(gt.weekday),
                "weekend": bool(gt.weekend),
                "origin_utc_ms": int(self.hub.clock.origin_utc_ms),
                "real_ms_per_game_second": float(self.hub.clock.real_ms_per_game_second),
            },
            "agents": int(self.hub.engine.n),
            "agent_scale": float(self.hub.agent_scale),
            "activities": dict(self._activities),
            "hot_tiles": self.hot[:32],
            "minds_connected": bool(self.minds_proxy and self.minds_proxy.connected),
            "macro_connected": bool(self.macro_client and self.macro_client.connected),
            "mode": self.mode,
            "profile": self.profile,
            "estimated": True,
            "disclaimer": WORLD_DISCLAIMER,
        }
        if getattr(self, "shared", None):
            out["community"] = self._community_state()
            if self.shared.window:
                out["activityWindow"] = self.shared.window
        msum = self._macro_summary()
        if msum is not None:
            out["macro_summary"] = msum
        sent = self.coupler.sentiment
        if isinstance(sent, dict):
            sc_clean = _clean_json_num(sent.get("sampleCount", 0))
            sent_out = {
                "sampleCount": sc_clean if sc_clean is not None else 0,
                "meanMood": _clean_json_num(sent.get("meanMood")),
                "lonelyRate": _clean_json_num(sent.get("lonelyRate")),
                "stressRate": _clean_json_num(sent.get("stressRate")),
                "estimated": True,
            }
            contacts = sent.get("contacts")
            if isinstance(contacts, dict):
                raw_bl = contacts.get("byLayer")
                clean_bl = (
                    {str(k): _clean_json_num(v) for k, v in raw_bl.items()}
                    if isinstance(raw_bl, dict)
                    else None
                )
                sent_out["contacts"] = {
                    "totalPerDay": _clean_json_num(contacts.get("totalPerDay")),
                    "byLayer": clean_bl,
                    "tvdVsTargetShares": _clean_json_num(contacts.get("tvdVsTargetShares")),
                    "estimated": True,
                }
            out["sentiment"] = sent_out
        psum = self._panel_summary()
        if psum is not None:
            out["panel_summary"] = psum
        csum = self._cognition_summary()
        if csum is not None:
            out["cognition_summary"] = csum
        top_news = self._news_items(3)
        if top_news:
            out["top_news"] = top_news
        asum = self._audit_summary()
        if asum is not None:
            out["audit_summary"] = asum
        return out

    # -------------------------------------------------------------------------- commands, ask, chat, macro, audit, calibration
    def _command(self, req: dict):
        if "hot" in req:
            n = max(1, min(_safe_int(req["hot"], 10), len(self.hot) or 1))
            out = {"hot": self.hot[:n]}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "world" in req:
            out = {"world": self._build_world_snapshot()}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "macro" in req:
            if not self.macro_url:
                payload = {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
            elif self.coupler.macro_state is None:
                payload = {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
            else:
                payload = {
                    "ok": True,
                    "available": True,
                    "state": self.coupler.macro_state,
                    "directives": self.coupler.directives,
                    "news": self._news_items(20),
                    "sentiment": self.coupler.sentiment,
                    "status": self.coupler.status(),
                    "estimated": True,
                }
            out = {"macro": payload}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "social_problems" in req:
            if not self.macro_url:
                sp_payload = {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
            elif not isinstance(self.coupler.macro_state, dict) or not isinstance(self.coupler.macro_state.get("socialProblems"), dict):
                sp_payload = {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
            else:
                sp_payload = dict(self.coupler.macro_state["socialProblems"])
                sp_payload["ok"] = True
                sp_payload["available"] = True
                sp_payload["estimated"] = True
            out = {"social_problems": sp_payload}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "epidemiology" in req:
            if not self.macro_url:
                epi_payload = {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
            elif not isinstance(self.coupler.macro_state, dict) or not isinstance(self.coupler.macro_state.get("epidemiology"), dict):
                epi_payload = {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
            else:
                epi_payload = _sanitize_json_numbers(dict(self.coupler.macro_state["epidemiology"]))
                epi_payload["ok"] = True
                epi_payload["available"] = True
                epi_payload["estimated"] = True
            out = {"epidemiology": epi_payload}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "climate_energy" in req:
            if not self.macro_url:
                ce_payload = {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
            elif not isinstance(self.coupler.macro_state, dict) or not isinstance(self.coupler.macro_state.get("climateEnergy"), dict):
                ce_payload = {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
            else:
                ce_payload = _sanitize_json_numbers(dict(self.coupler.macro_state["climateEnergy"]), scrub_banned_punct=True)
                ce_payload["ok"] = True
                ce_payload["available"] = True
                ce_payload["estimated"] = True
            out = {"climate_energy": ce_payload}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "housing_credit" in req:
            if not self.macro_url:
                hc_payload = {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
            elif not isinstance(self.coupler.macro_state, dict) or not isinstance(self.coupler.macro_state.get("housingCredit"), dict):
                hc_payload = {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
            else:
                hc_payload = _sanitize_json_numbers(dict(self.coupler.macro_state["housingCredit"]), scrub_banned_punct=True)
                hc_payload["ok"] = True
                hc_payload["available"] = True
                hc_payload["estimated"] = True
            out = {"housing_credit": hc_payload}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "transit_logistics" in req:
            if not self.macro_url:
                tl_payload = {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
            elif not isinstance(self.coupler.macro_state, dict) or not isinstance(self.coupler.macro_state.get("transitLogistics"), dict):
                tl_payload = {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
            else:
                tl_payload = _sanitize_json_numbers(dict(self.coupler.macro_state["transitLogistics"]), scrub_banned_punct=True)
                tl_payload["ok"] = True
                tl_payload["available"] = True
                tl_payload["estimated"] = True
            out = {"transit_logistics": tl_payload}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "news" in req:
            limit = _safe_int(req.get("limit", 20), 20)
            items = self._news_items(limit)
            out = {"news": {"ok": True, "count": len(items), "items": items, "estimated": True}}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "audit" in req:
            rep = self.coupler.audit_report
            if rep is None:
                rep = self.auditor.evaluate(
                    self._build_world_snapshot(),
                    macro_state=self.coupler.macro_state,
                    sentiment=self.coupler.sentiment,
                    panel_survey=self.coupler.panel_survey,
                    twin_audit=self.coupler.twin_audit,
                )
            out = {"audit": rep}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        if "calibration" in req:
            out = {"calibration": self._get_calibration_payload()}
            if "rid" in req:
                out["rid"] = req["rid"]
            return out
        return None

    def _get_calibration_payload(self) -> dict:
        snap = self.calibrator.snapshot()
        snap["auto_calibrate"] = self.auto_calibrate
        snap["coupler_cycles"] = int(self.coupler.calibration_cycles)
        snap["last_result"] = self.coupler.calibration_result
        return snap

    async def _calibrate(self, payload: dict) -> dict:
        force = bool(payload.get("force", False)) if isinstance(payload, dict) else False
        loop = asyncio.get_running_loop()
        audit_before = await loop.run_in_executor(self.pool, self._run_audit_sync)
        snap = self._build_world_snapshot()
        res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.coupler.run_calibration(snap, audit_report=audit_before, force=force),
        )
        audit_after = await loop.run_in_executor(self.pool, self._run_audit_sync)
        if isinstance(res, dict):
            res["audit_after"] = {
                "status": audit_after.get("status"),
                "score": audit_after.get("score"),
                "gapCount": len(audit_after.get("gaps") or []),
            }
            res["ledger"] = self.calibrator.snapshot()
            res["estimated"] = True
        return res

    async def _reload_calibration_anchors(self, payload: dict) -> tuple[int, dict]:
        """Reload measured Korean public-statistics anchors atomically across calibrator, auditor, and macro-service."""
        loop = asyncio.get_running_loop()
        fwd_body = {
            "force": bool(payload.get("force", False)) if isinstance(payload, dict) else False,
            "allowLargeJump": bool(payload.get("allowLargeJump", False)) if isinstance(payload, dict) else False,
        }

        def _stage_local():
            cal_path, _ = self.calibrator._resolve_primary_anchors_path()
            aud_path, _ = self.auditor._resolve_primary_anchors_path()
            if not cal_path.is_file():
                err = "anchors file not found"
                cal_fail = {
                    "ok": False,
                    "reloaded": False,
                    "error": err,
                    "updated_at": self.calibrator.anchors_updated_at,
                    "reload_count": int(self.calibrator._reload_count),
                }
                aud_fail = {
                    "ok": False,
                    "reloaded": False,
                    "skipped": True,
                    "error": err,
                    "updated_at": self.auditor.anchors_updated_at,
                    "reload_count": int(self.auditor._reload_count),
                }
                return None, None, cal_fail, aud_fail
            try:
                raw_text = cal_path.read_text(encoding="utf-8")
            except Exception:
                err = "failed to read anchors file"
                cal_fail = {
                    "ok": False,
                    "reloaded": False,
                    "error": err,
                    "updated_at": self.calibrator.anchors_updated_at,
                    "reload_count": int(self.calibrator._reload_count),
                }
                aud_fail = {
                    "ok": False,
                    "reloaded": False,
                    "skipped": True,
                    "error": err,
                    "updated_at": self.auditor.anchors_updated_at,
                    "reload_count": int(self.auditor._reload_count),
                }
                return None, None, cal_fail, aud_fail

            cal_state, cal_err = self.calibrator.stage_reload_anchors(raw_text=raw_text)
            if cal_state is None:
                aud_skip = {
                    "ok": False,
                    "reloaded": False,
                    "skipped": True,
                    "error": (cal_err or {}).get("error") or "invalid_anchors",
                }
                return None, None, cal_err, aud_skip

            aud_raw = raw_text if aud_path == cal_path else None
            aud_state, aud_err = self.auditor.stage_reload_references(raw_text=aud_raw)
            if aud_state is None:
                cal_abort = {
                    "ok": False,
                    "reloaded": False,
                    "aborted": True,
                    "error": (aud_err or {}).get("error") or "invalid_anchors",
                }
                return None, None, cal_abort, aud_err

            return cal_state, aud_state, None, None

        cal_state, aud_state, cal_err, aud_err = await loop.run_in_executor(self.pool, _stage_local)
        if cal_state is None or aud_state is None:
            return 400, {
                "ok": False,
                "reloaded": False,
                "degraded": False,
                "calibrator": cal_err,
                "auditor": aud_err,
                "macro": {
                    "configured": bool(self.macro_client),
                    "forwarded": False,
                    "ok": False,
                },
                "error": (
                    (cal_err or {}).get("error")
                    or (aud_err or {}).get("error")
                    or "anchor_reload_failed"
                ),
            }

        degraded = False
        if self.macro_client is None:
            macro_info: dict[str, Any] = {
                "configured": False,
                "forwarded": False,
                "ok": False,
                "skipped": True,
                "reason": "macro_not_configured",
            }
        else:
            status, macro_res, macro_err = await loop.run_in_executor(
                self.http_pool,
                lambda: self.macro_client.post_anchors_reload_detailed(fwd_body),
            )
            online_rejected = (status == 400) or (
                status == 200 and isinstance(macro_res, dict) and not macro_res.get("ok")
            )
            if online_rejected:
                err_detail = (
                    (str(macro_res.get("error")).strip() if isinstance(macro_res, dict) and macro_res.get("error") else "")
                    or macro_err
                    or "macro_rejected_anchors"
                )
                macro_info = {
                    "configured": True,
                    "forwarded": True,
                    "ok": False,
                    "status": status,
                    "error": err_detail,
                }
                if isinstance(macro_res, dict):
                    macro_info["result"] = macro_res
                return 400, {
                    "ok": False,
                    "reloaded": False,
                    "degraded": False,
                    "calibrator": {
                        "ok": False,
                        "reloaded": False,
                        "aborted": True,
                        "error": err_detail,
                    },
                    "auditor": {
                        "ok": False,
                        "reloaded": False,
                        "aborted": True,
                        "error": err_detail,
                    },
                    "macro": macro_info,
                    "error": err_detail,
                }
            if status == 200 and isinstance(macro_res, dict) and macro_res.get("ok"):
                macro_info = {
                    "configured": True,
                    "forwarded": True,
                    "ok": True,
                    "status": 200,
                    "result": macro_res,
                }
            else:
                degraded = True
                err_detail = macro_err or self.macro_client.last_error or "macro_unavailable"
                macro_info = {
                    "configured": True,
                    "forwarded": True,
                    "ok": False,
                    "error": err_detail,
                }
                if status is not None:
                    macro_info["status"] = status

        def _commit_local_and_audit():
            cal_res = self.calibrator.commit_staged_anchors(cal_state)
            aud_res = self.auditor.commit_staged_references(aud_state)
            audit_after = self._run_audit_sync()
            return cal_res, aud_res, audit_after

        cal_res, aud_res, audit_after = await loop.run_in_executor(self.pool, _commit_local_and_audit)
        return 200, {
            "ok": True,
            "reloaded": True,
            "degraded": degraded,
            "calibrator": cal_res,
            "auditor": aud_res,
            "macro": macro_info,
            "anchors_measured": cal_res.get("anchors_measured"),
            "audit_summary": {
                "status": audit_after.get("status"),
                "score": audit_after.get("score"),
                "gapCount": len(audit_after.get("gaps") or []),
                "estimated": True,
            },
        }

    async def _get_panel_payload(self) -> tuple[int, dict]:
        if not self.minds_url or self.mind_social_client is None:
            return 503, {"ok": False, "available": False, "error": "minds_not_configured", "estimated": True}
        if self.coupler.panel_survey is None:
            loop = asyncio.get_running_loop()
            await loop.run_in_executor(self.http_pool, lambda: self.coupler.run_panel_survey({}))
        if self.coupler.panel_survey is None:
            return 503, {"ok": False, "available": False, "error": "minds_unavailable", "estimated": True}
        return 200, dict(self.coupler.panel_survey)

    async def _panel(self, payload: dict) -> dict:
        if not self.minds_url or self.mind_social_client is None:
            return {"ok": False, "available": False, "error": "minds_not_configured", "estimated": True}
        opts = payload if isinstance(payload, dict) else {}
        loop = asyncio.get_running_loop()
        res = await loop.run_in_executor(self.http_pool, lambda: self.coupler.run_panel_survey(opts))
        if not res.get("ok"):
            return {"ok": False, "available": False, "error": res.get("error", "minds_unavailable"), "estimated": True}
        panel = res.get("panel_survey") or res.get("panel") or {}
        if isinstance(panel, dict):
            out = dict(panel)
            out.setdefault("ok", True)
            out["available"] = True
            return out
        return {"ok": True, "available": True, "panel_survey": panel, "estimated": True}

    async def _get_grounding_payload(self, mid: str) -> tuple[int, dict]:
        if not mid or any(ch in mid for ch in ("\u2013", "\u2014", "\u00b7")):
            return 400, {"ok": False, "error": "bad_request", "estimated": True}
        if not self.minds_url or self.mind_social_client is None:
            return 503, {"ok": False, "available": False, "error": "minds_not_configured", "estimated": True}
        loop = asyncio.get_running_loop()
        res = await loop.run_in_executor(self.http_pool, lambda: self.mind_social_client.get_grounding(mid))
        if not isinstance(res, dict):
            return 503, {"ok": False, "available": False, "error": "minds_unavailable", "estimated": True}
        return 200, res

    async def _get_reflections_payload(self, mid: str) -> tuple[int, dict]:
        if not mid or any(ch in mid for ch in ("\u2013", "\u2014", "\u00b7")):
            return 400, {"ok": False, "error": "bad_request", "estimated": True}
        if not self.minds_url or self.mind_social_client is None:
            return 503, {"ok": False, "available": False, "error": "minds_not_configured", "estimated": True}
        loop = asyncio.get_running_loop()
        res = await loop.run_in_executor(self.http_pool, lambda: self.mind_social_client.get_reflections(mid))
        if not isinstance(res, dict):
            return 503, {"ok": False, "available": False, "error": "minds_unavailable", "estimated": True}
        return 200, res

    async def _get_cognition_payload(self, mid: str | None = None) -> tuple[int, dict]:
        if mid is not None:
            if not isinstance(mid, str):
                return 400, {"ok": False, "error": "bad_request", "estimated": True}
            mid = mid.strip()
            if not mid or any(ch in mid for ch in ("\u2013", "\u2014", "\u00b7")):
                return 400, {"ok": False, "error": "bad_request", "estimated": True}
        if not self.minds_url or self.mind_social_client is None:
            return 503, {"ok": False, "available": False, "error": "minds_not_configured", "estimated": True}
        loop = asyncio.get_running_loop()
        res = await loop.run_in_executor(self.http_pool, lambda: self.mind_social_client.get_cognition(mid))
        if not isinstance(res, dict):
            return 503, {"ok": False, "available": False, "error": "minds_unavailable", "estimated": True}
        if mid is None and hasattr(self, "coupler") and self.coupler is not None:
            with self.coupler._lock:
                self.coupler.cognition = res
        return 200, res

    async def _get_behavioral_history_payload(self, mid: str | None = None) -> tuple[int, dict]:
        clean_mid, err = _validate_mind_query_id(mid)
        if err is not None:
            return 400, {
                "ok": False,
                "error": "bad_request",
                "detail": _scrub_validation_detail(err),
                "estimated": True,
            }
        if not self.minds_url or self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        status, res, up_err = await loop.run_in_executor(
            self.http_pool,
            lambda: self.mind_social_client.get_behavioral_history_detailed(clean_mid),
        )
        if status == 200 and isinstance(res, dict) and res:
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out.setdefault("ok", True)
            out["available"] = True
            out["estimated"] = True
            if clean_mid is None and hasattr(self, "coupler") and self.coupler is not None:
                with self.coupler._lock:
                    self.coupler.behavioral_history = out
            return 200, out
        if status == 400:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or up_err or "bad_request"
            return 400, {
                "ok": False,
                "available": True,
                "error": "bad_request",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        if status == 404:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or up_err or "not_found"
            return 404, {
                "ok": False,
                "available": True,
                "error": "not_found",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        return 503, {
            "ok": False,
            "available": False,
            "error": "minds_unavailable",
            "estimated": True,
        }

    async def _get_personas_stats_payload(self) -> tuple[int, dict]:
        if not self.minds_url or self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        status, res, up_err = await loop.run_in_executor(
            self.http_pool,
            lambda: self.mind_social_client.get_personas_stats_detailed(),
        )
        if status == 200 and isinstance(res, dict) and res:
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out.setdefault("ok", True)
            out["available"] = True
            out["estimated"] = True
            if hasattr(self, "coupler") and self.coupler is not None:
                with self.coupler._lock:
                    self.coupler.personas_stats = out
            return 200, out
        if status == 400:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or up_err or "bad_request"
            return 400, {
                "ok": False,
                "available": True,
                "error": "bad_request",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        return 503, {
            "ok": False,
            "available": False,
            "error": "minds_unavailable",
            "estimated": True,
        }

    async def _get_persona_sample_payload(self, params: dict[str, Any]) -> tuple[int, dict]:
        if not self.minds_url or self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        status, res, up_err = await loop.run_in_executor(
            self.http_pool,
            lambda: self.mind_social_client.get_persona_sample_detailed(
                params.get("id"),
                fmt=params.get("format"),
            ),
        )
        if status == 200 and isinstance(res, dict) and res:
            if res.get("ok") is not True:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": "minds_unavailable",
                    "estimated": True,
                }
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            return 200, out
        if status == 400:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or up_err or "bad_request"
            return 400, {
                "ok": False,
                "available": True,
                "error": "bad_request",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        if status == 404:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or up_err or "not_found"
            return 404, {
                "ok": False,
                "available": True,
                "error": "not_found",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        return 503, {
            "ok": False,
            "available": False,
            "error": "minds_unavailable",
            "estimated": True,
        }

    async def _get_twin_audit_payload(self, params: dict[str, Any]) -> tuple[int, dict]:
        if not self.minds_url or self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        status, res, up_err = await loop.run_in_executor(
            self.http_pool,
            lambda: self.mind_social_client.get_twin_audit_detailed(
                source=params.get("source"),
                seed=params.get("seed"),
                max_sample=params.get("max_sample"),
                refresh=bool(params.get("refresh", False)),
            ),
        )
        if status == 200 and isinstance(res, dict) and res:
            if res.get("ok") is False:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": _scrub_validation_detail(str(res.get("error") or "minds_upstream_not_ok")),
                    "estimated": True,
                }
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            is_default = (
                params.get("source") in (None, "deep_personas")
                and params.get("seed") in (None, 2026)
                and params.get("max_sample") in (None, 360)
            )
            if is_default and hasattr(self, "coupler") and self.coupler is not None:
                with self.coupler._lock:
                    self.coupler.twin_audit = out
            return 200, out
        if status == 400:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or up_err or "bad_request"
            return 400, {
                "ok": False,
                "available": True,
                "error": "bad_request",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        return 503, {
            "ok": False,
            "available": False,
            "error": "minds_unavailable",
            "estimated": True,
        }

    async def _get_paper_protocol_payload(self, *, require_live: bool = False) -> tuple[int, dict]:
        if self.macro_url and self.macro_client is not None:
            loop = asyncio.get_running_loop()
            status, res, up_err = await loop.run_in_executor(
                self.http_pool,
                lambda: self.macro_client.get_paper_protocol_detailed(),
            )
            if status == 200 and isinstance(res, dict) and res:
                if res.get("ok") is False:
                    if require_live:
                        return 503, {
                            "ok": False,
                            "available": False,
                            "error": _scrub_validation_detail(str(res.get("error") or "macro_upstream_not_ok")),
                            "estimated": True,
                        }
                else:
                    out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
                    out["ok"] = True
                    out["available"] = True
                    out["source"] = "macro_service"
                    out["liveMutated"] = False
                    out["estimated"] = True
                    if hasattr(self, "coupler") and self.coupler is not None:
                        with self.coupler._lock:
                            self.coupler.paper_protocol = out
                    return 200, out
            if require_live:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": _scrub_validation_detail(up_err or "macro_unavailable"),
                    "estimated": True,
                }
        elif require_live:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        cached = None
        if hasattr(self, "coupler") and self.coupler is not None:
            with self.coupler._lock:
                cached = self.coupler.paper_protocol
        return 200, {
            "ok": True,
            "available": False,
            "source": "offline_metadata",
            "schema": "koop-paper-protocol/1",
            "version": "1.0.0",
            "defaultSeeds": [2026, 2027, 2028],
            "defaultWeeks": 24,
            "liveMutated": False,
            "matchedRng": True,
            "experiments": [dict(item) for item in _OFFLINE_PAPER_PROTOCOL_CATALOG],
            "cachedSummary": cached,
            "estimated": True,
            "disclaimer": "Multi-scale city and national paper protocol metadata (offline fallback). All experiment outputs are synthetic model estimates (estimated: true), not forecasts.",
        }

    async def _paper_experiments(self, payload: dict) -> tuple[int, dict]:
        err = _validate_paper_experiments_payload(payload)
        if err is not None:
            return 400, {
                "ok": False,
                "available": bool(self.macro_url and self.macro_client is not None),
                "error": "bad_request",
                "detail": err,
                "liveMutated": False,
                "estimated": True,
            }
        if not self.macro_url or self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "liveMutated": False,
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        code, res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.coupler.run_paper_experiments(payload),
        )
        if code == 200 and isinstance(res, dict):
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            return 200, out
        if code == 400 and isinstance(res, dict):
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out["ok"] = False
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": _scrub_validation_detail(str(res.get("error") if isinstance(res, dict) else "macro_unavailable")),
            "liveMutated": False,
            "estimated": True,
        }

    async def _decision_studio(self, payload: dict) -> tuple[int, dict]:
        err = _validate_decision_studio_payload(payload)
        if err is not None:
            return 400, {
                "ok": False,
                "available": bool(self.minds_url and self.mind_social_client is not None),
                "error": "bad_request",
                "detail": err,
                "estimated": True,
            }
        if not self.minds_url or self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        code, res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.coupler.run_decision_studio(payload),
        )
        if code == 200 and isinstance(res, dict):
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            return 200, out
        if code == 400:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or "bad_request"
            err_code = res.get("error") if isinstance(res, dict) and isinstance(res.get("error"), str) else "bad_request"
            return 400, {
                "ok": False,
                "available": True,
                "error": _scrub_validation_detail(err_code, 64) or "bad_request",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "liveMutated": False,
                "estimated": True,
            }
        return 503, {
            "ok": False,
            "available": False,
            "error": "minds_unavailable",
            "estimated": True,
        }

    async def _ppi_calibrate(self, payload: dict) -> tuple[int, dict]:
        err = _validate_ppi_calibrate_payload(payload)
        if err is not None:
            return 400, {
                "ok": False,
                "available": bool(self.minds_url and self.mind_social_client is not None),
                "error": "bad_request",
                "detail": err,
                "estimated": True,
            }
        if not self.minds_url or self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        code, res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.coupler.run_ppi_calibrate(payload),
        )
        if code == 200 and isinstance(res, dict):
            out = _sanitize_json_numbers(dict(res), scrub_banned_punct=True)
            out["ok"] = True
            out["available"] = True
            out["estimated"] = True
            return 200, out
        if code == 400:
            raw_detail = (
                (res.get("detail") or res.get("error"))
                if isinstance(res, dict)
                else None
            ) or "bad_request"
            return 400, {
                "ok": False,
                "available": True,
                "error": "bad_request",
                "detail": _scrub_validation_detail(str(raw_detail)),
                "estimated": True,
            }
        return 503, {
            "ok": False,
            "available": False,
            "error": "minds_unavailable",
            "estimated": True,
        }

    async def _experiment(self, payload: dict) -> tuple[int, dict]:
        err = _validate_experiment_payload(payload)
        if err is not None:
            return 400, {
                "ok": False,
                "available": bool(self.macro_client),
                "error": "bad_request",
                "detail": err,
                "estimated": True,
            }
        if not self.macro_url or self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self.http_pool, lambda: self.coupler.run_experiment(payload))

    async def _experiment_ws(self, payload: dict) -> dict:
        _code, res = await self._experiment(payload)
        return res

    async def _get_social_problems_payload(self) -> tuple[int, dict]:
        if not self.macro_url or self.macro_client is None:
            return 503, {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        sp = None
        if isinstance(self.coupler.macro_state, dict) and isinstance(self.coupler.macro_state.get("socialProblems"), dict):
            sp = self.coupler.macro_state.get("socialProblems")
        if sp is None:
            loop = asyncio.get_running_loop()
            sp = await loop.run_in_executor(self.http_pool, self.macro_client.get_social_problems)
        if not isinstance(sp, dict):
            return 503, {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
        out = dict(sp)
        out["ok"] = True
        out["available"] = True
        out["estimated"] = True
        return 200, out

    async def _get_epidemiology_payload(self) -> tuple[int, dict]:
        if not self.macro_url or self.macro_client is None:
            return 503, {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        epi = None
        if isinstance(self.coupler.macro_state, dict) and isinstance(self.coupler.macro_state.get("epidemiology"), dict):
            epi = self.coupler.macro_state.get("epidemiology")
        if epi is None:
            loop = asyncio.get_running_loop()
            epi = await loop.run_in_executor(self.http_pool, self.macro_client.get_epidemiology)
        if not isinstance(epi, dict):
            return 503, {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
        out = _sanitize_json_numbers(dict(epi))
        out["ok"] = True
        out["available"] = True
        out["estimated"] = True
        return 200, out

    async def _get_climate_energy_payload(self) -> tuple[int, dict]:
        if not self.macro_url or self.macro_client is None:
            return 503, {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        ce = None
        if isinstance(self.coupler.macro_state, dict) and isinstance(self.coupler.macro_state.get("climateEnergy"), dict):
            ce = self.coupler.macro_state.get("climateEnergy")
        if ce is None:
            loop = asyncio.get_running_loop()
            ce = await loop.run_in_executor(self.http_pool, self.macro_client.get_climate_energy)
        if not isinstance(ce, dict):
            return 503, {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
        out = _sanitize_json_numbers(dict(ce), scrub_banned_punct=True)
        out["ok"] = True
        out["available"] = True
        out["estimated"] = True
        return 200, out

    async def _get_housing_credit_payload(self) -> tuple[int, dict]:
        if not self.macro_url or self.macro_client is None:
            return 503, {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        hc = None
        if isinstance(self.coupler.macro_state, dict) and isinstance(self.coupler.macro_state.get("housingCredit"), dict):
            hc = self.coupler.macro_state.get("housingCredit")
        if hc is None:
            loop = asyncio.get_running_loop()
            hc = await loop.run_in_executor(self.http_pool, self.macro_client.get_housing_credit)
        if not isinstance(hc, dict):
            return 503, {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
        out = _sanitize_json_numbers(dict(hc), scrub_banned_punct=True)
        out["ok"] = True
        out["available"] = True
        out["estimated"] = True
        return 200, out

    async def _get_transit_logistics_payload(self) -> tuple[int, dict]:
        if not self.macro_url or self.macro_client is None:
            return 503, {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        tl = None
        if isinstance(self.coupler.macro_state, dict) and isinstance(self.coupler.macro_state.get("transitLogistics"), dict):
            tl = self.coupler.macro_state.get("transitLogistics")
        if tl is None:
            loop = asyncio.get_running_loop()
            tl = await loop.run_in_executor(self.http_pool, self.macro_client.get_transit_logistics)
        if not isinstance(tl, dict):
            return 503, {"ok": False, "available": False, "error": "macro_unavailable", "estimated": True}
        out = _sanitize_json_numbers(dict(tl), scrub_banned_punct=True)
        out["ok"] = True
        out["available"] = True
        out["estimated"] = True
        return 200, out

    async def _policy_advise(self, payload: dict) -> tuple[int, dict]:
        err = _validate_policy_advise_payload(payload)
        if err is not None:
            return 400, {
                "ok": False,
                "available": bool(self.macro_client),
                "error": "bad_request",
                "detail": err,
                "estimated": True,
            }
        if not self.macro_url or self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self.http_pool, lambda: self.coupler.run_policy_advise(payload))

    async def _policy_advise_ws(self, payload: dict) -> dict:
        _code, res = await self._policy_advise(payload)
        return res

    async def _get_macro_payload(self) -> tuple[int, dict]:
        if not self.macro_url or self.macro_client is None:
            return 503, {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        if self.coupler.macro_state is None:
            loop = asyncio.get_running_loop()
            snap = self._build_world_snapshot()
            await loop.run_in_executor(
                self.http_pool,
                lambda: self.coupler.sync_step(snap, schedule=self.hub.engine.schedule, force=True),
            )
        if self.coupler.macro_state is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_unavailable",
                "status": self.coupler.status(),
                "estimated": True,
            }
        return 200, {
            "ok": True,
            "available": True,
            "state": self.coupler.macro_state,
            "directives": self.coupler.directives,
            "news": self._news_items(20),
            "sentiment": self.coupler.sentiment,
            "status": self.coupler.status(),
            "estimated": True,
            "disclaimer": WORLD_DISCLAIMER,
        }

    async def _get_audit_payload(self, refresh: bool = False) -> dict:
        if refresh or self.coupler.audit_report is None:
            loop = asyncio.get_running_loop()
            return await loop.run_in_executor(self.pool, self._run_audit_sync)
        return self.coupler.audit_report

    async def _policy(self, payload: dict) -> dict:
        if not self.macro_url or self.macro_client is None:
            return {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        if not isinstance(payload, dict) or not payload:
            return {"ok": False, "available": True, "error": "bad_request", "estimated": True}
        loop = asyncio.get_running_loop()
        gt = self.hub.clock.from_game_seconds(self.sim["game_s"])
        res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.coupler.apply_policy(payload, schedule=self.hub.engine.schedule, default_day=int(gt.day)),
        )
        if not res.get("ok"):
            return {"ok": False, "available": False, "error": res.get("error", "macro_unavailable"), "estimated": True}
        res["available"] = True
        res["estimated"] = True
        return res

    async def _shock(self, payload: dict) -> dict:
        err = _validate_shock_payload(payload)
        if err is not None:
            return {
                "ok": False,
                "available": bool(self.macro_client),
                "error": "bad_request",
                "detail": err,
                "estimated": True,
            }
        if not self.macro_url or self.macro_client is None:
            return {"ok": False, "available": False, "error": "macro_not_configured", "estimated": True}
        loop = asyncio.get_running_loop()
        gt = self.hub.clock.from_game_seconds(self.sim["game_s"])
        res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.coupler.apply_shock(payload, schedule=self.hub.engine.schedule, default_day=int(gt.day)),
        )
        if not res.get("ok"):
            if res.get("error") == "bad_request" or res.get("_http_status") == 400:
                return {
                    "ok": False,
                    "available": True,
                    "error": "bad_request",
                    "detail": _scrub_validation_detail(str(res.get("detail") or res.get("error") or "bad_request")),
                    "estimated": True,
                }
            return {"ok": False, "available": False, "error": res.get("error", "macro_unavailable"), "estimated": True}
        res["available"] = True
        res["estimated"] = True
        return res

    async def _ask(self, req: dict) -> dict:
        raw_agent = req.get("agent")
        if isinstance(raw_agent, bool) or raw_agent is None or (isinstance(raw_agent, float) and not math.isfinite(raw_agent)):
            return {"agent": None, "error": "bad id"}
        try:
            i = int(raw_agent)
        except (KeyError, TypeError, ValueError, OverflowError):
            return {"agent": None, "error": "bad id"}
        loop = asyncio.get_running_loop()
        if self.bridge is not None:
            from nationsim.minds_bridge import mind_profile
            b = self.bridge
            info = await loop.run_in_executor(self.pool, b.info, i)
            if info is None:
                return {"agent": None, "error": "unknown id"}
            b.stats["l3_asks"] += 1
            profile = mind_profile(info, self.hub.regions, population=b.view.pop_host)
            snap = await loop.run_in_executor(b.net, b.l3_call, int(info["id"]), float(info["game_s"]), profile)
            if snap is None:
                b.stats["mind_errors"] += 1
            return {"agent": await loop.run_in_executor(self.pool, b.l3_finish, info, snap)}
        info = await loop.run_in_executor(self.pool, lambda: talk.agent_info(self.hub.engine, self.hub.regions, i))
        return {"agent": info} if info is not None else {"agent": None, "error": "unknown id"}

    async def _chat(self, payload: dict) -> dict:
        from nationsim.minds_bridge import agent_of, mind_id, mind_profile

        raw_id = payload.get("id")
        text = payload.get("text")
        extra_profile = payload.get("profile") if isinstance(payload.get("profile"), dict) else None
        valid_int_id = isinstance(raw_id, int) and not isinstance(raw_id, bool) and raw_id >= 0
        valid_str_id = isinstance(raw_id, str) and raw_id.strip() != ""
        if not (valid_int_id or valid_str_id) or not isinstance(text, str) or not text.strip():
            safe_id = (
                raw_id
                if isinstance(raw_id, (str, int, bool))
                or (isinstance(raw_id, float) and math.isfinite(raw_id))
                else None
            )
            return {
                "ok": False,
                "available": False,
                "id": safe_id,
                "mind_id": None,
                "reply": None,
                "error": "bad_request",
                "estimated": True,
            }

        agent_idx: int | None = None
        if valid_int_id:
            agent_idx = raw_id
            mid = mind_id(agent_idx)
        else:
            s_id = raw_id.strip()
            if s_id.isascii() and s_id.isdigit() and len(s_id) <= 18:
                agent_idx = int(s_id)
                mid = mind_id(agent_idx)
            else:
                mid = s_id
                agent_idx = agent_of(s_id)

        if self.minds_proxy is None:
            return {
                "ok": False,
                "available": False,
                "id": raw_id,
                "mind_id": mid,
                "reply": None,
                "error": "minds_unavailable",
                "estimated": True,
            }

        loop = asyncio.get_running_loop()
        # Conversation hints cannot assert that a server-side citizen was present.
        reserved = {"nsim", "activity", "stopX", "stopZ", "stopStart", "stopEnd", "stopKind", "seenAt",
                    "workSample", "workChoice", "bonds", "circle", "circleEvent"}
        if agent_idx is not None:
            # A conversation cannot change a resident's work or social eligibility.
            reserved.update(("job", "age", "sex", "home", "work", "region", "inc", "ties", "commH", "workH"))
        profile = {k: v for k, v in (extra_profile or {}).items() if k not in reserved} or None

        def _build_prof():
            t_hours = float(self.hub.engine.now) / 3600.0
            base_prof = None
            if agent_idx is not None and 0 <= agent_idx < int(self.hub.engine.n):
                if self.bridge is not None:
                    info = self.bridge.info(agent_idx)
                else:
                    info = talk.agent_info(self.hub.engine, self.hub.regions, agent_idx)
                if info is not None:
                    base_prof = mind_profile(info, self.hub.regions, population=self.hub.engine.pop_host)
            if base_prof is not None and profile is not None:
                merged = dict(base_prof)
                merged.update(profile)
                return t_hours, merged
            return t_hours, (base_prof if base_prof is not None else profile)

        t_hours, final_profile = await loop.run_in_executor(self.pool, _build_prof)
        res = await loop.run_in_executor(
            self.http_pool,
            lambda: self.minds_proxy.chat(mid, t_hours, text.strip(), final_profile),
        )
        if not isinstance(res, dict) or not isinstance(res.get("reply"), str):
            return {
                "ok": False,
                "available": False,
                "id": raw_id,
                "mind_id": mid,
                "reply": None,
                "error": "minds_unavailable",
                "estimated": True,
            }
        return {
            "ok": True,
            "available": True,
            "id": raw_id,
            "mind_id": mid,
            "reply": res["reply"],
            "knows": bool(res.get("knows", False)),
            "memories": list(res.get("memories") or []),
            "estimated": True,
        }

    # -------------------------------------------------------------------------- AI Oracle & Context API
    def _load_repo_context(self) -> dict | None:
        try:
            if self.repo_context_path.is_file():
                with open(self.repo_context_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if isinstance(data, dict):
                    return data
        except Exception:
            pass
        return None

    def _oracle_resolve_upstream(self, model_override: str = "") -> tuple[str, str, str, str]:
        """Resolve (provider, url, model, api_key) strictly from server config and env vars."""
        prov = self.oracle_provider or "auto"
        env_generic = os.environ.get("KOOP_ORACLE_API_KEY", "").strip()
        env_anthropic = os.environ.get("ANTHROPIC_API_KEY", "").strip()
        env_openai = os.environ.get("OPENAI_API_KEY", "").strip()

        if prov == "auto":
            if self.oracle_url:
                prov = "anthropic" if "/messages" in self.oracle_url else "openai-compat"
            elif env_anthropic:
                prov = "anthropic"
            elif env_openai:
                prov = "openai"
            else:
                prov = "local"

        if prov == "anthropic":
            url = self.oracle_url or "https://api.anthropic.com/v1/messages"
            model = model_override or self.oracle_model or "claude-sonnet-4-6"
            key = env_generic or env_anthropic
            return ("claude", url, model, key)
        if prov == "openai":
            url = self.oracle_url or "https://api.openai.com/v1/chat/completions"
            model = model_override or self.oracle_model or "gpt-4o"
            key = env_generic or env_openai
            return ("openai", url, model, key)
        if prov in ("openai-compat", "compat", "ollama", "vllm"):
            base = self.oracle_url or "http://127.0.0.1:11434/v1"
            url = base if base.endswith("/chat/completions") else (base + "/chat/completions" if base.endswith("/v1") else base + "/v1/chat/completions")
            model = model_override or self.oracle_model or "qwen2.5:7b"
            key = env_generic or env_openai
            return ("compat", url, model, key)
        return ("local", "", "backbone-local-v1", "")

    def _oracle_info(self) -> dict:
        prov, url, model, key = self._oracle_resolve_upstream()
        return {
            "provider": prov,
            "model": model,
            "upstream_configured": prov != "local" and (bool(key) or prov == "compat"),
            "has_repo_context": self._repo_context is not None,
            "url_host": urllib.parse.urlsplit(url).netloc if url else "",
        }

    def _build_context_snapshot(self) -> dict:
        out = {
            "ok": True,
            "world": self._build_world_snapshot(),
            "repo_context": self._repo_context,
            "oracle": self._oracle_info(),
            "estimated": True,
            "disclaimer": WORLD_DISCLAIMER,
        }
        msum = self._macro_summary()
        if msum is not None:
            st = self.coupler.macro_state or {}
            out["macro"] = {
                "summary": msum,
                "policies": st.get("policies"),
                "opinion": st.get("opinion"),
                "active_shocks": st.get("shocks") or [],
            }
        news = self._news_items(10)
        if news:
            out["news"] = news
        if isinstance(self.coupler.audit_report, dict):
            out["audit"] = self.coupler.audit_report
        psum = self._panel_summary()
        if psum is not None:
            out["panel"] = psum
        cog_sum = self._cognition_summary()
        if cog_sum is not None:
            out["cognition"] = cog_sum
        out["calibration"] = self._calibration_summary()
        return out

    def _oracle_local_reply(self, prompt: str, scope: str, world: dict) -> str:
        w = world if isinstance(world, dict) else {}
        rc = self._repo_context if isinstance(self._repo_context, dict) else {}
        ki = rc.get("koreaIssues") if isinstance(rc.get("koreaIssues"), dict) else {}
        ext_sec = ki.get("extinctionAndAging") if isinstance(ki.get("extinctionAndAging"), dict) else {}
        ext = ext_sec.get("measured") if isinstance(ext_sec.get("measured"), dict) else {}
        seoul_sec = ki.get("seoulCityStructure") if isinstance(ki.get("seoulCityStructure"), dict) else {}
        seoul = seoul_sec.get("measured") if isinstance(seoul_sec.get("measured"), dict) else {}
        twin_sec = rc.get("digitalTwin") if isinstance(rc.get("digitalTwin"), dict) else {}
        twin = twin_sec.get("measured") if isinstance(twin_sec.get("measured"), dict) else {}
        acts = w.get("activities") if isinstance(w.get("activities"), dict) else {}
        act_str = ", ".join(f"{str(k)[:32]}={_fmt_oracle_num(v, default='0')}" for k, v in acts.items())
        clk = w.get("clock") if isinstance(w.get("clock"), dict) else {}
        lines = [
            f"[RTX 5080 백본 진단, 관점: {scope}]",
            f"실시간 시뮬레이션 [모형 추정]: 에이전트 {_fmt_oracle_num(w.get('agents'), default='0', comma=True)}명 "
            f"(축척 {_fmt_oracle_num(w.get('agent_scale'), default='1.0', digits=1)}), "
            f"게임 시각 {_fmt_oracle_num(clk.get('hour'), default='0.0', digits=1)}시, 활동 분포({act_str}).",
        ]
        msum = w.get("macro_summary")
        if isinstance(msum, dict):
            s_m = msum.get("seoul") if isinstance(msum.get("seoul"), dict) else {}
            n_m = msum.get("nation") if isinstance(msum.get("nation"), dict) else {}
            lines.append(
                f"실시간 도시, 국가 거시 지표 [모형 추정, {_fmt_oracle_num(msum.get('week'), default='0')}주차]: "
                f"서울 물가 {_fmt_oracle_num(s_m.get('cpiYoY'))}%, 실업률 {_fmt_oracle_num(s_m.get('unemployment'))}%, "
                f"만족도 {_fmt_oracle_num(s_m.get('sat'))}점, "
                f"전국 물가 {_fmt_oracle_num(n_m.get('cpiYoY'))}%, 실업률 {_fmt_oracle_num(n_m.get('unemployment'))}%, "
                f"기준금리 {_fmt_oracle_num(n_m.get('rate'))}%, "
                f"진행 중 충격 {_fmt_oracle_num(msum.get('activeShocks'), default='0')}건."
            )
            d_m = msum.get("demography")
            if isinstance(d_m, dict):
                lines.append(
                    f"실시간 지역 인구 및 228개 시군구 소멸위험 [모형 추정]: "
                    f"전국 합계출산율 {_fmt_oracle_num(d_m.get('nationalTfr'))}, 서울 {_fmt_oracle_num(d_m.get('seoulTfr'))}, "
                    f"65세 이상 비중 {_fmt_oracle_num(d_m.get('age65SharePct'))}%, "
                    f"청년 정착 지수 {_fmt_oracle_num(d_m.get('youthRetentionIndex'))}, "
                    f"소멸위험 시군구 {_fmt_oracle_num(d_m.get('extinctionRiskUnits'))}/{_fmt_oracle_num(d_m.get('units'), default='228')}곳"
                    f"(고위험 {_fmt_oracle_num(d_m.get('highRiskUnits'))}곳, 평균 위험지수 {_fmt_oracle_num(d_m.get('meanRiskIndex'))})."
                )
            sp_m = msum.get("socialProblems")
            if isinstance(sp_m, dict):
                lines.append(
                    f"서울 7대 사회문제 [모형 추정]: 사회취약지수 {_fmt_oracle_num(sp_m.get('vulnerabilityIndex'))}/100, "
                    f"119 심정지 생존율 {_fmt_oracle_num(sp_m.get('emsSurvivalPct'))}% (평균 도착 {_fmt_oracle_num(sp_m.get('emsArrivalMin'))}분), "
                    f"독거노인 설문환산 고립률 {_fmt_oracle_num(sp_m.get('isoSurveyEqRate'), default='0.0', digits=1, scale=100.0)}%, "
                    f"무더위쉼터 사각 {_fmt_oracle_num(sp_m.get('heatUncovered'), default='0', comma=True)}명, "
                    f"평균 통근 {_fmt_oracle_num(sp_m.get('commuteMeanMin'))}분, "
                    f"야간 침수 취약 {_fmt_oracle_num(sp_m.get('floodWeakFar'), default='0', comma=True)}명."
                )
            epi_m = msum.get("epidemiology")
            if isinstance(epi_m, dict):
                lines.append(
                    f"공중보건, 역학 [모형 추정]: 서울 유효재생산지수 R_eff {_fmt_oracle_num(epi_m.get('rEff'))}, "
                    f"외래 1,000명당 독감의사환자 {_fmt_oracle_num(epi_m.get('iliPer1000'))}명"
                    f"(KDCA 2024-2025 실측 유행기준 {_fmt_oracle_num(epi_m.get('epidemicThresholdPer1000'), default='8.6')}명), "
                    f"응급실 병상 가동률 {_fmt_oracle_num(epi_m.get('erSurgeUtilizationPct'))}%, "
                    f"결근 및 결석률 {_fmt_oracle_num(epi_m.get('absenteeismSharePct'))}%, "
                    f"예방접종률 {_fmt_oracle_num(epi_m.get('vaccinatedSharePct'))}%, "
                    f"온열 및 한랭질환 부담지수 {_fmt_oracle_num(epi_m.get('temperatureIllnessIndex'))}/100."
                )
            ce_m = msum.get("climateEnergy")
            if isinstance(ce_m, dict):
                band_ko = (
                    self._sanitize_oracle_text(ce_m.get("pm25BandKo"), 24)
                    if isinstance(ce_m.get("pm25BandKo"), str)
                    else "-"
                ) or "-"
                grid_st = (
                    self._sanitize_oracle_text(ce_m.get("reserveStatusKo") or ce_m.get("gridAlertLevel"), 24)
                    if isinstance(ce_m.get("reserveStatusKo") or ce_m.get("gridAlertLevel"), str)
                    else "-"
                ) or "-"
                lines.append(
                    f"기후, 대기질, 전력망 [모형 추정]: 서울 도시열섬 평균 편차 {_fmt_oracle_num(ce_m.get('uhiMeanAnomalyC'))}C, "
                    f"초미세먼지 PM2.5 {_fmt_oracle_num(ce_m.get('pm25UgM3'))} ug/m3(환경부 등급 {band_ko}), "
                    f"전국 최대전력 {_fmt_oracle_num(ce_m.get('peakLoadGw'))} GW, "
                    f"전력예비율 {_fmt_oracle_num(ce_m.get('reserveMarginPct'))}%(상태 {grid_st}), "
                    f"재생에너지 비중 {_fmt_oracle_num(ce_m.get('renewableSharePct'))}%, "
                    f"탄소집약도 {_fmt_oracle_num(ce_m.get('carbonIntensityGPerKwh'))} gCO2/kWh."
                )
            hc_m = msum.get("housingCredit")
            if isinstance(hc_m, dict):
                stress_gu = (
                    self._sanitize_oracle_text(hc_m.get("highestStressGu"), 24)
                    if isinstance(hc_m.get("highestStressGu"), str)
                    else "-"
                ) or "-"
                lines.append(
                    f"주거, 가계부채 [모형 추정]: 서울 전세지수 {_fmt_oracle_num(hc_m.get('seoulJeonseIdx'), digits=3)}, "
                    f"월세지수 {_fmt_oracle_num(hc_m.get('seoulWolseIdx'), digits=3)}, "
                    f"전월세전환율 {_fmt_oracle_num(hc_m.get('seoulConversionRatePct'))}%, "
                    f"월세화 비중 {_fmt_oracle_num(hc_m.get('seoulWolseSharePct'))}%, "
                    f"가계 DSR {_fmt_oracle_num(hc_m.get('seoulDsrStressPct'))}%(고DSR 취약 비중 {_fmt_oracle_num(hc_m.get('seoulHighDsrSharePct'))}%), "
                    f"청년 RIR {_fmt_oracle_num(hc_m.get('seoulYouthRirPct'))}%(최고 부담 구 {stress_gu})."
                )
            tl_m = msum.get("transitLogistics")
            if isinstance(tl_m, dict):
                hub_ko = (
                    self._sanitize_oracle_text(tl_m.get("mostCrowdedHub"), 24)
                    if isinstance(tl_m.get("mostCrowdedHub"), str)
                    else "-"
                ) or "-"
                alert_ko = (
                    self._sanitize_oracle_text(tl_m.get("logisticsAlertLevelKo") or tl_m.get("logisticsAlertLevel"), 24)
                    if isinstance(tl_m.get("logisticsAlertLevelKo") or tl_m.get("logisticsAlertLevel"), str)
                    else "-"
                ) or "-"
                lines.append(
                    f"교통, 국가물류 [모형 추정]: 서울 출퇴근 지하철 혼잡도 {_fmt_oracle_num(tl_m.get('peakSubwayCrowdingPct'))}%(최혼잡 {hub_ko}), "
                    f"버스 혼잡도 {_fmt_oracle_num(tl_m.get('busCrowdingPct'))}%, "
                    f"부산항 물동량 지수 {_fmt_oracle_num(tl_m.get('portThroughputIndex'))}(체류 {_fmt_oracle_num(tl_m.get('portDwellDays'))}일), "
                    f"KTX/SRT 정시율 {_fmt_oracle_num(tl_m.get('ktxReliabilityPct'))}%, "
                    f"국가 공급망 회복력 지수 {_fmt_oracle_num(tl_m.get('resilienceIndex'))}/100(상태 {alert_ko})."
                )
        sent = w.get("sentiment")
        sent_n = _safe_finite_float(sent.get("sampleCount")) if isinstance(sent, dict) else None
        if isinstance(sent, dict) and sent_n is not None and sent_n > 0:
            lines.append(
                f"시민 심리 집계 [모형 추정, 표본 {_fmt_oracle_num(sent.get('sampleCount'), default='0', comma=True)}명]: "
                f"평균 기분 {_fmt_oracle_num(sent.get('meanMood'))}, "
                f"외로움 비율 {_fmt_oracle_num(sent.get('lonelyRate'), default='0.0', digits=1, scale=100.0)}%, "
                f"스트레스 비율 {_fmt_oracle_num(sent.get('stressRate'), default='0.0', digits=1, scale=100.0)}%."
            )
            c_m = sent.get("contacts")
            c_total = _safe_finite_float(c_m.get("totalPerDay")) if isinstance(c_m, dict) else None
            if isinstance(c_m, dict) and c_total is not None:
                bl = c_m.get("byLayer") if isinstance(c_m.get("byLayer"), dict) else {}
                lines.append(
                    f"5개 층위 일일 접촉 [모형 추정]: 1인당 일평균 {_fmt_oracle_num(c_m.get('totalPerDay'))}명 "
                    f"(가정 {_fmt_oracle_num(bl.get('household'))}, 직장 {_fmt_oracle_num(bl.get('work'))}, "
                    f"학교 {_fmt_oracle_num(bl.get('school'))}, "
                    f"지역사회 {_fmt_oracle_num(bl.get('community'))}, 교통 {_fmt_oracle_num(bl.get('transit'))}, "
                    f"층위 비중 TVD {_fmt_oracle_num(c_m.get('tvdVsTargetShares'))}, Son et al. 2025 실측 기준 4.81명)."
                )
        psum = w.get("panel_summary")
        p_n = _safe_finite_float(psum.get("sampleCount")) if isinstance(psum, dict) else None
        if isinstance(psum, dict) and p_n is not None and p_n > 0:
            lines.append(
                f"KOSIS 가중 시민 패널 조사 [모형 추정, 표본 {_fmt_oracle_num(psum.get('sampleCount'), default='0', comma=True)}명]: "
                f"삶의 만족도 {_fmt_oracle_num(psum.get('weightedLifeSat'))}/10, "
                f"분산비율 {_fmt_oracle_num(psum.get('sdRatioVsRef'))}, "
                f"분산 축소 위험 {psum.get('modeCollapseRisk', '-')}, "
                f"재검사 일관성 {_fmt_oracle_num(psum.get('testRetestConsistency'))}."
            )
        csum_w = w.get("cognition_summary")
        c_n = _safe_finite_float(csum_w.get("sampleCount")) if isinstance(csum_w, dict) else None
        if isinstance(csum_w, dict) and c_n is not None and c_n > 0:
            rshares = csum_w.get("roleShares") if isinstance(csum_w.get("roleShares"), dict) else {}
            norms_w = csum_w.get("norms") if isinstance(csum_w.get("norms"), dict) else {}
            lines.append(
                f"시민 인지 및 역할, 동적 재계획 [모형 추정, 표본 {_fmt_oracle_num(csum_w.get('sampleCount'), default='0', comma=True)}명]: "
                f"이웃 돌봄 역할 {_fmt_oracle_num(rshares.get('neighbor_helper'), default='0.0', digits=1, scale=100.0)}%, "
                f"어르신 안부 역할 {_fmt_oracle_num(rshares.get('senior_care_ally'), default='0.0', digits=1, scale=100.0)}%, "
                f"상호부조 규범 {_fmt_oracle_num(norms_w.get('mutual_aid'), default='0.00', digits=2)}, "
                f"어르신 안부 규범 {_fmt_oracle_num(norms_w.get('senior_check_in'), default='0.00', digits=2)}, "
                f"누적 동적 재계획 {_fmt_oracle_num(csum_w.get('replanCountTotal'), default='0', comma=True)}건."
            )
        asum = w.get("audit_summary")
        if isinstance(asum, dict):
            top_gap = asum.get("topGap") or "없음"
            csum = self._calibration_summary()
            csum_dict = csum if isinstance(csum, dict) else {}
            lines.append(
                f"현실 격차 감사 및 한국 통계 보정 [모형 대조]: 상태 {asum.get('status', '-')}, "
                f"점수 {_fmt_oracle_num(asum.get('score'))}점, "
                f"감지된 격차 {_fmt_oracle_num(asum.get('gapCount'), default='0')}건(주요 항목: {top_gap}), "
                f"누적 보정 주기 {_fmt_oracle_num(csum_dict.get('cycles'), default='0')}회."
            )
        if scope == "repo":
            lines.append(
                f"KO-OP 디지털 트윈 [실측]: 건물 {_fmt_oracle_num(twin.get('buildings'), default='0', comma=True)}개, "
                f"도로 {_fmt_oracle_num(twin.get('roads'), default='0', comma=True)}개, "
                f"높이 실측 비율 {_fmt_oracle_num(twin.get('heightSurveyedSharePct'))}% "
                f"(추정 {_fmt_oracle_num(twin.get('heightEstimatedCount'), default='0', comma=True)}개), "
                f"등록 랜드마크 {_fmt_oracle_num(twin.get('landmarksRegistered'), default='0', comma=True)}곳."
            )
        elif scope == "city":
            facts = seoul.get("publicSafetyAndCareFacts") if isinstance(seoul.get("publicSafetyAndCareFacts"), dict) else {}
            lines.append(
                f"서울 도시 안전 [실측]: 반지하 {_fmt_oracle_num(facts.get('semiBasementHouseholdsSeoul'), default='0', comma=True)}가구 중 100mm 침수 우려 "
                f"{_fmt_oracle_num(facts.get('semiBasementFlood100mm'), default='0', comma=True)}가구, "
                f"스마트 안부확인 {_fmt_oracle_num(facts.get('smartCheckInHouseholdsSeoul'), default='0', comma=True)}가구, "
                f"무더위쉼터 {_fmt_oracle_num(facts.get('coolingSheltersSeoul2025'), default='0', comma=True)}곳."
            )
        else:
            lines.append(
                f"대한민국 구조 지표 [실측]: 전국 {_fmt_oracle_num(ext.get('sigunguCount'), default='228')}개 시군구 중 소멸위험 "
                f"{_fmt_oracle_num(ext.get('extinctionRiskUnits'))}곳(고위험 {_fmt_oracle_num(ext.get('highRiskUnits'))}곳), "
                f"65세 이상 {_fmt_oracle_num(ext.get('age65SharePct'))}%, "
                f"병원 0곳 시군구 {_fmt_oracle_num(ext.get('zeroOvertureHospitalUnits'))}곳."
            )
        prompt_text = str(prompt or "")
        if isinstance(w.get("_oracle_policy_block"), str) and w["_oracle_policy_block"].strip():
            lines.append(w["_oracle_policy_block"].strip())
        if isinstance(w.get("_oracle_decision_studio_block"), str) and w["_oracle_decision_studio_block"].strip():
            lines.append(w["_oracle_decision_studio_block"].strip())
        lines.append(
            f"질문 요약: {prompt_text[:160]}. 서버에 ANTHROPIC_API_KEY, OPENAI_API_KEY 또는 로컬 --oracle-url(Ollama, vLLM)을 설정하면 "
            "이 실시간 시뮬레이션과 리포 컨텍스트로 LLM이 직접 답합니다."
        )
        return self._sanitize_oracle_text("\n\n".join(lines))

    def _format_oracle_policy_advice(self, advice: dict) -> tuple[str | None, dict | None]:
        if not isinstance(advice, dict) or not advice.get("ok"):
            return None, None
        rec = advice.get("recommended")
        if not isinstance(rec, dict):
            return None, None
        to = rec.get("tradeOffs") if isinstance(rec.get("tradeOffs"), dict) else {}
        frontier = advice.get("paretoFrontier") if isinstance(advice.get("paretoFrontier"), list) else []
        rec_id = self._sanitize_oracle_text(rec.get("id"), 64) if isinstance(rec.get("id"), str) else None
        frontier_ids: list[str] = []
        for c in frontier:
            if isinstance(c, dict) and isinstance(c.get("id"), str):
                cid = self._sanitize_oracle_text(c.get("id"), 64)
                if cid:
                    frontier_ids.append(cid)
        raw_name_ko = rec.get("nameKo") if isinstance(rec.get("nameKo"), str) else (rec_id or "")
        raw_name_en = rec.get("nameEn") if isinstance(rec.get("nameEn"), str) else (rec_id or "")
        rec_name_ko = self._sanitize_oracle_text(raw_name_ko, 80)
        rec_name_en = self._sanitize_oracle_text(raw_name_en, 80)
        raw_obj = advice.get("objective") if isinstance(advice.get("objective"), str) else "balanced"
        obj = self._sanitize_oracle_text(raw_obj, 32) or "balanced"
        weeks = _clean_json_num(advice.get("weeks"))
        cand_count = _clean_json_num(advice.get("candidateCount"))
        pareto_count = _clean_json_num(advice.get("paretoCount"))
        ce_clause = ""
        ce_keys = (
            "seoulUhiAnomalyCDelta",
            "seoulPm25UgM3Delta",
            "gridPeakLoadGwDelta",
            "gridReserveMarginPctDelta",
            "renewableSharePctDelta",
            "carbonIntensityGPerKwhDelta",
        )
        has_ce_to = any(k in to for k in ce_keys)
        hc_keys = (
            "seoulJeonseIdxDelta",
            "seoulWolseIdxDelta",
            "seoulConversionRatePctDelta",
            "seoulWolseSharePctDelta",
            "seoulDsrStressPctDelta",
            "seoulYouthRirPctDelta",
        )
        has_hc_to = any(k in to for k in hc_keys)
        tl_keys = (
            "seoulPeakSubwayCrowdingPctDelta",
            "seoulBusCrowdingPctDelta",
            "portThroughputIndexDelta",
            "ktxReliabilityPctDelta",
            "supplyChainResilienceIndexDelta",
        )
        has_tl_to = any(k in to for k in tl_keys)
        if has_ce_to and obj == "climate_energy":
            ce_clause = (
                f" 전력예비율 변화 {_fmt_oracle_num(to.get('gridReserveMarginPctDelta'))}%p, "
                f"서울 PM2.5 변화 {_fmt_oracle_num(to.get('seoulPm25UgM3Delta'))} ug/m3, "
                f"탄소집약도 변화 {_fmt_oracle_num(to.get('carbonIntensityGPerKwhDelta'))} gCO2/kWh입니다."
            )
        elif has_hc_to and obj == "inflation":
            ce_clause = (
                f" 서울 전세지수 변화 {_fmt_oracle_num(to.get('seoulJeonseIdxDelta'), digits=4)}, "
                f"월세지수 변화 {_fmt_oracle_num(to.get('seoulWolseIdxDelta'), digits=4)}, "
                f"가계 DSR 변화 {_fmt_oracle_num(to.get('seoulDsrStressPctDelta'))}%p, "
                f"청년 RIR 변화 {_fmt_oracle_num(to.get('seoulYouthRirPctDelta'))}%p입니다."
            )
        elif has_tl_to and obj == "social_resilience":
            ce_clause = (
                f" 서울 지하철 혼잡도 변화 {_fmt_oracle_num(to.get('seoulPeakSubwayCrowdingPctDelta'))}%p, "
                f"공급망 회복력 변화 {_fmt_oracle_num(to.get('supplyChainResilienceIndexDelta'))}점입니다."
            )
        block = self._sanitize_oracle_text(
            f"[모형 추정 / 반사실 정책 비교] 목표 {obj}, {weeks}주 반사실 비교 결과 "
            f"{cand_count}개 후보 중 파레토 프론티어 {pareto_count}개를 도출했습니다. "
            f"최상위 추천 조합은 {rec_name_ko}({rec_id or ''})이며, "
            f"전국 물가 {_fmt_oracle_num(to.get('cpiYoY'))}% (변화 {_fmt_oracle_num(to.get('cpiYoYDelta'))}%p), "
            f"실업률 변화 {_fmt_oracle_num(to.get('unemploymentDelta'))}%p, "
            f"순재정비용 추정 {_fmt_oracle_num(to.get('netFiscalCostTril'))}조원, "
            f"출산율 변화 {_fmt_oracle_num(to.get('nationalTfrDelta'))}, "
            f"소멸위험 시군구 변화 {_fmt_oracle_num(to.get('extinctionRiskUnitsDelta'))}곳, "
            f"사회취약지수 변화 {_fmt_oracle_num(to.get('socialVulnerabilityDelta'))}, "
            f"행정만족도 변화 {_fmt_oracle_num(to.get('governanceSatDelta'))}점입니다.{ce_clause} "
            "(실제 예측이나 공식 권고가 아닌 모형 추정치입니다.)",
            1200,
        )
        summary = {
            "objective": obj,
            "weeks": weeks,
            "candidateCount": cand_count,
            "paretoCount": pareto_count,
            "paretoFrontierIds": frontier_ids,
            "recommended": {
                "id": rec_id,
                "nameKo": rec_name_ko,
                "nameEn": rec_name_en,
                "tradeOffs": {
                    "cpiYoY": _clean_json_num(to.get("cpiYoY")),
                    "cpiYoYDelta": _clean_json_num(to.get("cpiYoYDelta")),
                    "unemploymentDelta": _clean_json_num(to.get("unemploymentDelta")),
                    "netFiscalCostTril": _clean_json_num(to.get("netFiscalCostTril")),
                    "nationalTfrDelta": _clean_json_num(to.get("nationalTfrDelta")),
                    "extinctionRiskUnitsDelta": _clean_json_num(to.get("extinctionRiskUnitsDelta")),
                    "socialVulnerabilityDelta": _clean_json_num(to.get("socialVulnerabilityDelta")),
                    "governanceSatDelta": _clean_json_num(to.get("governanceSatDelta")),
                    **(
                        {
                            "seoulIliPer1000Delta": _clean_json_num(to.get("seoulIliPer1000Delta")),
                            "seoulReffDelta": _clean_json_num(to.get("seoulReffDelta")),
                            "seoulErSurgeUtilizationPctDelta": _clean_json_num(to.get("seoulErSurgeUtilizationPctDelta")),
                        }
                        if any(k in to for k in ("seoulIliPer1000Delta", "seoulReffDelta", "seoulErSurgeUtilizationPctDelta"))
                        else {}
                    ),
                    **(
                        {
                            "seoulUhiAnomalyCDelta": _clean_json_num(to.get("seoulUhiAnomalyCDelta")),
                            "seoulPm25UgM3Delta": _clean_json_num(to.get("seoulPm25UgM3Delta")),
                            "gridPeakLoadGwDelta": _clean_json_num(to.get("gridPeakLoadGwDelta")),
                            "gridReserveMarginPctDelta": _clean_json_num(to.get("gridReserveMarginPctDelta")),
                            "renewableSharePctDelta": _clean_json_num(to.get("renewableSharePctDelta")),
                            "carbonIntensityGPerKwhDelta": _clean_json_num(to.get("carbonIntensityGPerKwhDelta")),
                        }
                        if has_ce_to
                        else {}
                    ),
                    **(
                        {
                            "seoulJeonseIdxDelta": _clean_json_num(to.get("seoulJeonseIdxDelta")),
                            "seoulWolseIdxDelta": _clean_json_num(to.get("seoulWolseIdxDelta")),
                            "seoulConversionRatePctDelta": _clean_json_num(to.get("seoulConversionRatePctDelta")),
                            "seoulWolseSharePctDelta": _clean_json_num(to.get("seoulWolseSharePctDelta")),
                            "seoulDsrStressPctDelta": _clean_json_num(to.get("seoulDsrStressPctDelta")),
                            "seoulYouthRirPctDelta": _clean_json_num(to.get("seoulYouthRirPctDelta")),
                        }
                        if has_hc_to
                        else {}
                    ),
                    **(
                        {
                            "seoulPeakSubwayCrowdingPctDelta": _clean_json_num(to.get("seoulPeakSubwayCrowdingPctDelta")),
                            "seoulBusCrowdingPctDelta": _clean_json_num(to.get("seoulBusCrowdingPctDelta")),
                            "portThroughputIndexDelta": _clean_json_num(to.get("portThroughputIndexDelta")),
                            "ktxReliabilityPctDelta": _clean_json_num(to.get("ktxReliabilityPctDelta")),
                            "supplyChainResilienceIndexDelta": _clean_json_num(to.get("supplyChainResilienceIndexDelta")),
                        }
                        if has_tl_to
                        else {}
                    ),
                },
            },
            "estimated": True,
            "disclaimer": self._sanitize_oracle_text(str(advice.get("disclaimer") or WORLD_DISCLAIMER), 320),
        }
        return block, summary

    def _format_oracle_decision_studio(self, ds: dict) -> tuple[str | None, dict | None]:
        if not isinstance(ds, dict) or not ds.get("ok"):
            return None, None
        comps = ds.get("comparisons")
        if not isinstance(comps, list) or not comps:
            return None, None
        comp = comps[-1] if isinstance(comps[-1], dict) else None
        if not isinstance(comp, dict):
            return None, None

        tpl_id = self._sanitize_oracle_text(ds.get("templateId") or "custom", 64)
        name_ko = self._sanitize_oracle_text(ds.get("nameKo") or tpl_id, 80)
        cohort = ds.get("cohort") if isinstance(ds.get("cohort"), dict) else {}
        matched = _clean_json_num(cohort.get("matchedCount"))
        waves = _clean_json_num(ds.get("waves"))
        w1 = comp.get("wave1Static") if isinstance(comp.get("wave1Static"), dict) else {}
        wk = comp.get("waveKDynamic") if isinstance(comp.get("waveKDynamic"), dict) else {}
        amp = comp.get("socialAmplification") if isinstance(comp.get("socialAmplification"), dict) else {}
        w1_t = _clean_json_num(w1.get("treatmentMean"))
        wk_t = _clean_json_num(wk.get("treatmentMean"))
        w1_ate = _clean_json_num(w1.get("ate"))
        wk_ate = _clean_json_num(wk.get("ate"))
        delta_pp = _clean_json_num(amp.get("deltaPp"))

        mech = comp.get("mechanisms") if isinstance(comp.get("mechanisms"), dict) else {}
        pos_drivers = mech.get("topPositiveDrivers") if isinstance(mech.get("topPositiveDrivers"), list) else []
        top_driver = ""
        if pos_drivers and isinstance(pos_drivers[0], dict):
            top_driver = self._sanitize_oracle_text(pos_drivers[0].get("labelKo") or pos_drivers[0].get("factor") or "", 48)

        sub_cate = comp.get("subgroupCATE") if isinstance(comp.get("subgroupCATE"), dict) else {}
        age_cate = sub_cate.get("ageBand") if isinstance(sub_cate.get("ageBand"), dict) else {}
        top_sub_label = ""
        top_sub_val = None
        for k, v in age_cate.items():
            if isinstance(v, dict):
                av = _clean_json_num(v.get("ateWaveK"))
                if av is not None and (top_sub_val is None or abs(av) > abs(top_sub_val)):
                    top_sub_val = av
                    top_sub_label = self._sanitize_oracle_text(str(k), 24)

        def _nz(v: float | None) -> float | None:
            if v is None:
                return None
            return 0.0 if v == 0.0 else v

        w1_pct = _nz(round(w1_t * 100.0, 1)) if w1_t is not None else None
        wk_pct = _nz(round(wk_t * 100.0, 1)) if wk_t is not None else None
        ate_pp = _nz(round(wk_ate * 100.0, 1)) if wk_ate is not None else None
        delta_pp = _nz(delta_pp)
        parts = [
            f"[모형 추정 / 의사결정 스튜디오] 시나리오: {name_ko} (코호트 {_fmt_oracle_num(matched)}명, {_fmt_oracle_num(waves)}웨이브 확산).",
            f"처치군 목표 선택률: Wave 1 {_fmt_oracle_num(w1_pct)}% -> Wave {_fmt_oracle_num(waves)} {_fmt_oracle_num(wk_pct)}% (동적 ATE {_fmt_oracle_num(ate_pp)}%p, 사회확산 변화 {_fmt_oracle_num(delta_pp)}%p).",
        ]
        if top_sub_label and top_sub_val is not None:
            sub_pp = _nz(round(top_sub_val * 100.0, 1))
            parts.append(f"최대 반응 연령층: {top_sub_label} (ATE {sub_pp:+.1f}%p).")
        if top_driver:
            parts.append(f"핵심 행동 요인: {top_driver}.")
        parts.append("(실제 예측이 아닌 모형 추정치입니다.)")
        block = self._sanitize_oracle_text(" ".join(parts), 1000)

        summary = _sanitize_json_numbers(
            {
                "templateId": tpl_id,
                "nameKo": name_ko,
                "matchedCount": matched,
                "waves": waves,
                "wave1TreatmentPct": w1_pct,
                "waveKTreatmentPct": wk_pct,
                "wave1Ate": w1_ate,
                "waveKAte": wk_ate,
                "socialDeltaPp": delta_pp,
                "topDriver": top_driver or None,
                "topSubgroup": top_sub_label or None,
                "liveMutated": False,
                "estimated": True,
            },
            scrub_banned_punct=True,
        )
        return block, summary

    @staticmethod
    def _sanitize_oracle_text(text: str, max_len: int = 4000) -> str:
        s = (
            _sanitize_surrogates(str(text or ""))
            .replace("\u2013", ",")
            .replace("\u2014", ",")
            .replace("\u00B7", ",")
            .strip()
        )
        return s[:max_len]

    def _oracle_http_call(
        self,
        prov: str,
        url: str,
        model: str,
        api_key: str,
        system_prompt: str,
        messages: list[dict],
        max_tokens: int,
    ) -> tuple[bool, str, str]:
        try:
            if prov == "claude":
                body = json.dumps({
                    "model": model,
                    "max_tokens": max_tokens,
                    "system": system_prompt,
                    "messages": messages,
                }).encode("utf-8")
                headers = {
                    "Content-Type": "application/json",
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                }
            else:
                body = json.dumps({
                    "model": model,
                    "max_tokens": max_tokens,
                    "temperature": 0.4,
                    "messages": [{"role": "system", "content": system_prompt}, *messages],
                }).encode("utf-8")
                headers = {"Content-Type": "application/json"}
                if api_key:
                    headers["Authorization"] = f"Bearer {api_key}"
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=30.0) as r:
                raw = json.loads(r.read().decode("utf-8") or "{}")
            if prov == "claude":
                blocks = [b.get("text", "") for b in (raw.get("content") or []) if isinstance(b, dict) and b.get("type") == "text"]
                reply = self._sanitize_oracle_text("\n".join(blocks))
            else:
                ch = (raw.get("choices") or [{}])[0]
                msg = ch.get("message") if isinstance(ch, dict) else {}
                reply = self._sanitize_oracle_text((msg or {}).get("content") or (ch.get("text") if isinstance(ch, dict) else ""))
            if not reply:
                return False, "", "empty_reply"
            return True, reply, str(raw.get("model") or model)
        except urllib.error.HTTPError as e:
            return False, "", f"upstream_http_{e.code}"
        except Exception as e:
            return False, "", f"upstream_{type(e).__name__}"

    async def _oracle(self, payload: dict) -> dict:
        prompt = payload.get("prompt")
        if not isinstance(prompt, str) or not prompt.strip():
            return {"ok": False, "error": "bad_request", "reply": None, "estimated": True}
        prompt = prompt.strip()[:2000]
        scope = str(payload.get("scope") or "nation").strip().lower()
        if scope not in ("nation", "city", "repo"):
            scope = "nation"
        model_override = str(payload.get("model") or "").strip()[:120]
        max_tokens = max(64, min(2048, _safe_int(payload.get("max_tokens", 900), 900)))

        world = self._build_world_snapshot()
        policy_block: str | None = None
        policy_advice_summary: dict | None = None
        inferred_obj = _infer_oracle_policy_objective(prompt)
        if inferred_obj is not None and self.macro_client is not None:
            try:
                loop = asyncio.get_running_loop()
                adv_code, adv_data = await loop.run_in_executor(
                    self.http_pool,
                    lambda: self.coupler.run_policy_advise(
                        {"objective": inferred_obj, "weeks": 8, "maxCandidates": 5},
                        timeout=6.0,
                    ),
                )
                if adv_code == 200 and isinstance(adv_data, dict):
                    policy_block, policy_advice_summary = self._format_oracle_policy_advice(adv_data)
            except Exception:
                policy_block = None
                policy_advice_summary = None

        if policy_block:
            world["_oracle_policy_block"] = policy_block

        ds_block: str | None = None
        ds_summary: dict | None = None
        ds_spec = _infer_oracle_decision_studio_spec(prompt)
        if ds_spec is not None and self.mind_social_client is not None:
            try:
                loop = asyncio.get_running_loop()
                ds_code, ds_data = await loop.run_in_executor(
                    self.http_pool,
                    lambda: self.coupler.run_decision_studio(ds_spec, timeout=5.0),
                )
                if ds_code == 200 and isinstance(ds_data, dict):
                    ds_block, ds_summary = self._format_oracle_decision_studio(ds_data)
            except Exception:
                ds_block = None
                ds_summary = None

        if ds_block:
            world["_oracle_decision_studio_block"] = ds_block

        prov, url, model, api_key = self._oracle_resolve_upstream(model_override)

        if prov == "local" or (prov in ("claude", "openai") and not api_key):
            out = {
                "ok": True,
                "provider": "backbone-local",
                "model": "backbone-local-v1",
                "scope": scope,
                "reply": self._oracle_local_reply(prompt, scope, world),
                "world_clock": world.get("clock"),
                "estimated": True,
            }
            if policy_advice_summary is not None:
                out["policy_advice"] = policy_advice_summary
            if ds_summary is not None:
                out["decision_studio"] = ds_summary
            return out

        client_sys = payload.get("system")
        sys_parts = []
        if isinstance(client_sys, str) and client_sys.strip():
            sys_parts.append(client_sys.strip()[:8000])
        else:
            sys_parts.append(
                "당신은 KO-OP(koreaworld-rpg) 한국 디지털 트윈 시뮬레이터의 신의 시선 조언자입니다. "
                "실측 통계와 모형 추정을 반드시 구분하고, 실존 정치인 이름이나 상용 브랜드 없이 담백하게 답하세요."
            )
        sys_parts.append(
            f"[실시간 서버 백본 상태, 모형 추정] profile={world['profile']}, agents={world['agents']}, "
            f"hour={world['clock']['hour']}, activities={json.dumps(world['activities'], ensure_ascii=False)}"
        )
        if world.get("macro_summary"):
            sys_parts.append(
                "[실시간 도시/국가 거시 상태, 모형 추정] "
                + json.dumps(world["macro_summary"], ensure_ascii=False)
            )
        if world.get("sentiment"):
            sys_parts.append(
                "[실시간 시민 심리 집계, 모형 추정] "
                + json.dumps(world["sentiment"], ensure_ascii=False)
            )
        if world.get("cognition_summary"):
            sys_parts.append(
                "[실시간 시민 인지, 역할 및 동적 재계획, 모형 추정] "
                + json.dumps(world["cognition_summary"], ensure_ascii=False)
            )
        if world.get("audit_summary"):
            sys_parts.append(
                "[현실 격차 감사 요약] "
                + json.dumps(world["audit_summary"], ensure_ascii=False)
            )
        if policy_block:
            sys_parts.append(policy_block)
        if ds_block:
            sys_parts.append(ds_block)
        system_prompt = "\n\n".join(sys_parts)

        hist_in = payload.get("history") if isinstance(payload.get("history"), list) else []
        messages = []
        for item in hist_in[-10:]:
            if isinstance(item, dict) and item.get("role") in ("user", "assistant") and isinstance(item.get("content"), str) and item["content"].strip():
                messages.append({"role": item["role"], "content": item["content"].strip()[:2000]})
        messages.append({"role": "user", "content": prompt})

        loop = asyncio.get_running_loop()
        ok, reply, used_model = await loop.run_in_executor(
            self.http_pool,
            lambda: self._oracle_http_call(prov, url, model, api_key, system_prompt, messages, max_tokens),
        )
        if not ok:
            out = {
                "ok": True,
                "provider": "backbone-local",
                "model": "backbone-local-v1",
                "scope": scope,
                "fallback_reason": used_model,
                "reply": self._oracle_local_reply(prompt, scope, world),
                "world_clock": world.get("clock"),
                "estimated": True,
            }
            if policy_advice_summary is not None:
                out["policy_advice"] = policy_advice_summary
            if ds_summary is not None:
                out["decision_studio"] = ds_summary
            return out
        out = {
            "ok": True,
            "provider": prov,
            "model": used_model,
            "scope": scope,
            "reply": reply,
            "world_clock": world.get("clock"),
            "estimated": True,
        }
        if policy_advice_summary is not None:
            out["policy_advice"] = policy_advice_summary
        if ds_summary is not None:
            out["decision_studio"] = ds_summary
        return out

    # -------------------------------------------------------------------------- simulation loop
    def _work(self, game_s: float, keys: list[str], now_real: float) -> tuple[dict[str, bytes], float]:
        t0 = time.perf_counter()
        if self.shared:
            self.hub.engine.schedule.set_visit_mix(self.shared.plans)
        self.hub.advance(game_s)
        eng = self.hub.engine
        B = eng.B
        # Device-side 6-bin activity histogram (48 bytes D2H)
        if int(eng.n) > 0:
            act_counts = B.to_numpy(B.bincount(B.cast(eng.s["act"], "i64"), minlength=6))[:6]
            counts = {name: int(act_counts[idx]) for idx, name in enumerate(ACT_NAMES)}
            # Account for active individual choices without copying the full population.
            if self.shared and self.bridge is not None and (active := eng.active()):
                ids = B.asarray(np.fromiter(active, np.int64, len(active)))
                for old, seg in zip(B.to_numpy(eng.s["act"][ids]), active.values()):
                    counts[ACT_NAMES[int(old)]] -= 1
                    counts[ACT_NAMES[int(seg["act"])]] += 1
        else:
            counts = {name: 0 for name in ACT_NAMES}
        if now_real - self._hot_t >= self.hot_every_s:
            occ = tiles.occupied_top(eng, limit=256)
            self.hot = [[tiles.tile_key(tx, tz), n] for tx, tz, n in occ]
            self._hot_t = now_real
        out = self.hub.encode_changed(keys, now_real) if keys else {}
        self.hub.forget(set(keys))
        if self.bridge is not None:
            self.bridge.l1_step(keys, now_real)
        self._completed = (float(eng.now), counts)
        self.sim["game_s"], self._activities = self._completed
        return out, (time.perf_counter() - t0) * 1000.0

    async def _sim_loop(self):
        loop = asyncio.get_running_loop()
        while not self._stop.is_set():
            t_iter = time.monotonic()
            started_mode = self.mode
            err_backoff = 0.0
            try:
                keys = self.fan.tile_keys()
                game_s = self.hub.clock.now().game_s
                changed, ms = await loop.run_in_executor(self.pool, self._work, game_s, keys, time.monotonic())
                self.sim["ticks"] += 1
                if self.shared and self.shared.due(self._completed[0]):
                    await self._advance_community()
                self.tick_ms.append(ms)
                if len(self.tick_ms) > 2400:
                    del self.tick_ms[:1200]
                for k, blob in changed.items():
                    self.fan.publish(k, blob)
                self.sim["encoded_changed"] += len(changed)
                self.fan.forget([k for k in list(self.fan.cache) if k not in self.fan.subs])
                if self._ckpt_path and (time.monotonic() - self._ckpt_last_mono) >= self.checkpoint_every:
                    await loop.run_in_executor(self.ckpt_pool, self.save_checkpoint)
            except Exception as e:
                self.sim["errors"] += 1
                self.sim["last_error"] = f"{type(e).__name__}: {e}"
                self.log("tick error: " + "".join(traceback.format_exception_only(type(e), e)).strip())
                err_backoff = min(10.0, self.sim["errors"] * 0.5)

            if err_backoff == 0.0 and started_mode == "idle" and self.mode == "active":
                self._wake.clear()
                continue

            if err_backoff == 0.0 and self._wake.is_set():
                self._wake.clear()
                if self.mode == "active":
                    continue

            interval = self.tick_real_s if self.mode == "active" else self.idle_tick_s
            wait_s = max(0.0, t_iter + interval + err_backoff - time.monotonic())
            if wait_s <= 0.0:
                if self.mode == "active":
                    self._wake.clear()
                continue
            stop_task = asyncio.ensure_future(self._stop.wait())
            wake_task = asyncio.ensure_future(self._wake.wait()) if err_backoff == 0.0 else None
            waiters = [stop_task] + ([wake_task] if wake_task is not None else [])
            try:
                done, pending = await asyncio.wait(waiters, timeout=wait_s, return_when=asyncio.FIRST_COMPLETED)
                for p in pending:
                    p.cancel()
                if pending:
                    await asyncio.gather(*pending, return_exceptions=True)
                if wake_task is not None and wake_task in done:
                    self._wake.clear()
            except asyncio.CancelledError:
                for w in waiters:
                    w.cancel()
                raise

    async def _minds_probe_loop(self):
        if self.minds_proxy is None:
            return
        loop = asyncio.get_running_loop()
        while not self._stop.is_set():
            await loop.run_in_executor(self.http_pool, self.minds_proxy.probe_stats)
            try:
                await asyncio.wait_for(self._stop.wait(), 15.0)
            except asyncio.TimeoutError:
                pass

    async def _macro_sync_loop(self):
        loop = asyncio.get_running_loop()
        sleep_s = max(1.0, min(self.macro_every, self.social_every, self.audit_every, self.calibrate_every, self.panel_every, 15.0))
        while not self._stop.is_set():
            try:
                if self.macro_client is not None or self.mind_social_client is not None:
                    snap = self._build_world_snapshot()
                    if self.shared:
                        # Private service-to-service recovery data. Never sent to a game client.
                        snap["_closed_weeks"] = self.shared.weeks
                    await loop.run_in_executor(
                        self.http_pool,
                        lambda: self.coupler.sync_step(snap, schedule=self.hub.engine.schedule),
                    )
                if (time.monotonic() - self._last_audit_mono) >= self.audit_every or self.coupler.audit_report is None:
                    await loop.run_in_executor(self.pool, self._run_audit_sync)
            except Exception as e:
                self.log(f"macro sync warning: {type(e).__name__}: {e}")
            try:
                await asyncio.wait_for(self._stop.wait(), sleep_s)
            except asyncio.TimeoutError:
                pass

    async def _heartbeat(self):
        while not self._stop.is_set():
            try:
                await asyncio.wait_for(self._stop.wait(), self.heartbeat_s)
            except asyncio.TimeoutError:
                pass
            if self._stop.is_set():
                break
            msg = json.dumps({"hb": round(self.sim["game_s"] * 1000.0), "n": len(self.fan.clients), "mode": self.mode})
            targets = [c for c in list(self.fan.clients.values()) if not c.closed]
            if targets:
                await asyncio.gather(
                    *(asyncio.wait_for(c.ws.send(msg), 2.0) for c in targets),
                    return_exceptions=True,
                )

    async def _lag_probe(self):
        while not self._stop.is_set():
            t = time.monotonic()
            await asyncio.sleep(0.1)
            self.lag_ms_max = max(self.lag_ms_max, (time.monotonic() - t - 0.1) * 1000.0)

    # -------------------------------------------------------------------------- HTTP + WS connection handler
    def _authorized(self, headers: dict[str, str], query: dict[str, list[str]]) -> bool:
        if not self.token:
            return True
        tok_b = self.token.encode("utf-8")
        auth = headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            cand = auth[7:].strip()
            if hmac.compare_digest(cand.encode("utf-8"), tok_b):
                return True
        for qtok in query.get("token", []):
            if hmac.compare_digest(qtok.encode("utf-8"), tok_b):
                return True
        return False

    async def _read_chunked_body(
        self, reader: asyncio.StreamReader, max_bytes: int = 65536, timeout: float = 10.0
    ) -> tuple[bytes | None, int, str]:
        deadline = time.monotonic() + float(timeout)
        buf = bytearray()
        while True:
            rem = deadline - time.monotonic()
            if rem <= 0.0:
                raise asyncio.TimeoutError()
            try:
                line = await asyncio.wait_for(reader.readuntil(b"\r\n"), timeout=rem)
            except (asyncio.IncompleteReadError, asyncio.LimitOverrunError):
                return None, 400, "bad_chunked_encoding"
            raw_line = line[:-2]
            if b"\r" in raw_line or b"\n" in raw_line:
                return None, 400, "bad_chunked_encoding"
            size_part, *ext = raw_line.split(b";", 1)
            size_tok = size_part.rstrip(b" \t") if ext else size_part
            if not size_tok or len(size_tok) > 16 or any(c not in b"0123456789abcdefABCDEF" for c in size_tok):
                return None, 400, "bad_chunked_encoding"
            chunk_len = int(size_tok, 16)
            if chunk_len == 0:
                trailer_bytes = 0
                while True:
                    rem = deadline - time.monotonic()
                    if rem <= 0.0:
                        raise asyncio.TimeoutError()
                    try:
                        tline = await asyncio.wait_for(reader.readuntil(b"\r\n"), timeout=rem)
                    except (asyncio.IncompleteReadError, asyncio.LimitOverrunError):
                        return None, 400, "bad_chunked_encoding"
                    if tline == b"\r\n":
                        return bytes(buf), 200, ""
                    raw_tline = tline[:-2]
                    if b"\r" in raw_tline or b"\n" in raw_tline:
                        return None, 400, "bad_chunked_encoding"
                    trailer_bytes += len(tline)
                    if trailer_bytes > 8192:
                        return None, 413, "payload_too_large"
            if len(buf) + chunk_len > max_bytes:
                return None, 413, "payload_too_large"
            rem = deadline - time.monotonic()
            if rem <= 0.0:
                raise asyncio.TimeoutError()
            try:
                buf.extend(await asyncio.wait_for(reader.readexactly(chunk_len), timeout=rem))
            except asyncio.IncompleteReadError:
                return None, 400, "bad_chunked_encoding"
            rem = deadline - time.monotonic()
            if rem <= 0.0:
                raise asyncio.TimeoutError()
            try:
                crlf = await asyncio.wait_for(reader.readexactly(2), timeout=rem)
            except asyncio.IncompleteReadError:
                return None, 400, "bad_chunked_encoding"
            if crlf != b"\r\n":
                return None, 400, "bad_chunked_encoding"

    async def _send_http_json(self, writer: asyncio.StreamWriter, status: int, body: dict | None):
        reason = HTTP_STATUS.get(status, "OK")
        if status == 204 or body is None:
            raw = f"HTTP/1.1 {status} {reason}\r\n{CORS_HEADERS}Content-Length: 0\r\nConnection: close\r\n\r\n".encode("ascii")
        else:
            try:
                payload = json.dumps(body, ensure_ascii=False, allow_nan=False).encode("utf-8")
            except (ValueError, UnicodeEncodeError):
                payload = json.dumps(_sanitize_json_numbers(body), ensure_ascii=False, allow_nan=False).encode("utf-8")
            head = (
                f"HTTP/1.1 {status} {reason}\r\n"
                f"Content-Type: application/json; charset=utf-8\r\n"
                f"{CORS_HEADERS}"
                f"Content-Length: {len(payload)}\r\n"
                f"Connection: close\r\n\r\n"
            ).encode("ascii")
            raw = head + payload
        writer.write(raw)
        await writer.drain()

    async def _handle_conn(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        close_writer = True
        self._http_writers.add(writer)
        try:
            raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10.0)
            if len(raw_head) > 16384:
                await self._send_http_json(writer, 413, {"ok": False, "error": "headers_too_large"})
                return
            lines = raw_head.decode("iso-8859-1").split("\r\n")
            req_line = lines[0].split(" ")
            if len(req_line) < 2:
                await self._send_http_json(writer, 400, {"ok": False, "error": "bad_request"})
                return
            method, target = req_line[0].upper(), req_line[1]
            headers: dict[str, str] = {}
            for line in lines[1:]:
                if not line:
                    continue
                if ":" in line:
                    k, v = line.split(":", 1)
                    lk = k.strip().lower()
                    lv = v.strip()
                    if lk == "transfer-encoding" and lk in headers:
                        headers[lk] = f"{headers[lk]}, {lv}"
                    else:
                        headers[lk] = lv

            if any(ord(c) < 0x20 or ord(c) == 0x7F for c in target):
                await self._send_http_json(
                    writer,
                    400,
                    {
                        "ok": False,
                        "error": "bad_request",
                        "detail": "malformed query encoding",
                        "estimated": True,
                    },
                )
                return
            parsed = urllib.parse.urlsplit(target)
            path = parsed.path or "/"
            query = urllib.parse.parse_qs(parsed.query)

            if method == "OPTIONS":
                await self._send_http_json(writer, 204, None)
                return

            if method == "GET" and path == "/healthz":
                await self._send_http_json(writer, 200, self._healthz_payload())
                return

            # WebSocket upgrade on / or /ws
            if (
                method == "GET"
                and path in ("/", "/ws")
                and headers.get("upgrade", "").lower() == "websocket"
                and "sec-websocket-key" in headers
            ):
                if not self._authorized(headers, query):
                    await self._send_http_json(writer, 401, {"ok": False, "error": "unauthorized"})
                    return
                if self.shared and "origin" in headers and headers["origin"] not in self.hub.shared_origins:
                    await self._send_http_json(writer, 403, {"ok": False, "error": "origin"})
                    return
                try:
                    accept = ws_accept_key(headers["sec-websocket-key"])
                except (ValueError, UnicodeEncodeError):
                    await self._send_http_json(writer, 400, {"ok": False, "error": "bad_request"})
                    return
                handshake = (
                    "HTTP/1.1 101 Switching Protocols\r\n"
                    "Upgrade: websocket\r\n"
                    "Connection: Upgrade\r\n"
                    f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
                ).encode("ascii")
                writer.write(handshake)
                await writer.drain()
                ws = StdlibWS(reader, writer, max_size=65536)
                self._http_writers.discard(writer)
                close_writer = False
                try:
                    await self.fan.handler(ws)
                finally:
                    await ws.close(1000, "")
                return

            # Protected /api/* routes
            if path.startswith("/api/"):
                if not self._authorized(headers, query):
                    await self._send_http_json(writer, 401, {"ok": False, "error": "unauthorized"})
                    return

                if self.shared and method == "POST" and "origin" in headers and headers["origin"] not in self.hub.shared_origins:
                    await self._send_http_json(writer, 403, {"ok": False, "error": "origin"})
                    return

            if method == "GET" and path == "/api/stats":
                await self._send_http_json(writer, 200, self.fan.snapshot())
                return

            if method == "GET" and path == "/api/world":
                await self._send_http_json(writer, 200, self._build_world_snapshot())
                return

            if method == "GET" and path == "/api/context":
                await self._send_http_json(writer, 200, self._build_context_snapshot())
                return

            if method == "GET" and path == "/api/macro":
                code, res = await self._get_macro_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/social-problems":
                code, res = await self._get_social_problems_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/epidemiology":
                code, res = await self._get_epidemiology_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/climate-energy":
                code, res = await self._get_climate_energy_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/housing-credit":
                code, res = await self._get_housing_credit_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/transit-logistics":
                code, res = await self._get_transit_logistics_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/news":
                limit = _safe_int((query.get("limit") or ["20"])[0], 20)
                items = self._news_items(limit)
                await self._send_http_json(
                    writer,
                    200,
                    {"ok": True, "count": len(items), "items": items, "estimated": True, "disclaimer": WORLD_DISCLAIMER},
                )
                return

            if method == "GET" and path == "/api/audit":
                refresh = (query.get("refresh") or ["0"])[0] in ("1", "true", "yes")
                rep = await self._get_audit_payload(refresh=refresh)
                await self._send_http_json(writer, 200, rep)
                return

            if method == "GET" and path == "/api/calibration":
                await self._send_http_json(writer, 200, self._get_calibration_payload())
                return

            if method == "GET" and path == "/api/panel":
                code, res = await self._get_panel_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/grounding":
                mid = (query.get("id") or [""])[0].strip()
                code, res = await self._get_grounding_payload(mid)
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/reflections":
                mid = (query.get("id") or [""])[0].strip()
                code, res = await self._get_reflections_payload(mid)
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/cognition":
                q_all = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
                has_id = "id" in q_all
                mid = (q_all.get("id") or [""])[0].strip() if has_id else None
                code, res = await self._get_cognition_payload(mid)
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/behavioral-history":
                q_all = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
                id_vals = q_all.get("id")
                if id_vals is not None and len(id_vals) > 1:
                    await self._send_http_json(
                        writer,
                        400,
                        {
                            "ok": False,
                            "error": "bad_request",
                            "detail": "duplicate id parameter",
                            "estimated": True,
                        },
                    )
                    return
                raw_mid = id_vals[0] if id_vals is not None else None
                code, res = await self._get_behavioral_history_payload(raw_mid)
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/personas/stats":
                code, res = await self._get_personas_stats_payload()
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/personas/sample":
                q_all, q_enc_err = _parse_strict_query(parsed.query)
                if q_enc_err is not None:
                    await self._send_http_json(
                        writer,
                        400,
                        {
                            "ok": False,
                            "available": bool(self.minds_url and self.mind_social_client is not None),
                            "error": "bad_request",
                            "detail": q_enc_err,
                            "estimated": True,
                        },
                    )
                    return
                ps_params, ps_err = _validate_persona_sample_query(q_all)
                if ps_err is not None:
                    await self._send_http_json(
                        writer,
                        400,
                        {
                            "ok": False,
                            "available": bool(self.minds_url and self.mind_social_client is not None),
                            "error": "bad_request",
                            "detail": ps_err,
                            "estimated": True,
                        },
                    )
                    return
                code, res = await self._get_persona_sample_payload(ps_params)
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/twin-audit":
                q_all = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
                ta_params, ta_err = _validate_twin_audit_query(q_all)
                if ta_err is not None:
                    await self._send_http_json(
                        writer,
                        400,
                        {
                            "ok": False,
                            "available": bool(self.minds_url and self.mind_social_client is not None),
                            "error": "bad_request",
                            "detail": ta_err,
                            "estimated": True,
                        },
                    )
                    return
                code, res = await self._get_twin_audit_payload(ta_params)
                await self._send_http_json(writer, code, res)
                return

            if method == "GET" and path == "/api/paper-protocol":
                q_all = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
                pp_allowed = {"live", "token"}
                pp_err: str | None = None
                req_live = False
                for qk, qvals in q_all.items():
                    if qk == "token":
                        continue
                    if qk not in pp_allowed:
                        pp_err = "unknown query parameter"
                        break
                    if len(qvals) != 1:
                        pp_err = "duplicate live parameter"
                        break
                    raw_live = qvals[0]
                    if not isinstance(raw_live, str) or _utf16_len(raw_live) > 512:
                        pp_err = "live exceeds maximum length"
                        break
                    if (
                        _has_control_chars(raw_live)
                        or _has_lone_surrogate(raw_live)
                        or any(ch in raw_live for ch in ("\u2013", "\u2014", "\u00b7"))
                    ):
                        pp_err = "live contains invalid characters"
                        break
                    lv = raw_live.strip().lower()
                    if lv not in ("0", "1", "true", "false", "yes", "no"):
                        pp_err = "live must be boolean"
                        break
                    req_live = lv in ("1", "true", "yes")
                if pp_err is not None:
                    await self._send_http_json(
                        writer,
                        400,
                        {
                            "ok": False,
                            "available": bool(self.macro_url and self.macro_client is not None),
                            "error": "bad_request",
                            "detail": _scrub_validation_detail(pp_err),
                            "estimated": True,
                        },
                    )
                    return
                code, res = await self._get_paper_protocol_payload(require_live=req_live)
                await self._send_http_json(writer, code, res)
                return

            if method == "POST" and path in (
                "/api/chat",
                "/api/oracle",
                "/api/policy",
                "/api/policy/advise",
                "/api/shock",
                "/api/calibration/run",
                "/api/calibration/reload",
                "/api/panel",
                "/api/experiment",
                "/api/paper-experiments",
                "/api/decision-studio",
                "/api/ppi-calibrate",
            ):
                if path in ("/api/decision-studio", "/api/ppi-calibrate"):
                    max_body = 262144
                elif path == "/api/oracle":
                    max_body = 131072
                else:
                    max_body = 65536
                te = headers.get("transfer-encoding", "").lower()
                te_codings = [c.strip() for c in te.split(",") if c.strip()]
                if te_codings:
                    if te_codings != ["chunked"]:
                        await self._send_http_json(
                            writer,
                            501,
                            {"ok": False, "available": False, "error": "unsupported_transfer_encoding", "estimated": True},
                        )
                        return
                    body_bytes, err_code, err_name = await self._read_chunked_body(reader, max_bytes=max_body, timeout=10.0)
                    if body_bytes is None:
                        await self._send_http_json(
                            writer,
                            err_code,
                            {"ok": False, "available": False, "error": err_name, "estimated": True},
                        )
                        return
                elif "transfer-encoding" in headers:
                    await self._send_http_json(
                        writer,
                        400,
                        {"ok": False, "available": False, "error": "bad_request", "estimated": True},
                    )
                    return
                else:
                    try:
                        clen = int(headers.get("content-length", "0"))
                    except ValueError:
                        await self._send_http_json(writer, 400, {"ok": False, "available": False, "error": "bad_content_length", "estimated": True})
                        return
                    if clen < 0 or clen > max_body:
                        await self._send_http_json(writer, 413, {"ok": False, "available": False, "error": "payload_too_large", "estimated": True})
                        return
                    body_bytes = await asyncio.wait_for(reader.readexactly(clen), timeout=10.0) if clen else b"{}"
                try:
                    payload = json.loads(body_bytes.decode("utf-8") or "{}")
                except Exception:
                    await self._send_http_json(writer, 400, {"ok": False, "available": False, "error": "invalid_json", "estimated": True})
                    return
                if not isinstance(payload, dict):
                    await self._send_http_json(writer, 400, {"ok": False, "available": False, "error": "bad_request", "estimated": True})
                    return
                if path == "/api/oracle":
                    res = await self._oracle(payload)
                    code = 200 if res.get("ok") else (400 if res.get("error") == "bad_request" else 503)
                elif path == "/api/policy":
                    res = await self._policy(payload)
                    code = 200 if res.get("ok") else (400 if res.get("error") == "bad_request" else 503)
                elif path == "/api/shock":
                    res = await self._shock(payload)
                    code = 200 if res.get("ok") else (400 if res.get("error") == "bad_request" else 503)
                elif path == "/api/calibration/run":
                    res = await self._calibrate(payload)
                    code = 200 if res.get("ok") else 503
                elif path == "/api/calibration/reload":
                    code, res = await self._reload_calibration_anchors(payload)
                elif path == "/api/panel":
                    res = await self._panel(payload)
                    code = 200 if res.get("ok") else (400 if res.get("error") == "bad_request" else 503)
                elif path == "/api/experiment":
                    code, res = await self._experiment(payload)
                elif path == "/api/paper-experiments":
                    code, res = await self._paper_experiments(payload)
                elif path == "/api/policy/advise":
                    code, res = await self._policy_advise(payload)
                elif path == "/api/decision-studio":
                    code, res = await self._decision_studio(payload)
                elif path == "/api/ppi-calibrate":
                    code, res = await self._ppi_calibrate(payload)
                else:
                    res = await self._chat(payload)
                    code = 200 if res.get("ok") else (400 if res.get("error") == "bad_request" else 503)
                await self._send_http_json(writer, code, res)
                return

            await self._send_http_json(writer, 404, {"ok": False, "error": "not_found"})
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, asyncio.TimeoutError, ConnectionError, OSError):
            pass
        except Exception:
            try:
                await self._send_http_json(writer, 500, {"ok": False, "error": "internal_error"})
            except Exception:
                pass
        finally:
            self._http_writers.discard(writer)
            if close_writer:
                try:
                    writer.close()
                    await writer.wait_closed()
                except Exception:
                    pass

    def stop(self):
        if self._stop is not None:
            self._stop.set()
        if self._wake is not None:
            self._wake.set()

    async def run(self, host: str, port: int, ready=None):
        self._stop = asyncio.Event()
        self._wake = asyncio.Event()
        loop = asyncio.get_running_loop()
        for sig in (signal.SIGINT, signal.SIGTERM):
            try:
                loop.add_signal_handler(sig, self.stop)
            except (NotImplementedError, RuntimeError):
                pass

        # Initial synchronous warm tick so /api/world and hot_tiles are immediately populated
        try:
            self._work(self.hub.clock.now().game_s, [], time.monotonic())
        except Exception:
            pass

        srv_kw = {"reuse_address": True} if os.name == "posix" else {}
        srv = await asyncio.start_server(self._handle_conn, host, port, **srv_kw)
        if self.shared:
            self._publish_community = asyncio.Event()
            self.hub.clock = self.hub.engine.clock = self.shared.start_clock()
        bound = srv.sockets[0].getsockname()[1] if srv.sockets else port
        if ready:
            ready(bound)

        tasks = [
            asyncio.ensure_future(f())
            for f in (self._sim_loop, self._heartbeat, self._lag_probe, self._minds_probe_loop, self._macro_sync_loop)
        ]
        if self.shared:
            tasks.append(asyncio.ensure_future(self._community_loop()))
        try:
            await self._stop.wait()
        finally:
            for t in tasks:
                t.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            clients = list(self.fan.clients.values())
            if clients:
                await asyncio.gather(
                    *(c.ws.close(1001, "server shutting down") for c in clients),
                    return_exceptions=True,
                )
            srv.close()
            for w in list(self._http_writers):
                try:
                    w.close()
                except Exception:
                    pass
            if hasattr(srv, "close_clients"):
                srv.close_clients()
            try:
                await asyncio.wait_for(srv.wait_closed(), timeout=2.0)
            except (asyncio.TimeoutError, TimeoutError):
                pass
            # Cancelling an asyncio task cannot interrupt a running worker.
            # Drain the last population tick and social update before saving.
            self.pool.shutdown(wait=True, cancel_futures=True)
            self.http_pool.shutdown(wait=True, cancel_futures=True)
            self.ckpt_pool.shutdown(wait=True, cancel_futures=True)
            if self.bridge is not None:
                try:
                    self.bridge.save()
                except Exception:
                    pass
            if self.shared:
                try:
                    self.shared.advance(*self._completed, sentiment=self.coupler.sentiment,
                                        macro=self.coupler.macro_state)
                finally:
                    self.shared.close()
            if self._ckpt_path:
                self.save_checkpoint()


# ------------------------------------------------------------------------------ CLI & Hub builder
def build_args(argv=None):
    ap = argparse.ArgumentParser(description="NationSim RTX 5080 single-port HTTP + WebSocket simulation backbone")
    ap.add_argument("--profile", choices=tuple(PROFILES), default="rtx5080-balanced",
                    help="RTX 5080 hardware preset (default: rtx5080-balanced)")
    ap.add_argument("--agents", type=int, default=None, help="override profile agent count")
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--backend", choices=("auto", "numpy", "torch"), default=None)
    ap.add_argument("--device", default=None)
    ap.add_argument("--calib", choices=("none", "kosis"), default=None)
    ap.add_argument("--detail", choices=("none", "metro"), default=None)
    ap.add_argument("--paths", dest="paths", action="store_true", default=None)
    ap.add_argument("--no-paths", dest="paths", action="store_false")
    ap.add_argument("--path-codec", choices=("raw", "delta"), default=None)
    ap.add_argument("--path-workers", type=int, default=None)
    ap.add_argument("--travel", choices=("line", "table"), default=None)
    ap.add_argument("--tick", type=float, default=None, help="active mode real seconds per simulation step")
    ap.add_argument("--idle-tick", type=float, default=None, help="idle mode real seconds per simulation step")
    ap.add_argument("--rate", type=float, default=None, help="max tile pushes per real second")
    ap.add_argument("--vram-limit-gb", type=float, default=None, help="per-process CUDA VRAM cap in GB")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--stop-on-stdin-close", action="store_true", help="stop when a supervising process closes stdin")
    ap.add_argument("--token", default="", help="optional bearer/query auth token (or NSIM_TOKEN env var)")
    ap.add_argument("--heartbeat", type=float, default=5.0)
    ap.add_argument("--max-clients", type=int, default=10000)
    ap.add_argument("--max-records", type=int, default=4096)
    ap.add_argument("--relay-max-sub", type=int, default=4096)
    ap.add_argument("--send-timeout", type=float, default=10.0)
    ap.add_argument("--origin-utc-ms", type=int, default=0)
    ap.add_argument("--no-ident", action="store_true")
    ap.add_argument("--synthetic", default="", help="WxH synthetic regions instead of Korea (for fast tests)")
    ap.add_argument("--personas", default="", help="optional KO-Personas dataset specifier")
    ap.add_argument("--allow-cpu-fallback", action="store_true",
                    help="fall back cleanly to NumPy CPU if CUDA is unavailable or sm_120 fails")
    ap.add_argument("--preflight-only", action="store_true",
                    help="print GPU/VRAM diagnostic JSON and exit 0")
    ap.add_argument("--minds", default="", help="mind-service.mjs base URL (e.g. http://127.0.0.1:8787)")
    ap.add_argument("--minds-every", type=float, default=10.0)
    ap.add_argument("--minds-l1", type=int, default=64)
    ap.add_argument("--minds-nudge", type=float, default=0.35)
    ap.add_argument("--macro", default="", help="macro-service.mjs base URL (e.g. http://127.0.0.1:8788)")
    ap.add_argument("--macro-every", type=float, default=15.0, help="real seconds between macro-service closed-loop syncs")
    ap.add_argument("--social-every", type=float, default=20.0, help="real seconds between mind-service social encounter rounds")
    ap.add_argument("--audit-every", type=float, default=30.0, help="real seconds between RealityAuditor calibration audits")
    ap.add_argument("--calibrate-every", type=float, default=60.0, help="real seconds between periodic Korean-statistics calibration cycles")
    ap.add_argument("--panel-every", type=float, default=45.0, help="real seconds between Simile KOSIS-weighted citizen panel surveys")
    ap.add_argument("--no-auto-calibrate", dest="auto_calibrate", action="store_false", default=True,
                    help="disable automatic periodic Korean-statistics calibration cycles")
    ap.add_argument("--anchors", default="", help="optional path to kr-calibration-anchors.json")
    ap.add_argument("--regional-schedule", action="store_true",
                    help="attach DaySchedule.for_regions(R) so regional shock overrides propagate into Engine")
    ap.add_argument("--state-dir", default="", help="directory for atomic backbone-state.json checkpoints")
    ap.add_argument("--shared-world", action="store_true", help="resume only served time and accept community observations")
    ap.add_argument("--shared-origin", action="append", default=[], help="exact allowed browser origin in shared mode (repeatable)")
    ap.add_argument("--shared-hour-s", type=int, default=3600, help="served seconds per world hour, 3600 for live play")
    ap.add_argument("--checkpoint-every", type=float, default=60.0)
    ap.add_argument(
        "--oracle-provider",
        choices=("auto", "anthropic", "openai", "openai-compat", "local"),
        default="auto",
        help="server-side AI oracle provider for POST /api/oracle (keys read only from env vars)",
    )
    ap.add_argument("--oracle-url", default="", help="optional upstream LLM URL for /api/oracle (e.g. local Ollama/vLLM)")
    ap.add_argument("--oracle-model", default="", help="optional default LLM model for /api/oracle")
    ap.add_argument("--repo-context", default="", help="optional path to repo-context.json")
    return ap.parse_args(argv)


def resolve_config(a) -> dict:
    """Merge selected profile defaults with explicit CLI overrides."""
    p = dict(PROFILES[a.profile])
    cfg = dict(p)
    cfg["profile"] = a.profile
    cfg["seed"] = a.seed
    cfg["host"] = a.host
    cfg["port"] = a.port
    cfg["token"] = a.token or os.environ.get("NSIM_TOKEN", "")
    cfg["heartbeat"] = a.heartbeat
    cfg["max_clients"] = a.max_clients
    cfg["max_records"] = a.max_records
    cfg["relay_max_sub"] = a.relay_max_sub
    cfg["send_timeout"] = a.send_timeout
    cfg["origin_utc_ms"] = a.origin_utc_ms
    cfg["no_ident"] = a.no_ident
    cfg["synthetic"] = a.synthetic
    cfg["personas"] = a.personas
    cfg["allow_cpu_fallback"] = bool(a.allow_cpu_fallback or a.profile == "rtx5080-dev" or (a.backend == "auto"))
    cfg["minds"] = a.minds
    cfg["minds_every"] = a.minds_every
    cfg["minds_l1"] = a.minds_l1
    cfg["minds_nudge"] = a.minds_nudge
    cfg["macro"] = a.macro
    cfg["macro_every"] = a.macro_every
    cfg["social_every"] = a.social_every
    cfg["audit_every"] = a.audit_every
    cfg["calibrate_every"] = a.calibrate_every
    cfg["panel_every"] = a.panel_every
    cfg["auto_calibrate"] = bool(a.auto_calibrate)
    cfg["anchors"] = a.anchors
    cfg["regional_schedule"] = bool(a.regional_schedule)
    cfg["state_dir"] = a.state_dir
    cfg["shared_world"] = a.shared_world
    cfg["shared_origins"] = tuple(a.shared_origin)
    cfg["shared_hour_s"] = a.shared_hour_s
    if a.state_dir and not a.shared_world and os.path.exists(os.path.join(a.state_dir, "community.sqlite3")):
        raise ValueError("this state directory belongs to a shared world")
    if a.shared_world:
        if not a.state_dir or a.origin_utc_ms or not 1 <= a.shared_hour_s <= 3600:
            raise ValueError("--shared-world requires its own --state-dir, 1..3600 second hours and no UTC override")
        if cfg["host"] not in ("127.0.0.1", "localhost", "::1") and not cfg["token"]:
            raise ValueError("set NSIM_TOKEN or bind the shared world to loopback")
        for origin in a.shared_origin:
            if not re.fullmatch(r"https?://[A-Za-z0-9.-]+(:[0-9]+)?|https?://\[::1\](:[0-9]+)?", origin):
                raise ValueError("expected an exact browser origin for --shared-origin")
    cfg["checkpoint_every"] = a.checkpoint_every
    cfg["oracle_provider"] = a.oracle_provider
    cfg["oracle_url"] = a.oracle_url or os.environ.get("KOOP_ORACLE_URL", "")
    cfg["oracle_model"] = a.oracle_model or os.environ.get("KOOP_ORACLE_MODEL", "")
    cfg["repo_context"] = a.repo_context

    for key in (
        "agents", "backend", "device", "calib", "detail", "paths",
        "path_codec", "path_workers", "travel", "tick", "idle_tick",
        "rate", "vram_limit_gb",
    ):
        val = getattr(a, key, None)
        if val is not None:
            cfg[key] = val

    # Synthetic fast-test safety: disable Korea-only files unless explicitly requested
    if cfg["synthetic"]:
        if a.paths is None:
            cfg["paths"] = False
        if a.travel is None:
            cfg["travel"] = "line"
        if a.calib is None:
            cfg["calib"] = "none"
        if a.detail is None:
            cfg["detail"] = "none"
    return cfg


def make_backbone_hub(cfg: dict, pre: dict, log=print) -> tuple[TileHub, object | None]:
    if cfg["synthetic"]:
        w, h = (int(v) for v in cfg["synthetic"].lower().split("x"))
        R = regions.synthetic(w, h)
    else:
        det = cfg["detail"]
        R = regions.load_korea(
            calib=None if cfg["calib"] == "none" else cfg["calib"],
            **({} if det == "none" else {"detail": det}),
        )

    if cfg["personas"]:
        pop = population.load_ko_personas(cfg["personas"], R, n=cfg["agents"] if cfg["agents"] > 0 else None,
                                          seed=cfg["seed"], keep_occupation=bool(cfg.get("shared_world")))
    else:
        pop = population.build(R, cfg["agents"], cfg["seed"])

    travel_arg = cfg["travel"]
    if travel_arg == "table":
        from nationsim import travel as travel_mod
        if not travel_mod.DEFAULT_PATH.exists():
            log(f"nationsim warning: {travel_mod.DEFAULT_PATH} missing, falling back to travel=line")
            travel_arg = "line"

    shared = None
    if cfg.get("shared_world"):
        from nationsim.shared_world import SharedWorld
        # Never bind a saved social history to a different population at the same indices.
        roster = hashlib.sha256()
        for name in pop.STATIC_FIELDS:
            roster.update(memoryview(getattr(pop, name)).cast("B"))
        signature = dict(seed=cfg["seed"], people=pop.n, roster=roster.hexdigest(),
                         regions=R.keys, travel=travel_arg, personas=bool(cfg.get("personas")))
        shared = SharedWorld(cfg["state_dir"], signature, hour_s=cfg["shared_hour_s"])
        if not cfg["synthetic"]:
            from nationsim.meeting_places import load
            pop.meta["lunch_revision"], pop.lunch = load()
    clock = shared.clock if shared else WorldClock(origin_utc_ms=cfg["origin_utc_ms"])
    sched = None
    if cfg.get("macro") or cfg.get("regional_schedule") or shared:
        if cfg["synthetic"]:
            sched = DaySchedule(["national"])
        else:
            sched = DaySchedule.for_regions(R)
        if shared:
            sched.set_visit_mix(shared.plans)

    eng = Engine(
        pop,
        Backend(pre["backend"], pre["device"]),
        clock=clock,
        t_start=clock.now().game_s,
        schedule=sched,
        travel=travel_arg,
    )

    paths = None
    if cfg["paths"]:
        from nationsim import roadpath
        if not roadpath.DEFAULT_PATH.exists():
            log(f"nationsim warning: {roadpath.DEFAULT_PATH} missing, continuing with paths disabled")
        else:
            nw = min(8, max(0, int(cfg["path_workers"])))
            if nw:
                from nationsim.pathpool import PathPool
                paths = PathPool(nw)
            else:
                paths = roadpath.RoadPaths.load()
            paths.path_codec = cfg["path_codec"]

    bridge = None
    if cfg["minds"]:
        from nationsim.minds_bridge import MindClient, MindsBridge, MindsTileHub
        hub = MindsTileHub(
            eng,
            clock,
            push_every=1.0 / max(float(cfg["rate"]), 1e-3),
            agent_scale=pop.meta["agent_scale"],
            max_records=cfg["max_records"],
            ident=not cfg["no_ident"],
            regions=R,
            paths=paths,
        )
        mstate = os.path.join(cfg["state_dir"], "minds-state.json") if cfg["state_dir"] else ""
        bridge = MindsBridge(
            hub,
            MindClient(cfg["minds"]),
            every_s=cfg["minds_every"],
            l1_max=cfg["minds_l1"],
            nudge=cfg["minds_nudge"],
            state_path=mstate,
            shared=shared is not None,
        )
    else:
        hub = TileHub(
            eng,
            clock,
            push_every=1.0 / max(float(cfg["rate"]), 1e-3),
            agent_scale=pop.meta["agent_scale"],
            max_records=cfg["max_records"],
            ident=not cfg["no_ident"],
            regions=R,
            paths=paths,
        )
    if shared:
        hub.shared_world = shared
        hub.shared_origins = cfg["shared_origins"]
    return hub, bridge


def main(argv=None):
    a = build_args(argv)
    cfg = resolve_config(a)
    pre = preflight_gpu(
        backend=cfg["backend"],
        device=cfg["device"],
        vram_limit_gb=cfg["vram_limit_gb"],
        allow_cpu_fallback=cfg["allow_cpu_fallback"],
    )

    if a.preflight_only:
        out = dict(pre)
        out["profile"] = cfg["profile"]
        out["profile_spec"] = PROFILES[cfg["profile"]]
        out["websockets_pkg"] = has_websockets_pkg()
        print(json.dumps(out, indent=2, ensure_ascii=False), flush=True)
        return

    for w in pre.get("warnings", []):
        print(f"nationsim warning: {w}", file=sys.stderr, flush=True)

    if not pre["ok"]:
        if pre.get("guidance"):
            print(f"nationsim error: {pre['guidance']}", file=sys.stderr, flush=True)
        else:
            print(f"nationsim error: {pre.get('error', 'GPU preflight failed')}", file=sys.stderr, flush=True)
        raise SystemExit(2)

    raise_nofile()
    t0 = time.perf_counter()
    hub, bridge = make_backbone_hub(cfg, pre, log=lambda m: print(m, file=sys.stderr, flush=True))
    build_s = time.perf_counter() - t0

    srv = BackboneServer(
        hub,
        profile=cfg["profile"],
        tick_real_s=cfg["tick"],
        idle_tick_s=cfg["idle_tick"],
        heartbeat_s=cfg["heartbeat"],
        relay_max_sub=cfg["relay_max_sub"],
        send_timeout=cfg["send_timeout"],
        max_clients=cfg["max_clients"],
        token=cfg["token"],
        preflight=pre,
        vram_limit_gb=cfg["vram_limit_gb"],
        minds_url=cfg["minds"],
        bridge=bridge,
        macro_url=cfg["macro"],
        macro_every=cfg["macro_every"],
        social_every=cfg["social_every"],
        audit_every=cfg["audit_every"],
        calibrate_every=cfg["calibrate_every"],
        panel_every=cfg["panel_every"],
        auto_calibrate=cfg["auto_calibrate"],
        anchors_path=cfg["anchors"],
        state_dir=cfg["state_dir"],
        checkpoint_every=cfg["checkpoint_every"],
        seed=cfg["seed"],
        oracle_provider=cfg["oracle_provider"],
        oracle_url=cfg["oracle_url"],
        oracle_model=cfg["oracle_model"],
        repo_context_path=cfg["repo_context"],
        log=lambda m: print(m, file=sys.stderr, flush=True),
    )

    def ready(bound_port):
        if a.stop_on_stdin_close:
            stop_on_stdin_close(srv.stop)
        print(
            f"nationsim backbone listening http://{cfg['host']}:{bound_port} "
            f"ws://{cfg['host']}:{bound_port} profile={cfg['profile']} "
            f"agents={hub.engine.n} backend={hub.engine.B} build_s={build_s:.2f}",
            flush=True,
        )

    try:
        asyncio.run(srv.run(cfg["host"], cfg["port"], ready=ready))
    finally:
        if hasattr(hub.paths, "close"):
            hub.paths.close()
    s = srv.fan.snapshot()
    print(
        f"nationsim backbone stopped ticks={s['sim_ticks']} errors={s['sim_errors']} delivered={s['delivered']}",
        flush=True,
    )


if __name__ == "__main__":
    main()
