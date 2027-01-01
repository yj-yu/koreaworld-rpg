# Which loose road ends of the game are junctions in the real map -> data/roads/road-end-links.json (used by close-road-gaps.mjs).
# A game road end is matched to the drivable Overture segment beside it that runs the same way. Its next connector ahead tells the
# truth: shared with another drivable segment = the street goes on (kept, with the place of the junction), shared only with
# footways or with nothing = a real dead end for cars (counted, not written).
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: node scripts/close-road-gaps.mjs --ends=/tmp/ends.json && python3 scripts/fetch-overture-road-end-links.py /tmp/ends.json [release]
import json, sys, math, collections
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[2] if len(sys.argv) > 2 else '2026-12-16.0'
W, S, E, N = 126.755, 37.405, 127.235, 37.71
NEAR, ALONG, AHEAD = 6, .8, 25  # m beside the end, cosine of the angle between both, m to the junction
FOOT = {'footway', 'steps', 'path', 'pedestrian', 'cycleway', 'bridleway'}
src = json.load(open(sys.argv[1])); O = src['origin']
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=pafs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet')
segs, cells, at_conn = [], collections.defaultdict(list), collections.defaultdict(list)
for r in seg.to_table(filter=bb & (ds.field('subtype') == 'road'), columns=['class', 'geometry', 'connectors']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString': continue
    k, foot = len(segs), r['class'] in FOOT
    p = [((x - O['lon']) * O['kx'], (O['lat'] - y) * O['kz']) for x, y in g.coords]
    conn = sorted((c['at'], c['connector_id']) for c in r['connectors'] or [])
    for _, c in conn: at_conn[c].append((k, foot))
    segs.append((p, conn))
    if foot: continue
    for i in range(1, len(p)):
        (ax, az), (bx, bz) = p[i - 1], p[i]
        for u in range(int(min(ax, bx) // 20), int(max(ax, bx) // 20) + 1):
            for v in range(int(min(az, bz) // 20), int(max(az, bz) // 20) + 1): cells[u, v].append((k, i))

def spot(p, at):  # point at a share of the length
    L = [math.dist(p[i - 1], p[i]) for i in range(1, len(p))]; want = at * sum(L)
    for i, l in enumerate(L):
        if want <= l or i == len(L) - 1:
            t = min(1, want / (l or 1)); return p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t
        want -= l

links, count = [], collections.Counter()
for x, z, dx, dz, gap, c, w in src['ends']:
    best = None
    for u in (-1, 0, 1):
        for v in (-1, 0, 1):
            for k, i in cells.get((int(x // 20) + u, int(z // 20) + v), ()):
                (ax, az), (bx, bz) = segs[k][0][i - 1], segs[k][0][i]; ex, ez = bx - ax, bz - az; l = math.hypot(ex, ez) or 1
                t = max(0, min(1, ((x - ax) * ex + (z - az) * ez) / l / l)); d = math.hypot(ax + ex * t - x, az + ez * t - z); co = (ex * dx + ez * dz) / l
                if d < NEAR and abs(co) > ALONG and (best is None or d < best[0]): best = (d, k, co)
    if not best: count['no such road'] += 1; continue
    _, k, co = best; p, conn = segs[k]; got = None; foot = False
    for at, cid in (conn if co > 0 else conn[::-1]):
        q = spot(p, at); f = (q[0] - x) * dx + (q[1] - z) * dz
        if f < -NEAR / 2 or math.dist(q, (x, z)) > AHEAD: continue
        others = [ft for j, ft in at_conn[cid] if j != k]
        if False in others and (f > .5 or gap < 3): got = q; break
        foot = foot or True in others
    if got: links.append([round(x, 1), round(z, 1), round(got[0], 1), round(got[1], 1)]); count['junction'] += 1
    else: count['pavement only' if foot else 'dead end'] += 1
links.sort()
with open('data/roads/road-end-links.json', 'w') as f:
    f.write(json.dumps({'source': f'Overture Maps {REL}, OpenStreetMap contributors (ODbL)', 'about': 'Loose road ends of the game that are junctions in the real map: [end x, end z, junction x, junction z] in world metres'})[:-1] + ', "links": [\n' + ',\n'.join(json.dumps(l) for l in links) + '\n]}\n')
print(dict(count))
