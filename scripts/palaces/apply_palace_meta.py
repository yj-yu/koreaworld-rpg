"""궁궐 GLB 메타 반영: build/palaces/<id>.json, <id>.meta.json → world-static.json heroLandmarks, landmarkDemY, landmarks-meta.json.

- heroLandmarks: palace-<id> 항목 (exclusionPoly = 궁역 경계, audit-conflicts --fix가 안쪽 일반 청크 건물을 지운다)
- landmarks-meta.json meta: glb, 충돌(coll, 로컬 다각형), 근거리 반경, 야간 발광, approxDims(높이 추정)
- farShapes: 큰 전각 몸체 상자 + 지붕 사각뿔대 (원거리 LOD 실루엣, 공유 배치 1회 그리기)
사용: python3 scripts/palaces/apply_palace_meta.py
"""
import json, math, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build/palaces')
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
NAMES = {
    'munmyo': ('성균관 문묘', '종로구'),
    'hwangudan': ('환구단', '중구'),
    'tapgol': ('탑골공원', '종로구'),
    'chilgung': ('칠궁', '종로구'),
    'gate-sukjeongmun': ('숙정문', '종로구'),
    'jeongneung': ('정릉', '성북구'),
    'uireung': ('의릉', '성북구'),
    'taereung': ('태릉', '노원구'),
    'gangneung': ('강릉', '노원구'),
    'heoninneung': ('헌릉, 인릉', '서초구'),
    'hongneung': ('홍릉 영휘원, 숭인원', '동대문구'),
    'temple-hwagyesa': ('화계사', '강북구'),
    'temple-doseonsa': ('도선사', '강북구'),
    'temple-bongwonsa': ('봉원사', '서대문구'),
    'temple-jingwansa': ('진관사', '은평구'),
    'temple-mitasa': ('미타사', '성동구'),
    'temple-cheongnyangsa': ('청량사', '동대문구'),
    'temple-samcheonsa': ('삼천사', '은평구'),
    'gate-changuimun': ('창의문', '종로구'),
    'gate-gwanghuimun': ('광희문', '중구'),
    'gate-hyehwamun': ('혜화문', '성북구'),
    'gyeongbokgung': ('경복궁', '종로구'),
    'changdeokgung': ('창덕궁', '종로구'),
    'huwon': ('창덕궁 후원', '종로구'),
    'changgyeonggung': ('창경궁', '종로구'),
    'jongmyo': ('종묘', '종로구'),
    'deoksugung': ('덕수궁', '중구'),
    'unhyeongung': ('운현궁', '종로구'),
    'sajikdan': ('사직단', '종로구'),
    'bongeunsa': ('봉은사', '강남구'),
    'jogyesa-gate': ('조계사 일주문', '종로구'),
    'ujeongchongguk': ('우정총국', '종로구'),
    'seonjeongneung': ('선정릉', '강남구'),
}
LABEL = {'sajikdan': '사직단 제단, 홍살문', 'jogyesa-gate': '조계사 일주문', 'ujeongchongguk': '우정총국', 'seonjeongneung': '선릉, 정릉 정자각, 비각, 봉분', 'munmyo': '성균관 문묘 대성전, 명륜당', 'hwangudan': '환구단 황궁우', 'tapgol': '탑골공원 팔각정, 삼일문', 'chilgung': '칠궁 사당', 'gate-hyehwamun': '혜화문 문루, 석축', 'gate-gwanghuimun': '광희문 문루, 석축', 'gate-changuimun': '창의문 문루, 석축', 'gate-sukjeongmun': '숙정문 문루, 석축', 'jeongneung': '정릉 정자각, 홍살문, 봉분', 'uireung': '의릉 정자각, 비각, 봉분', 'taereung': '태릉 정자각, 홍살문, 봉분', 'gangneung': '강릉 정자각, 홍살문, 봉분', 'heoninneung': '헌릉, 인릉 정자각, 신도비각, 봉분', 'hongneung': '영휘원, 숭인원 정자각, 비각, 봉분', 'temple-hwagyesa': '화계사 전각', 'temple-doseonsa': '도선사 전각', 'temple-bongwonsa': '봉원사 전각', 'temple-jingwansa': '진관사 전각', 'temple-mitasa': '미타사 전각', 'temple-cheongnyangsa': '청량사 전각', 'temple-samcheonsa': '삼천사 전각'}
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
BODY, ROOF = 0x9a3a2a, 0x4b5159


def main():
    ws = json.load(open(WS_PATH))
    lm = json.load(open(LM_PATH))
    heroes = [h for h in ws['heroLandmarks'] if not h['id'].startswith('palace-')]
    metas = [m for m in lm['meta'] if not m['id'].startswith('palace-')]
    far = {k: v for k, v in lm['farShapes'].items() if not k.startswith('palace-')}
    dem = {k: v for k, v in ws['landmarkDemY'].items() if not k.startswith('palace-')}
    for pid, (name, gu) in NAMES.items():
        bp, mp = os.path.join(BUILD, pid + '.json'), os.path.join(BUILD, pid + '.meta.json')
        if not (os.path.exists(bp) and os.path.exists(mp) and os.path.exists(os.path.join(ROOT, f'public/models/heroes/palace-{pid}.glb'))):
            print('skip', pid); continue
        d, m = json.load(open(bp)), json.load(open(mp))
        hid = 'palace-' + pid
        lat, lon = d['lat'], d['lon']
        # 궁역 경계 (로컬 m → 위경도)
        poly = [[round(lat - z / O['kz'], 7), round(lon + x / O['kx'], 7)] for x, z in d.get('excl', d['region'])]
        r = max(math.hypot(x, z) for x, z in d['region'])
        heroes.append({'id': hid, 'name': LABEL.get(pid, name + ' 전각'), 'gu': gu, 'lat': lat, 'lon': lon, 'h': round(max(8, m['top']), 1),
                       'exclusionRadius': round(r + 5), 'exclusionPoly': poly})
        dem[hid] = d['demY']
        metas.append({'id': hid, 'r': round(r), 'far': True, 'near': round(700 + r), 'approxDims': True,
                      'glb': f'models/heroes/{hid}.glb', 'ry': 0, 'emissiveNight': 1.5, 'coll': m['coll']})
        shapes = []
        for f in m['far']:
            if f[0] == 'b':
                _, x, y0, z, w, h, dd, ry = f
                shapes.append(['b', round(x, 1), round(y0, 2), round(z, 1), round(w, 1), round(h, 2), round(dd, 1), round(ry, 4), BODY])
            else:
                _, x, y0, z, rx0, rz0, rx1, rz1, h, ry = f
                shapes.append(['f', round(x, 1), round(y0, 2), round(z, 1), round(rx0, 1), round(rz0, 1), round(rx1, 1), round(rz1, 1), round(h, 2), 4, round(ry, 4), ROOF])
        far[hid] = shapes
    ws['heroLandmarks'] = heroes
    ws['landmarkDemY'] = dem
    lm['meta'] = metas
    lm['farShapes'] = far
    open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
    json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('palace heroes', [h['id'] for h in heroes if h['id'].startswith('palace-')])


if __name__ == '__main__':
    main()
