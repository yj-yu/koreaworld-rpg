"""Positions along roads for tile records (optional path block, tiles.py header flag bit4). numpy only.

The engine keeps straight line segments (durations may come from the road table, travel.py); nothing here runs at
tick time. When a tile is encoded with paths, every transit record of the tile gets a short waypoint list so that the
client walks the agent along streets instead of through blocks and rivers. Two levels, both computed on demand and
cached, so only trips that somebody watches cost anything:

1. Coarse route (whole trip): A* on the baked node graph (data/roadpath_korea.npz, build_travel.py --paths-only: one
   node per road component of every 1 km cell, 279k nodes, edges = road segments that cross a cell border, with the
   midpoint of the crossing segment). Cost = length through the crossing midpoints (shortest, not fastest: the
   fastest route detours over urban expressways, 3.5 km median off the straight line at 8:00 against 0.5 km, and
   the tile of an agent still comes from its straight line position); weighted A* (heuristic x 1.25, routes 0.1
   percent longer on average, 5 times fewer expansions). Cached per (origin node, destination node). The trip becomes
   the polyline origin, crossing midpoints, destination; trip time is spread over it by straight length (fractions
   F), which depends only on the trip, so every snapshot and every tile places the agent at the same point at the
   same time.
2. Street route (near the tile only): each leg of the polyline lies in one 1 km cell; for the legs inside the
   window (the tile and WINDOW cells around it) the leg is routed by A* on the road vertices of that cell plus
   MARGIN_M (read from the repo's road chunks: public/chunks for Seoul, public/korea/r_*.bin elsewhere,
   public/data/tunnel-roads.json; joined like roadgraph.build_graph), then simplified (Douglas Peucker, TOL_M).
   Cached per trip and leg; a leg between two crossing midpoints is also shared by every trip that uses it. Legs
   outside the window are not routed (the client does not draw them from this tile).

The record's waypoints are the rest of the trip from the agent's position at the snapshot until the trip leaves the
window, at most MAX_WP (the points next to the agent are kept). Positions between waypoints are straight; after the
last waypoint the agent goes straight to the record's destination ('to'). Limits: every trip uses the road graph
(subway trips too, no underground); one way streets and turns are ignored; the tile an agent is listed in still
comes from the straight line position (the engine), so its road position can lie outside the tile (median 0.5 km
for 8:00 commutes in central Seoul); a leg whose ends have no connected road vertices within CAND_M stays straight.
"""
from __future__ import annotations

import heapq
import json
import math
import struct
import zlib
from array import array
from collections import OrderedDict
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parent / "data"
DEFAULT_PATH = DATA / "roadpath_korea.npz"
REPO = Path(__file__).resolve().parents[2]
VERSION = 1

GX0, GZ0, NX, NZ = -230, -130, 680, 640
CELL = 1000.0
CHUNK = 500
MARGIN_M = 300.0        # a cell graph holds the roads of the cell and this margin (short trips fit in one graph)
WINDOW = 1              # street routes for legs in cells within this Chebyshev distance of the encoded tile
TOL_M = 3.0             # waypoint simplification tolerance (meters)
MAX_WP = 24             # waypoints per record (more: the rest of the trip is cut)
SNAP_M = 5.0            # dangling ends joined to another road within this distance (as roadgraph.SNAP_M)
SPLIT_M = 40.0          # road segments longer than this get intermediate vertices in a cell graph
CAND, CAND_M = 24, 400.0  # leg ends: nearest vertices considered (and their maximum distance) to find a connected pair
# cell graph speeds (m/s) per road class, urban column of roadgraph.SPEED_KMH: only relative costs matter in a cell
SPEED = tuple(v / 3.6 for v in (50.0, 24.0, 22.0, 20.0, 15.0, 10.0, 80.0))
H_SPEED = 24.0 / 3.6    # A* heuristic speed in a cell (weighted: faster roads than daero are rare in a cell)
H_COARSE = 25.0         # coarse A* heuristic speed (m/s): about the expressway speed, admissible for almost all
SKRR_MAGIC = 0x52524B53
SEOU_MAGIC = 0x554F4553


class _LRU(OrderedDict):
    def __init__(self, cap):
        super().__init__()
        self.cap = cap

    def get_(self, k):
        v = self.get(k)
        if v is not None:
            self.move_to_end(k)
        return v

    def put(self, k, v):
        self[k] = v
        if len(self) > self.cap:
            self.popitem(last=False)
        return v


# ----------------------------------------------------------------------------------------- road chunks
class RoadSource:
    """Road polylines per 500 m chunk from the repo files (read on demand, cached). Returns lists of
    (class, points int64 decimeters [k, 2], source 0 national / 1 Seoul / 2 tunnel)."""

    def __init__(self, repo: Path = REPO):
        self.repo = Path(repo)
        self.rtiles = _LRU(6)
        self.chunks = _LRU(1024)
        self._tunnels = None

    def _national(self, tx, tz):
        gx, gz = tx // 32, tz // 32
        raw = self.rtiles.get_((gx, gz))
        if raw is None:
            f = self.repo / f"public/korea/r_{gx}_{gz}.bin"
            raw = zlib.decompress(f.read_bytes(), -15) if f.exists() else b""
            if raw and struct.unpack_from("<I", raw, 0)[0] != SKRR_MAGIC:
                raw = b""
            self.rtiles.put((gx, gz), raw)
        if not raw:
            return []
        sl = (tz - gz * 32) * 32 + (tx - gx * 32)
        o, e = struct.unpack_from("<II", raw, 4 + 4 * sl)
        if o == e:
            return []
        org = np.array([(tx * CHUNK + 250) * 10, (tz * CHUNK + 250) * 10], np.int64)
        n = struct.unpack_from("<H", raw, o)[0]
        o += 2
        out = []
        for _ in range(n):
            c, _f, _w, k = struct.unpack_from("<BBHH", raw, o)
            o += 6
            p = np.frombuffer(raw, "<i2", k * 2, o).reshape(-1, 2).astype(np.int64) + org
            o += k * 4
            out.append((6 if c == 0 else min(c, 4), p, 0))
        return out

    def _seoul(self, tx, tz):
        f = self.repo / f"public/chunks/c_{tx}_{tz}.bin"
        if not f.exists():
            return None
        raw = f.read_bytes()
        magic, _ver, _tx, _tz, bc, rc = struct.unpack_from("<IHhhHH", raw, 0)
        if magic != SEOU_MAGIC:
            return None
        o = 20
        for _ in range(bc):
            k = struct.unpack_from("<H", raw, o + 4)[0]
            o += 6 + 4 * k
        org = np.array([(tx * CHUNK + 250) * 10, (tz * CHUNK + 250) * 10], np.int64)
        out = []
        for _ in range(rc):
            c, _f, _w, k = struct.unpack_from("<BBHH", raw, o)
            o += 6
            if c <= 5:
                out.append((c, np.frombuffer(raw, "<i2", k * 2, o).reshape(-1, 2).astype(np.int64) + org, 1))
            o += 4 * k
        return out

    def tunnels(self):
        if self._tunnels is None:
            f = self.repo / "public/data/tunnel-roads.json"
            rows = json.loads(f.read_text("utf8")) if f.exists() else []
            self._tunnels = [(min(int(r[0]), 5), np.round(np.array(r[2:], np.float64).reshape(-1, 2) * 10)
                              .astype(np.int64)) for r in rows]
        return self._tunnels

    def chunk(self, tx, tz):
        v = self.chunks.get_((tx, tz))
        if v is None:
            s = self._seoul(tx, tz)
            v = self.chunks.put((tx, tz), s if s is not None else self._national(tx, tz))
        return v

    def box(self, x0, z0, x1, z1):
        """Roads of every chunk touching the box (meters), plus tunnels crossing it."""
        out = []
        for cz in range(int(math.floor(z0 / CHUNK)), int(math.floor(z1 / CHUNK)) + 1):
            for cx in range(int(math.floor(x0 / CHUNK)), int(math.floor(x1 / CHUNK)) + 1):
                out += self.chunk(cx, cz)
        for c, p in self.tunnels():
            if (p[:, 0].max() >= x0 * 10 and p[:, 0].min() <= x1 * 10 and p[:, 1].max() >= z0 * 10
                    and p[:, 1].min() <= z1 * 10):
                out.append((c, p, 2))
        return out


def _components(n, u, v):
    """Connected component label (smallest vertex id) per vertex: hooking plus pointer jumping, numpy only."""
    lab = np.arange(n)
    if u.shape[0] == 0:
        return lab
    while True:
        lu, lv = lab[u], lab[v]
        m = np.minimum(lu, lv)
        new = lab.copy()
        np.minimum.at(new, lu, m)
        np.minimum.at(new, lv, m)
        while True:
            nn = new[new]
            if (nn == new).all():
                break
            new = nn
        if (new == lab).all():
            return lab
        lab = new


def _nearest(P, src_idx, dst_idx, tol_dm):
    """Pairs (src, dst, dist dm) of the nearest dst vertex within tol for each src vertex (brute force, small)."""
    if src_idx.shape[0] == 0 or dst_idx.shape[0] == 0:
        return np.zeros(0, np.int64), np.zeros(0, np.int64), np.zeros(0)
    out_s, out_d, out_l = [], [], []
    D = P[dst_idx].astype(np.float64)
    for a in range(0, src_idx.shape[0], 512):
        s = src_idx[a:a + 512]
        S = P[s].astype(np.float64)
        d2 = (S[:, None, 0] - D[None, :, 0]) ** 2 + (S[:, None, 1] - D[None, :, 1]) ** 2
        j = np.argmin(d2, 1)
        dd = np.sqrt(d2[np.arange(s.shape[0]), j])
        ok = dd <= tol_dm
        out_s.append(s[ok])
        out_d.append(dst_idx[j[ok]])
        out_l.append(dd[ok])
    return np.concatenate(out_s), np.concatenate(out_d), np.concatenate(out_l)


class CellGraph:
    """Road vertex graph of one 1 km cell plus MARGIN_M (joined like roadgraph.build_graph: shared vertices,
    dangling ends snapped within 5 m, Seoul / national border 80 m, tunnels 30 m, expressway access 30 m + 1 km)."""

    def __init__(self, src: RoadSource, cx: int, cz: int):
        from . import roadgraph as RG
        self.cx, self.cz = cx, cz
        x0, z0 = cx * CELL - MARGIN_M, cz * CELL - MARGIN_M
        x1, z1 = (cx + 1) * CELL + MARGIN_M, (cz + 1) * CELL + MARGIN_M
        roads = src.box(x0, z0, x1, z1)
        self.n = 0
        if not roads:
            self.xy = np.zeros((0, 2))
            return
        sources = []
        for s in (0, 1, 2):
            rs = [(c, p) for c, p, k in roads if k == s and p.shape[0] >= 2]
            if not rs:
                sources.append((np.zeros((0, 2), np.int64), np.zeros(0, np.int64), np.zeros(0, np.int8)))
                continue
            pts = np.concatenate([p for _, p in rs])
            rid = np.repeat(np.arange(len(rs)), [p.shape[0] for _, p in rs])
            sources.append((pts, rid, np.array([c for c, _ in rs], np.int8)))
        P, u, v, cls, sseg = RG._segments(sources)
        ib = (P[:, 0] >= x0 * 10) & (P[:, 0] <= x1 * 10) & (P[:, 1] >= z0 * 10) & (P[:, 1] <= z1 * 10)
        keep = ib[u] | ib[v]
        u, v, cls, sseg = u[keep], v[keep], cls[keep], sseg[keep]
        used = np.zeros(P.shape[0], bool)
        used[u] = used[v] = True
        remap = np.full(P.shape[0], -1, np.int64)
        remap[used] = np.arange(int(used.sum()))
        P, u, v = P[used], remap[u], remap[v]
        nV = P.shape[0]
        if nV == 0:
            self.xy = np.zeros((0, 2))
            return
        vsrc = np.full(nV, 3, np.int8)
        np.minimum.at(vsrc, u, sseg)
        np.minimum.at(vsrc, v, sseg)
        deg = np.bincount(u, minlength=nV) + np.bincount(v, minlength=nV)
        dang = np.nonzero(deg == 1)[0]
        L = RG._seglen(P, u, v)
        eu, ev, el, ec = [u], [v], [L], [cls]
        if u.shape[0]:
            cu, cv, cl, cc = RG._snap_to_segments(P, u, v, cls, vsrc, dang[vsrc[dang] < 2], SNAP_M)
            eu += [cu]; ev += [cv]; el += [cl]; ec += [cc]  # noqa: E702
        links = []
        for a, b, tol in ((0, 1, RG.BORDER_M), (1, 0, RG.BORDER_M), (2, 1, RG.TUNNEL_SNAP_M)):
            links.append(_nearest(P, dang[vsrc[dang] == a], np.nonzero(vsrc == b)[0], tol * 10.0))
        exv = np.zeros(nV, bool)
        otv = np.zeros(nV, bool)
        m6 = (sseg == 0) & (cls == 6)
        exv[u[m6]] = exv[v[m6]] = True
        m0 = (sseg == 0) & (cls != 6)
        otv[u[m0]] = otv[v[m0]] = True
        ia, ib_, il = _nearest(P, np.nonzero(exv & ~otv)[0], np.nonzero(otv)[0], RG.IC_M * 10.0)
        links.append((ia, ib_, il + RG.IC_EXTRA_M * 10.0))
        for a, b, d in links:
            eu.append(a); ev.append(b); el.append(d * 0.1); ec.append(np.full(a.shape[0], 4, np.int8))  # noqa: E702
        u, v, L, cls = (np.concatenate(x) for x in (eu, ev, el, ec))
        xy = P.astype(np.float64) * 0.1
        # split road segments longer than SPLIT_M (bridges, simplified national lines) so that every point of a road
        # is near a vertex; link edges (penalised expressway access) stay whole
        k = np.where(np.arange(u.shape[0]) < eu[0].shape[0], np.ceil(L / SPLIT_M), 1).astype(np.int64)
        k = np.maximum(k, 1)
        lg = np.nonzero(k > 1)[0]
        if lg.shape[0]:
            kk = k[lg]
            tot = int(kk.sum())
            seg = np.repeat(lg, kk)
            j = np.arange(tot) - np.repeat(np.cumsum(kk) - kk, kk)             # piece index 0 .. k - 1
            nnew = int((kk - 1).sum())
            inner = j > 0
            newid = np.full(tot, -1, np.int64)
            newid[inner] = nV + np.arange(nnew)
            t = j[inner] / k[seg[inner]]
            newxy = xy[u[seg[inner]]] + (xy[v[seg[inner]]] - xy[u[seg[inner]]]) * t[:, None]
            a_ = np.where(inner, newid, u[seg])                                 # piece start
            nxt = np.append(newid[1:], -1)
            last = j == kk.repeat(kk) - 1
            b_ = np.where(last, v[seg], nxt)                                    # piece end
            keep = k == 1
            u = np.concatenate([u[keep], a_])
            v = np.concatenate([v[keep], b_])
            L = np.concatenate([L[keep], L[seg] / k[seg]])
            cls = np.concatenate([cls[keep], cls[seg]])
            xy = np.concatenate([xy, newxy])
            nV = xy.shape[0]
        sp = np.array(SPEED)[cls.astype(np.int64)]
        w = L / sp
        a = np.concatenate([u, v])
        b = np.concatenate([v, u])
        ww = np.concatenate([w, w])
        o = np.lexsort((b, a))
        a, b, ww = a[o], b[o], ww[o]
        start = np.searchsorted(a, np.arange(nV + 1))
        self.xy = xy
        self.n = nV
        self.comp = _components(nV, u, v)
        self.start = array('l', start.tolist())
        self.nbr = array('l', b.tolist())
        self.w = array('d', ww.tolist())
        self.xl = array('d', self.xy[:, 0].tolist())
        self.zl = array('d', self.xy[:, 1].tolist())
        self.routes = _LRU(4096)

    def ends(self, a, b):
        """Vertices for the leg a -> b: among the CAND nearest vertices of each end (within CAND_M), the pair in one
        connected component with the smallest summed distance; (-1, -1) if there is none."""
        if self.n == 0:
            return -1, -1
        xy = self.xy
        da = np.hypot(xy[:, 0] - a[0], xy[:, 1] - a[1])
        db = np.hypot(xy[:, 0] - b[0], xy[:, 1] - b[1])
        K = min(CAND, self.n)
        ia = np.argpartition(da, K - 1)[:K] if K < self.n else np.arange(self.n)
        ib = np.argpartition(db, K - 1)[:K] if K < self.n else np.arange(self.n)
        ia, ib = ia[da[ia] <= CAND_M], ib[db[ib] <= CAND_M]
        if not ia.shape[0] or not ib.shape[0]:
            return -1, -1
        cost = da[ia][:, None] + db[ib][None, :]
        cost = np.where(self.comp[ia][:, None] == self.comp[ib][None, :], cost, np.inf)
        i = int(np.argmin(cost))
        if not np.isfinite(cost.flat[i]):
            return -1, -1
        return int(ia[i // ib.shape[0]]), int(ib[i % ib.shape[0]])

    def route(self, s, t):
        """Vertex list s .. t (weighted A*), or None if t is not reachable in the cell graph."""
        if s == t:
            return [s]
        key = (s, t)
        r = self.routes.get_(key)
        if r is not None:
            return r or None
        st, nb, w, xl, zl = self.start, self.nbr, self.w, self.xl, self.zl
        tx, tz = xl[t], zl[t]
        inv = 1.0 / H_SPEED
        g = {s: 0.0}
        par = {s: -1}
        heap = [(math.hypot(xl[s] - tx, zl[s] - tz) * inv, s)]
        done = set()
        found = False
        while heap:
            _, a = heapq.heappop(heap)
            if a in done:
                continue
            if a == t:
                found = True
                break
            done.add(a)
            ga = g[a]
            for k in range(st[a], st[a + 1]):
                b = nb[k]
                nd = ga + w[k]
                if nd < g.get(b, 1e30):
                    g[b] = nd
                    par[b] = a
                    heapq.heappush(heap, (nd + math.hypot(xl[b] - tx, zl[b] - tz) * inv, b))
        if not found:
            self.routes.put(key, [])
            return None
        out = [t]
        while out[-1] != s:
            out.append(par[out[-1]])
        out.reverse()
        return self.routes.put(key, out)


# ----------------------------------------------------------------------------------------- node graph + paths
def _thin(pts, tol):
    """Cheap vectorised pre pass before _dp: indices of the points kept after dropping every other interior point
    that lies within tol of the chord of its neighbours (odd positions, then even). Keeps first and last."""
    keep = np.arange(pts.shape[0])
    for par in (1, 0):
        q = pts[keep]
        n = q.shape[0]
        if n < 3:
            break
        a, m, b = q[:-2], q[1:-1], q[2:]
        ab = b - a
        L = np.maximum(np.hypot(ab[:, 0], ab[:, 1]), 1e-9)
        d = np.abs(ab[:, 0] * (m[:, 1] - a[:, 1]) - ab[:, 1] * (m[:, 0] - a[:, 0])) / L
        drop = np.zeros(n, bool)
        drop[1:-1] = (d <= tol) & (np.arange(1, n - 1) % 2 == par)
        keep = keep[~drop]
    return keep


def _dp(pts, tol):
    """Douglas Peucker keep mask (first and last kept)."""
    n = pts.shape[0]
    keep = np.zeros(n, bool)
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        a, b = pts[i], pts[j]
        ab = b - a
        L2 = float(ab @ ab)
        seg = pts[i + 1:j] - a
        if L2 < 1e-12:
            d = np.hypot(seg[:, 0], seg[:, 1])
        else:
            t = np.clip(seg @ ab / L2, 0.0, 1.0)
            d = np.hypot(seg[:, 0] - t * ab[0], seg[:, 1] - t * ab[1])
        k = int(np.argmax(d))
        if d[k] > tol:
            m = i + 1 + k
            keep[m] = True
            stack += [(i, m), (m, j)]
    return keep


class RoadPaths:
    """Waypoints for transit records (tiles.encode_records(paths=...)). window: street routes for legs within this
    many cells of the encoded tile; max_wp: waypoints per record; tol_m: simplification; cost: coarse route "length"
    (default) or "time". Use from one thread (the engine thread of server.py); caches are bounded LRU dicts."""

    def __init__(self, path: Path | str = DEFAULT_PATH, repo: Path | str = REPO, window: int = WINDOW,
                 max_wp: int = MAX_WP, tol_m: float = TOL_M, cost: str = "length"):
        d = np.load(Path(path))
        meta = json.loads(bytes(d["meta"]).decode("utf8"))
        if meta.get("version") != VERSION:
            raise ValueError(f"road path graph version {meta.get('version')} != {VERSION}")
        self.meta = meta
        self.window, self.max_wp, self.tol = int(window), int(max_wp), float(tol_m)
        cells = d["cells"].astype(np.int64)
        cn = d["cell_n"].astype(np.int64)
        self.cells = cells
        self.cell_start = np.concatenate([[0], np.cumsum(cn)])
        ncell = np.repeat(cells, cn)
        self.node_x = (ncell % NX + GX0) * CELL + d["node_ox"].astype(np.float64) * 4.0
        self.node_z = (ncell // NX + GZ0) * CELL + d["node_oz"].astype(np.float64) * 4.0
        self.node_cx = (ncell % NX + GX0).astype(np.int64)
        self.node_cz = (ncell // NX + GZ0).astype(np.int64)
        self.node_len = np.exp2(d["node_len"].astype(np.float64) / meta["len_q"]) - 1.0
        ei = d["ei"].astype(np.int64)
        ej = ei + d["ejd"].astype(np.int64)
        es = np.exp2(d["es"].astype(np.float64) / meta["sec_q"]) - 1.0
        self.mid_x = (self.node_cx[ei] * CELL + d["mx"].astype(np.float64))
        self.mid_z = (self.node_cz[ei] * CELL + d["mz"].astype(np.float64))
        n = self.node_x.shape[0]
        a = np.concatenate([ei, ej])
        b = np.concatenate([ej, ei])
        e = np.concatenate([np.arange(ei.shape[0]), np.arange(ei.shape[0])])
        o = np.lexsort((b, a))
        # compact stdlib arrays for the pure Python A* (about 6 times smaller than lists, as fast to index)
        self._st = array('l', np.searchsorted(a[o], np.arange(n + 1)).tolist())
        self._nb = array('l', b[o].tolist())
        elen = (np.hypot(self.node_x[ei] - self.mid_x, self.node_z[ei] - self.mid_z)
                + np.hypot(self.node_x[ej] - self.mid_x, self.node_z[ej] - self.mid_z))
        if cost not in ("length", "time"):
            raise ValueError(f"unknown coarse cost {cost!r}")
        self.cost = cost
        if cost == "time":                       # fastest route (baked edge seconds), for comparison
            w, self._hinv = es, 1.0 / H_COARSE
        else:                                    # weighted A*: 5 times fewer expansions, routes 0.1 percent longer
            w, self._hinv = elen, 1.25
        self._w = array('d', np.concatenate([w, w])[o].tolist())
        self._e = array('l', e[o].tolist())
        self._nx = array('d', self.node_x.tolist())
        self._nz = array('d', self.node_z.tolist())
        self.src = RoadSource(Path(repo))
        # cache caps (measured sizes): cell graph about 0.5 MB in central Seoul, trip about 3 KB, coarse route
        # about 0.8 KB, shared leg about 1 KB
        self.coarse_cache = _LRU(50_000)
        self.cell_cache = _LRU(128)
        self.trip_cache = _LRU(30_000)
        self.leg_cache = _LRU(50_000)
        self.stats = {"coarse": 0, "coarse_expanded": 0, "cells": 0, "trips": 0}

    @classmethod
    def load(cls, path: Path | str = DEFAULT_PATH, **kw) -> "RoadPaths | None":
        return cls(path, **kw) if Path(path).exists() else None

    # ---------------------------------------------------------------- nodes
    def node_of(self, x: float, z: float) -> int:
        """Node of a position: among the nodes of its 1 km cell with at least a tenth of the cell's largest road
        length, the nearest centroid; cells without roads take the nearest node in the 7 x 7 cells around."""
        cx, cz = math.floor(x / CELL), math.floor(z / CELL)
        for r in range(0, 4):
            best, bd = -1, 1e30
            for dz in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    if max(abs(dx), abs(dz)) != r:
                        continue
                    tx, tz = cx + dx - GX0, cz + dz - GZ0
                    if not (0 <= tx < NX and 0 <= tz < NZ):
                        continue
                    c = tz * NX + tx
                    i = int(np.searchsorted(self.cells, c))
                    if i >= self.cells.shape[0] or self.cells[i] != c:
                        continue
                    s, e = int(self.cell_start[i]), int(self.cell_start[i + 1])
                    lmax = float(self.node_len[s:e].max())
                    for k in range(s, e):
                        if self.node_len[k] < 0.1 * lmax:
                            continue
                        dd = (self.node_x[k] - x) ** 2 + (self.node_z[k] - z) ** 2
                        if dd < bd:
                            best, bd = k, dd
            if best >= 0:
                return best
        return -1

    def coarse(self, o: int, d: int):
        """Node list and edge list of the route o .. d (A*, cached), or None if not connected."""
        key = (o, d)
        r = self.coarse_cache.get_(key)
        if r is not None:
            return r or None
        self.stats["coarse"] += 1
        st, nb, w, ed, xl, zl = self._st, self._nb, self._w, self._e, self._nx, self._nz
        tx, tz = xl[d], zl[d]
        inv = self._hinv
        g = {o: 0.0}
        par = {o: (-1, -1)}
        heap = [(math.hypot(xl[o] - tx, zl[o] - tz) * inv, o)]
        done = set()
        found = o == d
        while heap and not found:
            _, a = heapq.heappop(heap)
            if a in done:
                continue
            if a == d:
                found = True
                break
            done.add(a)
            ga = g[a]
            for k in range(st[a], st[a + 1]):
                b = nb[k]
                nd = ga + w[k]
                if nd < g.get(b, 1e30):
                    g[b] = nd
                    par[b] = (a, ed[k])
                    heapq.heappush(heap, (nd + math.hypot(xl[b] - tx, zl[b] - tz) * inv, b))
        self.stats["coarse_expanded"] += len(done)
        if not found:
            self.coarse_cache.put(key, ())
            return None
        nodes, edges = [d], []
        while nodes[-1] != o:
            p, e = par[nodes[-1]]
            nodes.append(p)
            edges.append(e)
        nodes.reverse()
        edges.reverse()
        return self.coarse_cache.put(key, (array('l', nodes), array('l', edges)))

    def cell(self, cx: int, cz: int) -> CellGraph:
        g = self.cell_cache.get_((cx, cz))
        if g is None:
            self.stats["cells"] += 1
            g = self.cell_cache.put((cx, cz), CellGraph(self.src, cx, cz))
        return g

    # ---------------------------------------------------------------- trips
    def trip_polyline(self, fx, fz, tx, tz):
        """Coarse polyline of a trip: points [m, 2], fractions F [m] (straight length), cell of every leg [m - 1, 2],
        crossing edges [m - 2], or None."""
        o, d = self.node_of(fx, fz), self.node_of(tx, tz)
        if o < 0 or d < 0:
            return None
        r = self.coarse(o, d)
        if r is None:
            return None
        nodes, edges = r
        e = np.array(edges, np.int64)
        Q = np.empty((len(edges) + 2, 2))
        Q[0] = fx, fz
        Q[-1] = tx, tz
        if len(edges):
            Q[1:-1, 0] = self.mid_x[e]
            Q[1:-1, 1] = self.mid_z[e]
        seg = np.hypot(np.diff(Q[:, 0]), np.diff(Q[:, 1]))
        tot = float(seg.sum())
        if tot < 1.0:
            return None
        F = np.concatenate([[0.0], np.cumsum(seg) / tot])
        F[-1] = 1.0
        nd = np.array(nodes, np.int64)
        legs = np.stack([self.node_cx[nd], self.node_cz[nd]], 1)
        return Q, F, legs, e

    def _leg(self, cx, cz, a, b):
        """Street route of one leg a -> b inside cell (cx, cz): points [k, 2] from a to b (a and b included)."""
        g = self.cell(cx, cz)
        s, t = g.ends(a, b)
        if s < 0 or t < 0:
            return np.array([a, b], np.float64)
        r = g.route(s, t)
        if r is None:
            return np.array([a, b], np.float64)
        return np.concatenate([np.asarray(a, np.float64)[None], g.xy[r], np.asarray(b, np.float64)[None]])

    def _trip(self, aid, t0, fx, fz, tx, tz):
        """Cached trip: [coarse polyline (Q, F, legs), {leg index: street route}] or [] (no route)."""
        key = (aid, t0)
        tr = self.trip_cache.get_(key)
        if tr is None:
            self.stats["trips"] += 1
            cp = self.trip_polyline(fx, fz, tx, tz)
            tr = self.trip_cache.put(key, [cp, {}] if cp is not None else [])
        return tr

    def _leg_route(self, tr, i):
        """Street route of leg i of a cached trip, simplified (TOL_M): points [k, 2] and trip fractions [k]. Cached
        per trip and leg, so every tile and snapshot that shows this part of the trip uses the same points."""
        v = tr[1].get(i)
        if v is None:
            Q, F, legs, e = tr[0]
            mid = 0 < i < legs.shape[0] - 1      # between two crossing midpoints: shared by every trip using it
            key = (int(e[i - 1]), int(e[i])) if mid else None
            r = self.leg_cache.get_(key) if mid else None
            if r is None:
                R = self._leg(int(legs[i, 0]), int(legs[i, 1]), Q[i], Q[i + 1])
                s = np.concatenate([[0.0], np.cumsum(np.hypot(np.diff(R[:, 0]), np.diff(R[:, 1])))])
                rel = s / s[-1] if s[-1] > 0 else np.linspace(0.0, 1.0, R.shape[0])
                k = _thin(R, 0.5 * self.tol)
                R, rel = R[k], rel[k]
                keep = _dp(R, self.tol)
                r = (R[keep], rel[keep])
                if mid:
                    self.leg_cache.put(key, r)
            v = tr[1][i] = (r[0], F[i] + (F[i + 1] - F[i]) * r[1])
        return v

    def waypoints(self, tile, ids, fx, fz, tx, tz, t0, t1, t_snap):
        """Waypoint lists for trips (absolute meters and game seconds) of records in tile (tx, tz): list of None or
        (pts [n, 2] absolute meters, g [n] fractions of the record span [t_snap, t1], first point = position at the
        snapshot with g = 0)."""
        out = []
        for k in range(len(ids)):
            out.append(self._one(tile, int(ids[k]), float(fx[k]), float(fz[k]), float(tx[k]), float(tz[k]),
                                 float(t0[k]), float(t1[k]), float(t_snap)))
        return out

    def _one(self, tile, aid, fx, fz, tx, tz, t0, t1, t_snap):
        if not (t1 > t0) or t_snap >= t1:
            return None
        tr = self._trip(aid, t0, fx, fz, tx, tz)
        if not tr:
            return None
        Q, F, legs, _e = tr[0]
        fs = min(max((t_snap - t0) / (t1 - t0), 0.0), 1.0)
        nl = legs.shape[0]
        i = min(max(int(np.searchsorted(F, fs, "right")) - 1, 0), nl - 1)     # leg under the agent
        w = self.window
        pts, fr, n = [], [], 0
        while i < nl and abs(int(legs[i, 0]) - tile[0]) <= w and abs(int(legs[i, 1]) - tile[1]) <= w:
            R, f = self._leg_route(tr, i)
            pts.append(R if not pts else R[1:])
            fr.append(f if not fr else f[1:])
            n += R.shape[0]
            i += 1
            if n > self.max_wp + 1:          # enough points for this record
                break
        if not pts:
            return None                      # the agent is outside the window of this tile
        pts, fr = np.concatenate(pts), np.concatenate(fr)
        end = i == nl and fr[-1] >= 1.0 - 1e-12        # reached the destination: 'to' is implicit at g = 1
        j = int(np.searchsorted(fr, fs, "right"))      # fr[j - 1] <= fs < fr[j]
        if j == 0 or j >= fr.shape[0]:
            return None
        a, b = fr[j - 1], fr[j]
        u = (fs - a) / (b - a) if b > a else 0.0
        P = np.concatenate([(pts[j - 1] + (pts[j] - pts[j - 1]) * u)[None], pts[j:]])
        G = (np.concatenate([[fs], fr[j:]]) - fs) / (1.0 - fs)
        if end:
            P, G = P[:-1], G[:-1]
        if P.shape[0] > self.max_wp:         # keep the part next to the agent; after it straight to 'to'
            P, G = P[:self.max_wp], G[:self.max_wp]
        return (P, G) if P.shape[0] else None
