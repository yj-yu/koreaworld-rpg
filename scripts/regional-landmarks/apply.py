#!/usr/bin/env python3
# 지방 랜드마크 배치값(build/regional-landmarks/place.json, scripts/regional-landmarks/place.mjs)을 게임 데이터에 넣는다.
#   public/data/world-static.json heroLandmarks(kr 1, est 1) + landmarkDemY
#   public/data/landmarks-meta.json meta (glb, ry, yOff, 바닥 상자 충돌, 가까울 때만 받는 반경 near)
#   public/data/landmark-tree-clear.json 나무 제외 원
# 같은 id 가 이미 있으면 값만 바꾼다(다시 돌려도 같은 결과). 파일 모양은 apply_palace_meta.py 와 같다.
import json, math, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
P = lambda *a: os.path.join(ROOT, *a)
WS_PATH, LM_PATH, TC_PATH = P('public/data/world-static.json'), P('public/data/landmarks-meta.json'), P('public/data/landmark-tree-clear.json')
src = json.load(open(P('build/regional-landmarks/place.json'), encoding='utf8'))['out']
ws = json.load(open(WS_PATH, encoding='utf8'))
# Python's int('-0') loses the sign on the reusable ride coordinates.
lm = json.load(open(LM_PATH, encoding='utf8'), parse_int=lambda n: -0.0 if n == '-0' else int(n))
tc = json.load(open(TC_PATH, encoding='utf8'))
TAG = '지방 랜드마크 '

def upsert(arr, item):
    for i, a in enumerate(arr):
        if a['id'] == item['id']:
            arr[i] = item
            return
    arr.append(item)

# Preserve fitted outlines, hand-aligned facades and custom collision volumes.
# Automatic estimates must not overwrite them when other models are added.
fitted = {h['id'] for h in ws['heroLandmarks'] if h.get('exclusionOutline') or h.get('exclusionPoly')}
fitted.update(m['id'] for m in lm['meta'] if m.get('inline'))
fitted.update(('jeju-gwandeokjeong', 'namwon-gwanghallu', 'jecheon-cheongpung-hanbyeongnu'))
src = [e for e in src if e['id'] not in fitted]
replace = {TAG + e['name'] for e in src}
tc['circles'] = [c for c in tc['circles'] if len(c) < 4 or c[3] not in replace]
for e in src:
    half = max(e['w'], e['d']) / 2
    diag = math.hypot(e['w'], e['d']) / 2
    upsert(ws['heroLandmarks'], {
        'id': e['id'], 'name': e['name'], 'gu': e['gu'], 'lat': e['lat'], 'lon': e['lon'], 'h': round(e['h'], 1),
        'exclusionRadius': math.ceil(half + 0.5), 'kr': 1, 'est': 1,
    })
    ws['landmarkDemY'][e['id']] = round(e['demY'], 2)
    m = {
        'id': e['id'], 'r': math.ceil(diag), 'far': e['id'] in lm['farShapes'], 'near': int(min(2200, max(600, 400 + e['h'] * 12))), 'pre': 300, 'ev': 600,
        'approxDims': True, 'glb': e['glb'], 'ry': e['ry'],
        'coll': [[e['b'][0], e['b'][1], e['b'][2], e['b'][3], round(e['h'], 2)]],
    }
    if e['yOff']:
        m['yOff'] = e['yOff']
    # Keep the arch recesses and side entrance when regenerating the regional set.
    if e['id'] == 'jeonju-pungnammun':
        prior = next((v for v in lm['meta'] if v['id'] == e['id']), None)
        if prior:
            m['coll'] = prior['coll']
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
packed = json.dumps(lm, ensure_ascii=False, separators=(',', ':'))
packed = re.sub(r'(?<=[:,\[])-0\.0(?=[,\]}])', '-0', packed)
assert json.loads(packed) == lm
open(LM_PATH, 'w', encoding='utf8').write(packed)
print(f'[regional-landmarks] {len(src)} placed (heroLandmarks {len(ws["heroLandmarks"])}, meta {len(lm["meta"])})')
