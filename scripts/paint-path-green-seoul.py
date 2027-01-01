#!/usr/bin/env python3
"""Green beside the footpaths of Seoul's parks and hills (terrain cover bytes only, runtime JS 0 B).

paint-worldcover-seoul.py keeps forest and lawn 6 m off every way, footpaths included, so that no sown tree stands on one.
On the 10 m grid that left a strip of grey paving about 20 m wide along each park path. Here those urban points (cover 0)
become lawn without sown trees (32) where ESA WorldCover 2021 v200 (CC BY 4.0) sees tree, shrub or grass in the cell itself
and in at least 6 of the 9 cells around. Points near roads for cars, buildings and community park props stay as they are.
Idempotent. Usage: python3 scripts/paint-path-green-seoul.py [--check], afterwards paint-squares-seoul.mjs, paint-yards-seoul.mjs,
paint-estate-green.mjs with --check, build-playgrounds.mjs --dir public/chunks and build-han-park-trees.mjs
"""
import json, os, struct, subprocess, sys, tempfile
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = '--check' in sys.argv
URL = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E126_Map.tif'
LA0, LA1, LO0, LO1, D = 37.40, 37.72, 126.75, 127.20, 1 / 12000
URBAN, LAWN = 0, 32
cache = '/tmp/wcd/seoul10.npy'  # the same window as paint-worldcover-seoul.py
if os.path.exists(cache):
    wc = np.load(cache)
else:
    import rasterio
    from rasterio.windows import from_bounds
    with rasterio.open(URL) as s:
        wc = s.read(1, window=from_bounds(LO0, LA0, LO1, LA1, s.transform))
    os.makedirs(os.path.dirname(cache), exist_ok=True); np.save(cache, wc)
H, W = wc.shape
green = np.isin(wc, (10, 20, 30))
pad = np.pad(green.astype(np.uint8), 1)
green3 = sum(pad[j:j + H, i:i + W] for j in range(3) for i in range(3))

man = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))
O, G, tpl = man['origin'], man['grid'], man['terrain']['template']

def mask(script, *args):
    fp = os.path.join(tempfile.mkdtemp(), 'mask.bin')
    subprocess.run(['node', os.path.join(ROOT, 'scripts/lib', script), fp, *args], check=True)
    return np.fromfile(fp, np.uint8).reshape(G['nz'], G['nx']) == 1

ways, cars, seoul = mask('seoul-road-cells.mjs'), mask('seoul-road-cells.mjs', '6', '--no-paths'), mask('seoul-inside-mask.mjs')
beside = ways & ~cars & seoul
tiles, points = 0, set()
for k in man['terrain']['tiles']:
    tx, tz = map(int, k.split(','))
    fp = os.path.join(ROOT, 'public', tpl.replace('{tx}', str(tx)).replace('{tz}', str(tz)))
    b = bytearray(open(fp, 'rb').read())
    cell, n, halo = struct.unpack_from('<HHH', b, 10)
    at = 16 + n * n * 2
    cov = np.frombuffer(bytes(b[at:at + n * n]), np.uint8).reshape(n, n).copy()
    xs, zs = tx * 1000 + (np.arange(n) - halo) * cell, tz * 1000 + (np.arange(n) - halo) * cell
    px, py = ((O['lon'] + xs / O['kx'] - LO0) / D).astype(int), ((LA1 - O['lat'] + zs / O['kz']) / D).astype(int)
    gi, gj = np.round((xs - G['x0']) / G['cell']).astype(int), np.round((zs - G['z0']) / G['cell']).astype(int)
    ok = ((py >= 0) & (py < H) & (gj >= 0) & (gj < G['nz']))[:, None] & ((px >= 0) & (px < W) & (gi >= 0) & (gi < G['nx']))[None, :]
    P = np.ix_(np.clip(py, 0, H - 1), np.clip(px, 0, W - 1))
    B = np.ix_(np.clip(gj, 0, G['nz'] - 1), np.clip(gi, 0, G['nx'] - 1))
    hit = ok & (cov == URBAN) & beside[B] & green[P] & (green3[P] >= 6)
    if not hit.any(): continue
    tiles += 1; points.update((int(xs[i]), int(zs[j])) for j, i in zip(*np.nonzero(hit)))
    cov[hit] = LAWN; b[at:at + n * n] = cov.tobytes()
    if not CHECK: open(fp, 'wb').write(b)
print(f'[paint-path-green-seoul] {tiles} tiles, {len(points)} points of paving to lawn' + (' (check)' if CHECK else ''))
if CHECK and points: sys.exit(1)
