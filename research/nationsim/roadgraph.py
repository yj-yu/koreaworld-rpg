"""Build time road and subway graph for the travel time table (ESTIMATED speeds; needs scipy, never imported at run
time). The run time side is travel.py; the build entry point is build_travel.py.

Inputs (all already in the repo, read only):
- public/korea/r_{gx}_{gz}.bin: nationwide road macro tiles outside Seoul (SKRR, deflate-raw, 16 km = 32 x 32 chunks
  of 500 m; writer scripts/build-korea-roads.mjs, reader src/korea-stream.js). Source: Ministry of the Interior and
  Safety road name address map TL_SPRD_MANAGE (KOGL Type 1), lines simplified (Douglas Peucker 0.75 m) and split per
  500 m chunk. Class: 0 expressway (ROA_CLS_SE 1), 1 daero (2), 2 ro at least 20 m wide, 3 other ro or gil at least
  8 m, 4 narrow gil. Routed motorways and ramps use OSM topology and NGII survey inputs via scripts/lib/motorways.mjs.
  Chunks that hold Seoul chunk data are left out (Seoul comes from public/chunks).
- public/chunks/c_{tx}_{tz}.bin: Seoul 500 m chunks (SEOU, src/chunk-decode.js decodeChunk; built by
  scripts/build-chunks.mjs from OpenStreetMap via Overture, ODbL). Road classes 0 motorway or trunk, 1 primary,
  2 secondary, 3 tertiary, 4 residential, 5 service; 6 footway, 7 path, 8 waterway are not roads for cars and are
  skipped. Tunnels are not in the chunks:
- public/data/tunnel-roads.json: Seoul tunnel and underpass carriageways ([class, width, x0, z0, ...] in meters,
  scripts/add-tunnel-map-roads.mjs, from OSM via Overture).
- public/data/subway-stations.json: Seoul subway stations (307, OSM via Overture ODbL and Wikidata CC0) with the
  station links of every line.
- research/nationsim/data/capacity_1km.npz: built density per 1 km cell, used to blend urban and rural speeds.

Method (see README "Travel times"): segments are joined at shared vertices (coordinates quantised to 0.1 m);
dangling endpoints are snapped to a segment of another road within 5 m (the simplified national lines lose the
junction vertex where a straight road passes a T junction), and across the Seoul / national data border to a vertex
of the other source within 80 m. Each 1 km cell splits into the connected components of its own road pieces (so a
cell cut by a river without a bridge gives two nodes); a node sits at the length weighted centroid of its
component, and two nodes are linked by every road segment that crosses their cell border, with time =
(|rep_a - a| + |a b| + |b - rep_b|) / class speed. Exact shortest times on this node graph (scipy Dijkstra) are then
compressed into the tables of travel.py.
"""
from __future__ import annotations

import json
import math
import struct
import time
from pathlib import Path

import numpy as np

from .bake_io import read_macro, tile_jobs

REPO = Path(__file__).resolve().parents[2]
CHUNK = 500
CELL = 1000
GX0, GZ0, NX, NZ = -230, -130, 680, 640           # 1 km cell grid (same as traffic.TrafficParams)
SKRR_MAGIC = 0x52524B53
SEOU_MAGIC = 0x554F4553
RFLAG_ONEWAY = 2          # src/chunk-decode.js, travel in the order of the points
REGIONAL_ROUTED = 48      # SKRR only, both bits mark routed carriageways and ramps
ROUTED = 3                # internal source alongside national (0), Seoul (1) and tunnels (2)

# Door to door network speeds in km/h per road class, (urban, rural). ASSUMED: urban values follow the order of the
# Seoul TOPIS daytime averages (urban expressways about 50, arterials about 20 to 25 km/h, city wide about 23);
# rural values are typical free flow averages including junctions. Class 0 expressway or urban expressway, 1 daero /
# primary, 2 wide ro / secondary, 3 ro / tertiary, 4 gil / residential, 5 service, 6 national expressway (the
# national tiles; congestion near cities comes from traffic.py, not from these free flow values).
SPEED_KMH = ((50.0, 90.0), (24.0, 60.0), (22.0, 50.0), (20.0, 40.0), (15.0, 30.0), (10.0, 20.0), (80.0, 95.0))
URBAN_DENS = (500.0, 5000.0)    # raw residents + jobs per km2: rural below, urban above, log blend between
SNAP_M = 5.0
IC_M = 30.0
GAP_M = 500.0
IC_EXTRA_M = 1000.0
BORDER_M = 80.0
TUNNEL_SNAP_M = 30.0
MAX_SEG_M = 250.0


def _now():
    return time.perf_counter()


# --------------------------------------------------------------------------------------------- readers
def _national_slot(raw, start, end, tx, tz):
    """Decode a nonempty SKRR slot for both the nationwide bake and the on-demand street graph."""
    if not 4104 <= start < start + 2 <= end <= len(raw):
        raise ValueError(f"invalid SKRR slot bounds at {tx}, {tz}")
    org = np.array([(tx * CHUNK + 250) * 10, (tz * CHUNK + 250) * 10], np.int64)
    count = struct.unpack_from("<H", raw, start)[0]
    o = start + 2
    for _ in range(count):
        if o + 6 > end:
            raise ValueError(f"incomplete SKRR road at {tx}, {tz}")
        c, flags, _w, k = struct.unpack_from("<BBHH", raw, o)
        o += 6
        if k < 2 or o + k * 4 > end:
            raise ValueError(f"invalid SKRR polyline at {tx}, {tz}")
        p = np.frombuffer(raw, "<i2", k * 2, o).reshape(-1, 2).astype(np.int64) + org
        o += k * 4
        yield (6 if c == 0 else min(c, 4), p, bool(flags & RFLAG_ONEWAY),
               (flags & REGIONAL_ROUTED) == REGIONAL_ROUTED)
    if o != end:
        raise ValueError(f"unexpected SKRR payload at {tx}, {tz}")


def read_national(repo: Path = REPO, oneway: bool = False, *, topology: bool = False):
    """Points (int64 decimeters), road id per point and class per road. Optionally include direction
    and a mask of mapped carriageways whose junctions must use shared vertices."""
    atlas = json.loads((repo / "public/data/korea-atlas.json").read_text("utf8"))
    rt = atlas["rTiles"]
    pts, rid, cls, ow, routed = [], [], [], [], []
    for path, gx, gz in tile_jobs(repo, rt, "r", atlas_order=True):
        raw, offs = read_macro(path, SKRR_MAGIC)
        for sl, (o, e) in enumerate(zip(offs, offs[1:])):
            if o == e:
                continue
            tx, tz = gx * 32 + (sl & 31), gz * 32 + (sl >> 5)
            for c, p, one, mapped in _national_slot(raw, o, e, tx, tz):
                pts.append(p)
                rid.append(np.full(len(p), len(cls), np.int64))
                cls.append(c)
                ow.append(one and oneway)
                routed.append(mapped)
    out = np.concatenate(pts), np.concatenate(rid), np.array(cls, np.int8)
    if topology:
        return (*out, np.array(ow, bool), np.array(routed, bool))
    return (*out, np.array(ow, bool)) if oneway else out


def seoul_chunk_keys(repo: Path = REPO) -> set:
    directory = repo / "public/chunks"
    manifest = json.loads((directory / "manifest.json").read_text("utf8"))["chunks"]
    paths = {f.name: f for f in directory.glob("c_*.bin")}
    if not manifest or len(paths) != len(manifest) or set(paths) != {entry["file"] for entry in manifest.values()}:
        raise ValueError("Seoul road chunks do not match public/chunks/manifest.json")
    for key, entry in manifest.items():
        tx, tz = entry["tx"], entry["tz"]
        if key != f"{tx},{tz}" or entry["file"] != f"c_{tx}_{tz}.bin":
            raise ValueError(f"{key}: coordinates differ from the Seoul chunk manifest")
        path = paths[entry["file"]]
        if path.stat().st_size != entry["bytes"]:
            raise ValueError(f"{path}: size differs from public/chunks/manifest.json")
    return {(entry["tx"], entry["tz"]) for entry in manifest.values()}


def _seoul_roads(path):
    """Decode SEOU roads identically at bake time and for the live street graph."""
    raw = path.read_bytes()
    if len(raw) < 20:
        raise ValueError(f"{path.name}: truncated SEOU header")
    magic, version, tx, tz, bc, rc = struct.unpack_from("<IHhhHH", raw)
    if magic != SEOU_MAGIC or version != 1 or path.name != f"c_{tx}_{tz}.bin":
        raise ValueError(f"{path.name}: invalid SEOU chunk header")
    org = np.array([(tx * CHUNK + 250) * 10, (tz * CHUNK + 250) * 10], np.int64)
    o = 20
    for i in range(bc + rc):
        if o + 6 > len(raw):
            raise ValueError(f"{path.name}: incomplete SEOU record {i}")
        c, flags, _w, k = struct.unpack_from("<BBHH", raw, o)
        o += 6
        # The chunk writer retains single-point placeholders to keep record indices stable.
        if k == 0 or o + 4 * k > len(raw):
            raise ValueError(f"{path.name}: invalid SEOU points at record {i}")
        if i >= bc and c <= 5:
            p = np.frombuffer(raw, "<i2", k * 2, o).reshape(-1, 2).astype(np.int64) + org
            yield c, p, bool(flags & RFLAG_ONEWAY)
        o += 4 * k
    if o != len(raw):
        raise ValueError(f"{path.name}: unexpected SEOU payload")


def read_seoul(repo: Path = REPO, oneway: bool = False):
    """Seoul chunks with optional OSM direction flags in polyline order."""
    pts, rid, cls, ow = [], [], [], []
    for path in sorted((repo / "public/chunks").glob("c_*.bin")):
        for c, p, one in _seoul_roads(path):
            pts.append(p)
            rid.append(np.full(len(p), len(cls), np.int64))
            cls.append(c)
            ow.append(one)
    out = np.concatenate(pts), np.concatenate(rid), np.array(cls, np.int8)
    return (*out, np.array(ow, bool)) if oneway else out


def read_tunnels(repo: Path = REPO):
    rows = json.loads((repo / "public/data/tunnel-roads.json").read_text("utf8"))
    pts, rid, cls = [], [], []
    for r, row in enumerate(rows):
        p = np.round(np.array(row[2:], np.float64).reshape(-1, 2) * 10).astype(np.int64)
        pts.append(p)
        rid.append(np.full(len(p), r, np.int64))
        cls.append(min(int(row[0]), 5))
    return np.concatenate(pts), np.concatenate(rid), np.array(cls, np.int8)


# --------------------------------------------------------------------------------------------- graph
def _seglen(P, u, v):
    # Decimetre deltas on this grid fit exactly when squared. Avoid platform-specific
    # hypot rounding that can flip a shortest path between collinear road vertices.
    d = (P[u] - P[v]).astype(np.float64)
    return np.sqrt(d[:, 0] ** 2 + d[:, 1] ** 2) * 0.1


def _segments(sources):
    """sources: list of (pts, rid, cls). Returns vertex coords P (int64 dm, unique), u, v, cls, src per segment."""
    return _segments_dir(sources)[:5]


def _segments_dir(sources):
    """As _segments, plus the allowed directions per segment (u < v): bit 0 u -> v, bit 1 v -> u (3: both). A source
    may carry a fourth array, one way per road (travel in the order of its points); duplicate segments (same
    unordered pair) keep the fastest class and the union of their directions."""
    allp, segs = [], []
    base = 0
    for s, src_ in enumerate(sources):
        pts, rid, cls = src_[:3]
        ok = np.nonzero(rid[1:] == rid[:-1])[0]
        ow = src_[3][rid[ok]] if len(src_) > 3 else np.zeros(ok.shape[0], bool)
        source = np.full(ok.shape[0], s, np.int8)
        if len(src_) > 4:
            source[src_[4][rid[ok]]] = ROUTED
        segs.append((ok + base, ok + 1 + base, cls[rid[ok]], source, ow))
        allp.append(pts)
        base += pts.shape[0]
    allp = np.concatenate(allp)
    key = (allp[:, 0] + (1 << 23)) * (1 << 24) + (allp[:, 1] + (1 << 23))
    uk, inv = np.unique(key, return_inverse=True)
    P = np.stack([uk // (1 << 24) - (1 << 23), uk % (1 << 24) - (1 << 23)], 1)
    u = inv[np.concatenate([s[0] for s in segs])]
    v = inv[np.concatenate([s[1] for s in segs])]
    cls = np.concatenate([s[2] for s in segs])
    src = np.concatenate([s[3] for s in segs])
    ow = np.concatenate([s[4] for s in segs])
    keep = u != v
    u, v, cls, src, ow = u[keep], v[keep], cls[keep], src[keep], ow[keep]
    mask = np.where(ow, np.where(u < v, 1, 2), 3).astype(np.int8)
    # drop duplicate segments (same unordered pair), keep the fastest class
    a, b = np.minimum(u, v), np.maximum(u, v)
    order = np.lexsort((cls, b, a))
    a, b, cls, src, mask = a[order], b[order], cls[order], src[order], mask[order]
    first = np.ones(a.shape[0], bool)
    first[1:] = (a[1:] != a[:-1]) | (b[1:] != b[:-1])
    m = np.zeros(int(first.sum()), np.int8)
    np.bitwise_or.at(m, np.cumsum(first) - 1, mask)
    return P, a[first], b[first], cls[first], src[first], m


def _snap_to_segments(P, u, v, cls, vsrc, dangling, tol_m, mask=None, source=None):
    """Connector edges from dangling vertices to the nearest segment (not incident to them) within tol_m. A connector
    joins the dangling vertex d to both ends of the segment: length |d p| + |p end| (p = projection). Returns
    (cu, cv, clen, ccls), with mask (directions per segment, bit 0 u -> v, bit 1 v -> u) also the directions of
    every connector (bit 0 cu -> cv): d -> u runs p -> u on the segment, so it needs v -> u, and so on."""
    tol = tol_m * 10.0
    G = 400.0                                   # hash cell, decimeters (40 m)
    # pieces of at most 20 m for hashing
    L = _seglen(P, u, v) * 10.0
    k = np.maximum(1, np.ceil(L / 200.0)).astype(np.int64)
    seg = np.repeat(np.arange(u.shape[0]), k)
    j = np.arange(seg.shape[0]) - np.repeat(np.cumsum(k) - k, k)
    t = (j + 0.5) / k[seg]
    pa, pb = P[u].astype(np.float64), P[v].astype(np.float64)
    mx = pa[seg, 0] + (pb[seg, 0] - pa[seg, 0]) * t
    mz = pa[seg, 1] + (pb[seg, 1] - pa[seg, 1]) * t
    hk = np.floor(mx / G).astype(np.int64) * 1_000_003 + np.floor(mz / G).astype(np.int64)
    tgt = (cls[seg] != 0) & (cls[seg] != 6)                         # never snap onto an expressway (access only at interchanges)
    if source is not None:
        tgt &= source[seg] != ROUTED   # a nearby ramp is accessible only at a mapped junction
    hk, seg = hk[tgt], seg[tgt]
    order = np.argsort(hk, kind="stable")
    hks, segs = hk[order], seg[order]
    dx, dz = P[dangling, 0].astype(np.float64), P[dangling, 1].astype(np.float64)
    gx, gz = np.floor(dx / G).astype(np.int64), np.floor(dz / G).astype(np.int64)
    cand_d, cand_s = [], []
    for ox in (-1, 0, 1):
        for oz in (-1, 0, 1):
            q = (gx + ox) * 1_000_003 + (gz + oz)
            lo = np.searchsorted(hks, q, "left")
            hi = np.searchsorted(hks, q, "right")
            cnt = hi - lo
            di = np.repeat(np.arange(dangling.shape[0]), cnt)
            off = np.arange(di.shape[0]) - np.repeat(np.cumsum(cnt) - cnt, cnt)
            cand_d.append(di)
            cand_s.append(segs[np.repeat(lo, cnt) + off])
    cd, cs = np.concatenate(cand_d), np.concatenate(cand_s)
    key = np.unique(cd * np.int64(u.shape[0]) + cs)
    cd, cs = key // u.shape[0], key % u.shape[0]
    dv = dangling[cd]
    ok = (u[cs] != dv) & (v[cs] != dv)
    cd, cs, dv = cd[ok], cs[ok], dv[ok]
    ax, az = pa[cs, 0], pa[cs, 1]
    ex, ez = pb[cs, 0] - ax, pb[cs, 1] - az
    px, pz = P[dv, 0] - ax, P[dv, 1] - az
    l2 = np.maximum(ex * ex + ez * ez, 1e-9)
    tt = np.clip((px * ex + pz * ez) / l2, 0.0, 1.0)
    qx, qz = ax + ex * tt, az + ez * tt
    # Compare squared distances in the original decimetre frame. Only the winning projections
    # need square roots. Keep the lower segment index on ties, including collinear overlaps.
    d2 = (P[dv, 0] - qx) ** 2 + (P[dv, 1] - qz) ** 2
    ok = np.flatnonzero(d2 <= tol * tol)
    order = ok[np.lexsort((cs[ok], d2[ok], cd[ok]))]
    first = np.ones(order.shape[0], bool)
    first[1:] = cd[order[1:]] != cd[order[:-1]]
    idx = order[first]
    cs, dv, dist, qx, qz = cs[idx], dv[idx], np.sqrt(d2[idx]), qx[idx], qz[idx]
    la = (dist + np.sqrt((qx - pa[cs, 0]) ** 2 + (qz - pa[cs, 1]) ** 2)) * 0.1
    lb = (dist + np.sqrt((qx - pb[cs, 0]) ** 2 + (qz - pb[cs, 1]) ** 2)) * 0.1
    cu = np.concatenate([dv, dv])
    cv = np.concatenate([u[cs], v[cs]])
    out = cu, cv, np.concatenate([la, lb]), np.concatenate([cls[cs], cls[cs]])
    if mask is None:
        return out
    m = mask[cs]
    swap = ((m & 1) << 1) | ((m & 2) >> 1)
    return (*out, np.concatenate([swap, m]).astype(np.int8))


def _nearest_vertex(P, dangling, targets, tol_m):
    from scipy.spatial import cKDTree
    if dangling.shape[0] == 0 or targets.shape[0] == 0:
        return np.zeros(0, np.int64), np.zeros(0, np.int64), np.zeros(0)
    tree = cKDTree(P[targets].astype(np.float64))
    d, i = tree.query(P[dangling].astype(np.float64), k=1, distance_upper_bound=tol_m * 10.0)
    ok = np.isfinite(d)
    return dangling[ok], targets[i[ok]], d[ok] * 0.1


def urban_factor(repo: Path = REPO):
    """Per 1 km grid cell (flat index tz * NX + tx), 0 rural .. 1 urban, from the capacity table (ESTIMATED)."""
    from . import capacity
    cells = capacity.load(repo / "research/nationsim/data/capacity_1km.npz")
    f = np.zeros(NX * NZ, np.float64)
    if cells is None:
        return f
    dens = np.maximum(cells.res + cells.jobs, 1.0)
    lo, hi = math.log10(URBAN_DENS[0]), math.log10(URBAN_DENS[1])
    u = np.clip((np.log10(dens) - lo) / (hi - lo), 0.0, 1.0)
    ix = (cells.tz - GZ0) * NX + (cells.tx - GX0)
    ok = (cells.tx >= GX0) & (cells.tx < GX0 + NX) & (cells.tz >= GZ0) & (cells.tz < GZ0 + NZ)
    f[ix[ok]] = u[ok]
    return f


def cell_of(X, Z):
    """Flat 1 km cell index of decimeter coordinates (clipped to the grid)."""
    tx = np.clip(np.floor_divide(X, CELL * 10) - GX0, 0, NX - 1)
    tz = np.clip(np.floor_divide(Z, CELL * 10) - GZ0, 0, NZ - 1)
    return tz * NX + tx


def speed_ms(cls, urban):
    s = np.array(SPEED_KMH, np.float64) / 3.6
    return s[cls, 1] + (s[cls, 0] - s[cls, 1]) * urban


def build_graph(repo: Path = REPO, verbose: bool = True, oneway: bool = True):
    """Road node graph. Returns dict with node arrays (x, z meters, cell, length), edges (i, j, seconds) and
    stats. Edges ei < ej are undirected (the fastest crossing segment of the pair, as without one way). With oneway
    (one way flags in the Seoul chunks and SKRR tiles) also directed edges di -> dj (the fastest crossing segment that allows
    that direction; ds seconds, dxa, dxb its ends in di's and dj's cell, dseg its id; sel the id of the undirected
    edge's segment), used by build_tables and build_paths. Within a cell one way is ignored (the cell's road
    pieces form the node), only segments crossing a cell border are directed."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    log = print if verbose else (lambda *a, **k: None)
    t0 = _now()
    sk = seoul_chunk_keys(repo)
    nat = read_national(repo, oneway=oneway, topology=True)
    seo, tun = read_seoul(repo, oneway=oneway), read_tunnels(repo)
    log(f"[travel] read roads: national {nat[0].shape[0]} pts, Seoul {seo[0].shape[0]} pts, tunnels "
        f"{tun[0].shape[0]} pts ({_now() - t0:.1f} s)")
    P, u, v, cls, src, em = _segments_dir([nat, seo, tun])      # em: directions per segment (3 both)
    nV = P.shape[0]
    # Shared vertices connect normally. Routed-only vertices do not get proximity links.
    vsrc = np.full(nV, ROUTED, np.int8)
    np.minimum.at(vsrc, u, src)
    np.minimum.at(vsrc, v, src)
    deg = np.bincount(u, minlength=nV) + np.bincount(v, minlength=nV)
    dangling = np.nonzero(deg == 1)[0]
    log(f"[travel] {nV} vertices, {u.shape[0]} segments, {dangling.shape[0]} dangling ends ({_now() - t0:.1f} s)")
    L = _seglen(P, u, v)
    # 1) snap dangling ends onto other segments of the same source
    cu, cv, cl, cc, cm = _snap_to_segments(P, u, v, cls, vsrc, dangling[vsrc[dangling] < 2], SNAP_M, em, src)
    n_oneway = int((em != 3).sum())
    log(f"[travel] snapped {cu.shape[0] // 2} dangling ends to segments within {SNAP_M} m ({_now() - t0:.1f} s)")
    # 2) Seoul / national border: dangling ends near the other source's chunks -> nearest vertex of the other source
    ctx, ctz = np.floor_divide(P[:, 0], CHUNK * 10), np.floor_divide(P[:, 1], CHUNK * 10)
    near_seoul = np.zeros(nV, bool)
    near_out = np.zeros(nV, bool)
    skarr = np.array(sorted(sk), np.int64)
    skey = np.sort(skarr[:, 0] * 100_003 + skarr[:, 1])

    def in_seoul(tx, tz):
        k = tx * 100_003 + tz
        i = np.clip(np.searchsorted(skey, k), 0, skey.shape[0] - 1)
        return skey[i] == k
    for ox in (-1, 0, 1):
        for oz in (-1, 0, 1):
            s = in_seoul(ctx + ox, ctz + oz)
            near_seoul |= s
            near_out |= ~s
    band = near_seoul & near_out
    ext = []
    for a, b in ((0, 1), (1, 0)):
        d = dangling[(vsrc[dangling] == a) & band[dangling]]
        tg = np.nonzero((vsrc == b) & band)[0]
        ext.append(_nearest_vertex(P, d, tg, BORDER_M))
    # 3) tunnels -> Seoul roads
    d = dangling[vsrc[dangling] == 2]
    ext.append(_nearest_vertex(P, d, np.nonzero(vsrc == 1)[0], TUNNEL_SNAP_M))
    # Proximity access is an estimate only for old address-map expressways without mapped
    # junctions. A nearby street under a routed motorway is not an interchange.
    ex_v = np.zeros(nV, bool)
    ot_v = np.zeros(nV, bool)
    nat0 = (src == 0) & (cls == 6)
    ex_v[u[nat0]] = ex_v[v[nat0]] = True
    nat1 = (src == 0) & (cls != 6)
    ot_v[u[nat1]] = ot_v[v[nat1]] = True
    ia, ib, il = _nearest_vertex(P, np.nonzero(ex_v & ~ot_v)[0], np.nonzero(ot_v)[0], IC_M)
    ext.append((ia, ib, il + IC_EXTRA_M))
    log(f"[travel] expressway access links {ia.shape[0]}")
    bu = np.concatenate([e[0] for e in ext])
    bv = np.concatenate([e[1] for e in ext])
    bl = np.concatenate([e[2] for e in ext])
    log(f"[travel] border links {sum(e[0].shape[0] for e in ext[:2])}, tunnel links {ext[2][0].shape[0]}")
    u = np.concatenate([u, cu, bu])
    v = np.concatenate([v, cv, bv])
    L = np.concatenate([L, cl, bl])
    cls = np.concatenate([cls, cc, np.full(bu.shape[0], 4, np.int8)])
    em = np.concatenate([em, cm, np.full(bu.shape[0], 3, np.int8)])     # links: both ways
    # 4) split long segments so that a segment never skips a cell
    k = np.maximum(1, np.ceil(L / MAX_SEG_M)).astype(np.int64)
    long_ = np.nonzero(k > 1)[0]
    if long_.shape[0]:
        kk = k[long_]
        total_new = int((kk - 1).sum())
        newid = nV + np.arange(total_new)
        seg = np.repeat(long_, kk - 1)
        j = np.arange(total_new) - np.repeat(np.cumsum(kk - 1) - (kk - 1), kk - 1) + 1
        t = j / k[seg]
        pa, pb = P[u[seg]].astype(np.float64), P[v[seg]].astype(np.float64)
        newP = np.round(pa + (pb - pa) * t[:, None]).astype(np.int64)
        P = np.concatenate([P, newP])
        # chain per long segment: u, new points..., v
        off = np.cumsum(kk + 1) - (kk + 1)
        ids = np.empty(int((kk + 1).sum()), np.int64)
        interior = np.ones(ids.shape[0], bool)
        interior[off] = False
        interior[off + kk] = False
        ids[off] = u[long_]
        ids[off + kk] = v[long_]
        ids[interior] = newid
        has_next = np.ones(ids.shape[0], bool)
        has_next[off + kk] = False
        pi = np.nonzero(has_next)[0]
        cu2, cv2 = ids[pi], ids[pi + 1]
        segpar = np.repeat(long_, kk)
        keep = np.ones(u.shape[0], bool)
        keep[long_] = False
        u = np.concatenate([u[keep], cu2])
        v = np.concatenate([v[keep], cv2])
        cls = np.concatenate([cls[keep], cls[segpar]])
        em = np.concatenate([em[keep], em[segpar]])                    # the chain runs u -> v like its segment
        L = np.concatenate([L[keep], L[segpar] / k[segpar]])
        nV = P.shape[0]
    # 5) components of each cell's own pieces
    cellv = cell_of(P[:, 0], P[:, 1])
    intra = cellv[u] == cellv[v]
    A = coo_matrix((np.ones(int(intra.sum()), np.int8), (u[intra], v[intra])), shape=(nV, nV)).tocsr()
    ncomp, comp = connected_components(A, directed=False)
    del A
    # length weighted centroid (class 0 pieces weigh little for access, but count for the centroid)
    w = np.zeros(nV)
    np.add.at(w, u[intra], L[intra] * 0.5)
    np.add.at(w, v[intra], L[intra] * 0.5)
    w = np.maximum(w, 1e-3)
    sw = np.bincount(comp, w, ncomp)
    cx = np.bincount(comp, w * P[:, 0], ncomp) / sw * 0.1
    cz = np.bincount(comp, w * P[:, 1], ncomp) / sw * 0.1
    ccell = np.zeros(ncomp, np.int64)
    ccell[comp] = cellv
    acc_w = np.where((cls[intra] == 0) | (cls[intra] == 6), 0.05, 1.0) * L[intra]
    clen = np.bincount(comp[u[intra]], acc_w, ncomp)
    # crossing segments -> node edges
    cr = ~intra
    a, b = u[cr], v[cr]
    urban = urban_factor(repo)
    spd = speed_ms(cls[cr], 0.5 * (urban[cellv[a]] + urban[cellv[b]]))
    ra = np.hypot(P[a, 0] * 0.1 - cx[comp[a]], P[a, 1] * 0.1 - cz[comp[a]])
    rb = np.hypot(P[b, 0] * 0.1 - cx[comp[b]], P[b, 1] * 0.1 - cz[comp[b]])
    sec = (ra + L[cr] + rb) / spd
    ea, eb = comp[a], comp[b]
    used = np.zeros(ncomp, bool)
    used[ea] = True
    used[eb] = True
    nid = np.full(ncomp, -1, np.int64)
    nid[used] = np.arange(int(used.sum()))
    ea, eb = nid[ea], nid[eb]
    lo, hi = np.minimum(ea, eb), np.maximum(ea, eb)
    xa = np.where((ea <= eb)[:, None], P[a], P[b])     # crossing segment end in lo's cell (dm), for roadpath
    xb = np.where((ea <= eb)[:, None], P[b], P[a])
    order = np.lexsort((sec, hi, lo))
    first = np.ones(lo.shape[0], bool)
    first[1:] = (lo[order][1:] != lo[order][:-1]) | (hi[order][1:] != hi[order][:-1])
    sel = order[first]                                   # crossing segment of every undirected edge
    lo, hi, sec, xa, xb = lo[sel], hi[sel], sec[sel], xa[sel], xb[sel]
    if oneway:
        # directed: per ordered node pair the fastest crossing segment allowing that direction (ties: the lower
        # segment id, as the undirected choice above, so the undirected edge's segment is the directed choice for
        # every direction it allows)
        m = em[cr]
        f, r_ = np.nonzero(m & 1)[0], np.nonzero(m & 2)[0]
        di, dj = np.concatenate([ea[f], eb[r_]]), np.concatenate([eb[f], ea[r_]])
        dseg = np.concatenate([f, r_])
        dxa, dxb = np.concatenate([P[a][f], P[b][r_]]), np.concatenate([P[b][f], P[a][r_]])
        ds = ((ra + L[cr] + rb) / spd)[dseg]
        o = np.lexsort((dseg, ds, dj, di))
        first = np.ones(o.shape[0], bool)
        first[1:] = (di[o][1:] != di[o][:-1]) | (dj[o][1:] != dj[o][:-1])
        o = o[first]
        di, dj, ds, dxa, dxb, dseg = di[o], dj[o], ds[o], dxa[o], dxb[o], dseg[o]
    # data gaps: a fragment whose nearest node of the largest network is within GAP_M gets one link (local street
    # speed, straight x 1.3). Islands without a bridge are farther away and stay separate (ferry estimate at run time)
    xs, zs = cx[used], cz[used]
    nn = xs.shape[0]
    _, lab = connected_components(coo_matrix((np.ones(lo.shape[0]), (lo, hi)), shape=(nn, nn)), directed=False)
    big = np.argmax(np.bincount(lab))
    from scipy.spatial import cKDTree
    # A fragment may cross a controlled road without a junction. Require a non-routed
    # vertex at each end of a gap estimate. Split points added above have no source tag.
    local = np.zeros(ncomp, bool)
    local[comp[:len(vsrc)][vsrc != ROUTED]] = True
    mainn = np.nonzero((lab == big) & local[used])[0]
    other = np.nonzero((lab != big) & local[used])[0]
    gap_links = 0
    if other.shape[0] and mainn.shape[0]:
        dd, ii = cKDTree(np.stack([xs[mainn], zs[mainn]], 1)).query(np.stack([xs[other], zs[other]], 1))
        o = np.lexsort((other, dd, lab[other]))
        first = np.ones(o.shape[0], bool)
        first[1:] = lab[other][o][1:] != lab[other][o][:-1]
        o = o[first]
        o = o[dd[o] <= GAP_M]
        ga, gb = other[o], mainn[ii[o]]
        gs = dd[o] * 1.3 / speed_ms(np.full(o.shape[0], 4), 0.5 * (urban[ccell[used][ga]] + urban[ccell[used][gb]]))
        lo, hi = np.concatenate([lo, np.minimum(ga, gb)]), np.concatenate([hi, np.maximum(ga, gb)])
        ca = np.round(np.stack([xs, zs], 1) * 10.0).astype(np.int64)     # gap link: straight between the centroids
        xa = np.concatenate([xa, ca[np.minimum(ga, gb)]])
        xb = np.concatenate([xb, ca[np.maximum(ga, gb)]])
        sec = np.concatenate([sec, gs])
        gap_links = int(o.shape[0])
        if oneway:                                       # gap links: both ways, segment id -1 - k
            gid = -1 - np.arange(o.shape[0])
            sel = np.concatenate([sel, gid])
            di, dj = np.concatenate([di, ga, gb]), np.concatenate([dj, gb, ga])
            ds = np.concatenate([ds, gs, gs])
            dxa, dxb = np.concatenate([dxa, ca[ga], ca[gb]]), np.concatenate([dxb, ca[gb], ca[ga]])
            dseg = np.concatenate([dseg, gid, gid])
    log(f"[travel] fragment links {gap_links}")
    repaired = 0
    if oneway:
        di, dj, ds, dxa, dxb, dseg, repaired = _repair_oneway(nn, di, dj, ds, dxa, dxb, dseg)
        log(f"[travel] one way: {repaired} directed edges added both ways (nodes a one way trap)")
    # sub cell (500 m) access length per node, for the position -> node lookup
    sub_of = lambda X, Z: (np.floor_divide(Z, CHUNK * 10) - 2 * GZ0) * (2 * NX) + (np.floor_divide(X, CHUNK * 10) - 2 * GX0)  # noqa: E731
    mid = (P[u[intra]] + P[v[intra]]) // 2
    sub = sub_of(mid[:, 0], mid[:, 1])
    node_of_piece = nid[comp[u[intra]]]
    okp = node_of_piece >= 0
    stats = {"vertices": int(nV), "segments": int(u.shape[0]), "dangling": int(dangling.shape[0]),
             "routed_segments": int((src == ROUTED).sum()),
             "snapped": int(cu.shape[0] // 2), "border_links": int(sum(e[0].shape[0] for e in ext[:2])),
             "tunnel_links": int(ext[2][0].shape[0]), "expressway_links": int(ext[3][0].shape[0]), "components": int(ncomp), "nodes": int(used.sum()),
             "edges": int(lo.shape[0]), "fragment_links": gap_links, "build_graph_s": round(_now() - t0, 1)}
    out = {"x": cx[used], "z": cz[used], "cell": ccell[used], "len": clen[used], "ei": lo, "ej": hi, "es": sec,
           "piece_sub": sub[okp], "piece_node": node_of_piece[okp], "piece_w": acc_w[okp], "stats": stats,
           "ex_a": xa, "ex_b": xb}
    if oneway:
        o = np.lexsort((dj, di))
        out.update(di=di[o], dj=dj[o], ds=ds[o], dxa=dxa[o], dxb=dxb[o], dseg=dseg[o], sel=sel)
        key = np.minimum(di, dj) * np.int64(nn) + np.maximum(di, dj)
        uk, cnt = np.unique(key, return_counts=True)
        stats.update(oneway_segments=n_oneway, directed_edges=int(di.shape[0]),
                     one_way_edges=int((cnt == 1).sum()), oneway_repaired=repaired)
    log(f"[travel] graph: {stats}")
    return out


def _repair_oneway(n, di, dj, ds, dxa, dxb, dseg, rounds=8):
    """One way flags with gaps (a carriageway whose continuation is missing, a cell piece reached only one way)
    leave nodes that can be entered but not left or the reverse. Every node outside the largest strongly connected
    component of its weakly connected component gets the reverse of each of its one way edges (same segment and
    time), until none is left (or rounds). Returns the edges (sorted by di, dj) and the number added."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    added = 0
    for _ in range(rounds):
        A = coo_matrix((np.ones(di.shape[0]), (di, dj)), shape=(n, n)).tocsr()
        _, wl = connected_components(A, directed=False)
        _, sl = connected_components(A, directed=True, connection="strong")
        # largest strong component per weak component (ties: lower label)
        ss = np.bincount(sl)
        o = np.lexsort((sl, -ss[sl], wl))
        first = np.ones(n, bool)
        first[1:] = wl[o][1:] != wl[o][:-1]
        main_s = np.full(wl.max() + 1, -1, np.int64)
        main_s[wl[o][first]] = sl[o][first]
        trap = sl != main_s[wl]
        if not trap.any():
            break
        key = di * np.int64(n) + dj
        rkey = dj * np.int64(n) + di
        have = np.isin(rkey, key)
        m = (trap[di] | trap[dj]) & ~have
        if not m.any():
            break
        di, dj = np.concatenate([di, dj[m]]), np.concatenate([dj, di[m]])
        ds, dseg = np.concatenate([ds, ds[m]]), np.concatenate([dseg, dseg[m]])
        dxa, dxb = np.concatenate([dxa, dxb[m]]), np.concatenate([dxb, dxa[m]])
        added += int(m.sum())
    o = np.lexsort((dj, di))
    return di[o], dj[o], ds[o], dxa[o], dxb[o], dseg[o], added


# --------------------------------------------------------------------------------------------- tables
R_LOCAL = 2                  # local exact window: cells within Chebyshev distance 2 (5 x 5)
LOCAL_UNIT_S = 16.0          # u8 units of the local table (255 = 68 min or more)
LOCAL_LIMIT_S = 3600.0       # Dijkstra limit of the local pass
Z2, W2 = 2, 3                # 2 km zones, window +-3 zones
Z4, W4 = 4, 6                # 4 km zones, window +-6 zones
Z16 = 16                     # 16 km zones, all pairs
K_LOG_MIN, K_LOG_MAX = math.log(0.02), math.log(4.0)   # seconds per straight meter, u8 log scale (0 = no data)
MIN_PAIR_M = 1500.0          # pairs used to fit the zone ratios
ACC_DETOUR = 1.25            # access from a position to its node: straight distance x detour / local street speed
SUB = 2 * NX, 2 * NZ         # 500 m sub cell grid


def _zone_of(cell, z):
    tx, tz = cell % NX + GX0, cell // NX + GZ0
    return np.floor_divide(tx, z), np.floor_divide(tz, z)


def _q_logk(k):
    q = np.round((np.log(np.maximum(k, 1e-9)) - K_LOG_MIN) / (K_LOG_MAX - K_LOG_MIN) * 254.0) + 1.0
    return np.where(np.isfinite(k) & (k > 0), np.clip(q, 1, 255), 0).astype(np.uint8)


def _sparse_acc(keys, vals):
    """Sum and count of vals per key (deterministic: sorted keys)."""
    if keys.shape[0] == 0:
        return np.zeros(0, np.int64), np.zeros(0), np.zeros(0)
    uk, inv = np.unique(keys, return_inverse=True)
    return uk, np.bincount(inv, vals, uk.shape[0]), np.bincount(inv, None, uk.shape[0])


def _merge_sparse(parts):
    k = np.concatenate([p[0] for p in parts])
    s = np.concatenate([p[1] for p in parts])
    c = np.concatenate([p[2] for p in parts])
    uk, inv = np.unique(k, return_inverse=True)
    return uk, np.bincount(inv, s, uk.shape[0]), np.bincount(inv, c, uk.shape[0])


def _local_job(batch, G):
    from scipy.sparse.csgraph import dijkstra
    D = dijkstra(G["A"], directed=True, indices=batch, limit=LOCAL_LIMIT_S)
    win = G["main_of_cell_win"][batch]                   # [b, 25] main node of the window cells (-1 none)
    rows = np.arange(batch.shape[0])[:, None]
    loc = np.where(win >= 0, D[rows, np.maximum(win, 0)], np.inf)
    to_main = D[np.arange(batch.shape[0]), G["main_of_node"][batch]]
    # 2 km zone ratios
    cand = G["cand"]
    Dc = D[:, cand]
    sx, sz = G["x"][batch], G["z"][batch]
    zx, zz = _zone_of(G["cell"][batch], Z2)
    keys, vals = [], []
    for i in range(batch.shape[0]):
        t = Dc[i]
        ok = np.isfinite(t)
        idx = np.nonzero(ok)[0]
        d = np.hypot(G["cx"][idx] - sx[i], G["cz"][idx] - sz[i])
        dx, dz = G["c2x"][idx] - zx[i], G["c2z"][idx] - zz[i]
        m = (d >= MIN_PAIR_M) & (np.abs(dx) <= W2) & (np.abs(dz) <= W2)
        z0 = (zx[i] - G["z2x0"]) * G["z2nz"] + (zz[i] - G["z2z0"])
        keys.append(z0 * ((2 * W2 + 1) ** 2) + (dx[m] + W2) * (2 * W2 + 1) + (dz[m] + W2))
        vals.append(np.log(t[idx[m]] / d[m]))
    return loc.astype(np.float32), to_main.astype(np.float32), _sparse_acc(np.concatenate(keys), np.concatenate(vals))


def _far_job(batch, G):
    from scipy.sparse.csgraph import dijkstra
    D = dijkstra(G["A"], directed=True, indices=batch)
    Dc = D[:, G["fin"]]
    out4k, out4v, out16k, out16v = [], [], [], []
    for i, s in enumerate(batch):
        t = Dc[i]
        ok = np.isfinite(t)
        idx = np.nonzero(ok)[0]
        d = np.hypot(G["fx"][idx] - G["x"][s], G["fz"][idx] - G["z"][s])
        m = d >= MIN_PAIR_M
        idx, d = idx[m], d[m]
        r = np.log(t[idx] / d)
        sx4, sz4 = _zone_of(G["cell"][s], Z4)
        dx, dz = G["f4x"][idx] - sx4, G["f4z"][idx] - sz4
        w = (np.abs(dx) <= W4) & (np.abs(dz) <= W4)
        z0 = (sx4 - G["z4x0"]) * G["z4nz"] + (sz4 - G["z4z0"])
        out4k.append(z0 * ((2 * W4 + 1) ** 2) + (dx[w] + W4) * (2 * W4 + 1) + (dz[w] + W4))
        out4v.append(r[w])
        sx16, sz16 = _zone_of(G["cell"][s], Z16)
        a = (sx16 - G["z16x0"]) * G["z16nz"] + (sz16 - G["z16z0"])
        b = (G["f16x"][idx] - G["z16x0"]) * G["z16nz"] + (G["f16z"][idx] - G["z16z0"])
        out16k.append(a * G["z16n"] + b)
        out16v.append(r)
    return (_sparse_acc(np.concatenate(out4k), np.concatenate(out4v)),
            _sparse_acc(np.concatenate(out16k), np.concatenate(out16v)))


def _init_worker(fn, data):
    # Each child gets the read-only graph once, including on platforms that use spawn.
    global _worker_fn, _worker_data
    _worker_fn, _worker_data = fn, data


def _run_batch(batch):
    return _worker_fn(batch, _worker_data)


def _pool_map(fn, batches, workers, data):
    import multiprocessing as mp
    if workers <= 1:
        return [fn(batch, data) for batch in batches]
    # Preserve batch order for the floating point reductions. Passing data with each task
    # would copy the full graph for every batch on Windows.
    with mp.get_context().Pool(min(workers, len(batches)), initializer=_init_worker, initargs=(fn, data)) as pool:
        return pool.map(_run_batch, batches, chunksize=1)


def _sym_window(uk, s, c, nzx, nzz, x0, z0, W):
    """Dense [zones, (2W+1)^2] mean of a window table, symmetrised: entry (z, d) also gets (z + d, -d)."""
    S = 2 * W + 1
    nzone = nzx * nzz
    sm = np.zeros(nzone * S * S)
    cn = np.zeros(nzone * S * S)
    sm[uk] = s
    cn[uk] = c
    sm, cn = sm.reshape(nzone, S * S), cn.reshape(nzone, S * S)
    zx, zz = np.divmod(np.arange(nzone), nzz)
    sm2, cn2 = sm.copy(), cn.copy()
    for dx in range(-W, W + 1):
        for dz in range(-W, W + 1):
            k, kr = (dx + W) * S + (dz + W), (-dx + W) * S + (-dz + W)
            tx, tz = zx + dx, zz + dz
            ok = (tx >= 0) & (tx < nzx) & (tz >= 0) & (tz < nzz)
            j = tx[ok] * nzz + tz[ok]
            sm2[ok, k] += sm[j, kr]
            cn2[ok, k] += cn[j, kr]
    return np.where(cn2 > 0, np.exp(sm2 / np.maximum(cn2, 1)), np.nan), cn2


def _zone_grid(z):
    x0, z0 = GX0 // z, GZ0 // z
    return x0, z0, -(-(GX0 + NX) // z) - x0, -(-(GZ0 + NZ) // z) - z0


def _cell_offset(x, t):
    """Node position inside its 1 km cell as uint16 decimeters (run time: x = t * 1000 + off / 10)."""
    return np.clip(np.round((x - t * float(CELL)) * 10.0), 0, 9999).astype(np.uint16)


def build_tables(g: dict, workers: int = 8, verbose: bool = True) -> dict:
    """Compress exact node graph times into the run time tables (see travel.py for the lookup)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    log = print if verbose else (lambda *a, **k: None)
    t0 = _now()
    n = g["x"].shape[0]
    if "di" in g:              # one way: directed edges, unique ordered pairs
        A = coo_matrix((g["ds"], (g["di"], g["dj"])), shape=(n, n)).tocsr()
    else:
        A = coo_matrix((g["es"], (g["ei"], g["ej"])), shape=(n, n)).tocsr()
        A = (A + A.T).tocsr()      # no duplicate (i, j) pairs: edges are unique unordered pairs
    _, comp = connected_components(A, directed=False)
    # candidate access node per 500 m sub cell and main node per 1 km cell (most access weighted road length)
    sub, nd, w = g["piece_sub"], g["piece_node"], g["piece_w"]
    key = sub * np.int64(n) + nd
    uk, inv = np.unique(key, return_inverse=True)
    ws = np.bincount(inv, w)
    s_sub, s_node = uk // n, uk % n
    o = np.lexsort((s_node, -ws, s_sub))
    first = np.ones(o.shape[0], bool)
    first[1:] = s_sub[o][1:] != s_sub[o][:-1]
    sub_ids, sub_cand = s_sub[o][first], s_node[o][first]
    wnode = np.bincount(nd, w, n)
    cell = g["cell"]
    o = np.lexsort((np.arange(n), -wnode, cell))
    first = np.ones(n, bool)
    first[1:] = cell[o][1:] != cell[o][:-1]
    main_cells, main_nodes = cell[o][first], o[first]
    main_of_cell = np.full(NX * NZ, -1, np.int64)
    main_of_cell[main_cells] = main_nodes
    main_of_node = main_of_cell[cell]
    cand = np.unique(np.concatenate([sub_cand, main_nodes]))
    # window of main nodes around every node's cell
    tx, tz = cell % NX, cell // NX
    offs = [(dx, dz) for dx in range(-R_LOCAL, R_LOCAL + 1) for dz in range(-R_LOCAL, R_LOCAL + 1)]
    win = np.full((n, len(offs)), -1, np.int64)
    for k, (dx, dz) in enumerate(offs):
        ok = (tx + dx >= 0) & (tx + dx < NX) & (tz + dz >= 0) & (tz + dz < NZ)
        win[ok, k] = main_of_cell[(tz[ok] + dz) * NX + tx[ok] + dx]
    z2x0, z2z0, z2nx, z2nz = _zone_grid(Z2)
    c2x, c2z = _zone_of(cell[cand], Z2)
    data = dict(A=A, main_of_cell_win=win, main_of_node=main_of_node, cand=cand, x=g["x"], z=g["z"], cell=cell,
              cx=g["x"][cand], cz=g["z"][cand], c2x=c2x, c2z=c2z, z2x0=z2x0, z2z0=z2z0, z2nz=z2nz)
    batches = np.array_split(cand, max(1, cand.shape[0] // 256))
    res = _pool_map(_local_job, batches, workers, data)
    loc = np.concatenate([r[0] for r in res])
    to_main = np.concatenate([r[1] for r in res])
    k2 = _merge_sparse([r[2] for r in res])
    del res
    log(f"[travel] local pass: {cand.shape[0]} sources ({_now() - t0:.1f} s)")
    # final access nodes: mains, plus candidates poorly connected to their cell's main node (river, ridge)
    cpos = np.searchsorted(cand, sub_cand)
    d_main = np.hypot(g["x"][sub_cand] - g["x"][main_of_node[sub_cand]], g["z"][sub_cand] - g["z"][main_of_node[sub_cand]])
    urban = urban_factor()
    v4 = speed_ms(np.full(n, 4), urban[cell])
    free = d_main * ACC_DETOUR / v4[sub_cand]
    sep = (sub_cand != main_of_node[sub_cand]) & (to_main[cpos] > np.maximum(2.0 * free, free + 300.0))
    sub_node = np.where(sep, sub_cand, main_of_node[sub_cand])
    fin = np.unique(sub_node)
    fpos = np.searchsorted(cand, fin)
    log(f"[travel] access nodes: {fin.shape[0]} ({int(sep.sum())} sub cells keep a separate node)")
    # 4 km and 16 km zone ratios from one source per 4 km zone (full Dijkstra)
    f4x, f4z = _zone_of(cell[fin], Z4)
    z4key = (f4x - f4x.min()) * 100_000 + (f4z - f4z.min())
    o = np.lexsort((fin, -wnode[fin], z4key))
    first = np.ones(o.shape[0], bool)
    first[1:] = z4key[o][1:] != z4key[o][:-1]
    far_src = fin[o][first]
    z4x0, z4z0, z4nx, z4nz = _zone_grid(Z4)
    z16x0, z16z0, z16nx, z16nz = _zone_grid(Z16)
    f16x, f16z = _zone_of(cell[fin], Z16)
    data.update(fin=fin, fx=g["x"][fin], fz=g["z"][fin], f4x=f4x, f4z=f4z, f16x=f16x, f16z=f16z, z4x0=z4x0,
              z4z0=z4z0, z4nz=z4nz, z16x0=z16x0, z16z0=z16z0, z16nz=z16nz, z16n=z16nx * z16nz)
    batches = np.array_split(far_src, max(1, far_src.shape[0] // 32))
    res = _pool_map(_far_job, batches, workers, data)
    k4 = _merge_sparse([r[0] for r in res])
    k16 = _merge_sparse([r[1] for r in res])
    del res
    del data
    log(f"[travel] far pass: {far_src.shape[0]} sources ({_now() - t0:.1f} s)")
    K2, _ = _sym_window(*k2, z2nx, z2nz, z2x0, z2z0, W2)
    K4, _ = _sym_window(*k4, z4nx, z4nz, z4x0, z4z0, W4)
    n16 = z16nx * z16nz
    s16 = np.zeros(n16 * n16)
    c16 = np.zeros(n16 * n16)
    s16[k16[0]], c16[k16[0]] = k16[1], k16[2]
    s16, c16 = s16.reshape(n16, n16), c16.reshape(n16, n16)
    s16, c16 = s16 + s16.T, c16 + c16.T
    K16 = np.where(c16 > 0, np.exp(s16 / np.maximum(c16, 1)), np.nan)

    def compact(K):
        rows = np.nonzero(np.isfinite(K).any(1))[0]
        idx = np.full(K.shape[0], -1, np.int32)
        idx[rows] = np.arange(rows.shape[0], dtype=np.int32)
        return idx, _q_logk(K[rows])
    k2_idx, k2_q = compact(K2)
    k4_idx, k4_q = compact(K4)
    k16_idx, k16_q = compact(K16)
    k16_q = k16_q[:, k16_idx >= 0] if k16_q.size else k16_q
    # node arrays in access order
    lq = loc[fpos]
    lq = np.where(np.isfinite(lq), np.minimum(np.round(lq / LOCAL_UNIT_S), 254), 255).astype(np.uint8)
    lq = np.where(np.isfinite(loc[fpos]) & (loc[fpos] >= 254.5 * LOCAL_UNIT_S), 254, lq).astype(np.uint8)
    # sub cell grid -> access index
    grid = np.full(SUB[0] * SUB[1], -1, np.int32)
    grid[sub_ids] = np.searchsorted(fin, sub_node).astype(np.int32)
    # sub cells without roads: nearest access node within 3 km (coast, parks, fields)
    from scipy.spatial import cKDTree
    tree = cKDTree(np.stack([g["x"][fin], g["z"][fin]], 1))
    empty = np.nonzero(grid < 0)[0]
    ex = (empty % SUB[0] + 2 * GX0) * CHUNK + 250.0
    ez = (empty // SUB[0] + 2 * GZ0) * CHUNK + 250.0
    dd, ii = tree.query(np.stack([ex, ez], 1), k=1, distance_upper_bound=3000.0)
    ok = np.isfinite(dd)
    grid[empty[ok]] = ii[ok].astype(np.int32)
    log(f"[travel] tables done ({_now() - t0:.1f} s)")
    return {
        "node_ox": _cell_offset(g["x"][fin], cell[fin] % NX + GX0), "node_oz": _cell_offset(g["z"][fin], cell[fin] // NX + GZ0),
        "node_cell": cell[fin].astype(np.int32), "node_comp": comp[fin].astype(np.int32),
        "node_acc_ms": v4[fin].astype(np.float32), "local": lq, "sub_grid": grid,
        "k2_idx": k2_idx, "k2": k2_q, "k4_idx": k4_idx, "k4": k4_q, "k16_idx": k16_idx, "k16": k16_q,
        "stats": {"access_nodes": int(fin.shape[0]), "separate_subcells": int(sep.sum()),
                  "far_sources": int(far_src.shape[0]), "local_sources": int(cand.shape[0]),
                  "build_tables_s": round(_now() - t0, 1)},
    }


# --------------------------------------------------------------------------------------------- road paths
PATH_VERSION = 1           # undirected edges (build_graph(oneway=False))
PATH_VERSION_DIR = 2       # with one way: edge records with directions ("dir"), see build_paths
PATH_LEN_Q = 8.0          # node length: q = round(8 log2(1 + m))
PATH_SEC_Q = 22.0         # edge seconds: q = round(22 log2(1 + s)), about 3 percent steps up to 3000 s


def build_paths(g: dict) -> tuple[dict, dict]:
    """Node graph for roadpath.py (positions along roads at tile encode time). Nodes sorted by 1 km cell: the cells
    with nodes and the node count of each, the node centroid inside its cell (uint8, 4 m units), the access weighted
    road length (uint8, PATH_LEN_Q log2 steps). Undirected edges sorted by (ei, ej), ei < ej, stored as ei and
    ej - ei (int32); seconds as uint8 log steps (PATH_SEC_Q); the midpoint of the crossing road segment of each edge
    in meters relative to the origin of ei's cell (int16; data gap links use the middle of the two centroids). The
    midpoint lies on the road (crossing segments are straight and at most MAX_SEG_M long).

    With one way (g from build_graph(oneway=True), version PATH_VERSION_DIR) the edges are records sorted by (ei, ej,
    dir), one per node pair and crossing segment that is the fastest for some direction, with dir (uint8): bit 0
    ei -> ej allowed, bit 1 ej -> ei, bit 2 the record of the undirected graph (exactly one per pair: the records
    with bit 2 are the version 1 edges, byte for byte). A pair whose fastest segment is the same both ways has one
    record (dir 7); a divided road whose carriageways cross the border at two points has one record per direction,
    each with its own midpoint."""
    n = g["x"].shape[0]
    cell = g["cell"].astype(np.int64)
    o = np.lexsort((np.arange(n), cell))
    inv = np.empty(n, np.int64)
    inv[o] = np.arange(n)
    cells, counts = np.unique(cell[o], return_counts=True)
    ei, ej = inv[g["ei"]], inv[g["ej"]]
    mid = (g["ex_a"] + g["ex_b"]) * 0.05                 # decimeters -> meters, midpoint
    sw = ei > ej
    ei, ej = np.where(sw, ej, ei), np.where(sw, ei, ej)
    k = np.lexsort((ej, ei))
    ei, ej, es, mid = ei[k], ej[k], g["es"][k], mid[k]
    extra = {}
    if "di" in g:
        sel = g["sel"][k]
        a, b = inv[g["di"]], inv[g["dj"]]
        lo, hi = np.minimum(a, b), np.maximum(a, b)
        bit = np.where(a < b, 1, 2).astype(np.uint8)
        dmid = (g["dxa"] + g["dxb"]) * 0.05
        q = np.lexsort((g["dseg"], hi, lo))
        lo, hi, bit, seg, ds, dmid = lo[q], hi[q], bit[q], g["dseg"][q], g["ds"][q], dmid[q]
        first = np.ones(lo.shape[0], bool)
        first[1:] = (lo[1:] != lo[:-1]) | (hi[1:] != hi[:-1]) | (seg[1:] != seg[:-1])
        d = np.zeros(int(first.sum()), np.uint8)
        np.bitwise_or.at(d, np.cumsum(first) - 1, bit)
        lo, hi, seg, ds, dmid = lo[first], hi[first], seg[first], ds[first], dmid[first]
        pk = ei * np.int64(n) + ej                       # sorted (undirected pairs, ei < ej)
        j = np.searchsorted(pk, lo * np.int64(n) + hi)
        if not (j < pk.shape[0]).all() or not (pk[j] == lo * np.int64(n) + hi).all():
            raise AssertionError("directed edge without an undirected pair")
        d = d | np.where(seg == sel[j], 4, 0).astype(np.uint8)
        if np.bincount(j[d >= 4], minlength=pk.shape[0]).max(initial=0) != 1 or (d >= 4).sum() != pk.shape[0]:
            raise AssertionError("every pair needs exactly one undirected record")
        q = np.lexsort((d, hi, lo))
        ei, ej, es, mid = lo[q], hi[q], ds[q], dmid[q]
        extra = {"dir": d[q]}
    ncell = cell[o]
    tx, tz = ncell % NX + GX0, ncell // NX + GZ0
    ca = ncell[ei]
    arrays = {
        "cells": cells.astype(np.int32), "cell_n": counts.astype(np.uint16),
        "node_ox": np.clip(np.round((g["x"][o] - tx * float(CELL)) / 4.0), 0, 249).astype(np.uint8),
        "node_oz": np.clip(np.round((g["z"][o] - tz * float(CELL)) / 4.0), 0, 249).astype(np.uint8),
        "node_len": np.clip(np.round(PATH_LEN_Q * np.log2(1.0 + g["len"][o])), 0, 255).astype(np.uint8),
        "ei": ei.astype(np.int32), "ejd": (ej - ei).astype(np.int32),
        "es": np.clip(np.round(PATH_SEC_Q * np.log2(1.0 + es)), 1, 255).astype(np.uint8),
        "mx": np.round(mid[:, 0] - (ca % NX + GX0) * float(CELL)).astype(np.int16),
        "mz": np.round(mid[:, 1] - (ca // NX + GZ0) * float(CELL)).astype(np.int16),
        **extra,
    }
    meta = {"version": PATH_VERSION, "estimated": True, "nodes": int(n), "edges": int(ei.shape[0]),
            "grid": [GX0, GZ0, NX, NZ], "cell_m": CELL, "len_q": PATH_LEN_Q, "sec_q": PATH_SEC_Q,
            "max_seg_m": MAX_SEG_M}
    if extra:
        d = extra["dir"]
        meta.update(version=PATH_VERSION_DIR, oneway=True, pairs=int((d >= 4).sum()),
                    one_way_records=int(((d & 3) != 3).sum()))
    return arrays, meta


# --------------------------------------------------------------------------------------------- subway
# ASSUMED operating values (Seoul Metro order of magnitude): commercial speed about 32 km/h with dwell, track 15
# percent longer than the straight line between stations, half headway wait, transfer walk and wait, vertical access
# per station end.
SUB_SPEED_MS = 32.0 / 3.6
SUB_TRACK_DETOUR = 1.15
SUB_DWELL_S = 30.0
SUB_WAIT_S = 180.0
SUB_TRANSFER_S = 240.0
SUB_VERTICAL_S = 60.0
SUB_NEAR_K = 3
SUB_NEAR_M = 2000.0
SUB_CELL_M = 250.0


def build_subway(repo: Path = REPO, verbose: bool = True) -> tuple[dict, dict]:
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    from scipy.spatial import cKDTree
    from .regions import to_xz
    d = json.loads((repo / "public/data/subway-stations.json").read_text("utf8"))
    st = d["stations"]
    ids = [s["id"] for s in st]
    pos = {k: i for i, k in enumerate(ids)}
    x, z = to_xz(np.array([s["lat"] for s in st]), np.array([s["lon"] for s in st]))
    S = len(st)
    # nodes: 0..S-1 entry, S..2S-1 exit, then one node per (station, line) that has a link on that line
    # the OSM station links have gaps (stations with no link on a line); add the Euclidean minimum spanning tree of
    # every line's stations, which follows a line closely except where its loop closes or it branches
    from scipy.sparse.csgraph import minimum_spanning_tree
    links = {line: [tuple(ab) for ab in v] for line, v in d["links"].items()}
    lines = sorted({ln for s_ in st for ln in s_["lines"]})
    for line in lines:
        mem = [i for i, s_ in enumerate(st) if line in s_["lines"]]
        if len(mem) < 2:
            continue
        mx, mz = x[mem], z[mem]
        dm = np.hypot(mx[:, None] - mx[None, :], mz[:, None] - mz[None, :])
        T = minimum_spanning_tree(dm).tocoo()
        have = {frozenset(ab) for ab in links.get(line, [])}
        for i, j in sorted(zip(T.row.tolist(), T.col.tolist())):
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

    def add(i, j, w):
        ei.append(i); ej.append(j); ew.append(w)
    for (s, line), nid in sl.items():
        add(s, nid, SUB_WAIT_S + SUB_VERTICAL_S)
        add(nid, S + s, SUB_VERTICAL_S)
    for line in sorted(links):
        for a, b in links[line]:
            i, j = pos[a], pos[b]
            w = math.hypot(x[i] - x[j], z[i] - z[j]) * SUB_TRACK_DETOUR / SUB_SPEED_MS + SUB_DWELL_S
            add(sl[(i, line)], sl[(j, line)], w)
            add(sl[(j, line)], sl[(i, line)], w)
    by_station = {}
    for (s, line), nid in sl.items():
        by_station.setdefault(s, []).append(nid)
    for s, nodes in by_station.items():
        for p in nodes:
            for q in nodes:
                if p != q:
                    add(p, q, SUB_TRANSFER_S)
    n = 2 * S + len(sl)
    A = coo_matrix((np.array(ew), (np.array(ei), np.array(ej))), shape=(n, n)).tocsr()
    D = dijkstra(A, directed=True, indices=np.arange(S))[:, S:2 * S]
    np.fill_diagonal(D, np.inf)
    R = np.where(np.isfinite(D), np.minimum(np.round(D), 65534), 65535).astype(np.uint16)
    # sub grid of the 3 nearest stations within 2 km
    x0 = math.floor((x.min() - SUB_NEAR_M) / SUB_CELL_M) * SUB_CELL_M
    z0 = math.floor((z.min() - SUB_NEAR_M) / SUB_CELL_M) * SUB_CELL_M
    nx = int(math.ceil((x.max() + SUB_NEAR_M - x0) / SUB_CELL_M))
    nz = int(math.ceil((z.max() + SUB_NEAR_M - z0) / SUB_CELL_M))
    gx, gz = np.meshgrid(np.arange(nx), np.arange(nz))
    cx, cz = x0 + (gx.ravel() + 0.5) * SUB_CELL_M, z0 + (gz.ravel() + 0.5) * SUB_CELL_M
    tree = cKDTree(np.stack([x, z], 1))
    dd, ii = tree.query(np.stack([cx, cz], 1), k=SUB_NEAR_K, distance_upper_bound=SUB_NEAR_M)
    near = np.where(np.isfinite(dd), ii, -1).astype(np.int16)
    reach = np.isfinite(D).sum()
    if verbose:
        print(f"[travel] subway: {S} stations, {len(sl)} station lines, {reach} reachable ordered pairs "
              f"of {S * (S - 1)}")
    arrays = {"st_x": x.astype(np.float32), "st_z": z.astype(np.float32), "st_r": R, "st_near": near}
    meta = {"x0": float(x0), "z0": float(z0), "nx": nx, "nz": nz, "cell": SUB_CELL_M, "k": SUB_NEAR_K,
            "stations": S, "station_lines": len(sl), "reachable_pairs": int(reach),
            "assumed": {"speed_kmh": 32.0, "track_detour": SUB_TRACK_DETOUR, "dwell_s": SUB_DWELL_S,
                        "wait_s": SUB_WAIT_S, "transfer_s": SUB_TRANSFER_S, "vertical_s": SUB_VERTICAL_S}}
    return arrays, meta


# --------------------------------------------------------------------------------------------- regional rail
RG_CELL_M = 250.0            # near station grid cell (as the subway grid)
RG_BLOCK = 16                # cells per block side (4 km blocks); only blocks within SUB_NEAR_M of a station stored


def build_regional(repo: Path = REPO, verbose: bool = True) -> tuple[dict, dict]:
    """Station to station times and the sparse near station grid of the combined rail network (regional.py:
    Seoul subway plus regional metro, light rail, Donghae line, KTX and SRT; CURATED stations, ASSUMED times).
    Arrays: rg_x, rg_z (float32 station positions), rg_r (u16 seconds entry of a to exit of b, 65535 = no route),
    rg_blk (int32 per 4 km block of the travel grid: row in rg_near or -1), rg_near (int16 [rows * 256, 3]: the 3
    nearest stations within SUB_NEAR_M of every 250 m cell of a stored block, -1 = none)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    from scipy.spatial import cKDTree
    from . import regional
    net = regional.network(repo)
    if net is None:
        return {}, {}
    S, x, z = net["S"], net["x"], net["z"]
    A = coo_matrix((net["ew"], (net["ei"], net["ej"])), shape=(net["n"], net["n"])).tocsr()
    D = dijkstra(A, directed=True, indices=np.arange(S))[:, S:2 * S]
    np.fill_diagonal(D, np.inf)
    R = np.where(np.isfinite(D), np.minimum(np.round(D), 65534), 65535).astype(np.uint16)
    x0, z0 = GX0 * 1000.0, GZ0 * 1000.0
    bm = RG_CELL_M * RG_BLOCK
    nbx, nbz = int(NX * 1000 // bm), int(NZ * 1000 // bm)
    used = set()
    r = SUB_NEAR_M + bm
    for sx, sz in zip(x.tolist(), z.tolist()):
        for bx in range(int(math.floor((sx - r - x0) / bm)), int(math.floor((sx + r - x0) / bm)) + 1):
            for bz in range(int(math.floor((sz - r - z0) / bm)), int(math.floor((sz + r - z0) / bm)) + 1):
                if 0 <= bx < nbx and 0 <= bz < nbz:
                    cx, cz = x0 + (bx + 0.5) * bm, z0 + (bz + 0.5) * bm
                    # keep blocks whose nearest point lies within SUB_NEAR_M of the station
                    dx = max(abs(sx - cx) - bm / 2, 0.0)
                    dz = max(abs(sz - cz) - bm / 2, 0.0)
                    if dx * dx + dz * dz <= SUB_NEAR_M * SUB_NEAR_M:
                        used.add(bz * nbx + bx)
    rows = sorted(used)
    blk = np.full(nbx * nbz, -1, np.int32)
    blk[rows] = np.arange(len(rows), dtype=np.int32)
    gb = np.array(rows, np.int64)
    bx, bz = gb % nbx, gb // nbx
    k = np.arange(RG_BLOCK * RG_BLOCK)
    cx = x0 + (bx[:, None] * RG_BLOCK + k[None, :] % RG_BLOCK + 0.5) * RG_CELL_M
    cz = z0 + (bz[:, None] * RG_BLOCK + k[None, :] // RG_BLOCK + 0.5) * RG_CELL_M
    tree = cKDTree(np.stack([x, z], 1))
    dd, ii = tree.query(np.stack([cx.ravel(), cz.ravel()], 1), k=SUB_NEAR_K, distance_upper_bound=SUB_NEAR_M)
    near = np.where(np.isfinite(dd), ii, -1).astype(np.int16)
    reach = int(np.isfinite(D).sum())
    if verbose:
        print(f"[travel] regional rail: {S} stations ({net['seoul_S']} Seoul), {net['lines']} lines, "
              f"{net['line_nodes']} station lines, {reach} reachable ordered pairs, {len(rows)} near blocks")
    arrays = {"rg_x": x.astype(np.float32), "rg_z": z.astype(np.float32), "rg_r": R, "rg_blk": blk,
              "rg_near": near}
    rr = regional.load()
    meta = {"x0": x0, "z0": z0, "cell": RG_CELL_M, "block": RG_BLOCK, "nbx": nbx, "nbz": nbz, "k": SUB_NEAR_K,
            "stations": S, "seoul_stations": net["seoul_S"], "lines": net["lines"], "station_lines": net["line_nodes"],
            "reachable_pairs": reach, "blocks": len(rows), "source": "research/nationsim/data/regional_rail.json",
            "estimated": True, "kinds": rr["params"]["kinds"], "summary": rr["summary"]}
    return arrays, meta
