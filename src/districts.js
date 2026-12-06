// 서울특별시 25개 자치구 메타데이터 및 대표 스폰/랜드마크 좌표 (T07 전역 확장 기준)
export const SEOUL_ORIGIN = {
  lat: 37.5665,
  lon: 126.9780,
  kx: 111320 * Math.cos(37.5665 * Math.PI / 180),
  kz: 110950,
};

export const SEOUL_DISTRICTS = [
  { code: '11620', name: '관악구', en: 'Gwanak-gu', lat: 37.4784, lon: 126.9516, bbox: [37.432, 126.894, 37.498, 126.993], status: 'enriched' },
  { code: '11680', name: '강남구', en: 'Gangnam-gu', lat: 37.5172, lon: 127.0473, bbox: [37.460, 127.026, 37.535, 127.120], status: 'enriched' },
  { code: '11650', name: '서초구', en: 'Seocho-gu', lat: 37.4837, lon: 127.0324, bbox: [37.425, 126.975, 37.515, 127.058], status: 'enriched' },
  { code: '11710', name: '송파구', en: 'Songpa-gu', lat: 37.5145, lon: 127.1059, bbox: [37.465, 127.065, 37.542, 127.165], status: 'enriched' },
  { code: '11560', name: '영등포구', en: 'Yeongdeungpo-gu', lat: 37.5264, lon: 126.8963, bbox: [37.485, 126.875, 37.555, 126.950], status: 'enriched' },
  { code: '11170', name: '용산구', en: 'Yongsan-gu', lat: 37.5326, lon: 126.9905, bbox: [37.508, 126.945, 37.556, 127.018], status: 'enriched' },
  { code: '11110', name: '종로구', en: 'Jongno-gu', lat: 37.5730, lon: 126.9794, bbox: [37.5688, 126.950, 37.632, 127.022], status: 'enriched' },
  { code: '11140', name: '중구', en: 'Jung-gu', lat: 37.5641, lon: 126.9979, bbox: [37.548, 126.960, 37.569, 127.025], status: 'enriched' },
  { code: '11440', name: '마포구', en: 'Mapo-gu', lat: 37.5663, lon: 126.9018, bbox: [37.535, 126.865, 37.588, 126.965], status: 'enriched' },
  { code: '11200', name: '성동구', en: 'Seongdong-gu', lat: 37.5633, lon: 127.0371, bbox: [37.534, 127.008, 37.575, 127.072], status: 'enriched' },
  { code: '11590', name: '동작구', en: 'Dongjak-gu', lat: 37.5124, lon: 126.9393, bbox: [37.478, 126.905, 37.518, 126.985], status: 'enriched' },
  { code: '11215', name: '광진구', en: 'Gwangjin-gu', lat: 37.5385, lon: 127.0823, bbox: [37.522, 127.055, 37.572, 127.115], status: 'enriched' },
  { code: '11230', name: '동대문구', en: 'Dongdaemun-gu', lat: 37.5744, lon: 127.0396, bbox: [37.560, 127.022, 37.608, 127.078], status: 'enriched' },
  { code: '11350', name: '노원구', en: 'Nowon-gu', lat: 37.6542, lon: 127.0568, bbox: [37.615, 127.042, 37.695, 127.105], status: 'enriched' },
  { code: '11410', name: '서대문구', en: 'Seodaemun-gu', lat: 37.5791, lon: 126.9368, bbox: [37.555, 126.905, 37.605, 126.970], status: 'enriched' },
  { code: '11290', name: '성북구', en: 'Seongbuk-gu', lat: 37.5894, lon: 127.0167, bbox: [37.575, 126.980, 37.628, 127.068], status: 'enriched' },
  { code: '11500', name: '강서구', en: 'Gangseo-gu', lat: 37.5510, lon: 126.8495, bbox: [37.528, 126.765, 37.595, 126.885], status: 'enriched' },
  { code: '11530', name: '구로구', en: 'Guro-gu', lat: 37.4954, lon: 126.8874, bbox: [37.475, 126.820, 37.515, 126.905], status: 'enriched' },
  { code: '11545', name: '금천구', en: 'Geumcheon-gu', lat: 37.4569, lon: 126.8955, bbox: [37.435, 126.875, 37.488, 126.925], status: 'enriched' },
  { code: '11470', name: '양천구', en: 'Yangcheon-gu', lat: 37.5169, lon: 126.8664, bbox: [37.500, 126.825, 37.548, 126.888], status: 'enriched' },
  { code: '11380', name: '은평구', en: 'Eunpyeong-gu', lat: 37.6027, lon: 126.9291, bbox: [37.578, 126.888, 37.652, 126.968], status: 'enriched' },
  { code: '11305', name: '강북구', en: 'Gangbuk-gu', lat: 37.6396, lon: 127.0257, bbox: [37.610, 126.982, 37.668, 127.050], status: 'enriched' },
  { code: '11320', name: '도봉구', en: 'Dobong-gu', lat: 37.6688, lon: 127.0471, bbox: [37.640, 127.015, 37.700, 127.062], status: 'enriched' },
  { code: '11260', name: '중랑구', en: 'Jungnang-gu', lat: 37.6066, lon: 127.0927, bbox: [37.572, 127.072, 37.624, 127.118], status: 'enriched' },
  { code: '11740', name: '강동구', en: 'Gangdong-gu', lat: 37.5301, lon: 127.1238, bbox: [37.515, 127.115, 37.575, 127.185], status: 'enriched' },
];

// 서울 25개 자치구 전역 대표 법정/행정동 지명 (HUD · 미니맵 · 초성 검색 보강)
export const SEOUL_DONGS = [
  // 관악구
  { name: '봉천동', gu: '관악구', lat: 37.4823, lon: 126.9478 },
  { name: '신림동', gu: '관악구', lat: 37.4846, lon: 126.9294 },
  { name: '남현동', gu: '관악구', lat: 37.4748, lon: 126.9765 },
  { name: '대학동', gu: '관악구', lat: 37.4705, lon: 126.9372 },
  { name: '청룡동', gu: '관악구', lat: 37.4792, lon: 126.9415 },
  // 강남구
  { name: '역삼동', gu: '강남구', lat: 37.5007, lon: 127.0365 },
  { name: '삼성동', gu: '강남구', lat: 37.5140, lon: 127.0565 },
  { name: '대치동', gu: '강남구', lat: 37.4995, lon: 127.0580 },
  { name: '논현동', gu: '강남구', lat: 37.5112, lon: 127.0285 },
  { name: '압구정동', gu: '강남구', lat: 37.5270, lon: 127.0285 },
  { name: '청담동', gu: '강남구', lat: 37.5245, lon: 127.0490 },
  { name: '개포동', gu: '강남구', lat: 37.4820, lon: 127.0640 },
  { name: '수서동', gu: '강남구', lat: 37.4875, lon: 127.1015 },
  { name: '신사동', gu: '강남구', lat: 37.5235, lon: 127.0225 },
  { name: '도곡동', gu: '강남구', lat: 37.4905, lon: 127.0435 },
  // 서초구
  { name: '서초동', gu: '서초구', lat: 37.4920, lon: 127.0155 },
  { name: '반포동', gu: '서초구', lat: 37.5045, lon: 127.0010 },
  { name: '잠원동', gu: '서초구', lat: 37.5155, lon: 127.0140 },
  { name: '방배동', gu: '서초구', lat: 37.4810, lon: 126.9935 },
  { name: '양재동', gu: '서초구', lat: 37.4795, lon: 127.0365 },
  // 송파구
  { name: '잠실동', gu: '송파구', lat: 37.5115, lon: 127.0865 },
  { name: '신천동', gu: '송파구', lat: 37.5165, lon: 127.1025 },
  { name: '석촌동', gu: '송파구', lat: 37.5045, lon: 127.1045 },
  { name: '방이동', gu: '송파구', lat: 37.5145, lon: 127.1225 },
  { name: '가락동', gu: '송파구', lat: 37.4965, lon: 127.1185 },
  { name: '문정동', gu: '송파구', lat: 37.4860, lon: 127.1225 },
  // 영등포구
  { name: '여의도동', gu: '영등포구', lat: 37.5245, lon: 126.9245 },
  { name: '영등포동', gu: '영등포구', lat: 37.5180, lon: 126.9065 },
  { name: '당산동', gu: '영등포구', lat: 37.5325, lon: 126.9020 },
  { name: '문래동', gu: '영등포구', lat: 37.5175, lon: 126.8950 },
  { name: '신길동', gu: '영등포구', lat: 37.5060, lon: 126.9150 },
  // 용산구
  { name: '이태원동', gu: '용산구', lat: 37.5345, lon: 126.9945 },
  { name: '한남동', gu: '용산구', lat: 37.5355, lon: 127.0065 },
  { name: '청파동', gu: '용산구', lat: 37.5475, lon: 126.9685 },
  { name: '이촌동', gu: '용산구', lat: 37.5220, lon: 126.9735 },
  { name: '후암동', gu: '용산구', lat: 37.5505, lon: 126.9795 },
  { name: '동자동', gu: '용산구', lat: 37.5528, lon: 126.9718 },
  { name: '갈월동', gu: '용산구', lat: 37.5468, lon: 126.9722 },
  { name: '남영동', gu: '용산구', lat: 37.5418, lon: 126.9735 },
  // 종로구
  { name: '청운동', gu: '종로구', lat: 37.5865, lon: 126.9700 },
  { name: '청운효자동', gu: '종로구', lat: 37.5842, lon: 126.9708 },
  { name: '사직동', gu: '종로구', lat: 37.5738, lon: 126.9732 },
  { name: '삼청동', gu: '종로구', lat: 37.5835, lon: 126.9820 },
  { name: '가회동', gu: '종로구', lat: 37.5825, lon: 126.9850 },
  { name: '인사동', gu: '종로구', lat: 37.5740, lon: 126.9850 },
  { name: '이화동', gu: '종로구', lat: 37.5768, lon: 127.0045 },
  { name: '혜화동', gu: '종로구', lat: 37.5860, lon: 127.0015 },
  { name: '평창동', gu: '종로구', lat: 37.6065, lon: 126.9675 },
  { name: '부암동', gu: '종로구', lat: 37.5920, lon: 126.9635 },
  { name: '창신동', gu: '종로구', lat: 37.5750, lon: 127.0125 },
  // 중구
  { name: '소공동', gu: '중구', lat: 37.5645, lon: 126.9785 },
  { name: '명동', gu: '중구', lat: 37.5610, lon: 126.9860 },
  { name: '필동', gu: '중구', lat: 37.5605, lon: 126.9955 },
  { name: '을지로동', gu: '중구', lat: 37.5665, lon: 126.9915 },
  { name: '장충동', gu: '중구', lat: 37.5610, lon: 127.0045 },
  { name: '광희동', gu: '중구', lat: 37.5651, lon: 127.0085 },
  { name: '신당동', gu: '중구', lat: 37.5620, lon: 127.0155 },
  { name: '회현동', gu: '중구', lat: 37.5580, lon: 126.9795 },
  // 마포구
  { name: '서교동', gu: '마포구', lat: 37.5545, lon: 126.9215 },
  { name: '연남동', gu: '마포구', lat: 37.5625, lon: 126.9245 },
  { name: '합정동', gu: '마포구', lat: 37.5495, lon: 126.9135 },
  { name: '상암동', gu: '마포구', lat: 37.5775, lon: 126.8905 },
  { name: '공덕동', gu: '마포구', lat: 37.5465, lon: 126.9520 },
  { name: '망원동', gu: '마포구', lat: 37.5565, lon: 126.9065 },
  { name: '아현동', gu: '마포구', lat: 37.5572, lon: 126.9562 },
  { name: '도화동', gu: '마포구', lat: 37.5415, lon: 126.9482 },
  // 성동구
  { name: '성수동', gu: '성동구', lat: 37.5445, lon: 127.0555 },
  { name: '성수동', gu: '성동구', lat: 37.5440, lon: 127.0425 },
  { name: '왕십리동', gu: '성동구', lat: 37.5615, lon: 127.0375 },
  { name: '옥수동', gu: '성동구', lat: 37.5410, lon: 127.0175 },
  { name: '금호동', gu: '성동구', lat: 37.5495, lon: 127.0195 },
  { name: '행당동', gu: '성동구', lat: 37.5585, lon: 127.0320 },
  { name: '사근동', gu: '성동구', lat: 37.5605, lon: 127.0462 },
  { name: '응봉동', gu: '성동구', lat: 37.5528, lon: 127.0338 },
  // 동작구
  { name: '노량진동', gu: '동작구', lat: 37.5135, lon: 126.9415 },
  { name: '상도동', gu: '동작구', lat: 37.5015, lon: 126.9465 },
  { name: '사당동', gu: '동작구', lat: 37.4820, lon: 126.9775 },
  { name: '사당동', gu: '동작구', lat: 37.4775, lon: 126.9815 },
  { name: '흑석동', gu: '동작구', lat: 37.5065, lon: 126.9615 },
  { name: '대방동', gu: '동작구', lat: 37.5088, lon: 126.9265 },
  { name: '신대방동', gu: '동작구', lat: 37.4935, lon: 126.9155 },
  // 광진구
  { name: '화양동', gu: '광진구', lat: 37.5415, lon: 127.0715 },
  { name: '자양동', gu: '광진구', lat: 37.5345, lon: 127.0755 },
  { name: '구의동', gu: '광진구', lat: 37.5415, lon: 127.0885 },
  { name: '광장동', gu: '광진구', lat: 37.5475, lon: 127.1035 },
  { name: '능동', gu: '광진구', lat: 37.5510, lon: 127.0815 },
  { name: '군자동', gu: '광진구', lat: 37.5540, lon: 127.0730 },
  { name: '중곡동', gu: '광진구', lat: 37.5635, lon: 127.0835 },
  // 동대문구
  { name: '회기동', gu: '동대문구', lat: 37.5905, lon: 127.0550 },
  { name: '전농동', gu: '동대문구', lat: 37.5790, lon: 127.0580 },
  { name: '청량리동', gu: '동대문구', lat: 37.5845, lon: 127.0445 },
  { name: '장안동', gu: '동대문구', lat: 37.5685, lon: 127.0685 },
  { name: '제기동', gu: '동대문구', lat: 37.5795, lon: 127.0370 },
  { name: '용두동', gu: '동대문구', lat: 37.5745, lon: 127.0355 },
  { name: '휘경동', gu: '동대문구', lat: 37.5890, lon: 127.0645 },
  { name: '이문동', gu: '동대문구', lat: 37.5975, lon: 127.0630 },
  { name: '답십리동', gu: '동대문구', lat: 37.5695, lon: 127.0535 },
  // 노원구
  { name: '공릉동', gu: '노원구', lat: 37.6265, lon: 127.0745 },
  { name: '상계동', gu: '노원구', lat: 37.6575, lon: 127.0655 },
  { name: '중계동', gu: '노원구', lat: 37.6485, lon: 127.0685 },
  { name: '월계동', gu: '노원구', lat: 37.6245, lon: 127.0575 },
  { name: '하계동', gu: '노원구', lat: 37.6380, lon: 127.0680 },
  // 서대문구
  { name: '창천동', gu: '서대문구', lat: 37.5570, lon: 126.9365 },
  { name: '연희동', gu: '서대문구', lat: 37.5705, lon: 126.9330 },
  { name: '홍제동', gu: '서대문구', lat: 37.5875, lon: 126.9445 },
  { name: '남가좌동', gu: '서대문구', lat: 37.5765, lon: 126.9220 },
  { name: '현저동', gu: '서대문구', lat: 37.5745, lon: 126.9565 },
  { name: '천연동', gu: '서대문구', lat: 37.5685, lon: 126.9585 },
  { name: '충현동', gu: '서대문구', lat: 37.5605, lon: 126.9615 },
  { name: '북아현동', gu: '서대문구', lat: 37.5595, lon: 126.9525 },
  { name: '신촌동', gu: '서대문구', lat: 37.5635, lon: 126.9395 },
  { name: '홍은동', gu: '서대문구', lat: 37.5920, lon: 126.9355 },
  { name: '북가좌동', gu: '서대문구', lat: 37.5795, lon: 126.9120 },
  // 성북구
  { name: '돈암동', gu: '성북구', lat: 37.5945, lon: 127.0145 },
  { name: '길음동', gu: '성북구', lat: 37.6065, lon: 127.0245 },
  { name: '성북동', gu: '성북구', lat: 37.5945, lon: 126.9965 },
  { name: '안암동', gu: '성북구', lat: 37.5865, lon: 127.0295 },
  { name: '정릉동', gu: '성북구', lat: 37.6050, lon: 127.0080 },
  { name: '동선동', gu: '성북구', lat: 37.5930, lon: 127.0185 },
  { name: '보문동', gu: '성북구', lat: 37.5835, lon: 127.0205 },
  { name: '종암동', gu: '성북구', lat: 37.5980, lon: 127.0345 },
  { name: '장위동', gu: '성북구', lat: 37.6145, lon: 127.0465 },
  { name: '석관동', gu: '성북구', lat: 37.6105, lon: 127.0600 },
  // 강서구
  { name: '마곡동', gu: '강서구', lat: 37.5655, lon: 126.8275 },
  { name: '화곡동', gu: '강서구', lat: 37.5415, lon: 126.8425 },
  { name: '등촌동', gu: '강서구', lat: 37.5545, lon: 126.8575 },
  { name: '등촌동', gu: '강서구', lat: 37.5515, lon: 126.8635 },
  { name: '방화동', gu: '강서구', lat: 37.5755, lon: 126.8145 },
  { name: '공항동', gu: '강서구', lat: 37.5605, lon: 126.8035 },
  { name: '발산동', gu: '강서구', lat: 37.5565, lon: 126.8355 },
  { name: '가양동', gu: '강서구', lat: 37.5615, lon: 126.8545 },
  { name: '염창동', gu: '강서구', lat: 37.5475, lon: 126.8755 },
  // 구로구
  { name: '구로동', gu: '구로구', lat: 37.4955, lon: 126.8875 },
  { name: '구로동', gu: '구로구', lat: 37.4865, lon: 126.8985 },
  { name: '신도림동', gu: '구로구', lat: 37.5085, lon: 126.8905 },
  { name: '고척동', gu: '구로구', lat: 37.4985, lon: 126.8625 },
  { name: '개봉동', gu: '구로구', lat: 37.4935, lon: 126.8545 },
  { name: '구로동', gu: '구로구', lat: 37.4850, lon: 126.8960 },
  { name: '가리봉동', gu: '구로구', lat: 37.4835, lon: 126.8875 },
  { name: '오류동', gu: '구로구', lat: 37.4945, lon: 126.8435 },
  { name: '온수동', gu: '구로구', lat: 37.4922, lon: 126.8235 },
  { name: '천왕동', gu: '구로구', lat: 37.4865, lon: 126.8385 },
  // 금천구
  { name: '가산동', gu: '금천구', lat: 37.4795, lon: 126.8845 },
  { name: '독산동', gu: '금천구', lat: 37.4675, lon: 126.8975 },
  { name: '시흥동', gu: '금천구', lat: 37.4505, lon: 126.9015 },
  // 양천구
  { name: '목동', gu: '양천구', lat: 37.5305, lon: 126.8735 },
  { name: '신정동', gu: '양천구', lat: 37.5165, lon: 126.8565 },
  { name: '신월동', gu: '양천구', lat: 37.5235, lon: 126.8355 },
  // 은평구
  { name: '불광동', gu: '은평구', lat: 37.6135, lon: 126.9295 },
  { name: '갈현동', gu: '은평구', lat: 37.6215, lon: 126.9175 },
  { name: '응암동', gu: '은평구', lat: 37.5965, lon: 126.9185 },
  { name: '진관동', gu: '은평구', lat: 37.6385, lon: 126.9235 },
  { name: '녹번동', gu: '은평구', lat: 37.6015, lon: 126.9355 },
  { name: '대조동', gu: '은평구', lat: 37.6115, lon: 126.9225 },
  { name: '증산동', gu: '은평구', lat: 37.5835, lon: 126.9085 },
  { name: '수색동', gu: '은평구', lat: 37.5815, lon: 126.8965 },
  // 강북구
  { name: '수유동', gu: '강북구', lat: 37.6385, lon: 127.0245 },
  { name: '미아동', gu: '강북구', lat: 37.6225, lon: 127.0265 },
  { name: '미아동', gu: '강북구', lat: 37.6125, lon: 127.0285 },
  { name: '번동', gu: '강북구', lat: 37.6315, lon: 127.0375 },
  { name: '번동', gu: '강북구', lat: 37.6215, lon: 127.0395 },
  { name: '우이동', gu: '강북구', lat: 37.6555, lon: 127.0115 },
  { name: '인수동', gu: '강북구', lat: 37.6415, lon: 127.0115 },
  // 도봉구
  { name: '창동', gu: '도봉구', lat: 37.6535, lon: 127.0465 },
  { name: '쌍문동', gu: '도봉구', lat: 37.6495, lon: 127.0335 },
  { name: '방학동', gu: '도봉구', lat: 37.6665, lon: 127.0435 },
  { name: '도봉동', gu: '도봉구', lat: 37.6845, lon: 127.0445 },
  // 중랑구
  { name: '중화동', gu: '중랑구', lat: 37.6025, lon: 127.0795 },
  { name: '면목동', gu: '중랑구', lat: 37.5845, lon: 127.0875 },
  { name: '면목동', gu: '중랑구', lat: 37.5765, lon: 127.0895 },
  { name: '상봉동', gu: '중랑구', lat: 37.5965, lon: 127.0885 },
  { name: '묵동', gu: '중랑구', lat: 37.6120, lon: 127.0770 },
  { name: '신내동', gu: '중랑구', lat: 37.6105, lon: 127.0970 },
  { name: '망우동', gu: '중랑구', lat: 37.5985, lon: 127.1015 },
  // 강동구
  { name: '천호동', gu: '강동구', lat: 37.5425, lon: 127.1255 },
  { name: '성내동', gu: '강동구', lat: 37.5315, lon: 127.1275 },
  { name: '길동', gu: '강동구', lat: 37.5375, lon: 127.1425 },
  { name: '암사동', gu: '강동구', lat: 37.5515, lon: 127.1315 },
  { name: '명일동', gu: '강동구', lat: 37.5505, lon: 127.1445 },
  { name: '고덕동', gu: '강동구', lat: 37.5575, lon: 127.1545 },
  { name: '상일동', gu: '강동구', lat: 37.5505, lon: 127.1685 },
  { name: '둔촌동', gu: '강동구', lat: 37.5285, lon: 127.1375 },
  { name: '강일동', gu: '강동구', lat: 37.5655, lon: 127.1745 },
];

// OpenStreetMap way #258637347 (ODbL), local metres from the stadium centroid.
export const GOCHEOK_DOME_OUTLINE = [[-18.6,-100.6],[1.3,-103.9],[19,-102.2],[36.1,-97.2],[51.6,-86.1],[62.5,-66.2],[69,-51.4],[74.4,-33.4],[76.4,-23],[76.7,-6.8],[75.4,7.2],[71.8,18.9],[67.6,32.4],[54.6,58.6],[38.4,84.8],[32.6,92.8],[24.2,98.4],[14.5,103.3],[0.8,108.8],[-9.6,110.6],[-23.7,108.1],[-35.3,104],[-43.6,99.2],[-48.7,92.8],[-56.2,77.4],[-61.1,59.5],[-65.5,42.4],[-70.1,19.2],[-72.5,-10.4],[-71.2,-28.8],[-66.9,-47.4],[-60,-65.3],[-51,-78.5],[-37.6,-91.8]];
export const GOCHEOK_DOME_PLINTH_SCALE = 1.03;
// A10 서울어린이대공원 정문: OSM way #416764452 (ODbL, name=정문, building=yes) 4모서리를 면적 중심 기준 로컬 m(+1.2m 여유)로 변환
export const CGP_GATE_OUTLINE = [[-0.6,-18.5],[15,-11],[0.6,18.6],[-14.9,11]];
// A10 서울숲 보행교 2경간 회랑: OSM man_made=bridge #1079985295(±2.3m: 데크 1.53+가로등 0.35) · #1079985291(±3.0m: 데크 2.13+아치 리브 0.5) 중심선 버퍼.
// 보행교 1 북측 2.85m의 실측 수변 건물(청크 10,4 #1)은 보존. 호수 수면 안에는 청크 건물 0동이라 배제 불요.
export const SEOUL_FOREST_BRIDGE_CORRIDOR = [[-54.6,29.7],[40.1,-17.3],[71.4,-22.6],[107.8,-41.3],[105,-46.7],[68.6,-28],[38.1,-21.4],[-56.6,25.5]];

export const SEOUL_HERO_LANDMARKS = [
  { id: 'lotte-tower', name: '롯데월드타워', gu: '송파구', lat: 37.5125, lon: 127.1025, h: 555, exclusionRadius: 52 },
  { id: 'namsan-tower', name: '남산서울타워', gu: '용산구', lat: 37.5512, lon: 126.9882, h: 237, exclusionRadius: 52 },
  { id: '63-building', name: '63빌딩', gu: '영등포구', lat: 37.5194, lon: 126.9403, h: 249, exclusionRadius: 48 },
  { id: 'ifc-parc1', name: '여의도 IFC', gu: '영등포구', lat: 37.5254, lon: 126.9255, h: 284, exclusionRadius: 108 },
  { id: 'parc1', name: '파크원(Parc1)·더현대서울', gu: '영등포구', lat: 37.5257, lon: 126.9286, h: 333, exclusionRadius: 82 },
  { id: 'gwanghwamun', name: '광화문 · 경복궁', gu: '종로구', lat: 37.5759, lon: 126.9769, h: 22, exclusionRadius: 52 },
  { id: 'ddp', name: '동대문디자인플라자(DDP)', gu: '중구', lat: 37.5665, lon: 127.0092, h: 29, exclusionRadius: 52 },
  { id: 'seoul-station', name: '서울역', gu: '용산구', lat: 37.5553, lon: 126.9708, h: 30, exclusionRadius: 52 },
  { id: 'assembly', name: '국회의사당', gu: '영등포구', lat: 37.5318, lon: 126.9142, h: 58, exclusionRadius: 65 },
  { id: 'city-hall', name: '서울시청 · 서울도서관', gu: '중구', lat: 37.5665, lon: 126.9779, h: 68, exclusionRadius: 42 },
  { id: 'sac', name: '예술의전당', gu: '서초구', lat: 37.4791, lon: 127.0118, h: 46, exclusionRadius: 45 },
  { id: 'coex', name: '코엑스 · 트레이드타워', gu: '강남구', lat: 37.5110, lon: 127.0601, h: 228, exclusionRadius: 118 },
  { id: 'jamsil-stadium', name: '잠실올림픽주경기장', gu: '송파구', lat: 37.5159, lon: 127.0728, h: 42, exclusionRadius: 60 },
  { id: 'sebit', name: '세빛섬', gu: '서초구', lat: 37.5121, lon: 126.9953, h: 24, exclusionRadius: 80 },
  { id: 'worldcup', name: '서울월드컵경기장', gu: '마포구', lat: 37.5683, lon: 126.8973, h: 52, exclusionRadius: 60 },
  { id: 'cheongwadae', name: '청와대 본관', gu: '종로구', lat: 37.5866, lon: 126.9748, h: 22, exclusionRadius: 60 },
  { id: 'sungnyemun', name: '숭례문(남대문)', gu: '중구', lat: 37.55998, lon: 126.97530, h: 22, exclusionRadius: 30 },
  { id: 'heunginjimun', name: '흥인지문(동대문)', gu: '종로구', lat: 37.571153, lon: 127.009639, h: 21, exclusionRadius: 26 },
  { id: 'dokripmun', name: '독립문', gu: '서대문구', lat: 37.572402, lon: 126.959533, h: 14.3, exclusionRadius: 22 },
  { id: 'gocheok-dome', name: '고척스카이돔', gu: '구로구', lat: 37.498196, lon: 126.867048, h: 67.5, exclusionRadius: 115, exclusionOutline: GOCHEOK_DOME_OUTLINE },
  { id: 'peace-gate', name: '올림픽공원 세계평화의문', gu: '송파구', lat: 37.518302, lon: 127.115351, h: 24.1, exclusionRadius: 40 },
  { id: 'cgp-gate', name: '서울어린이대공원 정문', gu: '광진구', lat: 37.549394, lon: 127.076324, h: 13.0, exclusionRadius: 20, exclusionOutline: CGP_GATE_OUTLINE, exclusionScale: 1 },
  { id: 'seoul-forest', name: '서울숲 거울연못·보행교', gu: '성동구', lat: 37.54438, lon: 127.03744, h: 6, exclusionRadius: 110, exclusionOutline: SEOUL_FOREST_BRIDGE_CORRIDOR, exclusionScale: 1 },
  { id: 'gangnam-stn', name: '강남역 사거리', gu: '강남구', lat: 37.4979, lon: 127.0276, h: 120, exclusionRadius: 52 },
  { id: 'hongdae', name: '홍대입구', gu: '마포구', lat: 37.5572, lon: 126.9245, h: 45, exclusionRadius: 52 },
  { id: 'snu', name: '서울대학교 관악캠퍼스', gu: '관악구', lat: 37.4600, lon: 126.9515, h: 35, zone: 'gwanak-rpg' },
  { id: 'seoultech', name: '서울과학기술대학교', gu: '노원구', lat: 37.6317, lon: 127.0775, h: 30, zone: 'seoultech-rpg' },
  { id: 'uos', name: '서울시립대학교', gu: '동대문구', lat: 37.5838, lon: 127.0588, h: 30, zone: 'UOS-rpg' },
  { id: 'knsu', name: '한국체육대학교', gu: '송파구', lat: 37.5194, lon: 127.1310, h: 28, zone: 'knsu-rpg' },
];

// 히어로 랜드마크 배제 영역 (원 r 또는 회전 타원 axes=[반경X, 반경Z, ry]) — audit-conflicts·build-chunks 공용
export function heroLandmarkExclusion(l, toX, toZ) {
  const x = toX(l.lon), z = toZ(l.lat);
  const k = l.exclusionScale ?? GOCHEOK_DOME_PLINTH_SCALE;
  const polygon = l.exclusionOutline?.flatMap(([dx, dz]) => [x + dx * k, z + dz * k]);
  return { id: l.id, x, z, r: l.exclusionRadius || 52, axes: l.exclusionAxes || null, polygon };
}

function inPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 2; i < polygon.length; j = i, i += 2) {
    const a = polygon[i + 1], b = polygon[j + 1];
    if ((a > z) !== (b > z) && x < polygon[i] + (polygon[j] - polygon[i]) * (z - a) / (b - a)) inside = !inside;
  }
  return inside;
}

export function inHeroLandmarkExclusion(ex, x, z) {
  const dx = x - ex.x, dz = z - ex.z;
  if (ex.polygon) return Math.abs(dx) <= ex.r && Math.abs(dz) <= ex.r && inPolygon(x, z, ex.polygon);
  if (!ex.axes) return dx * dx + dz * dz <= ex.r * ex.r;
  // LandmarkAssembler 회전 규약(world = (lx·c + lz·s, −lx·s + lz·c))의 역변환
  const [a, b, ry] = ex.axes;
  const c = Math.cos(ry), s = Math.sin(ry);
  const lx = (dx * c - dz * s) / a, lz = (dx * s + dz * c) / b;
  return lx * lx + lz * lz <= 1;
}

const sideOfEdge = (ax, az, bx, bz, x, z) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));

export function overlapsHeroLandmark(ex, cx, cz, pts, x0, z0, x1, z1) {
  const poly = ex.polygon;
  if (!poly) return inHeroLandmarkExclusion(ex, cx, cz);
  if (x1 < ex.x - ex.r || x0 > ex.x + ex.r || z1 < ex.z - ex.r || z0 > ex.z + ex.r) return false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const ax = pts[j], az = pts[j + 1], bx = pts[i], bz = pts[i + 1];
    if (inPolygon(bx, bz, poly)) return true;
    for (let k = 0, l = poly.length - 2; k < poly.length; l = k, k += 2) {
      const px = poly[l], pz = poly[l + 1], qx = poly[k], qz = poly[k + 1];
      if (sideOfEdge(ax, az, bx, bz, px, pz) * sideOfEdge(ax, az, bx, bz, qx, qz) < 0 &&
          sideOfEdge(px, pz, qx, qz, ax, az) * sideOfEdge(px, pz, qx, qz, bx, bz) < 0) return true;
    }
  }
  return inPolygon(poly[0], poly[1], pts);
}

const DISTRICT_SEEDS = [
  ...SEOUL_DONGS.map(d => ({ lat: d.lat, lon: d.lon, name: d.gu })),
  ...SEOUL_DISTRICTS.map(d => ({ lat: d.lat, lon: d.lon, name: d.name })),
  ...SEOUL_HERO_LANDMARKS.map(l => ({ lat: l.lat, lon: l.lon, name: l.gu })),
];
const DISTRICT_BY_NAME = new Map(SEOUL_DISTRICTS.map(d => [d.name, d]));

export function detectSeoulDistrict(lat, lon) {
  let best = null;
  let bestD2 = Infinity;
  for (let i = 0; i < DISTRICT_SEEDS.length; i++) {
    const s = DISTRICT_SEEDS[i];
    const dLat = lat - s.lat;
    const dLon = (lon - s.lon) * 0.793;
    const d2 = dLat * dLat + dLon * dLon;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = s.name;
    }
  }
  return best ? DISTRICT_BY_NAME.get(best) || null : null;
}

export const TIME_MACHINE_RECONSTRUCTIONS = [
  { id: 'donuimun', name: '돈의문 터 (서대문 · 1422)', gu: '종로구', lat: 37.5681, lon: 126.9690, desc: '1915년 철거 후 디지털 AR 홀로그램으로 기억되는 서쪽 관문' },
  { id: 'sukjeongmun', name: '숙정문 (북대문 · 북악산)', gu: '종로구', lat: 37.5957, lon: 126.9810, desc: '백악산 능선 위 한양도성 북쪽 주문과 성곽길 전망' },
];
