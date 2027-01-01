"""Ulsanbawi for public/nature/ulsan-ground.js -> public/data/nature/ulsan-ground.json.  Run: python scripts/nature/ulsan-ground.py   (pip: numpy, rasterio, scipy)

The granite ridge is a mapped outline (OpenStreetMap natural=bare_rock by way of Overture, ODbL, in raw/osm/ulsanbawi.json with the paths, steps,
viewpoints and peaks on it). The 30 m elevation model smears its walls, 100 to 200 m high, over the wood on both sides. Stored for each point of the
10 m terrain grid inside the outline: metres to the outline (and whether a mapped path, viewpoint or building is within 10 m: there the terrain itself
is the rock and carries the walker), the height of the foot (the elevation the game reads just outside the outline, carried inwards) and the height
of the crest (the highest elevation within 60 m, raised to the mapped heights of the three peaks: 873, 837 and 780 m). Three bytes a point, base64."""
import base64, json, math, os, subprocess
import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, maximum_filter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')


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
    raw = json.load(open(os.path.join(ROOT, 'raw/osm/ulsanbawi.json')))
    xz = lambda a, b: ((a - o['lon']) * o['kx'], (o['lat'] - b) * o['kz'])
    P = np.array([xz(a, b) for a, b in raw['rock']])
    x0, z0 = math.floor((P[:, 0].min() - 40) / 10) * 10, math.floor((P[:, 1].min() - 40) / 10) * 10
    nx, nz = int((P[:, 0].max() + 40 - x0) // 10) + 2, int((P[:, 1].max() + 40 - z0) // 10) + 2
    x, z = np.meshgrid(x0 + np.arange(nx) * 10., z0 + np.arange(nz) * 10.)
    h = ground(o['lon'] + x / o['kx'], o['lat'] - z / o['kz'])
    at = from_origin(x0 - 5, -(z0 - 5), 10, 10)  # rows run south: world z grows, so the raster's y is -z
    flip = lambda pts: [(a, -b) for a, b in pts]
    inside = rasterize([({'type': 'Polygon', 'coordinates': [flip(P)]}, 1)], out_shape=(nz, nx), transform=at).astype(bool)
    dist = distance_transform_edt(inside) * 10
    # the foot: the elevation 10 to 40 m outside the outline, carried to the nearest points inside and smoothed
    out_d = distance_transform_edt(~inside) * 10
    ring = (out_d >= 10) & (out_d <= 40)
    _, (iy, ix) = distance_transform_edt(~ring, return_indices=True)
    foot = gaussian_filter(np.minimum(h[iy, ix], h), 3)
    # the crest: the highest elevation near by, raised to the mapped peaks
    crest = gaussian_filter(maximum_filter(h, 13), 2.5)
    peaks = [(xz(a, b), e) for n, a, b, e in raw['peaks'] if n in ('울산바위서봉', '울산바위', '설악산 울산바위')]
    assert len(peaks) == 3
    w = [1 / (np.hypot(x - px, z - pz) ** 2 + 60 ** 2) for (px, pz), _ in peaks]
    lift = sum(wi * max(0, e - float(crest[int(round((pz - z0) / 10)), int(round((px - x0) / 10))])) for wi, ((px, pz), e) in zip(w, peaks)) / sum(w)
    crest = np.maximum(crest + lift, foot + 20)
    # where people walk: mapped paths and steps, viewpoints, buildings
    lines = [{'type': 'LineString', 'coordinates': flip([xz(a, b) for a, b in pts])} for _, pts in raw['ways']]
    dots = [{'type': 'Point', 'coordinates': flip([xz(a, b)])[0]} for a, b in [p[2:4] for p in raw['points']] + raw['buildings']]
    walk = distance_transform_edt(~rasterize([(g, 1) for g in lines + dots], out_shape=(nz, nx), transform=at, all_touched=True).astype(bool)) * 10 <= 10
    lo = math.floor(float(foot[inside].min()))
    e = (np.clip(np.round(dist), 0, 127).astype('u1') << 1 | (walk & inside)).astype('u1')
    b = np.clip(np.round((foot - lo) / 3), 0, 255).astype('u1')
    t = np.clip(np.round((crest - lo) / 3), 0, 255).astype('u1')
    b[~inside] = 0
    t[~inside] = 0
    assert (crest[inside] - lo).max() < 765
    d = {'source': 'Outline of the rock, paths, viewpoints and heights of the peaks: OpenStreetMap contributors (ODbL 1.0) by way of Overture Maps. Heights: Terrarium elevation tiles',
         'note': 'for each point of the 10 m grid, row by row: metres to the outline x 2 + 1 where people walk; foot and crest in steps of 3 m above low. See scripts/nature/ulsan-ground.py. The shape of the walls between foot and crest is an estimate',
         'x': x0, 'z': z0, 'nx': nx, 'nz': nz, 'low': lo, 'edge': base64.b64encode(e.tobytes()).decode(), 'foot': base64.b64encode(b.tobytes()).decode(), 'crest': base64.b64encode(t.tobytes()).decode()}
    text = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(ROOT, 'public/data/nature/ulsan-ground.json'), 'w').write(text)
    print('ulsan-ground.json', len(text), 'B;', nx, 'x', nz, 'points;', int(inside.sum()), 'inside;', int((walk & inside).sum()), 'walked; foot', lo, 'to', round(float(foot[inside].max())), 'crest to', round(float(crest[inside].max())), 'widest', float(dist.max()))


if __name__ == '__main__':
    bake()
