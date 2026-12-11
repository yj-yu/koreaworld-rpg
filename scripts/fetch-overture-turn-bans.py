# Overture Maps transportation/segment prohibited_transitions (OSM turn restrictions: no_left_turn, no_u_turn, only_straight_on ...)
# for Seoul -> public/data/turn-bans.json {src, s: [[x, z, in_dx, in_dz, out_dx, out_dz], ...]} in game coordinates (manifest origin).
# A row bans going from a road arriving at junction point (x, z) heading (in) onto the road leaving it heading (out).
# Only plain one-step rules for all motor vehicles (no time, mode or vehicle conditions) are kept.
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-turn-bans.py [release]
import json, sys, math
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.41, 127.19, 37.72
O = json.load(open('public/chunks/manifest.json'))['origin']
px = lambda lon, lat: ((lon - O['lon']) * O['kx'], -(lat - O['lat']) * O['kz'])
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
tb = seg.to_table(filter=bb & (ds.field('subtype') == 'road'), columns=['id', 'geometry', 'connectors', 'prohibited_transitions'])
G, C = {}, {}
for i, g, cn in zip(tb.column('id').to_pylist(), tb.column('geometry').to_pylist(), tb.column('connectors').to_pylist()):
    G[i] = g; C[i] = {c['connector_id']: c['at'] for c in (cn or [])}
pts = lambda i: [px(x, y) for x, y in wkb.loads(G[i]).coords]

def at_point(P, f):
    L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + math.dist(a, b))
    t = f * L[-1]
    for k in range(1, len(P)):
        if L[k] >= t or k == len(P) - 1:
            u = (t - L[k - 1]) / ((L[k] - L[k - 1]) or 1)
            a, b = P[k - 1], P[k]; d = math.dist(a, b) or 1
            return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), ((b[0] - a[0]) / d, (b[1] - a[1]) / d)

out, skipped = [], 0
for sid, rules in zip(tb.column('id').to_pylist(), tb.column('prohibited_transitions').to_pylist()):
    for r in rules or []:
        w = r.get('when') or {}
        if len(r['sequence']) != 1 or r.get('between') or any(w.get(k) for k in ('during', 'using', 'recognized', 'mode', 'vehicle')):
            skipped += 1; continue
        st = r['sequence'][0]; cid, bid = st['connector_id'], st['segment_id']
        if bid not in G or cid not in C.get(sid, {}) or cid not in C.get(bid, {}):
            skipped += 1; continue
        (cx, cz), da = at_point(pts(sid), C[sid][cid])
        # Arrival direction: a connector at the segment end means the car came forward along it, at the start means backward.
        # Mid-segment connectors use the rule heading, or both directions when it has none.
        fa, fb = C[sid][cid], C[bid][cid]
        ha = 'forward' if fa > .98 else 'backward' if fa < .02 else w.get('heading')
        hb = 'forward' if fb < .02 else 'backward' if fb > .98 else r.get('final_heading')
        _, db = at_point(pts(bid), fb)
        for sa in ([1] if ha == 'forward' else [-1] if ha == 'backward' else [1, -1]):
          for sb in ([1] if hb == 'forward' else [-1] if hb == 'backward' else [1, -1]):
            out.append([round(cx, 1), round(cz, 1), round(sa * da[0], 3), round(sa * da[1], 3), round(sb * db[0], 3), round(sb * db[1], 3)])
        continue
        out.append([round(cx, 1), round(cz, 1), round(da[0], 3), round(da[1], 3), round(db[0], 3), round(db[1], 3)])
out.sort()
json.dump({'src': f'OpenStreetMap turn restrictions via Overture Maps {REL} prohibited_transitions (ODbL)', 's': out}, open('public/data/turn-bans.json', 'w'), separators=(',', ':'))
print(len(out), 'turn bans,', skipped, 'conditional or multi-step rules skipped')
