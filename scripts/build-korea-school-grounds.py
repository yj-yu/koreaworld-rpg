#!/usr/bin/env python3
"""Classify the ground of every school, kindergarten and sports pitch in Korea from Sentinel-2 satellite imagery.

Most Korean school playgrounds are bare granite sand (masato), some are artificial turf, a few are natural grass. Map data
only says "school" or "pitch", so the ground was drawn as lawn everywhere. Here each 10 m point inside those polygons
gets a class read from a cloud-free Sentinel-2 L2A scene (10 m bands B02, B03, B04, B08):
  1 dirt   (bright, reddish, little chlorophyll: B04 >= 0.19, B04 >= 1.25 B02, NDVI < 0.25, or very bright and not green)
  2 turf   (green but low NDVI: artificial turf; also courts painted green)
  3 plants (NDVI >= 0.4: lawns, trees, flower beds)
  4 paved  (everything else: buildings, asphalt yards, courts)
Isolated dirt or turf points (fewer than 3 of the same class in their 3x3 neighbourhood) fall back to plants or paved.
Points under clouds or cloud shadows (SCL 3, 8, 9, 10) in every candidate scene use the OSM surface tag, else dirt
inside schools and paved elsewhere (a model guess, flagged by the class itself not being satellite based is not stored).

Output: public/korea/sg_{gx}_{gz}.bin (deflate-raw) per 16 km macro tile with at least one point:
  u32 magic 'SKSG', u16 n (1600), u16 cell (10 m), then n*n u8 classes for points (gx*16000 + i*10, gz*16000 + j*10).
Tile list goes to korea-atlas.json as sgTiles [gx, gz, ...]. src/korea-stream.js buildTerrain reads it.

Sources: polygons from Overture Maps base/land_use (OpenStreetMap contributors, ODbL); imagery: contains modified
Copernicus Sentinel data 2025 (free and open licence), read as COGs from the public AWS bucket sentinel-cogs, no key.
Usage: python3 scripts/build-korea-school-grounds.py [--only 36.61,127.50,3000] [--workers 4]
"""
import json, os, sys, zlib, struct, time, math, re, urllib.request
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = '/tmp/koop-sg'
REL = '2026-11-18.0'
N, CELL, MACRO = 1600, 10, 16000
S3 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com'
MONTHS = [(2025, 4), (2025, 5), (2025, 9), (2025, 10), (2024, 5), (2024, 9), (2024, 10)]
args = sys.argv[1:]
ONLY = [float(v) for v in args[args.index('--only') + 1].split(',')] if '--only' in args else None
WORKERS = int(args[args.index('--workers') + 1]) if '--workers' in args else 4
os.makedirs(CACHE, exist_ok=True)
for k, v in {'GDAL_DISABLE_READDIR_ON_OPEN': 'EMPTY_DIR', 'CPL_VSIL_CURL_ALLOWED_EXTENSIONS': '.tif', 'GDAL_CACHEMAX': '3000',
             'GDAL_HTTP_MAX_RETRY': '5', 'GDAL_HTTP_RETRY_DELAY': '2', 'VSI_CACHE': 'TRUE'}.items():
    os.environ.setdefault(k, v)


def fetch_polygons():
    fp = os.path.join(CACHE, f'landuse-{REL}.json')
    if os.path.exists(fp):
        return json.load(open(fp))
    import pyarrow.fs as pafs, pyarrow.dataset as ds
    import shapely.wkb as wkb
    W, S, E, Nn = 124.48, 33.02, 131.97, 38.68
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
    d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land_use/', filesystem=s3, format='parquet')
    f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < Nn) & (ds.field('bbox', 'ymax') > S)
         & ds.field('class').isin(['school', 'kindergarten', 'pitch', 'track']))
    rows = []
    for r in d.to_table(filter=f, columns=['id', 'class', 'geometry', 'source_tags', 'surface']).to_pylist():
        t = dict(r['source_tags'] or [])
        if t.get('indoor') == 'yes' or t.get('location') in ('indoor', 'underground', 'roof', 'rooftop') or t.get('layer', '0') not in ('0', ''):
            continue
        g = wkb.loads(r['geometry'])
        for p in (list(g.geoms) if g.geom_type == 'MultiPolygon' else [g] if g.geom_type == 'Polygon' else []):
            rows.append({'c': r['class'], 'sf': (r['surface'] or t.get('surface', '')),
                         'ring': [[round(x, 7), round(y, 7)] for x, y in p.exterior.coords],
                         'holes': [[[round(x, 7), round(y, 7)] for x, y in h.coords] for h in p.interiors]})
    json.dump(rows, open(fp, 'w'))
    return rows


def surface_guess(sf, school):
    s = (sf or '').lower()
    if re.search(r'sand|dirt|soil|clay|gravel|ground|earth', s): return 1
    if re.search(r'artificial|turf|plastic', s): return 2
    if 'grass' in s: return 2  # Overture recreation_grass covers both; turf is the common case on Korean pitches
    if re.search(r'paved|asphalt|concrete|tartan|rubber|urethan|우레탄|acrylic|tiles', s): return 4
    return 1 if school else 4


def list_scenes(tile):
    fp = os.path.join(CACHE, f'scenes-{tile}.json')
    if os.path.exists(fp):
        return json.load(open(fp))
    z, b, sq = tile[:2], tile[2], tile[3:]
    names = []
    for y, m in MONTHS:
        x = urllib.request.urlopen(f'{S3}/?list-type=2&prefix=sentinel-s2-l2a-cogs/{z}/{b}/{sq}/{y}/{m}/&delimiter=/', timeout=60).read().decode()
        names += [(y, m, p.rstrip('/').split('/')[-1]) for p in re.findall(r'<Prefix>([^<]*L2A/)</Prefix>', x)]

    def meta(t):
        y, m, s = t
        try:
            j = json.loads(urllib.request.urlopen(f'{S3}/sentinel-s2-l2a-cogs/{z}/{b}/{sq}/{y}/{m}/{s}/{s}.json', timeout=60).read())
            p = j['properties']
            return {'base': f'{S3}/sentinel-s2-l2a-cogs/{z}/{b}/{sq}/{y}/{m}/{s}/', 'cloud': p.get('eo:cloud_cover', 100), 'nodata': p.get('s2:nodata_pixel_percentage', 100), 'id': s}
        except Exception:
            return None
    with ThreadPoolExecutor(16) as ex:
        sc = [s for s in ex.map(meta, names) if s and s['cloud'] < 30]
    sc.sort(key=lambda s: (s['cloud'] + s['nodata'] * .2))
    json.dump(sc, open(fp, 'w'))
    return sc


def classify(B2, B3, B4, B8):
    nd = (B8 - B4) / (B8 + B4 + 1e-6)
    c = np.full(B2.shape, 4, np.uint8)
    c[nd >= .4] = 3
    c[(B3 >= B4 * 1.12) & (nd < .4) & (B3 >= .1)] = 2
    c[((B4 >= .19) & (B4 >= 1.25 * B2) & (nd < .25)) | ((B4 >= .28) & (B4 >= 1.1 * B2) & (B3 <= B4 * 1.05) & (nd < .2))] = 1
    return c


def process_tile(job):
    """job: (tile, [(poly index, xs, zs, school flag, surface guess)]) -> list of (xs, zs, cls) arrays."""
    import rasterio
    from rasterio.windows import Window
    from pyproj import Transformer
    tile, items, O = job
    scenes = list_scenes(tile)[:4]
    allx = np.concatenate([it[1] for it in items]); allz = np.concatenate([it[2] for it in items])
    lat = O['lat'] - allz / O['kz']; lon = O['lon'] + allx / O['kx']
    cls = np.zeros(len(allx), np.uint8)
    used = []
    for sc in scenes:
        todo = np.nonzero(cls == 0)[0]
        if not len(todo): break
        try:
            ds = {b: rasterio.open(sc['base'] + b + '.tif') for b in ('B02', 'B03', 'B04', 'B08', 'SCL')}
        except Exception as e:
            print('[sg] open fail', sc['id'], e, file=sys.stderr); continue
        tr = Transformer.from_crs(4326, ds['B04'].crs, always_xy=True)
        ux, uy = tr.transform(lon[todo], lat[todo])
        T = ds['B04'].transform
        col = np.floor((ux - T.c) / T.a).astype(np.int64); row = np.floor((uy - T.f) / T.e).astype(np.int64)
        ok = (col >= 1) & (row >= 1) & (col < ds['B04'].width - 1) & (row < ds['B04'].height - 1)
        todo, col, row = todo[ok], col[ok], row[ok]
        if not len(todo):
            continue
        # read in 1024 px blocks that hold points, so each COG block is fetched once
        bk = (row // 1024) * 64 + col // 1024
        for k in np.unique(bk):
            sel = bk == k; r0, c0 = (k // 64) * 1024, (k % 64) * 1024
            rr, cc = row[sel] - r0, col[sel] - c0
            rmin, rmax, cmin, cmax = max(0, rr.min() - 1), rr.max() + 2, max(0, cc.min() - 1), cc.max() + 2
            win = Window(c0 + cmin, r0 + rmin, cmax - cmin, rmax - rmin)
            try:
                band = {b: ds[b].read(1, window=win, boundless=True, fill_value=0).astype(np.float32) / 1e4 for b in ('B02', 'B03', 'B04', 'B08')}
                scl = ds['SCL'].read(1, window=Window((c0 + cmin) // 2, (r0 + rmin) // 2, (cmax - cmin) // 2 + 2, (rmax - rmin) // 2 + 2), boundless=True, fill_value=0)
            except Exception as e:
                print('[sg] read fail', sc['id'], e, file=sys.stderr); continue
            c = classify(band['B02'], band['B03'], band['B04'], band['B08'])
            # mode filter for dirt and turf: needs 3 of the same class in its 3x3 block (incl. itself)
            for v in (1, 2):
                m = (c == v).astype(np.int8); s = sum(np.roll(np.roll(m, a, 0), b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1))
                c[(c == v) & (s < 3)] = 4
            lr, lc = rr - rmin, cc - cmin
            sv = scl[np.clip((r0 + rr) // 2 - (r0 + rmin) // 2, 0, scl.shape[0] - 1), np.clip((c0 + cc) // 2 - (c0 + cmin) // 2, 0, scl.shape[1] - 1)]
            good = (band['B04'][lr, lc] > 0) & ~np.isin(sv, (0, 1, 3, 8, 9, 10, 11))
            idx = todo[sel][good]
            cls[idx] = c[lr[good], lc[good]]
        used.append(sc['id'])
        for d in ds.values(): d.close()
    out, k = [], 0
    for it in items:
        n = len(it[1]); c = cls[k:k + n].copy(); k += n
        miss = c == 0; c[miss] = it[4]
        # dirt-tagged pitches: grey shadowed points are still dirt; school pitches with no tag: grey becomes dirt too
        if it[0] == 'pitch' and it[4] == 1: c[c == 4] = 1
        out.append((it[1], it[2], c, int(miss.sum())))
    print(f'[sg] {tile}: {len(items)} polygons, {len(allx)} points, scenes {used}', file=sys.stderr, flush=True)
    return out


def main():
    import mgrs, shapely
    from shapely.geometry import Polygon
    O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    rows = fetch_polygons()
    M = mgrs.MGRS()
    schools, jobs = [], {}
    prio = {'school': 0, 'kindergarten': 0, 'track': 1, 'pitch': 2}
    rows.sort(key=lambda r: prio[r['c']])  # pitches written last win over the school ground around them
    polys = []
    for r in rows:
        ring = np.array(r['ring']); cx, cy = ring[:, 0].mean(), ring[:, 1].mean()
        if ONLY and math.hypot((cy - ONLY[0]) * 110950, (cx - ONLY[1]) * 88237) > ONLY[2]: continue
        xz = lambda pts: [((lo - O['lon']) * O['kx'], -(la - O['lat']) * O['kz']) for lo, la in pts]
        try:
            P = Polygon(xz(r['ring']), [xz(h) for h in r['holes']])
        except Exception:
            continue
        if not P.is_valid: P = P.buffer(0)
        if P.is_empty or P.area < 150 or (r['c'] != 'pitch' and P.area > 3e5) or (r['c'] == 'pitch' and P.area > 1.2e5): continue
        x0, z0, x1, z1 = P.bounds
        gx = np.arange(math.ceil(x0 / CELL), math.floor(x1 / CELL) + 1) * CELL; gz = np.arange(math.ceil(z0 / CELL), math.floor(z1 / CELL) + 1) * CELL
        if not len(gx) or not len(gz): continue
        X, Z = np.meshgrid(gx, gz); X = X.ravel().astype(np.float64); Z = Z.ravel().astype(np.float64)
        m = shapely.contains_xy(P, X, Z)
        if not m.any(): continue
        tile = M.toMGRS(cy, cx, MGRSPrecision=0)
        school = r['c'] in ('school', 'kindergarten')
        jobs.setdefault(tile, []).append((r['c'], X[m], Z[m], school, surface_guess(r['sf'], school)))
    print(f'[sg] {sum(len(v) for v in jobs.values())} polygons in {len(jobs)} Sentinel-2 tiles', file=sys.stderr)
    grids, miss, tot = {}, 0, 0
    order = sorted(jobs, key=lambda t: -len(jobs[t]))
    with ProcessPoolExecutor(WORKERS) as ex:
        results = list(ex.map(process_tile, [(t, jobs[t], O) for t in order]))
    # write in the same priority order: schools first, then tracks, then pitches
    flat = [(prio[it[0]], res) for t, rr in zip(order, results) for it, res in zip(jobs[t], rr)]
    flat.sort(key=lambda v: v[0])
    for _, (xs, zs, c, ms) in flat:
        miss += ms; tot += len(xs)
        gi = np.round(xs / CELL).astype(np.int64); gj = np.round(zs / CELL).astype(np.int64)
        mx, mz = gi // (MACRO // CELL), gj // (MACRO // CELL)
        for key in set(zip(mx.tolist(), mz.tolist())):
            s = (mx == key[0]) & (mz == key[1])
            g = grids.setdefault(key, np.zeros((N, N), np.uint8))
            g[gj[s] - key[1] * N, gi[s] - key[0] * N] = c[s]
    out_dir = os.path.join(ROOT, 'public/korea')
    atlas_p = os.path.join(ROOT, 'public/data/korea-atlas.json'); atlas = json.load(open(atlas_p))
    old = atlas.get('sgTiles', [])
    keys = set(grids)
    if ONLY:  # partial run: keep other tiles, merge into existing files
        for i in range(0, len(old), 2): keys.add((old[i], old[i + 1]))
    size, lst = 0, []
    for (gx, gz) in sorted(keys):
        fp = os.path.join(out_dir, f'sg_{gx}_{gz}.bin')
        g = grids.get((gx, gz))
        if g is None: lst += [gx, gz]; continue
        if ONLY and os.path.exists(fp):
            prev = np.frombuffer(zlib.decompress(open(fp, 'rb').read(), -15)[8:], np.uint8).reshape(N, N).copy()
            prev[g > 0] = g[g > 0]; g = prev
        co = zlib.compressobj(9, zlib.DEFLATED, -15)
        b = co.compress(struct.pack('<IHH', 0x47534b53, N, CELL) + g.tobytes()) + co.flush()
        open(fp, 'wb').write(b); size += len(b); lst += [gx, gz]
    atlas['sgTiles'] = lst
    s = json.dumps(atlas, ensure_ascii=False, separators=(',', ':'))
    open(atlas_p, 'w').write(s)
    print(f'[sg] {tot} points, {miss} without a clear satellite view ({miss / max(1, tot) * 100:.1f}%), {len(lst) // 2} tiles, {size / 1e6:.2f} MB', file=sys.stderr)


if __name__ == '__main__':
    main()
