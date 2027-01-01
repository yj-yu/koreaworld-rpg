#!/usr/bin/env python3
"""How green each 10 m of Seoul Forest (서울숲) is, seen from above. Data step for scripts/fit-seoul-forest.mjs, nothing of it ships.

The park reads very clearly in early summer: closed woods have a vegetation index (NDVI) of .83 and more, the ginkgo grove .74,
the family lawn .49, paving under .40. No survey of single trees of this park is open (the city's list of park trees that can be
downloaded holds another district), so the index says where the woods are and the game sows the trees in them: their single places
and kinds stay ESTIMATES.

  python3 scripts/build-seoul-forest-canopy.py     needs rasterio, numpy and the network, under a minute

data/seoul-forest-canopy.json: x0, z0 (world metres of the first point), cell, nx, nz, rows: one string per row from the north, one
character per point, NDVI * 60 as chr(35 + n), 'mean of three clear days', and tree: the same grid, 1 where ESA WorldCover 2021 sees tree cover.
Sources: contains modified Copernicus Sentinel data 2025 to 2026, ESA WorldCover 2021 v200 (CC BY 4.0).
"""
import json, os
import numpy as np
import rasterio
from concurrent.futures import ThreadPoolExecutor
from rasterio.enums import Resampling
from rasterio.transform import Affine
from rasterio.vrt import WarpedVRT

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
X0, Z0, NX, NZ, C = 4600, 1660, 125, 155, 10
T = Affine(C / O['kx'], 0, O['lon'] + (X0 - C / 2) / O['kx'], 0, -C / O['kz'], O['lat'] - (Z0 - C / 2) / O['kz'])
SCENES = ['2026/6/S2C_52SCG_20260615_0_L2A', '2025/7/S2C_52SCG_20250710_0_L2A', '2025/6/S2A_52SCG_20250622_0_L2A']
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG/{}/{}.tif'
WC = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E126_Map.tif'


def read(job):
    url, how = job
    with rasterio.open(url) as s, WarpedVRT(s, crs='EPSG:4326', transform=T, width=NX, height=NZ, resampling=how) as v:
        return v.read(1).astype(np.float32)


jobs = [(S2.format(s, b), Resampling.bilinear) for s in SCENES for b in ('B04', 'B08')] + [(WC, Resampling.nearest)]
with ThreadPoolExecutor(4) as pool:
    got = list(pool.map(read, jobs))
ndvi = np.mean([(got[i + 1] - got[i]) / np.maximum(got[i + 1] + got[i], 1) for i in range(0, 6, 2)], 0)
rows = [''.join(chr(35 + int(round(max(0, min(1, v)) * 60))) for v in r) for r in ndvi]
tree = [''.join('1' if v == 10 else '0' for v in r) for r in got[-1]]
json.dump({'source': 'Contains modified Copernicus Sentinel data 2025 to 2026; ESA WorldCover 2021 v200 (CC BY 4.0)', 'scenes': SCENES,
           'x0': X0, 'z0': Z0, 'cell': C, 'nx': NX, 'nz': NZ, 'ndvi': rows, 'tree': tree},
          open(os.path.join(ROOT, 'data/seoul-forest-canopy.json'), 'w'), indent=0)
print(NX * NZ, 'points, NDVI', ndvi.min().round(2), 'to', ndvi.max().round(2))
