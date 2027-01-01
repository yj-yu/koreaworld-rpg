#!/usr/bin/env python3
"""Finds the plastic greenhouses among the buildings of the nationwide tiles (public/korea/m_{gx}_{gz}.bin) and drops blocks that do not exist.

V-World draws every greenhouse, or a whole field of them, as a building without use or height, so they stood as shops and flats in the
paddies. A building becomes a greenhouse (header bit 13, kind 6, height byte 3, no glass; public/props/greenhouses.js draws the rows) when
  1. OpenStreetMap maps one there (Overture building class greenhouse within 6 m of its centre), or
  2. it was judged by eye on the satellite picture (data/places/korea-large-blocks.json, rows lat, lon, class: g greenhouse, b building,
     x nothing there or not one building), or
  3. a gradient boosted model gives it a probability over P_MIN. The model reads Sentinel-2 surface reflectance (Copernicus, two clear
     scenes, late winter and late spring) of the outline and of the 200 m around it, and learns from 1, 2 and the buildings of known height.
     It takes turf and running tracks for film, so a block whose centre lies on a mapped stadium, pitch or track never becomes one this way.
Rows of class x are taken out of the tile. Only buildings of estimated height (bit 12) outside Seoul's own chunks change, only the outcome is
stored. Everything found by 3 is an estimate. `--check` prints how often the model is right on 3 km blocks it did not see and writes nothing.

Usage: python3 scripts/mark-korea-greenhouses.py --bbox=125.9,36.9,127.86,38.3 --cache=/tmp/kh [--with=/tmp/other/train.npz] [--check]
--cache holds overture.pkl of scripts/estimate-korea-heights.py (run that first) and keeps the samples; --with adds training rows of
another region. Needs numpy, scipy, scikit-learn, rasterio, requests. Run `node scripts/bake-korea-capacity.mjs` afterwards.
"""
import importlib.util, json, os, pickle, re, struct, sys, time
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('fill', os.path.join(ROOT, 'scripts', 'fill-korea-heights.py'))
fill = importlib.util.module_from_spec(spec); spec.loader.exec_module(fill)
KX, KZ, LAT0, LON0 = fill.KX, fill.KZ, fill.LAT0, fill.LON0
GREEN, P_MIN, MIN_A, H8 = 1 << 13, 0.8, 300, 3
BANDS = ('B02', 'B03', 'B04', 'B08', 'B11', 'B12')
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
SEASONS = ((2, 3), (5, 6))


def scenes(box):
    """The clearest scene of each season for every 100 km square the box touches (UTM zone 52, band S)."""
    import requests
    from concurrent.futures import ThreadPoolExecutor
    from rasterio.warp import transform
    S = requests.Session(); squares = set()
    lon, lat = (v.ravel() for v in np.meshgrid(np.linspace(box[0], box[2], 30), np.linspace(box[1], box[3], 30)))
    for zone in (51, 52):
        g = (lon >= 126) == (zone == 52)
        if not g.any(): continue
        for x, y in zip(*transform('EPSG:4326', f'EPSG:326{zone}', lon[g], lat[g])):
            band = 'S' if y >= 3543000 else 'R'  # latitude 32
            squares.add((zone, band, ('JKLMNPQR' if zone % 3 == 2 else 'STUVWXYZ' if zone % 3 == 0 else 'ABCDEFGH')[int(x // 1e5) - 1], 'ABCDEFGHJKLMNPQRSTUV'[(int(y // 1e5) + (5 if zone % 2 == 0 else 0)) % 20]))
    year = time.gmtime().tm_year

    def one(j):
        (z, b, c, r), s, y, m = j; out = []
        t = S.get(S2 + f'?list-type=2&prefix=sentinel-s2-l2a-cogs/{z}/{b}/{c}{r}/{y}/{m}/&delimiter=/', timeout=60).text
        for p in re.findall(r'<Prefix>([^<]+/)</Prefix>', t):
            n = p.rstrip('/').split('/')[-1]
            if not n.startswith('S2'): continue
            q = S.get(S2 + p + n + '.json', timeout=60)
            if q.ok:
                q = q.json()['properties']; empty = q.get('s2:nodata_pixel_percentage') or 0
                out.append(((z, c + r), s, (q.get('eo:cloud_cover') or 0) + 2 * (q.get('s2:snow_ice_percentage') or 0) + (200 if empty > 50 else empty), S2 + p))
        return out
    jobs = [(q, s, y, m) for q in sorted(squares) for s, ms in enumerate(SEASONS) for y in (year, year - 1) for m in ms]
    with ThreadPoolExecutor(12) as ex: found = [r for o in ex.map(one, jobs) for r in o]
    best = []
    for key in sorted({r[:2] for r in found}):
        best += [(key[0][0], key[1], r[3]) for r in sorted((r for r in found if r[:2] == key), key=lambda r: r[2])[:2] if r[2] < 20]
    return best


def points(P):
    """A grid of points inside an outline."""
    P = np.asarray(P, float); lo, hi = P.min(0), P.max(0); n = int(np.clip((hi - lo).max() / 8, 4, 12))
    g = np.stack(np.meshgrid(*(np.linspace(lo[i], hi[i], n + 2)[1:-1] for i in (0, 1))), -1).reshape(-1, 2)
    q = np.roll(P, -1, 0); X, Z = g[:, 0, None], g[:, 1, None]
    with np.errstate(all='ignore'):
        hit = ((P[:, 1] > Z) != (q[:, 1] > Z)) & (X < (q[:, 0] - P[:, 0]) * (Z - P[:, 1]) / (q[:, 1] - P[:, 1]) + P[:, 0])
    g = g[hit.sum(1) % 2 == 1]
    return g if len(g) else P.mean(0)[None]


def sample(outlines, box):
    """[building, season, band, (mean, spread, mean of the 200 m around)] of the reflectance, NaN where no scene covers it."""
    import rasterio
    from concurrent.futures import ThreadPoolExecutor
    from rasterio.warp import transform
    from scipy.ndimage import uniform_filter
    os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', CPL_VSIL_CURL_CHUNK_SIZE='10485760', GDAL_CACHEMAX='256')
    S = [points(p) for p in outlines]; n = len(S); cnt = np.array([len(q) for q in S]); own = np.repeat(np.arange(n), cnt); S = np.concatenate(S)
    first = np.r_[0, np.cumsum(cnt)[:-1]] + cnt // 2; F = np.full((n, len(SEASONS), len(BANDS), 3), np.nan, np.float32)
    ll = S[:, 0] / KX + LON0, LAT0 - S[:, 1] / KZ; xy = {z: [np.array(v) for v in transform('EPSG:4326', f'EPSG:326{z}', *ll)] for z in (51, 52)}

    def one(a):
        (zone, s, url), b = a
        for left in range(4, -1, -1):
            try:
                with rasterio.open('/vsicurl/' + url + BANDS[b] + '.tif') as d:
                    T = d.transform; c, r = (xy[zone][0] - T.c) / T.a, (xy[zone][1] - T.f) / T.e; ok = (c >= 0) & (r >= 0) & (c < d.width) & (r < d.height)
                    if (np.isnan(F[:, s, b, 0]) & ok[first]).sum() <= .01 * ok[first].sum(): return  # an earlier scene has them
                    A = d.read(1).astype(np.float32); break
            except rasterio.errors.RasterioError:
                if not left: raise
                time.sleep(3)
        c, r = np.where(ok, c, 0).astype(int), np.where(ok, r, 0).astype(int); v = np.where(ok, A[r, c], 0)
        g = (np.bincount(own, weights=v <= 0, minlength=n) == 0) & np.isnan(F[:, s, b, 0])
        m = np.bincount(own, weights=v, minlength=n) / cnt; sd = np.sqrt(np.maximum(0, np.bincount(own, weights=v * v, minlength=n) / cnt - m * m))
        w = uniform_filter(A, int(200 / T.a))[r[first], c[first]]
        F[g, s, b] = np.c_[m, sd, w][g]
    for sc in scenes(box):
        with ThreadPoolExecutor(3) as ex: list(ex.map(one, [(sc, b) for b in range(len(BANDS))]))
        print('[mark-korea-greenhouses]', sc[2].split('/')[-2], f'{np.isfinite(F[:, :, :, 0]).all((1, 2)).mean():.2f} covered', flush=True)
    return F


def features(F, A):
    m, w = F[..., 0], F[..., 2]; d = lambda q, a, b: (q[:, :, a] - q[:, :, b]) / (q[:, :, a] + q[:, :, b])
    return np.c_[F.reshape(len(F), -1), d(m, 3, 2), d(m, 3, 4), d(m, 2, 0), d(m, 4, 5), d(m, 1, 4), np.log(A), d(w, 3, 2), (m / w).reshape(len(F), -1)]


def drop(raw, gone):
    """The tile without the building records that start at the offsets in `gone`."""
    out, off = bytearray(raw[:4 + 1025 * 4]), []
    for sl in range(1024):
        o0, o1 = struct.unpack_from('<II', raw, 4 + sl * 4); off.append(len(out))
        if o1 <= o0 + 2: out += raw[o0:o1]; continue
        o, n, body = o0 + 2, struct.unpack_from('<H', raw, o0)[0], bytearray()
        kept = 0
        for _ in range(n):
            nv = raw[o] & 15; size = 4 + (nv * 4 or 6)
            if o not in gone: body += raw[o:o + size]; kept += 1
            o += size
        out += struct.pack('<H', kept) + body + raw[o:o1]
    off.append(len(out)); struct.pack_into('<1025I', out, 4, *off)
    return out


def main():
    from scipy.spatial import cKDTree
    from sklearn.ensemble import HistGradientBoostingClassifier
    args = dict(a.lstrip('-').split('=', 1) if '=' in a else (a.lstrip('-'), '1') for a in sys.argv[1:])
    box = [float(v) for v in args['bbox'].split(',')]; cache, check = args['cache'], 'check' in args
    ok = fill.load_scope(); at = lambda la, lo: ((lo - LON0) * KX, (LAT0 - la) * KZ)
    tiles, R, shape = [], [], []
    for gx, gz, path in fill.tiles():
        x0, z0 = gx * 16000, gz * 16000
        if LON0 + (x0 + 16000) / KX < box[0] or LON0 + x0 / KX > box[2] or LAT0 - z0 / KZ < box[1] or LAT0 - (z0 + 16000) / KZ > box[3]: continue
        raw, B = fill.decode(path, gx, gz); t = len(tiles); tiles.append((path, bytearray(raw)))
        for ob, hd, h8, x, z, a, pts in B:
            if box[0] <= LON0 + x / KX <= box[2] and box[1] <= LAT0 - z / KZ <= box[3] and ok(int(x // 500), int(z // 500)):
                R.append((t, ob, hd, x, z, a)); shape.append(pts)
    t, ob, hd, X, Z, A = map(np.array, zip(*R)); P = np.c_[X, Z]; est = (hd >> 12 & 1) == 1; K = cKDTree(P)
    y = np.full(len(R), -1); ov = pickle.load(open(os.path.join(cache, 'overture.pkl'), 'rb'))
    mapped = np.array([at(q[1], q[0]) for q in ov['bld'] if q[3] == 'greenhouse']).reshape(-1, 2)
    osm = np.isfinite(cKDTree(mapped).query(P, distance_upper_bound=6)[0]) if len(mapped) else np.zeros(len(R), bool)
    import shapely
    sport = shapely.from_wkb([q[1] for q in ov['lu'] if q[0] in ('stadium', 'track', 'pitch')]); arena = np.zeros(len(R), bool)
    if len(sport): arena[shapely.STRtree(sport).query(shapely.points(LON0 + X / KX, LAT0 - Z / KZ), predicate='within')[0]] = True
    y[osm] = 1; gone, eye = np.zeros(len(R), bool), np.zeros(len(R), bool)
    rows = [r for r in json.load(open(os.path.join(ROOT, 'data', 'places', 'korea-large-blocks.json')))['rows'] if box[0] <= r[1] <= box[2] and box[1] <= r[0] <= box[3]]
    for la, lo, c in rows:
        d, i = K.query(at(la, lo))
        if d > 3: continue
        eye[i] = True; gone[i] = c == 'x'; y[i] = {'g': 1, 'b': 0, 'x': -1}[c]
    # buildings of known height are the counter examples; a sample of them is enough
    known = ~est & (y < 0) & (A >= MIN_A) & (np.random.default_rng(1).random(len(R)) < .2); y[known] = 0
    use = np.where((A >= MIN_A) & (est | known | (y >= 0)))[0]; keep = os.path.join(cache, 's2.npz')
    if os.path.exists(keep) and len(np.load(keep)['F']) == len(use): F = np.load(keep)['F']
    else: F = sample([shape[i] for i in use], box); np.savez_compressed(keep, F=F)
    Q, yy, a = features(F, A[use]), y[use], A[use]; full = np.isfinite(F[:, :, :, 0]).all((1, 2)); w = np.where(eye[use], 15., 1.)
    fold = (np.floor(X[use] / 3000).astype(int) * 7 + np.floor(Z[use] / 3000).astype(int) * 13) % 5
    other = np.load(args['with']) if 'with' in args else None

    def fit(tr):
        q, v, s = Q[tr], yy[tr], w[tr]
        if other is not None: q, v, s = np.r_[q, other['Q']], np.r_[v, other['y']], np.r_[s, other['w']]
        return HistGradientBoostingClassifier(max_iter=250, learning_rate=.08, l2_regularization=1., random_state=1).fit(q, v, sample_weight=s)
    p = np.zeros(len(use))
    for turn in range(2):
        # V-World gives some greenhouses a height too: in the second turn those no longer count as buildings
        tr = (yy >= 0) & full & ~(known[use] & (p > .5))
        for f in range(5):
            g = full & (fold == f)
            if g.any(): p[g] = fit(tr & ~g).predict_proba(Q[g])[:, 1]
    e = eye[use] & full & (yy >= 0); m = p > P_MIN
    print(f'[mark-korea-greenhouses] judged by eye: {(m & e & (yy == 1)).sum()} of {(e & (yy == 1)).sum()} greenhouses found, {(m & e & (yy == 0)).sum()} of {(e & (yy == 0)).sum()} buildings taken for one; '
          f'mapped ones found {(m & osm[use] & full).sum()} of {(osm[use] & full).sum()}; {m[known[use]].sum()} of {known.sum()} with a known height look like one and stay')
    np.savez_compressed(os.path.join(cache, 'train.npz'), Q=Q[tr], y=yy[tr], w=w[tr])
    green = osm | (y == 1); green[use[m & (yy != 0) & ~arena[use]]] = True; green &= est & ~gone; gone &= est
    new = green & (hd & GREEN == 0); touched = set(t[new]) | set(t[gone])
    print(f'[mark-korea-greenhouses] {green.sum()} greenhouses ({(green & osm).sum()} mapped, {(green & eye).sum()} by eye), {A[green].sum() / 1e6:.1f} km2; {gone.sum()} blocks removed; {len(touched)} tiles')
    if check: return
    for i in np.where(new)[0]:
        struct.pack_into('<HB', tiles[t[i]][1], ob[i], int(hd[i]) & ~0xFF0 | GREEN | 6 << 4 | 2 << 8, H8)
    for q in touched:
        path, raw = tiles[q]; dead = set(ob[gone & (t == q)].tolist())
        open(path, 'wb').write(fill.encode(drop(raw, dead) if dead else raw))


if __name__ == '__main__':
    main()
