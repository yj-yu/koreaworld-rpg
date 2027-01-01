#!/usr/bin/env python3
"""Ground of the north of Pangyo as it was built: writes `fit` in north.json, which site.mjs turns into terrain pads.

  python3 -I scripts/pangyo-towers/fit-north.py Copernicus_DSM_COG_10_N37_00_E127_00_DEM.tif     (needs numpy, tifffile, imagecodecs)

The elevation tiles of the game are older than the district and keep the hill that was cut away for it: Pangyo-ro climbed
from 45 to 72 m. The Copernicus GLO-30 surface model of 2011 to 2015 (free tile in the public bucket copernicus-dem-30m) saw the
finished streets at 43 to 51 m. Streets follow it, smoothed along their length. Lots are a smooth sheet between
the streets. The wooded hill and the cut of the expressway follow it directly. The levels are an estimate, about 3 m either way.
"""
import json, pathlib, sys
import numpy as np, tifffile

HERE = pathlib.Path(__file__).parent
G = json.loads((HERE / 'north.json').read_text())
O = json.loads((HERE / '../../public/chunks/manifest.json').read_text())['origin']
nx, nz, X, Z = G['nx'], G['nz'], G['x0'] + 10 * np.arange(G['nx']), G['z0'] + 10 * np.arange(G['nz'])
raw = np.array(G['dm']).reshape(nz, nx) / 10
D = tifffile.imread(sys.argv[1], key=0).astype(float)

def dem(x, z):
    u, v = (O['lon'] + x / O['kx'] - 127) * 3600, (38 - O['lat'] + z / O['kz']) * 3600
    i, j = np.floor(u).astype(int), np.floor(v).astype(int); f, g = u - i, v - j
    return (D[j, i] * (1 - f) + D[j, i + 1] * f) * (1 - g) + (D[j + 1, i] * (1 - f) + D[j + 1, i + 1] * f) * g

def blur(a, s):
    k = np.exp(-.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2); k /= k.sum(); r = 3 * s
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), ax, a)
    return a

def distance(poly, x, z, closed=True):
    """Metres to a line or polygon (0 inside), and the place of the nearest point along it."""
    pts = poly + poly[:1] if closed else poly; best, at, ins, run = np.full(x.shape, 1e9), np.zeros(x.shape), np.zeros(x.shape, bool), 0
    for (a, b), (c, d) in zip(pts, pts[1:]):
        l = np.hypot(c - a, d - b); t = np.clip(((x - a) * (c - a) + (z - b) * (d - b)) / l ** 2, 0, 1); r = np.hypot(x - a - (c - a) * t, z - b - (d - b) * t)
        at = np.where(r < best, run + t * l, at); best = np.minimum(best, r); run += l
        if closed and d != b: ins ^= ((b > z) != (d > z)) & (x < a + (c - a) * (z - b) / (d - b))
    return np.where(ins, 0, best) if closed else best, at

ramp = lambda d, w: np.clip(1 - d / w, 0, 1) ** 2 * (3 - 2 * np.clip(1 - d / w, 0, 1))
gx, gz = np.meshgrid(X, Z)
soft = blur(dem(gx, gz), 1)
# Where the new levels hold. They run out over RUN metres, where both surveys agree within a few metres.
RUN = 90
AREA = [[11060, 17680], [11130, 17680], [11180, 17800], [11240, 17870], [11380, 17940], [11760, 17850], [11700, 17720], [11640, 17620], [11760, 17620], [12110, 17820], [12130, 18080], [12080, 18160], [11990, 18230], [11880, 18255],
        [11650, 18255], [11380, 18225], [11310, 18180], [11240, 18110], [11160, 17990], [11060, 17870]]
away, _ = distance(AREA, gx, gz); W = ramp(away, RUN) * (1 - ramp(np.maximum(0, gx - G['x0']), 60)); H = raw * (1 - W) + soft * W  # nothing changes at x 11000, where the terrain tile of Pangyo 2 begins
# Streets, west to east and north to south (centre lines of OpenStreetMap, ODbL).
STREETS = [
    [[11190, 18117], [11620, 18117], [11830, 18116], [11905, 18116], [11985, 18108], [12100, 18075]],
    [[11100, 17865], [11150, 17915], [11210, 17940], [11250, 17985], [11265, 18020], [11300, 18033], [11620, 18032], [11700, 18025], [11800, 17988]],
    [[11336, 18205], [11620, 18207], [11803, 18203]],
    [[11336, 18205], [11336, 18033]], [[11620, 18032], [11620, 18207], [11617, 18480]], [[11803, 18203], [11803, 18480]],
    [[10975, 17760], [11020, 17765], [11060, 17800], [11100, 17865]],
]
LOTS = [[11240, 17975], [11300, 17900], [11420, 17990], [11500, 17960], [11600, 17925], [11690, 17925], [11720, 17960], [11800, 17970], [11860, 18060], [11885, 18330], [11640, 18330], [11340, 18290], [11270, 18150], [11230, 18080]]
fixed = np.zeros(raw.shape, bool); level = H.copy()
for path in STREETS:
    p = np.array(path, float); seg = np.hypot(*np.diff(p, axis=0).T); cum = np.r_[0, np.cumsum(seg)]; s = np.arange(0, cum[-1] + 1, 10)
    x, z = np.interp(s, cum, p[:, 0]), np.interp(s, cum, p[:, 1])
    # level along the street: the grid already holds the old ground outside the area, so the ends meet it
    f, g = (x - X[0]) / 10, (z - Z[0]) / 10; ok = (f >= 0) & (f < nx - 1) & (g >= 0) & (g < nz - 1); s, f, g = s[ok], f[ok], g[ok]
    y = H[np.round(g).astype(int), np.round(f).astype(int)]; k = np.exp(-.5 * (np.subtract.outer(s, s) / 45) ** 2); y = k @ y / k.sum(1)
    d, at = distance(path, gx, gz, False); near = (d <= 11) & (gx > G['x0'] + 10); level[near & ~fixed] = np.interp(at, s, y)[near & ~fixed]; fixed |= near
fixed |= away >= RUN
lot = (distance(LOTS, gx, gz)[0] == 0) & ~fixed; still = ~lot
sheet = level.copy()
for _ in range(1500):  # soap film over the lots, pulled a little towards the survey
    q = np.pad(sheet, 1, 'edge'); mean = (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4
    sheet = np.where(still, sheet, mean * .985 + soft * .015)
# From the edge of a street the ground meets the rest over 20 m.
for path in STREETS:
    d, at = distance(path, gx, gz, False); w = ramp(np.maximum(0, d - 11), 25) * (away < RUN) * ~lot * ~fixed
    i, j = np.meshgrid(np.arange(nx), np.arange(nz)); pts = np.argwhere(fixed & (d <= 11)); 
    for b, a in np.argwhere(w > 0):
        n = pts[np.argmin((pts[:, 0] - b) ** 2 + (pts[:, 1] - a) ** 2)]; sheet[b, a] += (level[n[0], n[1]] - sheet[b, a]) * w[b, a]
same = (abs(sheet - raw) < .15) | (gx <= G['x0'] + 10); sheet[same] = raw[same]
G['fit'] = np.round(sheet * 10).astype(int).ravel().tolist()
keep = {k: G[k] for k in ('note', 'x0', 'z0', 'cell', 'nx', 'nz', 'dm', 'fit')}
(HERE / 'north.json').write_text(json.dumps(keep, separators=(',', ':')) + '\n')
print('changed', int((np.array(G['fit']) != np.array(G['dm'])).sum()), 'of', nx * nz)
for path in STREETS:
    print([round(float(sheet[round((b - Z[0]) / 10), round((a - X[0]) / 10)]), 1) for a, b in path if a >= X[0]])
