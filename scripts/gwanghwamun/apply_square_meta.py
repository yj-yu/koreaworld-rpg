"""광화문광장 GLB 메타 반영 + 광화문 문루 위치 보정.

- world-static.json heroLandmarks: gwanghwamun-square (exclusionPoly = OSM 광장 + 월대 + 문 앞 면, audit-conflicts --fix가 안쪽 일반 청크 건물을 지운다)
- landmarkDemY: gwanghwamun-square = 앵커 DEM, gwanghwamun = 보정 위치 DEM
- landmarks-meta.json meta: glb, 충돌(coll), 보행 단(plat: 월대, 화단 앉음턱, 벤치), 근거리 반경
- 광화문 문루: Overture/OSM 광화문 footprint 중심(-104.4, -1046.0)으로 옮긴다 (기존 히어로 좌표는 동쪽 7.3 m, 남쪽 3.4 m 어긋남)
사용: python3 scripts/gwanghwamun/apply_square_meta.py
"""
import json, os, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
m = json.load(open(os.path.join(ROOT, 'build/gwanghwamun/square.meta.json')))
SRC = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/overture-square.json')))
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']

# 광화문 footprint 중심 (외곽 꼭짓점 경계 상자 중심)
gate = next(e for e in SRC['buildings'] if e['name'] == '광화문')
xs = [toX(lo) for la, lo in gate['g']['c']]; zs = [toZ(la) for la, lo in gate['g']['c']]
gx, gz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps([[gx, gz]]), capture_output=True, text=True, check=True)
gy = json.loads(r.stdout)[0]

ws = json.load(open(WS_PATH)); lm = json.load(open(LM_PATH))
heroes = [h for h in ws['heroLandmarks'] if h['id'] != 'gwanghwamun-square']
for h in heroes:
    if h['id'] == 'gwanghwamun':
        h['lat'], h['lon'] = round(O['lat'] - gz / O['kz'], 7), round(O['lon'] + gx / O['kx'], 7)
heroes.append({'id': 'gwanghwamun-square', 'name': '광화문광장', 'gu': '종로구', 'lat': m['anchor']['lat'], 'lon': m['anchor']['lon'],
               'h': 10, 'exclusionRadius': m['r'], 'exclusionPoly': m['excl']})
ws['heroLandmarks'] = heroes
ws['landmarkDemY']['gwanghwamun-square'] = m['demY']
ws['landmarkDemY']['gwanghwamun'] = round(gy, 2)
metas = [e for e in lm['meta'] if e['id'] != 'gwanghwamun-square']
metas.append({'id': 'gwanghwamun-square', 'r': m['r'], 'far': False, 'near': 700, 'glb': 'models/heroes/gwanghwamun-square.glb', 'ry': 0,
              'emissiveNight': 1.4, 'coll': m['coll'], 'plat': m['plat']})
lm['meta'] = metas
open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
print('gate ->', round(gx, 1), round(gz, 1), 'demY', gy, '| square r', m['r'], 'demY', m['demY'], 'plat', len(m['plat']), 'coll', len(m['coll']))
