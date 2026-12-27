# The ski runs and lifts of a resort -> public/data/ski/<id>.json, read by public/visit/east/ski/index.js when the player comes near.
#   Input: the downhill runs, lifts and lift pylons of OpenStreetMap as Overture Maps publishes them (ODbL), read straight from its public
#   files with the reader of scripts/nature/mountain-courses.py, and the heights of the Terrarium tiles (Mapzen, the same that the game streams).
#   A run is written from its upper end to its lower end, a lift from its lower station to its upper one. Lengths are true metres on the
#   map (flat), heights are those of the tiles (about 15 m a pixel at zoom 13): the drop and the mean grade of a short run are ESTIMATES.
#   snow: outlines of the prepared snow in winter, measured on Copernicus Sentinel-2 pictures (modified Copernicus Sentinel data 2024 to 2026,
#   red band, 10 m a pixel, the median of up to six clear days in January and February, read from the public COG archive). Prepared snow is
#   far brighter there than the wood beside it. Only the outline is kept, no picture. An edge is good to about 5 m.
#   wide: for every STEP_W metres along a run the free snow to its left and its right (metres, seen downhill), from those outlines.
#   A run with less than BARE of its length on snow was not covered in any of those winters: bare: 1. A run too narrow for the pixels may be
#   among them (ESTIMATE).
#   It also replaces the circles named NOTE in public/data/landmark-tree-clear.json: no forest trees on the snow.
# Run: pip install pyarrow shapely requests pillow numpy scipy rasterio pyproj; python3 scripts/ski/resort.py
#   (raw/osm/ski-<id>.pkl and raw/s2/<id>.npz keep the downloads)
import io, os, re, sys, json, math, pickle, heapq
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
O = json.load(open(ROOT + '/public/chunks/manifest.json'))['origin']
NOTE = '스키 슬로프 (Sentinel-2 겨울 영상의 눈 윤곽)'
STEP_W, SIDE, BARE, TRACK = 25, 60, .45, 12         # metres between two widths, the widest side that is looked for, the share of a run on snow, metres
B = lambda lat, lon: (lon - .05, lon + .05, lat - .04, lat + .04)
RESORTS = {
    # box: lon0, lon1, lat0, lat1. area: name of the mapped resort ground, runs and lifts outside it are another resort (None: all in the box)
    # base: where the notice board of the resort is looked for (the ski house); without it the lowest lower station of a lift
    'yongpyong': dict(name='용평리조트', box=(128.64, 128.73, 37.59, 37.67), area='용평리조트', base=(37.6442, 128.6805)),
    'phoenix': dict(name='휘닉스 평창', box=B(37.58, 128.32), area='휘닉스 평창'),
    'vivaldi': dict(name='비발디파크', box=B(37.645, 127.685), area='비발디파크'),
    'high1': dict(name='하이원 스키장', box=B(37.207, 128.83), area='하이원스키장'),
    'edenvalley': dict(name='에덴밸리 스키장', box=B(35.427, 128.985), area='에덴벨리스키장'),
    'konjiam': dict(name='곤지암 스키장', box=B(37.337, 127.294), area='곤지암스키장'),
    'elysian': dict(name='엘리시안 강촌', box=B(37.817, 127.59), area='엘리시안 강촌'),
    'muju': dict(name='무주 덕유산리조트', box=B(35.89, 127.737), area=None),
    'oakvalley': dict(name='오크밸리 스키장', box=B(37.405, 127.81), area=None),
    'alpensia': dict(name='알펜시아 스키장', box=B(37.657, 128.672), area='알펜시아 스키장'),
    'wellihilli': dict(name='웰리힐리파크', box=B(37.487, 128.247), area='웰리힐리파크', areas=True),
    'jisan': dict(name='지산 포레스트리조트', box=B(37.217, 127.345), area='지산포레스트리조트'),
}

def fetch(box):
    src = open(ROOT + '/scripts/nature/mountain-courses.py').read(); i, j = src.index('def fetch(box):'), src.index('def park(')
    code = src[i:j].replace("'segment': run('transportation', 'segment'), ", '').replace("run('base', 'infrastructure')}", "run('base', 'infrastructure'), 'land_use': run('base', 'land_use')}")
    ns = dict(io=io, re=re, os=os); exec(code, ns); return ns['fetch'](box)

class Heights:
    Z = 13
    def __init__(s): s.t = {}
    def tile(s, x, y):
        if (x, y) not in s.t:
            import requests
            from PIL import Image
            ca = os.path.expanduser('~/.ccr/ca-bundle.crt')
            d = requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{s.Z}/{x}/{y}.png', timeout=60, verify=ca if os.path.exists(ca) else True).content
            s.t[(x, y)] = Image.open(io.BytesIO(d)).convert('RGB').load()
        return s.t[(x, y)]
    def px(s, X, Y):
        r, g, b = s.tile(X // 256, Y // 256)[X % 256, Y % 256]; return r * 256 + g + b / 256 - 32768
    def at(s, lon, lat):
        n = 2 ** s.Z * 256; X = (lon + 180) / 360 * n - .5; Y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - .5
        x, y = math.floor(X), math.floor(Y); u, v = X - x, Y - y
        return (s.px(x, y) * (1 - u) + s.px(x + 1, y) * u) * (1 - v) + (s.px(x, y + 1) * (1 - u) + s.px(x + 1, y + 1) * u) * v

def satellite(key):
    """The median picture of clear winter days -> (array 0..1, affine numbers, projection)"""
    import numpy as np
    f = f'{ROOT}/raw/s2/{key}.npz'
    if not os.path.exists(f):
        import requests, rasterio
        from concurrent.futures import ThreadPoolExecutor
        from pyproj import Transformer
        from rasterio.warp import transform_bounds
        from rasterio.windows import from_bounds
        ca = os.path.expanduser('~/.ccr/ca-bundle.crt'); S = requests.Session()
        if os.path.exists(ca): S.verify = ca; os.environ['CURL_CA_BUNDLE'] = ca
        os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='1')
        B = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'; x0, x1, y0, y1 = RESORTS[key]['box']
        # the square of the grid of the satellite: zone 52, all resorts lie in it
        e, n = Transformer.from_crs(4326, 32652, always_xy=True).transform((x0 + x1) / 2, (y0 + y1) / 2); t = 'ABCDEFGH'[int(e // 1e5) - 1] + 'FGHJKLMNPQRSTUVABCDE'[int(n // 1e5) % 20]
        ls = lambda p: re.findall(r'<Prefix>([^<]+/)</Prefix>', S.get(B, params={'list-type': '2', 'prefix': p, 'delimiter': '/'}).text)
        days = [p for y in (2026, 2025, 2024) for m in (1, 2) for p in ls(f'sentinel-s2-l2a-cogs/52/S/{t}/{y}/{m}/') if p.count('/') > 6]
        def cloud(p):
            try: return S.get(B + p + p.split('/')[-2] + '.json').json()['properties'].get('eo:cloud_cover', 100), p
            except Exception: return 101, p
        with ThreadPoolExecutor(12) as ex: days = sorted(ex.map(cloud, days))
        got, used = [], []
        for _, p in days[:14]:
            if len(got) == 6: break
            with rasterio.open('/vsicurl/' + B + p + 'B04.tif') as d:
                w = from_bounds(*transform_bounds('EPSG:4326', d.crs, x0, y0, x1, y1), d.transform).round_offsets().round_lengths(); a = d.read(1, window=w, boundless=True, fill_value=0)
                if (a == 0).mean() > .02 or got and a.shape != got[0].shape: continue
                got.append(a); used.append(p.split('/')[-2]); tr = d.window_transform(w); crs = d.crs.to_string()
        os.makedirs(os.path.dirname(f), exist_ok=True); np.savez(f, a=np.array(got), tr=np.array(tr)[:6], crs=crs, meta=used)
    z = np.load(f); a = z['a'].astype('float32')
    return np.median([np.clip(g / np.percentile(g, 99.5), 0, 1) for g in a], axis=0), z['tr'], str(z['crs']), [str(m) for m in z['meta']]

def spine(P, H):
    """The middle line of a run that is mapped as an area, from its highest to its lowest end: the way that keeps farthest from its edges.  P in degrees"""
    import shapely
    ky = math.cos(math.radians(P.centroid.y)); n = 5 / 111320; x0, y0, x1, y1 = P.bounds; W, E = int((x1 - x0) * ky / n) + 1, int((y1 - y0) / n) + 1
    at = lambda i, j: (x0 + (i + .5) * n / ky, y0 + (j + .5) * n); edge = P.exterior; ok = {}
    for i in range(W):
        for j in range(E):
            p = shapely.Point(at(i, j))
            if P.contains(p): ok[(i, j)] = edge.distance(p) / n
    big = max(ok.values()); keep = [k for k in ok if ok[k] > min(1.6, big * .5)]; h = {k: H.at(*at(*k)) for k in keep}; a, b = max(keep, key=h.get), min(keep, key=h.get)
    cost, came, q = {a: 0}, {}, [(0, a)]
    while q:
        c, k = heapq.heappop(q)
        if k == b: break
        if c > cost[k]: continue
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                m = (k[0] + di, k[1] + dj)
                if m == k or m not in ok: continue
                d = c + math.hypot(di, dj) * (1 + (big / max(ok[m], .5)) ** 1.5)
                if d < cost.get(m, 1e18): cost[m] = d; came[m] = k; heapq.heappush(q, (d, m))
    w = [b]
    while w[-1] != a: w.append(came[w[-1]])
    return shapely.LineString([at(*k) for k in w[::-1]]).simplify(4 / 111320)

def main(key):
    import shapely, shapely.geometry, shapely.ops, numpy as np
    from scipy import ndimage
    from pyproj import Transformer
    R = RESORTS[key]; f = f'{ROOT}/raw/osm/ski-{key}.pkl'
    if not os.path.exists(f): d = fetch(R['box']); os.makedirs(os.path.dirname(f), exist_ok=True); pickle.dump(d, open(f, 'wb'))
    o = pickle.load(open(f, 'rb')); nm = lambda q: (q.get('names') or {}).get('primary') or ''; H = Heights()
    ky = math.cos(math.radians((R['box'][2] + R['box'][3]) / 2)); D = lambda a, b: math.hypot((a[0] - b[0]) * ky, a[1] - b[1]) * 111320
    XZ = lambda p: [round((p[0] - O['lon']) * O['kx'], 1), round(-(p[1] - O['lat']) * O['kz'], 1)]
    area = [shapely.from_wkb(q['geometry']) for q in o['land_use'] if q['subtype'] == 'winter_sports' and q['class'] == 'winter_sports' and nm(q) == R['area']]
    area = shapely.union_all(area).buffer(.0006) if R['area'] else shapely.box(R['box'][0], R['box'][2], R['box'][1], R['box'][3])
    assert not area.is_empty, key; inside = lambda g: area.contains(g.centroid) or g.intersection(area).length > g.length * .5
    def line(q):
        g = shapely.from_wkb(q['geometry']); return g if g.geom_type == 'LineString' and inside(g) else None
    def row(g, up):
        c = list(g.coords); a, b = H.at(*c[0]), H.at(*c[-1])
        if (a < b) != up: c.reverse(); a, b = b, a
        return c, round(sum(D(p, q) for p, q in zip(c, c[1:]))), round(a), round(b)
    runs, lifts, pylons = [], [], []
    for q in o['land_use']:
        if q['subtype'] != 'winter_sports' or q['class'] != 'downhill' or 'pipe' in nm(q).lower() or '파이프' in nm(q): continue
        g = line(q)
        if not g and R.get('areas'):                  # the runs of this resort are mapped as areas
            g = shapely.from_wkb(q['geometry']); g = spine(g, H) if g.geom_type == 'Polygon' and inside(g) else None
        if not g: continue
        c, length, top, low = row(g, False)
        if length < 60: continue                      # joins of a few metres between two runs
        runs.append(dict(name=re.sub(r' \(.*\)$| 슬로프.*$', '', nm(q)), length=length, top=top, low=low, pts=[v for p in c for v in XZ(p)]))
    wires, ends = [], []
    for q in o['infrastructure']:
        if q['subtype'] != 'aerialway' or q['class'] not in ('chair_lift', 'gondola'): continue
        g = line(q)
        if not g: continue
        c, length, low, top = row(g, True); wires.append(g)
        lifts.append(dict(name=re.sub(r' 리프트.*$', '', nm(q)), kind=q['class'], length=length, low=low, top=top, pts=[v for p in c for v in XZ(p)])); ends.append((low, c[0]))
    for q in o['infrastructure']:
        if q['subtype'] == 'aerialway' and q['class'] == 'pylon':
            g = shapely.from_wkb(q['geometry'])
            if g.geom_type == 'Point' and any(w.distance(g) < .00008 for w in wires): pylons += XZ(g.coords[0])
    runs.sort(key=lambda r: (-r['length'], r['pts'][0])); lifts.sort(key=lambda r: (-r['length'], r['pts'][0]))
    # where the module stands and how far it reaches: all runs and lifts, seen from their middle
    P = [(r['pts'][i], r['pts'][i + 1]) for r in runs + lifts for i in range(0, len(r['pts']), 2)]; cx, cz = (min(p[0] for p in P) + max(p[0] for p in P)) / 2, (min(p[1] for p in P) + max(p[1] for p in P)) / 2
    reach = math.ceil((max(math.hypot(p[0] - cx, p[1] - cz) for p in P) + 700) / 100) * 100; mid = [round(O['lat'] - cz / O['kz'], 5), round(O['lon'] + cx / O['kx'], 5)]
    b = min(ends)[1]; base = list(R['base']) if R.get('base') else [round(b[1], 5), round(b[0], 5)]

    # ---- the prepared snow, on a lattice of 5 m in the metres of the game
    pic, tr, crs, days = satellite(key); T = Transformer.from_crs(4326, crs, always_xy=True); C = 5; x0, z0 = min(p[0] for p in P) - 160, min(p[1] for p in P) - 160; W, E = int((max(p[0] for p in P) + 160 - x0) / C) + 1, int((max(p[1] for p in P) + 160 - z0) / C) + 1
    gx, gz = np.meshgrid(x0 + np.arange(W) * C, z0 + np.arange(E) * C); u, v = T.transform(O['lon'] + gx / O['kx'], O['lat'] - gz / O['kz']); q = ndimage.map_coordinates(pic, [(v - tr[5]) / tr[4] - .5, (u - tr[2]) / tr[0] - .5], order=1, mode='nearest')
    L = [shapely.LineString(list(zip(r['pts'][::2], r['pts'][1::2]))) for r in runs]; lines = shapely.union_all(L); pts = shapely.points(gx, gz); away = shapely.distance(lines, pts)
    # bright enough: half way between the wood 60 to 150 m from the runs and the snow in the middle of them
    wood, snow = np.median(q[(away > 60) & (away < 150)]), np.percentile(q[away < 8], 75); m = (q > wood + (snow - wood) * .5) & (away < 110)
    for l in lifts: m |= shapely.distance(shapely.points([l['pts'][:2], l['pts'][-2:]])[:, None, None], pts).min(0) < 26          # both stations of a lift stand on snow
    m = ndimage.binary_opening(m, iterations=1); lab, n = ndimage.label(m); near = away < 12
    for i in range(1, n + 1):
        if (lab == i).sum() * C * C < 1500 or not near[lab == i].any(): m[lab == i] = False          # roofs, car parks and fields that touch no run
    holes, n = ndimage.label(~m)
    for i in range(1, n + 1):
        if (holes == i).sum() * C * C < 500: m[holes == i] = True
    # outlines through the half value of the softened lattice, so that they are not stairs
    from rasterio import features
    from rasterio.transform import from_origin
    k = 3; soft = ndimage.zoom(ndimage.gaussian_filter(m.astype('float32'), .8), k, order=1, grid_mode=True, mode='grid-constant') > .5
    shape = shapely.union_all([shapely.geometry.shape(g) for g, val in features.shapes(soft.astype('uint8'), mask=soft, transform=from_origin(0, 0, 1, -1)) if val])
    shape = shapely.transform(shape, lambda a: np.c_[x0 - C / 2 + a[:, 0] * C / k, z0 - C / 2 + a[:, 1] * C / k]).simplify(2.2).buffer(0)
    # a way of one track through the wood is narrower than the pixels: a run that lies on snow for most of its length gets TRACK m where they show none (ESTIMATE)
    shape = shape.union(shapely.union_all([l.buffer(TRACK / 2) for l in L if l.intersection(shape).length > l.length * BARE])).simplify(1)
    polys = [p for p in (shape.geoms if hasattr(shape, 'geoms') else [shape]) if p.area > 900]; shape = shapely.union_all(polys); shapely.prepare(shape); rings = [r for p in polys for r in [p.exterior, *p.interiors]]
    for r, l in zip(runs, L):
        wide, on, n = [], 0, max(1, round(l.length / STEP_W))
        for i in range(n + 1):
            s = l.length * i / n; p = l.interpolate(s); a, e = l.interpolate(max(0, s - 12)), l.interpolate(min(l.length, s + 12)); d = math.hypot(e.x - a.x, e.y - a.y) or 1; nx, nz = (e.y - a.y) / d, -(e.x - a.x) / d          # to the left, seen downhill
            if not shape.contains(p):
                near_p = shapely.ops.nearest_points(shape, p)[0] if p.distance(shape) < 14 else None
                if near_p is None: wide += [0, 0]; continue
            on += 1
            for sg in (1, -1):
                w = 0
                while w < SIDE and (shape.contains(shapely.Point(p.x + nx * sg * (w + 2), p.y + nz * sg * (w + 2))) or w < 4): w += 2
                wide.append(w)
        r['wide'] = wide
        if on < (n + 1) * BARE: r['bare'] = 1
    # discs that cover the snow: always the largest one that still fits where nothing is covered yet
    dist = ndimage.distance_transform_edt(m) * C; left = dist.copy(); circles = []
    while left.max() > 6:
        j, i = np.unravel_index(left.argmax(), left.shape); r = min(dist[j, i] + 1, 90); cxx, czz = gx[j, i], gz[j, i]; circles.append([round(O['lat'] - czz / O['kz'], 6), round(O['lon'] + cxx / O['kx'], 6), round(float(r)), NOTE]); left[np.hypot(gx - cxx, gz - czz) < r * .93] = 0
    out = dict(src=f"OpenStreetMap contributors (ODbL) through Overture Maps {o['release']}; heights: Mapzen Terrarium tiles; snow: contains modified Copernicus Sentinel data 2024-2026", id=key, name=R['name'],
               note='length: true metres on the map; top and low: metres above the sea from 15 m height tiles (estimate for short runs); snow and wide: outlines of the prepared snow measured on 10 m satellite pictures, good to about 5 m', base=base, mid=mid, reach=reach, runs=runs, lifts=lifts, pylons=[round(p) for p in pylons],
               snow=[[round(v) for p in list(r.coords)[:-1] for v in p] for r in rings])
    os.makedirs(ROOT + '/public/data/ski', exist_ok=True)
    json.dump(out, open(f'{ROOT}/public/data/ski/{key}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, len(runs), 'runs', sum(r['length'] for r in runs), 'm;', [r['name'] or r['length'] for r in runs if r.get('bare')], 'bare;', len(lifts), 'lifts;', len(pylons) // 2, 'pylons;', round(shape.area / 1e4), 'ha snow in', len(rings), 'rings;', len(circles), 'discs;', len(days), 'days;', os.path.getsize(f'{ROOT}/public/data/ski/{key}.json'), 'bytes', f'wood {wood:.2f} snow {snow:.2f}')
    print(f"  ['{key}', {mid[0]}, {mid[1]}, {reach}]  base {base}", flush=True)
    return circles

if __name__ == '__main__':
    # every resort is written each time, so that the circles of all of them stay in the list
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: circles = [c for l in ex.map(main, RESORTS) for c in l]
    f = ROOT + '/public/data/landmark-tree-clear.json'; T = json.load(open(f))
    first = next((i for i, q in enumerate(T['circles']) if q[3].startswith('스키 슬로프')), -1); rest = [q for q in T['circles'] if not q[3].startswith('스키 슬로프')]
    T['circles'] = rest + circles if first < 0 else rest[:first] + circles + rest[first:]          # in their old place, so that other rows do not move
    open(f, 'w').write(json.dumps(T, indent=2, ensure_ascii=False) + '\n'); print(len(circles), 'tree-clear circles')
