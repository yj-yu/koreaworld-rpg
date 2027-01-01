# The marked courses of the national park mountains -> public/data/nature/mountain-courses.json, drawn by public/nature/mountain-courses.js (posts, summit
#   marks, boards at the start) and public/nature/hill-walks.js (the mapped stairs, as stairs with rails; each line starts with 1 for steel, 0 for timber).
#   Input: the ways, peaks and guide posts of OpenStreetMap as Overture Maps publishes them (ODbL), read straight from its public files.
#   A course is the shortest way through the mapped foot ways from its start over the named points to its end; ways mapped as closed
#   (비법정탐방로) are left out. Lengths are measured on the map (flat, true metres), so they are some percent under the walked distance on the park's boards.
#   Posts: the mapped guide posts within 15 m of a course keep their place and their number (설악 01-19); where none is mapped for 600 m one is
#   added every 500 m as the parks set them (ESTIMATED place, no number).
# Run: pip install pyarrow shapely requests; python3 scripts/nature/mountain-courses.py   (raw/osm/courses-<park>.pkl keeps the download)
import io, re, os, sys, json, math, heapq, pickle, collections
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
O = json.load(open(ROOT + '/public/chunks/manifest.json'))['origin']
XZ = lambda p: ((p[0] - O['lon']) * O['kx'], -(p[1] - O['lat']) * O['kz'])
PARKS = {
    'seorak': dict(name='설악산국립공원', box=(128.38, 128.56, 38.08, 38.23), courses=[
        ('ulsanbawi', '울산바위', '소공원', [(128.4905, 38.1722), (128.47454, 38.19426)]),
        ('osaek', '대청봉', '오색', [(128.44876, 38.08481), (128.46531, 38.11917)]),
        ('cheonbuldong', '대청봉', '소공원', [(128.4905, 38.1722), (128.46691, 38.16363), (128.46441, 38.13452), (128.45667, 38.1249), (128.46531, 38.11917)]),
        ('hangyeryeong', '대청봉', '한계령', [(128.40605, 38.09793), (128.45168, 38.11675), (128.46531, 38.11917)])],
        summits=[('대청봉', 1708, 128.46531, 38.11917, 'stone'), ('울산바위', 873, 128.47454, 38.19426, 'deck')]),
    'halla': dict(name='한라산국립공원', box=(126.48, 126.66, 33.32, 33.44), courses=[
        ('seongpanak', '백록담', '성판악', [(126.6200, 33.3848), (126.53568, 33.36094)]),
        ('gwaneumsa', '백록담', '관음사', [(126.5503, 33.4215), (126.52653, 33.37381), (126.53568, 33.36094)]),
        ('yeongsil', '윗세오름', '영실', [(126.4958, 33.3497), (126.5180, 33.3617)]),
        ('eorimok', '윗세오름', '어리목', [(126.4955, 33.3925), (126.5180, 33.3617)])],
        summits=[('백록담', 1947, 126.53568, 33.36094, 'stone'), ('윗세오름', 1700, 126.5180, 33.3617, 'stone')]),
    'jiri': dict(name='지리산국립공원', box=(127.48, 127.80, 35.26, 35.42), courses=[
        ('jungsanri', '천왕봉', '중산리', [(127.74927, 35.30409), (127.73059, 35.33695)]),
        ('baengmudong', '천왕봉', '백무동', [(127.67961, 35.35856), (127.72105, 35.33543), (127.73059, 35.33695)]),
        ('nogodan', '노고단', '성삼재', [(127.51077, 35.30631), (127.53213, 35.29371)])],
        summits=[('천왕봉', 1915, 127.73059, 35.33695, 'stone'), ('노고단', 1507, 127.53213, 35.29371, 'stone')]),
    'deogyu': dict(name='덕유산국립공원', box=(127.70, 127.80, 35.82, 35.91), courses=[
        ('gucheondong', '향적봉', '구천동', [(127.7765, 35.8954), (127.74652, 35.86001)])],
        summits=[('향적봉', 1614, 127.74652, 35.86001, 'stone')]),
    'sobaek': dict(name='소백산국립공원', box=(128.40, 128.56, 36.90, 37.02), courses=[
        ('cheondong', '비로봉', '천동', [(128.42756, 36.95997), (128.4849, 36.95749)]),
        ('eouigok', '비로봉', '어의곡', [(128.45944, 36.98472), (128.4849, 36.95749)]),
        ('huibang', '연화봉', '희방', [(128.45932, 36.90973), (128.46071, 36.93424)])],
        summits=[('비로봉', 1439, 128.4849, 36.95749, 'stone'), ('연화봉', 1383, 128.46071, 36.93424, 'stone')]),
    'odae': dict(name='오대산국립공원', box=(128.52, 128.60, 37.77, 37.82), courses=[
        ('sangwonsa', '비로봉', '상원사', [(128.56709, 37.78744), (128.54265, 37.79375)])],
        summits=[('비로봉', 1563, 128.54265, 37.79375, 'stone')]),
    'taebaek': dict(name='태백산국립공원', box=(128.89, 128.96, 37.08, 37.14), courses=[
        ('yuilsa', '장군봉', '유일사', [(128.9081, 37.12033), (128.91615, 37.09856)]),
        ('danggol', '천제단', '당골', [(128.95116, 37.11959), (128.91655, 37.09639)])],
        summits=[('장군봉', 1567, 128.91615, 37.09856, 'stone'), ('천제단', 1561, 128.91655, 37.09639, 'stone')]),
    'wolchul': dict(name='월출산국립공원', box=(126.64, 126.74, 34.73, 34.80), courses=[
        ('cheonhwangsa', '천황봉', '천황사', [(126.72154, 34.7769), (126.70404, 34.76662)])],
        summits=[('천황봉', 809, 126.70404, 34.76662, 'stone')]),
}
# stairs of steel grating: the upper flights of Ulsanbawi, on bare rock (from this share of the course on; ESTIMATED from photographs)
STEEL = {'ulsanbawi': .85}
WALK = {'path', 'footway', 'steps', 'pedestrian', 'track', 'service', 'residential', 'unclassified', 'living_street', 'tertiary', 'cycleway', 'bridleway'}

def fetch(box):
    import requests, pyarrow.parquet as pq
    from concurrent.futures import ThreadPoolExecutor
    S = requests.Session(); ca = os.path.expanduser('~/.ccr/ca-bundle.crt'); S.verify = ca if os.path.exists(ca) else True
    B = 'https://overturemaps-us-west-2.s3.amazonaws.com/'; x0, x1, y0, y1 = box
    rel = sorted(re.findall(r'<Prefix>release/([^<]+)/</Prefix>', S.get(B + '?list-type=2&prefix=release/&delimiter=/').text))[-1]
    class F(io.RawIOBase):
        def __init__(s, k, n): s.u = B + k; s.n = n; s.p = 0
        def readable(s): return True
        def seekable(s): return True
        def tell(s): return s.p
        def seek(s, o, w=0): s.p = o if w == 0 else s.p + o if w == 1 else s.n + o; return s.p
        def read(s, n=-1):
            if n < 0: n = s.n - s.p
            if n == 0: return b''
            d = S.get(s.u, headers={'Range': f'bytes={s.p}-{s.p + n - 1}'}, timeout=120).content; s.p += len(d); return d
        def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)
    def run(th, ty):
        K = re.findall(r'<Key>([^<]+)</Key><.*?<Size>(\d+)<', S.get(B + f'?list-type=2&prefix=release/{rel}/theme={th}/type={ty}/').text)
        def one(a):
            f = pq.ParquetFile(F(a[0], int(a[1]))); m = f.metadata; sc = [m.row_group(0).column(i).path_in_schema for i in range(m.num_columns)]
            ix = {c: sc.index('bbox.' + c) for c in ('xmin', 'xmax', 'ymin', 'ymax')}; o = []
            for g in range(m.num_row_groups):
                st = {c: m.row_group(g).column(i).statistics for c, i in ix.items()}
                if st['xmin'].min > x1 or st['xmax'].max < x0 or st['ymin'].min > y1 or st['ymax'].max < y0: continue
                for q in f.read_row_group(g, columns=[c for c in ('class', 'subtype', 'names', 'geometry', 'bbox') if c in sc or any(s.startswith(c + '.') for s in sc)]).to_pylist():
                    b = q['bbox']
                    if b['xmin'] < x1 and b['xmax'] > x0 and b['ymin'] < y1 and b['ymax'] > y0: o.append(q)
            return o
        with ThreadPoolExecutor(12) as ex: return [q for o in ex.map(one, K) for q in o]
    return {'release': rel, 'segment': run('transportation', 'segment'), 'infrastructure': run('base', 'infrastructure')}

def park(key, P):
    import shapely
    f = f'{ROOT}/raw/osm/courses-{key}.pkl'
    if not os.path.exists(f): os.makedirs(os.path.dirname(f), exist_ok=True); pickle.dump(fetch(P['box']), open(f, 'wb'))
    o = pickle.load(open(f, 'rb')); nm = lambda q: (q.get('names') or {}).get('primary') or ''
    k = lambda p: (round(p[0], 6), round(p[1], 6)); ky = math.cos(math.radians(P['box'][2])); D = lambda a, b: math.hypot((a[0] - b[0]) * ky, a[1] - b[1]) * 111320
    G = collections.defaultdict(list)
    for q in o['segment']:
        if q['subtype'] != 'road' or q['class'] not in WALK or '비법정' in nm(q): continue
        g = shapely.from_wkb(q['geometry'])
        for L in (g.geoms if hasattr(g, 'geoms') else [g]):
            V = [k(p) for p in L.coords]
            for a, b in zip(V, V[1:]):
                d = D(a, b) * (1 if q['class'] in ('path', 'footway', 'steps') else 1.3); G[a].append((b, d, q['class'])); G[b].append((a, d, q['class']))
    N = list(G); snap = lambda p: min(N, key=lambda n: D(n, p))
    def way(a, b):
        dist = {a: 0}; prev = {}; h = [(0, a)]
        while h:
            d, u = heapq.heappop(h)
            if u == b: break
            if d > dist[u]: continue
            for v, w, c in G[u]:
                if d + w < dist.get(v, 1e18): dist[v] = d + w; prev[v] = (u, c); heapq.heappush(h, (d + w, v))
        V = [(b, None)]
        while V[-1][0] != a: u, c = prev[V[-1][0]]; V[-1] = (V[-1][0], c); V.append((u, None))
        return V[::-1]
    courses = []
    for id, end, start, W in P['courses']:
        S = [snap(p) for p in W]; line = []
        for a, b in zip(S, S[1:]): r = way(a, b); line += r if not line else r[1:]
        pts = [XZ(p) for p, _ in line]; s = [0]
        for a, b in zip(pts, pts[1:]): s.append(s[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        m = [0]  # true metres: the game's map is stretched east to west away from Seoul's latitude
        for (a, _), (b, _) in zip(line, line[1:]): m.append(m[-1] + D(a, b))
        courses.append(dict(id=id, park=P['name'], end=end, start=start, pts=pts, s=s, m=m, cls=[c for _, c in line]))
    return o, courses

def at(c, s):
    S = c['s']; i = max(1, min(len(S) - 1, next((i for i, v in enumerate(S) if v >= s), len(S) - 1))); a, b = c['pts'][i - 1], c['pts'][i]; t = (s - S[i - 1]) / ((S[i] - S[i - 1]) or 1); l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
def true(c, s):
    S = c['s']; i = max(1, min(len(S) - 1, next((i for i, v in enumerate(S) if v >= s), len(S) - 1))); return c['m'][i - 1] + (c['m'][i] - c['m'][i - 1]) * (s - S[i - 1]) / ((S[i] - S[i - 1]) or 1)
def near(c, p):
    best = (1e9, 0)
    for i in range(1, len(c['pts'])):
        a, b = c['pts'][i - 1], c['pts'][i]; dx, dz = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / ((dx * dx + dz * dz) or 1))); d = math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1])
        if d < best[0]: best = (d, c['s'][i - 1] + t * (c['s'][i] - c['s'][i - 1]))
    return best

out = dict(source='OpenStreetMap contributors through Overture Maps (ODbL)', note='scripts/nature/mountain-courses.py. Metres of the game, lines in decimetres as steps from their first point. Posts without a number and all shapes are estimates.', courses=[], stairs=[], posts=[], summits=[], heads=[])
r1 = lambda v: round(v * 10) / 10
for key, P in PARKS.items():
    import shapely
    o, courses = park(key, P); base = len(out['courses']); posts = []
    def boards(p):
        B = []
        for c in courses:
            d, s = near(c, p)
            if d > 15: continue
            _, t = at(c, s)
            if c['s'][-1] - s > 150 and not any(b[0] == c['end'] for b in B): B.append([c['end'], round((c['m'][-1] - true(c, s)) / 100), round(t[0] * 100), round(t[1] * 100)])
            if s > 150 and not any(b[0] == c['start'] for b in B): B.append([c['start'], round(true(c, s) / 100), round(-t[0] * 100), round(-t[1] * 100)])
        return B
    for q in o['infrastructure']:
        if q.get('class') != 'information': continue
        g = shapely.from_wkb(q['geometry'])
        if g.geom_type != 'Point': continue
        p = XZ((g.x, g.y)); n = (q.get('names') or {}).get('primary') or ''; n = re.sub(r'\s*\(.*', '', n); n = n if re.match(r'^[가-힣]{0,3} ?\d+-\d+$', n) else ''
        B = boards(p)
        if B and not any(math.hypot(p[0] - x[0], p[1] - x[1]) < 150 for x in posts): posts.append([r1(p[0]), r1(p[1]), n, B])
    for c in courses:
        s = last = 0
        while s < c['s'][-1] - 150:
            p, _ = at(c, s)
            if any(math.hypot(p[0] - x[0], p[1] - x[1]) < 60 for x in posts): last = s
            elif s - last >= 500: posts.append([r1(p[0]), r1(p[1]), '', boards(p)]); last = s
            s += 20
    out['posts'] += posts
    for ci, c in enumerate(courses):
        I = [(round(x * 10), round(z * 10)) for x, z in c['pts']]
        out['courses'].append(dict(id=c['id'], park=c['park'], start=c['start'], end=c['end'], len=round(c['m'][-1]), line=[v for i, p in enumerate(I) for v in (p if not i else (p[0] - I[i - 1][0], p[1] - I[i - 1][1]))]))
        i = 1
        while i < len(I):
            if c['cls'][i] != 'steps': i += 1; continue
            j = i
            while j < len(I) and c['cls'][j] == 'steps': j += 1
            run = I[i - 1:j]; key2 = (run[0], run[-1])
            if c['s'][j - 1] - c['s'][i - 1] >= 4 and not any(k2 in (key2, key2[::-1]) for k2 in out.setdefault('_seen', [])): out['_seen'].append(key2); out['stairs'].append([int(c['id'] in STEEL and c['s'][i] > STEEL[c['id']] * c['s'][-1])] + [v for n, p in enumerate(run) for v in (p if not n else (p[0] - run[n - 1][0], p[1] - run[n - 1][1]))])
            i = j
        # the board stands where the foot way begins: car parks and the park's roads come first
        first = lambda K: next((c['s'][i - 1] for i in range(1, len(I)) if c['cls'][i] in K and all(k in K for k in c['cls'][i:i + 6])), None)
        s0 = first(('path', 'steps'))  # a foot way can be the pavement of the park road; but some courses are mapped as foot ways nearly to the top
        if s0 is None or s0 > .25 * c['s'][-1]: s0 = first(('path', 'footway', 'steps')) or 0
        if s0 > .25 * c['s'][-1]: s0 = 0  # a track all the way up (Nogodan)
        if any(base + ci in h[4] for h in out["heads"]): continue  # named on the board of the course it shares its start with
        p, t = at(c, s0 + 8)
        if not any(math.hypot(p[0] - h[0], p[1] - h[1]) < 60 for h in out['heads']): out['heads'].append([r1(p[0]), r1(p[1]), round(t[0] * 100), round(t[1] * 100), [base + k for k, d in enumerate(courses) if math.hypot(d['pts'][0][0] - c['pts'][0][0], d['pts'][0][1] - c['pts'][0][1]) < 30]])
    for name, h, lon, lat, kind in P['summits']:  # the mark stands where the course ends: the mapped peak can lie off the path
        p = XZ((lon, lat)); c = min((c for c in courses if c['end'] == name), key=lambda c: near(c, p)[0]); p = c['pts'][-1]; _, t = at(c, c['s'][-1] - 3); out['summits'].append([r1(p[0]), r1(p[1]), name, h, kind, round(t[0] * 100), round(t[1] * 100)])
    print(key, [(c['id'], round(c['s'][-1])) for c in courses], 'posts', len(posts), sum(1 for p in posts if p[2]))
out.pop('_seen', None)
json.dump(out, open(ROOT + '/public/data/nature/mountain-courses.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('stairs', len(out['stairs']), 'bytes', os.path.getsize(ROOT + '/public/data/nature/mountain-courses.json'))
