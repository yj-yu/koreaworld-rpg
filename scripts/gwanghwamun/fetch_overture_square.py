"""Overture Maps(ODbL, OSM 유래) 광화문광장 일대 면, 선, 점 자료를 data/gwanghwamun/overture-square.json으로 추출.

토지이용(광장, 잔디, 숲), 물(분수, 수로), 기반시설(벤치, 가로등, 분수), 보행 구간, 건물 footprint를 받는다.
사용: python3 scripts/gwanghwamun/fetch_overture_square.py [release]
출처 표기: Overture Maps Foundation, OpenStreetMap contributors (ODbL).
"""
import json, os, sys
import pyarrow.fs as pafs
import pyarrow.parquet as pq
import shapely.wkb as WKB
from concurrent.futures import ThreadPoolExecutor

# 영역: gwanghwamun(기본), seoul-plaza(서울광장, 청계광장), gangnam(강남역 사거리), myeongdong(명동), yeouido-park(여의도 한강공원 입구), insadong(인사동길), itaewon(이태원로, 세계음식거리), hongdae(홍대 걷고싶은거리), garosugil(신사동 가로수길), seongsu(성수 연무장길), ddp(동대문디자인플라자 광장), lotte-mall(롯데월드몰 광장), apgujeong(압구정 로데오), yeonnam(연남동 경의선숲길), euljiro(을지로 노가리 골목), namdaemun(남대문시장), seochon(서촌), mangwon(망원시장), gwangjang(광장시장), gyeongnidan(경리단길), saenae(잠실새내 먹자골목), sinchon(신촌 연세로), konkuk(건대 맛의거리), yeonnamdong(연남동 골목), ikseon(익선동 한옥 골목), bukchon(북촌 계동길), daehakro(대학로), mullae(문래창작촌), jonggak(종각 젊음의거리), sindang(신당동 떡볶이골목), gangnam-alley(강남역 먹자골목), seoul-station(서울역 광장), coex(코엑스 센트럴플라자), haeundae(해운대 구남로), seomyeon(서면 젊음의거리), dongseongno(대구 동성로), jeonju-hanok(전주 한옥마을). 사용: ... [release] [영역]
AREAS = {
    'gwanghwamun': ((126.9745, 37.5695, 126.9795, 37.5772), (126.9755, 37.5700, 126.9790, 37.5768), 'overture-square.json'),
    'seoul-plaza': ((126.9750, 37.5640, 126.9815, 37.5705), (126.9755, 37.5645, 126.9810, 37.5700), 'overture-seoul-plaza.json'),
    'gangnam': ((127.0225, 37.4960, 127.0305, 37.5052), (127.0230, 37.4963, 127.0300, 37.5050), 'overture-gangnam.json'),
    'myeongdong': ((126.9810, 37.5600, 126.9880, 37.5660), (126.9815, 37.5605, 126.9875, 37.5655), 'overture-myeongdong.json'),
    'yeouido-park': ((126.9290, 37.5245, 126.9365, 37.5300), (126.9295, 37.5250, 126.9360, 37.5295), 'overture-yeouido-park.json'),
    'insadong': ((126.9830, 37.5705, 126.9885, 37.5770), (126.9835, 37.5710, 126.9880, 37.5765), 'overture-insadong.json'),
    'itaewon': ((126.9890, 37.5320, 126.9985, 37.5365), (126.9895, 37.5325, 126.9980, 37.5360), 'overture-itaewon.json'),
    'hongdae': ((126.9190, 37.5500, 126.9275, 37.5585), (126.9195, 37.5505, 126.9270, 37.5580), 'overture-hongdae.json'),
    'garosugil': ((127.0195, 37.5165, 127.0255, 37.5250), (127.0200, 37.5170, 127.0250, 37.5245), 'overture-garosugil.json'),
    'seongsu': ((127.0510, 37.5400, 127.0610, 37.5460), (127.0515, 37.5405, 127.0605, 37.5455), 'overture-seongsu.json'),
    'ddp': ((127.0055, 37.5640, 127.0130, 37.5695), (127.0060, 37.5645, 127.0125, 37.5690), 'overture-ddp.json'),
    'lotte-mall': ((127.0985, 37.5105, 127.1065, 37.5155), (127.0990, 37.5110, 127.1060, 37.5150), 'overture-lotte-mall.json'),
    'apgujeong': ((127.0360, 37.5250, 127.0425, 37.5290), (127.0365, 37.5255, 127.0420, 37.5285), 'overture-apgujeong.json'),
    'yeonnam': ((126.9180, 37.5560, 126.9290, 37.5640), (126.9185, 37.5565, 126.9285, 37.5635), 'overture-yeonnam.json'),
    'euljiro': ((126.9890, 37.5640, 126.9950, 37.5680), (126.9895, 37.5645, 126.9945, 37.5675), 'overture-euljiro.json'),
    'namdaemun': ((126.9740, 37.5575, 126.9800, 37.5610), (126.9745, 37.5580, 126.9795, 37.5605), 'overture-namdaemun.json'),
    'seochon': ((126.9655, 37.5770, 126.9725, 37.5835), (126.9660, 37.5775, 126.9720, 37.5830), 'overture-seochon.json'),
    'mangwon': ((126.9010, 37.5545, 126.9075, 37.5590), (126.9015, 37.5550, 126.9070, 37.5585), 'overture-mangwon.json'),
    'gwangjang': ((126.9965, 37.5685, 127.0025, 37.5720), (126.9970, 37.5690, 127.0020, 37.5715), 'overture-gwangjang.json'),
    'gyeongnidan': ((126.9855, 37.5355, 126.9915, 37.5425), (126.9860, 37.5360, 126.9910, 37.5420), 'overture-gyeongnidan.json'),
    'saenae': ((127.0820, 37.5090, 127.0900, 37.5145), (127.0825, 37.5095, 127.0895, 37.5140), 'overture-saenae.json'),
    'sinchon': ((126.9340, 37.5550, 126.9400, 37.5610), (126.9345, 37.5555, 126.9395, 37.5605), 'overture-sinchon.json'),
    'konkuk': ((127.0655, 37.5385, 127.0725, 37.5435), (127.0660, 37.5390, 127.0720, 37.5430), 'overture-konkuk.json'),
    'yeonnamdong': ((126.9200, 37.5610, 126.9275, 37.5665), (126.9205, 37.5615, 126.9270, 37.5660), 'overture-yeonnamdong.json'),
    'ikseon': ((126.9875, 37.5725, 126.9925, 37.5765), (126.9880, 37.5730, 126.9920, 37.5760), 'overture-ikseon.json'),
    'bukchon': ((126.9850, 37.5775, 126.9905, 37.5830), (126.9855, 37.5780, 126.9900, 37.5825), 'overture-bukchon.json'),
    'daehakro': ((127.0000, 37.5785, 127.0065, 37.5830), (127.0005, 37.5790, 127.0060, 37.5825), 'overture-daehakro.json'),
    'mullae': ((126.8915, 37.5125, 126.8985, 37.5175), (126.8920, 37.5130, 126.8980, 37.5170), 'overture-mullae.json'),
    'jonggak': ((126.9820, 37.5680, 126.9870, 37.5712), (126.9825, 37.5683, 126.9865, 37.5709), 'overture-jonggak.json'),
    'sindang': ((127.0135, 37.5635, 127.0185, 37.5670), (127.0140, 37.5638, 127.0180, 37.5667), 'overture-sindang.json'),
    'gangnam-alley': ((127.0270, 37.4975, 127.0320, 37.5010), (127.0275, 37.4978, 127.0315, 37.5007), 'overture-gangnam-alley.json'),
    'seoul-station': ((126.9695, 37.5530, 126.9750, 37.5575), (126.9700, 37.5535, 126.9745, 37.5570), 'overture-seoul-station.json'),
    'coex': ((127.0545, 37.5090, 127.0630, 37.5150), (127.0550, 37.5095, 127.0625, 37.5145), 'overture-coex.json'),
    'haeundae': ((129.1550, 35.1570, 129.1640, 35.1640), (129.1555, 35.1575, 129.1635, 35.1635), 'overture-haeundae.json'),
    'seomyeon': ((129.0560, 35.1530, 129.0630, 35.1590), (129.0565, 35.1535, 129.0625, 35.1585), 'overture-seomyeon.json'),
    'dongseongno': ((128.5910, 35.8650, 128.5990, 35.8720), (128.5915, 35.8655, 128.5985, 35.8715), 'overture-dongseongno.json'),
    'jeonju-hanok': ((127.1480, 35.8120, 127.1570, 35.8190), (127.1485, 35.8125, 127.1565, 35.8185), 'overture-jeonju-hanok.json'),
}
REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
(W, S, E, N), KEEP, fname = AREAS[sys.argv[2] if len(sys.argv) > 2 else 'gwanghwamun']
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'gwanghwamun', fname)
kw = dict(anonymous=True, region='us-west-2')
if os.environ.get('HTTPS_PROXY'): kw['proxy_options'] = os.environ['HTTPS_PROXY']
fs = pafs.S3FileSystem(**kw)


def parts(theme):
    base = f'overturemaps-us-west-2/release/{REL}/{theme}/'
    files = [f.path for f in fs.get_file_info(pafs.FileSelector(base)) if f.path.endswith('.parquet')]

    def chk(p):
        md = pq.ParquetFile(p, filesystem=fs).metadata
        idx = {md.schema.column(i).path: i for i in range(md.num_columns)}
        hits = []
        for r in range(md.num_row_groups):
            rg = md.row_group(r)
            st = lambda n: rg.column(idx[n]).statistics
            try:
                if st('bbox.xmax').max >= W and st('bbox.xmin').min <= E and st('bbox.ymax').max >= S and st('bbox.ymin').min <= N: hits.append(r)
            except Exception:
                pass
        return p, hits
    with ThreadPoolExecutor(32) as ex:
        return [r for r in ex.map(chk, files) if r[1]]


def rows(theme, cols):
    for p, rgs in parts(theme):
        for r in pq.ParquetFile(p, filesystem=fs).read_row_groups(rgs, columns=cols).to_pylist():
            b = r['bbox']
            if b['xmax'] < W or b['xmin'] > E or b['ymax'] < S or b['ymin'] > N: continue
            yield r


def geo(g):
    g = WKB.loads(g)
    rnd = lambda cs: [[round(y, 7), round(x, 7)] for x, y in cs]
    if g.geom_type == 'Point': return {'t': 'pt', 'c': rnd(g.coords)[0]}
    if g.geom_type == 'LineString': return {'t': 'line', 'c': rnd(g.coords)}
    if g.geom_type == 'Polygon': return {'t': 'poly', 'c': rnd(g.exterior.coords), 'holes': [rnd(h.coords) for h in g.interiors]}
    if g.geom_type.startswith('Multi'): return {'t': 'multi', 'parts': [geo(x.wkb) for x in g.geoms]}
    return None


out = {'source': f'Overture Maps {REL} (OpenStreetMap contributors, ODbL)', 'bbox': [W, S, E, N]}
spec = {
    'land_use': ('theme=base/type=land_use', ['id', 'geometry', 'bbox', 'names', 'class', 'subtype']),
    'land': ('theme=base/type=land', ['id', 'geometry', 'bbox', 'names', 'class', 'subtype']),
    'water': ('theme=base/type=water', ['id', 'geometry', 'bbox', 'names', 'class', 'subtype']),
    'infra': ('theme=base/type=infrastructure', ['id', 'geometry', 'bbox', 'names', 'class', 'subtype']),
    'segments': ('theme=transportation/type=segment', ['id', 'geometry', 'bbox', 'names', 'class', 'subtype']),
    'buildings': ('theme=buildings/type=building', ['id', 'geometry', 'bbox', 'names', 'class', 'height']),
}
for k, (theme, cols) in spec.items():
    out[k] = []
    for r in rows(theme, cols):
        e = {c: r[c] for c in cols if c not in ('geometry', 'bbox', 'names')}
        e['name'] = (r.get('names') or {}).get('primary')
        e['g'] = geo(r['geometry'])
        out[k].append(e)
    print(k, len(out[k]))
# 광장 생성기에 쓰는 것만 남긴다 (저장소 크기): 광장 일대 상자 안 면, 점
def keep(k, e):
    g = e['g']
    if g is None: return False
    if k == 'segments' and e.get('subtype') != 'road' or k == 'water' and e.get('class') not in ('fountain', 'stream', 'canal', 'river'): return False
    if k == 'land' and e.get('subtype') != 'tree': return False
    cs = [g['c']] if g['t'] == 'pt' else (g['c'] if g['t'] != 'multi' else [c for p in g['parts'] for c in p.get('c', [])])
    la = sum(c[0] for c in cs) / len(cs); lo = sum(c[1] for c in cs) / len(cs)
    return KEEP[0] <= lo <= KEEP[2] and KEEP[1] <= la <= KEEP[3]
for k in list(out):
    if isinstance(out[k], list) and k != 'bbox': out[k] = [e for e in out[k] if keep(k, e)]
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
