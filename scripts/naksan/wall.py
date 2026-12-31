"""한양도성 40, 41, 42구간 (낙산길에서 흥인지문공원까지 1.07 km): 지도 원본(Overture city_wall)에 없는 구간을 새로 짓는다.

The Seoul City Wall between Naksan-gil and Heunginjimun Park. The line is data/naksan/wall.json, stone and shapes are those of gen_citywall.py.
Here the wall holds back the hill: its walkway lies level with the lane inside (scripts/naksan/ground.mjs), so from inside only the parapet stands up.
Run after ground.mjs. Other sections stay as they are.
사용: python(bpy 모듈) scripts/naksan/wall.py
"""
import json, math, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path[:0] = [os.path.join(ROOT, 'scripts/blender'), os.path.join(ROOT, 'scripts/palaces')]
sys.argv[1:] = []
import bpy  # noqa: E402
import gen_citywall as gc  # noqa: E402
import apply_citywall_meta as am  # noqa: E402

# section number: metres of the wall from the north. The gate (암문) keeps 2.2 m open
PARTS = {40: (1.5, None), 41: (None, 640.0), 42: (640.0, 1072.0)}
SINK = 5.06          # the walkway of gen_citywall.py lies 5 m over the points
LINE = """
import { GATES, LENGTH, at, where } from './scripts/naksan/line.mjs'; import { section } from './scripts/naksan/ground.mjs';
const g = where(...GATES[0]).s, out = []; for (let s = 0; s <= LENGTH; s += 4) out.push(s);
console.log(JSON.stringify({ gate: g, rows: [...out, g - 1.1, g + 1.1, 1.5, 640, 1072].sort((a, b) => a - b).map(s => { const p = at(s); return [s, p.x, p.z, section(s).top]; }) }));
"""
WRITE = """
import fs from 'node:fs'; import { parseExact } from './scripts/lib/json-merge.mjs';
const add = JSON.parse(fs.readFileSync(0));
const edit = (file, change) => { const text = fs.readFileSync(file, 'utf8'), data = parseExact(text); change(data);
  fs.writeFileSync(file, JSON.stringify(data, null, text.startsWith('{\\n  ') ? 2 : 0) + (text.endsWith('\\n') ? '\\n' : '')); };
const after = (list, id, of, row) => { const i = list.findIndex(r => of(r) === id); if (i >= 0) list[i] = row; else list.splice(list.findLastIndex(r => of(r).startsWith('hanyang-wall-')) + 1, 0, row); };
const key = (o, id, v) => { const e = Object.entries(o); after(e, id, r => r[0], [id, v]); for (const k of Object.keys(o)) delete o[k]; for (const [k, w] of e) o[k] = w; };
edit('public/data/world-static.json', d => { for (const [id, p] of Object.entries(add)) { after(d.heroLandmarks, id, h => h.id, p.hero); key(d.landmarkDemY, id, p.demY); } });
edit('public/data/landmarks-meta.json', d => { for (const [id, p] of Object.entries(add)) { after(d.meta, id, m => m.id, p.meta); key(d.farShapes, id, p.far); } });
"""


def node(code, data=''):
    return subprocess.run(['node', '--input-type=module', '-e', code], cwd=ROOT, input=data, text=True, capture_output=True, check=True).stdout


def main():
    o = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    j = json.loads(node(LINE)); gate = j['gate']
    span = {40: (1.5, gate - 1.1), 41: (gate + 1.1, 640), 42: (640, 1072)}
    heroes, dem, far, add = [], {}, {}, {}
    os.makedirs(gc.BUILD, exist_ok=True)
    for n, (a, b) in span.items():
        pid = f'hanyang-wall-{n}'
        rows = [r for r in j['rows'] if a - 1e-6 <= r[0] <= b + 1e-6]
        cx, cz = sum(r[1] for r in rows) / len(rows), sum(r[2] for r in rows) / len(rows)
        mid = min(rows, key=lambda r: math.hypot(r[1] - cx, r[2] - cz))
        lat, lon = round(o['lat'] - cz / o['kz'], 6), round(o['lon'] + cx / o['kx'], 6)
        cx, cz = (lon - o['lon']) * o['kx'], (o['lat'] - lat) * o['kz']
        y0 = round(mid[3], 2)
        pts = gc.gp.simplify3([(round(r[1] - cx, 2), round(r[2] - cz, 2), round(r[3] - SINK - y0, 2)) for r in rows], .12)
        # out = which side of the line looks out of the city: +1 is the right hand of the direction (x east, z south)
        d = {'id': pid, 'out': -1, 'pts': pts, 'limit': int(sum(math.dist(p[:2], q[:2]) for p, q in zip(pts, pts[1:])) * 62)}
        json.dump(d, open(os.path.join(gc.BUILD, pid + '.json'), 'w'))
        _, coll, boxes, top = gc.wall(d)
        far[pid] = [['b', round(x, 1), round(y, 2), round(z, 1), round(w, 1), round(t, 2), round(dd, 1), round(ry, 4), am.far_stone(round(t, 2))] for _, x, y, z, w, t, dd, ry in boxes]
        dem[pid] = y0
        r = max(math.hypot(p[0], p[1]) for p in pts)
        side = lambda s: [[round(o['lat'] - (cz + p[1] + nz * s) / o['kz'], 7), round(o['lon'] + (cx + p[0] + nx * s) / o['kx'], 7)] for p, nx, nz in norm(pts)]
        hero = {'id': pid, 'name': f'한양도성 성곽 {n}구간', 'gu': '종로구', 'lat': lat, 'lon': lon, 'h': round(max(6, top), 1), 'exclusionRadius': round(r + 3), 'exclusionPoly': side(1.7) + side(-1.7)[::-1]}
        heroes.append(hero)
        add[pid] = {'hero': hero, 'demY': y0, 'meta': {'id': pid, 'r': round(r), 'far': True, 'near': round(500 + r), 'approxDims': True, 'glb': f'models/heroes/{pid}.glb', 'ry': 0, 'coll': coll}}
    am.seat_crest(heroes, dem, far)
    for pid in add: add[pid]['far'] = far[pid]
    node(WRITE, json.dumps(add))
    os.environ['RELINE'] = '1'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for pid in add: gc.run_hanyang(pid)


def norm(pts):
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        l = math.dist(a[:2], b[:2]); yield p, -(b[1] - a[1]) / l, (b[0] - a[0]) / l


main()
