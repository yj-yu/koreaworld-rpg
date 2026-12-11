"""Positions along roads for tile records (optional path block, tiles.py header flag bit4). numpy (plus
an optional compiled A*, see below).

The engine keeps straight line segments (durations may come from the road table, travel.py); nothing here runs at
tick time. When a tile is encoded with paths, every transit record of the tile gets a short waypoint list so that the
client walks the agent along streets instead of through blocks and rivers. Two levels, both computed on demand and
cached, so only trips that somebody watches cost anything:

1. Coarse route (whole trip): A* on the baked node graph (data/roadpath_korea.npz, build_travel.py --paths-only: one
   node per road component of every 1 km cell, 279k nodes, edges = road segments that cross a cell border, with the
   midpoint of the crossing segment). Cost = length through the crossing midpoints (shortest, not fastest: the
   fastest route detours over urban expressways, 3.5 km median off the straight line at 8:00 against 0.5 km, which
   also matters for tile membership by route position, PATH_RING in tiles.py); weighted A* (heuristic x 1.25, routes 0.1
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
last waypoint the agent goes straight to the record's destination ('to').

Subway trips (Engine(travel="table") chose the subway: subway_pairs repeats the table's choice and station pair)
walk on streets to the entry station, ride underground along the station chain (station graph of
roadgraph.build_subway, straight between stations, pieces of at most PIECE_M) and walk from the exit station; time
is split as the table does, leg by leg on the station graph route (walk; wait and vertical access held at the
entry station, every change held at its station, vertical access at the exit; each ride at its own speed) and the
underground waypoints are flagged (tiles.py header flag bit5). With a travel table that has the regional rail set
(rg_* arrays, regional.py: Seoul subway plus regional metro, light rail, Donghae line, KTX and SRT), a trip whose
fastest rail option is on that network is drawn the same way along its station chain (station indices from
subway_pairs offset by the number of Seoul stations); every rail leg (also elevated lines and KTX) carries the
underground flag, meaning "in a train, not on the street".

Tile membership (tiles.encode_tiles(path_tiles=True)): positions() gives the route position of a trip at the
snapshot (the first waypoint of its record), so a transit agent is listed in the tile it is drawn in.

Both A* searches (coarse and street) run in a small optional compiled helper (_astar.c, built with the system C
compiler at first use, nothing installed) or, without a compiler, in the pure Python loop with the same result.

One way streets (OSM flags of the Seoul chunks; the national tiles and the tunnel file have none): vehicle trips
(road trips longer than a walk, plans.WALK_MAX_M) use the directed coarse graph (version 2 file, edge records with
directions) and the directed cell graphs; a vehicle leg end next to a one way piece enters at its head or leaves
from its tail; a leg without a legal route in its cell graph takes the route with the least wrong way driving
(WRONG_WAY_X). Walks, the walks to and from subway stations and RoadPaths(oneway=False) use the undirected graphs
(the routes before one way, byte for byte).

Limits: turns cost nothing (no turn restrictions); cost is length; a leg whose ends have no connected road vertices
within CAND_M stays straight; underground legs are straight between stations (no track geometry).
"""
from __future__ import annotations

import bisect
import ctypes
import heapq
import json
import math
import os
import shutil
import struct
import subprocess
import tempfile
import threading
import zlib
from array import array
from collections import OrderedDict
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parent / "data"
DEFAULT_PATH = DATA / "roadpath_korea.npz"
REPO = Path(__file__).resolve().parents[2]
VERSION = 1             # undirected node graph
VERSIONS = (1, 2)       # 2: edge records with directions (roadgraph.build_paths with one way)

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
# leg kinds: street route near tiles (walk, undirected), underground (subway), straight, street route of a vehicle
# (one way streets in their direction)
LEG_STREET, LEG_UNDER, LEG_PLAIN, LEG_DRIVE = 0, 1, 2, 3
PIECE_M = 500.0         # underground and straight legs are cut into pieces of at most this length (cell = midpoint)
SKRR_MAGIC = 0x52524B53
SEOU_MAGIC = 0x554F4553
RFLAG_ONEWAY = 2        # chunk road flag (src/chunk-decode.js): OSM one way in the order of the points
SNAP_EDGE_M = 30.0      # a vehicle leg end within this distance of a one way piece enters / leaves along it
WRONG_WAY_X = 50.0      # vehicle legs without a legal route in the cell graph: cost factor of a one way piece driven
                        # against its direction (data gaps; the route uses as little wrong way as it can)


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
    (class, points int64 decimeters [k, 2], source 0 national / 1 Seoul / 2 tunnel); box(..., oneway=True) adds
    the one way flag per road (OSM flag of the Seoul chunks, travel in the order of the points; the national
    tiles and the tunnel file have no one way data)."""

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
            out.append((6 if c == 0 else min(c, 4), p, 0, False))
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
            c, f, _w, k = struct.unpack_from("<BBHH", raw, o)
            o += 6
            if c <= 5:
                out.append((c, np.frombuffer(raw, "<i2", k * 2, o).reshape(-1, 2).astype(np.int64) + org, 1,
                            bool(f & RFLAG_ONEWAY)))
            o += 4 * k
        return out

    def tunnels(self):
        if self._tunnels is None:
            f = self.repo / "public/data/tunnel-roads.json"
            rows = json.loads(f.read_text("utf8")) if f.exists() else []
            self._tunnels = [(min(int(r[0]), 5), np.round(np.array(r[2:], np.float64).reshape(-1, 2) * 10)
                              .astype(np.int64)) for r in rows]
        return self._tunnels

    def _chunk(self, tx, tz):
        v = self.chunks.get_((tx, tz))
        if v is None:
            s = self._seoul(tx, tz)
            v = self.chunks.put((tx, tz), s if s is not None else self._national(tx, tz))
        return v

    def chunk(self, tx, tz):
        return [r[:3] for r in self._chunk(tx, tz)]

    def box(self, x0, z0, x1, z1, oneway=False):
        """Roads of every chunk touching the box (meters), plus tunnels crossing it; oneway: 4-tuples with the one
        way flag."""
        out = []
        for cz in range(int(math.floor(z0 / CHUNK)), int(math.floor(z1 / CHUNK)) + 1):
            for cx in range(int(math.floor(x0 / CHUNK)), int(math.floor(x1 / CHUNK)) + 1):
                out += self._chunk(cx, cz) if oneway else self.chunk(cx, cz)
        for c, p in self.tunnels():
            if (p[:, 0].max() >= x0 * 10 and p[:, 0].min() <= x1 * 10 and p[:, 1].max() >= z0 * 10
                    and p[:, 1].min() <= z1 * 10):
                out.append((c, p, 2, False) if oneway else (c, p, 2))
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


_NATIVE = None


def _native():
    """The optional compiled A* (_astar.c), built once per process with the system C compiler (cc, or $CC) into a
    private temporary directory that is removed after loading; None without a compiler or with NSIM_ASTAR=py. Same
    results as the Python loop (tests/test_path_tiles.py)."""
    global _NATIVE
    if _NATIVE is None:
        _NATIVE = False
        cc = shutil.which(os.environ.get("CC", "cc"))
        if os.environ.get("NSIM_ASTAR", "") != "py" and cc:
            d = tempfile.mkdtemp(prefix="nsim-astar-")
            try:
                so = os.path.join(d, "_astar.so")
                subprocess.run([cc, "-O2", "-shared", "-fPIC", "-ffp-contract=off", "-fno-fast-math", "-o", so,
                                str(Path(__file__).with_name("_astar.c")), "-lm"], check=True, timeout=120,
                               capture_output=True)
                f = ctypes.CDLL(so).nsim_astar
                f.restype = ctypes.c_int64
                f.argtypes = [ctypes.c_void_p] * 6 + [ctypes.c_int64, ctypes.c_int64, ctypes.c_double] + \
                    [ctypes.c_void_p] * 4 + [ctypes.c_int32, ctypes.c_void_p, ctypes.c_int64, ctypes.c_void_p]
                _NATIVE = f
            except (OSError, subprocess.SubprocessError, AttributeError):
                _NATIVE = False
            finally:
                shutil.rmtree(d, ignore_errors=True)
    return _NATIVE or None


class _Buffers(threading.local):
    """Work arrays of the compiled A* (g, parent, stamps, route), one set per thread shared by every search of
    that thread (only one runs at a time), grown to the largest graph. A search uses a new stamp per call, so the
    contents left by another graph never count: same routes as private buffers, without about 80 KB per cell
    graph and search."""

    def __init__(self):
        self.n, self.stamp, self.buf, self.ptr = 0, 0, None, None

    def get(self, n):
        if n > self.n or self.buf is None:
            m = max(n, 1, 2 * self.n if self.n else 0)
            self.buf = [np.zeros(m), np.zeros(m, np.int64), np.zeros(m, np.int32), np.zeros(m, np.int32),
                        np.zeros(m, np.int64), np.zeros(1, np.int64)]
            self.ptr = ([a.ctypes.data for a in self.buf[:4]], self.buf[4].ctypes.data, self.buf[5].ctypes.data)
            self.n, self.stamp = m, 0
        self.stamp += 1
        if self.stamp >= 2 ** 31 - 1:
            self.stamp = 1
            self.buf[2][:] = 0
            self.buf[3][:] = 0
        return self


_BUF = _Buffers()


class _Search:
    """Weighted A* on a CSR graph (adjacency sorted by source): compiled when _native() is available, else the
    pure Python loop; both give the same route. f = g + sqrt(dx * dx + dz * dz) * inv, heap order (f, node), a
    popped node is closed, an edge relaxes when g + w < g[b] (also for closed b). x, z already contiguous float64
    arrays are shared, not copied (the searches of one cell graph use the same vertex coordinates)."""

    def __init__(self, start, nbr, src, w, x, z):
        self.np = [np.ascontiguousarray(start, np.int64), np.ascontiguousarray(nbr, np.int64),
                   np.ascontiguousarray(src, np.int64), np.ascontiguousarray(w, np.float64),
                   np.ascontiguousarray(x, np.float64), np.ascontiguousarray(z, np.float64)]
        self.n = self.np[4].shape[0]
        self.f = _native()
        self.py = None
        self.ptr = None

    def run(self, s, t, inv):
        """Adjacency slots of the route s -> t (list, from s) and the number of closed nodes, or (None, closed)."""
        if self.f is not None:
            if self.ptr is None:
                self.ptr = [a.ctypes.data for a in self.np]
            b = _BUF.get(self.n)
            out, ex = b.buf[4], b.buf[5]
            pb, po, pe = b.ptr
            m = self.f(*self.ptr, int(s), int(t), float(inv), *pb, b.stamp, po, out.shape[0], pe)
            if m >= 0:
                return out[:m].tolist(), int(ex[0])
            if m == -1:
                return None, int(ex[0])
            # -2, -3: fall through to Python
        if self.py is None:
            self.py = [array('l', self.np[0].tolist()), array('l', self.np[1].tolist()),
                       array('l', self.np[2].tolist()), array('d', self.np[3].tolist()),
                       array('d', self.np[4].tolist()), array('d', self.np[5].tolist())]
        st, nb, src, w, xl, zl = self.py
        tx, tz = xl[t], zl[t]
        sqrt, push, pop = math.sqrt, heapq.heappush, heapq.heappop
        dx, dz = xl[s] - tx, zl[s] - tz
        g = {s: 0.0}
        gget = g.get
        par = {s: -1}
        heap = [(sqrt(dx * dx + dz * dz) * inv, s)]
        done = set()
        close = done.add
        found = False
        while heap:
            _, a = pop(heap)
            if a in done:
                continue
            if a == t:
                found = True
                break
            close(a)
            ga = g[a]
            for k in range(st[a], st[a + 1]):
                b = nb[k]
                nd = ga + w[k]
                if nd < gget(b, 1e30):
                    g[b] = nd
                    par[b] = k
                    dx, dz = xl[b] - tx, zl[b] - tz
                    push(heap, (nd + sqrt(dx * dx + dz * dz) * inv, b))
        if not found:
            return None, len(done)
        out = []
        v = t
        while v != s:
            k = par[v]
            out.append(k)
            v = src[k]
        out.reverse()
        return out, len(done)


class CellGraph:
    """Road vertex graph of one 1 km cell plus MARGIN_M (joined like roadgraph.build_graph: shared vertices,
    dangling ends snapped within 5 m, Seoul / national border 80 m, tunnels 30 m, expressway access 30 m + 1 km).
    With oneway and one way pieces in the cell also a directed graph for vehicles (dsearch; route(..., drive=True));
    walking (and cells without one way pieces) use the undirected graph."""

    def __init__(self, src: RoadSource, cx: int, cz: int, oneway: bool = True):
        from . import roadgraph as RG
        self.cx, self.cz = cx, cz
        self.dsearch = None
        x0, z0 = cx * CELL - MARGIN_M, cz * CELL - MARGIN_M
        x1, z1 = (cx + 1) * CELL + MARGIN_M, (cz + 1) * CELL + MARGIN_M
        roads = src.box(x0, z0, x1, z1, oneway=True)
        self.n = 0
        if not roads:
            self.xy = np.zeros((0, 2))
            return
        sources = []
        for s in (0, 1, 2):
            rs = [(c, p, ow and oneway) for c, p, k, ow in roads if k == s and p.shape[0] >= 2]
            if not rs:
                sources.append((np.zeros((0, 2), np.int64), np.zeros(0, np.int64), np.zeros(0, np.int8),
                                np.zeros(0, bool)))
                continue
            pts = np.concatenate([p for _, p, _o in rs])
            rid = np.repeat(np.arange(len(rs)), [p.shape[0] for _, p, _o in rs])
            sources.append((pts, rid, np.array([c for c, _, _o in rs], np.int8), np.array([o for *_, o in rs], bool)))
        P, u, v, cls, sseg, em = RG._segments_dir(sources)
        ib = (P[:, 0] >= x0 * 10) & (P[:, 0] <= x1 * 10) & (P[:, 1] >= z0 * 10) & (P[:, 1] <= z1 * 10)
        keep = ib[u] | ib[v]
        u, v, cls, sseg, em = u[keep], v[keep], cls[keep], sseg[keep], em[keep]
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
        eu, ev, el, ec, eo = [u], [v], [L], [cls], [em]
        if u.shape[0]:
            cu, cv, cl, cc, cm = RG._snap_to_segments(P, u, v, cls, vsrc, dang[vsrc[dang] < 2], SNAP_M, em)
            eu += [cu]; ev += [cv]; el += [cl]; ec += [cc]; eo += [cm]  # noqa: E702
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
            eo.append(np.full(a.shape[0], 3, np.int8))
        u, v, L, cls, em = (np.concatenate(x) for x in (eu, ev, el, ec, eo))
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
            em = np.concatenate([em[keep], em[seg]])                            # pieces run u -> v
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
        self._x, self._z = np.ascontiguousarray(xy[:, 0]), np.ascontiguousarray(xy[:, 1])
        self.search = _Search(start, b, a, ww, self._x, self._z)
        self.routes = _LRU(4096)
        one = em != 3
        if one.any():
            f, r = (em & 1) != 0, (em & 2) != 0
            a = np.concatenate([u[f], v[r]])
            b = np.concatenate([v[f], u[r]])
            ww = np.concatenate([w[f], w[r]])
            o = np.lexsort((b, a))
            a, b, ww = a[o], b[o], ww[o]
            self.dsearch = _Search(np.searchsorted(a, np.arange(nV + 1)), b, a, ww, self._x, self._z)
            # pieces for the leg ends of vehicles: start of a one way piece = tail, end = head
            self.eu, self.ev, self.eone, self._ew, self._em = u, v, one, w, em
            self._psearch = None
            self.ehead = np.where(em == 2, u, v)
            self.etail = np.where(em == 2, v, u)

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

    def _piece(self, p):
        """Nearest piece to p (index, distance m)."""
        xy = self.xy
        A, B = xy[self.eu], xy[self.ev]
        ab = B - A
        t = np.clip(((p[0] - A[:, 0]) * ab[:, 0] + (p[1] - A[:, 1]) * ab[:, 1])
                    / np.maximum(ab[:, 0] * ab[:, 0] + ab[:, 1] * ab[:, 1], 1e-12), 0.0, 1.0)
        d = np.hypot(A[:, 0] + t * ab[:, 0] - p[0], A[:, 1] + t * ab[:, 1] - p[1])
        i = int(np.argmin(d))
        return i, float(d[i])

    def ends_drive(self, a, b):
        """Vertices of a vehicle leg a -> b: as ends(), but a leg end near a one way piece (the nearest piece
        within SNAP_EDGE_M is one way) enters at its head or leaves from its tail, so the vehicle joins the
        carriageway in its direction (the crossing midpoints of the coarse route lie on such pieces)."""
        s0, t0 = self.ends(a, b)
        if s0 < 0 or self.dsearch is None:
            return s0, t0, s0, t0
        s, t = s0, t0
        i, d = self._piece(a)
        if d <= SNAP_EDGE_M and self.eone[i]:
            s = int(self.ehead[i])
        i, d = self._piece(b)
        if d <= SNAP_EDGE_M and self.eone[i]:
            t = int(self.etail[i])
        return s, t, s0, t0

    def wrong_way_search(self):
        """Search for vehicle legs without a legal route: every piece both ways, one way pieces against their
        direction at WRONG_WAY_X times their cost (built on first use)."""
        if self._psearch is None:
            u, v, w, em = self.eu, self.ev, self._ew, self._em
            a = np.concatenate([u, v])
            b = np.concatenate([v, u])
            ww = np.concatenate([np.where(em & 1, w, w * WRONG_WAY_X), np.where(em & 2, w, w * WRONG_WAY_X)])
            o = np.lexsort((b, a))
            a, b, ww = a[o], b[o], ww[o]
            self._psearch = _Search(np.searchsorted(a, np.arange(self.n + 1)), b, a, ww, self._x, self._z)
        return self._psearch

    def route(self, s, t, drive=False, wrong_way=False):
        """Vertex list s .. t (weighted A*), or None if t is not reachable in the cell graph. drive: on the directed
        graph (one way pieces only in their direction) when the cell has one; wrong_way: on wrong_way_search()."""
        if s == t:
            return [s]
        mode = (2 if wrong_way else 1) if drive and self.dsearch is not None else 0
        search = (self.search, self.dsearch, self.wrong_way_search() if mode == 2 else None)[mode]
        key = (s, t, mode)
        r = self.routes.get_(key)
        if r is not None:
            return r or None
        slots, _n = search.run(s, t, 1.0 / H_SPEED)
        if slots is None:
            self.routes.put(key, [])
            return None
        nb = search.np[1]
        return self.routes.put(key, [s] + nb[slots].tolist())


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
    (default) or "time"; oneway: vehicle trips (not walks: straight line route under plans.WALK_MAX_M, and the
    walks to and from subway stations) respect one way streets on both levels (needs a version 2 graph for the
    coarse level; False: every trip undirected, the routes before one way). Use from one thread (the engine thread
    of server.py); caches are bounded LRU dicts."""

    def __init__(self, path: Path | str = DEFAULT_PATH, repo: Path | str = REPO, window: int = WINDOW,
                 max_wp: int = MAX_WP, tol_m: float = TOL_M, cost: str = "length", oneway: bool = True):
        d = np.load(Path(path))
        meta = json.loads(bytes(d["meta"]).decode("utf8"))
        if meta.get("version") not in VERSIONS:
            raise ValueError(f"road path graph version {meta.get('version')} not in {VERSIONS}")
        self.meta = meta
        self.oneway = bool(oneway)
        ne = d["ei"].shape[0]
        dirs = d["dir"].astype(np.int64) if "dir" in d.files else np.full(ne, 7, np.int64)
        und = np.flatnonzero(dirs & 4)                      # the undirected graph (version 1 edges)
        sub = und
        pick = (lambda k: d[k][sub]) if not self.oneway else (lambda k: d[k])
        if not self.oneway:                                 # only those: the arrays of the version 1 file
            dirs = dirs[und]
            und = np.arange(und.shape[0])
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
        ei = pick("ei").astype(np.int64)
        ej = ei + pick("ejd").astype(np.int64)
        es = np.exp2(pick("es").astype(np.float64) / meta["sec_q"]) - 1.0
        self.mid_x = (self.node_cx[ei] * CELL + pick("mx").astype(np.float64))
        self.mid_z = (self.node_cz[ei] * CELL + pick("mz").astype(np.float64))
        n = self.node_x.shape[0]
        elen = (np.hypot(self.node_x[ei] - self.mid_x, self.node_z[ei] - self.mid_z)
                + np.hypot(self.node_x[ej] - self.mid_x, self.node_z[ej] - self.mid_z))
        if cost not in ("length", "time"):
            raise ValueError(f"unknown coarse cost {cost!r}")
        self.cost = cost
        if cost == "time":                       # fastest route (baked edge seconds), for comparison
            w, self._hinv = es, 1.0 / H_COARSE
        else:                                    # weighted A*: 5 times fewer expansions, routes 0.1 percent longer
            w, self._hinv = elen, 1.25

        def csr(fw, bw):
            """Search on the records fw (ei -> ej) and bw (ej -> ei); adjacency slot -> record index."""
            a = np.concatenate([ei[fw], ej[bw]])
            b = np.concatenate([ej[fw], ei[bw]])
            e = np.concatenate([fw, bw])
            o = np.lexsort((b, a))
            return (_Search(np.searchsorted(a[o], np.arange(n + 1)), b[o], a[o], w[e][o], self.node_x, self.node_z),
                    e[o])
        self._search, self._e = csr(und, und)                    # walks (and everything without one way)
        self._dsearch, self._de = self._search, self._e          # vehicles
        if self.oneway and ((dirs & 3) != 3).any():
            self._dsearch, self._de = csr(np.flatnonzero(dirs & 1), np.flatnonzero(dirs & 2))
        self.src = RoadSource(Path(repo))
        # cache caps (measured sizes): cell graph about 0.5 MB in central Seoul, trip about 3 KB, coarse route
        # about 0.8 KB, shared leg about 1 KB
        self.coarse_cache = _LRU(50_000)
        self.cell_cache = _LRU(128)
        self.trip_cache = _LRU(30_000)
        self.leg_cache = _LRU(50_000)
        self.chain_cache = _LRU(20_000)
        self._sw = None
        self._rg = None
        self.stats = {"coarse": 0, "coarse_expanded": 0, "cells": 0, "trips": 0, "drive_legs": 0,
                      "drive_fallback": 0}

    def reserve(self, n_tiles: int, agents: int = 1_000_000):
        """Size the caches for n_tiles encoded together (server: the subscribed tiles; bake: one batch). With the
        fixed caps a server watching about 200 busy tiles at 8:00 (1M agents) touched about 420 cell graphs and
        38k trips per push round, so the 128 cell and 30k trip LRUs evicted everything every round and rebuilt it
        (4.3 s per round against 1.2 s with room; measured 2026-12-11). Caps never drop below the defaults and
        stay bounded: at most 4096 cell graphs (about 0.3 MB each) and 1M trips and coarse routes (about 4 KB and
        0.5 KB). Only caches change, so the tile bytes are the same."""
        n = max(0, int(n_tiles))
        per = int(256 * n * max(1.0, agents / 1e6))
        self.cell_cache.cap = min(4096, max(128, 3 * n + 64))
        self.trip_cache.cap = min(1_000_000, max(30_000, per))
        self.coarse_cache.cap = min(1_000_000, max(50_000, per))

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

    def coarse(self, o: int, d: int, drive: bool = False):
        """Node list and edge list of the route o .. d (A*, cached), or None if not connected. drive: on the
        directed graph (one way)."""
        search, eidx = (self._dsearch, self._de) if drive else (self._search, self._e)
        key = (o, d, search is not self._search)
        r = self.coarse_cache.get_(key)
        if r is not None:
            return r or None
        self.stats["coarse"] += 1
        if o == d:
            return self.coarse_cache.put(key, (array('l', [o]), array('l')))
        slots, nexp = search.run(o, d, self._hinv)
        self.stats["coarse_expanded"] += nexp
        if slots is None:
            self.coarse_cache.put(key, ())
            return None
        return self.coarse_cache.put(key, (array('l', [o] + search.np[1][slots].tolist()),
                                           array('l', eidx[slots].tolist())))

    def cell(self, cx: int, cz: int) -> CellGraph:
        g = self.cell_cache.get_((cx, cz))
        if g is None:
            self.stats["cells"] += 1
            g = self.cell_cache.put((cx, cz), CellGraph(self.src, cx, cz, self.oneway))
        return g

    # ---------------------------------------------------------------- trips
    def trip_polyline(self, fx, fz, tx, tz, drive=False):
        """Coarse polyline of a trip: points [m, 2], fractions F [m] (straight length), cell of every leg [m - 1, 2],
        crossing edges [m - 2], or None."""
        o, d = self.node_of(fx, fz), self.node_of(tx, tz)
        if o < 0 or d < 0:
            return None
        r = self.coarse(o, d, drive)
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

    def _leg(self, cx, cz, a, b, drive=False):
        """Street route of one leg a -> b inside cell (cx, cz): points [k, 2] from a to b (a and b included).
        drive: one way pieces only in their direction; a vehicle leg without a legal route in the cell graph (one
        way data gaps, a carriageway whose way back leaves the cell plus margin) takes the route with the least
        wrong way driving (CellGraph.wrong_way_search, counted in stats["drive_fallback"])."""
        g = self.cell(cx, cz)
        if drive and g.dsearch is not None:
            s, t, s0, t0 = g.ends_drive(a, b)
            self.stats["drive_legs"] += 1
            r = g.route(s, t, True) if s >= 0 and t >= 0 else None
            if r is None and (s, t) != (s0, t0) and s0 >= 0:
                s, t = s0, t0
                r = g.route(s, t, True)
            if r is None and s >= 0 and t >= 0:
                self.stats["drive_fallback"] += 1
                r = g.route(s, t, True, True)
        else:
            s, t = g.ends(a, b)
            r = g.route(s, t) if s >= 0 and t >= 0 else None
        if r is None:
            return np.array([a, b], np.float64)
        return np.concatenate([np.asarray(a, np.float64)[None], g.xy[r], np.asarray(b, np.float64)[None]])

    def _road_trip(self, fx, fz, tx, tz, drive=False):
        """Trip parts on the road graph: (Q, F, legs, keys, kind) or None. keys: shared leg cache key per leg (legs
        between two crossing midpoints) or None; kind: per leg LEG_STREET (LEG_DRIVE for vehicle legs)."""
        drive = drive and self.oneway
        cp = self.trip_polyline(fx, fz, tx, tz, drive)
        if cp is None:
            return None
        Q, F, legs, e = cp
        nl = legs.shape[0]
        ev = e.tolist()                          # leg i (0 < i < nl - 1) runs between crossings e[i - 1] and e[i]
        keys = [None] + [(p, q, drive) for p, q in zip(ev[:-1], ev[1:])] + ([None] if nl > 1 else [])
        return Q, F, legs, keys, np.full(nl, LEG_DRIVE if drive else LEG_STREET, np.int8)

    def _trip(self, aid, t0, fx, fz, tx, tz, sub=None, speed=1.0):
        """Cached trip: [(Q, F, legs, keys, kind), {leg index: route}, F as a list, {leg index: tile range
        (tx0, tz0, tx1, tz1) its route can touch}] or [] (no route). sub: (entry station,
        exit station) of a subway trip (subway_pairs) or None. Road trips longer than a walk (plans.WALK_MAX_M on
        the straight line x DETOUR, as plans.trip_duration) are vehicle trips (one way); the walks to and from
        subway stations are walks."""
        from .plans import DETOUR, WALK_MAX_M
        s, e = (int(sub[0]), int(sub[1])) if sub is not None else (-1, -1)
        key = (aid, t0, s, e)
        tr = self.trip_cache.get_(key)
        if tr is None:
            self.stats["trips"] += 1
            cp = self._subway_trip(fx, fz, tx, tz, s, e, float(speed)) if s >= 0 and e >= 0 else None
            if cp is None:
                cp = self._road_trip(fx, fz, tx, tz, math.hypot(tx - fx, tz - fz) * DETOUR >= WALK_MAX_M)
            tr = self.trip_cache.put(key, [cp, {}, cp[1].tolist(), {}] if cp is not None else [])
        return tr

    def _leg_route(self, tr, i):
        """Route of leg i of a cached trip (street legs: simplified street route, TOL_M; other legs: straight):
        points [k, 2] and trip fractions [k]. Cached per trip and leg, so every tile and snapshot that shows this
        part of the trip uses the same points."""
        v = tr[1].get(i)
        if v is None:
            Q, F, legs, keys, kind = tr[0]
            if kind[i] != LEG_STREET and kind[i] != LEG_DRIVE:
                v = tr[1][i] = (Q[i:i + 2].copy(), F[i:i + 2].copy())
                return v
            key = keys[i]                        # between two crossing midpoints: shared by every trip using it
            r = self.leg_cache.get_(key) if key is not None else None
            if r is None:
                R = self._leg(int(legs[i, 0]), int(legs[i, 1]), Q[i], Q[i + 1], bool(kind[i] == LEG_DRIVE))
                s = np.concatenate([[0.0], np.cumsum(np.hypot(np.diff(R[:, 0]), np.diff(R[:, 1])))])
                rel = s / s[-1] if s[-1] > 0 else np.linspace(0.0, 1.0, R.shape[0])
                k = _thin(R, 0.5 * self.tol)
                R, rel = R[k], rel[k]
                keep = _dp(R, self.tol)
                r = (R[keep], rel[keep])
                if key is not None:
                    self.leg_cache.put(key, r)
            v = tr[1][i] = (r[0], F[i] + (F[i + 1] - F[i]) * r[1])
        return v

    def waypoints(self, tile, ids, fx, fz, tx, tz, t0, t1, t_snap, sub=None, speed=None):
        """Waypoint lists for trips (absolute meters and game seconds) of records in tile (tx, tz): list of None,
        (pts [n, 2] absolute meters, g [n] fractions of the record span [t_snap, t1], first point = position at the
        snapshot with g = 0) or, for a trip with underground legs (subway), (pts, g, under [n] bool: the agent is
        underground from this waypoint to the next, or to 'to' after the last one). sub, speed: per trip (entry
        station, exit station) from subway_pairs (-1: road) and archetype speed scale, or None (every trip by road)."""
        out = []
        for k in range(len(ids)):
            out.append(self._one(tile, int(ids[k]), float(fx[k]), float(fz[k]), float(tx[k]), float(tz[k]),
                                 float(t0[k]), float(t1[k]), float(t_snap),
                                 None if sub is None else sub[k], 1.0 if speed is None else speed[k]))
        return out

    def _one(self, tile, aid, fx, fz, tx, tz, t0, t1, t_snap, sub=None, speed=1.0):
        if not (t1 > t0) or t_snap >= t1:
            return None
        tr = self._trip(aid, t0, fx, fz, tx, tz, sub, speed)
        if not tr:
            return None
        Q, F, legs, _k, kind = tr[0]
        fs = min(max((t_snap - t0) / (t1 - t0), 0.0), 1.0)
        nl = legs.shape[0]
        i = min(max(int(np.searchsorted(F, fs, "right")) - 1, 0), nl - 1)     # leg under the agent
        w = self.window
        ug = bool((kind == LEG_UNDER).any())
        pts, fr, fl, n = [], [], [], 0
        while i < nl and abs(int(legs[i, 0]) - tile[0]) <= w and abs(int(legs[i, 1]) - tile[1]) <= w:
            R, f = self._leg_route(tr, i)
            u = bool(kind[i] == LEG_UNDER)
            if ug:                               # flag per point: the segment that starts there is underground
                if pts:
                    fl[-1] = u                   # the junction point starts leg i
                fl += [u] * (R.shape[0] - (1 if not pts else 2)) + [False]
            pts.append(R if not pts else R[1:])
            fr.append(f if not fr else f[1:])
            n += R.shape[0]
            i += 1
            if n > self.max_wp + 1:          # enough points for this record
                break
        if not pts:
            return None                      # the agent is outside the window of this tile
        pts, fr = np.concatenate(pts), np.concatenate(fr)
        if ug and i < nl:
            fl[-1] = bool(kind[i] == LEG_UNDER)
        end = i == nl and fr[-1] >= 1.0 - 1e-12        # reached the destination: 'to' is implicit at g = 1
        j = int(np.searchsorted(fr, fs, "right"))      # fr[j - 1] <= fs < fr[j]
        if j == 0 or j >= fr.shape[0]:
            return None
        a, b = fr[j - 1], fr[j]
        u = (fs - a) / (b - a) if b > a else 0.0
        P = np.concatenate([(pts[j - 1] + (pts[j] - pts[j - 1]) * u)[None], pts[j:]])
        G = (np.concatenate([[fs], fr[j:]]) - fs) / (1.0 - fs)
        U = np.array(fl[j - 1:j] + fl[j:], bool) if ug else None
        if end:
            P, G = P[:-1], G[:-1]
            U = U[:-1] if ug else None
        if P.shape[0] > self.max_wp:         # keep the part next to the agent; after it straight to 'to'
            P, G = P[:self.max_wp], G[:self.max_wp]
            U = U[:self.max_wp] if ug else None
        if not P.shape[0]:
            return None
        return (P, G, U) if ug and U.any() else (P, G)

    def positions(self, ids, fx, fz, tx, tz, t0, t1, t_snap, want, sub=None, speed=None):
        """Route position at t_snap of trips, for tile membership (tiles.encode_tiles(path_tiles=True)): x, z
        (absolute m) and code per trip: 0 position on the route (the first waypoint of its record), 1 no route (the
        record moves on the straight line: use the straight line position), 2 the agent is on a leg that cannot
        touch a tile of want (a set of (tx, tz)): such a leg is not routed. A street leg stays in the box of its
        cell plus MARGIN_M and its two ends, other legs are straight between their ends."""
        n = len(ids)
        x, z, code = np.zeros(n), np.zeros(n), np.ones(n, np.int8)
        ts = float(t_snap)
        ids, fx, fz, tx, tz, t0, t1 = (np.asarray(v).tolist() for v in (ids, fx, fz, tx, tz, t0, t1))
        sub = None if sub is None else np.asarray(sub).tolist()
        speed = None if speed is None else np.asarray(speed, np.float64).tolist()
        right = bisect.bisect_right
        for k in range(n):
            a, b = t0[k], t1[k]
            if not (b > a) or ts >= b:
                continue
            tr = self._trip(int(ids[k]), a, fx[k], fz[k], tx[k], tz[k], None if sub is None else sub[k],
                            1.0 if speed is None else speed[k])
            if not tr:
                continue
            Fl, lt = tr[2], tr[3]
            fs = min(max((ts - a) / (b - a), 0.0), 1.0)
            i = min(max(right(Fl, fs) - 1, 0), len(Fl) - 2)
            r = lt.get(i)
            if r is None:
                r = lt[i] = _leg_tiles(tr[0], i)
            x0, z0, x1, z1 = r
            if not any((p, q) in want for p in range(x0, x1 + 1) for q in range(z0, z1 + 1)):
                code[k] = 2
                continue
            v = tr[1].get(i)
            R, f = self._leg_route(tr, i) if v is None else v
            fl = f.tolist()
            j = min(max(right(fl, fs), 1), len(fl) - 1)
            lo, hi = fl[j - 1], fl[j]
            u = min(max((fs - lo) / (hi - lo), 0.0), 1.0) if hi > lo else 0.0
            x[k] = R[j - 1, 0] + (R[j, 0] - R[j - 1, 0]) * u
            z[k] = R[j - 1, 1] + (R[j, 1] - R[j - 1, 1]) * u
            code[k] = 0
        return x, z, code

    # ---------------------------------------------------------------- subway
    def subway_pairs(self, travel, fx, fz, tx, tz, speed) -> np.ndarray:
        """[n, 2] (entry station, exit station) of the trips that travel.TravelTable.trip_duration sends by subway
        (the faster of road and subway, not a walk), -1 for the others; the pair is the one of the minimum in
        subway_seconds (same order, same arithmetic)."""
        from .backend import Backend
        from .plans import DETOUR, WALK_MAX_M, WALK_MS
        n = len(fx)
        out = np.full((n, 2), -1, np.int64)
        if travel is None or not travel.has_subway or n == 0 or self._subway() is None:
            return out
        B = Backend("numpy")
        fx, fz, tx, tz, speed = (np.asarray(v, np.float64) for v in (fx, fz, tx, tz, speed))
        _dur, flag = travel.trip_duration(B, fx, fz, tx, tz, speed)
        dx, dz = tx - fx, tz - fz
        m = np.asarray(flag, bool) & ~(np.sqrt(dx * dx + dz * dz) * DETOUR < WALK_MAX_M)
        if not m.any():
            return out
        t, g = travel.on(B), travel.meta["subway"]
        sel = np.flatnonzero(m)

        def near(x, z):
            sx = np.floor((x - g["x0"]) / g["cell"]).astype(np.int64)
            sz = np.floor((z - g["z0"]) / g["cell"]).astype(np.int64)
            ok = (sx >= 0) & (sx < g["nx"]) & (sz >= 0) & (sz < g["nz"])
            idx = np.where(ok, sz * g["nx"] + sx, 0)
            return [np.where(ok, t["st_near"][idx, k], -1) for k in range(g["k"])]
        a, b, c, d, ws = fx[sel], fz[sel], tx[sel], tz[sel], WALK_MS * speed[sel]
        so, sd = near(a, b), near(c, d)
        best = np.full(sel.shape[0], np.inf)
        bs, be = np.full(sel.shape[0], -1), np.full(sel.shape[0], -1)
        for s in so:
            s0 = np.maximum(s, 0)
            ex, ez = a - t["st_x"][s0], b - t["st_z"][s0]
            wo = np.where(s >= 0, np.sqrt(ex * ex + ez * ez) * DETOUR / ws, np.inf)
            for e in sd:
                e0 = np.maximum(e, 0)
                ex, ez = c - t["st_x"][e0], d - t["st_z"][e0]
                wd = np.where(e >= 0, np.sqrt(ex * ex + ez * ez) * DETOUR / ws, np.inf)
                r = t["st_r"][s0, e0]
                ride = np.where((s >= 0) & (e >= 0) & (r < 65535), r.astype(np.float64), np.inf)
                v = wo + ride + wd
                better = v < best
                best = np.where(better, v, best)
                bs, be = np.where(better, s, bs), np.where(better, e, be)
        if getattr(travel, "has_regional", False) and self._regional() is not None:
            S0 = self._subway()["S"]
            ro, rd = travel.regional_near(B, t, a, b), travel.regional_near(B, t, c, d)
            rbest = np.full(sel.shape[0], np.inf)
            rs, re_ = np.full(sel.shape[0], -1), np.full(sel.shape[0], -1)
            wo = []
            for s in ro:
                s0 = np.maximum(s, 0)
                ex, ez = a - t["rg_x"][s0], b - t["rg_z"][s0]
                wo.append(np.where(s >= 0, np.sqrt(ex * ex + ez * ez) * DETOUR / ws, np.inf))
            wd = []
            for e in rd:
                e0 = np.maximum(e, 0)
                ex, ez = c - t["rg_x"][e0], d - t["rg_z"][e0]
                wd.append(np.where(e >= 0, np.sqrt(ex * ex + ez * ez) * DETOUR / ws, np.inf))
            for i, s in enumerate(ro):
                for j, e in enumerate(rd):
                    r = t["rg_r"][np.maximum(s, 0), np.maximum(e, 0)]
                    ride = np.where((s >= 0) & (e >= 0) & (r < 65535), r.astype(np.float64), np.inf)
                    v = wo[i] + ride + wd[j]
                    better = v < rbest
                    rbest = np.where(better, v, rbest)
                    rs, re_ = np.where(better, s, rs), np.where(better, e, re_)
            use = rbest < best                       # ties keep the Seoul subway (its drawing before the set)
            best = np.where(use, rbest, best)
            bs, be = np.where(use, rs + S0, bs), np.where(use, re_ + S0, be)
        ok = np.isfinite(best)
        out[sel[ok], 0], out[sel[ok], 1] = bs[ok], be[ok]
        return out

    def _regional(self):
        """CSR node graph of the combined rail network (regional.py, built on first use), or None without
        data/regional_rail.json."""
        if self._rg is None:
            self._rg = False
            from . import regional
            net = regional.network(self.src.repo)
            if net is not None:
                self._rg = regional.csr(net)
        return self._rg or None

    def regional_chain(self, s: int, e: int):
        """(station indices of the combined network from s to e along its fastest route, ride seconds, seconds
        held at the entry (wait and access of the first line), seconds held at the exit), or None."""
        r = self.regional_timed(s, e)
        return None if r is None else r[:4]

    def regional_timed(self, s: int, e: int):
        """regional_chain plus the timing of every station of the chain: (chain, ride, hold at the entry, hold at
        the exit, times) with times a tuple of (seconds from the entry when the agent reaches the station, seconds
        when it leaves it) per chain station: the first starts at 0 and leaves after the wait and access of the
        first line (and any change made there), a change station holds for the change, the last is reached at
        ride minus the exit access and left at ride. None if not connected."""
        g = self._regional()
        return self._timed_chain(("rg", s, e), g, s, e)

    def _timed_chain(self, key, g, s, e):
        """Fastest route from the entry node of s to the exit node of e of station node graph g (heapq, cached
        under key): (chain, ride, hold0, hold1, times) as regional_timed, or None."""
        r = self.chain_cache.get_(key)
        if r is not None:
            return r or None
        S, st, nb, w, owner = g["S"], g["start"], g["nbr"], g["w"], g["owner"]
        src, dst = s, S + e
        dist, par = {src: 0.0}, {src: -1}
        heap = [(0.0, src)]
        done = set()
        while heap:
            dd, a = heapq.heappop(heap)
            if a in done:
                continue
            done.add(a)
            if a == dst:
                break
            for k in range(st[a], st[a + 1]):
                b = nb[k]
                nd = dd + w[k]
                if nd < dist.get(b, 1e30):
                    dist[b], par[b] = nd, a
                    heapq.heappush(heap, (nd, b))
        if dst not in done:
            self.chain_cache.put(key, ())
            return None
        nodes = [dst]
        while nodes[-1] != src:
            nodes.append(par[nodes[-1]])
        nodes.reverse()
        chain, times = [], []
        for v in nodes:                          # consecutive nodes of one station: held there (wait, change)
            o, t = owner[v], dist[v]
            if not chain or chain[-1] != o:
                chain.append(o)
                times.append([t, t])
            else:
                times[-1][1] = t
        ride = dist[dst]
        times = tuple((float(a), float(b)) for a, b in times)
        return self.chain_cache.put(key, (tuple(chain), ride, dist[nodes[1]], ride - dist[nodes[-2]], times))

    def _subway(self):
        """Station graph for underground legs (built on first use, numpy and heapq): station positions, adjacency
        of the node graph of roadgraph.build_subway (entry, exit, one node per station and line; the OSM links plus
        the Euclidean minimum spanning tree of each line; same ASSUMED times), or None without station data."""
        if self._sw is None:
            self._sw = False
            f = self.src.repo / "public/data/subway-stations.json"
            if f.exists():
                self._sw = _station_graph(json.loads(f.read_text("utf8")))
        return self._sw or None

    def station_chain(self, s: int, e: int):
        """(station indices from s to e along the fastest station graph route, transfers keep one entry; ride
        seconds from entry to exit, = travel table st_r up to rounding), or None."""
        r = self.station_timed(s, e)
        return None if r is None else r[:2]

    def station_timed(self, s: int, e: int):
        """station_chain with the holds and station times of regional_timed, or None."""
        return self._timed_chain((s, e), self._subway(), s, e)

    def _subway_trip(self, fx, fz, tx, tz, s, e, speed):
        """Trip parts of a subway trip: walk (streets) to station s, underground along the station chain to e,
        walk (streets) to the destination. Time split as travel.py: walk = straight x DETOUR at WALK_MS x speed,
        ride = the station graph time of the route, leg by leg (regional_timed: held at the entry station for the
        wait and access, at every change station for the change, at the exit station for the access; between two
        stations at the constant speed of that ride). None if the stations are not connected."""
        sw = self._subway()
        if sw is not None and s >= sw["S"] and e >= sw["S"]:
            g = self._regional()
            s, e = s - sw["S"], e - sw["S"]
            if g is None or not (0 <= s < g["S"] and 0 <= e < g["S"]) or s == e:
                return None
            r = self.regional_timed(s, e)
            if r is None:
                return None
            return self._rail_parts(fx, fz, tx, tz, s, e, g, r[0], r[1], r[4], speed)
        if sw is None or not (0 <= s < sw["S"] and 0 <= e < sw["S"]) or s == e:
            return None
        r = self.station_timed(s, e)
        if r is None:
            return None
        return self._rail_parts(fx, fz, tx, tz, s, e, sw, r[0], r[1], r[4], speed)

    def _rail_parts(self, fx, fz, tx, tz, s, e, sw, chain, ride, times, speed):
        """Trip parts of a rail trip from station s to e of station graph sw along chain with its station times
        (see _subway_trip): a held station is the station point twice (reached, left), a ride between two stations
        pieces of at most PIECE_M at constant speed."""
        from .plans import DETOUR, WALK_MS
        sx, sz = sw["x"], sw["z"]
        S, E = (float(sx[s]), float(sz[s])), (float(sx[e]), float(sz[e]))
        U = np.array([[sx[c], sz[c]] for c in chain], np.float64)
        ws = WALK_MS * max(speed, 1e-3)
        wo = math.hypot(fx - S[0], fz - S[1]) * DETOUR / ws
        wd = math.hypot(tx - E[0], tz - E[1]) * DETOUR / ws
        T = wo + ride + wd
        if not (T > 0.0):
            return None
        a, b = wo / T, (wo + ride) / T
        w1 = self._road_trip(fx, fz, S[0], S[1]) or _straight(np.array([fx, fz]), np.array(S), LEG_PLAIN)
        w2 = self._road_trip(E[0], E[1], tx, tz) or _straight(np.array(E), np.array([tx, tz]), LEG_PLAIN)
        # underground: per station reached and left (held for the wait or change), rides at constant speed
        tf = a + np.asarray(times, np.float64) / T            # [stations, 2] trip fractions
        tf[0, 0], tf[-1, 1] = a, b
        seg = np.hypot(np.diff(U[:, 0]), np.diff(U[:, 1]))
        UQ, UF = [U[:1]], [tf[0, :1]]
        for k in range(U.shape[0]):
            if k > 0:
                m = max(1, int(math.ceil(seg[k - 1] / PIECE_M)))
                t = np.arange(1, m + 1) / m
                UQ.append(U[k - 1] + (U[k] - U[k - 1]) * t[:, None])
                UF.append(tf[k - 1, 1] + (tf[k, 0] - tf[k - 1, 1]) * t)
            if tf[k, 1] > tf[k, 0] or k == 0:
                UQ.append(U[k:k + 1])
                UF.append(tf[k, 1:])
        UQ, UF = np.concatenate(UQ), np.concatenate(UF)
        mid = 0.5 * (UQ[1:] + UQ[:-1])
        ul = np.floor(mid / CELL).astype(np.int64)
        parts = [(w1[0], a * w1[1], w1[2], w1[3], w1[4]),
                 (UQ, UF, ul, [None] * ul.shape[0], np.full(ul.shape[0], LEG_UNDER, np.int8)),
                 (w2[0], b + (1.0 - b) * w2[1], w2[2], w2[3], w2[4])]
        Q = np.concatenate([parts[0][0]] + [p[0][1:] for p in parts[1:]])
        F = np.concatenate([parts[0][1]] + [p[1][1:] for p in parts[1:]])
        F[-1] = 1.0
        legs = np.concatenate([p[2] for p in parts])
        keys = [k for p in parts for k in p[3]]
        kind = np.concatenate([p[4] for p in parts])
        return Q, np.maximum.accumulate(F), legs, keys, kind


def _leg_tiles(cp, i):
    """Tile range (tx0, tz0, tx1, tz1) that the route of leg i of trip parts cp can touch: the box of its two ends,
    for a street leg also the box of its cell graph (cell plus MARGIN_M)."""
    Q, _F, legs, _keys, kind = cp
    (ax, az), (bx, bz) = Q[i:i + 2].tolist()
    x0, x1, z0, z1 = min(ax, bx), max(ax, bx), min(az, bz), max(az, bz)
    if kind[i] == LEG_STREET or kind[i] == LEG_DRIVE:
        cx, cz = int(legs[i, 0]), int(legs[i, 1])
        x0, z0 = min(x0, cx * CELL - MARGIN_M), min(z0, cz * CELL - MARGIN_M)
        x1, z1 = max(x1, (cx + 1) * CELL + MARGIN_M), max(z1, (cz + 1) * CELL + MARGIN_M)
    return math.floor(x0 / CELL), math.floor(z0 / CELL), math.floor(x1 / CELL), math.floor(z1 / CELL)


def _straight(a, b, kind):
    """Trip parts of a straight line a -> b cut into pieces of at most PIECE_M (leg cell = cell of the piece
    midpoint, so every point of a leg is within PIECE_M / 2 of its cell)."""
    L = float(np.hypot(*(b - a)))
    m = max(1, int(math.ceil(L / PIECE_M)))
    t = np.arange(m + 1) / m
    Q = a + (b - a) * t[:, None]
    legs = np.floor(0.5 * (Q[1:] + Q[:-1]) / CELL).astype(np.int64)
    return Q, t, legs, [None] * m, np.full(m, kind, np.int8)


def _mst(x, z):
    """Euclidean minimum spanning tree (Prim, numpy): list of (i, j)."""
    n = x.shape[0]
    inside = np.zeros(n, bool)
    inside[0] = True
    dist = np.hypot(x - x[0], z - z[0])
    par = np.zeros(n, np.int64)
    out = []
    for _ in range(n - 1):
        dd = np.where(inside, np.inf, dist)
        j = int(np.argmin(dd))
        out.append((int(par[j]), j))
        inside[j] = True
        d2 = np.hypot(x - x[j], z - z[j])
        upd = d2 < dist
        dist[upd], par[upd] = d2[upd], j
    return out


def _station_graph(d):
    """Station node graph as roadgraph.build_subway (same links, spanning tree fill and ASSUMED times) in CSR
    arrays, with the owner station of every node and station positions (regions.to_xz)."""
    from . import roadgraph as RG
    from .regions import to_xz
    st = d["stations"]
    ids = [s_["id"] for s_ in st]
    pos = {k: i for i, k in enumerate(ids)}
    x, z = to_xz(np.array([s_["lat"] for s_ in st], np.float64), np.array([s_["lon"] for s_ in st], np.float64))
    x, z = np.asarray(x, np.float64), np.asarray(z, np.float64)
    S = len(st)
    links = {line: [tuple(ab) for ab in v if ab[0] in pos and ab[1] in pos] for line, v in d.get("links", {}).items()}
    for line in sorted({ln for s_ in st for ln in s_["lines"]}):
        mem = [i for i, s_ in enumerate(st) if line in s_["lines"]]
        if len(mem) < 2:
            continue
        have = {frozenset(ab) for ab in links.get(line, [])}
        for i, j in sorted(_mst(x[mem], z[mem])):
            i, j = min(i, j), max(i, j)
            ab = (ids[mem[i]], ids[mem[j]])
            if frozenset(ab) not in have:
                links.setdefault(line, []).append(ab)
                have.add(frozenset(ab))
    sl = {}
    for line in sorted(links):
        for a, b in links[line]:
            for k in (a, b):
                sl.setdefault((pos[k], line), 2 * S + len(sl))
    ei, ej, ew = [], [], []
    for (s, _line), nid in sl.items():
        ei += [s, nid]
        ej += [nid, S + s]
        ew += [RG.SUB_WAIT_S + RG.SUB_VERTICAL_S, RG.SUB_VERTICAL_S]
    for line in sorted(links):
        for a, b in links[line]:
            i, j = pos[a], pos[b]
            w = math.hypot(x[i] - x[j], z[i] - z[j]) * RG.SUB_TRACK_DETOUR / RG.SUB_SPEED_MS + RG.SUB_DWELL_S
            ei += [sl[(i, line)], sl[(j, line)]]
            ej += [sl[(j, line)], sl[(i, line)]]
            ew += [w, w]
    by_station = {}
    for (s, _line), nid in sl.items():
        by_station.setdefault(s, []).append(nid)
    for s, nodes in by_station.items():
        for p in nodes:
            for q in nodes:
                if p != q:
                    ei.append(p)
                    ej.append(q)
                    ew.append(RG.SUB_TRANSFER_S)
    n = 2 * S + len(sl)
    a, b, w = np.array(ei, np.int64), np.array(ej, np.int64), np.array(ew, np.float64)
    o = np.lexsort((b, a))
    owner = np.concatenate([np.arange(S), np.arange(S), np.zeros(len(sl), np.int64)])
    for (s, _line), nid in sl.items():
        owner[nid] = s
    return {"S": S, "x": x, "z": z, "start": np.searchsorted(a[o], np.arange(n + 1)).tolist(),
            "nbr": b[o].tolist(), "w": w[o].tolist(), "owner": owner.tolist()}
