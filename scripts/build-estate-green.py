#!/usr/bin/env python3
"""Measure how green Seoul's apartment estates are and list their planted ground, data step for public/props-ext/park-planting.js.

The yards between apartment slabs are mostly narrower than the 10 m points of the satellite: a point there is part leaf,
part paving, part shadow. So each estate gets its measured share. The green share of a point is estimated from its early
summer vegetation index (NDVI .10 = bare, .80 = full leaf), their mean over the estate gives how many points are green, and
the greenest points of that estate are taken. Places of single trees and beds are drawn from a hash there, so they
are ESTIMATES. Points on a road or a building are left out here, the game checks the rest.

  python3 scripts/build-estate-green.py OUTLINES.json   needs rasterio and the network, about 1 minute
      OUTLINES = [{cls, name, P: [[lon, lat], ...]}], the residential areas of Overture Maps land_use

public/data/seoul-estate-green.bin, little endian: u16 tiles, then for each 250 m tile with 6 or more points
i16 x, i16 z, u8 direction of the longest walls (0 to 255 for 0 to 90 degrees), 79 bytes = 625 bits, row by row from the
north west, one per 10 m point.
Sources: contains modified Copernicus Sentinel data 2025 to 2026 (only the points are kept), estate outlines
(c) OpenStreetMap contributors (ODbL 1.0).
"""
import json, os, struct, subprocess, sys, tempfile
import numpy as np
import rasterio
from rasterio import features
from rasterio.transform import Affine
from rasterio.vrt import WarpedVRT

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/data/seoul-estate-green.bin')
SCENES = ['2026/6/S2C_52SCG_20260615_0_L2A', '2025/7/S2C_52SCG_20250710_0_L2A',
          '2025/6/S2A_52SCG_20250622_0_L2A', '2026/5/S2B_52SCG_20260531_0_L2A']  # cloud under 1 %
BARE, LEAF, TILE, SIDE = .10, .80, 250, 25
man = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))
G, O = man['grid'], man['origin']
SHAPE, CELL = (G['nz'], G['nx']), G['cell']


def lib(script, name, dtype):
    fp = os.path.join(tempfile.gettempdir(), name)
    subprocess.run(['node', os.path.join(ROOT, 'scripts/lib', script), fp] + ([] if script != 'seoul-road-cells.mjs' else ['0']), check=True)
    return np.fromfile(fp, dtype)


# the world grid as a lon/lat raster whose pixel centres are the grid points
T = Affine(CELL / O['kx'], 0, O['lon'] + (G['x0'] - CELL / 2) / O['kx'], 0, -CELL / O['kz'], O['lat'] - (G['z0'] - CELL / 2) / O['kz'])
seen = []
for s in SCENES:
    band = []
    for b in ('B04', 'B08'):
        url = f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG/{s}/{b}.tif'
        with rasterio.open(url) as src, WarpedVRT(src, crs='EPSG:4326', transform=T, width=SHAPE[1], height=SHAPE[0],
                                                 resampling=rasterio.enums.Resampling.bilinear) as v:
            band.append(v.read(1).astype(np.float32))
    red, nir = band
    seen.append(np.where((red > 0) & (nir > 0), (nir - red) / np.maximum(nir + red, 1), np.nan))
v = np.nan_to_num(np.nanmedian(np.stack(seen), 0)).ravel()
rings = [e['P'] for e in json.load(open(sys.argv[1])) if e['cls'] == 'residential' and e['name']]
label = features.rasterize([({'type': 'Polygon', 'coordinates': [r]}, i + 1) for i, r in enumerate(rings)],
                           out_shape=SHAPE, transform=T, fill=0, dtype='int32').ravel()
share = np.clip((v - BARE) / (LEAF - BARE), 0, 1)
green = np.zeros(v.size, bool)
at = np.flatnonzero(label)
at = at[np.lexsort((-v[at], label[at]))]  # by estate, greenest first
estates = np.split(at, np.flatnonzero(np.diff(label[at])) + 1)
for c in estates: green[c[:round(float(share[c].sum()))]] = True
print(f'[build-estate-green] {len(estates)} estates, {at.size} points, {green.sum() / at.size:.0%} green')
green &= (lib('seoul-road-cells.mjs', 'estate-road-cells.bin', np.uint8) == 0) & (lib('seoul-inside-mask.mjs', 'seoul-inside-mask.bin', np.uint8) == 1)
walls = {(i, j): a for i, j, a in json.loads(lib('estate-walls.mjs', 'estate-walls.json', np.uint8).tobytes())}
jj, ii = np.nonzero(green.reshape(SHAPE))
x, z = G['x0'] + ii * CELL, G['z0'] + jj * CELL
tx, tz = np.floor_divide(x, TILE).astype(int), np.floor_divide(z, TILE).astype(int)
bit = ((z - tz * TILE) // CELL * SIDE + (x - tx * TILE) // CELL).astype(int)
tiles = {}
for a, b, k in zip(tx.tolist(), tz.tolist(), bit.tolist()): tiles.setdefault((a, b), []).append(k)
tiles = {k: t for k, t in sorted(tiles.items()) if len(t) >= 6}
out = bytearray(struct.pack('<H', len(tiles)))
for (a, b), t in tiles.items():
    bits = np.zeros(SIDE * SIDE, np.uint8); bits[t] = 1
    out += struct.pack('<hhB', a, b, walls.get((a, b), 0)) + np.packbits(bits, bitorder='little').tobytes()
open(OUT, 'wb').write(out)
print(f'[build-estate-green] {len(tiles)} tiles, {sum(map(len, tiles.values()))} green points, {len(out)} B')
