"""성곽 파이프라인 설정 (fetch_overture_citywall, prepare_citywall, gen_citywall, apply_citywall_meta 공용).
환경변수 WALL로 고른다 (기본 hanyang). kr: 서울 밖 (전국 매크로 도로, kr 히어로 표시)."""
import os

WALLS = {
    'hanyang': {'src': 'data/palaces/hanyang-wall.json', 'prefix': 'hanyang-wall-', 'build': 'build/citywall',
                'center': (37.5710, 126.9850), 'bbox': (126.940, 37.540, 127.025, 37.602), 'innerSkip': 1200,
                'label': '한양도성 성곽 {}구간', 'kr': False, 'stone': 'hanyang-wall-stone'},
    # 수원 화성 (1796, 둘레 약 5.7 km): Overture city_wall '화성' 선, 중심은 행궁 북동쪽 (바깥쪽 여장 판정용)
    'hwaseong': {'src': 'data/palaces/hwaseong-wall.json', 'prefix': 'kr-hwaseong-wall-', 'build': 'build/citywall-hwaseong',
                 'center': (37.2855, 127.0160), 'bbox': (127.000, 37.272, 127.030, 37.295), 'innerSkip': 0,
                 'label': '수원 화성 성곽 {}구간', 'kr': True, 'gu': '경기 수원시', 'stone': 'hanyang-wall-stone'},
}
NAME = os.environ.get('WALL', 'hanyang')
W = WALLS[NAME]
