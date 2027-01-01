#!/usr/bin/env python3
"""Put the woods around Pangyo 2nd Techno Valley back on the ground map.

The map marks the whole district as industrial land, which the game paves and fills with parked cars. The hill west of
Changeop-ro 40beon-gil is forest. build-korea-school-grounds.py only reads built-up WorldCover cells, so these points had
no class. Points without a class get 10 (trees) or 8 (lawn) from the median of cloud-free Sentinel-2 L2A scenes of 2026,
with the same limits as that script. Other points stay as they are.

Contains modified Copernicus Sentinel data 2026 (free and open licence), read from the public bucket sentinel-cogs, no key.
Usage: python3 scripts/patch-pangyo-woods.py   (needs numpy and rasterio)
"""
import json, os, struct, zlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import rasterio
from rasterio.warp import transform

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S3 = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG/2026/'
SCENES = ['5/S2C_52SCG_20260516_0_L2A', '5/S2B_52SCG_20260531_0_L2A', '9/S2C_52SCG_20260903_0_L2A', '9/S2A_52SCG_20260905_0_L2A',
          '9/S2B_52SCG_20260908_0_L2A', '9/S2B_52SCG_20260918_0_L2A', '9/S2C_52SCG_20260923_0_L2A']
BOX = (9400, 16950, 10900, 18050)  # world x0, z0, x1, z1
FILE = os.path.join(ROOT, 'public/korea/sg_0_1.bin')
N, CELL, GX, GZ = 1600, 10, 0, 16000

O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
xs, zs = np.arange(BOX[0], BOX[2] + 1, CELL), np.arange(BOX[1], BOX[3] + 1, CELL)
X, Z = np.meshgrid(xs, zs)
lon, lat = O['lon'] + X.ravel() / O['kx'], O['lat'] - Z.ravel() / O['kz']

def band(job):
    scene, name = job
    with rasterio.open(S3 + scene + '/' + name + '.tif') as d:
        e, n = transform('EPSG:4326', d.crs, lon.tolist(), lat.tolist())
        r, c = rasterio.transform.rowcol(d.transform, e, n)
        r, c = np.array(r), np.array(c)
        a = d.read(1, window=((r.min(), r.max() + 1), (c.min(), c.max() + 1))).astype(float)
        return a[r - r.min(), c - c.min()].reshape(X.shape) / 1e4

with ThreadPoolExecutor(8) as ex:
    data = list(ex.map(band, [(s, b) for s in SCENES for b in ('B03', 'B04', 'B08')]))
green, red, nir = (np.median(data[i::3], 0) for i in range(3))
ndvi = (nir - red) / np.maximum(nir + red, 1e-6)
want = np.where((ndvi >= .65) & (green < .075), 10, np.where(ndvi >= .5, 8, 0)).astype(np.uint8)

raw = bytearray(zlib.decompress(open(FILE, 'rb').read(), -15))
assert struct.unpack('<IHH', raw[:8]) == (0x47534b53, N, CELL)
grid = np.frombuffer(raw, np.uint8, offset=8).reshape(N, N).copy()
i, j = (X - GX) // CELL, (Z - GZ) // CELL
old = grid[j, i]
grid[j, i] = np.where(old == 0, want, old)
print('trees', int(((old == 0) & (want == 10)).sum()), 'lawn', int(((old == 0) & (want == 8)).sum()), 'kept', int((old > 0).sum()))
co = zlib.compressobj(9, zlib.DEFLATED, -15)
open(FILE, 'wb').write(co.compress(bytes(raw[:8]) + grid.tobytes()) + co.flush())
if __name__ == '__main__':
    for row, z in zip(grid[j, i], zs):
        print(z, ''.join('T' if v == 10 else '.' if v == 0 else ',' if v == 8 else 'x' for v in row))
