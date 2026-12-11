#!/usr/bin/env python3
# 지방 랜드마크 배치값(build/regional-landmarks/place.json, scripts/regional-landmarks/place.mjs)을 게임 데이터에 넣는다.
#   public/data/world-static.json heroLandmarks(kr 1, est 1) + landmarkDemY
#   public/data/landmarks-meta.json meta (glb, ry, yOff, 바닥 상자 충돌, 가까울 때만 받는 반경 near)
#   public/data/landmark-tree-clear.json 나무 제외 원
# 같은 id 가 이미 있으면 값만 바꾼다(다시 돌려도 같은 결과). 파일 모양은 apply_palace_meta.py 와 같다.
import json, math, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
P = lambda *a: os.path.join(ROOT, *a)
WS_PATH, LM_PATH, TC_PATH = P('public/data/world-static.json'), P('public/data/landmarks-meta.json'), P('public/data/landmark-tree-clear.json')
src = json.load(open(P('build/regional-landmarks/place.json'), encoding='utf8'))['out']
ws = json.load(open(WS_PATH, encoding='utf8'))
lm = json.load(open(LM_PATH, encoding='utf8'))
tc = json.load(open(TC_PATH, encoding='utf8'))
TAG = '지방 랜드마크 '

def upsert(arr, item):
    for i, a in enumerate(arr):
        if a['id'] == item['id']:
            arr[i] = item
            return
    arr.append(item)

tc['circles'] = [c for c in tc['circles'] if not (len(c) > 3 and str(c[3]).startswith(TAG))]
for e in src:
    half = max(e['w'], e['d']) / 2
    diag = math.hypot(e['w'], e['d']) / 2
    upsert(ws['heroLandmarks'], {
        'id': e['id'], 'name': e['name'], 'gu': e['gu'], 'lat': e['lat'], 'lon': e['lon'], 'h': round(e['h'], 1),
        'exclusionRadius': math.ceil(half + 0.5), 'kr': 1, 'est': 1,
    })
    ws['landmarkDemY'][e['id']] = round(e['demY'], 2)
    m = {
        'id': e['id'], 'r': math.ceil(diag), 'far': False, 'near': int(min(2200, max(600, 400 + e['h'] * 12))), 'pre': 300, 'ev': 600,
        'approxDims': True, 'glb': e['glb'], 'ry': e['ry'],
        'coll': [[e['b'][0], e['b'][1], e['b'][2], e['b'][3], round(e['h'], 2)]],
    }
    if e['yOff']:
        m['yOff'] = e['yOff']
    upsert(lm['meta'], m)
    tc['circles'].append([round(e['lat'], 6), round(e['lon'], 6), math.ceil(diag + 3), TAG + e['name']])

# 화면에 나오는 이름과 지역의 영어 (public/i18n/en.json, 한 줄에 하나, 끝에 덧붙임)
EN_PATH = P('public/i18n/en.json')
en_txt = open(EN_PATH, encoding='utf8').read()
en = json.loads(en_txt)
add = {}
for e in src:
    for k, v in ((e['name'], e['en']), (e['gu'], e['guEn'])):
        if k not in en and k not in add:
            add[k] = v
if add:
    body = en_txt.rstrip()
    assert body.endswith('}')
    body = body[:-1].rstrip() + ',\n' + ',\n'.join(json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in add.items()) + '\n}\n'
    open(EN_PATH, 'w', encoding='utf8').write(body)
    json.loads(body)
open(TC_PATH, 'w', encoding='utf8').write(json.dumps(tc, ensure_ascii=False, indent=2))
open(WS_PATH, 'w', encoding='utf8').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
json.dump(lm, open(LM_PATH, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(f'[regional-landmarks] {len(src)} placed (heroLandmarks {len(ws["heroLandmarks"])}, meta {len(lm["meta"])})')
