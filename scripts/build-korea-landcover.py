#!/usr/bin/env python3
"""Bake ESA WorldCover 2021 v200 (10 m, CC BY 4.0) into 16 km land cover tiles for the Korea streamer.

Output: public/korea/lc_{gx}_{gz}.bin (deflate-raw), 8 B header u32 magic 'SKLC', u16 n (400), u16 cell (40 m),
then n*n u8 cover ids in game classes (255 = no data, keep the macro cover). gx, gz follow the 16 km SKRB macro grid
(500 m chunk index >> 5). Also writes the tile list to korea-atlas.json as lcTiles [gx, gz, ...].
build-korea-sea.mjs appends an optional n*n/8 byte bitmap on coastal tiles.
Only class 13 uses the bitmap, with the least significant bit first.

Class map (WorldCover -> game cover): 10 tree -> 1 forest, 20 shrub / 30 grass / 100 moss -> 2 grass,
40 cropland -> 11 farmland, 50 built -> 0 urban ground, 60 bare -> 12 bare soil (beach sand where it touches sea),
80 water -> 13 (only a shore hint: water itself stays driven by DEM, OSM and the sea mask), 90 wetland / 95 mangrove -> 10 wetland.

Reads the COG overview at factor 4 (about 30 to 37 m) straight from the public AWS bucket, no API key.
Usage: python3 scripts/build-korea-landcover.py [--cache /tmp/wcd]
"""
import json, os, sys, zlib, struct, subprocess
import numpy as np
import rasterio
from rasterio.enums import Resampling

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[sys.argv.index('--cache') + 1] if '--cache' in sys.argv else '/tmp/wcd'
URL = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}_Map.tif'
TILES = ['N33E123', 'N33E126', 'N33E129', 'N36E123', 'N36E126', 'N36E129']
OVR = 9000  # overview factor 4 of 36000 px
N, CELL, MACRO = 400, 40, 16000
MAP = np.full(256, 255, np.uint8)
for k, v in {10: 1, 20: 2, 30: 2, 100: 2, 40: 11, 50: 0, 60: 12, 70: 12, 80: 13, 90: 10, 95: 10}.items():
    MAP[k] = v

os.makedirs(CACHE, exist_ok=True)
rasters = {}
for t in TILES:
    fp = os.path.join(CACHE, t + '.npy')
    if not os.path.exists(fp):
        with rasterio.open(URL.format(t)) as s:
            a = s.read(1, out_shape=(OVR, OVR), resampling=Resampling.nearest)
        np.save(fp, a)
        print('[lc] fetched', t, file=sys.stderr)
    lat0, lon0 = int(t[1:3]), int(t[4:7])
    rasters[(lat0, lon0)] = np.load(fp, mmap_mode='r')

man = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))
O = man['origin']
atlas_p = os.path.join(ROOT, 'public/data/korea-atlas.json')
atlas = json.load(open(atlas_p))
mt = atlas['mTiles']
macros = sorted({(mt[i], mt[i + 1]) for i in range(0, len(mt), 2)})

ii = (np.arange(N) + .5) * CELL
out_dir = os.path.join(ROOT, 'public/korea')
lc_list, total = [], 0
for gx, gz in macros:
    X = gx * MACRO + ii[None, :]
    Z = gz * MACRO + ii[:, None]
    lon = O['lon'] + X / O['kx'] + 0 * Z
    lat = O['lat'] - Z / O['kz'] + 0 * X
    cov = np.full((N, N), 255, np.uint8)
    for (lat0, lon0), r in rasters.items():
        m = (lat >= lat0) & (lat < lat0 + 3) & (lon >= lon0) & (lon < lon0 + 3)
        if not m.any():
            continue
        py = np.clip(((lat0 + 3 - lat[m]) / 3 * OVR).astype(int), 0, OVR - 1)
        px = np.clip(((lon[m] - lon0) / 3 * OVR).astype(int), 0, OVR - 1)
        cov[m] = MAP[r[py, px]]
    if (cov == 255).all():
        continue
    raw = struct.pack('<IHH', 0x434c4b53, N, CELL) + cov.tobytes()
    co = zlib.compressobj(9, zlib.DEFLATED, -15)
    buf = co.compress(raw) + co.flush()
    open(os.path.join(out_dir, f'lc_{gx}_{gz}.bin'), 'wb').write(buf)
    lc_list += [gx, gz]
    total += len(buf)
atlas['lcTiles'] = lc_list
json.dump(atlas, open(atlas_p, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'[lc] wrote {len(lc_list) // 2} tiles, {total / 1e6:.2f} MB before sea masks', file=sys.stderr)
subprocess.run(['node', 'scripts/build-korea-sea.mjs', '--write'], cwd=ROOT, check=True)
