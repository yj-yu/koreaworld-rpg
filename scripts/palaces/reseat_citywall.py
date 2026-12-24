"""한양도성 구간을 지금 지형에 다시 앉힌다: 선(x, z)은 GLB의 wallPath 그대로, 땅 높이만 새로 읽어 GLB, 충돌, 원거리 모양, landmarkDemY를 고친다.

Seat sections of the Seoul City Wall on the present ground. The line stays, only the heights are read again.
다른 구간과 다른 랜드마크는 건드리지 않는다. 지형을 고친 뒤(restore-hills.mjs 등) 그 위의 구간만 적는다.
사용: python(bpy 모듈) scripts/palaces/reseat_citywall.py hanyang-wall-31 hanyang-wall-34
"""
import json, math, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path[:0] = [os.path.join(ROOT, 'scripts/blender'), os.path.dirname(__file__)]
IDS, sys.argv[1:] = sys.argv[1:], []
import bpy  # noqa: E402
import gen_citywall as gc  # noqa: E402
import apply_citywall_meta as am  # noqa: E402

STEP = 5.0
# 값 넷만 갈아 끼운다. 다른 랜드마크 숫자의 자릿수와 -0은 그대로 둔다.
WRITE = """
import fs from 'node:fs';
import { parseExact } from './scripts/lib/json-merge.mjs';
const patch = JSON.parse(fs.readFileSync(0));
const edit = (file, change) => { const text = fs.readFileSync(file, 'utf8'), data = parseExact(text); change(data);
  fs.writeFileSync(file, JSON.stringify(data, null, text.startsWith('{\\n  ') ? 2 : 0) + (text.endsWith('\\n') ? '\\n' : '')); };
edit('public/data/world-static.json', d => { for (const [id, p] of Object.entries(patch)) { d.landmarkDemY[id] = p.demY; d.heroLandmarks.find(h => h.id === id).h = p.h; } });
edit('public/data/landmarks-meta.json', d => { for (const [id, p] of Object.entries(patch)) { d.meta.find(m => m.id === id).coll = p.coll; d.farShapes[id] = p.far; } });
"""


def node(code, data):
    return subprocess.run(['node', '--input-type=module', '-e', code], cwd=ROOT, input=json.dumps(data), text=True, capture_output=True, check=True).stdout


def main():
    ws = json.load(open(am.WS_PATH))
    o = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
    heroes = [next(h for h in ws['heroLandmarks'] if h['id'] == i) for i in IDS]
    os.makedirs(gc.BUILD, exist_ok=True)
    dem, far, patch = {}, {}, {}
    for h in heroes:
        pid = h['id']
        old = gc.load_hanyang(pid)
        cx, cz = (h['lon'] - o['lon']) * o['kx'], (o['lat'] - h['lat']) * o['kz']
        line = []
        for (x0, z0, _), (x1, z1, _) in zip(old['pts'], old['pts'][1:]):
            n = max(1, math.ceil(math.hypot(x1 - x0, z1 - z0) / STEP))
            line += [(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n) for k in range(n)]
        line.append(tuple(old['pts'][-1][:2]))
        ground = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], text=True, capture_output=True, check=True,
                                           input=json.dumps([[cx + x, cz + z] for x, z in line] + [[cx, cz]])).stdout)
        y0 = round(ground.pop(), 2)
        pts = [[round(x, 2), round(z, 2), round(g - y0, 2)] for (x, z), g in zip(line, ground)]
        d = {**old, 'pts': gc.gp.simplify3([tuple(p) for p in pts], .3)}
        json.dump(d, open(os.path.join(gc.BUILD, pid + '.json'), 'w'))
        _, coll, boxes, top = gc.wall({**d, 'pts': d['pts']})
        dem[pid] = y0
        far[pid] = [['b', round(x, 1), round(y, 2), round(z, 1), round(w, 1), round(t, 2), round(dd, 1), round(ry, 4), am.far_stone(round(t, 2))] for _, x, y, z, w, t, dd, ry in boxes]
        patch[pid] = {'demY': y0, 'h': round(max(6, top), 1), 'coll': coll}
    am.seat_crest(heroes, dem, far)
    for pid in IDS: patch[pid]['far'] = far[pid]
    node(WRITE, patch)
    os.environ['RELINE'] = '1'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for pid in IDS: gc.run_hanyang(pid)


main()
