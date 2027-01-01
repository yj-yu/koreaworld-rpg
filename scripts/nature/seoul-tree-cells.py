#!/usr/bin/env python3
"""Where Seoul is closed wood from above: ESA WorldCover 2021 v200, 10 m (CC BY 4.0), on 20 m cells of the game plane.

A cell counts when it is tree itself and at least 80 % of the 5x5 satellite cells round it are. Read by scripts/nature/park-woods.mjs.
Output: data/seoul-tree-cells.bin, 'TREE', i32 x0, i32 z0, u16 columns, u16 rows (cells of 20 m), then one bit a cell, row by row, deflated.
Usage: python3 scripts/nature/seoul-tree-cells.py
"""
import json, os, struct, zlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E126_Map.tif'
LA0, LA1, LO0, LO1, D, S = 37.40, 37.72, 126.75, 127.20, 1 / 12000, 20
cache = '/tmp/wcd/seoul10.npy' # shared with scripts/paint-worldcover-seoul.py
if os.path.exists(cache):
    wc = np.load(cache)
else:
    import rasterio
    from rasterio.windows import from_bounds
    with rasterio.open(URL) as s:
        wc = s.read(1, window=from_bounds(LO0, LA0, LO1, LA1, s.transform))
    os.makedirs(os.path.dirname(cache), exist_ok=True); np.save(cache, wc)
tree = wc == 10
p = np.pad(tree.astype(np.int16), 2)
n = sum(p[j:j + tree.shape[0], i:i + tree.shape[1]] for j in range(5) for i in range(5))
wood = tree & (n >= 20)
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
x0, z0, nx, nz = -20000, -17000, 2000, 1700
x = x0 + (np.arange(nx) + .5) * S; z = z0 + (np.arange(nz) + .5) * S
c = np.floor((x / O['kx'] + O['lon'] - LO0) / D).astype(int); r = np.floor((LA1 - (O['lat'] - z / O['kz'])) / D).astype(int)
ok = (r[:, None] >= 0) & (r[:, None] < wood.shape[0]) & (c[None] >= 0) & (c[None] < wood.shape[1])
g = wood[np.clip(r, 0, wood.shape[0] - 1)][:, np.clip(c, 0, wood.shape[1] - 1)] & ok
b = b'TREE' + struct.pack('<iiHH', x0, z0, nx, nz) + zlib.compress(np.packbits(g, bitorder='little').tobytes(), 9)
open(os.path.join(ROOT, 'data/seoul-tree-cells.bin'), 'wb').write(b)
print(f'[seoul-tree-cells] {int(g.sum())} of {g.size} cells are closed wood, {len(b)} bytes')
