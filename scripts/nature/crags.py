"""Bare rock on the mountains, for public/app-ext/crags.js. Run: python scripts/nature/crags.py [name]   (pip: numpy, rasterio, scipy)

Rock is told from wood by NDVI in the median of the clearest Copernicus Sentinel-2 L2A scenes (10 m, free and open), May to October. Only the class is
stored, 0 to 7, on the 10 m grid of the terrain tiles, two cells in a character. Mapped paths (raw/osm/crag-paths.json, OpenStreetMap, ODbL) stay passable:
the rock is lower within 12 m of them, and there is none round mapped buildings. Another mountain is one more line in PLACES, worth it where rock faces are
wider than about 30 m (tried and left out: Dalmasan, Duryunsan, Daedunsan, Songnisan, Geumjeongsan, Hwangmaesan. Compare with a
satellite picture: quarries and summit stations look like rock too), plus its paths and
buildings: {name: [[[lon, lat], ...], ...], name-buildings: [[lon, lat], ...]}."""
import json, math, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
import rasterio
from rasterio.features import rasterize
from rasterio.warp import transform, transform_bounds
from rasterio.windows import from_bounds
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, maximum_filter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
COGS = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
# name: Sentinel-2 square, box (west, south, east, north), lowest height with rock in the game (fields and villages below it stay), NDVI where rock
#   begins if not .70 (azalea scrub between the rocks of a high ridge)
PLACES = {
    'wolchulsan': ('52/S/BD', (126.672, 34.742, 126.730, 34.790), 130),
    'palyeongsan': ('52/S/CD', (127.40, 34.59, 127.46, 34.64), 150),
    'seoraksan': ('52/S/DH', (128.37, 38.06, 128.53, 38.22), 250),
    'gayasan': ('52/S/DE', (128.08, 35.79, 128.16, 35.85), 750, .62),
    'juwangsan': ('52/S/EF', (129.13, 36.385, 129.21, 36.42), 270),
    'woraksan': ('52/S/DF', (128.07, 36.85, 128.14, 36.91), 400),
}
CLOUD = [0, 1, 3, 8, 9, 10, 11]  # no data, saturated, cloud shadow, clouds, snow


def scenes(square):
    out = []
    for year in (2023, 2024, 2025):
        for month in (5, 6, 8, 9, 10):
            text = subprocess.run(['curl', '-sSf', f'{COGS}?list-type=2&prefix=sentinel-s2-l2a-cogs/{square}/{year}/{month}/&delimiter=/'], capture_output=True, text=True, check=True).stdout
            out += re.findall(r'<Prefix>(sentinel[^<]*_L2A/)</Prefix>', text)
    return out


def band(scene, name, box):
    with rasterio.open(COGS + scene + name + '.tif') as s:
        w = from_bounds(*transform_bounds('EPSG:4326', s.crs, *box), s.transform).round_offsets().round_lengths()
        return s.read(1, window=w).astype('f4'), s.window_transform(w), s.crs


def ground(lon, lat):
    """Height from the elevation tiles the game reads (Terrarium, zoom 12)"""
    fx, fy = (lon + 180) / 360 * 4096, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * 4096
    out = np.zeros(lon.shape)
    for tx, ty in {(int(a), int(b)) for a, b in zip(fx.ravel()[::50], fy.ravel()[::50])}:
        png = subprocess.run(['curl', '-sSf', f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{tx}/{ty}.png'], capture_output=True, check=True).stdout
        with rasterio.MemoryFile(png) as m, m.open() as t:
            r, g, b = t.read([1, 2, 3]).astype('f4')
        here = (fx.astype(int) == tx) & (fy.astype(int) == ty)
        i, j = ((fx[here] - tx) * 256).astype(int), ((fy[here] - ty) * 256).astype(int)
        out[here] = (r * 256 + g + b / 256 - 32768)[j, i]
    return out


def bake(name):
    square, box, low, *green = PLACES[name]
    wide = (box[0] - .01, box[1] - .01, box[2] + .01, box[3] + .01)

    def cloud(scene):
        try:
            a = band(scene, 'SCL', wide)[0]
            return float(np.isin(a, CLOUD).mean()) if a.size else 1
        except rasterio.errors.RasterioError:
            return 1
    found = scenes(square)
    with ThreadPoolExecutor(8) as pool:
        clear = [t for t in sorted(zip(pool.map(cloud, found), found)) if t[0] < .25][:10]
    assert len(clear) > 4, 'five scenes that are mostly clear'
    stack = []
    for _, scene in clear:
        red, at, crs = band(scene, 'B04', wide)
        nir = band(scene, 'B08', wide)[0]
        scl, under, _ = band(scene, 'SCL', wide)
        r, c = np.mgrid[0:red.shape[0], 0:red.shape[1]]
        col, row = ~under * (at * (c + .5, r + .5))
        mask = np.isin(scl[np.clip(row.astype(int), 0, scl.shape[0] - 1), np.clip(col.astype(int), 0, scl.shape[1] - 1)], CLOUD)
        stack.append(np.where(mask, np.nan, (nir - red) / np.maximum(nir + red, 1)))
    ndvi = np.nan_to_num(np.nanmedian(stack, 0), nan=1)

    o = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    x0, x1 = (math.floor((v - o['lon']) * o['kx'] / 10) * 10 for v in (box[0], box[2]))
    z0, z1 = (math.floor((o['lat'] - v) * o['kz'] / 10) * 10 for v in (box[3], box[1]))
    nx, nz = (x1 - x0) // 10 // 2 * 2, (z1 - z0) // 10
    X, Z = np.meshgrid(x0 + 10 * np.arange(nx), z0 + 10 * np.arange(nz))
    e, n = transform('EPSG:4326', crs, (o['lon'] + X / o['kx']).ravel(), (o['lat'] - Z / o['kz']).ravel())
    col, row = ~at * (np.array(e), np.array(n))
    v = map_coordinates(ndvi, [row - .5, col - .5], order=1, mode='nearest').reshape(nz, nx)
    s = np.clip(((green or [.70])[0] - v) / .32, 0, 1)
    y = ground(o['lon'] + X / o['kx'], o['lat'] - Z / o['kz'])
    dz, dx = np.gradient(gaussian_filter(y, 2), 10)
    steep = maximum_filter(np.hypot(dx, dz), 7)
    s *= np.clip((steep - .35) / .15, 0, 1) * (y >= low)  # tea fields, quarry floors, clearings and coast are no crags
    osm = json.load(open(os.path.join(ROOT, 'raw/osm/crag-paths.json')))

    def world(p):
        return (p[0] - o['lon']) * o['kx'], (o['lat'] - p[1]) * o['kz']
    lines = [{'type': 'LineString', 'coordinates': [world(p) for p in way]} for way in osm[name]]
    fine = rasterize(lines, (nz * 5, nx * 5), fill=0, default_value=1, transform=rasterio.Affine(2, 0, x0 - 5, 0, 2, z0 - 5))
    d = distance_transform_edt(fine == 0)[2::5, 2::5] * 2
    s *= np.clip(.25 + d / 16, 0, 1)
    for a, b in map(world, osm[name + '-buildings']):  # roofs are no rock
        s *= np.clip((np.hypot(X - a, Z - b) - 20) / 20, 0, 1)
    for h in json.load(open(os.path.join(ROOT, 'public/data/world-static.json')))['heroLandmarks']:  # models stand on the ground they were placed on
        a, b = world((h['lon'], h['lat']))
        s *= np.clip((np.hypot(X - a, Z - b) - 70) / 40, 0, 1)
    q = np.round(s * 7).astype(int)
    abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
    out = {'_note': 'Bare rock 0 to 7 on a 10 m grid, two cells a character, ! and two more for a run of A, from Copernicus Sentinel-2 (modified, class only) and OpenStreetMap paths (ODbL). scripts/nature/crags.py',
           'x': x0, 'z': z0, 'nx': int(nx), 'nz': int(nz), 'low': low, 'rock': re.sub('A{4,4095}', lambda m: '!' + abc[len(m[0]) // 64] + abc[len(m[0]) % 64], ''.join(abc[a * 8 + b] for a, b in zip(q[:, ::2].ravel(), q[:, 1::2].ravel())))}
    path = os.path.join(ROOT, f'public/data/nature/crags-{name}.json')
    with open(path, 'w') as f:
        json.dump(out, f, separators=(',', ':'))
        f.write('\n')
    print(name, x0, z0, nx, nz, f'rock {(q > 1).mean():.3f}', os.path.getsize(path), 'bytes')


for place in sys.argv[1:] or PLACES:
    bake(place)
