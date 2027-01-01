#!/usr/bin/env python3
"""Paint Seoul terrain tile cover from ESA WorldCover 2021 v200 10 m (CC BY 4.0), data step, runtime JS 0 B.

Only urban ground (cover 0) and lawn (2) vertices change, everything else (water, forest, schools, campus, stone) stays:
  - 0 -> 1 forest  where 5x5 WorldCover cells around are at least 80 % tree (urban hill woods, Seoul Forest)
  - 0 -> 2 lawn    where 3x3 cells are at least 6/9 tree or grass/shrub (park lawns, Han riverside parks, tree belts),
                   so single street tree canopies over roads do not turn into lawn
  - 2 -> 1 forest  where 5x5 cells are at least 80 % tree and the ground slopes by 0.12 or more within 50 m: the woods of hill parks,
                   which map data calls a park and which stood as bare lawn. Level park lawns stay, their trees have a planting plan
  - 0, 2 -> 1 forest at the royal tombs, level ground and footpaths included, where the cell itself and most cells around are tree: they lie in
                   old woods. The mounds, the slopes before them and the shrines are clearings in the satellite map, and 12 m round each stay open (1 -> 2 there)
  - 0, 2 -> 11 farmland where 3x3 cells are at least 6/9 cropland (Gangseo, Seocho, Gangdong fields)
Cells within road half width + 6 m or 2 m of a building (scripts/lib/seoul-road-cells.mjs) never become forest or lawn,
so the procedural trees of those covers stay off streets.
Outside Seoul (the Gyeonggi side of border tiles, scripts/lib/seoul-inside-mask.mjs, 40 m margin) the generator left every
land vertex lawn or forest, so built-up Gwangmyeong, Bucheon, Guri or Hanam streets stood on grass. There forest, lawn and
urban vertices follow the 3x3 WorldCover majority: built-up -> 0 urban, cropland -> 11, tree -> 1, grass/shrub -> 2,
bare -> 0; tree and grass next to roads and buildings stay urban. Water, wetland and other covers are left alone.
Idempotent: a second run changes nothing. Writes only changed cover bytes (halo copies are recomputed from the same world point).
Afterwards run node scripts/regen-bldg-derived.mjs (bakes read terrain cover).
Usage: python3 scripts/paint-worldcover-seoul.py [--check] [--woods[=x,z,radius;...]: only the hill park woods, all or round these places]
       [--tombs: only the woods round the royal tombs, see TOMBS]
"""
import json, os, struct, subprocess, sys, tempfile
import numpy as np
import rasterio
from rasterio.windows import from_bounds

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = '--check' in sys.argv
WOODS = next((a for a in sys.argv if a.startswith('--woods')), None)
TOMBS = {'seonjeongneung': (6260, 6440, 430), 'heoninneung': (9200, 11130, 330), 'taereung': (10560, -7440, 400), 'gangneung': (11240, -8100, 260), 'uireung': (6990, -4150, 260)}
ONLY_TOMBS = '--tombs' in sys.argv
HERE = [tuple(map(float, p.split(','))) for p in WOODS[8:].split(';')] if WOODS and '=' in WOODS else []
URL = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E126_Map.tif'
LA0, LA1, LO0, LO1, D = 37.40, 37.72, 126.75, 127.20, 1 / 12000
cache = '/tmp/wcd/seoul10.npy'
if os.path.exists(cache):
    wc = np.load(cache)
else:
    with rasterio.open(URL) as s:
        wc = s.read(1, window=from_bounds(LO0, LA0, LO1, LA1, s.transform))
    os.makedirs(os.path.dirname(cache), exist_ok=True); np.save(cache, wc)
H, W = wc.shape

def box(mask, r):
    p = np.pad(mask.astype(np.int16), r)
    out = np.zeros(mask.shape, np.int16)
    for dj in range(2 * r + 1):
        for di in range(2 * r + 1):
            out += p[dj:dj + mask.shape[0], di:di + mask.shape[1]]
    return out

tree = wc == 10
green = tree | (wc == 20) | (wc == 30)
crop = wc == 40
built3, gr3, bare3 = box(wc == 50, 1), box((wc == 20) | (wc == 30), 1), box(wc == 60, 1)
tree3 = box(tree, 1)
tree5, green3, crop3 = box(tree, 2), box(green, 1), box(crop, 1)

man = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))
O, tpl, G = man['origin'], man['terrain']['template'], man['grid']
mfp = os.path.join(tempfile.gettempdir(), 'seoul-road-cells.bin')
subprocess.run(['node', os.path.join(ROOT, 'scripts/lib/seoul-road-cells.mjs'), mfp], check=True)
RM = np.fromfile(mfp, np.uint8).reshape(G['nz'], G['nx'])
ifp = os.path.join(tempfile.gettempdir(), 'seoul-inside-mask.bin')
subprocess.run(['node', os.path.join(ROOT, 'scripts/lib/seoul-inside-mask.mjs'), ifp], check=True)
IM = np.fromfile(ifp, np.uint8).reshape(G['nz'], G['nx'])
# slope on the world grid, so that halo copies agree
HG = np.zeros((G['nz'], G['nx']))
for k in man['terrain']['tiles']:
    tx, tz = map(int, k.split(','))
    b = open(os.path.join(ROOT, 'public', tpl.replace('{tx}', str(tx)).replace('{tz}', str(tz))), 'rb').read()
    cell, n, halo = struct.unpack_from('<HHH', b, 10)
    h = np.frombuffer(b, '<i2', n * n, 16).reshape(n, n)[halo:n - halo, halo:n - halo] / 10
    i, j = round((tx * 1000 - G['x0']) / cell), round((tz * 1000 - G['z0']) / cell)
    if i < 0 or j < 0: continue
    c = HG[j:j + h.shape[0], i:i + h.shape[1]]; c[:] = h[:c.shape[0], :c.shape[1]]
SM = box(np.hypot(*np.gradient(HG, G['cell'])) >= .12, 2)
# The boxes that stop a person at the shrines and mounds, 12 m wider
LM, spot, KEEP = json.load(open(os.path.join(ROOT, 'public/data/landmarks-meta.json'))), {}, []
def places(v):
    if isinstance(v, dict):
        if isinstance(v.get('id'), str) and v.get('lat') and v.get('lon'): spot[v['id']] = ((v['lon'] - O['lon']) * O['kx'], (O['lat'] - v['lat']) * O['kz'])
        for q in v.values(): places(q)
    elif isinstance(v, list):
        for q in v: places(q)
places(json.load(open(os.path.join(ROOT, 'public/data/world-static.json'))))
for e in LM['meta']:
    if e['id'][7:] in TOMBS:
        x, z = spot[e['id']]
        for c in e['coll']:
            if isinstance(c, dict) and c.get('pts'):
                px, pz = zip(*c['pts']); KEEP.append((min(px) + x - 12, max(px) + x + 12, min(pz) + z - 12, max(pz) + z + 12))
changed_tiles, counts = 0, {0: 0, 1: 0, 2: 0, 11: 0}
for k in man['terrain']['tiles']:
    tx, tz = map(int, k.split(','))
    fp = os.path.join(ROOT, 'public', tpl.replace('{tx}', str(tx)).replace('{tz}', str(tz)))
    b = bytearray(open(fp, 'rb').read())
    cell, n, halo = struct.unpack_from('<HHH', b, 10)
    cov = np.frombuffer(b, np.uint8, n * n, 16 + n * n * 2).reshape(n, n).copy()
    xs = tx * 1000 + (np.arange(n) - halo) * cell
    zs = tz * 1000 + (np.arange(n) - halo) * cell
    lon = O['lon'] + xs[None, :] / O['kx'] + 0 * zs[:, None]
    lat = O['lat'] - zs[:, None] / O['kz'] + 0 * xs[None, :]
    py, px = ((LA1 - lat) / D).astype(int), ((lon - LO0) / D).astype(int)
    ok = (py >= 0) & (py < H) & (px >= 0) & (px < W)
    py, px = np.clip(py, 0, H - 1), np.clip(px, 0, W - 1)
    gi = np.clip(np.round((xs - G['x0']) / G['cell']).astype(int), 0, G['nx'] - 1)
    gj = np.clip(np.round((zs - G['z0']) / G['cell']).astype(int), 0, G['nz'] - 1)
    free = RM[gj[:, None], gi[None, :]] == 0
    inside = IM[gj[:, None], gi[None, :]] == 1
    urb, lawn = (cov == 0) & ok & inside, (cov == 2) & ok & inside
    new = cov.copy()
    green_ok = urb & free
    new[green_ok & (green3[py, px] >= 6)] = 2
    new[green_ok & (tree5[py, px] >= 20)] = 1
    steep = SM[gj[:, None], gi[None, :]] >= 13
    new[lawn & free & steep & (tree5[py, px] >= 20)] = 1
    new[(urb | lawn) & (crop3[py, px] >= 6)] = 11
    out = ok & ~inside & ((cov == 0) | (cov == 1) | (cov == 2) | (cov == 11))
    if out.any():
        votes = np.stack([built3[py, px] + bare3[py, px], crop3[py, px], tree3[py, px], gr3[py, px]])
        best, top = votes.argmax(0), votes.max(0)
        tgt = np.array([0, 11, 1, 2], np.uint8)[best]
        tgt[(tgt == 1) & ~free] = 0
        tgt[(tgt == 2) & ~free] = 0
        sel = out & (top >= 4)
        new[sel] = tgt[sel]
    wx, wz = G['x0'] + gi[None, :] * G['cell'], G['z0'] + gj[:, None] * G['cell']
    tomb = np.any([np.hypot(wx - x, wz - z) < r for x, z, r in TOMBS.values()], axis=0) & ok & tree[py, px] & (tree5[py, px] >= 15)
    clearing = np.zeros_like(tomb)
    for x0, x1, z0, z1 in KEEP: clearing |= (wx > x0) & (wx < x1) & (wz > z0) & (wz < z1)
    tomb &= ~clearing
    new[tomb & (lawn | urb & free)] = 1
    new[clearing & (new == 1)] = 2
    if ONLY_TOMBS: new = np.where(tomb & (new == 1) | clearing & (cov == 1), new, cov)
    if WOODS:
        here = np.any([np.hypot(wx - x, wz - z) < r for x, z, r in HERE], axis=0) if HERE else True
        new = np.where(here & lawn & (new == 1), new, cov)
    if (new != cov).any():
        changed_tiles += 1
        for c in counts: counts[c] += int(((new != cov) & (new == c)).sum())
        if not CHECK:
            b[16 + n * n * 2:16 + n * n * 3] = new.tobytes()
            open(fp, 'wb').write(b)
print(f'[paint-worldcover-seoul] tiles {changed_tiles}, vertices -> urban {counts[0]}, forest {counts[1]}, lawn {counts[2]}, farmland {counts[11]}' + (' (check)' if CHECK else ''))
if CHECK and changed_tiles: sys.exit(1)
