"""Build self-contained northern terrain at the game's metre scale. No web tile dependency."""
from pathlib import Path
import argparse
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
import json
import sqlite3
import struct
import zlib

import numpy as np
from scipy import ndimage as ndi
import shapely as geom
from affine import Affine
import rasterio as rio
from rasterio.features import rasterize
from rasterio.warp import reproject, Resampling

from sources import LAT, LON, KX, KZ, MACRO, OUT, SCENES, FILES, country, divisions, project, landmarks

# Every resolution divides MACRO, all sample grids include the boundary vertex.
# The reader samples canonical vertices on the eastern and southern neighbour.
LC = np.full(256, 2, dtype='u1')
for key, val in {10: 1, 20: 2, 30: 2, 40: 11, 50: 0, 60: 12, 70: 12, 80: 3, 90: 10, 95: 10}.items():
    LC[key] = val
MASK_CELL = 250
WEST, NORTH = -256000, -624000
STEP = 2000
NX, NZ = 305, 314
MARGIN = 800
# Heaven Lake spans the border. Preserve the full rim in the visual backdrop.
CRATER = ((128.058952 - LON) * KX, (LAT - 42.0058666) * KZ)
PYONGYANG = ((125.75 - LON) * KX, (LAT - 39.025) * KZ)


def coord(x, z, step, geographic=False):
    return (Affine(step / KX, 0, LON + (x - step / 2) / KX,
                   0, -step / KZ, LAT - (z - step / 2) / KZ) if geographic else
            Affine(step, 0, x - step / 2, 0, step, z - step / 2))


def classify_land(tags):
    if tags.get('leisure') in ('pitch', 'garden', 'golf_course', 'recreation_ground', 'stadium'):
        return 2
    if tags.get('landuse') in ('forest',) or tags.get('natural') == 'wood':
        return 1
    if tags.get('landuse') in ('grass', 'meadow', 'village_green'):
        return 2
    if tags.get('landuse') in ('farmland', 'orchard', 'greenhouse_horticulture'):
        return 11
    if tags.get('amenity') == 'parking':
        return 14
    if tags.get('natural') in ('beach', 'sand'):
        return 8
    if tags.get('place') == 'square' or tags.get('highway') == 'pedestrian' or tags.get('man_made') == 'pier':
        return 0
    if tags.get('leisure') == 'swimming_pool':
        return 3


def land_index():
    db = sqlite3.connect('north.sqlite')
    rows = []
    for kind, tags, p in db.execute("SELECT kind,tags,shape FROM features WHERE kind IN ('ground','water')"):
        lc = 3 if kind == 'water' else classify_land(json.loads(tags))
        if lc is not None:
            rows.append((lc, p))
    db.close()
    shapes = geom.from_wkb([p for _, p in rows])
    shapes = geom.transform(shapes, lambda a: (a - [LON, LAT]) * [KX, -KZ])
    valid = geom.is_valid(shapes)
    shapes[~valid] = geom.make_valid(shapes[~valid])
    return geom.STRtree(shapes), np.array([lc for lc, _ in rows], 'u1'), geom.area(shapes)


def warp(files, x, z, resolution, dtype, interp=Resampling.nearest, pad=MARGIN, count=1):
    n = 1 + (MACRO + 2 * pad) // resolution
    grid = np.zeros((count, n, n), dtype=dtype)
    affine = coord(x - pad, z - pad, resolution, True)
    west, north = affine * (0, 0)
    east, south = affine * (n, n)
    for src in files:
        if src.crs.to_epsg() == 4326:
            b = src.bounds
            if b.left > east or b.right < west or b.top < south or b.bottom > north:
                continue
        reproject(rio.band(src, list(range(1, count + 1))), grid,
                  dst_crs='EPSG:4326', dst_transform=affine, resampling=interp,
                  init_dest_nodata=False, ERROR_THRESHOLD=0)
    return grid[0] if count == 1 else grid


def satellite(x, z):
    """Only classes leave this step. Two seasons, cloud/shadow masks and a red/NIR vegetation test."""
    masks, palettes, weights = [], [], []
    for id in SCENES:
        def band(key, channels=1, dtype='float32'):
            with rio.open(f's2/{id}-{key}.tif') as f:
                return warp([f], x, z, 10, dtype, count=channels)
        scl = band('SCL', dtype='u1')
        red, nir = band('B04'), band('B08')
        ndvi = (nir - red) / np.maximum(nir + red, 1)
        clear = (scl == 4) | (scl == 5)
        masks.append(np.where(clear, ndvi, -1))
        rgb = [band('B0' + k) for k in ('4', '3', '2')]
        # Spectral class only. A pixel can include eaves, shadows, ground and neighbours.
        bright = band('TCI', 3, 'u1').mean(axis=0, dtype='float32')
        r, g, b = rgb
        valid = clear & (ndvi < .22) & (bright > 60)
        idx = np.select([b > r * 1.45, b > r * 1.14, (g > r * 1.11) & (g > b * 1.05),
                         r > g * 1.34, r > b * 1.33, bright > 180, bright > 142, bright > 98],
                        [11, 9, 2, 6, 7, 14, 4, 3], default=5)
        palettes.append(idx.astype('u1'))
        weights.append(np.where(valid, bright, 0))
    # Prefer the less shaded scene, break low-contrast ties in favour of spring.
    roof = np.where(weights[1] > weights[0] * 1.12, palettes[1], palettes[0])
    roof[np.maximum(*weights) == 0] = 0
    return np.maximum(*masks), roof


def resample(grid, step, target, order=1):
    if step == target:
        return grid
    if target % step == 0:
        return grid[::target // step, ::target // step]
    size = 1 + (len(grid) - 1) * step // target
    return ndi.affine_transform(grid, np.eye(2) * (target / step), output_shape=(size, size),
                                order=order, mode='nearest')


def crop(a, step):
    n = MARGIN // step
    return a[n:-n, n:-n]


def packed_deltas(dem):
    quant = np.rint(dem * 2).astype('<i2')
    quant[1:, :] -= quant[:-1, :]
    quant[:, 1:] -= quant[:, :-1]
    return quant.astype('u1').tobytes() + (quant >> 8).astype('u1').tobytes()


def init():
    global geos, cats, areas, borders, dem, wc, pads
    geos, cats, areas = land_index()
    borders = project(country())
    with sqlite3.connect('north.sqlite') as db:
        pads = list(landmarks(db))
    dem = [rio.open(p) for p in FILES if p.startswith('Copernicus_DSM')]
    wc = [rio.open(p) for p in FILES if p.startswith('ESA_WorldCover')]
    from multiprocessing.util import Finalize
    for f in dem + wc:
        Finalize(None, f.close, exitpriority=10)


def central(gx, gz):
    x, z = PYONGYANG
    return abs(gx * MACRO + MACRO / 2 - x) < 18000 and abs(gz * MACRO + MACRO / 2 - z) < 18000


def wonsan_sea_level(h, land, x, z, cell):
    """Keep the sea beneath the Jangdok piers on the common ocean plane."""
    # Between coastline ways 22805141 and 300974599. All 27 raised samples
    # here also classify as water in S2B_52SCJ_20260501_0_L2A (SCL 6).
    # The causeway and suspension bridges have their own walkable decks.
    # Leave the shore, the island and any inland water on their own levels.
    if not (x <= 39800 and x + MACRO >= 40880 and z <= -178640 and z + MACRO >= -178480):
        return
    ix = x + cell * np.arange(h.shape[1])
    iz = z + cell * np.arange(h.shape[0])[:, None]
    sea = (ix >= 39800) & (ix <= 40880) & (iz >= -178640) & (iz <= np.where(ix < 39880, -178520, -178480))
    h[sea] = 0
    land[sea] = 3


def bake(tile):
    gx, gz = tile
    x, z = gx * MACRO, gz * MACRO
    core = central(gx, gz)
    key = f'{gx}_{gz}'
    step = 10 if core else 40
    cell = 40
    # Raster data is resampled from original WGS84 and UTM sources to the manifest projection.
    h = warp(dem, x, z, cell, 'float32', Resampling.bilinear)
    l = LC[warp(wc, x, z, step, 'u1')]
    zone = geom.box(x - MARGIN, z - MARGIN, x + MACRO + MARGIN, z + MACRO + MARGIN)
    tr = coord(x - MARGIN, z - MARGIN, step)
    inside = rasterize([(borders, 1)], out_shape=l.shape, transform=tr, dtype='u1')
    if core:
        ndvi, roofs = satellite(x, z)
        np.save(f'roofs/{key}.npy', crop(roofs, step))
        city = (l == 0) | (l == 2) | (l == 1)
        l[city & (ndvi > .44) & (l != 1)] = 2
        l[city & (ndvi > .67)] = 1
        l[city & (ndvi >= 0) & (ndvi < .2) & (l == 2)] = 0
    # Largest polygons first so that smaller garden, pitch, pier and pond rings win.
    ids = geos.query(zone)
    ids = ids[np.argsort(-areas[ids], kind='stable')]
    for_raster = [(geos.geometries[i], int(cats[i])) for i in ids if areas[i] > .25 * step * step]
    if for_raster:
        rasterize(for_raster, out=l, transform=tr)
    # Remove unconnected water misclassified on roofs, retain canals and mapped islands.
    l[(l == 3) & (ndi.maximum_filter((l != 3).astype('u1'), 3) == 1) &
      (ndi.uniform_filter((l == 3).astype('float32'), 3) < .125)] = 2
    # Overland DSM includes tree canopies and urban roofs. Filter only under built-up cells.
    urban = (l == 0) | (l == 14)
    w = ndi.gaussian_filter(ndi.maximum_filter(resample(urban, step, cell).astype('float32'), 3), 1.05)
    smooth = ndi.grey_opening(h, (5, 5))
    smooth = ndi.gaussian_filter(smooth, .95)
    water = resample(l == 3, step, cell)
    h -= w * np.clip(h - smooth, 0, 50)
    h[~water] = np.maximum(h[~water], 1.5)
    # The river's central water level is 2.5 m in the GLO-30 DSM. Bank/ramp detail is estimated.
    if core:
        wet = (l == 3)
        m = resample(wet, step, cell)
        near = ndi.distance_transform_edt(~m) * cell
        # Only the connected low-lying Taedong and Pothong channels, not hill reservoirs.
        low = ndi.minimum_filter(np.where(m, h, 1e4), 11)
        flood = (low < 4) & (near < 135)
        h[flood & m] = 2.5
        h[flood & ~m] = np.clip(h[flood & ~m], 5., 9. + .1 * near[flood & ~m])
        # Ground-level estimates from the apron around each exceptional DSM roof return.
        # Keep the footprint and pitch on one level, taper the correction outside the ring.
        for site, ring in pads:
            if site['key'] in ('ship', 'launch') or not ring.intersects(zone):
                continue
            p = geom.Polygon(max(ring.geoms, key=lambda g: g.area).exterior)
            mask = rasterize([(p.buffer(10), 1)], out_shape=l.shape, transform=tr, dtype='u1')
            l[(mask == 1) & ~wet] = 0
            d = ndi.distance_transform_edt(mask == 0) * step
            blend = np.clip(1 - (resample(d, step, cell) - 10) / 65, 0, 1)
            h += (site['y'] - h) * blend * ~m
    # Outside the land outline draw the sea and the same terrain apron on either side of land borders.
    sea = (inside == 0) & (resample(h, cell, step) < .4)
    l[sea] = 3
    if zone.distance(geom.Point(*CRATER)) < 12500:
        # The surrounding ridge and lake are continuous. No administrative ids cross the border.
        a, b = np.ogrid[:l.shape[0], :l.shape[1]]
        near = np.hypot(z - MARGIN + a*step - CRATER[1], x - MARGIN + b*step - CRATER[0])
        inside[near < 11500] = 1
        water_rim = (near < 3000) & (l == 3)
        h[resample(water_rim, step, cell)] = 2188.5
    # At the outer apron store a narrow field. Do not fetch surface data outside the expansion.
    apron = ndi.maximum_filter(inside, 2 * (MARGIN // step) + 1).astype(bool)
    l[~apron] = 3
    h[~resample(apron, step, cell)] = 0
    h = crop(h, cell)
    l = crop(l, step)
    if step == cell:
        wonsan_sea_level(h, l, x, z, cell)
    ov = (resample(h, cell, STEP).copy(), resample(l, step, STEP).copy())
    data = struct.pack('<4sHH', b'KPT1', cell, step) + packed_deltas(h) + l.tobytes()
    (OUT / f't_{key}.bin').write_bytes(zlib.compress(data, 9, wbits=-15))
    return gx, gz, ov


def surface_index():
    # Province membership is independent from the Korean population/economy atlas.
    tr = coord(WEST + MASK_CELL // 2, NORTH + MASK_CELL // 2, MASK_CELL)
    regions = [(int(code.split('-')[1]), name, project(poly))
               for kind, code, name, poly in divisions() if kind == 'region']
    outline = project(country())
    boundary = rasterize([(outline, 1)], out_shape=(NZ * 8, NX * 8), transform=tr, dtype='u1',
                         all_touched=True)
    ids = rasterize([(p, i) for i, name, p in regions], out_shape=boundary.shape, transform=tr, dtype='u1',
                    all_touched=True)
    ids[boundary == 0] = 0
    ids[(boundary == 1) & (ids == 0)] = 255
    # Preload terrain for every 1 km tile touching land and a narrow border for continuous streaming.
    cells = boundary.reshape(NZ * 2, 4, NX * 2, 4).max(axis=(1, 3))
    mask = ndi.maximum_filter(cells, 3)
    a, b = np.ogrid[:mask.shape[0], :mask.shape[1]]
    south = NORTH + a*1000 >= -130000
    # Keep the original southern cells outside the mapped boundary.
    mask = np.where(south, cells, mask)
    mask[np.hypot(NORTH + a*1000 + 500 - CRATER[1], WEST + b*1000 + 500 - CRATER[0]) < 12000] = 1
    tiles = sorted(set(((WEST + i * 1000) // MACRO, (NORTH + j * 1000) // MACRO)
                       for j, i in np.argwhere(mask)))
    return ids, mask, tiles, {i: name for i, name, p in regions}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--central', action='store_true', help='Fast Pyongyang-only development build')
    parser.add_argument('--jobs', type=int, default=2)
    options = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    Path('roofs').mkdir(exist_ok=True)
    ids, mask, tiles, regions = surface_index()
    if options.central:
        tiles = [t for t in tiles if central(*t)]
    print('terrain macros', len(tiles), flush=True)
    oh = np.zeros((NZ, NX), dtype='<i2')
    ol = np.full((NZ, NX), 3, dtype='u1')
    with ProcessPoolExecutor(options.jobs, mp_context=get_context('spawn'), initializer=init) as pool:
        for n, (gx, gz, (h, l)) in enumerate(pool.map(bake, sorted(tiles, key=lambda t: not central(*t)))):
            i, j = (gx * MACRO - WEST) // STEP, (gz * MACRO - NORTH) // STEP
            if j < 0 or i < 0:
                continue
            v = oh[j:j+9, i:i+9]
            v[:] = np.rint(h[:v.shape[0], :v.shape[1]] * 10)
            ol[j:j+9, i:i+9] = l[:v.shape[0], :v.shape[1]]
            if n < 5 or n % 25 == 0:
                print(n, gx, gz, flush=True)
    if options.central:
        return  # Keep the existing country-wide overview.
    header = struct.pack('<4siiHH', b'KPI1', WEST, NORTH, NX, NZ)
    data = header + oh.tobytes() + ol.tobytes() + mask.tobytes() + ids.tobytes()
    (OUT / 'surface.bin').write_bytes(zlib.compress(data, 9, wbits=-15))
    Path('regions.json').write_text(json.dumps(regions, ensure_ascii=False))
    print(sum(p.stat().st_size for p in OUT.glob('t_*.bin')), 'terrain bytes')


if __name__ == '__main__':
    main()
