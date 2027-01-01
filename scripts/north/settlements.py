"""Clear Sentinel-2 mosaics and mapped features on the 10 m grid used by infill.py.

Works from the published pages, so it needs neither north.sqlite nor the raw
OpenStreetMap extract. Run in the same private cache directory as sources.py.
"""
import json
import struct
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio as rio
import rasterio.warp
from affine import Affine
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.vrt import WarpedVRT
from rasterio.windows import Window
import shapely as geom

from paging import decode
from sources import FILES, HERE, KX, KZ, LAT, LON, MACRO, PUBLIC, country, verified

NORTH = PUBLIC / 'north'
# Six scenes for the clouds and swath edges left by the roof colour scenes.
# They fill gaps only, so the roof classification keeps its own inputs.
EXTRA = json.loads((HERE / 'settlement-scenes.json').read_text())
PIX = 10
PAD = 32                      # pixels of context around each 16 km cell
SIZE = MACRO // PIX + 2 * PAD
CACHE = Path('settlements')
CLEAR = (4, 5, 7)             # vegetation, bare or built land, unclassified


def atlas():
    return json.loads(zlib.decompress((NORTH / 'atlas.bin').read_bytes(), -15))


def packets(index, kind):
    """Yield (gx, gz, raw bytes) for every published cell of one layer."""
    layer = ('t', 'r', 'rw', 'm').index(kind)
    for name, *entries in index['pages']:
        data = (NORTH / f'p_{name}.bin').read_bytes()
        start = 0
        for i in range(0, len(entries), 4):
            k, x, z, end = entries[i:i+4]
            if k == layer:
                yield x, z, decode(zlib.decompress(data[start:end], -15))
            start = end


def slots(raw):
    offsets = struct.unpack_from('<1025I', raw, 4)
    for i, (a, b) in enumerate(zip(offsets, offsets[1:])):
        if a != b:
            yield i, a + 2, struct.unpack_from('<H', raw, a)[0]


def buildings(gx, gz, raw):
    """Rings in world metres plus header, height code and evidence byte."""
    rings, heads = [], []
    for slot, o, n in slots(raw):
        x0 = (gx * 32 + (slot & 31)) * 500 - 250
        z0 = (gz * 32 + (slot >> 5)) * 500 - 250
        for _ in range(n):
            head, height, inferred = struct.unpack_from('<HBB', raw, o)
            count = head & 15
            rings.append(np.frombuffer(raw, '<u2', count*2, o+4).reshape(-1, 2) / 64 + (x0, z0))
            heads.append((head, height, inferred, slot))
            o += 4 + 4 * count
    return rings, np.array(heads, dtype='i4').reshape(-1, 4)


def polygons(rings):
    if not rings:
        return np.empty(0, dtype=object)
    sizes = [len(r) for r in rings]
    p = geom.polygons(geom.linearrings(np.concatenate(rings), indices=np.repeat(np.arange(len(sizes)), sizes)))
    bad = ~geom.is_valid(p)
    p[bad] = geom.make_valid(p[bad])
    return p


def roads(gx, gz, raw):
    """Centre lines in world metres with class and full width."""
    out = []
    for slot, o, n in slots(raw):
        x0 = (gx * 32 + (slot & 31)) * 500 + 250
        z0 = (gz * 32 + (slot >> 5)) * 500 + 250
        for _ in range(n):
            kind, _, width, count = struct.unpack_from('<BBHH', raw, o)
            p = np.frombuffer(raw, '<i2', count*2, o+6).reshape(-1, 2) / 10 + (x0, z0)
            out.append((kind, width / 10, p))
            o += 6 + 4 * count
    return out


def grid(gx, gz, pixel=PIX):
    """Pixel to world metres, including the context margin."""
    return Affine(pixel, 0, gx * MACRO - PAD * PIX, 0, pixel, gz * MACRO - PAD * PIX)


def geographic(gx, gz):
    a = grid(gx, gz)
    return Affine(PIX / KX, 0, LON + a.c / KX, 0, -PIX / KZ, LAT - a.f / KZ)


def warp(src, gx, gz, resampling):
    with WarpedVRT(src, crs='EPSG:4326', transform=geographic(gx, gz), width=SIZE, height=SIZE,
                   resampling=resampling, nodata=0) as v:
        return v.read(window=Window(0, 0, SIZE, SIZE))


def overlaps(bounds, gx, gz):
    a = geographic(gx, gz)
    w, n, e, s = a.c, a.f, a.c + a.a * SIZE, a.f + a.e * SIZE
    return bounds[0] < e and bounds[2] > w and bounds[1] < n and bounds[3] > s


def mosaic(tile):
    """Newest clear observation per pixel. The colour never leaves the cache."""
    gx, gz = tile
    dest = CACHE / f'{gx}_{gz}.npz'
    if dest.exists():
        return tile
    built = np.zeros((SIZE, SIZE), 'u1')
    for name in sorted(n for n in FILES if n.startswith('ESA_')):
        with rio.open(name) as src:
            if overlaps(src.bounds, gx, gz):
                a = warp(src, gx, gz, Resampling.nearest)[0]
                built = np.where(a > 0, a, built)
    inside = rasterize([country()], (SIZE, SIZE), transform=geographic(gx, gz), dtype='u1')
    built[inside == 0] = 0
    rgb = np.zeros((3, SIZE, SIZE), 'u1')
    scene = np.zeros((SIZE, SIZE), 'u1')
    if (built == 50).sum() > 20:
        names = [n for group in (FILES, EXTRA) for n in
                 sorted((n[:-8] for n in group if n.endswith('-TCI.tif')), key=lambda n: n.split('_')[2], reverse=True)]
        for i, name in enumerate(names, 1):
            with rio.open(name + '-SCL.tif') as src:
                if not overlaps(rio.warp.transform_bounds(src.crs, 'EPSG:4326', *src.bounds), gx, gz):
                    continue
                want = (scene == 0) & np.isin(warp(src, gx, gz, Resampling.nearest)[0], CLEAR)
            if want.any():
                with rio.open(name + '-TCI.tif') as src:
                    rgb[:, want] = warp(src, gx, gz, Resampling.bilinear)[:, want]
                scene[want] = i
    np.savez_compressed(dest, cover=built, rgb=rgb, scene=scene)
    return tile


def main():
    CACHE.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as executor:
        list(executor.map(verified, EXTRA.items()))
    a = atlas()['tiles']['t']
    tiles = sorted(zip(a[::2], a[1::2]))
    with ProcessPoolExecutor(4) as pool:
        for i, t in enumerate(pool.map(mosaic, tiles)):
            if i % 50 == 0:
                print(i, len(tiles), t, flush=True)


if __name__ == '__main__':
    sys.exit(main())
