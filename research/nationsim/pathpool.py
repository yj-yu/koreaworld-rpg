"""Route work of the path block in worker processes (roadpath.RoadPaths interface, same results).

With paths at 10M agents one push round over about 190 busy tiles needs about 10 s of pure Python route work
(trips, street legs, route positions of the transit candidates, waypoints of the listed records), all in the one
engine thread, so the server fell behind (README "Full stack measurements"). PathPool spreads that work over N
worker processes and keeps the tile bytes identical:

- every route function of roadpath.RoadPaths is a pure function of its inputs and of the baked graph (caches only
  store results), so a worker that owns a trip computes exactly what the engine thread computed;
- rows go to worker (agent id mod N), always the same one, so each worker's trip cache keeps its own agents warm
  across rounds; results come back and are put in their original row order;
- positions() (tile membership, tiles.encode_tiles(path_tiles=True)) also computes, in the same pass, the
  waypoints of every candidate whose route position falls in a requested tile (the record it will get), so the
  later waypoints() calls of the tile encoder are dictionary lookups, checked against the full arguments of the
  request; anything not prefetched (other callers, path_tiles=False) is computed by the workers on demand;
- subway_pairs() is elementwise (gathers, + - * /, sqrt, floor, min, max on float64), so it is split by rows.

Workers are plain subprocesses (this file run as a script, length prefixed pickles over stdin / stdout), each with
its own RoadPaths (40 MB graph, compiled A* built per process) and without torch (blocked at import, so a worker
stays at about 100 MB plus its caches). They exit when the pipe closes. Use from one thread, like RoadPaths.
"""
from __future__ import annotations

import gc
import os
import pickle
import struct
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

_HDR = struct.Struct("<Q")
TILE_M = 1000.0


def _send(f, obj):
    b = pickle.dumps(obj, protocol=5)
    f.write(_HDR.pack(len(b)))
    f.write(b)
    f.flush()


def _recv(f):
    h = f.read(_HDR.size)
    if len(h) < _HDR.size:
        raise EOFError("path worker pipe closed")
    n = _HDR.unpack(h)[0]
    b = f.read(n)
    if len(b) < n:
        raise EOFError("path worker pipe closed")
    return pickle.loads(b)


def _pack_wps(res):
    """List of waypoint results (None, (P, G) or (P, G, U)) -> flat arrays: n per result (-1 None), U flag per
    result (0 no U, 1 U present), points [N, 2], fractions [N], under [N]."""
    k = len(res)
    n = np.full(k, -1, np.int64)
    hu = np.zeros(k, np.int8)
    P, G, U = [], [], []
    for i, w in enumerate(res):
        if w is None:
            continue
        n[i] = w[0].shape[0]
        P.append(w[0])
        G.append(w[1])
        if len(w) > 2:
            hu[i] = 1
            U.append(w[2])
        else:
            U.append(np.zeros(w[0].shape[0], bool))
    if P:
        return n, hu, np.concatenate(P), np.concatenate(G), np.concatenate(U)
    return n, hu, np.zeros((0, 2)), np.zeros(0), np.zeros(0, bool)


def _tcode(tx, tz):
    """Sortable code of a tile (as tiles.py)."""
    return (tx + (1 << 20)) * (1 << 21) + (tz + (1 << 20))


class _Packed:
    """Waypoint results of one batch (flat arrays from _pack_wps) with per result views on demand."""

    def __init__(self, n, hu, P, G, U):
        self.n, self.hu, self.P, self.G, self.U = n, hu, P, G, U
        self.off = np.concatenate([[0], np.cumsum(np.maximum(n, 0))]).tolist()
        self.nl, self.hl = n.tolist(), hu.tolist()

    def get(self, i):
        if self.nl[i] < 0:
            return None
        a, b = self.off[i], self.off[i + 1]
        if self.hl[i]:
            return self.P[a:b], self.G[a:b], self.U[a:b]
        return self.P[a:b], self.G[a:b]


# ------------------------------------------------------------------------------------------------- worker side
class _Worker:
    def __init__(self, kw):
        from nationsim import roadpath
        self.rp = roadpath.RoadPaths(**kw)
        self.travel = None

    def positions(self, m):
        rp = self.rp
        sub, speed = m["sub"], m["speed"]
        x, z, code = rp.positions(m["ids"], m["fx"], m["fz"], m["tx"], m["tz"], m["t0"], m["t1"], m["t_snap"],
                                  m["want"], sub=sub, speed=speed)
        # the waypoints of the record each member will get: route position in a requested tile
        want = m["want"]
        on = np.flatnonzero(code == 0)
        mtx = np.floor(x[on] / TILE_M).astype(np.int64).tolist()
        mtz = np.floor(z[on] / TILE_M).astype(np.int64).tolist()
        rows, tl, res = [], [], []
        ids, fx, fz, tx, tz, t0, t1 = (np.asarray(m[k]).tolist() for k in ("ids", "fx", "fz", "tx", "tz", "t0",
                                                                              "t1"))
        subl = None if sub is None else np.asarray(sub).tolist()
        spl = None if speed is None else np.asarray(speed, np.float64).tolist()
        ts = float(m["t_snap"])
        for r, p, q in zip(on.tolist(), mtx, mtz):
            if (p, q) not in want:
                continue
            rows.append(r)
            tl.append((p, q))
            res.append(rp._one((p, q), int(ids[r]), float(fx[r]), float(fz[r]), float(tx[r]), float(tz[r]),
                               float(t0[r]), float(t1[r]), ts, None if subl is None else subl[r],
                               1.0 if spl is None else spl[r]))
        return {"x": x, "z": z, "code": code, "rows": np.array(rows, np.int64),
                "tiles": np.array(tl, np.int64).reshape(-1, 2), "wp": _pack_wps(res)}

    def waypoints(self, m):
        rp = self.rp
        res = []
        for tile, a in m["reqs"]:
            res += rp.waypoints(tile, a["ids"], a["fx"], a["fz"], a["tx"], a["tz"], a["t0"], a["t1"], m["t_snap"],
                                sub=a.get("sub"), speed=a.get("speed"))
        return {"wp": _pack_wps(res)}

    def subway_pairs(self, m):
        if m.get("travel") is not None:
            self.travel = m["travel"]
        return {"out": self.rp.subway_pairs(self.travel, m["fx"], m["fz"], m["tx"], m["tz"], m["speed"])}

    def reserve(self, m):
        self.rp.reserve(m["n_tiles"], m["agents"])
        return {}

    def stats(self, m):
        return {"stats": dict(self.rp.stats), "cells": len(self.rp.cell_cache), "trips": len(self.rp.trip_cache),
                "legs": len(self.rp.leg_cache)}


def _worker_main():
    fin, fout = sys.stdin.buffer, sys.stdout.buffer
    sys.stdout = sys.stderr                     # nothing but replies on the pipe
    kw = _recv(fin)
    try:
        w = _Worker(kw)
        _send(fout, {"ok": True})
    except Exception as e:  # report and exit
        _send(fout, {"error": f"{type(e).__name__}: {e}"})
        return
    while True:
        try:
            m = _recv(fin)
        except EOFError:
            return
        try:
            t = time.perf_counter()
            out = getattr(w, m["op"])(m)
            out["dt"] = time.perf_counter() - t
        except Exception as e:  # keep serving: the caller raises
            out = {"error": f"{type(e).__name__}: {e}"}
        _send(fout, out)
        # the caches hold millions of long lived objects without cycles: keep them out of the cyclic collector
        # (freed by reference counting on eviction), otherwise its full passes cost seconds per round
        gc.freeze()


# ------------------------------------------------------------------------------------------------- main side
class PathPool:
    """roadpath.RoadPaths interface (positions, waypoints, subway_pairs, reserve) on n worker processes. kw: the
    RoadPaths arguments (path, repo, window, max_wp, tol_m, cost, oneway). Same results as one RoadPaths
    (tests/test_path_pool.py). close() (or the end of the process) stops the workers."""

    def __init__(self, n: int = 4, **kw):
        self.n = max(1, int(n))
        self.kw = {k: (str(v) if isinstance(v, Path) else v) for k, v in kw.items()}
        env = dict(os.environ, OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1",
                   MKL_NUM_THREADS="1")
        here = Path(__file__).resolve()
        self.procs = [subprocess.Popen([sys.executable, str(here)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                       env=env, cwd=str(here.parents[1])) for _ in range(self.n)]
        for p in self.procs:
            _send(p.stdin, self.kw)
        for p in self.procs:
            r = _recv(p.stdout)
            if "error" in r:
                self.close()
                raise RuntimeError("path worker: " + r["error"])
        self._travel_sent = None
        self._reserved = None
        self._pre = None             # prefetched waypoints of the last positions() call
        self.last = {}               # timing of the last positions() call: round trip and per worker compute (s)
        self.stats = {"prefetched": 0, "prefetch_hits": 0, "prefetch_misses": 0}

    # ---------------------------------------------------------------- transport
    def _call(self, msgs):
        """Send msgs[i] to worker i (None: skip), then collect the replies in worker order."""
        for p, m in zip(self.procs, msgs):
            if m is not None:
                _send(p.stdin, m)
        out = [_recv(p.stdout) if m is not None else None for p, m in zip(self.procs, msgs)]
        for r in out:                    # every reply read first, so the pipes stay in step after an error
            if r is not None and "error" in r:
                raise RuntimeError("path worker: " + r["error"])
        return out

    def _split(self, ids):
        """Row indices per worker (agent id mod n), each in increasing row order."""
        w = np.asarray(ids).astype(np.int64) % self.n
        o = np.argsort(w, kind="stable")
        cut = np.searchsorted(w[o], np.arange(self.n + 1))
        return [o[cut[k]:cut[k + 1]] for k in range(self.n)]

    def close(self):
        for p in getattr(self, "procs", []):
            try:
                p.stdin.close()
            except OSError:
                pass
        for p in getattr(self, "procs", []):
            try:
                p.wait(10)
            except subprocess.TimeoutExpired:
                p.kill()
                p.wait(5)
        self.procs = []

    def __del__(self):
        try:
            self.close()
        except Exception:
            pass

    def worker_pids(self) -> list[int]:
        return [p.pid for p in self.procs]

    # ---------------------------------------------------------------- RoadPaths interface
    def reserve(self, n_tiles: int, agents: int = 1_000_000):
        """RoadPaths.reserve in every worker; a worker holds the trips of 1 / n of the agents, so its trip and
        coarse route caps are sized for agents / n (the same total as one RoadPaths)."""
        key = (int(n_tiles), int(agents))
        if key != self._reserved:
            self._call([{"op": "reserve", "n_tiles": key[0], "agents": max(1, key[1] // self.n)}] * self.n)
            self._reserved = key

    def worker_stats(self) -> list[dict]:
        return self._call([{"op": "stats"}] * self.n)

    def subway_pairs(self, travel, fx, fz, tx, tz, speed) -> np.ndarray:
        fx, fz, tx, tz, speed = (np.asarray(v, np.float64) for v in (fx, fz, tx, tz, speed))
        n = fx.shape[0]
        if travel is None or n == 0:
            return np.full((n, 2), -1, np.int64)
        send = None
        if self._travel_sent is not travel:          # once per table: host arrays only (no backend copies)
            from nationsim.travel import TravelTable
            send = object.__new__(TravelTable)
            send.__dict__.update({k: v for k, v in travel.__dict__.items() if k != "_dev"}, _dev={})
            self._travel_sent = travel
        cut = np.linspace(0, n, self.n + 1).astype(np.int64)
        msgs = [{"op": "subway_pairs", "travel": send, "fx": fx[a:b], "fz": fz[a:b], "tx": tx[a:b], "tz": tz[a:b],
                 "speed": speed[a:b]} for a, b in zip(cut[:-1], cut[1:])]
        return np.concatenate([r["out"] for r in self._call(msgs)])

    def positions(self, ids, fx, fz, tx, tz, t0, t1, t_snap, want, sub=None, speed=None):
        n = len(ids)
        x, z, code = np.zeros(n), np.zeros(n), np.ones(n, np.int8)
        cols = {k: np.asarray(v) for k, v in (("ids", ids), ("fx", fx), ("fz", fz), ("tx", tx), ("tz", tz),
                                               ("t0", t0), ("t1", t1))}
        if sub is not None:
            cols["sub"] = np.asarray(sub)
        if speed is not None:
            cols["speed"] = np.asarray(speed, np.float64)
        parts = self._split(cols["ids"])
        want = set(want)
        msgs = [{"op": "positions", "t_snap": float(t_snap), "want": want, "sub": None, "speed": None,
                 **{k: v[r] for k, v in cols.items()}} for r in parts]
        t = time.perf_counter()
        reps = self._call(msgs)
        self.last = {"call_s": time.perf_counter() - t, "worker_s": [round(r["dt"], 3) for r in reps]}
        # prefetched waypoints: per tile {agent id: index}, checked against the request in waypoints()
        rows_all, tiles_all, packs = [], [], []
        for r, rep in zip(parts, reps):
            x[r], z[r], code[r] = rep["x"], rep["z"], rep["code"]
            rows_all.append(r[rep["rows"]])
            tiles_all.append(rep["tiles"])
            packs.append(rep["wp"])
        # rows without a route (code 1) get no waypoints in any tile (RoadPaths._one: the same conditions)
        none = np.flatnonzero(code == 1)
        packs.append((np.full(none.shape[0], -1, np.int64), np.zeros(none.shape[0], np.int8), np.zeros((0, 2)),
                      np.zeros(0), np.zeros(0, bool)))
        rows = np.concatenate(rows_all + [none])
        nk = rows.shape[0] - none.shape[0]
        tl = np.concatenate(tiles_all) if tiles_all else np.zeros((0, 2), np.int64)
        pk = _Packed(*(np.concatenate([p[i] for p in packs]) for i in range(5)))
        # lookup keys sorted by (tile code, agent id); code -1: rows without a route (valid in every tile)
        aid = cols["ids"][rows].astype(np.int64)
        tc = np.concatenate([_tcode(tl[:, 0], tl[:, 1]), np.full(none.shape[0], -1, np.int64)])
        o = np.lexsort((aid, tc))
        pre = (tc[o], aid[o], o)
        self.stats["prefetched"] += nk
        self._pre = (float(t_snap), pre, pk, {k: v[rows] for k, v in cols.items()})
        return x, z, code

    def waypoints(self, tile, ids, fx, fz, tx, tz, t0, t1, t_snap, sub=None, speed=None):
        k = len(ids)
        out = [None] * k
        if k == 0:
            return out
        req = {"ids": np.asarray(ids), "fx": np.asarray(fx), "fz": np.asarray(fz), "tx": np.asarray(tx),
               "tz": np.asarray(tz), "t0": np.asarray(t0), "t1": np.asarray(t1)}
        if sub is not None:
            req["sub"] = np.asarray(sub)
        if speed is not None:
            req["speed"] = np.asarray(speed, np.float64)
        tile = (int(tile[0]), int(tile[1]))
        if self._pre is not None and self._pre[0] == float(t_snap) and set(self._pre[3]) == set(req):
            q = req["ids"].astype(np.int64)
            g = np.full(k, -1, np.int64)
            tcs, ais, order = self._pre[1]
            for c in (-1, int(_tcode(np.int64(tile[0]), np.int64(tile[1])))):
                lo, hi = np.searchsorted(tcs, c, "left"), np.searchsorted(tcs, c, "right")
                if hi > lo:
                    seg = ais[lo:hi]
                    j = np.minimum(np.searchsorted(seg, q), seg.shape[0] - 1)
                    f = seg[j] == q
                    g[f] = order[lo + j[f]]
            ok = g >= 0
            gi = np.maximum(g, 0)
            for c, v in req.items():
                pv = self._pre[3][c][gi]
                eq = (pv == v) | ((pv != pv) & (v != v)) if v.dtype.kind == "f" else pv == v
                ok &= eq.reshape(k, -1).all(1)
            pk = self._pre[2]
            gl = g.tolist()
            for i in np.flatnonzero(ok).tolist():
                out[i] = pk.get(gl[i])
            miss = np.flatnonzero(~ok).tolist()
        else:
            miss = list(range(k))
        self.stats["prefetch_hits"] += k - len(miss)
        if miss:
            self.stats["prefetch_misses"] += len(miss)
            mi = np.array(miss, np.int64)
            sel = {c: v[mi] for c, v in req.items()}
            parts = self._split(sel["ids"])
            msgs = [{"op": "waypoints", "t_snap": float(t_snap),
                     "reqs": [(tile, {c: v[r] for c, v in sel.items()})]} if r.shape[0] else None for r in parts]
            for r, rep in zip(parts, self._call(msgs)):
                if rep is None:
                    continue
                pk = _Packed(*rep["wp"])
                for j, row in enumerate(r.tolist()):
                    out[miss[row]] = pk.get(j)
        return out


if __name__ == "__main__":
    import signal
    signal.signal(signal.SIGINT, signal.SIG_IGN)   # the parent decides; the worker exits when its pipe closes
    sys.modules["torch"] = None                 # route work needs numpy only: keep worker processes small
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    _worker_main()
