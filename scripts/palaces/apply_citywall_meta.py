"""한양도성 성곽 구간 메타 반영: build/citywall/<id>.json, <id>.meta.json → world-static.json, landmarks-meta.json.

- heroLandmarks: hanyang-wall-<n> (exclusionPoly = 성벽 폭 버퍼, audit-conflicts --fix가 성벽 위 일반 청크 건물을 지운다)
- meta: glb, 충돌(곧은 구간 띠), 근거리 반경 = 구간 반경 + 500 m, approxDims (높이 5 m, 폭 2.4 m 추정)
- farShapes: 구간별 성벽 상자 (원거리 실루엣)
사용: python3 scripts/palaces/apply_citywall_meta.py
"""
import json, os, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
import sys
sys.path.insert(0, os.path.dirname(__file__))
from walls import W  # WALL=hwaseong: 수원 화성
BUILD = os.path.join(ROOT, W['build'])
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
PREFIX = W['prefix']
STONE = 0xcfc8ba


def main():
    ws = json.load(open(WS_PATH))
    lm = json.load(open(LM_PATH))
    heroes = [h for h in ws['heroLandmarks'] if not h['id'].startswith(PREFIX)]
    metas = [m for m in lm['meta'] if not m['id'].startswith(PREFIX)]
    far = {k: v for k, v in lm['farShapes'].items() if not k.startswith(PREFIX)}
    dem = {k: v for k, v in ws['landmarkDemY'].items() if not k.startswith(PREFIX)}
    ids = sorted((f[:-5] for f in os.listdir(BUILD) if f.endswith('.json') and not f.endswith('.meta.json')), key=lambda s: int(s[len(PREFIX):]))
    ids = [i for i in ids if os.path.exists(os.path.join(ROOT, f'public/models/heroes/{i}.glb')) and os.path.exists(os.path.join(BUILD, i + '.meta.json'))]
    data = {i: (json.load(open(os.path.join(BUILD, i + '.json'))), json.load(open(os.path.join(BUILD, i + '.meta.json')))) for i in ids}
    gus = [W['gu']] * len(ids) if W['kr'] else json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/detect-gu.mjs')], input=json.dumps([[data[i][0]['lat'], data[i][0]['lon']] for i in ids]),
                                    capture_output=True, text=True, check=True).stdout)
    for i, gu in zip(ids, gus):
        d, m = data[i]
        heroes.append({'id': i, 'name': W['label'].format(i[len(PREFIX):]), 'gu': gu, 'lat': d['lat'], 'lon': d['lon'], 'h': round(max(6, m['top']), 1),
                       'exclusionRadius': round(d['r'] + 3), 'exclusionPoly': d['excl'], **({'kr': 1} if W['kr'] else {})})
        dem[i] = d['demY']
        metas.append({'id': i, 'r': round(d['r']), 'far': True, 'near': round(500 + d['r']), 'approxDims': True,
                      'glb': f'models/heroes/{i}.glb', 'ry': 0, 'coll': m['coll']})
        if not m['far']:  # 짧은 구간: 처음과 끝을 잇는 상자 하나 (farShapes는 빈 목록을 받지 않는다)
            import math
            (x0, z0, g0), (x1, z1, g1) = d['pts'][0], d['pts'][-1]
            a = math.atan2(z1 - z0, x1 - x0)
            m['far'] = [('b', (x0 + x1) / 2, min(g0, g1) - 0.5, (z0 + z1) / 2, max(2.0, math.hypot(x1 - x0, z1 - z0)), abs(g1 - g0) + 6.2, 2.4, -a)]
        far[i] = [['b', round(x, 1), round(y0, 2), round(z, 1), round(w, 1), round(h, 2), round(dd, 1), round(ry, 4), STONE] for _, x, y0, z, w, h, dd, ry in m['far']]
    # 기존 순서 유지 (뒤에 붙은 다른 히어로와 순서가 바뀌면 world-static diff가 수천 줄이 된다)
    from apply_palace_meta import merge_keep_order as mk
    ws['heroLandmarks'] = mk(ws['heroLandmarks'], [h for h in heroes if h['id'].startswith(PREFIX)], lambda h: h['id'], PREFIX)
    ws['landmarkDemY'] = {k: dem[k] for k in mk(list(ws['landmarkDemY']), [k for k in dem if k.startswith(PREFIX)], lambda k: k, PREFIX)}
    lm['meta'] = mk(lm['meta'], [m for m in metas if m['id'].startswith(PREFIX)], lambda m: m['id'], PREFIX)
    lm['farShapes'] = {k: far[k] for k in mk(list(lm['farShapes']), [k for k in far if k.startswith(PREFIX)], lambda k: k, PREFIX)}
    open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
    json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('wall heroes', len(ids))


if __name__ == '__main__':
    main()
