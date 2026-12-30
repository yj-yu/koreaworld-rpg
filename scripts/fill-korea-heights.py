#!/usr/bin/env python3
"""Real floor counts for the nationwide macro tiles (public/korea/m_{gx}_{gz}.bin).

build-korea-buildings.mjs gives a building a made-up height (hash of its centroid) when
V-World and Overture have neither a height nor a floor count. This script:
  1. finds those made-up heights exactly, by recomputing resolveHeight's hash branch
     from the stored footprint (centroid = mean of the stored vertices, or the OBB centre);
  2. replaces them, and any height more than one floor off, with 도로명주소 전자지도
     (TL_SPBD_BULD) floor counts, where a juso building contains the centroid and the areas
     agree (0.4 to 2.5);
  3. gives buildings whose height is still made up the median real height nearby (same use
     group and size bin, 3x3 cells of 80 m, at least 5 buildings), and sets hdr bit 12 (KB_HEST)
     on them so the data says which heights are estimates (bits 12 to 15 were unused;
     korea-stream ignores them).
Apartment blocks that still hold a made-up height after this are estimated from the measured blocks of a wider
neighbourhood by scripts/apartment-heights.mjs: run it after this script.

Usage: python3 scripts/fill-korea-heights.py raw/juso/juso-busan.jsonl.gz [more.jsonl.gz ...]
       python3 scripts/fill-korea-heights.py --stats   (only count made-up heights)
juso jsonl rows: {lon, lat, area, fl, ufl, use, name, ring:[[lon,lat],...]} (see building-heights notes).
"""
import gzip, json, math, os, re, struct, sys, zlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KDIR = os.path.join(ROOT, 'public', 'korea')
CHUNK = 500
LAT0, LON0, KX, KZ = 37.5665, 126.978, 88237.38064104556, 110950.0
KB_HEST = 1 << 12
FH = {1: 2.95, 2: 3.05, 6: 4.8}  # resolveHeight floor heights, others 3.65

M32 = 0xFFFFFFFF
EST_CELL, EST_MIN = 80.0, 5


def kgroup(hd):
    k = hd >> 4 & 7
    return 3 if k == 4 else k


def abin(a):
    return 0 if a < 60 else 1 if a < 120 else 2 if a < 250 else 3 if a < 500 else 4 if a < 1000 else 5


def imul(a, b):
    return (a * b) & M32


def rnd(a, b, s=0):
    """src/chunk-decode.js rnd, int32 semantics."""
    h = imul(((a * 73856093) ^ (b * 19349663) ^ (s * 83492791)) & M32, 2654435761)
    h ^= h >> 13
    h = imul(h, 1274126177)
    h ^= h >> 16
    return h / 4294967296


def jround(x):  # Math.round
    return math.floor(x + 0.5)


def enc_h8(h):
    if h <= 90:
        return max(7, min(180, jround(h * 2)))
    return max(181, min(255, 180 + jround((h - 90) / 5)))


def dec_h8(h8):
    return max(3.5, h8 * .5) if h8 <= 180 else 90 + (h8 - 180) * 5


def proc_heights(kind, cx, cz):
    """All heights resolveHeight's hash branch can give this kind at this centroid."""
    hs = rnd(jround(cx * 3), jround(cz * 3))
    f = math.floor
    if kind == 1:
        c = [35 + f(hs * 13) * 2.9, 12.5 + f(hs * 3) * 3.0]
    elif kind == 3:
        c = [15 + f(hs * 7) * 3.6, 8.5 + f(hs * 4) * 3.5]
    elif kind == 4:
        c = [13.5 + f(hs * 3) * 3.6]
    elif kind == 6:
        c = [7.2 + hs * 4.5]
    else:
        c = [4.6 + f(hs * 3) * 2.9]
    return {enc_h8(max(3.5, min(465, h))) for h in c}


# Same scope as scripts/patch-korea-buildings-overture.mjs (tests/korea-overture-buildings.mjs, korea-overture-nationwide.mjs):
# Seoul-listed chunks keep their gap-fill records and chunks outside the South Korea region rule (data/overture-korea-cores.json,
# tested on the chunk centre) stay byte-identical to the original tiles, so neither gets a new height or hdr bit 12.
def load_scope():
    man = json.load(open(os.path.join(ROOT, 'public', 'chunks', 'manifest.json'), encoding='utf-8'))
    seoul = set(man.get('chunks', {}).keys())
    R = json.load(open(os.path.join(ROOT, 'data', 'overture-korea-cores.json'), encoding='utf-8'))['region']

    def in_box(lon, lat, b):
        return b[0] <= lon <= b[2] and b[1] <= lat <= b[3]

    # makeInRegion in scripts/patch-korea-buildings-overture.mjs
    def in_region(lon, lat):
        if not in_box(lon, lat, R['bbox']):
            return False
        if any(in_box(lon, lat, b) for b in R['keep']):
            return True
        if any(in_box(lon, lat, b) for b in R['drop']):
            return False
        L = R['mdl']
        for i in range(len(L) - 1):
            (x0, y0), (x1, y1) = L[i], L[i + 1]
            if x0 <= lon <= x1:
                return lat < y0 + (y1 - y0) * (lon - x0) / (x1 - x0)
        return True

    def ok(tx, tz):
        if f'{tx},{tz}' in seoul:
            return False
        x, z = (tx + 0.5) * CHUNK, (tz + 0.5) * CHUNK
        return in_region(LON0 + x / KX, LAT0 - z / KZ)
    return ok


SCOPE = None


def tiles():
    for fn in sorted(os.listdir(KDIR)):
        m = re.match(r'm_(-?\d+)_(-?\d+)\.bin$', fn)
        if m:
            yield int(m[1]), int(m[2]), os.path.join(KDIR, fn)


def decode(path, gx, gz):
    raw = bytearray(zlib.decompress(open(path, 'rb').read(), -15))
    offs = struct.unpack_from('<1025I', raw, 4)
    out = []  # (byte offset of hdr, hdr, h8, cx, cz, area, pts or None)
    global SCOPE
    SCOPE = SCOPE or load_scope()
    for slot in range(1024):
        a, b = offs[slot], offs[slot + 1]
        if b <= a:
            continue
        tx, tz = gx * 32 + (slot & 31), gz * 32 + (slot >> 5)
        if not SCOPE(tx, tz):
            continue
        cx0, cz0 = tx * CHUNK, tz * CHUNK
        o = a
        n = struct.unpack_from('<H', raw, o)[0]
        o += 2
        for _ in range(n):
            hd, h8, ay = struct.unpack_from('<HBB', raw, o)
            nv = hd & 15
            ob = o
            o += 4
            if nv == 0:
                qx, qz, hw, hdp = struct.unpack_from('<HHBB', raw, o)
                o += 6
                cx, cz = qx / 64 - 250 + cx0, qz / 64 - 250 + cz0
                ow, od = hw / 2, hdp / 2
                ang = ay * math.pi / 256
                ux, uz = math.cos(ang) * ow / 2, math.sin(ang) * ow / 2
                nx, nz = -math.sin(ang) * od / 2, math.cos(ang) * od / 2
                pts = [(cx - ux - nx, cz - uz - nz), (cx + ux - nx, cz + uz - nz),
                       (cx + ux + nx, cz + uz + nz), (cx - ux + nx, cz - uz + nz)]
                area = ow * od
            else:
                q = struct.unpack_from('<%dH' % (nv * 2), raw, o)
                o += nv * 4
                pts = [(q[i] / 64 - 250 + cx0, q[i + 1] / 64 - 250 + cz0) for i in range(0, nv * 2, 2)]
                cx = sum(p[0] for p in pts) / nv
                cz = sum(p[1] for p in pts) / nv
                area = abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(nv))) / 2
            out.append((ob, hd, h8, cx, cz, area, pts))
        # signs follow; not touched
    return raw, out


def encode(raw):
    c = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return c.compress(bytes(raw)) + c.flush()


def min_width(pts):
    """footprint-metrics minAreaRect min side: min over hull edges of the narrower extent."""
    from shapely.geometry import MultiPoint
    hull = MultiPoint(pts).convex_hull
    if hull.geom_type != 'Polygon':
        return 0.1
    c = list(hull.exterior.coords)[:-1]
    best = 1e9
    for i in range(len(c)):
        x0, z0 = c[i]
        x1, z1 = c[(i + 1) % len(c)]
        L = math.hypot(x1 - x0, z1 - z0)
        if L < 1e-6:
            continue
        ux, uz = (x1 - x0) / L, (z1 - z0) / L
        us = [(p[0] - x0) * ux + (p[1] - z0) * uz for p in c]
        vs = [-(p[0] - x0) * uz + (p[1] - z0) * ux for p in c]
        best = min(best, min(max(us) - min(us), max(vs) - min(vs)))
    return best


def load_juso(files):
    from shapely.geometry import Polygon
    polys, fl, use = [], [], []
    for fn in files:
        with gzip.open(fn, 'rt', encoding='utf-8') as f:
            for line in f:
                r = json.loads(line)
                if not r.get('fl') or r['fl'] <= 0 or not r.get('ring') or len(r['ring']) < 4:
                    continue
                ring = [((lon - LON0) * KX, -(lat - LAT0) * KZ) for lon, lat in r['ring']]
                try:
                    p = Polygon(ring)
                    if not p.is_valid:
                        p = p.buffer(0)
                    if p.is_empty or p.area < 8:
                        continue
                except Exception:
                    continue
                polys.append(p)
                fl.append(int(r['fl']))
                use.append(r.get('use') or '')
    return polys, fl, use


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    stats_only = '--stats' in sys.argv
    juso = None
    if args:
        from shapely import STRtree, points
        polys, jfl, juse = load_juso(args)
        tree = STRtree(polys)
        print(f'[korea-heights] juso buildings with floors: {len(polys):,}')
        juso = (polys, jfl, juse, tree)
    est_nb = 0
    tot = proc = matched = changed = kindfix = needle = slender = flagged = 0
    tiles_written = 0
    for gx, gz, path in tiles():
        raw, bl = decode(path, gx, gz)
        if juso:
            from shapely import points
            P = points([(b[3], b[4]) for b in bl]) if bl else []
            hits = juso[3].query(P, predicate='within') if bl else np.zeros((2, 0), int)
            best = {}
            for bi, ji in zip(hits[0], hits[1]):
                r = juso[0][ji].area / max(bl[bi][5], 1)
                if 0.4 <= r <= 2.5:
                    s = abs(math.log(r))
                    if bi not in best or s < best[bi][1]:
                        best[bi] = (ji, s)
        res = []  # per building: [hd, h8, is_proc]
        for i, (ob, hd, h8, cx, cz, area, pts) in enumerate(bl):
            tot += 1
            kind = hd >> 4 & 7
            is_proc = bool(hd & KB_HEST) or h8 in proc_heights(kind, cx, cz)  # rerun: flagged ones stay estimates
            proc += is_proc
            nhd, nh8 = hd & ~KB_HEST, h8
            m = best.get(i) if juso else None
            if m:
                matched += 1
                ji = m[0]
                fl = juso[1][ji]
                use = juso[2][ji]
                k2 = kind
                if use.startswith('02001') and fl >= 5 and kind != 1:
                    k2 = 1
                h = fl * FH.get(k2, 3.65)
                if h >= 25 and h / math.sqrt(max(area, 1)) > 4:
                    needle += 1  # fragment of a bigger building: do not give it tower floors
                    h = None
                if h is not None:
                    mw = min_width(pts)
                    if h >= 10 and h / mw > 12:
                        h = 11 * mw
                        slender += 1
                if h is not None and (is_proc or abs(dec_h8(h8) - h) > FH.get(k2, 3.65) * 1.01 or k2 != kind):
                    nh8 = enc_h8(max(3.5, min(465, h)))
                    if k2 != kind:
                        kindfix += 1
                        nhd = (nhd & ~(7 << 4)) | (k2 << 4)
                    changed += 1
                    is_proc = False
                elif h is not None:
                    is_proc = False  # juso agrees with the stored height
            res.append([nhd, nh8, is_proc])
        # made-up heights left: median of real heights nearby (same use group and size bin, 3x3 cells of 80 m)
        cells = {}
        for i, b in enumerate(bl):
            if not res[i][2]:
                k = (int(b[3] // EST_CELL), int(b[4] // EST_CELL), kgroup(res[i][0]), abin(b[5]))
                cells.setdefault(k, []).append(dec_h8(res[i][1]))
        cache = {}
        for i, b in enumerate(bl):
            if not res[i][2]:
                continue
            g, ab = kgroup(res[i][0]), abin(b[5])
            ix, iz = int(b[3] // EST_CELL), int(b[4] // EST_CELL)
            key = (ix, iz, g, ab)
            if key not in cache:
                v = []
                for dx in (-1, 0, 1):
                    for dz in (-1, 0, 1):
                        v.extend(cells.get((ix + dx, iz + dz, g, ab), ()))
                cache[key] = float(np.median(v)) if len(v) >= EST_MIN else None
            h = cache[key]
            if h is not None:
                if h >= 25 and h / math.sqrt(max(b[5], 1)) > 4:
                    h = 4 * math.sqrt(max(b[5], 1))
                if h >= 10:
                    mw = min_width(b[6])
                    if h / mw > 12:
                        h = 11 * mw
                res[i][1] = enc_h8(max(3.5, min(465, h)))
                est_nb += 1
            res[i][0] |= KB_HEST
            flagged += 1
        dirty = False
        for (ob, hd, h8, *_), (nhd, nh8, _) in zip(bl, res):
            if (nhd, nh8) != (hd, h8):
                struct.pack_into('<HB', raw, ob, nhd, nh8)
                dirty = True
        if dirty and not stats_only:
            open(path, 'wb').write(encode(raw))
            tiles_written += 1
    print(f'[korea-heights] buildings {tot:,}, made-up heights {proc:,} ({proc / max(tot, 1):.1%})')
    if juso:
        print(f'[korea-heights] juso matched {matched:,}, heights set {changed:,}, apartment kind fixes {kindfix:,}, '
              f'needle fragments skipped {needle:,}, slender capped {slender:,}')
    print(f'[korea-heights] still estimated (flag bit 12) {flagged:,}, of which set from nearby real heights {est_nb:,}, tiles written {tiles_written}')


if __name__ == '__main__':
    main()
