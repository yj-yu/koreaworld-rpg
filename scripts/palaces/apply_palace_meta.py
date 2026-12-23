"""궁궐 GLB 메타 반영: build/palaces/<id>.json, <id>.meta.json → world-static.json heroLandmarks, landmarkDemY, landmarks-meta.json.

- heroLandmarks: palace-<id> 항목 (exclusionPoly = 궁역 경계, audit-conflicts --fix가 안쪽 일반 청크 건물을 지운다)
- landmarks-meta.json meta: glb, 충돌(coll, 로컬 다각형), 근거리 반경, 야간 발광, approxDims(높이 추정)
- farShapes: 큰 전각 몸체 상자 + 지붕 사각뿔대 (원거리 LOD 실루엣, 공유 배치 1회 그리기)
사용: python3 scripts/palaces/apply_palace_meta.py [id 접두 ...]
  접두를 주면(예: kr-hanok-hahoe-) 그 구역만 다시 쓰고 다른 궁역 항목, 수목 원은 그대로 둔다(build/palaces에 그 구역만 있어도 됨)
"""
import json, math, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build/palaces')
# Standalone Blender models and their collision shapes are maintained together.
with open(os.path.join(ROOT, 'scripts/palaces/standalone.txt')) as f:
    STANDALONE = frozenset(f.read().split())
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
NAMES = {
    'munmyo': ('성균관 문묘', '종로구'),
    'hwangudan': ('환구단', '중구'),
    'tapgol': ('탑골공원', '종로구'),
    'dongmyo': ('동관왕묘', '종로구'),
    'bugak-palgakjeong': ('북악 팔각정', '종로구'),
    'sayuksinmyo': ('사육신묘', '동작구'),
    'yeonsangunmyo': ('연산군묘', '도봉구'),
    'hwanghakjeong': ('황학정', '종로구'),
    'house-honggeonik': ('홍건익 가옥', '종로구'),
    'house-leejungu': ('가회동 이준구 가옥', '종로구'),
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
    'temple-jeonggaksa': ('정각사', '서초구'),
    'temple-cheongaesa': ('천개사', '서초구'),
    'temple-gwaneumsa-gwanak': ('관음사', '관악구'),
    'temple-mitasa-gangseo': ('미타사', '강서구'),
    'temple-yaksasa': ('약사사', '강서구'),
    'temple-bodeoksa': ('보덕사', '은평구'),
    'temple-yeoraesa': ('여래사', '성북구'),
    'temple-seollimsa': ('선림사', '은평구'),
    'temple-yeonhwasa': ('연화사', '은평구'),
    'temple-yaksusa': ('약수사', '은평구'),
    'temple-gwaneumsa-eunpyeong': ('관음사', '은평구'),
    'temple-bongeunsa-eunpyeong': ('봉은사', '은평구'),
    'temple-naewonsa': ('내원사', '성북구'),
    'temple-yeongchwisa': ('영취사', '성북구'),
    'temple-baekhwasa': ('백화사', '은평구'),
    'temple-wontongsa': ('원통사', '도봉구'),
    'temple-seungnaksa': ('승락사', '도봉구'),
    'temple-hangnimsa': ('학림사', '노원구'),
    'temple-songamsa': ('송암사', '노원구'),
    'temple-doseonsa-nowon': ('도선사', '노원구'),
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
    # 서울 밖 (kr: 1, gu 자리에 시군구)
    'kr-bulguksa': ('경주 불국사', '경북 경주시'),
    'kr-hwaseong-haenggung': ('수원 화성행궁', '경기 수원시'),
    'kr-gyeonggijeon': ('전주 경기전', '전북 전주시'),
    'kr-beomeosa': ('부산 범어사', '부산 금정구'),
    'kr-dosanseowon': ('안동 도산서원', '경북 안동시'),
    'kr-gate-janganmun': ('수원 화성 장안문', '경기 수원시'),
    'kr-gate-paldalmun': ('수원 화성 팔달문', '경기 수원시'),
    'kr-gate-hwaseomun': ('수원 화성 화서문', '경기 수원시'),
    'kr-gate-changnyongmun': ('수원 화성 창룡문', '경기 수원시'),
    'kr-jangdae-seo': ('수원 화성 서장대', '경기 수원시'),
    'kr-jangdae-dong': ('수원 화성 동장대', '경기 수원시'),
}
import prepare_palaces as _PP  # noqa: E402  한옥마을 구역 이름 (regions.json kr-hanok-*)
NAMES.update({k: v for k, v in _PP.PALACES.items() if k.startswith(('kr-hanok-', 'hanok-'))})
LABEL = {'bugak-palgakjeong': '북악 팔각정', 'sayuksinmyo': '사육신묘 의절사', 'yeonsangunmyo': '연산군묘 봉분', 'hwanghakjeong': '황학정 정자, 부속채', 'house-honggeonik': '홍건익 가옥 안채, 사랑채', 'house-leejungu': '가회동 이준구 가옥', 'dongmyo': '동묘(동관왕묘) 정전, 전각', 'sajikdan': '사직단 제단, 홍살문', 'jogyesa-gate': '조계사 일주문', 'ujeongchongguk': '우정총국', 'seonjeongneung': '선릉, 정릉 정자각, 비각, 봉분', 'munmyo': '성균관 문묘 대성전, 명륜당', 'hwangudan': '환구단 황궁우', 'tapgol': '탑골공원 팔각정, 삼일문', 'chilgung': '칠궁 사당', 'gate-hyehwamun': '혜화문 문루, 석축', 'gate-gwanghuimun': '광희문 문루, 석축', 'gate-changuimun': '창의문 문루, 석축', 'gate-sukjeongmun': '숙정문 문루, 석축', 'jeongneung': '정릉 정자각, 홍살문, 봉분', 'uireung': '의릉 정자각, 비각, 봉분', 'taereung': '태릉 정자각, 홍살문, 봉분', 'gangneung': '강릉 정자각, 홍살문, 봉분', 'heoninneung': '헌릉, 인릉 정자각, 신도비각, 봉분', 'hongneung': '영휘원, 숭인원 정자각, 비각, 봉분', 'temple-hwagyesa': '화계사 전각', 'temple-doseonsa': '도선사 전각', 'temple-bongwonsa': '봉원사 전각', 'temple-jingwansa': '진관사 전각', 'temple-mitasa': '미타사 전각', 'temple-cheongnyangsa': '청량사 전각', 'temple-samcheonsa': '삼천사 전각', 'temple-jeonggaksa': '정각사 전각', 'temple-cheongaesa': '천개사 전각', 'temple-gwaneumsa-gwanak': '관음사 전각', 'temple-mitasa-gangseo': '미타사 전각', 'temple-yaksasa': '약사사 전각', 'temple-bodeoksa': '보덕사 전각', 'temple-yeoraesa': '여래사 전각', 'temple-seollimsa': '선림사 전각', 'temple-yeonhwasa': '연화사 전각', 'temple-yaksusa': '약수사 전각', 'temple-gwaneumsa-eunpyeong': '관음사 전각', 'temple-bongeunsa-eunpyeong': '봉은사 전각', 'temple-naewonsa': '내원사 전각', 'temple-yeongchwisa': '영취사 전각', 'temple-baekhwasa': '백화사 전각', 'temple-wontongsa': '원통사 전각', 'temple-seungnaksa': '승락사 전각', 'temple-hangnimsa': '학림사 전각', 'temple-songamsa': '송암사 전각', 'temple-doseonsa-nowon': '도선사 전각'}
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
BODY, ROOF = 0x9a3a2a, 0x4b5159  # 다 쓴 뒤 node scripts/patches/palace-far-look.mjs --write 가 먼 벽 색, 지붕, 봉분을 다듬는다
TC_PATH = os.path.join(ROOT, 'public/data/landmark-tree-clear.json')
TC_TAG = '궁역 전각 '  # 서울 밖 kr- 궁역: 전각 자리 수목 제외 원 (전국 청크 숲 나무가 지붕을 뚫지 않게)


# 만든 쪽 지면 평면과 런타임 지면 평면 차로 맞추는 궁궐 히어로(src/landmarks/index.js fitTilt, public/props/landmark-ground.js prepare fitTilt): gpu-a shots-1214-h 수원 1
FIT_TILT = {'palace-kr-hwaseong-haenggung'}


def tree_circles(pid, d, label):
    out = []
    for b in d['buildings']:
        for r in b['rects']:
            rr = max(4.0, r['d'] / 2 + 3)
            n = max(1, math.ceil(r['w'] / (1.6 * rr)))
            for i in range(n):
                t = (i + 0.5) / n - 0.5
                x, z = r['x'] + math.cos(r['a']) * t * r['w'], r['z'] + math.sin(r['a']) * t * r['w']
                out.append([round(d['lat'] - z / O['kz'], 7), round(d['lon'] + x / O['kx'], 7), (lambda v: int(v) if v == int(v) else v)(round(rr, 1)), TC_TAG + label])
    return out


# 접두 모드(명령줄 id 접두): 이 접두 구역만 다시 쓴다
ONLY = tuple(a for a in sys.argv[1:] if not a.startswith('-'))


def merge_keep_order(old, new, key, pre='palace-'):
    """기존 순서 유지: palace- 항목은 제자리에서 바꾸고(없어진 것은 빼고, 접두 모드면 접두 밖 항목은 그대로), 새 항목은 마지막 palace- 항목 뒤에 넣는다."""
    nk = {key(n): n for n in new}
    seen, out, last = set(), [], -1
    for o in old:
        k = key(o)
        if not k.startswith(pre): out.append(o); continue
        if k in nk: out.append(nk[k]); seen.add(k); last = len(out) - 1
        elif ONLY and not k[len(pre):].startswith(ONLY): out.append(o); last = len(out) - 1
    add = [n for n in new if key(n) not in seen]
    return out[:last + 1] + add + out[last + 1:] if last >= 0 else out + add


def gyeongbok_approaches(meta):
    # Camera-only strips follow the angled west face of the wall beside
    # Gyeonghoeru. Keep the walking path and the stair entrance clear.
    meta['viewWalls'] = []
    for i in range(8):
        z = 22.34 + i * 3.97
        x = -39.79 - i * .17
        meta['viewWalls'].append([round(x-.2, 2), round(x+1.11, 2),
                                  round(z, 2), round(z+3.97, 2), -1.3, 3.5])

    # Central passage of Geunjeongmun, north of Heungnyemun. Local Z
    # follows the tilted stair nosings. The mesh spans z=243.9..254.5
    # at x=15.5. Join the deck to the DEM on both sides.
    def edge(x, z):
        return [x, round(z + .05*(x-15.5), 3)]
    profile = [(241.2, -.85), (243.9, .36), (254.5, .36), (256.2, -1.62)]
    for (z, y), (end, top) in zip(profile, profile[1:]):
        rise = (top-y)/(end-z)
        meta['plat'].append(dict(
            pts=[edge(12.95,z), edge(18.05,z), edge(18.05,end), edge(12.95,end)],
            slope=[y, round(rise, 6), -z, round(-.05*rise, 7), -15.5]))
    meta['walkSlope'] = 1


def main():
    ws = json.load(open(WS_PATH))
    lm = json.load(open(LM_PATH))
    keep = lambda k: k in STANDALONE or not k.startswith('palace-') or bool(ONLY) and not k[len('palace-'):].startswith(ONLY)  # 접두 모드: 접두 밖 궁역은 그대로
    heroes = [h for h in ws['heroLandmarks'] if keep(h['id'])]
    metas = [m for m in lm['meta'] if keep(m['id'])]
    far = {k: v for k, v in lm['farShapes'].items() if keep(k)}
    dem = {k: v for k, v in ws['landmarkDemY'].items() if keep(k)}
    tc = json.load(open(TC_PATH))
    redo = {n for p, (n, _) in NAMES.items() if not ONLY or p.startswith(ONLY)}
    circles = [c for c in tc['circles'] if not (str(c[3] if len(c) > 3 else '').startswith(TC_TAG) and (not ONLY or str(c[3])[len(TC_TAG):] in redo))]
    for pid, (name, gu) in NAMES.items():
        if 'palace-' + pid in STANDALONE or (ONLY and not pid.startswith(ONLY)): continue
        bp, mp = os.path.join(BUILD, pid + '.json'), os.path.join(BUILD, pid + '.meta.json')
        if not (os.path.exists(bp) and os.path.exists(mp) and os.path.exists(os.path.join(ROOT, f'public/models/heroes/palace-{pid}.glb'))):
            print('skip', pid); continue
        d, m = json.load(open(bp)), json.load(open(mp))
        hid = 'palace-' + pid
        lat, lon = d['lat'], d['lon']
        # 궁역 경계 (로컬 m → 위경도)
        poly = [[round(lat - z / O['kz'], 7), round(lon + x / O['kx'], 7)] for x, z in d.get('excl', d['region'])]
        r = max(math.hypot(x, z) for x, z in d['region'])
        heroes.append({'id': hid, 'name': LABEL.get(pid, name + (' 한옥' if pid.startswith(('kr-hanok-', 'hanok-')) else ' 전각')), 'gu': gu, 'lat': lat, 'lon': lon, 'h': round(max(8, m['top']), 1),
                       'exclusionRadius': round(r + 5), 'exclusionPoly': poly, **({'kr': 1} if pid.startswith('kr-') else {})})
        # 북촌은 청크 건물과 간판을 유지하고 워커에서 대체할 단층 집만 가린다.
        if pid.startswith('hanok-bukchon-'):
            heroes[-1].pop('exclusionPoly')
            heroes[-1].update(exclusionRadius=1, est=True)
        dem[hid] = d['demY']
        if pid.startswith('kr-') and not pid.startswith('kr-hanok-'): circles += tree_circles(pid, d, name)  # 한옥마을은 원이 너무 많아 뺌
        metas.append({'id': hid, 'r': round(r), **({'fitTilt': 1} if hid in FIT_TILT else {}), 'far': True, 'near': round(700 + r), 'approxDims': True,
                      'glb': f'models/heroes/{hid}.glb', 'ry': 0, 'emissiveNight': 1.5, 'coll': m['coll']})
        if pid in ('gyeongbokgung', 'deoksugung', 'changdeokgung') and m.get('plat'):
            metas[-1].update(plat=m['plat'], walkSlope=1)
        if pid == 'gyeongbokgung':
            gyeongbok_approaches(metas[-1])
        shapes = []
        for f in m['far']:
            if f[0] == 'b':
                _, x, y0, z, w, h, dd, ry = f
                shapes.append(['b', round(x, 1), round(y0, 2), round(z, 1), round(w, 1), round(h, 2), round(dd, 1), round(ry, 4), BODY])
            else:
                _, x, y0, z, rx0, rz0, rx1, rz1, h, ry = f
                shapes.append(['f', round(x, 1), round(y0, 2), round(z, 1), round(rx0, 1), round(rz0, 1), round(rx1, 1), round(rz1, 1), round(h, 2), 4, round(ry, 4), ROOF])
        if not shapes:  # 작은 전각만 있는 곳: 가장 큰 충돌 상자 셋으로 원거리 상자 (farShapes는 빈 목록을 받지 않는다)
            for c in sorted(m['coll'], key=lambda c: -abs((max(p[0] for p in c['pts']) - min(p[0] for p in c['pts'])) * (max(p[1] for p in c['pts']) - min(p[1] for p in c['pts']))))[:3]:
                xs, zs = [p[0] for p in c['pts']], [p[1] for p in c['pts']]
                shapes.append(['b', round((min(xs) + max(xs)) / 2, 1), 0, round((min(zs) + max(zs)) / 2, 1), round(max(1.0, max(xs) - min(xs)), 1), round(max(2.0, c['h']), 2), round(max(1.0, max(zs) - min(zs)), 1), 0, BODY])
        far[hid] = shapes
    tc['circles'] = circles
    open(TC_PATH, 'w').write(json.dumps(tc, ensure_ascii=False, indent=2))  # JSON.stringify(j, null, 2)와 같은 모양 (bake-park-amenities --check)
    ws['heroLandmarks'] = merge_keep_order(ws['heroLandmarks'], [h for h in heroes if h['id'].startswith('palace-')], lambda h: h['id'])
    ws['landmarkDemY'] = {k: dem[k] for k in merge_keep_order(list(ws['landmarkDemY']), [k for k in dem if k.startswith('palace-')], lambda k: k)}
    lm['meta'] = merge_keep_order(lm['meta'], [m for m in metas if m['id'].startswith('palace-')], lambda m: m['id'])
    lm['farShapes'] = {k: far[k] for k in merge_keep_order(list(lm['farShapes']), [k for k in far if k.startswith('palace-')], lambda k: k)}
    open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
    json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('palace heroes', [h['id'] for h in heroes if h['id'].startswith('palace-')])


if __name__ == '__main__':
    main()
