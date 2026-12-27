# Areas without utility poles, where the power lines were laid under the streets from the start -> public/props/underground-areas.js
# Which places: new towns and large planned districts. The notice on burying lines (law.go.kr/LSW/flDownload.do?flSeq=168893013, article 2)
#   leaves out districts "built with underground lines from the start", such as new housing and industrial sites. Songdo and the new city
#   of Sejong are at 100 %; Bundang, Ilsan, Pyeongchon, Sanbon and Jungdong were laid that way too (namu.wiki, 전선 지중화 and 지중화구간).
#   Myeong-dong: photographs of its lanes show no wires, and 90.2 % of the lines of Jung-gu are underground, the most in Seoul
#   (sijung.co.kr/news/articleView.html?idxno=444111).
# Estimates (추정): that a whole dong of the list is free of poles, and the outlines written by hand (BOX), where the source has no dong.
#   Districts that share their dong with an old village are left out, so that its lanes keep their poles.
# Source of the outlines: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/build-underground-areas.py [release]
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely
from shapely.geometry import Polygon
from shapely.ops import unary_union

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
O = json.load(open('public/chunks/manifest.json'))['origin']
# name: (west, south, east, north) the dongs must lie in, dongs
DONG = {
    'Ilsan': ((126.72, 37.62, 126.81, 37.70), '마두1동 마두2동 백석1동 백석2동 장항2동 주엽1동 주엽2동 대화동 정발산동 일산3동'),
    'Hwajeong': ((126.81, 37.62, 126.85, 37.65), '화정1동 화정2동'),
    'Pyeongchon': ((126.93, 37.36, 126.99, 37.41), '귀인동 갈산동 범계동 부림동 부흥동 달안동 평안동 평촌동 신촌동'),
    'Sanbon': ((126.90, 37.33, 126.95, 37.38), '광정동 궁내동 수리동 재궁동 오금동 산본2동'),
    'Songdo': ((126.55, 37.33, 126.69, 37.43), '송도1동 송도2동 송도3동 송도4동 송도5동'),
    'Cheongna': ((126.57, 37.49, 126.68, 37.57), '청라1동 청라2동 청라3동'),
    'Dongtan': ((127.03, 37.13, 127.16, 37.24), '동탄1동 동탄2동 동탄3동 동탄4동 동탄5동 동탄6동 동탄7동 동탄8동 동탄9동'),
    'Unjeong': ((126.69, 37.68, 126.79, 37.75), '운정1동 운정2동 운정3동'),
    'Hangang': ((126.60, 37.62, 126.70, 37.67), '구래동 마산동'),
    'Misa, Gamil': ((127.14, 37.48, 127.23, 37.59), '미사1동 미사2동 미사3동 감일동'),
    'Wirye': ((127.11, 37.45, 127.18, 37.50), '위례동'),
    'Dasan, Byeollae': ((127.08, 37.57, 127.19, 37.69), '다산1동 다산2동 별내동'),
    'Okjeong': ((127.05, 37.79, 127.13, 37.85), '옥정1동 옥정2동'),
    'Baegot': ((126.68, 37.34, 126.75, 37.40), '배곧1동 배곧2동'),
    'Seoul': ((126.79, 37.45, 127.16, 37.67), '가양1동 진관동 오륜동'),
    'Iljik': ((126.86, 37.40, 126.91, 37.44), '일직동'),
    'Sejong': ((127.19, 36.44, 127.34, 36.55), '고운동 아름동 종촌동 도담동 나성동 새롬동 다정동 한솔동 보람동 대평동 소담동 반곡동 집현동 합강동 해밀동 산울동 다솜동 누리동 한별동 세종동 용호동'),
    'Daejeon': ((127.27, 36.28, 127.43, 36.45), '둔산1동 둔산2동 둔산3동 만년동 월평2동 월평3동 노은2동 노은3동 관평동 원신흥동 도안동'),
    'Gwangju': ((126.79, 35.12, 126.87, 35.22), '치평동 수완동'),
    'Haeundae': ((129.15, 35.15, 129.21, 35.19), '좌1동 좌2동 좌3동 좌4동'),
    'Buldang': ((127.08, 36.79, 127.13, 36.83), '불당동'),
    'Jinju': ((128.11, 35.15, 128.18, 35.21), '충무공동'),
}
# name: outline as lon, lat
BOX = {
    'Yeouido': [126.913, 37.5325, 126.947, 37.5325, 126.947, 37.5175, 126.913, 37.5175],
    # between Namdaemun-ro, Eulji-ro, Samil-daero and Toegye-ro
    'Myeong-dong': [126.98185, 37.56585, 126.9867, 37.5663, 126.9871, 37.5644, 126.98665, 37.5613, 126.9817, 37.5607, 126.9812, 37.5617],
    'Bundang': [127.1045, 37.4135, 127.146, 37.4135, 127.146, 37.366, 127.125, 37.336, 127.103, 37.336, 127.1, 37.362],
    'Pangyo': [127.089, 37.4135, 127.1185, 37.4135, 127.115, 37.383, 127.093, 37.383],
    'Jungdong': [126.7475, 37.512, 126.7785, 37.512, 126.7785, 37.4935, 126.7475, 37.4935],
    'Gwanggyo': [127.038, 37.307, 127.07, 37.307, 127.07, 37.279, 127.045, 37.279, 127.038, 37.289],
    'Yeongtong': [127.0565, 37.262, 127.082, 37.262, 127.082, 37.2455, 127.0565, 37.2455],
    'Hangang east': [126.655, 37.66, 126.692, 37.66, 126.692, 37.6365, 126.655, 37.6365],
    'Geomdan': [126.692, 37.609, 126.722, 37.609, 126.722, 37.579, 126.692, 37.579],
}
xz = lambda lon, lat: ((lon - O['lon']) * O['kx'], (O['lat'] - lat) * O['kz'])

want = {n for _, s in DONG.values() for n in s.split()}
table = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=divisions/type=division_area/', filesystem=pafs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet') \
    .to_table(filter=(ds.field('country') == 'KR') & (ds.field('class') == 'land') & ds.field('subtype').isin(['locality', 'neighborhood']), columns=['names', 'geometry']).to_pylist()
dongs = [(r['names']['primary'], shapely.from_wkb(r['geometry'])) for r in table if r['names'] and r['names']['primary'] in want]
out, missing = [], []
def put(name, shape):
    n = 0
    for p in getattr(shape, 'geoms', [shape]):
        p = Polygon(p.exterior).simplify(20)
        if p.area < 20000: continue
        c = [round(v) for q in list(p.exterior.coords)[:-1] for v in q]
        out.append((name, c)); n += 1
    print(name, n, 'outlines', round(shape.area / 1e6, 2), 'km2')
for name, ((w, s, e, n), list_) in DONG.items():
    parts = []
    for d in list_.split():
        hit = [g for k, g in dongs if k == d and w < g.representative_point().x < e and s < g.representative_point().y < n]
        if not hit: missing.append(f'{name} {d}')
        parts += [shapely.transform(g, lambda a: [xz(*q) for q in a]) for g in hit]
    if parts: put(name, unary_union([p.buffer(3) for p in parts]).buffer(-3))
for name, b in BOX.items(): put(name, Polygon([xz(b[i], b[i + 1]) for i in range(0, len(b), 2)]))
if missing: print('not found:', ', '.join(missing))

with open('public/props/underground-areas.js', 'w') as f:
    f.write('// Made by scripts/build-underground-areas.py (sources, estimates and how to add a place: there). Do not edit by hand.\n'
            '// Outlines of new towns, planned districts and Myeong-dong, whose lines lie under the streets: x, z in metres, first corner, then steps.\n'
            '// Overture Maps Foundation, OpenStreetMap contributors (ODbL).\nexport const AREAS = [\n')
    for name, c in out:
        d = c[:2] + [c[i] - c[i - 2] for i in range(2, len(c))]
        f.write(f"  '{','.join(map(str, d))}', // {name}\n")
    f.write('];\n'
            'const list = AREAS.map(s => {\n'
            "  const P = s.split(',').map(Number), b = [Infinity, Infinity, -Infinity, -Infinity];\n"
            '  for (let i = 0; i < P.length; i++) { if (i > 1) P[i] += P[i - 2]; b[i & 1] = Math.min(b[i & 1], P[i]); b[2 + (i & 1)] = Math.max(b[2 + (i & 1)], P[i]); }\n'
            '  return { P, b };\n});\n'
            '/** true where no utility pole stands because the district was built with its lines underground */\n'
            'export function underground(x, z) {\n'
            '  for (const { P, b } of list) {\n'
            '    if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue;\n'
            '    let c = false;\n'
            '    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;\n'
            '    if (c) return true;\n  }\n  return false;\n}\n')
