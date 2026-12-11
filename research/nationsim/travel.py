"""Travel time table (optional): road network and Seoul subway times without path finding at run time.

The default trip model (plans.trip_duration, travel=None or "line") is straight line x 1.3 at one door to door
speed. With a TravelTable (Engine(travel="table"), state_at(..., travel=t)) a motorised trip takes

    road  = VEH_OVERHEAD_S + (acc(o) + T(node(o), node(d)) + acc(d)) / speed_scale
    rail  = min over 3 x 3 nearby station pairs of walk(o, s) + R[s, s'] + walk(s', d)   (Seoul subway, if near)
    rg    = the same over the combined rail network (rg_* arrays, if the file has them: Seoul subway plus regional
            metro, light rail, Donghae line, KTX and SRT; regional.py, CURATED stations, ASSUMED times)
    trip  = min(road, rail, rg); walks (straight line route under WALK_MAX_M) are unchanged

where node(p) is the road graph access node of the 500 m sub cell of p (one gather), acc(p) the access time from
p to that node (straight distance x 1.25 at the local street speed) and T the network time between the two nodes:

    same node                         0
    cells within 2 (Chebyshev)        exact time to the other cell's main node (u8 table, 16 s units)
    otherwise                         straight distance between the nodes x K, K = mean seconds per straight meter
                                      of the zone pair: 2 km zones (window +-3), else 4 km zones (window +-6), else
                                      16 km zones (all pairs); u8 log scale
    different components (islands)    ferry estimate: 1800 s + line route / 8.3 m/s

Everything at run time is gathers, + - * /, sqrt, floor, min and max on float64, so numpy and torch (CPU, CUDA)
give bit identical results and the engine stays equal to the closed form. The tables are baked offline by
build_travel.py (roadgraph.py, needs scipy); speeds and access rules are ASSUMED (see roadgraph.SPEED_KMH).
"""
from __future__ import annotations

import io
import json
import zipfile
from pathlib import Path

import numpy as np

from .backend import Backend

DATA = Path(__file__).resolve().parent / "data"
DEFAULT_PATH = DATA / "travel_korea.npz"
VERSION = 1

# grid constants (must match roadgraph.py)
GX0, GZ0, NX, NZ = -230, -130, 680, 640
SUBX, SUBZ = 2 * NX, 2 * NZ
R_LOCAL = 2
LOCAL_UNIT_S = 16.0
ACC_DETOUR = 1.25
FERRY_OVERHEAD_S = 1800.0     # ASSUMED: wait, boarding and check in for a ferry (islands without a road link)
FERRY_MS = 8.3                # ASSUMED: 30 km/h
DEFAULT_K = 1.3 / 7.0         # seconds per straight meter where a zone pair has no data (the line model)


def _zone_grid(z):
    x0, z0 = GX0 // z, GZ0 // z
    return x0, z0, -(-(GX0 + NX) // z) - x0, -(-(GZ0 + NZ) // z) - z0


def save_npz(path: Path, arrays: dict, meta: dict) -> None:
    """Deterministic npz (fixed zip timestamps, sorted names, deflate)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    arrays = dict(arrays)
    arrays["meta"] = np.frombuffer(json.dumps(meta, ensure_ascii=False, sort_keys=True).encode("utf8"), np.uint8)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in sorted(arrays):
            b = io.BytesIO()
            np.lib.format.write_array(b, np.ascontiguousarray(arrays[name]), allow_pickle=False)
            zi = zipfile.ZipInfo(name + ".npy", date_time=(1980, 1, 1, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            z.writestr(zi, b.getvalue(), compresslevel=9)
    path.write_bytes(buf.getvalue())


class TravelTable:
    """Run time travel time model. Arrays live on the host; on(B) caches backend copies."""

    def __init__(self, arrays: dict, meta: dict):
        self.a = arrays
        self.meta = meta
        p = meta["params"]
        self.k_log_min, self.k_log_max = p["k_log_min"], p["k_log_max"]
        q = np.arange(256, dtype=np.float64)
        kdec = np.exp(self.k_log_min + (q - 1.0) / 254.0 * (self.k_log_max - self.k_log_min))
        kdec[0] = DEFAULT_K
        self.a["kdec"] = kdec
        cell = arrays["node_cell"].astype(np.int64)
        self.a["node_x"] = (cell % NX + GX0) * 1000.0 + arrays["node_ox"].astype(np.float64) / 10.0
        self.a["node_z"] = (cell // NX + GZ0) * 1000.0 + arrays["node_oz"].astype(np.float64) / 10.0
        self.has_subway = "st_x" in arrays and arrays["st_x"].shape[0] > 0
        self.has_regional = "rg_x" in arrays and arrays["rg_x"].shape[0] > 0 and "regional" in meta
        self._dev = {}

    @classmethod
    def load(cls, path: Path | str = DEFAULT_PATH) -> "TravelTable":
        d = np.load(Path(path))
        arrays = {k: d[k] for k in d.files if k != "meta"}
        meta = json.loads(bytes(d["meta"]).decode("utf8"))
        if meta.get("version") != VERSION:
            raise ValueError(f"travel table version {meta.get('version')} != {VERSION}")
        return cls(arrays, meta)

    def on(self, B: Backend) -> dict:
        key = (B.kind, str(B.device))
        t = self._dev.get(key)
        if t is None:
            t = {}
            for k, v in self.a.items():
                if k in ("node_ox", "node_oz"):
                    continue
                if v.dtype in (np.uint8, np.int16, np.uint16, np.int32):
                    v = v.astype(np.int64)
                if v.dtype == np.float32:
                    v = v.astype(np.float64)
                t[k] = B.asarray(v)
            self._dev[key] = t
        return t

    # ----------------------------------------------------------------------------------------- road
    def _node(self, B, t, x, z):
        sx = B.cast(B.floor(x / 500.0), "i64") - 2 * GX0
        sz = B.cast(B.floor(z / 500.0), "i64") - 2 * GZ0
        ok = (sx >= 0) & (sx < SUBX) & (sz >= 0) & (sz < SUBZ)
        idx = B.where(ok, sz * SUBX + sx, 0)
        return B.where(ok, t["sub_grid"][idx], -1)

    def road_seconds(self, B: Backend, fx, fz, tx, tz):
        """Network seconds (float64) from (fx, fz) to (tx, tz) at speed_scale 1 without the fixed overhead, and a
        code per trip: 0 road, 1 no access node (caller uses the line model), 2 different road components."""
        t = self.on(B)
        a, b = self._node(B, t, fx, fz), self._node(B, t, tx, tz)
        a0, b0 = B.maximum(a, 0), B.maximum(b, 0)
        ax, az, bx, bz = t["node_x"][a0], t["node_z"][a0], t["node_x"][b0], t["node_z"][b0]
        acc_o = B.sqrt((fx - ax) * (fx - ax) + (fz - az) * (fz - az)) * ACC_DETOUR / t["node_acc_ms"][a0]
        acc_d = B.sqrt((tx - bx) * (tx - bx) + (tz - bz) * (tz - bz)) * ACC_DETOUR / t["node_acc_ms"][b0]
        ca, cb = t["node_cell"][a0], t["node_cell"][b0]
        txa, tza, txb, tzb = ca % NX, ca // NX, cb % NX, cb // NX
        dcx, dcz = txb - txa, tzb - tza
        S = 2 * R_LOCAL + 1
        near = (B.maximum(dcx, -dcx) <= R_LOCAL) & (B.maximum(dcz, -dcz) <= R_LOCAL)
        k1 = B.where(near, (dcx + R_LOCAL) * S + (dcz + R_LOCAL), 0)
        k2 = B.where(near, (R_LOCAL - dcx) * S + (R_LOCAL - dcz), 0)
        l1, l2 = t["local"][a0, k1], t["local"][b0, k2]
        lmax = B.maximum(l1, l2)
        t_loc = B.cast(lmax, "f64") * LOCAL_UNIT_S
        sat = lmax >= 254
        # zone ratios: 2 km, 4 km, 16 km (indices from non negative grid coordinates, floor division safe)
        q = B.zeros(a.shape[0], "i64")
        for name, z, w in (("k2", 2, 3), ("k4", 4, 6)):
            x0, z0, nzx, nzz = _zone_grid(z)
            ox, oz = GX0 - z * x0, GZ0 - z * z0
            zxa, zza = (txa + ox) // z, (tza + oz) // z
            zxb, zzb = (txb + ox) // z, (tzb + oz) // z
            ddx, ddz = zxb - zxa, zzb - zza
            inw = (B.maximum(ddx, -ddx) <= w) & (B.maximum(ddz, -ddz) <= w)
            row = t[name + "_idx"][zxa * nzz + zza]
            col = B.where(inw, (ddx + w) * (2 * w + 1) + (ddz + w), 0)
            v = t[name][B.maximum(row, 0), col]
            v = B.where(inw & (row >= 0), v, 0)
            q = B.where(q > 0, q, v)
        x0, z0, nzx, nzz = _zone_grid(16)
        ox, oz = GX0 - 16 * x0, GZ0 - 16 * z0
        ra = t["k16_idx"][((txa + ox) // 16) * nzz + (tza + oz) // 16]
        rb = t["k16_idx"][((txb + ox) // 16) * nzz + (tzb + oz) // 16]
        v = t["k16"][B.maximum(ra, 0), B.maximum(rb, 0)]
        q = B.where(q > 0, q, B.where((ra >= 0) & (rb >= 0), v, 0))
        dnode = B.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az))
        t_zone = dnode * t["kdec"][q]
        t_net = B.where(near, B.where(sat, B.maximum(t_zone, 254.0 * LOCAL_UNIT_S), t_loc), t_zone)
        t_net = B.where(a == b, 0.0, t_net)
        code = B.where((a < 0) | (b < 0), 1, B.where(t["node_comp"][a0] != t["node_comp"][b0], 2, 0))
        return acc_o + t_net + acc_d, code

    # ----------------------------------------------------------------------------------------- subway
    def subway_seconds(self, B: Backend, fx, fz, tx, tz, walk_scale):
        """Subway door to door seconds (inf where no station pair is near both ends). walk_scale divides the walk
        speed (the archetype speed_scale)."""
        from .plans import DETOUR, WALK_MS
        t = self.on(B)
        n = fx.shape[0]
        if not self.has_subway:
            return B.full(n, float("inf"), "f64")
        g = self.meta["subway"]

        def near(x, z):
            sx = B.cast(B.floor((x - g["x0"]) / g["cell"]), "i64")
            sz = B.cast(B.floor((z - g["z0"]) / g["cell"]), "i64")
            ok = (sx >= 0) & (sx < g["nx"]) & (sz >= 0) & (sz < g["nz"])
            idx = B.where(ok, sz * g["nx"] + sx, 0)
            return [B.where(ok, t["st_near"][idx, k], -1) for k in range(g["k"])]
        so, sd = near(fx, fz), near(tx, tz)
        inf = float("inf")
        ws = WALK_MS * walk_scale
        best = B.full(n, inf, "f64")
        wo, wd = [], []
        for s in so:
            s0 = B.maximum(s, 0)
            dx, dz = fx - t["st_x"][s0], fz - t["st_z"][s0]
            wo.append(B.where(s >= 0, B.sqrt(dx * dx + dz * dz) * DETOUR / ws, inf))
        for s in sd:
            s0 = B.maximum(s, 0)
            dx, dz = tx - t["st_x"][s0], tz - t["st_z"][s0]
            wd.append(B.where(s >= 0, B.sqrt(dx * dx + dz * dz) * DETOUR / ws, inf))
        for i, s in enumerate(so):
            for j, e in enumerate(sd):
                r = t["st_r"][B.maximum(s, 0), B.maximum(e, 0)]
                ride = B.where((s >= 0) & (e >= 0) & (r < 65535), B.cast(r, "f64"), inf)
                best = B.minimum(best, wo[i] + ride + wd[j])
        return best

    # ----------------------------------------------------------------------------------------- regional rail
    def regional_near(self, B: Backend, t, x, z):
        """The k nearest stations of the combined rail network around (x, z) (sparse 4 km blocks of 250 m cells), a
        list of k index arrays, -1 = none."""
        g = self.meta["regional"]
        nb = g["block"]
        cx = B.cast(B.floor((x - g["x0"]) / g["cell"]), "i64")
        cz = B.cast(B.floor((z - g["z0"]) / g["cell"]), "i64")
        ok = (cx >= 0) & (cx < g["nbx"] * nb) & (cz >= 0) & (cz < g["nbz"] * nb)
        cx, cz = B.where(ok, cx, 0), B.where(ok, cz, 0)
        bx, bz = cx // nb, cz // nb
        row = t["rg_blk"][bz * g["nbx"] + bx]
        ok = ok & (row >= 0)
        idx = B.where(ok, row * (nb * nb) + (cz - bz * nb) * nb + (cx - bx * nb), 0)
        return [B.where(ok, t["rg_near"][idx, k], -1) for k in range(g["k"])]

    def regional_seconds(self, B: Backend, fx, fz, tx, tz, walk_scale):
        """Door to door seconds on the combined rail network (inf where no station pair is near both ends or the
        file has no regional set); same rule as subway_seconds."""
        from .plans import DETOUR, WALK_MS
        n = fx.shape[0]
        if not self.has_regional:
            return B.full(n, float("inf"), "f64")
        t = self.on(B)
        so, sd = self.regional_near(B, t, fx, fz), self.regional_near(B, t, tx, tz)
        inf = float("inf")
        ws = WALK_MS * walk_scale
        best = B.full(n, inf, "f64")
        wo, wd = [], []
        for s in so:
            s0 = B.maximum(s, 0)
            dx, dz = fx - t["rg_x"][s0], fz - t["rg_z"][s0]
            wo.append(B.where(s >= 0, B.sqrt(dx * dx + dz * dz) * DETOUR / ws, inf))
        for s in sd:
            s0 = B.maximum(s, 0)
            dx, dz = tx - t["rg_x"][s0], tz - t["rg_z"][s0]
            wd.append(B.where(s >= 0, B.sqrt(dx * dx + dz * dz) * DETOUR / ws, inf))
        for i, s in enumerate(so):
            for j, e in enumerate(sd):
                r = t["rg_r"][B.maximum(s, 0), B.maximum(e, 0)]
                ride = B.where((s >= 0) & (e >= 0) & (r < 65535), B.cast(r, "f64"), inf)
                best = B.minimum(best, wo[i] + ride + wd[j])
        return best

    # ----------------------------------------------------------------------------------------- trip
    def trip_duration(self, B: Backend, fx, fz, tx, tz, speed_scale):
        """Same contract as plans.trip_duration: (duration s, flag). The flag is True for trips that road
        congestion does not slow down (walks and subway trips)."""
        from .plans import DETOUR, VEH_MS, VEH_OVERHEAD_S, WALK_MAX_M, WALK_MS
        dx, dz = tx - fx, tz - fz
        route = B.sqrt(dx * dx + dz * dz) * DETOUR
        walk = route < WALK_MAX_M
        net, code = self.road_seconds(B, fx, fz, tx, tz)
        line = VEH_OVERHEAD_S + route / (VEH_MS * speed_scale)
        ferry = FERRY_OVERHEAD_S + route / FERRY_MS
        road = B.where(code == 0, VEH_OVERHEAD_S + net / speed_scale, B.where(code == 1, line, ferry))
        rail = self.subway_seconds(B, fx, fz, tx, tz, speed_scale)
        if self.has_regional:
            rail = B.minimum(rail, self.regional_seconds(B, fx, fz, tx, tz, speed_scale))
        use_rail = rail < road
        dur = B.where(walk, route / WALK_MS, B.minimum(road, rail))
        return B.maximum(dur, 60.0), walk | use_rail


def load(path: Path | str = DEFAULT_PATH) -> TravelTable | None:
    path = Path(path)
    return TravelTable.load(path) if path.exists() else None


def resolve(travel) -> TravelTable | None:
    """Engine / state_at argument: None or "line" (default straight line model), "table" (default file) or a
    TravelTable."""
    if travel is None or travel == "line":
        return None
    if travel == "table":
        t = load()
        if t is None:
            raise FileNotFoundError(f"{DEFAULT_PATH} missing: run research/nationsim/build_travel.py")
        return t
    if isinstance(travel, TravelTable):
        return travel
    raise ValueError(f"unknown travel model {travel!r}")

