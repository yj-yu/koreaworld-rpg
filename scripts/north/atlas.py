"""Navigation and distant skyline. Northern places never enter the Republic of Korea statistics table."""
import json
import math
from pathlib import Path
import sqlite3
import hashlib
import zlib
from collections import defaultdict
import numpy as np
import shapely as geom
from paging import encode
from grounds import green_pads
from sources import OUT, PUBLIC, LON, LAT, KX, KZ, MACRO, landmarks, country, HERITAGE

DEST = PUBLIC / 'north'


def pack(p, data):
    p.write_bytes(zlib.compress(json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode(), 9, wbits=-15))


def distant():
    blocks = defaultdict(list)
    for path in sorted(Path('roofs').glob('far_*.json')):
        _, gx, gz = path.stem.split('_')
        packet = zlib.decompress((OUT/f't_{gx}_{gz}.bin').read_bytes(), -15)
        n = 401
        a = np.frombuffer(packet, 'u1', n*n*2, 8).reshape(2, n, n)
        h = (a[0].astype('i2') + a[1].astype('i2') * 256).cumsum(0).cumsum(1) * .5
        for x, z, w, d, height, angle, roof, kind in json.loads(path.read_text()):
            if math.hypot((x - (125.75-LON)*KX), (z - (LAT-39.025)*KZ)) > 12500:
                continue
            altitude = h[max(0, min(400, round((z-int(gz)*MACRO)/40))), max(0, min(400, round((x-int(gx)*MACRO)/40)))]
            blocks[f'{x//500},{z//500}'].append([x, z, round(altitude), w, d, height, angle, roof, kind])
    pack(DEST / 'skyline.bin', blocks)


def start_map():
    # Same longitude scaling and pixel size as the original loading map.
    outline = country().simplify(.022)
    path = []
    for p in geom.get_parts(outline):
        if p.area < .0012:
            continue
        pts = [(round((lon-124.0)*80.9017, 1), round((43.25-lat)*100, 1))
               for lon, lat in p.exterior.coords]
        path.append('M'+'L'.join(f'{x:g} {z:g}' for x, z in pts[:-1])+'Z')
    (DEST / 'outline.svgpath').write_text(''.join(path)+'\n')


def pages():
    """Bundle adjacent cells without inflating neighbours. One request often covers all four layers."""
    pages, tiles, entries = [], {}, []
    for i, kind in enumerate(('t', 'r', 'rw', 'm')):
        keys = [tuple(map(int, f.stem.split('_')[1:])) for f in OUT.glob(kind + '_*.bin')]
        tiles[kind] = [v for k in sorted(keys) for v in k]
        for x, z in keys:
            # Stable spatial order inside independent groups. Rebuilding a city leaves other groups alone.
            morton = sum((((v & 7) >> b) & 1) << (2*b+j) for j, v in enumerate((x, z)) for b in range(3))
            entries.append(((x//8, z//8), morton, i, kind, x, z))
    target = 690 * 1024
    data = bytearray()
    contents = []
    def flush():
        if not contents:
            return
        name = hashlib.sha256(data).hexdigest()[:16]
        (DEST / f'p_{name}.bin').write_bytes(data)
        pages.append([name, *contents])
    group = None
    for g, _, i, kind, x, z in sorted(entries):
        blob = encode(kind, (OUT / f'{kind}_{x}_{z}.bin').read_bytes())
        if g != group or len(data)+len(blob) > target:
            flush()
            group, data, contents = g, bytearray(), []
        data.extend(blob)
        contents.extend([i, x, z, len(data)])
    flush()
    active = {f'p_{e[0]}.bin' for e in pages}
    for f in DEST.glob('p_' + '[0-9a-f]'*16 + '.bin'):
        if f.name not in active:
            f.unlink()
    return tiles, pages


def main():
    if not (OUT / 'surface.bin').is_file():
        raise ValueError('Build the full terrain before the atlas')
    DEST.mkdir(exist_ok=True)
    (DEST / 'surface.bin').write_bytes((OUT / 'surface.bin').read_bytes())
    db = sqlite3.connect('north.sqlite')
    # One search result per structure, even for a replacement like Taedong Gate.
    custom = {s['key'] for s in HERITAGE}
    sites = [a for a, p in landmarks(db) if a['key'] not in custom]
    for site in HERITAGE:
        place = {k: v for k, v in site.items() if k not in ('exclude', 'ways', 'trim')}
        sites.append(dict(place, estimated=True))
    green_pads(sites)
    # Local paths for anonymous walkers. Never part of the public directory or traffic graph.
    walks = json.loads(Path(__file__).with_name('promenades.json').read_text())
    for p in sites:
        if p['key'] in walks:
            p['walks'] = walks.pop(p['key'])
    if walks:
        raise ValueError('Unknown pedestrian site: ' + ', '.join(walks))
    cities = [[t['name'], t.get('name:en', ''), lat, lon]
              for lat, lon, tags in db.execute("""SELECT lat,lon,tags FROM features WHERE kind='point'
                        AND json_extract(tags,'$.place')='city' ORDER BY id""")
              if (t := json.loads(tags)) and t.get('name')]
    priority = '평양시 개성시 함흥시 청진시 남포시 원산시 신의주시 해주시 혜산시 강계시 라선시 사리원시'.split()
    cities.sort(key=lambda c: priority.index(c[0]) if c[0] in priority else 100)
    db.close()
    net = json.loads(Path('network.json').read_text())
    tiles, groups = pages()
    pack(DEST / 'atlas.bin', dict(country='KP', pages=groups, provinces=json.loads(Path('regions.json').read_text()),
         cities=cities, roads=net['roads'], sites=sites, tiles=tiles,
         fronts=json.loads((OUT / 'front-cells.json').read_text()),
         places=[['백두산', 'Paektu Mountain', 41.9934043, 128.0783021, 'p'],
                 ['묘향산', 'Mount Myohyang', 40.0189157, 126.3337224, 'p'],
                 ['미래과학자거리', 'Mirae Scientists Street', 38.9953, 125.7335, 'l'],
                 ['려명거리', 'Ryomyong Street', 39.0610036, 125.7587428, 'l'],
                 ['옥류교', 'Okryu Bridge', 39.0250917, 125.7613291, 'l'],
                 ['대동강', 'Taedong River', 39.01959, 125.75614, 'p'],
                 ['침촌리 철길건널목', 'Chimchon-ri Railway Crossing', 38.6079637, 125.7235521, 'l'],
                 ['평성 버스 주차장 (위치 추정)', 'Pyongsong Coach Yard (approximate location)', 39.246987791, 125.866213583, 'l'],
                 ['정평군 밭머리 원두막 (위치 추정)', 'Jongphyong Field Shelter (approximate location)', 39.798955822, 127.398494881, 'l'],
                 ['평원군 운봉리 김장마당 (위치 추정)', 'Unbong Kimchi Yard, Phyongwon (approximate location)', 39.244164766, 125.512327621, 'l'],
                 ['계남리 물가놀이터', 'Gyenam-ri Riverside Playground', 38.166387652, 125.625894032, 'l'],
                 ['함흥 신흥관', 'Sinhung Restaurant, Hamhung', 39.914012252, 127.526615675, 'l'],
                 ['평성 장수산려관', 'Jangsusan Hotel, Pyongsong', 39.247412014, 125.85928212, 'l'],
                 ['의주군 어적도 살림집 (위치 추정)', 'Eojeok Island Apartments, Uiju (approximate location)', 40.221068564, 124.529051676, 'l'],
                 ['김책역 북쪽 빨래터', 'Riverside Washing Stones, Kimchaek', 40.669624404, 129.195922955, 'l'],
                 ['길주읍 북쪽 개울다리 (위치 추정)', 'Stream Bridge North of Kilju (approximate location)', 40.9824613, 129.323728046, 'l'],
                 ['김책시장 북쪽 기와골목', 'Tiled Lane, Kimchaek', 40.674811821, 129.180690249, 'l'],
                 ['청진청년공원 호수', 'Chongjin Youth Park Lake', 41.781728235, 129.803685313, 'l'],
                 ['청진해수욕장', 'Chongjin Beach', 41.779218773, 129.809121327, 'l'],
                 ['신안주청년역', 'Sinanju Chongnyon Station', 39.601709734, 125.604010494, 'l'],
                 ['라진 해안공원', 'Haean Park, Rajin', 42.243789914, 130.301806734, 'l'],
                 ['대홍단 감자밭', 'Potato Fields, Taehongdan', 42.013001718, 128.851070906, 'l'],
                 ['신도군 비단섬 갈대밭 (위치 추정)', 'Reed beds on Pidan Island, Sindo (approximate location)', 39.822699776, 124.227759186, 'l'],
                 ['만포 포상 농로', 'Posang Farm Track, Manpo', 41.072733138, 126.126214607, 'l'],
                 ['만포 강변마을', 'Manpo Riverside Village', 41.11026011, 126.194708938, 'l'],
                 ['해주려관', 'Haeju Hotel', 38.041602031, 125.707290939, 'l'],
                 ['해주 태봉각', 'Taebong Pavilion, Haeju', 38.042294682, 125.702691291, 'l'],
                 ['라진 청록색 상가 (위치 추정)', 'Turquoise Shops, Rajin (approximate location)', 42.250956963, 130.300222939, 'l'],
                 ['회령 음식점거리', 'Hoeryong Food Street', 42.43003202, 129.7605707, 'l'],
                 ['세포등판 목장 (위치 추정)', 'Sepho Tableland Farm (approximate location)', 38.582621294, 127.356080264, 'l'],
                 ['개성 북안동 기와골목', 'Buk-an-dong Tiled Alley, Kaesong', 37.975091798, 126.551779959, 'l'],
                 ['락원군 어촌문화주택지구', 'Fishing Village Housing District, Ragwon County', 39.893016449, 127.820205417, 'l'],
                 ['부전고원 배추밭길 (위치 추정)', 'Pujon Highlands Cabbage Fields (approximate location)', 40.524138576, 127.675096849, 'l'],
                 ['평양 혁신역 출근길', 'Morning at Hyoksin Station, Pyongyang', 39.048690226, 125.74033031, 'l'],
                 ['강계 석현 무궤도전차 종점', 'Sokhyon trolleybus terminus, Kanggye', 40.930193521, 126.609152066, 'l'],
                 ['강계 장자강 선착장 (위치 추정)', 'Jangja River Landing, Kanggye (approximate location)', 40.967861834, 126.588704002, 'l'],
                 ['양덕 온정리 붉은지붕길 (위치 추정)', 'Red Roof Lane, Onjong-ri, Yangdok (approximate location)', 39.204861875, 126.820572106, 'l'],
                 ['강령군 등암리 은정차밭 (위치 추정)', 'Unjong tea fields, Tungam-ri, Kangryong (approximate location)', 37.727257667, 125.354231484, 'l'],
                 ['개성 고려박물관 옆 인삼밭', 'Ginseng field by the Koryo Museum, Kaesong', 37.991496636, 126.571815794, 'l'],
                 ['단천시 금골1동 비탈길 (위치 추정)', 'Kumgol 1-dong hillside, Tanchon (approximate location)', 40.929376675, 128.816336791, 'l'],
                 ['해칠보 민박마을 (위치 추정)', 'Haechilbo homestay village (approximate location)', 41.033350368, 129.716767995, 'l'],
                 ['고원읍 고원상점거리 (위치 추정)', 'Kowon shop street (approximate location)', 39.44066725, 127.245911711, 'l'],
                 ['평성 운흥리 평안남도양묘장 (위치 추정)', 'South Phyongan Tree Nursery in Unhung-ri (approximate location)', 39.353878592, 125.851537872, 'l'],
                 ['원산 명사십리역', 'Myongsasimni Station, Wonsan', 39.152797114, 127.483923478, 'l'],
                 ['과일군 송곡리 과수원', 'Songgok-ri Orchard, Kwail County', 38.417192776, 124.969816504, 'l'],
                 ['청진 사봉 전차정류장', 'Sabong tram stop, Chongjin', 41.759145156, 129.73899719, 'l'],
                 ['만포 문악동 농로', 'Munak Farm Lane, Manpo', 41.210740278, 126.312240961, 'l'],
                 ['황주 양봉장 (위치 추정)', 'Hwangju apiary (estimated location)', 38.7021808, 125.77274076, 'l'],
                 ['통천 종합상점', 'Tongchon Department Store', 38.954053712, 127.890905768, 'l'],
                 ['락산 바닷마을', 'Raksan coastal village', 42.124281253, 130.187579296, 'l'],
                 ['보천보 옛거리 (위치 추정)', 'Old street in Pochonbo (estimated location)', 41.520011304, 128.300241879, 'l'],
                 ['신천군 송오리 탈곡마당 (위치 추정)', 'Songo-ri threshing yard, Sinchon (estimated location)', 38.359413448, 125.526674867, 'l'],
                 ['정주청년체육관', 'Jongju Youth Gymnasium', 39.689081729, 125.208150805, 'l'],
                 ['창광음식점거리', 'Changgwang Restaurant Street', 39.01082334, 125.737485644, 'l'],
                 ['순천 풍덕리 살림집 (위치 추정)', 'Phungdok-ri Homes, Sunchon (approximate location)', 39.365481752, 125.900573348, 'l'],
                 ['삼지연 베개봉스키장', 'Pegaebong Ski Centre, Samjiyon', 41.803301519, 128.307018224, 'l'],
                 ['태천읍 중심거리', 'Taechon Avenue', 39.917024946, 125.495838978, 'l'],
                 ['덕천 사슴골분교 (위치 추정)', 'Sasumgol Branch School, Tokchon (approximate location)', 39.772860131, 126.373952026, 'l'],
                 ['창성각 앞골목 (위치 추정)', 'Changsonggak restaurant lane (approximate location)', 40.450917098, 125.215364509, 'l'],
                 ['금야읍 강냉이밭길 (위치 추정)', 'Maize lane in Kumya (approximate location)', 39.548100631, 127.21743303, 'l'],
                 ['순천 련포동 기와골목 (위치 추정)', 'Tiled lane in Ryonpho-dong, Sunchon (approximate location)', 39.440678802, 125.963094611, 'l'],
                 ['라선시 라진시장', 'Rajin Market, Rason', 42.251689075, 130.314501101, 'l'],
                 ['안변군 천삼리 감나무길 (위치 추정)', 'Persimmon lane in Chonsam-ri, Anbyon (approximate location)', 39.067535584, 127.48790571, 'l'],
                 ['라진 어촌길', 'Rajin Fishing Village Lane', 42.200861441, 130.31426363, 'l'],
                 ['단천청년역', 'Tanchon Chongnyon Station', 40.454247821, 128.90547035, 'l'],
                 ['무산군 종합봉사소 (위치 추정)', 'Musan County Service Centre (approximate location)', 42.229087772, 129.214930212, 'l'],
                 ['라진 바닷가 부두', 'Rajin Waterfront Landing', 42.199790091, 130.310082746, 'l'],
                 ['함흥 마전해수욕장', 'Majon Beach, Hamhung', 39.82943368, 127.681368344, 'l'],
                 ['신포시 바다가양식사업소', 'Sinpho City Offshore Farm', 40.032381675, 128.141625393, 'l'],
                 ['비파 유람선 선착장', 'Bipa Sightseeing Pier', 42.301578082, 130.395047606, 'l'],
                 ['무산시장', 'Musan Market', 42.228591032, 129.223669563, 'l'],
                 ['신의주 무수식료상점', 'Musu Food Store, Sinuiju', 40.097555027, 124.388074927, 'l'],
                 ['신의주 위화도 하단동 상가', 'Hadan Shops, Wihwa Island', 40.126603652, 124.404740562, 'l'],
                 ['개풍군 논길 (위치 추정)', 'Paddy Lane, Kaepung (approximate location)', 37.796304371, 126.643418105, 'l'],
                 ['개성 림한리 살림집', 'Rimhan-ri Homes, Kaesong', 37.805847563, 126.63781584, 'l'],
                 ['신의주 위화도 온실농장', 'Wihwa Greenhouses, Sinuiju', 40.130100417, 124.419984233, 'l'],
                 ['삼지연 청봉거리', 'Chongbong Street, Samjiyon', 41.799578708, 128.320460514, 'l'],
                 ['은파군 대청리 살림집', 'Taechong-ri Houses, Unpha County', 38.435678695, 125.793341759, 'l'],
                 ['광량만염전', 'Kwangnyang Bay Salt Pans', 38.814936233, 125.214779029, 'l'],
                 ['룡림읍 장자강 살림집 (위치 추정)', 'Jangja River flats in Ryongrim (estimated location)', 40.541155006, 126.64998826, 'l'],
                 ['금천군 강북리 붉은지붕길 (위치 추정)', 'Red roofs in Kangbuk-ri, Kumchon (estimated location)', 38.065812472, 126.405565861, 'l'],
                 ['희천려관', 'Huichon Hotel', 40.192203596, 126.243351735, 'l'],
                 ['개성 서쪽 강냉이 건조마당 (위치 추정)', 'Maize drying yard west of Kaesong (approximate location)', 37.964247917, 126.478055137, 'l'],
                 ['청산리 남서쪽 학교', 'School southwest of Chongsan-ri', 38.902299083, 125.48266821, 'l'],
                 ['청산리 청산상점', 'Chongsan Store, Chongsan-ri', 38.928184038, 125.504230028, 'l'],
                 ['원산 연유판매소 (외관 추정)', 'Wonsan Fuel Station (estimated exterior)', 39.139393168, 127.382172495, 'l'],
                 ['사리원 문명 연유판매소', 'Sariwon Munmyong Fuel Station', 38.531009145, 125.739045751, 'l'],
                 ['함흥 생선국집과 배추 수레 (위치 추정)', 'Hamhung Fish Soup Shop and Cabbage Cart (approximate location)', 39.909248467, 127.538968476, 'l'],
                 ['온성 남양농장', 'Namyang Farm, Onsong', 42.946002163, 129.853610123, 'l'],
                 ['송학리 농촌마을', 'Songhak-ri Farm Village', 42.388503286, 129.509922254, 'l'],
                 ['중평 농장마을', 'Jungphyong Farm Village', 41.564075654, 129.615878443, 'l'],
                 ['중평남새온실농장', 'Jungphyong Vegetable Greenhouse Farm', 41.553653312, 129.633247791, 'l'],
                 ['련포 농장마을', 'Ryonpho Farm Village', 39.801859714, 127.530667443, 'l'],
                 ['련포온실농장', 'Ryonpho Greenhouse Farm', 39.7931621, 127.524459558, 'l'],
                 ['안변 상음리 부근 논길', 'Paddy Path near Sangum-ri, Anbyon', 39.143354776, 127.604720511, 'l'],
                 ['철산 수부리 부근 논길', 'Paddy Path near Subu-ri, Cholsan', 39.760388242, 124.739877863, 'l'],
                 ['재령 삼지강농장 논판양어 (위치 추정)', 'Rice and fish at Samjigang Farm, Jaeryong (approximate location)', 38.416917366, 125.685056707, 'l'],
                 ['미곡농장', 'Migok Farm', 38.48718283, 125.737726748, 'l'],
                 ['고산과수종합농장', 'Kosan Combined Fruit Farm', 38.867504804, 127.456078199, 'l'],
                 ['장천리 농장마을', 'Jangchon-ri Farm Village', 38.987054484, 125.843096524, 'l']]))
    start_map()
    distant()
    summary = dict(buildings=json.loads(Path('buildings.json').read_text()), streets=net['totals'],
                   validation=json.loads(Path('validation.json').read_text()))
    Path('coverage.json').write_text(json.dumps(summary, indent=2) + '\n')
    print(len(cities), 'cities', len(sites), 'landmarks', sum(p.stat().st_size for p in DEST.glob('*.bin')), 'bytes')


if __name__ == '__main__':
    main()
