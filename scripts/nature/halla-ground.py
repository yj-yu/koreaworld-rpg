"""The summit of Hallasan for public/nature/halla-ground.js -> public/data/nature/halla-ground.json.  Run: python scripts/nature/halla-ground.py   (pip: numpy, rasterio, scipy)

What grows where comes from the greenness (NDVI) of clear Copernicus Sentinel-2 L2A scenes of April, May and November (10 m, free and open), when the
dwarf bamboo meadows are brown and only the fir wood is green: wood stays, scrub and open ground lose their trees. Only the class is stored. The crater
lake, the grass of the crater floor and the bare rock of the south and west walls are mapped outlines (OpenStreetMap by way of Overture, ODbL, in
raw/osm/halla-ground.json: {lake, grass, rock: [[lon, lat], ...]}). The crater's own walls count as rock where they are bare and steep. Rock stands up only where the elevation the game reads (Terrarium) is steep.
One character a cell of the 10 m terrain grid: class (0 as it was, 1 scrub, 2 open, 3 lake) + 4 x rock (0 to 7), then one for the length of the run."""
import json, math, os, re, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform, transform_bounds
from rasterio.windows import from_bounds
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
COGS = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
SQUARE, MID, HALF = '52/S/BB', (33.3613, 126.5333), 1600
CLOUD = [0, 1, 3, 8, 9, 10, 11]  # no data, saturated, cloud shadow, clouds, snow
ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def band(scene, name, box):
    with rasterio.open(COGS + scene + name + '.tif') as s:
        w = from_bounds(*transform_bounds('EPSG:4326', s.crs, *box), s.transform).round_offsets().round_lengths()
        return s.read(1, window=w).astype('f4'), s.window_transform(w), s.crs


def greenness(lon, lat, box):
    found = []
    for year in (2022, 2023, 2024, 2025):
        for month in (4, 5, 11):
            text = subprocess.run(['curl', '-sSf', '--retry', '5', '--retry-all-errors', f'{COGS}?list-type=2&prefix=sentinel-s2-l2a-cogs/{SQUARE}/{year}/{month}/&delimiter=/'], capture_output=True, text=True, check=True).stdout
            found += re.findall(r'<Prefix>(sentinel[^<]*_L2A/)</Prefix>', text)

    def cloud(scene):
        try:
            a = band(scene, 'SCL', box)[0]
            return float(np.isin(a, CLOUD).mean()) if a.size else 1
        except rasterio.errors.RasterioError:
            return 1
    with ThreadPoolExecutor(8) as pool:
        clear = [t for t in sorted(zip(pool.map(cloud, found), found)) if t[0] < .1][:8]
    assert len(clear) > 4, 'five clear scenes'
    stack = []
    for _, scene in clear:
        red, at, crs = band(scene, 'B04', box)
        nir = band(scene, 'B08', box)[0]
        scl, under, _ = band(scene, 'SCL', box)
        e, n = transform('EPSG:4326', crs, lon.ravel(), lat.ravel())
        c, r = ~at * (np.array(e), np.array(n))
        c2, r2 = ~under * (np.array(e), np.array(n))
        take = lambda a, o=1: map_coordinates(a, [r - .5, c - .5], order=o).reshape(lon.shape)
        mask = np.isin(map_coordinates(scl, [r2 - .5, c2 - .5], order=0).reshape(lon.shape), CLOUD)
        stack.append(np.where(mask, np.nan, (take(nir) - take(red)) / np.maximum(take(nir) + take(red), 1)))
    return np.nan_to_num(np.nanmedian(stack, 0), nan=1), [s for _, s in clear]


def ground(lon, lat, zoom=14):
    """Height from the elevation tiles the game reads (Terrarium)"""
    n = 2 ** zoom
    fx, fy = (lon + 180) / 360 * n * 256 - .5, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n * 256 - .5
    tx0, ty0, tx1, ty1 = int(fx.min() // 256), int(fy.min() // 256), int(fx.max() // 256) + 1, int(fy.max() // 256) + 1
    big = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256), 'f4')
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            png = subprocess.run(['curl', '-sSf', '--retry', '5', '--retry-all-errors', f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{tx}/{ty}.png'], capture_output=True, check=True).stdout
            with rasterio.MemoryFile(png) as m, m.open() as t:
                r, g, b = t.read([1, 2, 3]).astype('f4')
            big[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = r * 256 + g + b / 256 - 32768
    return map_coordinates(big, [fy - ty0 * 256, fx - tx0 * 256], order=1)


def bake():
    o = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    raw = json.load(open(os.path.join(ROOT, 'raw/osm/halla-ground.json')))
    cx, cz = (MID[1] - o['lon']) * o['kx'], (o['lat'] - MID[0]) * o['kz']
    x0, z0, n = math.floor((cx - HALF) / 10) * 10, math.floor((cz - HALF) / 10) * 10, HALF // 5
    x, z = np.meshgrid(x0 + np.arange(n) * 10., z0 + np.arange(n) * 10.)  # the points of the terrain grid
    lon, lat = o['lon'] + x / o['kx'], o['lat'] - z / o['kz']
    box = (lon.min() - .003, lat.min() - .003, lon.max() + .003, lat.max() + .003)
    ndvi, scenes = greenness(lon, lat, box)
    ndvi = gaussian_filter(ndvi, 1)
    at = from_origin(x0 - 5, -(z0 - 5), 10, 10)  # rows run south: world z grows, so the raster's y is -z
    shape = lambda k: rasterize([({'type': 'Polygon', 'coordinates': [[((a - o['lon']) * o['kx'], (b - o['lat']) * o['kz']) for a, b in raw[k]]]}, 1)], out_shape=(n, n), transform=at, all_touched=False).astype(bool)
    lake, grass, rock = shape('lake'), shape('grass'), shape('rock')
    h = ground(lon, lat)
    gz, gx = np.gradient(gaussian_filter(h, 1.2), 10)
    steep = np.clip((np.hypot(gx, gz) - .45) / .5, 0, 1)
    level = np.round(7 * np.clip(distance_transform_edt(rock) / 3.5, 0, 1) * gaussian_filter(steep, 1)).astype(int)
    inner = (np.hypot(x - cx, z - cz) < 400) & (ndvi < .58) & ~rock  # the crater's own walls: bare bands between the scrub, not mapped as rock
    level = np.maximum(level, np.round(5 * gaussian_filter((inner & (steep > .15)).astype('f4'), 1) * gaussian_filter(steep, 1)).astype(int))
    kind = np.where(ndvi > .66, 0, np.where((ndvi > .52) & (h < 1780), 1, 2))  # above the last firs nothing stands taller than dwarf bamboo and azalea
    kind[rock | grass] = 2
    kind[lake] = 3
    level[lake | grass] = 0
    water = round(float(h[lake].min()) + .4, 1)
    code = (kind + 4 * level).ravel()
    out, i = [], 0
    while i < code.size:
        j = i
        while j < code.size and j - i < 64 and code[j] == code[i]:
            j += 1
        out.append(ABC[code[i]] + ABC[j - i - 1])
        i = j
    d = {'source': 'Greenness: modified Copernicus Sentinel data 2022 to 2025 (class only). Lake, grass and rock outlines: OpenStreetMap contributors (ODbL 1.0) by way of Overture Maps. Heights: Terrarium elevation tiles',
         'note': 'grid: class (0 as it was, 1 scrub, 2 open, 3 lake) + 4 x rock (0 to 7) and the length of the run, see scripts/nature/halla-ground.py. Where the rock stands up and how far is an estimate',
         'x': x0, 'z': z0, 'nx': n, 'nz': n, 'water': water, 'scenes': [s.split('/')[-2] for s in scenes], 'grid': ''.join(out)}
    text = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(ROOT, 'public/data/nature/halla-ground.json'), 'w').write(text)
    print('halla-ground.json', len(text), 'B; wood', (kind == 0).mean().round(3), 'scrub', (kind == 1).mean().round(3), 'open', (kind == 2).mean().round(3), 'lake cells', int(lake.sum()), 'water', water, 'rock cells', int((level > 0).sum()), 'full', int((level == 7).sum()))


if __name__ == '__main__':
    bake()
