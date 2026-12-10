"""서울광장, 청계광장 GLB 메타 반영 + 청계광장 스프링 위치 보정.

- world-static.json heroLandmarks: seoul-plaza, cheonggye-plaza (exclusionPoly = OSM 광장 면에서 차도 리본을 뺀 면)
- landmarks-meta.json meta: glb, 충돌(coll), 보행 단(plat), 근거리 반경
- cheonggye-spring: OSM 스프링(artwork) 점으로 옮긴다 (기존 앵커는 33 m 남쪽 보도 위). GLB는 SPRING_ONLY=1로 조형물만 다시 만들고
  기단, 팔석담, 폭포는 cheonggye-plaza가 맡는다. farShapes도 조형물만 남기고 원점 기준으로 옮긴다.
사용: python3 scripts/gwanghwamun/apply_city_plazas_meta.py
"""
import json, os, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
LAY = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/city-plazas.json')))
ws = json.load(open(WS_PATH)); lm = json.load(open(LM_PATH))
NAMES = {'seoul-plaza': ('서울광장', '중구'), 'cheonggye-plaza': ('청계광장', '종로구')}
ids = set(NAMES)
heroes = [h for h in ws['heroLandmarks'] if h['id'] not in ids]
metas = [e for e in lm['meta'] if e['id'] not in ids]
for k, (name, gu) in NAMES.items():
    m = json.load(open(os.path.join(ROOT, 'build/gwanghwamun', k + '.meta.json')))
    heroes.append({'id': k, 'name': name, 'gu': gu, 'lat': m['anchor']['lat'], 'lon': m['anchor']['lon'], 'h': 8,
                   'exclusionRadius': m['r'], 'exclusionPoly': m['excl']})
    ws['landmarkDemY'][k] = m['demY']
    metas.append({'id': k, 'r': m['r'], 'far': False, 'near': 700, 'glb': f'models/heroes/{k}.glb', 'ry': 0,
                  'emissiveNight': 1.4, 'coll': m['coll'], 'plat': m['plat']})
sx, sz = LAY['cheonggye-plaza']['spring']
sy = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps([[sx, sz]]),
                               capture_output=True, text=True, check=True).stdout)[0]
for h in heroes:
    if h['id'] == 'cheonggye-spring':
        h.update({'name': '청계광장 스프링', 'lat': round(O['lat'] - sz / O['kz'], 7), 'lon': round(O['lon'] + sx / O['kx'], 7), 'h': 21,
                  'exclusionRadius': 6, 'exclusionOutline': [[-4.4, -4.4], [4.4, -4.4], [4.4, 4.4], [-4.4, 4.4]]})
ws['landmarkDemY']['cheonggye-spring'] = sy
for e in metas:
    if e['id'] == 'cheonggye-spring':
        e['r'] = 6
        e['coll'] = [[-2.3, 2.3, -2.3, 2.3, 21.4]]
fs = lm.get('farShapes', {}).get('cheonggye-spring')
if fs and fs[0][0] == 'b':   # 기단 상자를 빼고 조형물 원뿔대를 원점, 기단 윗면 높이로 옮긴다 (한 번만)
    lm['farShapes']['cheonggye-spring'] = [[s[0], round(s[1] + 6.2, 2), round(s[2] - 1.38, 2), *s[3:]] for s in fs[1:]]
ws['heroLandmarks'] = heroes
lm['meta'] = metas
open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
print('spring ->', sx, sz, 'demY', sy, '| heroes', [h['id'] for h in heroes if h['id'] in ids])
