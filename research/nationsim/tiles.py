"""Tile snapshot wire format (client decodes and lerps, it never simulates).

Frame: meters relative to SEOUL_ORIGIN (x east, z SOUTH, see regions.py). Tile (tx, tz) covers
[tx*1000, tx*1000+1000) x [tz*1000, tz*1000+1000); key string "tx_tz" (int32 values, may be negative).

All little endian. Header, 56 bytes:
    0  char[4]  magic "NSIM"
    4  u8       version (1)
    5  u8       flags: bit0 estimated data, bit1 filtered (not every agent in the tile is listed),
                bit2 sampled (record cap hit, deterministic subsample by id hash),
                bit3 identity block present (see below; v1 decoders that ignore it still work),
                bit4 path block present (see below; same: records are unchanged)
    6  u16      record size in bytes (20)
    8  i32      tx
    12 i32      tz
    16 f64      snapshot game time, milliseconds since the clock origin (clock.py)
    24 u32      record count
    28 f32      agent scale (real people represented by one agent)
    32 u32[6]   density: agents positioned in the tile at snapshot time by activity
                (home, work, school, shop, leisure, transit), before filtering, for far LOD crowds
Record, 20 bytes, one TRIP SEGMENT per agent (not a position):
    0  u32  agent id
    4  u8   activity of the segment (0 home, 1 work, 2 school, 3 shop, 4 leisure, 5 transit)
    5  u8   archetype id
    6  u8   flags: bit0 'to' in 10 m units (far destination), bit1 t0 clamped, bit2 t1 clamped (segment lasts
            longer than 18 h after the snapshot: hold until a new message), bit3 'to' clamped,
            bit4 trip rebased (from = position at snapshot, t0 = 0)
    7  u8   activity at the destination
    8  i16  from x, decimeters relative to the tile origin
    10 i16  from z
    12 i16  to x   (decimeters, or 10 m units when flag bit0)
    14 i16  to z
    16 i16  t0, game seconds relative to the snapshot (clamped to [-32768, 32767])
    18 u16  t1, game seconds relative to the snapshot (clamped to 65535)
Identity block (only when header flag bit3), right after the records, 10 bytes per record in record order:
    0  i16  home x, 10 m units relative to the tile origin (clamped to +-327 km)
    2  i16  home z
    4  i16  primary place (work or school; = home for retirees and homemakers) x, 10 m units
    6  i16  primary place z
    8  u8   age band (population.AGE_BANDS: 0 "0-9", 1 "10-14", ... 13 "70+")
    9  u8   reserved (0)
It is static per agent, so it lets every client name the same person from the same server facts (home and work
dong, age band) instead of guessing them from the current position. The digest ignores it (it never changes).
Path block (only when header flag bit4), after the records and the identity block, one entry per record in record
order (roadpath.py: positions along roads for transit records):
    0  u8   n, number of waypoints (0: no path, the record moves on the straight line as before)
    then n times 6 bytes:
       i16  x, decimeters relative to the tile origin
       i16  z
       u16  g, fraction of the record span [t0, t1] at which the agent passes the waypoint (x 65535, non decreasing)
The first waypoint is the agent's road position at t0 (g = 0); after the last waypoint it goes straight to 'to'
(g = 1). Clients with paths ignore from (fx, fz) for such records. The digest ignores the block (a trip's route is a
function of the trip and the tile).
Client: position(t) = from + (to - from) * clamp((t - t0) / (t1 - t0), 0, 1) (with a path: the same fraction
walks the waypoints, then 'to'). Trips are rebased to start at the
snapshot so 'from' always lies in the tile. A client needs a new message only when a segment ends.
"""
from __future__ import annotations

import hashlib
import struct

import numpy as np

from .backend import Backend, hmix
from .plans import SHOP, LEISURE, TRANSIT

MAGIC = b"NSIM"
VERSION = 1
TILE_M = 1000.0
HEADER = struct.Struct("<4sBBHiidIf6I")
assert HEADER.size == 56
REC = np.dtype([("id", "<u4"), ("act", "u1"), ("arch", "u1"), ("flags", "u1"), ("dest", "u1"),
                ("fx", "<i2"), ("fz", "<i2"), ("tx", "<i2"), ("tz", "<i2"), ("t0", "<i2"), ("t1", "<u2")])
assert REC.itemsize == 20
F_EST, F_FILTERED, F_SAMPLED, F_IDENT, F_PATH = 1, 2, 4, 8, 16
PATH_WP = np.dtype([("x", "<i2"), ("z", "<i2"), ("g", "<u2")])
IDENT = np.dtype([("hx", "<i2"), ("hz", "<i2"), ("wx", "<i2"), ("wz", "<i2"), ("age", "u1"), ("res", "u1")])
assert IDENT.itemsize == 10
R_COARSE, R_T0CLAMP, R_T1CLAMP, R_TOCLAMP, R_REBASED = 1, 2, 4, 8, 16
VISIBLE_ACTS = (SHOP, LEISURE, TRANSIT)
_OFF = 1 << 20


def tile_key(tx: int, tz: int) -> str:
    return f"{tx}_{tz}"


def parse_key(key: str) -> tuple[int, int]:
    a, b = key.split("_")
    return int(a), int(b)


def neighborhood(tx: int, tz: int, r: int = 1) -> list[tuple[int, int]]:
    return [(tx + dx, tz + dz) for dz in range(-r, r + 1) for dx in range(-r, r + 1)]


class TileIndex:
    """Agents sorted by the tile under their position at time t (built on the engine backend)."""

    def __init__(self, engine, t: float | None = None):
        B: Backend = engine.B
        self.B, self.engine = B, engine
        self.t = engine.now if t is None else float(t)
        x, z = engine.positions(self.t)
        self.x, self.z = x, z
        tx = B.cast(B.floor(x / TILE_M), "i64")
        tz = B.cast(B.floor(z / TILE_M), "i64")
        key = (tx + _OFF) * (2 * _OFF) + (tz + _OFF)
        self.order = B.argsort(key)
        self.keys = key[self.order]

    def _code(self, tx: int, tz: int) -> int:
        return (tx + _OFF) * (2 * _OFF) + (tz + _OFF)

    def slice(self, tx: int, tz: int):
        B = self.B
        c = self._code(tx, tz)
        lo = int(B.item(B.searchsorted(self.keys, c, "left")))
        hi = int(B.item(B.searchsorted(self.keys, c, "right")))
        return self.order[lo:hi]

    def bounds(self, tiles: list[tuple[int, int]]) -> np.ndarray:
        """[len(tiles), 2] host array of (lo, hi) ranges into self.order, one device to host transfer."""
        B = self.B
        codes = B.asarray(np.array([self._code(tx, tz) for tx, tz in tiles], np.int64))
        lo = B.searchsorted(self.keys, codes, "left")
        hi = B.searchsorted(self.keys, codes, "right")
        return B.to_numpy(B.stack1([lo, hi]))

    def occupied(self) -> list[tuple[int, int, int]]:
        """(tx, tz, count) of every non empty tile."""
        B = self.B
        u, c = B.unique_counts(self.keys)
        u, c = B.to_numpy(u), B.to_numpy(c)
        return [(int(k // (2 * _OFF) - _OFF), int(k % (2 * _OFF) - _OFF), int(n)) for k, n in zip(u, c)]


def encode_tiles(index: TileIndex, tiles: list[tuple[int, int]], include: str = "visible",
                 max_records: int = 4096, agent_scale: float = 1.0, estimated: bool = True,
                 ident: bool = False, paths=None) -> dict[str, bytes]:
    """Encode several tiles with one device to host transfer. include: 'visible' (transit, shop, leisure) or 'all'.
    ident: append the identity block (home, primary place, age band; header flag bit3).
    paths: a roadpath.RoadPaths to append the path block (waypoints along roads for transit records; flag bit4)."""
    B, eng = index.B, index.engine
    lohi = index.bounds(tiles)
    sizes = [int(h - lo) for lo, h in lohi]
    out: dict[str, bytes] = {}
    if sum(sizes) == 0:
        for (tx, tz) in tiles:
            out[tile_key(tx, tz)] = _pack(tx, tz, index.t, np.zeros(0, REC), np.zeros(6, np.uint32),
                                          (F_IDENT if ident else 0) | (F_PATH if paths is not None else 0),
                                          agent_scale, np.zeros(0, IDENT) if ident else None)
        return out
    pos = np.concatenate([np.arange(lo, h, dtype=np.int64) for lo, h in lohi])
    ids = index.order[B.asarray(pos)]
    sg = eng.segments(ids)
    cols = ("fx", "fz", "tx", "tz", "t0", "t1", "act", "dest")
    extra = [eng.pop.home_x[ids], eng.pop.home_z[ids], eng.pop.work_x[ids], eng.pop.work_z[ids],
             eng.pop.age[ids]] if ident else []
    packed = B.to_numpy(B.stack1([B.cast(sg[k], "f64") for k in cols] + [B.cast(ids, "f64"),
                        B.cast(eng.pop.arch[ids], "f64"), B.cast(index.x[ids], "f64"), B.cast(index.z[ids], "f64")]
                        + [B.cast(v, "f64") for v in extra]))
    host = {k: packed[:, i] for i, k in enumerate(cols)}
    if ident:
        for j, k in enumerate(("home_x", "home_z", "work_x", "work_z", "age")):
            host[k] = packed[:, len(cols) + 4 + j]
    host["act"], host["dest"] = host["act"].astype(np.int64), host["dest"].astype(np.int64)
    host["id"] = packed[:, len(cols)].astype(np.int64)
    host["arch"] = packed[:, len(cols) + 1].astype(np.int64)
    host["x"], host["z"] = packed[:, len(cols) + 2], packed[:, len(cols) + 3]
    a = 0
    for (tx, tz), n in zip(tiles, sizes):
        part = {k: v[a:a + n] for k, v in host.items()}
        a += n
        out[tile_key(tx, tz)] = encode_records(tx, tz, index.t, part, include, max_records, agent_scale, estimated,
                                               ident, paths)
    return out


def encode_records(tx: int, tz: int, t_snap: float, p: dict, include: str = "visible", max_records: int = 4096,
                   agent_scale: float = 1.0, estimated: bool = True, ident: bool = False, paths=None) -> bytes:
    """p: host arrays id, act, dest, arch, fx, fz, tx, tz, t0, t1 (absolute game s), x, z (position at t_snap);
    with ident also home_x, home_z, work_x, work_z (absolute m) and age (band). paths: roadpath.RoadPaths or None."""
    density = np.bincount(p["act"].astype(np.int64), minlength=6)[:6].astype(np.uint32)
    flags = F_EST if estimated else 0
    sel = np.ones(len(p["id"]), bool) if include == "all" else np.isin(p["act"], VISIBLE_ACTS)
    if not sel.all():
        flags |= F_FILTERED
    idx = np.flatnonzero(sel)
    if len(idx) > max_records:
        h = hmix(np.int64(0x51ED), p["id"][idx].astype(np.int64))
        idx = np.sort(idx[np.argsort(h, kind="stable")[:max_records]])
        flags |= F_SAMPLED
    ox, oz = tx * TILE_M, tz * TILE_M
    trip = p["act"][idx] == TRANSIT
    fx = np.where(trip, p["x"][idx], p["fx"][idx])
    fz = np.where(trip, p["z"][idx], p["fz"][idx])
    t0 = np.where(trip, 0.0, p["t0"][idx] - t_snap)
    t1 = p["t1"][idx] - t_snap
    r = np.zeros(len(idx), REC)
    r["id"] = p["id"][idx]
    r["act"], r["dest"], r["arch"] = p["act"][idx], p["dest"][idx], p["arch"][idx]
    rf = np.where(trip, R_REBASED, 0).astype(np.uint8)
    r["fx"] = np.clip(np.rint((fx - ox) * 10), -32768, 32767)
    r["fz"] = np.clip(np.rint((fz - oz) * 10), -32768, 32767)
    dx, dz = (p["tx"][idx] - ox) * 10, (p["tz"][idx] - oz) * 10
    coarse = (np.abs(dx) > 32767) | (np.abs(dz) > 32767)
    dx, dz = np.where(coarse, dx / 100, dx), np.where(coarse, dz / 100, dz)
    toclamp = (np.abs(dx) > 32767) | (np.abs(dz) > 32767)
    r["tx"], r["tz"] = np.clip(np.rint(dx), -32768, 32767), np.clip(np.rint(dz), -32768, 32767)
    t0r, t1r = np.rint(t0), np.rint(t1)
    rf |= np.where(coarse, R_COARSE, 0).astype(np.uint8) | np.where(toclamp, R_TOCLAMP, 0).astype(np.uint8)
    rf |= np.where(t0r < -32768, R_T0CLAMP, 0).astype(np.uint8) | np.where(t1r > 65535, R_T1CLAMP, 0).astype(np.uint8)
    r["t0"], r["t1"] = np.clip(t0r, -32768, 32767), np.clip(t1r, 0, 65535)
    r["flags"] = rf
    idn = None
    if ident:
        flags |= F_IDENT
        idn = np.zeros(len(idx), IDENT)
        for k, src, o in (("hx", "home_x", ox), ("hz", "home_z", oz), ("wx", "work_x", ox), ("wz", "work_z", oz)):
            idn[k] = np.clip(np.rint((np.asarray(p[src], np.float64)[idx] - o) / 10.0), -32768, 32767)
        idn["age"] = np.asarray(p["age"])[idx]
    pblk = None
    if paths is not None:
        flags |= F_PATH
        pblk = _path_block(paths, tx, tz, t_snap, p, idx, trip)
    return _pack(tx, tz, t_snap, r, density, flags, agent_scale, idn, pblk)


def _path_block(paths, tx, tz, t_snap, p, idx, trip) -> bytes:
    """Path block bytes (one entry per record, see the module docstring)."""
    ox, oz = tx * TILE_M, tz * TILE_M
    tr = np.flatnonzero(trip)
    sel = idx[tr]
    wps = paths.waypoints((tx, tz), p["id"][sel], p["fx"][sel], p["fz"][sel], p["tx"][sel], p["tz"][sel],
                          p["t0"][sel], p["t1"][sel], t_snap) if tr.shape[0] else []
    per = [None] * len(idx)
    for k, w in zip(tr, wps):
        per[k] = w
    out = bytearray()
    for w in per:
        if w is None:
            out.append(0)
            continue
        P, G = w
        qx, qz = np.rint((P[:, 0] - ox) * 10.0), np.rint((P[:, 1] - oz) * 10.0)
        bad = np.flatnonzero((np.abs(qx) > 32767) | (np.abs(qz) > 32767))
        m = min(int(bad[0]) if bad.shape[0] else P.shape[0], 255)
        if m == 0:
            out.append(0)
            continue
        e = np.zeros(m, PATH_WP)
        e["x"], e["z"] = qx[:m], qz[:m]
        g = np.maximum.accumulate(np.clip(np.rint(np.asarray(G[:m]) * 65535.0), 0, 65535))
        g[0] = 0
        e["g"] = g
        out.append(m)
        out += e.tobytes()
    return bytes(out)


def _pack(tx, tz, t_snap, recs, density, flags, agent_scale, idn=None, pblk=None) -> bytes:
    head = HEADER.pack(MAGIC, VERSION, flags, REC.itemsize, tx, tz, t_snap * 1000.0, len(recs), agent_scale,
                       *[int(v) for v in density])
    return (head + recs.tobytes() + (idn.tobytes() if idn is not None else b"")
            + (pblk if pblk is not None else (b"\0" * len(recs) if flags & F_PATH else b"")))


def decode_tile(buf: bytes) -> dict:
    """Decode a tile message. Returns header fields and records with absolute meters and game ms."""
    (magic, ver, flags, rsize, tx, tz, snap_ms, count, scale, *density) = HEADER.unpack_from(buf, 0)
    if magic != MAGIC or ver != VERSION or rsize != REC.itemsize:
        raise ValueError("not an NSIM v1 tile")
    r = np.frombuffer(buf, REC, count, HEADER.size)
    ox, oz = tx * TILE_M, tz * TILE_M
    unit = np.where(r["flags"] & R_COARSE, 10.0, 0.1)
    out = {}
    if flags & F_IDENT:
        d = np.frombuffer(buf, IDENT, count, HEADER.size + count * REC.itemsize)
        out = {"home_x": ox + d["hx"] * 10.0, "home_z": oz + d["hz"] * 10.0, "work_x": ox + d["wx"] * 10.0,
               "work_z": oz + d["wz"] * 10.0, "age_band": d["age"].copy()}
    if flags & F_PATH:
        o = HEADER.size + count * REC.itemsize + (count * IDENT.itemsize if flags & F_IDENT else 0)
        paths = []
        for _ in range(count):
            m = buf[o]
            o += 1
            if m:
                a = np.frombuffer(buf, PATH_WP, m, o)
                o += m * PATH_WP.itemsize
                paths.append(np.stack([ox + a["x"] * 0.1, oz + a["z"] * 0.1, a["g"] / 65535.0], 1))
            else:
                paths.append(None)
        out["path"] = paths
    return out | {
        "tx": tx, "tz": tz, "flags": flags, "snap_ms": snap_ms, "agent_scale": scale, "density": list(density),
        "id": r["id"].copy(), "act": r["act"].copy(), "dest": r["dest"].copy(), "arch": r["arch"].copy(),
        "rflags": r["flags"].copy(),
        "fx": ox + r["fx"] * 0.1, "fz": oz + r["fz"] * 0.1, "tx_m": ox + r["tx"] * unit, "tz_m": oz + r["tz"] * unit,
        "t0_ms": snap_ms + r["t0"].astype(np.float64) * 1000.0, "t1_ms": snap_ms + r["t1"].astype(np.float64) * 1000.0,
    }


def position_at(dec: dict, now_ms: float):
    span = np.maximum(dec["t1_ms"] - dec["t0_ms"], 1e-3)
    f = np.clip((now_ms - dec["t0_ms"]) / span, 0.0, 1.0)
    x, z = dec["fx"] + (dec["tx_m"] - dec["fx"]) * f, dec["fz"] + (dec["tz_m"] - dec["fz"]) * f
    for i, w in enumerate(dec.get("path") or ()):
        if w is not None:
            x[i], z[i] = path_point(w, dec["tx_m"][i], dec["tz_m"][i], f[i])
    return x, z


def path_point(w, to_x: float, to_z: float, f: float):
    """Position at record fraction f on waypoints w ([n, 3]: x, z, g) followed by 'to' at g = 1."""
    xs = np.append(w[:, 0], to_x)
    zs = np.append(w[:, 1], to_z)
    gs = np.append(w[:, 2], 1.0)
    i = min(int(np.searchsorted(gs, f, "right")), gs.shape[0] - 1)
    if i == 0:
        return float(xs[0]), float(zs[0])
    a, b = gs[i - 1], gs[i]
    u = (f - a) / (b - a) if b > a else 1.0
    u = min(max(u, 0.0), 1.0)
    return float(xs[i - 1] + (xs[i] - xs[i - 1]) * u), float(zs[i - 1] + (zs[i] - zs[i - 1]) * u)


def digest(buf: bytes) -> str:
    """Content digest ignoring snapshot time (header bytes 16..24): equal digests mean no segment changed.
    Relative t0/t1 still change with the snapshot time, so records are hashed by (id, act, dest, to)."""
    count = struct.unpack_from("<I", buf, 24)[0]
    r = np.frombuffer(buf, REC, count, HEADER.size)
    h = hashlib.blake2b(digest_size=16)
    h.update(buf[32:56])
    h.update(np.ascontiguousarray(r[["id", "act", "dest", "tx", "tz"]]).tobytes())
    return h.hexdigest()
