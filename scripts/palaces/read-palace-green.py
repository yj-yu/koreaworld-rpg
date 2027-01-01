#!/usr/bin/env python3
"""read-palace-green.py, where a palace really has lawn, single trees, a grove or bare soil (data step, runtime 0 B).

The map gives a palace as one park, so its yards were painted as plain lawn or bare earth by rule. Two satellite sources tell them apart on the
10 m points of the terrain:
  Copernicus Sentinel-2 L2A, median of clear days in the growing season (vegetation index NDVI) and in winter (what stays green is pine)
  ESA WorldCover 2021 v200 (tree cover, CC BY 4.0)
Written to data/palaces/<id>-green.json, one letter for a point: . bare  g lawn  t lawn with single trees  w grove. Only these classes are kept, no
picture. A point is 10 m wide, so narrow paths and beds are lost in it, and the limits between the classes are estimates.
Usage: python3 scripts/palaces/read-palace-green.py [--id gyeongbokgung]   (needs rasterio and numpy, reads public buckets)
Afterwards: node scripts/paint-palace-grounds.mjs
"""
import argparse, json, os
import numpy as np
import rasterio
from rasterio.warp import transform
from rasterio.windows import Window

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG/'
WC = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E126_Map.tif'
SUMMER = ['2025/7/S2C_52SCG_20250710_0_L2A', '2025/6/S2A_52SCG_20250622_0_L2A', '2024/9/S2A_52SCG_20240923_0_L2A', '2025/9/S2A_52SCG_20250910_0_L2A', '2024/5/S2B_52SCG_20240531_0_L2A']
WINTER = ['2024/12/S2A_52SCG_20241222_0_L2A', '2024/1/S2B_52SCG_20240112_0_L2A', '2025/1/S2A_52SCG_20250111_0_L2A']
LAWN, TREES, PINE = .42, .58, .4  # NDVI: grass in summer, crowns in summer, evergreens in winter

ap = argparse.ArgumentParser()
ap.add_argument('--id', default='gyeongbokgung')
pid = ap.parse_args().id
O = json.load(open(f'{ROOT}/public/chunks/manifest.json'))['origin']
wall = [((lon - O['lon']) * O['kx'], (O['lat'] - lat) * O['kz']) for lat, lon in json.load(open(f'{ROOT}/data/palaces/regions.json'))[pid]]
x0, z0 = (int(np.floor(min(p[i] for p in wall) / 10) * 10 - 10) for i in (0, 1))
x1, z1 = (int(np.ceil(max(p[i] for p in wall) / 10) * 10 + 10) for i in (0, 1))
X, Z = np.meshgrid(np.arange(x0, x1 + 1, 10), np.arange(z0, z1 + 1, 10))
lon, lat = O['lon'] + X / O['kx'], O['lat'] - Z / O['kz']


def sample(url):
    with rasterio.open(url) as d:
        e, n = transform('EPSG:4326', d.crs, lon.ravel(), lat.ravel())
        c, r = ~d.transform * (np.array(e), np.array(n))
        c0, r0 = int(c.min()) - 1, int(r.min()) - 1
        a = d.read(1, window=Window(c0, r0, int(c.max()) - c0 + 3, int(r.max()) - r0 + 3))
        return a[(r - r0).astype(int), (c - c0).astype(int)].reshape(X.shape)


def ndvi(days):
    red, nir = (np.array([sample(f'{S2}{d}/{b}.tif').astype(float) for d in days]) for b in ('B04', 'B08'))
    return np.median((nir - red) / (nir + red + 1e-6), 0)


summer, winter, tree = ndvi(SUMMER), ndvi(WINTER), sample(WC) == 10
near = sum(np.roll(tree, (a, b), (0, 1)).astype(int) for a in (-1, 0, 1) for b in (-1, 0, 1))
out = np.full(X.shape, '.')
out[summer >= LAWN] = 'g'
out[summer >= TREES] = 't'
out[(summer >= TREES) & ((near >= 7) | (winter >= PINE))] = 'w'
rows = [''.join(r) for r in out]
json.dump({'note': 'Derived classes only. Contains modified Copernicus Sentinel data 2024 to 2025; ESA WorldCover 2021 v200, CC BY 4.0. Class limits are estimates. Made by scripts/palaces/read-palace-green.py',
           'x0': x0, 'z0': z0, 'step': 10, 'classes': {'.': 'bare', 'g': 'lawn', 't': 'lawn with single trees', 'w': 'grove'}, 'rows': rows},
          open(f'{ROOT}/data/palaces/{pid}-green.json', 'w'), indent=1)
open(f'{ROOT}/data/palaces/{pid}-green.json', 'a').write('\n')
print('\n'.join(rows), {k: int((out == k).sum()) for k in '.gtw'})
