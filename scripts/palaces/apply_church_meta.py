"""근대 성당 영웅 메타 반영: build/churches/<id>.json, <id>.meta.json -> world-static.json, landmarks-meta.json.

- heroLandmarks: church-<id> (exclusionPoly = Overture 외곽선, audit-conflicts --fix가 겹치는 청크 건물을 지운다)
- meta: glb, 충돌 상자, 근거리 반경 = r + 600 m, approxDims (처마, 탑, 첨탑 높이는 추정)
- farShapes: 몸체 상자 + 지붕, 첨탑 (원거리 실루엣)
사용: python3 scripts/palaces/apply_church_meta.py
"""
import json, os, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build/churches')
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
PREFIX = 'church-'
COL = {'gothic': (0x9a4a3a, 0x46505c), 'romanesque': (0xbdb7aa, 0xa5543e)}


def main():
    from apply_palace_meta import STANDALONE, merge_keep_order as mk

    def keep(key):
        return key in STANDALONE or not key.startswith(PREFIX)

    ws = json.load(open(WS_PATH))
    lm = json.load(open(LM_PATH))
    heroes = [h for h in ws['heroLandmarks'] if keep(h['id'])]
    metas = [m for m in lm['meta'] if keep(m['id'])]
    far = {k: v for k, v in lm['farShapes'].items() if keep(k)}
    dem = {k: v for k, v in ws['landmarkDemY'].items() if keep(k)}
    ids = sorted(f[:-5] for f in os.listdir(BUILD) if f.endswith('.json') and not f.endswith('.meta.json'))
    ids = [i for i in ids if i not in STANDALONE and os.path.exists(os.path.join(ROOT, f'public/models/heroes/{i}.glb')) and os.path.exists(os.path.join(BUILD, i + '.meta.json'))]
    data = {i: (json.load(open(os.path.join(BUILD, i + '.json'))), json.load(open(os.path.join(BUILD, i + '.meta.json')))) for i in ids}
    gus = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/detect-gu.mjs')], input=json.dumps([[data[i][0]['lat'], data[i][0]['lon']] for i in ids]),
                                    capture_output=True, text=True, check=True).stdout)
    for i, gu in zip(ids, gus):
        d, m = data[i]
        body, roof = COL.get(d['style'], COL['gothic'])
        heroes.append({'id': i, 'name': d['name'], 'gu': d.get('gu', gu), 'lat': d['lat'], 'lon': d['lon'], 'h': round(max(8, m['top']), 1),
                       'exclusionRadius': round(d['r'] + 3), 'exclusionPoly': d['excl'], **({'kr': 1} if d.get('kr') else {})})
        dem[i] = d['demY']
        metas.append({'id': i, 'r': round(d['r']), 'far': True, 'near': round(600 + d['r']), 'approxDims': True,
                      'glb': f'models/heroes/{i}.glb', 'ry': 0, 'emissiveNight': 1.2, 'coll': m['coll']})
        shapes = []
        for f in m['far']:
            if f[0] == 'b':
                _, x, y0, z, w, h, dd, ry = f
                shapes.append(['b', round(x, 1), round(y0, 2), round(z, 1), round(w, 1), round(h, 2), round(dd, 1), round(ry, 4), body])
            else:
                _, x, y0, z, rx0, rz0, rx1, rz1, h, ry = f
                shapes.append(['f', round(x, 1), round(y0, 2), round(z, 1), round(rx0, 1), round(rz0, 1), round(rx1, 1), round(rz1, 1), round(h, 2), 4, round(ry, 4), roof])
        if not shapes:  # farShapes는 빈 목록을 받지 않는다
            for c in m['coll'][:3]:
                xs, zs = [p[0] for p in c['pts']], [p[1] for p in c['pts']]
                shapes.append(['b', round((min(xs) + max(xs)) / 2, 1), 0, round((min(zs) + max(zs)) / 2, 1), round(max(xs) - min(xs), 1), round(max(2.0, c['h']), 2), round(max(zs) - min(zs), 1), 0, body])
        far[i] = shapes
    # 기존 순서 유지 (뒤에 붙은 다른 히어로와 순서가 바뀌면 world-static diff가 수천 줄이 된다)
    ws['heroLandmarks'] = mk(ws['heroLandmarks'], [h for h in heroes if h['id'].startswith(PREFIX)], lambda h: h['id'], PREFIX)
    ws['landmarkDemY'] = {k: dem[k] for k in mk(list(ws['landmarkDemY']), [k for k in dem if k.startswith(PREFIX)], lambda k: k, PREFIX)}
    lm['meta'] = mk(lm['meta'], [m for m in metas if m['id'].startswith(PREFIX)], lambda m: m['id'], PREFIX)
    lm['farShapes'] = {k: far[k] for k in mk(list(lm['farShapes']), [k for k in far if k.startswith(PREFIX)], lambda k: k, PREFIX)}
    open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
    json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('church heroes', len(ids))


if __name__ == '__main__':
    main()
