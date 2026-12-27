# The ski runs and lifts of a resort -> public/data/ski/<id>.json, read by public/visit/east/ski/index.js when the player comes near.
#   Input: the downhill runs, lifts and lift pylons of OpenStreetMap as Overture Maps publishes them (ODbL), read straight from its public
#   files with the reader of scripts/nature/mountain-courses.py, and the heights of the Terrarium tiles (Mapzen, the same that the game streams).
#   A run is written from its upper end to its lower end, a lift from its lower station to its upper one. Lengths are true metres on the
#   map (flat), heights are those of the tiles (about 15 m a pixel at zoom 13): the drop and the mean grade of a short run are ESTIMATES.
#   Width, difficulty and opening state of a run are not in the data and are not written here.
#   It also replaces the circles named NOTE in public/data/landmark-tree-clear.json: no forest trees on a run. The runs are mapped as
#   lines, so the cleared width (2 x CLEAR metres) is an ESTIMATE.
# Run: pip install pyarrow shapely requests pillow; python3 scripts/ski/resort.py   (raw/osm/ski-<id>.pkl keeps the download)
import io, os, re, sys, json, math, pickle
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
O = json.load(open(ROOT + '/public/chunks/manifest.json'))['origin']
NOTE = '스키 슬로프 (OSM 선, 폭 추정)'
CLEAR, STEP = 24, 34                                  # radius of a circle and metres between two along a run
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

def main(key):
    import shapely
    R = RESORTS[key]; f = f'{ROOT}/raw/osm/ski-{key}.pkl'
    if not os.path.exists(f): os.makedirs(os.path.dirname(f), exist_ok=True); pickle.dump(fetch(R['box']), open(f, 'wb'))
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
    runs, lifts, pylons, circles = [], [], [], []
    for q in o['land_use']:
        if q['subtype'] != 'winter_sports' or q['class'] != 'downhill': continue
        g = line(q)
        if not g: continue
        c, length, top, low = row(g, False)
        if length < 60: continue                      # joins of a few metres between two runs
        runs.append(dict(name=nm(q), length=length, top=top, low=low, pts=[v for p in c for v in XZ(p)]))
        L = shapely.LineString(c); n = max(1, round(length / STEP))
        for i in range(n + 1):
            p = L.interpolate(i / n, normalized=True); circles.append([round(p.y, 6), round(p.x, 6), CLEAR, NOTE])
    wires, ends = [], []
    for q in o['infrastructure']:
        if q['subtype'] != 'aerialway' or q['class'] not in ('chair_lift', 'gondola'): continue
        g = line(q)
        if not g: continue
        c, length, low, top = row(g, True); wires.append(g)
        lifts.append(dict(name=nm(q), kind=q['class'], length=length, low=low, top=top, pts=[v for p in c for v in XZ(p)])); ends.append((low, c[0]))
    for q in o['infrastructure']:
        if q['subtype'] == 'aerialway' and q['class'] == 'pylon':
            g = shapely.from_wkb(q['geometry'])
            if g.geom_type == 'Point' and any(w.distance(g) < .00008 for w in wires): pylons += XZ(g.coords[0])
    runs.sort(key=lambda r: (-r['length'], r['pts'][0])); lifts.sort(key=lambda r: (-r['length'], r['pts'][0]))
    # where the module stands and how far it reaches: all runs and lifts, seen from their middle
    P = [(r['pts'][i], r['pts'][i + 1]) for r in runs + lifts for i in range(0, len(r['pts']), 2)]; cx, cz = (min(p[0] for p in P) + max(p[0] for p in P)) / 2, (min(p[1] for p in P) + max(p[1] for p in P)) / 2
    reach = math.ceil((max(math.hypot(p[0] - cx, p[1] - cz) for p in P) + 700) / 100) * 100; mid = [round(O['lat'] - cz / O['kz'], 5), round(O['lon'] + cx / O['kx'], 5)]
    b = min(ends)[1]; base = list(R['base']) if R.get('base') else [round(b[1], 5), round(b[0], 5)]
    out = dict(src=f"OpenStreetMap contributors (ODbL) through Overture Maps {o['release']}; heights: Mapzen Terrarium tiles", id=key, name=R['name'],
               note='length: true metres on the map; top and low: metres above the sea from 15 m height tiles (estimate for short runs)', base=base, mid=mid, reach=reach, runs=runs, lifts=lifts, pylons=pylons)
    os.makedirs(ROOT + '/public/data/ski', exist_ok=True)
    json.dump(out, open(f'{ROOT}/public/data/ski/{key}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(key, len(runs), 'runs', sum(r['length'] for r in runs), 'm;', len(lifts), 'lifts;', len(pylons) // 2, 'pylons;', os.path.getsize(f'{ROOT}/public/data/ski/{key}.json'), 'bytes')
    print(f"  ['ski-{key}', {mid[0]}, {mid[1]}, {reach}, ...]  base {base}")
    return circles
    for r in runs + lifts: print(' ', r.get('kind', 'run'), r['name'] or '-', r['length'], 'm', r['top'], r['low'])

if __name__ == '__main__':
    # every resort is written each time, so that the circles of all of them stay in the list
    circles = [c for k in RESORTS for c in main(k)]; f = ROOT + '/public/data/landmark-tree-clear.json'; T = json.load(open(f))
    first = next((i for i, q in enumerate(T['circles']) if q[3] == NOTE), -1); rest = [q for q in T['circles'] if q[3] != NOTE]
    T['circles'] = rest + circles if first < 0 else rest[:first] + circles + rest[first:]          # in their old place, so that other rows do not move
    open(f, 'w').write(json.dumps(T, indent=2, ensure_ascii=False) + '\n'); print(len(circles), 'tree-clear circles')
