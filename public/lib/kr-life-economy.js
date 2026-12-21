// 전국 한국 생활비, 물가, 교통 요금, 환승할인, 계절 광열비 모형 (순수 JS, DOM 없음, Vite 번들 밖)
// 모든 수치는 공개 통계(국가데이터처 가계동향, KOSIS 시도별 소비지출, 지자체 고시 교통요금)를 바탕으로 맞춘 모형 추정값이며 실시간 시세가 아니다.

// 외식 물가 mealIdx(서울 1): 한국소비자원 참가격 외식비(국가데이터처 조사) 2026년 8월분 시도별 8개 메뉴(냉면, 비빔밥, 김치찌개 백반,
//   삼겹살 200 g 환산, 자장면, 삼계탕, 칼국수, 김밥)를 서울 값으로 나눈 기하평균(소수 둘째 자리). 세종은 조사에 없어 대전, 충남 평균(추정),
//   강남권은 조사에 없음(추정). 조사 업소가 시도마다 달라 단순 비교에 한계가 있다고 소비자원이 밝힘
// 생활비 배율 costIdx(전국 1, 가구 소비지출 hhSpend에 곱함): 2024 지역소득(잠정, 국가데이터처 2025-12) 시도별 민간소비(가계 및
//   가계봉사 비영리단체, 명목)를 추계인구로 나눈 1인당 민간소비의 전국 대비(소수 둘째 자리). 서울 287만 원, 전국 240만 원, 전남 211만 원.
//   지역 안에서 쓴 돈 기준이라 관광객이 쓴 돈이 섞인다(제주, 서울이 조금 높게 나옴). 강남권은 조사에 없어 어림(추정)
export const REGIONS = {
  gangnam: {
    id: 'gangnam', label: '서울 강남권', platePrefix: '서울',
    costIdx: 1.28, mealIdx: 1.12, rentIdx: 1.45, housingShare: 0.22, climate: 'cold',
    transit: { distSub: true, sub: 1550, bus: 1500, earlyPct: 0.2, taxiBase: 4800, taxiBaseM: 1600, taxiStepM: 131, taxiStep: 100, nightPeak: 1.4 },
    lat: 37.50, lon: 127.05,
  },
  seoul: {
    id: 'seoul', label: '서울', platePrefix: '서울',
    costIdx: 1.20, mealIdx: 1.00, rentIdx: 1.00, housingShare: 0.18, climate: 'cold',
    transit: { distSub: true, sub: 1550, bus: 1500, earlyPct: 0.2, taxiBase: 4800, taxiBaseM: 1600, taxiStepM: 131, taxiStep: 100, nightPeak: 1.4 },
    lat: 37.5665, lon: 126.978,
  },
  gyeonggi: {
    id: 'gyeonggi', label: '경기', platePrefix: '경기',
    costIdx: 0.99, mealIdx: 0.93, rentIdx: 0.78, housingShare: 0.15, climate: 'cold',
    transit: { distSub: true, sub: 1550, bus: 1650, earlyPct: 0.2, taxiBase: 4800, taxiBaseM: 1600, taxiStepM: 131, taxiStep: 100, nightPeak: 1.2, night: [[23, 24, 1.3], [0, 4, 1.3]] },
    lat: 37.4574, lon: 127.0585,
  },
  incheon: {
    id: 'incheon', label: '인천', platePrefix: '인천',
    costIdx: 0.92, mealIdx: 0.90, rentIdx: 0.72, housingShare: 0.14, climate: 'cold',
    transit: { distSub: true, sub: 1550, bus: 1500, earlyPct: 0.2, taxiBase: 4800, taxiBaseM: 1600, taxiStepM: 135, taxiStep: 100, nightPeak: 1.2, night: [[22, 23, 1.2], [23, 24, 1.4], [0, 2, 1.4], [2, 4, 1.2]] },
    lat: 37.5081, lon: 126.6346,
  },
  busan: {
    id: 'busan', label: '부산', platePrefix: '부산',
    costIdx: 1.00, mealIdx: 0.90, rentIdx: 0.70, housingShare: 0.13, climate: 'warm',
    transit: { sub: 1600, bus: 1550, earlyPct: 0, taxiBase: 4800, taxiBaseM: 2000, taxiStepM: 132, taxiStep: 100, nightPeak: 1.2, night: [[23, 24, 1.2], [0, 2, 1.3], [2, 4, 1.2]] },
    lat: 35.1427, lon: 129.0597,
  },
  daegu: {
    id: 'daegu', label: '대구', platePrefix: '대구',
    costIdx: 0.95, mealIdx: 0.89, rentIdx: 0.68, housingShare: 0.125, climate: 'mild',
    transit: { sub: 1500, bus: 1500, earlyPct: 0, taxiBase: 4500, taxiBaseM: 1700, taxiStepM: 125, taxiStep: 100, nightPeak: 1.2, night: [[23, 24, 1.2], [0, 2, 1.3], [2, 4, 1.2]] },
    lat: 35.869, lon: 128.6181,
  },
  daejeon: {
    id: 'daejeon', label: '대전', platePrefix: '대전',
    costIdx: 1.01, mealIdx: 0.94, rentIdx: 0.74, housingShare: 0.13, climate: 'mild',
    transit: { sub: 1550, bus: 1500, earlyPct: 0, taxiBase: 4800, taxiBaseM: 1650, taxiStepM: 125, taxiStep: 100, nightPeak: 1.2, night: [[23, 24, 1.2], [0, 2, 1.3], [2, 4, 1.2]] },
    lat: 36.3485, lon: 127.3918,
  },
  gwangju: {
    id: 'gwangju', label: '광주', platePrefix: '광주',
    costIdx: 1.00, mealIdx: 0.92, rentIdx: 0.70, housingShare: 0.125, climate: 'mild',
    transit: { sub: 1250, bus: 1250, earlyPct: 0, taxiBase: 4800, taxiBaseM: 1700, taxiStepM: 132, taxiStep: 100, nightPeak: 1.2, night: [[23, 24, 1.2], [0, 2, 1.3], [2, 4, 1.2]] },
    lat: 35.1452, lon: 126.8553,
  },
  ulsan: {
    id: 'ulsan', label: '울산', platePrefix: '울산',
    costIdx: 1.01, mealIdx: 0.91, rentIdx: 0.76, housingShare: 0.13, climate: 'warm',
    transit: { sub: 1500, bus: 1500, earlyPct: 0, taxiBase: 4500, taxiBaseM: 2000, taxiStepM: 125, taxiStep: 100, nightPeak: 1.2, night: [[22, 24, 1.2], [0, 4, 1.2]] },
    lat: 35.5216, lon: 129.3821,
  },
  sejong: {
    id: 'sejong', label: '세종', platePrefix: '세종',
    costIdx: 1.04, mealIdx: 0.91, rentIdx: 0.80, housingShare: 0.145, climate: 'mild',
    // 중형택시 4,000원, 97 m당 100원(2024-08-01, KPI뉴스 2024-07-26; 참가격 2026-07 세종 4,000원과 같음). 기본거리는 기사에 없어 그대로(추정)
    transit: { sub: 1500, bus: 1400, earlyPct: 0, taxiBase: 4000, taxiBaseM: 1800, taxiStepM: 97, taxiStep: 100, nightPeak: 1.2 },
    lat: 36.4801, lon: 127.289,
  },
  gangwon: {
    id: 'gangwon', label: '강원', platePrefix: '강원',
    costIdx: 0.92, mealIdx: 0.89, rentIdx: 0.62, housingShare: 0.105, climate: 'cold',
    transit: { sub: 1500, bus: 1400, earlyPct: 0, taxiBase: 4600, taxiBaseM: 2000, taxiStepM: 131, taxiStep: 100, nightPeak: 1.2 },
    lat: 37.7025, lon: 128.5468,
  },
  chungbuk: {
    id: 'chungbuk', label: '충북', platePrefix: '충북',
    costIdx: 0.92, mealIdx: 0.85, rentIdx: 0.62, housingShare: 0.105, climate: 'cold',
    // next: 바뀌는 요금(from 한국 날짜부터 덮어씀). 충북 중형택시 4,000 -> 4,700원, 거리 단위 127 -> 125 m (아이뉴스24 2026-11-24, 12월 19일쯤 시행 예정이라 날짜는 추정)
    // 시내, 농어촌버스 일반형 현금 1,500 -> 1,700원, 카드 할인 100 -> 50원(2024-11-23 예정 보도, KPI뉴스 2024-10-25)이라 카드 1,650원(추정)
    transit: { sub: 1500, bus: 1650, earlyPct: 0, taxiBase: 4000, taxiBaseM: 1800, taxiStepM: 127, taxiStep: 100, nightPeak: 1.2, next: { from: '2026-12-19', taxiBase: 4700, taxiStepM: 125 } },
    lat: 36.8731, lon: 127.8599,
  },
  chungnam: {
    id: 'chungnam', label: '충남', platePrefix: '충남',
    costIdx: 0.90, mealIdx: 0.89, rentIdx: 0.63, housingShare: 0.105, climate: 'mild',
    transit: { sub: 1550, bus: 1400, earlyPct: 0, taxiBase: 4000, taxiBaseM: 1400, taxiStepM: 131, taxiStep: 100, nightPeak: 1.2 },
    lat: 36.5853, lon: 126.8056,
  },
  jeonbuk: {
    id: 'jeonbuk', label: '전북', platePrefix: '전북',
    costIdx: 0.88, mealIdx: 0.92, rentIdx: 0.60, housingShare: 0.10, climate: 'mild',
    // 시내버스 어른 카드 1,650원: 전주 현금 1,500 -> 1,700원(2025-08-01, 세계일보 2025-07-31), 카드 50원 할인. 도 소비자정책위 결정이라 다른 시군도 같게 봄(추정)
    // 중형택시 4,300원 2 km, 134 m당 100원(2023-08-01, 쿠키뉴스 2023-07-25)
    transit: { sub: 1500, bus: 1650, earlyPct: 0, taxiBase: 4300, taxiBaseM: 2000, taxiStepM: 134, taxiStep: 100, nightPeak: 1.2 },
    lat: 35.7606, lon: 127.0371,
  },
  jeonnam: {
    id: 'jeonnam', label: '전남', platePrefix: '전남',
    costIdx: 0.88, mealIdx: 0.86, rentIdx: 0.60, housingShare: 0.10, climate: 'warm',
    // 시내버스: 목포, 여수, 순천, 광양 약 1,600원, 나주 1,450원, 군 지역은 950원부터 무료까지(아시아경제 2026-07-08). 도시 값 1,600원(추정)
    transit: { sub: 1500, bus: 1600, earlyPct: 0, taxiBase: 4300, taxiBaseM: 2000, taxiStepM: 130, taxiStep: 100, nightPeak: 1.2 },
    lat: 34.8356, lon: 127.0363,
  },
  gyeongbuk: {
    id: 'gyeongbuk', label: '경북', platePrefix: '경북',
    costIdx: 0.92, mealIdx: 0.87, rentIdx: 0.58, housingShare: 0.10, climate: 'cold',
    // 중형택시 4,500원 1.7 km, 128 m당 100원(2025-12-10 시행, 경북매일 2025-12-04)
    transit: { sub: 1500, bus: 1400, earlyPct: 0, taxiBase: 4500, taxiBaseM: 1700, taxiStepM: 128, taxiStep: 100, nightPeak: 1.2 },
    lat: 36.5376, lon: 129.2621,
  },
  gyeongnam: {
    id: 'gyeongnam', label: '경남', platePrefix: '경남',
    costIdx: 0.94, mealIdx: 0.90, rentIdx: 0.62, housingShare: 0.11, climate: 'warm',
    // 시내버스: 창원 2025-08-01부터 200원 올라(아시아경제 2025-07-10) 카드 1,450 -> 1,650원으로 봄(추정, 다른 시군도 같게)
    // 중형택시 4,600원, 128 m당 100원(창원 등 7개 시 2026-07-01, 도 상한 4,600원, 서울신문 2026-06-29; 군 지역은 단순화로 같게, 기본거리는 그대로 추정)
    transit: { sub: 1500, bus: 1650, earlyPct: 0, taxiBase: 4600, taxiBaseM: 2000, taxiStepM: 128, taxiStep: 100, nightPeak: 1.2 },
    lat: 35.0936, lon: 128.5286,
  },
  jeju: {
    id: 'jeju', label: '제주', platePrefix: '제주',
    costIdx: 1.02, mealIdx: 0.94, rentIdx: 0.72, housingShare: 0.13, climate: 'warm',
    transit: { sub: 1500, bus: 1150, earlyPct: 0, taxiBase: 4300, taxiBaseM: 2000, taxiStepM: 126, taxiStep: 100, nightPeak: 1.2, night: [[23, 24, 1.2], [0, 4, 1.2]] },
    lat: 33.4094, lon: 126.5657,
  },
  national: {
    id: 'national', label: '전국', platePrefix: '서울',
    costIdx: 1.00, mealIdx: 1.00, rentIdx: 1.00, housingShare: 0.13, climate: 'mild',
    transit: { distSub: true, sub: 1550, bus: 1500, earlyPct: 0.2, taxiBase: 4800, taxiBaseM: 1600, taxiStepM: 131, taxiStep: 100, nightPeak: 1.4 },
    lat: 36.5, lon: 127.5,
  },
};

const SEOUL_GU_RE = /종로|중구|성동|광진|동대문|중랑|성북|강북|도봉|노원|은평|서대문|마포|양천|강서|구로|금천|영등포|동작|관악|강동/;
const GANGNAM_RE = /강남구|서초구|송파구|용산구|강남역|역삼|삼성동|청담|압구정|신사동|잠실|반포|서초동|한남동|이태원/;
const REGION_RULES = [
  [/제주|서귀포|한라산|성산일출봉/, 'jeju'],
  [/부산|해운대|광안리|서면|자갈치|센텀/, 'busan'],
  [/대구|동성로|수성구|동대구/, 'daegu'],
  [/인천|송도|부평|영종|강화/, 'incheon'],
  [/광주광역시|광주\s|광주송정|상무지구|양동시장/, 'gwangju'],
  [/대전|유성구|유성온천|둔산/, 'daejeon'],
  [/울산|태화강/, 'ulsan'],
  [/세종/, 'sejong'],
  [/강원|강릉|속초|춘천|원주|평창|양양|인제|동해|삼척/, 'gangwon'],
  [/충북|충청북|청주|충주|제천|단양|오송/, 'chungbuk'],
  [/충남|충청남|천안|아산|공주|보령|서산|당진|논산/, 'chungnam'],
  [/전북|전라북|전주|군산|익산|남원|정읍/, 'jeonbuk'],
  [/전남|전라남|여수|순천|목포|나주|광양|담양|해남/, 'jeonnam'],
  [/경북|경상북|경주|포항|안동|구미|김천|영주|울릉|독도/, 'gyeongbuk'],
  [/경남|경상남|창원|마산|진주|김해|양산|거제|통영/, 'gyeongnam'],
  [/경기|수원|성남|판교|분당|고양|일산|용인|부천|안양|화성|동탄|평택|의정부|파주|김포|구리|남양주|하남|과천|광명|양평|가평/, 'gyeonggi'],
  [GANGNAM_RE, 'gangnam'],
  [/서울/, 'seoul'],
];

const COORD_REGIONS = Object.values(REGIONS).filter(r => r.id !== 'national' && r.id !== 'gangnam');

/**
 * 지명 문자열 또는 위경도에서 지역 프로파일을 찾는다 (추정).
 * 인자가 비어 있거나 인식할 수 없으면 'national' 반환.
 */
export function detectRegion(placeOrCoord) {
  if (!placeOrCoord) return REGIONS.national;
  if (typeof placeOrCoord === 'string') {
    const s = placeOrCoord.trim();
    if (!s) return REGIONS.national;
    if (GANGNAM_RE.test(s) && !/부산|대구|대전|광주|울산|인천/.test(s)) return REGIONS.gangnam;
    for (const [re, id] of REGION_RULES) if (re.test(s)) return REGIONS[id];
    if (SEOUL_GU_RE.test(s)) return REGIONS.seoul;
    return REGIONS.national;
  }
  const lat = +placeOrCoord.lat, lon = +placeOrCoord.lon;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return REGIONS.national;
  // 제주도 범위
  if (lat < 33.9 && lon > 125.8 && lon < 127.3) return REGIONS.jeju;
  // 서울 강남권 (강남, 서초, 송파, 용산 대략 권역)
  if (lat >= 37.46 && lat <= 37.54 && lon >= 126.96 && lon <= 127.14) return REGIONS.gangnam;
  // 서울 시내 대략 권역
  if (lat >= 37.42 && lat <= 37.70 && lon >= 126.76 && lon <= 127.19) return REGIONS.seoul;
  // 인천 권역
  if (lat >= 37.35 && lat <= 37.62 && lon >= 126.35 && lon < 126.76) return REGIONS.incheon;
  // 그 외에는 시도 대표 좌표 중 가장 가까운 지역
  let best = REGIONS.national, bd = Infinity;
  for (const r of COORD_REGIONS) {
    const d = Math.hypot((lat - r.lat) * 111, (lon - r.lon) * 88);
    if (d < bd) { bd = d; best = r; }
  }
  return bd <= 180 ? best : REGIONS.national;
}

/**
 * 계절 광열비 추가분(원/월, 모형 추정):
 * - 난방: 한 해 난방 추가분 33만 원(2.3인, 서울 기준)을 서울 평년 기온(1991~2020, 기상청)의 달별 난방도일(18도 기준,
 *   달 평균 기온으로 어림) 비로 나눔. 서울 1월 약 7.8만, 3월 4.7만, 4월 2.1만, 11월 4.1만 원. 다른 지역은 가까운 관측소
 *   평년(REG_TEMP)의 그 달 난방도일을 서울 한 해 합에 대어 셈(제주 1월은 서울의 약 60 %, 춘천은 약 120 %)
 * - 여름(7, 8월): 에어컨 전기요금 누진 구간 반영 냉방비 7.5만 원(서울)을 그 지역 냉방도일(22도 기준, 달 평균) 비로(0.6~1.5배)
 * - 5, 6, 9월: 기본 생활비에 포함되어 추가분 0
 */
// 서울 달 평균 기온 평년값(기상청 1991~2020, app-ext/weather.js SEOUL_NORMAL_C와 같음)과 18도 기준 난방도일
const SEOUL_NORMAL_C = [-1.9, .7, 6.1, 12.6, 18.2, 22.4, 25.3, 26.1, 21.6, 14.8, 7.2, .4];
const MDAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const HDD = SEOUL_NORMAL_C.map((t, i) => Math.max(0, 18 - t) * MDAYS[i]);
// 지역 달 평균 기온 평년(기상청 1991~2020, app-ext/weather.js TEMP_ST와 같은 값)과 지역별 관측소(가장 가깝거나 인구가 많은 쪽, 추정)
export const ST_MEAN = {
  busan: [3.6, 5.4, 9.1, 13.8, 17.9, 21.0, 24.4, 26.1, 22.6, 17.9, 11.9, 5.8],
  daegu: [1.1, 3.5, 8.4, 14.5, 19.7, 23.4, 26.3, 26.7, 22.1, 16.2, 9.4, 3.0],
  gwangju: [1.0, 2.9, 7.5, 13.4, 18.7, 22.7, 25.9, 26.5, 22.2, 16.1, 9.6, 3.2],
  jeju: [6.1, 6.8, 9.8, 14.2, 18.3, 21.7, 26.2, 27.2, 23.3, 18.6, 13.3, 8.3],
  chuncheon: [-4.1, -1.0, 5.0, 11.7, 17.6, 22.2, 24.9, 25.0, 19.8, 12.7, 5.3, -2.0],
  daejeon: [-1.0, 1.4, 6.6, 13.0, 18.5, 22.7, 25.5, 26.0, 21.2, 14.6, 7.7, 1.0],
  gangneung: [.9, 2.7, 7.0, 13.1, 17.9, 21.3, 24.7, 25.0, 20.5, 15.6, 9.5, 3.3],
  cheongju: [-1.5, 1.0, 6.5, 13.0, 18.7, 23.0, 25.8, 26.2, 21.3, 14.6, 7.5, .6],
  jeonju: [0.0, 2.0, 6.8, 12.9, 18.5, 22.8, 26.2, 26.5, 21.9, 15.4, 8.8, 2.2],
  andong: [-1.8, .8, 6.0, 12.4, 17.8, 21.9, 24.8, 25.1, 20.0, 13.5, 6.4, -.1],
  pohang: [2.2, 4.3, 8.6, 14.1, 18.6, 21.8, 25.4, 26.0, 21.9, 16.9, 10.6, 4.3],
  mokpo: [1.8, 3.0, 6.9, 12.4, 17.5, 21.6, 25.1, 26.3, 22.3, 16.6, 10.4, 4.2],
  wonju: [-3.1, -.3, 5.5, 12.2, 17.9, 22.4, 25.1, 25.3, 20.2, 13.3, 6.0, -1.1],
  jinju: [.3, 2.6, 7.3, 12.9, 18.0, 21.8, 25.3, 25.9, 21.4, 15.0, 8.2, 2.1],
  seosan: [-1.6, .1, 4.9, 10.9, 16.6, 21.3, 24.5, 25.3, 20.7, 14.1, 7.4, .8],
  yeosu: [2.8, 4.4, 8.3, 13.3, 17.9, 21.2, 24.5, 26.0, 22.6, 17.5, 11.3, 5.1],
  ulsan: [2.4, 4.3, 8.4, 13.7, 18.2, 21.6, 25.2, 26.0, 21.7, 16.5, 10.4, 4.3],
  sokcho: [.1, 1.9, 6.3, 11.9, 16.3, 19.8, 23.4, 24.1, 20.1, 15.1, 8.8, 2.5],
};
// 도는 큰 도시 관측소 몇 곳의 평균(같은 무게, 추정): 강원 원주 춘천 강릉, 경북 대구(구미, 경산권) 포항 안동, 경남 부산(창원, 김해권) 진주, 전남 목포 광주 여수,
//   충남 대전(천안, 아산권) 서산. 울산은 울산 관측소
//   예전엔 충북 전북 전남을 대전, 광주 하나로, 강원을 춘천 하나로 봐 강원 난방비가 영동까지 춘천만큼 나왔음
export const REG_ST = { busan: 'busan', ulsan: 'ulsan', gyeongnam: ['busan', 'jinju'], daegu: 'daegu', gyeongbuk: ['daegu', 'pohang', 'andong'], gwangju: 'gwangju',
  jeonnam: ['mokpo', 'gwangju', 'yeosu'], jeonbuk: 'jeonju', jeju: 'jeju', gangwon: ['wonju', 'chuncheon', 'gangneung'], daejeon: 'daejeon', sejong: 'daejeon', chungnam: ['daejeon', 'seosan'], chungbuk: 'cheongju' };
const regTemp = id => { const st = REG_ST[id]; if (!Array.isArray(st)) return ST_MEAN[st] || SEOUL_NORMAL_C; return SEOUL_NORMAL_C.map((_, m) => st.reduce((a, k) => a + ST_MEAN[k][m], 0) / st.length); };
const CDD = T => T.map((t, i) => Math.max(0, t - 22) * MDAYS[i]), CDD_SEOUL = CDD(SEOUL_NORMAL_C);
const HDD_SUM = HDD.reduce((a, b) => a + b, 0), HEAT_YEAR = 330000;
// 도시가스 값 시도 차이: 한국소비자원 참가격 공공요금 2026-07 가정 취사용 소비자요금(516 MJ 환산, 원). 도매요금은 전국 같고 소매비용(시도 고시)만 달라
//   난방비에 서울 대비 비로 곱함(난방용 요금도 같은 소매비용 구조라 봄, 추정). 강남권은 서울, 전국은 1
export const GAS_516 = { seoul: 11539, busan: 11981, daegu: 12302, incheon: 11614, gwangju: 11365, daejeon: 11988, ulsan: 11805, sejong: 12726, gyeonggi: 11673,
  gangwon: 12618, chungbuk: 12119, chungnam: 12487, jeonbuk: 12108, jeonnam: 12412, gyeongbuk: 12276, gyeongnam: 12605, jeju: 13964 };
export const gasK = id => (GAS_516[id === 'gangnam' ? 'seoul' : id] || GAS_516.seoul) / GAS_516.seoul;
// 난방 연료 시도 차이: 2025 인구주택총조사 표본 표 39 시도별 개별난방 방식 비중(%, 도시가스, 기름, LPG, 전기; 신재생, 기타는 도시가스 값으로 봄).
//   쓸모 열 1 MJ 값(서울 도시가스 = 1, 추정; 전국 몫 84.2, 9, 3.5, 2.3): 도시가스 516 MJ 11,539원 / 보일러 효율 .9, 실내등유 1,547원/L(오피넷 2026-12-19 전국) / 36.6 MJ / .85,
//   프로판 2,879원/kg(오피넷 판매소 2026-12 5주) / 50.2 MJ / .9, 전기 250원/kWh(누진 2, 3단계 어림) / 3.6 MJ. 중앙, 지역난방 가구 몫은 표에 없어 모두 개별난방으로 봄(단순화)
export const HEAT_FUEL = { seoul: [99.6, .1, 0, .2], busan: [92.5, 5.4, .6, 1], daegu: [93.8, 4, .7, 1.1], incheon: [95.8, 1.9, 1, 1], gwangju: [97.1, 1.9, .3, .5],
  daejeon: [96.6, 1.9, .3, .9], ulsan: [96.2, 2.2, .6, .7], sejong: [71.4, 12.8, 3, 10.7], gyeonggi: [91.1, 3.3, 2.7, 2.3], gangwon: [56.3, 17.3, 15.7, 7.1],
  chungbuk: [68.3, 15.4, 7, 6.8], chungnam: [69.3, 18.6, 5, 5.1], jeonbuk: [73.3, 19.1, 2.6, 3.7], jeonnam: [58.3, 32.8, 4.4, 3.4], gyeongbuk: [65.9, 22.1, 5.2, 4.1],
  gyeongnam: [73, 17.3, 5.6, 3], jeju: [23.2, 31.9, 41.8, 2.5] };
const GAS_MJ = GAS_516.seoul / 516 / .9;
export const FUEL_REL = [1, 1547 / 36.6 / .85 / GAS_MJ, 2879 / 50.2 / .9 / GAS_MJ, 250 / 3.6 / GAS_MJ];
export const heatK = id => {
  const k = id === 'gangnam' ? 'seoul' : id, f = HEAT_FUEL[k]; if (!f) return 1; /* 전국(모르는 곳)은 HEAT_YEAR가 이미 전국 어림 */
  const other = 100 - f[1] - f[2] - f[3];
  return (other * gasK(k) + f[1] * FUEL_REL[1] + f[2] * FUEL_REL[2] + f[3] * FUEL_REL[3]) / 100;
};
export function seasonalUtility(month1to12, regionId = 'national', hhSize = 2.3) {
  const m = +month1to12;
  const reg = REGIONS[regionId] || REGIONS.national;
  const scale = (Math.max(1, hhSize) / 2.3) ** 0.55;
  const T = regTemp(reg.id || regionId);
  if (m === 7 || m === 8) {
    const cf = Math.min(1.5, Math.max(.6, CDD(T)[m - 1] / CDD_SEOUL[m - 1]));
    return { extraWon: Math.round(75000 * scale * cf / 1000) * 1000, season: 'summer', label: '여름 냉방비(추정)' };
  }
  const hdd = m >= 1 && m <= 12 ? Math.max(0, 18 - T[m - 1]) * MDAYS[m - 1] : 0;
  if (hdd > 0) {
    const won = Math.round(HEAT_YEAR * hdd / HDD_SUM * scale * heatK(reg.id) / 1000) * 1000; /* 도시가스 값과 기름, LPG, 전기 난방 몫 */
    if (won > 0) return { extraWon: won, season: m === 12 || m <= 2 ? 'winter' : 'heat', label: '난방비(추정)' };
  }
  return { extraWon: 0, season: 'mild', label: '' };
}

// 월소득 대비 월임대료 비율(RIR, 중위수, 국토교통부 2025년도 주거실태조사, 2026-11 발표): 전국 17.0, 서울 21.5, 세종 18.2, 경기 17.4, 인천 17.0,
//   부산 17.0, 광역시 등 16.2, 도지역 13.3 %. 발표에 없는 광역시는 광역시 등 값, 도는 도지역 값(추정). 월세 세입자의 더 내는 몫(0.05)을 이 비로 늘이고 줄인다
export const RIR = { national: 17.0, seoul: 21.5, gangnam: 21.5, sejong: 18.2, gyeonggi: 17.4, incheon: 17.0, busan: 17.0, daegu: 16.2, daejeon: 16.2, gwangju: 16.2, ulsan: 16.2, gangwon: 13.3, chungbuk: 13.3, chungnam: 13.3, jeonbuk: 13.3, jeonnam: 13.3, gyeongbuk: 13.3, gyeongnam: 13.3, jeju: 13.3 };
export const rirK = id => (RIR[id] || RIR.national) / RIR.national;
/**
 * 점유 형태(lib/tenure.js tenureOf)에 따른 주거비 비중 조정(추정): 월세는 높고(시도 RIR 비), 자가는 관리비 중심이라 낮다.
 */
export function housingShareOf(region, housingType = '', pub = false) {
  const base = (region || REGIONS.national).housingShare;
  const ht = String(housingType || '');
  // 공공임대(LH 국민임대 시세 60~80 %, 영구임대 30 % 안팎): 시세 세입자보다 주거비 몫이 작게, 월세 base, 전세 base - 0.04 (추정)
  if (pub && /월세|사글세/.test(ht)) return base;
  if (pub && /전세/.test(ht)) return Math.max(0.06, base - 0.04);
  if (/월세|사글세/.test(ht)) return Math.min(0.32, base + 0.05 * rirK(region?.id));
  if (/자가/.test(ht)) return Math.max(0.06, base - 0.04);
  if (/전세/.test(ht)) return Math.max(0.07, base - 0.02);
  if (/무상/.test(ht)) return Math.max(0.04, base - 0.06); /* 관사, 가족 집 등 집세 없이 관리비만 (추정) */
  return base;
}

/**
 * 한국 대중교통 요금 + 수도권, 광역시 통합환승할인 + 조조할인(06:30 이전 20%, 수도권) 계산 (추정).
 * prevTap: { mode, base, atMs, count }
 */
/** 요금표 transit에 바뀌는 요금(next { from: 'YYYY-MM-DD', ...값 })이 있고 그날(한국 날짜)이 지났으면 덮어쓴 표 */
export function transitAt(tr, t = Date.now()) {
  const nx = tr?.next; if (!nx?.from) return tr;
  return new Date(t + 9 * 36e5).toISOString().slice(0, 10) >= nx.from ? { ...tr, ...nx } : tr;
}
export function calcTransitFare({ mode = 'sub', km = 0, region = REGIONS.seoul, hour = null, prevTap = null, nowMs = Date.now() } = {}) {
  const reg = typeof region === 'string' ? (REGIONS[region] || REGIONS.seoul) : (region || REGIONS.seoul);
  const tr = transitAt(reg.transit || REGIONS.seoul.transit, nowMs);
  const rawBase = mode === 'bus' ? tr.bus : tr.sub;
  const early = Number.isFinite(hour) && hour >= 4 && hour < 6.5 && tr.earlyPct > 0;
  const base = early ? Math.round(rawBase * (1 - tr.earlyPct) / 10) * 10 : rawBase;
  const distKm = Math.max(0, +km || 0);
  // 수도권 도시철도 거리비례(transit.distSub): 10km 이내 기본, 10~50km 5km당 100원, 50km 초과 8km당 100원. 지방 도시철도 구간 요금은 뺌
  // (단순화, city-interact.js와 같은 약속)
  const distFare = mode === 'sub' && tr.distSub
    ? Math.max(0, Math.ceil((Math.min(distKm, 50) - 10) / 5)) * 100 + Math.max(0, Math.ceil((distKm - 50) / 8)) * 100
    : 0;
  // 환승할인: 주간(07~21시) 30분, 야간(21~07시) 60분 이내, 최대 4회 환승
  const isNightWindow = Number.isFinite(hour) ? (hour >= 21 || hour < 7) : false;
  const winMs = (isNightWindow ? 60 : 30) * 60 * 1000;
  const elapsed = prevTap && Number.isFinite(prevTap.atMs) ? nowMs - prevTap.atMs : Infinity;
  const transfer = !!(prevTap && elapsed >= 0 && elapsed <= winMs && (prevTap.count || 0) < 4);
  const fullFare = base + distFare;
  let fare = fullFare;
  let saved = 0;
  if (transfer) {
    // 환승 시 기본요금 면제 (상위 기본요금 차액 + 거리 추가요금만 결제)
    const diff = Math.max(0, base - (prevTap.base || 0));
    fare = diff + distFare;
    saved = Math.max(0, fullFare - fare);
  }
  const nextTap = {
    mode,
    base: transfer ? Math.max(prevTap.base || 0, base) : base,
    atMs: nowMs,
    count: transfer ? (prevTap.count || 0) + 1 : 0,
  };
  return { fare, base, distFare, transfer, early, saved, nextTap };
}

/**
 * 지역별 중형택시 예상 요금 (직선거리 1.3배 도로 계수, 심야할증 반영, 추정).
 * 서울 심야할증: 23~02시 40%, 22~23시와 02~04시 20%. 그 외 지역: 22~04시 20%.
 */
export function calcTaxiFare({ distM = 0, region = REGIONS.seoul, hour = null, isNight = false } = {}) {
  const reg = typeof region === 'string' ? (REGIONS[region] || REGIONS.seoul) : (region || REGIONS.seoul);
  const tr = transitAt(reg.transit || REGIONS.seoul.transit);
  const roadM = Math.max(0, +distM || 0) * 1.3;
  const extraSteps = Math.max(0, Math.ceil((roadM - tr.taxiBaseM) / tr.taxiStepM));
  const raw = tr.taxiBase + extraSteps * tr.taxiStep;
  let nightRate = 1;
  // 시도 고시 심야 할증 구간(transit.night [시작, 끝, 배율], public/data/city-interact.json taxiRegion과 같은 값)이 있으면 그것으로
  if (Number.isFinite(hour) && Array.isArray(tr.night)) {
    const h = ((hour % 24) + 24) % 24;
    nightRate = tr.night.find(([a, b]) => a <= h && h < b)?.[2] || 1;
  } else if (Number.isFinite(hour)) {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 23 || h < 2) nightRate = tr.nightPeak || 1.2;
    else if ((h >= 22 && h < 23) || (h >= 2 && h < 4)) nightRate = 1.2;
  } else if (isNight) {
    nightRate = 1.2;
  }
  const fare = Math.round(raw * nightRate / 100) * 100;
  return { fare, base: tr.taxiBase, baseM: tr.taxiBaseM, stepM: tr.taxiStepM, nightRate, platePrefix: reg.platePrefix };
}

/** 지역별 외식, 카페, 편의점 가격 조정 (100원 단위, 추정) */
export function scaleMealPrice(baseWon, region = REGIONS.seoul) {
  const reg = typeof region === 'string' ? (REGIONS[region] || REGIONS.seoul) : (region || REGIONS.seoul);
  return Math.max(500, Math.round(baseWon * (reg.mealIdx || 1) / 100) * 100);
}

/** 거리 및 지역 기반 배달팁 추정 (500원 단위) */
/** 비, 눈 오는 날 배달: 가게, 플랫폼이 붙이는 기상 할증(500~1,500원이 흔함)과 늦어지는 배달 시간 배율 (추정) */
export const DELIV_WX = { rain: { tip: 1000, slow: 1.3 }, snow: { tip: 1500, slow: 1.6 } };
export function calcDeliveryTip(distM = 800, region = REGIONS.seoul, wx = '') {
  const reg = typeof region === 'string' ? (REGIONS[region] || REGIONS.seoul) : (region || REGIONS.seoul);
  const d = Math.max(0, +distM || 0);
  const base = d < 500 ? 2000 : d < 1500 ? 3000 : 4000;
  return Math.max(1500, Math.round(base * (reg.mealIdx || 1) / 500) * 500) + (DELIV_WX[wx]?.tip || 0);
}

/** 지역별 게임용 부동산 보증금 추정 (1,000원 단위) */
export function calcHomeDeposit(heightM = 20, region = REGIONS.seoul) {
  const reg = typeof region === 'string' ? (REGIONS[region] || REGIONS.seoul) : (region || REGIONS.seoul);
  const base = 30000 + Math.round(Math.max(5, +heightM || 20) / 10) * 2000;
  return Math.max(15000, Math.round(base * (reg.rentIdx || 1) / 1000) * 1000);
}

/**
 * 오피스텔, 아파트 한 채의 보증금과 월세 어림 (원, 추정): 전국 소형 오피스텔 보증금 약 700만원, 월세 약 48만원을
 * 지역 임대 지수(rentIdx, 서울 1.45)와 건물 높이(높을수록 신축, 큰 단지로 보고 조금 비싸게)로 맞춘 값.
 * 실거래가(국토교통부 전월세 실거래) 표가 저장소에 없어 어림이며, 화면에는 추정이라고 밝힌다 (19차 비평: 입주비 4만원)
 */
export function homeRentEstimate(heightM = 20, region = REGIONS.seoul) {
  const reg = typeof region === 'string' ? (REGIONS[region] || REGIONS.seoul) : (region || REGIONS.seoul), k = reg.rentIdx || 1, f = 1 + Math.min(60, Math.max(5, +heightM || 20)) / 200;
  return { deposit: Math.max(1e6, Math.round(7e6 * k * f / 1e6) * 1e6), monthly: Math.max(2e5, Math.round(48e4 * k * f / 1e4) * 1e4) };
}

/** KTX 일반실 대표 운임 추정 (km당 약 135원, 최소 8,400원, 100원 단위) */
export function calcKtxFare(km = 0) {
  return Math.max(8400, Math.round(Math.max(0, +km || 0) * 135 / 100) * 100);
}
