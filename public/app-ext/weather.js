// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 실시간 기상(플레이어가 있는 곳, 전국), 미세먼지, 강우/강설, 강과 산 주변의 풍향과 풍속
// 실황: Open-Meteo 현재값과 미세먼지(PM2.5, PM10, 나쁨 이상이면 haze)를 플레이어 위치(0.1도 격자, 약 10 km)에서 받는다. 15분마다, 또는 25 km 넘게 옮기면 다시 받는다.
//   전에는 서울 시청 한 점만 받아서 부산, 제주에 있어도 서울 날씨였다. 다른 모듈(계절 장면, 특보, 쌍둥이, 플레이어)이
//   날씨를 바꿔 두었으면 실황은 그 위에 덮지 않고 값(기온, 바람)만 고친다.
// 실황을 받지 못할 때(오프라인, 접속 실패) 쓰는 평년 날씨. 서울 1991~2020 기후평년값의 월별 강수일수(기상청, 연 108.8일)를
//   그 달 날수로 나눈 확률로 그날이 비 오는 날인지 정하고(날짜 해시라 누구에게나 같은 날), 비 오는 날은 하루 중 한 덩어리(4~11시간,
//   시작 3~18시)에만 내린다. 평년 기온(그 위도)이 1도 아래면 눈. 시간 모양은 추정
//   지역: 관측소 여덟(1991~2020 평년 강수일수 0.1 mm 이상, 기상청) 중 가장 가까운 곳의 표. 같은 날 해시 하나를 각 관측소 확률과 견주어
//   비구름이 전국에 함께 지나가는 날이 많다(겨울 서해안 광주, 제주는 눈비 날이 서울의 1.5~2배, 대구 부산은 적음). 가장 가까운 관측소로 나눈 것은 추정
export const RAIN_DAYS = [6.1, 5.8, 7.0, 8.4, 8.6, 9.9, 16.3, 14.7, 9.1, 6.1, 8.8, 7.8];
// 평년 비 세기(mm/h, 추정): 서울 1991~2020 월 강수량(영문 위키 기후표, 기상청)을 그달 강수일수(RAIN_DAYS)와 덩어리 평균 7.5시간으로 나눠
//   비 오는 시간 평균 세기(서울 1월 0.4, 7월 3.4 mm/h)로 보고, 날마다 해시로 로그 정규(RAIN_DAY_SD 1.2, 평균 1) 흔듦: 장마철 큰비와 겨울 이슬비. 1.2는 하루 100 mm 넘는 호우일이 기상청 신평년(서울 1.9,
//   부산 2.2, 강릉 1.5, 대구 0.7일; 2021-03-25 보도자료)과 비슷하게 나오는 값(모형 추정, 0.8이면 서울 0.6일). 지역은 가까운 관측소(CLIM_ST 다섯째, climMm)의 강수량과 강수일수
export const RAIN_MM = [16.8, 28.2, 36.9, 72.9, 103.6, 129.5, 414.4, 348.2, 141.5, 52.2, 51.1, 22.6], RAIN_DAY_SD = 1.2;
export function climRainMm(t = Date.now(), DAYS = RAIN_DAYS, MM = RAIN_MM) { const k = new Date(t + 9 * 36e5), m = k.getUTCMonth(); let z = 0; for (let j = 0; j < 3; j++) { let h = fnv('rm' + k.toISOString().slice(0, 10) + j); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); z += ((h ^ (h >>> 16)) >>> 0) / 4294967296 - .5; } return Math.round((MM[m] / DAYS[m] / 7.5 * Math.exp(RAIN_DAY_SD * 2 * z - RAIN_DAY_SD * RAIN_DAY_SD / 2) + TY_MM * climTyphoon(t, stLat(DAYS))) * 10) / 10; }
// 평년 날씨 뇌우(추정): 6~9월 평년 비 세기가 THUNDER_MM mm/h 이상인 날(여름 소나기성 큰비)은 번개. 서울 7월 비 오는 날의 약 13%
export const THUNDER_MM = 6;
export function climThunder(on, mm, t = Date.now()) { const m = new Date(t + 9 * 36e5).getUTCMonth(); return !!on && m >= 5 && m <= 8 && mm >= THUNDER_MM; }
export const CLIM_ST = [
  ['seoul', 37.57, 126.97, RAIN_DAYS, RAIN_MM], /* 다섯째: 월 강수량 mm(같은 표) */
  ['busan', 35.10, 129.03, [5.4, 5.9, 8.3, 9.2, 9.1, 10.4, 13.6, 11.9, 9.2, 5.3, 6.0, 4.7], [34.5, 49.6, 89.7, 140.9, 155.9, 188.4, 326.8, 266.5, 160.6, 79.6, 50.4, 33.8]],
  ['daegu', 35.88, 128.62, [4.5, 4.7, 7.1, 8.2, 8.8, 9.4, 13.9, 13.4, 9.3, 5.2, 5.1, 4.4], [18.6, 25.4, 49.0, 70.6, 77.9, 129.2, 223.9, 245.3, 142.4, 50.1, 29.7, 18.7]],
  ['gangneung', 37.75, 128.89, [6.2, 5.7, 8.8, 8.9, 9.1, 10.8, 16.0, 16.4, 11.8, 7.8, 7.3, 4.6], [47.9, 48.0, 65.1, 81.9, 79.2, 118.5, 250.2, 292.9, 229.3, 113.9, 81.1, 36.9]],
  ['gwangju', 35.17, 126.89, [10.1, 8.2, 8.8, 8.9, 9.0, 10.2, 15.1, 15.0, 9.6, 6.8, 8.8, 10.2], [32.6, 43.6, 61.9, 86.6, 91.4, 152.6, 294.2, 326.4, 145.0, 59.0, 50.2, 37.1]],
  ['jeju', 33.51, 126.53, [12.2, 10.2, 10.3, 9.4, 9.8, 11.7, 11.8, 13.2, 11.2, 6.7, 9.8, 11.5], [67.5, 57.2, 90.6, 89.7, 95.6, 171.2, 210.2, 272.3, 227.8, 95.1, 69.5, 55.6]],
  ['daejeon', 36.37, 127.37, [8.0, 7.0, 8.3, 8.3, 8.2, 9.9, 16.4, 14.8, 9.1, 6.1, 8.5, 9.3], [25.5, 37.2, 51.6, 81.6, 91.8, 167.3, 306.9, 299.8, 152.5, 59.3, 48.0, 29.7]],
  ['chuncheon', 37.90, 127.74, [6.2, 5.9, 7.3, 8.3, 9.1, 9.9, 15.6, 14.0, 8.3, 6.0, 8.0, 7.5], [18.6, 27.6, 33.5, 71.5, 99.4, 122.9, 398.2, 319.9, 128.1, 49.3, 48.3, 24.2]],
  // 관측소 일곱 더(1991~2020 강수일수 0.1 mm 이상, 월 강수량; 영문 위키 기후표 = 기상청, 2026-12 확인): 가장 가까운 관측소를 쓰니 충북, 전북,
  //   경북 북부, 동해안 남부, 전남 서해안, 강원 영서 남부, 경남 서부가 먼 관측소의 비, 눈 날수를 받았었다(목포 1월 11.0일 vs 광주)
  ['cheongju', 36.64, 127.44, [7.2, 6.4, 7.8, 8.3, 8.1, 9.4, 15.7, 14.0, 8.7, 6.1, 8.7, 8.8], [20.6, 29.0, 42.9, 75.5, 82.8, 140.0, 293.8, 274.2, 142.3, 58.0, 46.6, 26.7]],
  ['jeonju', 35.84, 127.12, [8.3, 6.9, 9.4, 8.7, 8.9, 10.3, 16.0, 15.0, 9.3, 6.6, 8.9, 9.0], [26.9, 36.8, 53.7, 78.4, 82.8, 159.0, 302.8, 289.6, 128.2, 57.3, 49.8, 34.0]],
  ['andong', 36.57, 128.71, [4.9, 4.9, 7.2, 8.0, 8.7, 9.6, 14.2, 13.9, 9.0, 5.7, 6.2, 5.5], [16.7, 24.9, 44.5, 74.0, 85.1, 123.1, 235.2, 226.4, 119.8, 46.5, 30.9, 18.6]],
  ['pohang', 36.03, 129.38, [5.7, 5.9, 8.5, 8.2, 8.5, 9.7, 13.7, 13.5, 11.3, 6.4, 6.2, 4.7], [39.8, 36.5, 60.5, 81.2, 84.6, 126.8, 200.6, 230.2, 189.3, 76.7, 40.1, 26.1]],
  ['mokpo', 34.82, 126.38, [11.0, 8.9, 9.0, 8.7, 9.4, 9.8, 13.2, 12.4, 8.9, 6.2, 8.6, 11.1], [31.8, 36.8, 64.9, 80.3, 91.3, 150.2, 220.7, 209.0, 137.7, 58.9, 48.9, 37.2]],
  ['wonju', 37.34, 127.95, [6.7, 6.2, 8.1, 8.9, 8.9, 10.1, 16.6, 14.9, 9.2, 6.0, 8.5, 7.6], [18.0, 28.5, 43.8, 73.0, 86.1, 136.7, 357.8, 289.8, 147.0, 52.7, 42.1, 23.5]],
  ['jinju', 35.16, 128.04, [4.5, 5.1, 7.3, 8.9, 9.2, 10.5, 14.2, 14.2, 9.8, 5.0, 5.7, 4.3], [28.0, 45.6, 77.6, 126.4, 137.3, 174.3, 312.2, 296.8, 180.7, 68.3, 44.7, 26.1]],
  // 서산, 여수, 울산, 속초(1991~2020, 기상청; 영문 위키 기후표 2026-12 확인)
  ['seosan', 36.77, 126.49, [8.6, 6.6, 6.6, 7.8, 8.0, 9.3, 14.8, 13.8, 8.1, 6.3, 9.7, 11.5], [23.5, 31.1, 41.5, 74.7, 101.1, 138.2, 274.6, 283.5, 144.4, 53.0, 54.1, 34.2]],
  ['yeosu', 34.74, 127.74, [4.9, 5.7, 8.0, 8.8, 9.6, 10.5, 13.8, 12.1, 9.2, 4.8, 6.1, 5.0], [24.5, 44.6, 83.9, 125.2, 143.5, 194.3, 276.8, 264.8, 151.7, 66.6, 46.8, 26.4]],
  ['ulsan', 35.56, 129.32, [5.5, 6.0, 8.2, 8.8, 9.3, 10.0, 13.6, 12.7, 10.5, 5.8, 5.9, 4.5], [38.6, 39.9, 68.4, 96.9, 107.4, 155.5, 234.1, 234.1, 170.3, 74.8, 44.2, 28.4]],
  ['sokcho', 38.25, 128.56, [5.8, 5.9, 8.3, 8.6, 9.3, 11.5, 15.7, 15.2, 11.7, 7.0, 7.9, 4.7], [43.5, 45.9, 52.3, 73.3, 88.5, 119.5, 265.6, 298.0, 200.6, 87.9, 92.0, 40.1]],
];
// 관측소 평년 기온(1991~2020, 기상청; 영문 위키 기후표). 높이는 보지 않음(산간은 실제보다 따뜻하게 나옴, 추정): [이름, 위도, 경도, 월평균, 월평균 최고, 월평균 최저]. 서울은 위도 모형의 기준이라 뺌
export const TEMP_ST = [
  ['busan', 35.10, 129.03, [3.6, 5.4, 9.1, 13.8, 17.9, 21.0, 24.4, 26.1, 22.6, 17.9, 11.9, 5.8], [8.2, 10.2, 13.8, 18.2, 22.0, 24.6, 27.5, 29.5, 26.4, 22.5, 16.6, 10.4], [-.1, 1.5, 5.3, 10.1, 14.6, 18.3, 22.1, 23.7, 19.8, 14.5, 8.3, 2.0]],
  ['daegu', 35.88, 128.62, [1.1, 3.5, 8.4, 14.5, 19.7, 23.4, 26.3, 26.7, 22.1, 16.2, 9.4, 3.0], [5.9, 8.8, 14.2, 20.6, 25.7, 28.7, 30.8, 31.3, 27.0, 22.0, 14.9, 7.9], [-2.9, -1.1, 3.3, 8.8, 14.1, 18.8, 22.8, 23.1, 18.0, 11.4, 4.8, -1.2]],
  ['gangneung', 37.75, 128.89, [.9, 2.7, 7.0, 13.1, 17.9, 21.3, 24.7, 25.0, 20.5, 15.6, 9.5, 3.3], [5.3, 7.1, 11.7, 17.9, 22.7, 25.4, 28.1, 28.6, 24.6, 20.3, 14.0, 7.7], [-2.7, -1.3, 2.6, 8.2, 13.3, 17.5, 21.6, 21.9, 17.0, 11.5, 5.6, -.5]],
  ['gwangju', 35.17, 126.89, [1.0, 2.9, 7.5, 13.4, 18.7, 22.7, 25.9, 26.5, 22.2, 16.1, 9.6, 3.2], [5.7, 8.3, 13.6, 19.9, 24.8, 27.9, 30.0, 30.9, 27.1, 21.9, 15.0, 8.0], [-2.7, -1.5, 2.4, 7.8, 13.4, 18.7, 22.8, 23.2, 18.2, 11.2, 5.0, -.8]],
  ['jeju', 33.51, 126.53, [6.1, 6.8, 9.8, 14.2, 18.3, 21.7, 26.2, 27.2, 23.3, 18.6, 13.3, 8.3], [8.6, 9.9, 13.3, 18.0, 22.1, 24.9, 29.3, 30.1, 26.1, 21.6, 16.4, 11.0], [3.7, 4.0, 6.6, 10.8, 15.0, 19.1, 23.7, 24.8, 20.9, 15.7, 10.4, 5.6]],
  ['chuncheon', 37.90, 127.74, [-4.1, -1.0, 5.0, 11.7, 17.6, 22.2, 24.9, 25.0, 19.8, 12.7, 5.3, -2.0], [1.9, 5.4, 11.6, 18.9, 24.3, 28.1, 29.3, 29.9, 25.6, 19.6, 11.2, 3.5], [-9.3, -6.7, -1.1, 4.7, 11.3, 17.0, 21.3, 21.3, 15.3, 7.5, .4, -6.6]],
  ['daejeon', 36.37, 127.37, [-1.0, 1.4, 6.6, 13.0, 18.5, 22.7, 25.5, 26.0, 21.2, 14.6, 7.7, 1.0], [4.1, 7.0, 12.7, 19.4, 24.5, 27.9, 29.6, 30.3, 26.3, 20.8, 13.5, 6.2], [-5.5, -3.6, 1.1, 6.9, 12.8, 18.1, 22.2, 22.5, 17.0, 9.4, 2.8, -3.4]],
  // 내륙, 남해안 관측소 일곱(1991~2020 평년, 기상청; 영문 위키 기후표 2026-12 확인): 대전, 대구, 광주만 있으면 충북 북부, 전북, 경북 북부 내륙, 강원 영서 남부,
  //   전남 서해안, 동해안 남부, 경남 서부가 먼 관측소 값으로 섞였다(안동 1월 -1.8도가 대구 1.1과 대전 -1.0 사이로 나옴)
  ['cheongju', 36.64, 127.44, [-1.5, 1.0, 6.5, 13.0, 18.7, 23.0, 25.8, 26.2, 21.3, 14.6, 7.5, .6], [3.4, 6.4, 12.5, 19.6, 24.8, 28.2, 30.0, 30.6, 26.4, 20.7, 13.0, 5.4], [-5.8, -3.8, 1.0, 7.0, 13.1, 18.4, 22.4, 22.6, 17.0, 9.4, 2.6, -3.7]],
  ['jeonju', 35.84, 127.12, [0.0, 2.0, 6.8, 12.9, 18.5, 22.8, 26.2, 26.5, 21.9, 15.4, 8.8, 2.2], [4.8, 7.5, 13.0, 19.7, 25.0, 28.4, 30.6, 31.3, 27.4, 21.7, 14.4, 7.1], [-4.3, -2.8, 1.4, 6.9, 12.7, 18.2, 22.7, 22.9, 17.4, 10.1, 3.9, -2.1]],
  ['andong', 36.57, 128.71, [-1.8, .8, 6.0, 12.4, 17.8, 21.9, 24.8, 25.1, 20.0, 13.5, 6.4, -.1], [4.0, 7.0, 12.6, 19.5, 24.7, 27.9, 29.5, 30.1, 25.8, 20.5, 13.0, 5.9], [-7.2, -5.1, -.2, 5.5, 11.2, 16.5, 21.0, 21.2, 15.5, 8.0, 1.0, -5.3]],
  ['pohang', 36.03, 129.38, [2.2, 4.3, 8.6, 14.1, 18.6, 21.8, 25.4, 26.0, 21.9, 16.9, 10.6, 4.3], [6.7, 9.0, 13.3, 19.1, 23.5, 25.8, 29.0, 29.5, 25.5, 21.4, 15.4, 8.9], [-1.5, .2, 4.2, 9.6, 14.4, 18.6, 22.5, 23.3, 18.9, 13.1, 6.6, .5]],
  ['mokpo', 34.82, 126.38, [1.8, 3.0, 6.9, 12.4, 17.5, 21.6, 25.1, 26.3, 22.3, 16.6, 10.4, 4.2], [5.8, 7.6, 11.9, 17.5, 22.3, 25.7, 28.4, 30.0, 26.5, 21.5, 14.9, 8.3], [-1.3, -.6, 2.9, 8.2, 13.5, 18.5, 22.7, 23.5, 19.0, 12.7, 6.6, .7]],
  ['wonju', 37.34, 127.95, [-3.1, -.3, 5.5, 12.2, 17.9, 22.4, 25.1, 25.3, 20.2, 13.3, 6.0, -1.1], [2.4, 5.6, 11.8, 19.1, 24.4, 28.1, 29.7, 30.3, 25.9, 20.0, 12.0, 4.3], [-8.0, -5.6, -.3, 5.7, 11.8, 17.3, 21.4, 21.5, 15.5, 7.8, 1.0, -5.7]],
  ['jinju', 35.16, 128.04, [.3, 2.6, 7.3, 12.9, 18.0, 21.8, 25.3, 25.9, 21.4, 15.0, 8.2, 2.1], [7.2, 9.6, 14.2, 19.9, 24.6, 27.4, 29.6, 30.6, 26.9, 22.3, 15.6, 9.2], [-5.5, -3.7, .6, 6.0, 11.6, 17.2, 21.9, 22.2, 16.7, 8.9, 2.0, -3.8]],
  // 서산(충남 서해안), 여수(전남 동부 남해안), 울산, 속초(영동 북부) 1991~2020 평년(기상청; 영문 위키 기후표 2026-12 확인)
  ['seosan', 36.77, 126.49, [-1.6, 0.1, 4.9, 10.9, 16.6, 21.3, 24.5, 25.3, 20.7, 14.1, 7.4, 0.8], [3.3, 5.6, 10.8, 17.3, 22.5, 26.4, 28.5, 29.7, 26.1, 20.5, 13.0, 5.7], [-6.2, -4.9, -.7, 5.0, 11.4, 17.0, 21.5, 21.7, 16.1, 8.6, 2.2, -3.7]],
  ['yeosu', 34.74, 127.74, [2.8, 4.4, 8.3, 13.3, 17.9, 21.2, 24.5, 26.0, 22.6, 17.5, 11.3, 5.1], [6.6, 8.5, 12.4, 17.4, 21.7, 24.4, 27.3, 28.9, 25.8, 21.3, 15.1, 8.9], [-.3, 0.9, 4.8, 9.9, 14.7, 18.8, 22.5, 23.8, 20.0, 14.5, 8.2, 2.0]],
  ['ulsan', 35.56, 129.32, [2.4, 4.3, 8.4, 13.7, 18.2, 21.6, 25.2, 26.0, 21.7, 16.5, 10.4, 4.3], [7.4, 9.6, 13.7, 19.3, 23.7, 26.1, 29.2, 30.0, 26.0, 21.8, 15.9, 9.6], [-1.8, -.3, 3.5, 8.5, 13.4, 17.7, 22.1, 22.8, 18.2, 12.1, 5.7, -.1]],
  ['sokcho', 38.25, 128.56, [0.1, 1.9, 6.3, 11.9, 16.3, 19.8, 23.4, 24.1, 20.1, 15.1, 8.8, 2.5], [4.2, 6.0, 10.6, 16.5, 20.9, 23.5, 26.7, 27.5, 24.0, 19.5, 13.1, 6.6], [-3.8, -2.2, 1.8, 7.3, 12.1, 16.5, 20.6, 21.2, 16.5, 10.8, 4.7, -1.5]],
];
// 봄 황사 평년 날수(1991~2020, 대전 관측 기준 충남권: 3월 2.1, 4월 2.4, 5월 1.4일, 기상청 대전지방기상청 2026 봄철 전망). 다른 달과
//   다른 지역도 이 표(추정). 황사 날은 비가 오지 않는 동안 하루 종일 누런 박무(haze, 날짜 해시라 전국 같은 날)
export const DUST_DAYS = [0, 0, 2.1, 2.4, 1.4, 0, 0, 0, 0, 0, 0, 0];
// 평년 안개 날수(1991~2020, 대전 133 지점 월별, 기상청 대전지방기상청 신기후평년값 보고서; 한 해 15.9일). 다른 지역도 이 표(추정).
//   안개 날은 새벽에 끼어 해 뜬 뒤 걷히는 복사 안개로 봄: 4시부터 8~10시까지(추정). 날짜와 관측소 해시라 곳마다 다른 날. 비 오는 동안은 비
export const FOG_DAYS = [1.4, 1.6, 1.1, .6, .8, .7, .4, .7, 1.6, 2.7, 2.5, 1.8];
export function climFogBlock(t = Date.now(), DAYS = RAIN_DAYS) { /* 그날 안개 [4, 걷히는 시각] 또는 null */
  const k = new Date(t + 9 * 36e5), y = k.getUTCFullYear(), m = k.getUTCMonth(), p = FOG_DAYS[m] / new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const key = (CLIM_ST.find(c => c[3] === DAYS)?.[0] || 'x') + y + '-' + (m + 1) + '-' + k.getUTCDate();
  return (fnv('fg' + key) % 10000) / 10000 < p ? [4, 8 + (fnv('fe' + key) % 3)] : null;
}
export function climFog(t = Date.now(), DAYS = RAIN_DAYS) { const b = climFogBlock(t, DAYS), h = ((t + 9 * 36e5) % 864e5) / 36e5; return !!b && h >= b[0] && h < b[1]; }
export function climDust(t = Date.now()) {
  const k = new Date(t + 9 * 36e5), y = k.getUTCFullYear(), m = k.getUTCMonth(), p = DUST_DAYS[m] / new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return p > 0 && (fnv('cd' + y + '-' + (m + 1) + '-' + k.getUTCDate()) % 10000) / 10000 < p;
}
// 평년 초미세먼지(PM2.5, ㎍/㎥, 실황이 없을 때): 2024 전국 연평균 15.6, 나쁨(일평균 36 이상) 10일(환경부 2025 발표), 계절관리제
//   기간(12~3월) 전국 평균 21(5차, 2023-12~2024-03). 달별 모양 PM_MONTH는 이 두 값에 맞춘 추정(겨울, 봄 높고 여름 낮음).
//   날마다 로그정규 흔들림(PM_SD, 고농도는 넓은 기압 배치라 전국 같은 날, 어제와 이어짐)으로 한 해 나쁨 날 약 10일(추정).
//   지역: 남쪽 바닷가와 제주가 낮음(시도 연평균 12.3~18.9), 위도로 PM_LAT 배(추정). 비 오는 동안 씻겨 PM_WET 배.
//   PM10은 PM2.5의 PM10_K 배(추정), 황사 날(climDust)은 PM10 PM_DUST10 이상
export const PM_MONTH = [22, 21, 21, 17, 15, 13, 10, 9, 9, 12, 18, 20], PM_SD = .38, PM_WET = .6, PM10_K = 1.8, PM_DUST10 = 160;
export const PM_LAT = la => Math.min(1.08, Math.max(.8, .8 + (la - 33.5) * .08));
const pmH = s => { let h = fnv(s); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (((h ^ (h >>> 16)) >>> 0) + .5) / 4294967296; };
const pmZ = (y, m, d) => { const u = pmH('pa' + y + '-' + m + '-' + d), v = pmH('pb' + y + '-' + m + '-' + d); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
export function climPm(t = Date.now(), la = 37.57, wet = false) {
  const k = new Date(t + 9 * 36e5), q = new Date(t + 9 * 36e5 - 864e5), m = k.getUTCMonth();
  const z = .7 * pmZ(k.getUTCFullYear(), m + 1, k.getUTCDate()) + .714 * pmZ(q.getUTCFullYear(), q.getUTCMonth() + 1, q.getUTCDate());
  const pm25 = Math.round(PM_MONTH[m] * Math.exp(PM_SD * z - PM_SD * PM_SD / 2) * PM_LAT(la) * (wet ? PM_WET : 1));
  return { pm25, pm10: Math.max(Math.round(pm25 * PM10_K), climDust(t) && !wet ? PM_DUST10 : 0) };
}
// 평년 날씨의 미세먼지 나쁨 날(마른 날 PM2.5 36 이상, 환경부 등급): 하늘이 뿌옇게(haze, 흰 박무; 누런 하늘은 황사 날만)
export const climPmBad = (t = Date.now(), la = 37.57) => climPm(t, la).pm25 >= 36; /* DUST_BAD.pm25와 같음(그 표는 아래에 있어 모듈 시작 때 못 씀) */
// 위도, 경도에서 가장 가까운 관측소의 월별 강수일수 표
export function climMm(la = 37.57, lo = 126.97) { const d = climDays(la, lo); return CLIM_ST.find(c => c[3] === d)?.[4] || RAIN_MM; } /* climDays와 같은 관측소의 월 강수량 */
export function climDays(la = 37.57, lo = 126.97) {
  let best = RAIN_DAYS, bd = Infinity;
  for (const [, a, o, d] of CLIM_ST) { const e = (la - a) ** 2 + ((lo - o) * .82) ** 2; if (e < bd) { bd = e; best = d; } }
  return best;
}
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// 평년 날씨 태풍(추정): 우리나라에 영향을 준 태풍 평년(1991~2020, 기상청 태풍 통계) 6월 0.3, 7월 1.0, 8월 1.2, 9월 0.8, 10월 0.1개(연 3.4).
//   달마다 TY_SLOTS 자리에 날짜 해시로 (평년 수 / 자리) 확률만큼 태풍을 두고, 시작 시각과 세기(sev .55~1)도 해시. 영향은 TY_H시간 동안 세모꼴로
//   오르내리고, 북으로 올라오며 위도 1도에 TY_LAG시간 늦게, 남쪽이 셈(제주 1, 부산 약 .65, 서울 .3까지, 위도 기준 TY_LAT0). 세기 k(0~1)가
//   TY_WET 넘으면 비, 비 세기에 TY_MM x k mm/h를 더하고 바람을 1 + TY_WIND x k 배. 길, 경로, 세기는 모두 모형 추정(실제 태풍 예보 아님).
//   전국 같은 태풍(해마다 같은 해시)이라 모든 플레이어가 같은 날 겪음. 평년 월 강수량에 태풍 비가 이미 들어 있어 조금 더 많아짐(추정).
//   TY_MM 6: 모형 호우일(하루 100 mm 이상) 제주 1.55 -> 1.95일(신평년 1.9), 부산 2.4 -> 2.55(2.2)
export const TY_MONTH = [0, 0, 0, 0, 0, .3, 1.0, 1.2, .8, .1, 0, 0], TY_SLOTS = 3, TY_H = 30, TY_LAG = 3, TY_LAT0 = 33.3, TY_WET = .2, TY_MM = 6, TY_WIND = 5;
const tyHash = s => { let h = fnv(s); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const TY_Y = new Map();
export function typhoons(y) {
  if (TY_Y.has(y)) return TY_Y.get(y);
  const L = [];
  for (let m = 5; m <= 9; m++) for (let k = 0; k < TY_SLOTS; k++) if (tyHash('ty' + y + ':' + m + ':' + k) < TY_MONTH[m] / TY_SLOTS) {
    const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), d = Math.floor(tyHash('tyd' + y + ':' + m + ':' + k) * dim), h = Math.floor(tyHash('tyh' + y + ':' + m + ':' + k) * 24);
    L.push({ t0: Date.UTC(y, m, d + 1, h) - 9 * 36e5, sev: Math.round((.55 + .45 * tyHash('tys' + y + ':' + m + ':' + k)) * 100) / 100 });
  }
  L.sort((a, b) => a.t0 - b.t0); TY_Y.set(y, L); return L;
}
export const tyLocal = lat => Math.max(.3, Math.min(1, 1 - ((Number.isFinite(lat) ? lat : 37.57) - TY_LAT0) * .2));
export function climTyphoon(t = Date.now(), lat = 37.57) {
  const y = new Date(t + 9 * 36e5).getUTCFullYear(), lag = Math.max(0, (Number.isFinite(lat) ? lat : 37.57) - TY_LAT0) * TY_LAG * 36e5; let k = 0;
  for (const e of typhoons(y)) { const d = (t - e.t0 - lag) / 36e5; if (d >= 0 && d <= TY_H) k = Math.max(k, e.sev * tyLocal(lat) * (1 - Math.abs(d - TY_H / 2) / (TY_H / 2))); }
  return Math.round(k * 100) / 100;
}
// 그 KST 날 그 위도의 태풍: 가장 센 k와 비바람(TY_WET 넘는) 시각 [from, to](시, 0~24) 또는 null
export function tyDay(t = Date.now(), lat = 37.57) { const d0 = t - ((t + 9 * 36e5) % 864e5); let k = 0, a = null, b = null, pk = 12, sm = 0, n = 0; for (let h = 0; h < 24; h++) { const v = climTyphoon(d0 + (h + .5) * 36e5, lat); if (v > k) { k = v; pk = h + .5; } if (v >= TY_WET) { if (a == null) a = h; b = h + 1; sm += v; n++; } } return { k, from: a, to: b, pk, km: n ? sm / n : 0 }; } /* km: 비바람 시간 평균 세기 */
const stLat = DAYS => CLIM_ST.find(c => c[3] === DAYS)?.[1] ?? 37.57;
// 그 KST 날의 비 덩어리 [시작 시, 끝 시] 또는 null
// 달마다 하나인 평년값을 날짜 따라 매끄럽게(추정): 달 가운데 날 값을 곧게 이으면 꼭대기 달(8월, 1월)의 한 달 평균이 평년보다 덜 나오므로
//   잇는 마디 값을 조금 밖으로 밀어 이은 선의 달 평균이 평년 그대로 되게 함(monthNodes: 달 평균 = (앞 달 + 6 x 이 달 + 다음 달) / 8 을 되풀이로 풂).
//   monthPos(t) = [이 달, 이은 이웃 달, 이웃 쪽 비율 0~0.5]. 달 첫날 자정에 값이 뛰지 않음(습도 7월 1일 10 %p, 바람 9월 1일)
export const monthNodes = a => { let v = a.slice(); for (let i = 0; i < 40; i++) v = v.map((x, m) => x + a[m] - (v[(m + 11) % 12] + 6 * x + v[(m + 1) % 12]) / 8); return v; };
export function monthPos(t = Date.now()) { const k = new Date(t + 9 * 36e5), m = k.getUTCMonth(), d = (k.getUTCDate() - 1) / new Date(Date.UTC(k.getUTCFullYear(), m + 1, 0)).getUTCDate() - .5; return [m, (m + (d < 0 ? 11 : 1)) % 12, Math.abs(d)]; }
export const monthAt = (N, t = Date.now()) => { const [m, mb, ad] = monthPos(t); return N[m] + (N[mb] - N[m]) * ad; };
const RAIN_N = new WeakMap();
export function rainBlock(t = Date.now(), DAYS = RAIN_DAYS) {
  const k = new Date(t + 9 * 36e5), y = k.getUTCFullYear(), m = k.getUTCMonth(), key = y + '-' + (m + 1) + '-' + k.getUTCDate();
  let N = RAIN_N.get(DAYS); if (!N) RAIN_N.set(DAYS, N = monthNodes(DAYS.map((d, i) => d / [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i])));
  const p = Math.max(0, monthAt(N, t)); /* 하루 비 확률도 날짜 따라 매끄럽게(6월 30일에서 7월 1일로 뛰지 않음, 달 기댓값은 평년) */
  if ((fnv('cr' + key) % 10000) / 10000 >= p) return null;
  const s = 3 + (fnv('cs' + key) % 16), L = 4 + (fnv('cl' + key) % 8); return [s, s + L];
}
// 평년 날씨 눈발(추정): 강수량이 잡히지 않을 만큼 잠깐 흩날리는 눈. 기상청 눈일수는 눈이 조금이라도 관측된 날이라 강수일수보다 많고(서해안,
//   영동, 제주는 바다를 건너온 눈구름) 비 덩어리만으로는 서울 눈일수가 10일 남짓이었음. 11~3월 비 덩어리 없는 날 관측소별 확률 FLURRY로
//   7~18시에 한두 시간, 그 시각 기온이 FLURRY_T 2도 아래일 때만 눈(지상 2도 안팎까지는 눈이 섞여 내림)(쌓임 FLURRY_MM cm/h). 확률은 모형 눈일수가 기상청 신평년 눈일수(서울 24.0, 강릉 19.5,
//   대전 28.9, 광주 28.4, 부산 4.2, 대구 11.3, 제주 18.2일; 2021-03-25 보도자료)에 가깝도록 맞춘 값, 춘천은 서울 값(추정). 제주는 아래 SEA_SNOW
//   새 관측소 일곱은 영문 위키 기후표 눈일수(청주 28.5, 전주 24.4, 안동 17.0, 포항 7.1, 목포 26.1, 진주 7.2일, 1991~2020; 원주 27.1일, 1981~2010)에 3년 모형으로
//   맞춘 값(진주는 눈발 없이도 7.3일). 목포는 서해안 해기차 눈이라 SEA_SNOW .5도(추정). 서산 31.8, 여수 9.4, 울산 6.1, 속초 17.3일도 같은 식
//   (서산, 속초 SNOW_K는 서해안, 영동 이웃 값 1.2, 2: 추정)
export const FLURRY = { seoul: .25, busan: .03, daegu: .13, gangneung: .5, gwangju: .75, jeju: .6, daejeon: .45, chuncheon: .25,
  cheongju: .54, jeonju: .63, andong: .23, pohang: .07, mokpo: .84, wonju: .32, jinju: 0,
  seosan: .5, yeosu: .43, ulsan: .04, sokcho: .39 }, FLURRY_MM = .1, FLURRY_T = 2;
// 제주는 겨울 찬 공기가 따뜻한 바다를 건너며 만드는 소나기 눈구름(해기차 눈)이 지상 기온이 몇 도 높아도 눈, 싸락눈으로 떨어져 눈일수가 1월 평균
//   기온(약 6도)에 비해 많음: 비 덩어리가 눈이 되는 문턱(1도)과 눈발 문턱(FLURRY_T)을 관측소마다 SEA_SNOW도 올림(값은 모형 제주 눈일수가
//   신평년 18.2일에 가깝도록 맞춘 추정)
export const SEA_SNOW = { jeju: 3.5, mokpo: .5 };
const seaSnow = (DAYS = RAIN_DAYS) => SEA_SNOW[CLIM_ST.find(c => c[3] === DAYS)?.[0]] || 0;
export const snowT = (DAYS = RAIN_DAYS) => 1 + seaSnow(DAYS), flurryT = (DAYS = RAIN_DAYS) => FLURRY_T + seaSnow(DAYS);
// 눈 깊이 배율(물 1 mm당 cm, 추정): 기본 1(물 1 mm = 눈 1 cm)에 관측소마다 곱함. 영동, 호남 서해안은 바다를 건너온 가볍고 많은 눈, 서울, 대전, 영남은
//   젖은 눈이 많아 덜 쌓임. 모형 폭설일(하루 5 cm 이상)이 기상청 신평년(서울 1.4, 강릉 4.1, 대전 1.3, 광주 3.5, 부산 0.2, 대구 0.5, 제주 0.3일;
//   2021-03-25 보도자료)에 가깝도록 맞춘 값, 춘천은 서울 값. 제주는 영상 기온의 젖은 눈, 싸락눈이 대부분이라 작게
//   청주 .7, 전주 .7은 같은 보도자료 폭설일(둘 다 1.9일)에 8년 모형으로 맞춤(2.0일). 나머지 새 관측소는 비슷한 이웃 값(추정): 목포 광주, 원주 춘천, 안동 대구, 포항 진주 부산
export const SNOW_K = { seoul: .6, busan: .3, daegu: .6, gangneung: 2, gwangju: 1.7, jeju: .25, daejeon: .55, chuncheon: .6,
  mokpo: 1.7, jeonju: .7, cheongju: .7, wonju: .6, andong: .6, pohang: .3, jinju: .3,
  seosan: 1.2, yeosu: .3, ulsan: .3, sokcho: 2 };
export const snowK0 = (DAYS = RAIN_DAYS) => SNOW_K[CLIM_ST.find(c => c[3] === DAYS)?.[0]] ?? 1;
export function flurryBlock(t = Date.now(), DAYS = RAIN_DAYS) {
  const k = new Date(t + 9 * 36e5), m = k.getUTCMonth(); if (m > 2 && m < 10) return null;
  const q = FLURRY[CLIM_ST.find(c => c[3] === DAYS)?.[0]] || 0, key = k.toISOString().slice(0, 10); if (!q || rainBlock(t, DAYS)) return null;
  let h = fnv('fl' + key); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = (h ^ (h >>> 16)) >>> 0;
  if (h / 4294967296 >= q) return null; const s = 7 + (fnv('fs' + key) % 11); return [s, s + 1 + (fnv('fz' + key) % 2)];
}
// 지금(KST) 평년 날씨 모드: 'rain' | 'snow' | 'haze'(봄 황사) | 'clear'. tNorm = 그 자리 평년 기온(도). 자정을 넘는 덩어리는 전날 것을 이어 봄
export function wetAt(t = Date.now(), DAYS = RAIN_DAYS) { const h = ((t + 9 * 36e5) % 864e5) / 36e5, on = (b, hh) => !!b && hh >= b[0] && hh < b[1]; return on(rainBlock(t, DAYS), h) || on(rainBlock(t - 864e5, DAYS), h + 24) || climTyphoon(t, stLat(DAYS)) >= TY_WET; } /* 비 덩어리 안(자정 넘는 전날 것 포함) */
export function climateMode(t = Date.now(), tNorm = 10, DAYS = RAIN_DAYS) {
  const h = ((t + 9 * 36e5) % 864e5) / 36e5, on = (b, hh) => !!b && hh >= b[0] && hh < b[1];
  const wet = wetAt(t, DAYS);
  return wet ? (tNorm < snowT(DAYS) ? 'snow' : 'rain') : tNorm < flurryT(DAYS) && on(flurryBlock(t, DAYS), h) ? 'snow' : climDust(t) || climFog(t, DAYS) || climPmBad(t, stLat(DAYS)) ? 'haze' : 'clear'; /* 안개, 미세먼지 나쁨도 haze(짙은 안개 표시는 climTick이 climFog로) */
}
// 평년 날씨 구름(%): 비, 눈 덩어리 3시간 앞부터 짙어지고(40 -> 95%) 그친 뒤 2시간 동안 걷힘(90 -> 40%). 그 밖은 null(맑음). 모양은 추정
export function climCloud(t = Date.now(), DAYS = RAIN_DAYS) {
  const h = ((t + 9 * 36e5) % 864e5) / 36e5; let c = null;
  for (const o of [-1, 0, 1]) { const b = rainBlock(t + o * 864e5, DAYS); if (!b) continue; const s = b[0] + o * 24, e = b[1] + o * 24;
    const v = h >= s - 3 && h < s ? 40 + 55 * (1 - (s - h) / 3) : h >= e && h < e + 2 ? 90 - 25 * (h - e) : null; if (v != null) c = Math.max(c ?? 0, v); }
  return c == null ? null : Math.round(c);
}
// 평년 하늘 구름(%, 비 없는 날도): 1991~2020 가조율(일조 가능 시간 대비 %, 기상청, 영문 위키 기후표; 광주, 춘천은 표 출처가 1981~2010)로 그달 평균 구름을
//   100 - 가조율로 보고, 날마다 해시로 +-40%를 흔듦(KST 날짜, 전국 같은 날). 위도, 경도를 주면 관측소 열아홉을 거리 제곱 역수로 섞음(제주 겨울 흐림 22%,
//   강릉 대구 부산 겨울 맑음 60% 넘음). 서울 7월 평균 73%(장마 흐림), 10월 43%. 비 앞뒤 climCloud가 더 짙으면 그쪽(추정)
export const SUN_PCT = [52.3, 53.6, 51.0, 51.9, 48.4, 41.2, 26.8, 36.2, 47.2, 57.1, 50.2, 51.1];
export const SUN_ST = [
  [37.57, 126.97, SUN_PCT],
  [35.10, 129.03, [63.6, 59.3, 52.0, 53.6, 51.1, 41.4, 37.5, 48.2, 44.9, 59.6, 62.6, 67.0]],
  [35.88, 128.62, [62.2, 60.3, 54.7, 56.1, 52.7, 42.1, 34.1, 39.5, 43.2, 58.1, 58.3, 62.7]],
  [37.75, 128.89, [60.0, 56.7, 50.3, 51.6, 47.5, 37.3, 30.8, 35.1, 42.1, 54.1, 55.9, 61.5]],
  [35.17, 126.89, [51.1, 53.4, 51.8, 54.3, 51.3, 39.0, 32.9, 41.4, 46.3, 58.5, 52.7, 51.1]],
  [33.51, 126.53, [22.2, 34.0, 42.8, 49.8, 49.2, 39.7, 44.7, 47.2, 43.5, 50.7, 40.2, 27.4]],
  [37.90, 127.74, [54.1, 56.6, 53.3, 54.5, 50.2, 45.3, 32.1, 40.1, 46.6, 50.0, 46.4, 50.0]],
  [36.37, 127.37, [52.7, 56.1, 54.0, 54.0, 51.2, 41.3, 31.4, 37.6, 45.1, 56.1, 52.5, 53.9]],
  // 청주 전주 안동 포항 목포 원주 진주 가조율(1981~2010, 기상청; 영문 위키 기후표 2026-12 확인)
  [36.64, 127.44, [53.1, 55.9, 54.0, 56.6, 53.5, 44.6, 34.3, 42.5, 47.6, 57.3, 51.5, 52.4]], /* cheongju */
  [35.84, 127.12, [48.7, 51.3, 50.1, 53.9, 50.0, 39.6, 30.8, 38.4, 45.1, 55.6, 50.0, 47.0]], /* jeonju */
  [36.57, 128.71, [59.9, 59.7, 54.1, 55.6, 51.4, 43.4, 33.4, 39.8, 40.5, 52.0, 53.5, 58.9]], /* andong */
  [36.03, 129.38, [60.8, 57.5, 51.2, 54.4, 51.3, 42.0, 36.2, 40.7, 41.5, 55.4, 59.3, 63.0]], /* pohang */
  [34.82, 126.38, [45.7, 50.1, 49.6, 52.3, 49.9, 39.5, 35.8, 49.1, 48.2, 59.7, 53.5, 46.8]], /* mokpo */
  [37.34, 127.95, [52.8, 54.1, 51.1, 54.0, 50.3, 44.1, 32.8, 40.2, 46.8, 53.6, 48.7, 51.2]], /* wonju */
  [35.16, 128.04, [61.3, 59.3, 52.9, 52.7, 48.0, 36.7, 34.1, 39.9, 42.8, 56.8, 56.2, 62.4]], /* jinju */
  // 서산, 여수, 울산, 속초 가조율(1981~2010, 기상청; 영문 위키 기후표)
  [36.77, 126.49, [49.2, 55.2, 54.5, 55.8, 53.4, 44.0, 32.2, 43.7, 50.7, 58.2, 48.3, 47.0]], /* seosan */
  [34.74, 127.74, [61.6, 60.5, 54.8, 55.0, 50.8, 40.1, 35.9, 47.2, 48.0, 61.7, 61.3, 64.8]], /* yeosu */
  [35.56, 129.32, [61.2, 57.4, 50.6, 52.8, 49.5, 39.6, 34.2, 40.0, 40.3, 55.3, 58.8, 64.0]], /* ulsan */
  [38.25, 128.56, [60.0, 56.4, 51.4, 53.7, 48.9, 36.8, 30.6, 35.9, 44.2, 54.2, 55.4, 61.4]], /* sokcho */
];
export function sunPct(m, lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return SUN_PCT[m];
  let w = 0, v = 0; for (const [la, lo, S] of SUN_ST) { const q = 1 / ((lat - la) ** 2 + ((lon - lo) * .82) ** 2 + .02); w += q; v += q * S[m]; } return v / w;
}
export function climSky(t = Date.now(), lat = NaN, lon = NaN) { const k = new Date(t + 9 * 36e5), u = (h => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; })(fnv('sky' + k.toISOString().slice(0, 10))) / 4294967296; return Math.round(Math.max(0, Math.min(100, 100 - sunPct(k.getUTCMonth(), lat, lon) + (u - .5) * 80 + WINTER_SKY * winterZ(t)))); }
// 평년 날씨 맑은 날, 흐린 날의 일교차(배율, 추정): 구름이 낮 볕과 밤 복사 냉각을 함께 막아 흐린 날은 일교차가 줄고 맑은 날은 커짐(Dai, Trenberth, Karl 1999
//   J. Climate 12, 2451). 그달 평균 구름(100 - 가조율)보다 1%p 맑을 때마다 0.8% 크게 해 한 달 평균 일교차는 평년 그대로, 0.6~1.4로 자름
export function skyAmp(t = Date.now(), lat = NaN, lon = NaN) { const m = new Date(t + 9 * 36e5).getUTCMonth(); return Math.max(.6, Math.min(1.4, 1 + .008 * (100 - sunPct(m, lat, lon) - climSky(t, lat, lon)))); }
// 마른 날 낮 최고 보정(배, 추정): 평년 월평균 최고에는 비 오는 날(낮 폭 WET_DAMP 절반)도 섞여 있어, 비 날 비율 p만큼 마른 날 낮이 더 오름.
//   (1 - p/2) / (1 - p)를 낮(코사인 양수) 쪽에만 곱해 한 달 평균 최고는 평년 그대로, 밤 최저는 건드리지 않음. 이것이 없으면 평년 날씨에 폭염(33도)이 거의 없었음
//   (기상청 신평년 폭염일수 서울 8.7, 대구 27.0, 광주 15.6일; 2021-03-25 보도자료)
export function dryUp(t = Date.now(), lat = NaN, lon = NaN) { const m = new Date(t + 9 * 36e5).getUTCMonth(), p = Math.min(.6, (Number.isFinite(lat) ? climDays(lat, lon) : RAIN_DAYS)[m] / MDAY[m]); return (1 - p * .5) / (1 - p); }
const MDAY = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// 여름(6~9월) 비 날과 마른 날의 기온 차(도, 추정): 비 오는 날은 하루 내내 서늘하고 마른 날은 그만큼 더움(그달 비 날 비율 p로 평균은 평년 그대로).
//   1도는 모형 폭염일이 신평년(서울 8.7, 광주 15.6, 대전 12.1일)에 가까워지는 값(서울 5.9 -> 9.9일). 비 날은 그날 비 덩어리가 있는 날
export const WET_COOL = 1;
// 여름 치우침의 지역 폭(추정): 영동(강릉)은 서풍이 산을 넘어 내려오는 날(푄) 크게 덥고 동풍 날 서늘해 여름 날마다 기온 폭이 크고, 대구 분지도 큼.
//   전국 같은 치우침(climAnom)에 (k - 1)배를 더함. k는 신평년 폭염일, 열대야(기상청 2021-03-25: 강릉 12.7/13.3, 대구 27/17.4일)에 가까워지게 고른 값(강릉 1.7: 6/6 -> 10/15일, 대구 1.2: 열대야 13.8 -> 16.3일;
//   대구 폭염이 모자란 것은 폭이 아니라 분지의 한낮 평균 문제라 그대로)
export const SUMMER_ANOM_K = [[37.75, 128.89, 1.7], [35.88, 128.62, 1.2]];
export const summerK = (lat, lon) => { let k = 1; for (const [la, lo, v] of SUMMER_ANOM_K) { const d = Math.hypot(lat - la, (lon - lo) * .82); if (d < .45) k = Math.max(k, 1 + (v - 1) * Math.min(1, (.45 - d) / .25)); } return k; };
export function wetShift(t = Date.now(), lat = NaN, lon = NaN, wet = false) { const m = new Date(t + 9 * 36e5).getUTCMonth(); if (m < 5 || m > 8) return 0; const p = Math.min(.6, (Number.isFinite(lat) ? climDays(lat, lon) : RAIN_DAYS)[m] / MDAY[m]), k = Number.isFinite(lat) ? summerK(lat, lon) : 1; return (wet ? -WET_COOL : WET_COOL * p / (1 - p)) + (k > 1 ? (k - 1) * climAnom(t) : 0); }
export const climSkyCloud = (t = Date.now(), DAYS = RAIN_DAYS, lat = NaN, lon = NaN) => Math.max(climCloud(t, DAYS) ?? 0, climSky(t, lat, lon));
// 평년 날씨의 날마다 기온 치우침(도, 추정): 사흘 간격 마디마다 날짜 해시로 정규 분포 비슷한 값(고른 값 셋의 합, -3~3)을 두고 코사인으로 이어(며칠씩 이어지는
//   추위, 더위; 이으면 흩어짐이 0.866배로 줄어 1.155배로 되돌림), 달별 폭
//   CLIM_SD(겨울 3.5, 여름 1.6도: 하루 평균 기온 편차의 흔한 크기, 추정)를 곱함. 전국 같은 날(큰 기압계). 평년 그대로면 여름 한낮이 33도에 닿지 않아 폭염이 없었음
// 겨울(12~2월) 한파는 시베리아 고기압이 내려와 맑고 바람이 세며, 포근한 날은 흐린 날이 많음(삼한사온, 추정): 치우침 z(=climAnom/CLIM_SD)
//   한 단위에 구름 WINTER_SKY %p, 바람 세기 WINTER_WIND 배. z 평균이 0이라 한 달 평균 구름, 바람은 그대로
export const WINTER_SKY = 10, WINTER_WIND = .15;
export function winterZ(t = Date.now()) { const m = new Date(t + 9 * 36e5).getUTCMonth(); return m === 11 || m <= 1 ? climAnom(t) / CLIM_SD[m] : 0; }
export function climAnomAvg(t = Date.now(), n = 5) { let s = 0; for (let i = 0; i < n; i++) s += climAnom(t - i * 864e5); return Math.round(s / n * 10) / 10; } /* 지난 n일 치우침 평균(오늘 포함) */
export const CLIM_SD = [3.5, 3.3, 2.8, 2.4, 2.0, 1.9, 1.9, 1.9, 2.0, 2.4, 2.9, 3.4];
const nodeV = n => { let z = 0; for (let j = 0; j < 3; j++) { let h = fnv('an' + n + (j ? ':' + j : '')); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); z += ((h ^ (h >>> 16)) >>> 0) / 4294967296 - .5; } return z * 2 * 1.155; };
export function climAnom(t = Date.now()) { const k = new Date(t + 9 * 36e5), d = (t + 9 * 36e5) / 864e5 / 3, n = Math.floor(d), f = (1 - Math.cos((d - n) * Math.PI)) / 2; return Math.round((nodeV(n) * (1 - f) + nodeV(n + 1) * f) * CLIM_SD[k.getUTCMonth()] * 10) / 10; }
// 평년 바람: 서울 1991~2020 연평균 2.3 m/s, 가장 센 3, 4월 2.7, 가장 약한 9월 1.9(기상청, 다른 달은 그 사이를 이은 추정).
//   하루 중 오후 2~3시에 가장 세고(1.4배) 새벽에 약함(0.65배, 낮 혼합층, 추정). 방향은 겨울 북서, 여름 남서, 봄 가을 서(추정).
//   비, 눈 덩어리 동안 1.3배(추정). 다른 지역도 이 표
export const WIND_MS = [2.4, 2.6, 2.7, 2.7, 2.5, 2.2, 2.2, 2.1, 1.9, 2.0, 2.3, 2.4];
export const WIND_DIR = [315, 315, 290, 270, 250, 225, 225, 225, 270, 290, 315, 315];
const WIND_N = monthNodes(WIND_MS);
// 날마다 바람 세기(배율, 추정): 이틀 간격 마디마다 날짜 해시로 정규 분포 비슷한 값(-1.7~1.7 고른 값 셋 평균의 비례)을 두고 코사인으로 이어
//   exp(WIND_DAY_SD z - SD^2/2)(로그 정규, 평균 1). 하루 평균 풍속의 날마다 변동(변동 계수 약 0.35, 추정). 전국 같은 날(큰 기압계)
export const WIND_DAY_SD = .35;
const windNode = n => { let z = 0; for (let j = 0; j < 3; j++) { let h = fnv('wd' + n + ':' + j); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); z += ((h ^ (h >>> 16)) >>> 0) / 4294967296 - .5; } return z * 2; };
export function windDay(t = Date.now()) { const d = (t + 9 * 36e5) / 864e5 / 2, n = Math.floor(d), f = (1 - Math.cos((d - n) * Math.PI)) / 2; return Math.exp(WIND_DAY_SD * (windNode(n) * (1 - f) + windNode(n + 1) * f) - WIND_DAY_SD * WIND_DAY_SD / 2) * Math.max(.5, 1 - WINTER_WIND * winterZ(t)); }
export function climWind(t = Date.now(), h = null, wet = false, daily = false, lat = NaN) { /* lat 주면 그 자리 태풍(climTyphoon) 바람 */
  const k = new Date(t + 9 * 36e5), m = k.getUTCMonth(); if (!(h >= 0)) h = k.getUTCHours() + k.getUTCMinutes() / 60;
  const f = (1.025 + .375 * Math.cos((h - 14.5) / 24 * 2 * Math.PI)) * (daily ? windDay(t) : 1);
  const ty = Number.isFinite(lat) ? climTyphoon(t, lat) : 0;
  return { s: Math.round(monthAt(WIND_N, t) * f * (wet ? 1.3 : 1) * (1 + TY_WIND * ty) * 10) / 10, d: ty > .1 ? 135 : WIND_DIR[m] }; /* 태풍은 남동풍(추정) */
}
// 평년 날씨로 쌓인 눈(cm)과 비 그친 뒤 시간: 지난 72시간을 한 시간씩 되짚음. 눈 덩어리 한 시간에 그날 평년 비 세기(climRainMm, 물 1 mm = 눈 1 cm, 추정)만큼 쌓이고,
//   영상이면 한 시간에 0.1 cm x 기온만큼 녹음(추정). tempAt(ms) = 그 시각 평년 기온. 결과는 한 시간 단위로 캐시
let csK = '', csV = null;
export function climGround(t = Date.now(), tempAt = () => 10, tag = '', DAYS = RAIN_DAYS, MM = CLIM_ST.find(c => c[3] === DAYS)?.[4] || RAIN_MM) {
  const k = Math.floor(t / 36e5), ck = k + ':' + tag; if (ck === csK && csV) return csV;
  let cm = 0, dryH = null, snowH = null;
  for (let i = 71; i >= 0; i--) {
    const tt = (k - i) * 36e5 + 18e5, T = tempAt(tt), m = climateMode(tt, T, DAYS);
    if (m === 'snow') cm += wetAt(tt, DAYS) ? climRainMm(tt, DAYS, MM) * snowK0(DAYS) : FLURRY_MM; /* 눈발은 거의 안 쌓임 */ else if (T > 0) cm = Math.max(0, cm - .1 * T);
    if (m === 'rain') dryH = 0; else if (dryH != null) dryH++;
    if (m === 'snow') snowH = 0; else if (snowH != null) snowH++;
  }
  csK = ck; csV = { cm: Math.round(cm * 10) / 10, dryH, snowH }; return csV;
}
// 평년 상대습도(%): 서울 1991~2020 월평균(기상청). 하루 중 15시에 가장 낮고 새벽에 높음(+-12%p, 추정), 비 눈 오는 동안 90% 이상(추정)
export const RH_MONTH = [56.2, 54.6, 54.6, 54.8, 59.7, 65.7, 76.2, 73.5, 66.4, 61.8, 60.4, 57.8];
// 관측소별 월평균 상대습도(1991~2020, 기상청; 영문 위키 기후표). 위도, 경도를 주면 거리 제곱 역수로 섞음(추정): 제주 광주 춘천은 겨울에 습하고 대구 강릉은 봄에 건조
export const RH_ST = [
  [37.57, 126.97, RH_MONTH],
  [35.10, 129.03, [46.8, 49.4, 56.0, 61.1, 68.3, 76.8, 83.4, 78.5, 72.6, 62.7, 56.3, 48.1]],
  [35.88, 128.62, [51.4, 49.8, 49.8, 50.8, 55.8, 63.8, 71.7, 72.2, 69.3, 62.8, 58.2, 53.3]],
  [37.75, 128.89, [46.8, 49.2, 52.8, 52.2, 59.3, 69.3, 74.7, 76.4, 73.0, 61.5, 52.7, 45.6]],
  [35.17, 126.89, [65.7, 61.6, 60.3, 60.2, 64.5, 72.0, 79.8, 78.0, 73.6, 67.6, 66.9, 66.9]],
  [33.51, 126.53, [64.0, 63.3, 63.2, 64.8, 68.4, 77.9, 78.3, 76.2, 73.7, 66.4, 65.0, 64.1]],
  [37.90, 127.74, [68.0, 63.2, 60.6, 58.8, 65.0, 70.6, 80.0, 80.5, 78.2, 76.2, 73.3, 71.5]],
  [36.37, 127.37, [65.3, 60.3, 57.9, 56.9, 62.4, 69.8, 79.1, 78.2, 75.3, 71.8, 69.3, 67.9]],
  // 청주 전주 안동 포항 목포 원주 진주(1991~2020, 기상청; 영문 위키 기후표 2026-12 확인)
  [36.64, 127.44, [63.5, 58.6, 55.6, 53.4, 57.7, 64.5, 74.2, 73.1, 70.6, 66.8, 65.6, 64.9]], /* cheongju */
  [35.84, 127.12, [66.8, 63.5, 60.9, 59.1, 63.2, 70.6, 77.5, 76.9, 73.4, 69.4, 67.4, 67.6]], /* jeonju */
  [36.57, 128.71, [59.9, 57.3, 56.8, 55.4, 61.0, 68.8, 77.5, 77.7, 76.5, 72.7, 68.2, 62.7]], /* andong */
  [36.03, 129.38, [48.8, 50.8, 55.4, 57.1, 64.1, 73.9, 78.3, 78.6, 75.3, 65.1, 57.4, 49.9]], /* pohang */
  [34.82, 126.38, [70.8, 70.0, 69.1, 69.7, 73.8, 79.8, 85.1, 81.8, 77.1, 70.6, 69.5, 70.0]], /* mokpo */
  [37.34, 127.95, [64.0, 60.5, 57.9, 56.4, 61.3, 67.1, 76.3, 75.8, 73.3, 71.1, 68.6, 66.8]], /* wonju */
  [35.16, 128.04, [58.1, 56.5, 58.9, 61.5, 66.5, 73.4, 80.1, 78.4, 75.6, 71.1, 67.9, 61.4]], /* jinju */
  // 서산, 여수, 울산, 속초(1991~2020, 기상청; 영문 위키 기후표)
  [36.77, 126.49, [70.7, 68.2, 67.5, 67.4, 71.5, 76.5, 84.2, 82.4, 78.1, 74.1, 73.4, 72.0]], /* seosan */
  [34.74, 127.74, [53.0, 53.1, 57.4, 61.8, 68.1, 77.9, 84.5, 79.4, 71.7, 62.5, 59.5, 54.8]], /* yeosu */
  [35.56, 129.32, [48.5, 50.5, 56.1, 59.1, 64.6, 73.5, 78.6, 77.7, 75.8, 67.1, 60.0, 50.9]], /* ulsan */
  [38.25, 128.56, [49.0, 53.2, 58.0, 60.5, 68.6, 78.7, 82.2, 82.3, 77.8, 65.6, 56.0, 47.9]], /* sokcho */
];
export function rhMean(m, lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return RH_MONTH[m];
  let w = 0, v = 0; for (const [la, lo, R] of RH_ST) { const q = 1 / ((lat - la) ** 2 + ((lon - lo) * .82) ** 2 + .02); w += q; v += q * R[m]; } return v / w;
}
const RH_N = RH_ST.map(([la, lo, R]) => [la, lo, monthNodes(R)]), RH_MONTH_N = monthNodes(RH_MONTH);
// 그 날짜의 평년 습도(매끄럽게 이은 값, 달 평균은 rhMean과 같음)
function rhDay(t, lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return monthAt(RH_MONTH_N, t);
  let w = 0, v = 0; for (const [la, lo, R] of RH_N) { const q = 1 / ((lat - la) ** 2 + ((lon - lo) * .82) ** 2 + .02); w += q; v += q * monthAt(R, t); } return v / w;
}
export function climRH(t = Date.now(), h = null, wet = false, lat = NaN, lon = NaN) {
  const k = new Date(t + 9 * 36e5); if (!(h >= 0)) h = k.getUTCHours() + k.getUTCMinutes() / 60;
  const v = rhDay(t, lat, lon) - 12 * Math.cos((h - 15) / 24 * 2 * Math.PI); return Math.round(Math.min(100, Math.max(wet ? 90 : 0, v)));
}
// 여름철(5~9월) 체감온도(기상청, 2022-06-02 바뀐 식): 습구온도 Tw는 Stull(2011) 추정식
export function heatFeel(ta, rh) {
  if (!Number.isFinite(ta) || !Number.isFinite(rh)) return ta; const A = Math.atan;
  const tw = ta * A(.151977 * Math.sqrt(rh + 8.313659)) + A(ta + rh) - A(rh - 1.67633) + .00391838 * rh ** 1.5 * A(.023101 * rh) - 4.686035;
  return -.2442 + .55399 * tw + .45535 * ta - .0022 * tw * tw + .00278 * tw * ta + 3;
}
// 비, 눈, 먼지, 안개 속 공기: 대비가 1/e로 줄어드는 거리(m). 가시거리(대비 2%, 코슈미더)는 이 값의 3.9배.
//   비는 시간당 mm, 눈은 시간당 cm로 어림(약한 비 약 6 km, 큰비 약 1.5 km, 보통 눈 약 1 km, 폭설 약 400 m; 관측 범위에 맞춘 추정), 먼지는 초미세먼지 ㎍/㎥에서 어림
export const KOSCH = 3.912, PICK_RAIN = 8, PICK_SNOW = 1.5, PICK_PM = 90, FOG_SIGHT = 300;
export function snowSquall(speed,elapsed){
  const strength=Math.min(1,Math.max(0,(speed-5)/9));
  return strength*(.5+.5*Math.sin(.46*elapsed+.9*Math.sin(.79*elapsed)))**2;
}
export function airLength(mode, { mm = null, cm = null, pm25 = null, pm10 = null, visM = null, foggy = false } = {}) {
  let v = Infinity; const n = (x, d) => (typeof x === 'number' && x >= 0 ? x : d);
  if (mode === 'rain') v = 9000 / Math.pow(Math.max(.3, n(mm, PICK_RAIN)), .55);
  else if (mode === 'snow') v = 1300 / Math.pow(Math.max(.1, n(cm, PICK_SNOW)), .8);
  else if (mode === 'haze') v = foggy ? FOG_SIGHT : KOSCH * 147000 / Math.max(20, n(pm25, PICK_PM), n(pm10, 0) * .25);
  if (v < Infinity && typeof visM === 'number' && visM > 0) v = Math.min(v, visM); // 실황 가시거리가 더 짧으면 그 값
  return Math.max(60, v) / KOSCH;
}
// 땅의 물기와 눈은 내리는 동안 차츰 늘고 그치면 차츰 준다(초, 놀이 시간에 맞춰 실제보다 빠르게 한 추정: 실제 젖기 몇 분, 마르기 몇 시간, 쌓이기 몇 시간).
export const WET_S = 22, DRY_S = 150, LIE_S = 80, MELT_S = 240;
export function groundStep(g, dt, { rain = 0, snow = 0, tempC = null } = {}) {
  const e = (v, t, s) => { const x = v + (t - v) * (1 - Math.exp(-dt / s)); return Math.abs(x - t) < 4e-3 ? t : x; };
  const warm = typeof tempC === 'number' ? Math.min(1, Math.max(0, (tempC - 1) / 6)) : 0; // 영상이면 닿자마자 녹아 덜 쌓이고 빨리 녹음
  g.lying = snow > 0 ? (g.lying > 1 - .7 * warm ? g.lying : e(g.lying, 1 - .7 * warm, LIE_S / Math.max(.2, snow))) : e(g.lying, 0, MELT_S / (1 + 2 * warm + 3 * rain));
  const melt = snow > 0 ? .3 * snow : g.lying > .02 ? .45 : 0; // 눈 녹은 물
  g.wet = rain > 0 ? e(g.wet, 1, WET_S / Math.max(.2, rain)) : e(g.wet, melt, g.wet > melt ? DRY_S : WET_S);
  return g;
}

// Open-Meteo current.snowfall is a sum over current.interval seconds.
// Snow intensity, safety notices and the winter simulation expect cm/hour.
// Use the four completed quarter-hours ending at the current observation.
// Neither future samples nor an earlier shower can turn current snow on.
export function liveSnowHour(cur, quarters) {
  const amount = cur?.snowfall;
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (!amount || !(cur.interval > 0) || !Number.isFinite(cur.interval)) return amount;
  const end = quarters?.time?.indexOf(cur.time) ?? -1;
  if (cur.interval === 900 && end >= 3) {
    const at = Date.parse(cur.time + 'Z');
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      const value = quarters.snowfall?.[end - j];
      if (Date.parse(quarters.time[end - j] + 'Z') !== at - j * 900000 ||
          !Number.isFinite(value) || value < 0 || (!j && value !== amount)) break;
      sum += value;
      if (j === 3) return sum;
    }
  }
  // A partial history can only give an hourly rate, not a measured sum.
  return amount * 3600 / cur.interval;
}

export default function make(__lib) {
const { THREE, SEOUL_ORIGIN } = __lib;

const WEATHER_MODES = ['clear', 'haze', 'rain', 'snow', 'wind'];
const SKY_LABELS = { mc: '⛅ 구름많음', ovc: '☁️ 흐림', fog: '🌫️ 안개' };
const WEATHER_LABELS = {
  clear: '☀️ 맑음',
  haze: '🌫️ 박무,미세먼지 (시정 감쇠)',
  rain: '🌧️ 비 (젖은 노면)',
  snow: '❄️ 눈 (강설)',
  wind: '🌬️ 강한 바람',
};

const M_FLOWS = [[37.445, 126.964, .048, 4.6], [37.6585, 126.978, .062, 5.2], [37.5512, 126.9882, .026, 3.4]];
const _sw = { x: 0, y: 0, z: 0 }, _cw = { x: 0, y: 0, z: 0 };

// Open-Meteo 현재값 -> 날씨 모드 (WMO 날씨 코드)
// 미세먼지 '나쁨' 이상 (환경부 예보 등급: 초미세먼지 PM2.5 36 이상, 미세먼지 PM10 81 이상, ㎍/㎥)이면 맑은 날도 뿌옇게(haze)
const DUST_BAD = { pm25: 36, pm10: 81 };
const dustBad = a => (a?.pm25 ?? -1) >= DUST_BAD.pm25 || (a?.pm10 ?? -1) >= DUST_BAD.pm10;
// 먼지 짙기(0~1): 나쁨 기준에서 0.1쯤, 매우 나쁨(PM2.5 76, PM10 151)에서 0.75쯤, 더 나쁘면 1까지 (추정: 하늘 색 연출용).
// 황사: PM10이 나쁨 이상인데 PM2.5/PM10이 0.35 아래면 굵은 흙먼지가 많다고 보고 누런 하늘 (추정: 국내 측정 연구들에서 황사 때 0.2~0.3, 연무 때 0.6 안팎)
const dustLevel = a => { const r = Math.max((a?.pm25 ?? 0) / DUST_BAD.pm25, (a?.pm10 ?? 0) / DUST_BAD.pm10); return Math.min(1, Math.max(0, (r - .85) / 1.6)); };
const yellowDust = a => (a?.pm10 ?? 0) >= DUST_BAD.pm10 && (a?.pm25 ?? 0) / a.pm10 < .35;
const fogCode = c => c === 45 || c === 48;
// 흐린 날(비, 눈 없이 구름만): 실황 전운량(cloud_cover %)이 CLOUD_OVC.from 넘으면 하늘을 흐리게(구름 덮개, 햇빛 줄임, 그림자 옅게).
// 100%(온 하늘이 구름)에서 비 오는 날의 0.75배까지(추정: 구름 두께, 높이 자료 없음). 맑음, 바람 모드일 때만(뿌연 날, 비, 눈은 제 모습)
const CLOUD_OVC = { from: 30, max: .75 }, FROST = .22, CLEAR_H = 6, CLEAR_S = 90;
// 비, 눈 세기(실황): 빗줄기, 눈송이 수를 강수량에 맞춤. 기상청 강수 강도 구분(약한 비 3 mm/h 미만, 강한 비 15 이상)을 따라
// 0.1 mm/h 이슬비는 30%쯤, 3 mm/h 65%, 15 mm/h 넘으면 다. 눈은 시간당 신적설(cm/h) 1 cm 70%, 3 cm 넘으면 다 (모양은 추정)
const rainK = mm => typeof mm === 'number' && mm >= 0 ? Math.min(1, .3 + .7 * Math.log1p(mm) / Math.log(16)) : 1;
const snowK = cm => typeof cm === 'number' && cm >= 0 ? Math.min(1, .3 + .7 * Math.log1p(cm * 2) / Math.log(7)) : 1;
const cloudOvc = pct => typeof pct === 'number' && pct > CLOUD_OVC.from ? CLOUD_OVC.max * Math.min(1, (pct - CLOUD_OVC.from) / (100 - CLOUD_OVC.from)) : 0;
const forecastFields = 'current=temperature_2m,relative_humidity_2m,rain,snowfall,weather_code,wind_speed_10m,wind_direction_10m,visibility,snow_depth,cloud_cover,apparent_temperature,precipitation';
const observations = forecastFields.slice('current='.length).split(',');
function liveMode(cur, c = cur?.weather_code ?? 0, wind = cur?.wind_speed_10m ?? 0, air = null) {
  return (cur?.snowfall || 0) > 0 || (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow'
    : (cur?.rain || 0) > 0 || (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? 'rain'
    : fogCode(c) || dustBad(air) ? 'haze' : wind >= 8.5 ? 'wind' : 'clear';
}

// 실황을 못 받을 때(오프라인, 막힌 망) 쓰는 기온: 기상청 서울(108) 기후평년값 1991~2020 월평균기온을 달 가운데 날끼리 이어
// 오늘 날짜의 평년 평균을 만들고, 하루 중 기온 변화는 그 달 평균 일교차의 반(SEOUL_AMP_C)을 15시 최고로 둔 코사인으로 더한다.
// 위도(lat)를 주면 겨울 남부 해안,제주가 더 따뜻한 경향(겨울 위도 1도당 약 1.8도, 여름 약 0.2도)을 어림해 더한다. 실측이 아닌 평년 추정이다.
const SEOUL_NORMAL_C = [-1.9, .7, 6.1, 12.6, 18.2, 22.4, 25.3, 26.1, 21.6, 14.8, 7.2, .4];
// 하루 기온 폭의 반: 서울 1991~2020 월평균 최고와 최저의 차 / 2 (봄 10도 넘게 벌어지고, 장마철 7월은 6.7도). damp는 비, 눈 오는 날 줄이는 비(추정)
const SEOUL_AMP_C = [3.8, 4.15, 4.55, 4.95, 5.05, 4.45, 3.35, 3.55, 4.25, 4.8, 4.2, 3.8];
// 최고와 최저의 가운데가 하루 평균보다 높은 만큼(도): 서울 1991~2020 (월평균 최고 + 월평균 최저) / 2 - 월평균(영문 위키 기후표). 하루 곡선은
//   낮 최고가 짧고 밤이 길게 식어 평균이 가운데보다 낮음. 12시간 주기 코사인(15시, 3시에 +1, 하루 평균 0)으로 더해 15시 값이 평년 최고, 3시 값이 평년 최저와
//   맞고 하루 평균은 그대로
const SEOUL_MID_C = [.3, .25, .35, .35, .35, .45, .35, .35, .25, .4, .2, .2];
// h: 하루 중 시각. 게임 시계(__game.clockH, 깃든 시민의 일과 시계나 하늘 시간대)를 주면 그것으로, 없으면 실제 한국 시각. 날짜는 실제 날짜
// 하루 기온 곡선(평년 추정과 같은 꼴: 15시 최고, 3시 최저, 진폭 4.2도). 실황은 실제 시각 값이라 게임 시계가 다르면 이 곡선의 차이만큼 옮긴다
const DIURNAL = h => 4.2 * Math.cos((h - 15) / 24 * 2 * Math.PI);
const kstH = (t = Date.now()) => ((t / 36e5 + 9) % 24 + 24) % 24;
function liveTempAt(raw, gh = globalThis.__game?.clockH?.(), now = Date.now()) {
  if (!Number.isFinite(raw)) return raw;
  return gh >= 0 ? Math.round((raw + DIURNAL(gh) - DIURNAL(kstH(now))) * 10) / 10 : raw;
}
// 기상청 겨울철 체감온도(JAG/TI 식, 10월~4월 제공): 13.12 + 0.6215T - 11.37V^0.16 + 0.3965V^0.16 T (V는 10 m 높이 풍속 km/h).
// 기온 10도 넘거나 바람 4.8 km/h(1.33 m/s) 밑이면 기온 그대로. 습도가 없어 여름 체감(열지수)은 셈하지 않음.
const windChill = (t, ms) => { if (!Number.isFinite(t) || !Number.isFinite(ms)) return t; const v = ms * 3.6; if (t > 10 || v < 4.8) return t; const p = v ** .16; return Math.min(t, 13.12 + .6215 * t - 11.37 * p + .3965 * p * t); };
// 위도만 본 서울 모형의 월평균(그 달 가운데 날)
const latMean = (m, lat) => { const dL = Math.max(-2, Math.min(5, 37.5665 - lat)); return SEOUL_NORMAL_C[m] + dL * (1 + .8 * Math.cos(m / 12 * 2 * Math.PI)); };
// 관측소마다 위도 모형과의 차(동해안 겨울 푄과 바다, 대구 분지 여름 더위, 대전 내륙 겨울 추위)와 하루 폭의 반. 경도를 주면 거리 제곱 역수로 섞음(추정;
//   관측소가 열넷이 된 뒤 바닥 값을 .05에서 .02로: 관측소 자리에서 제 평년이 0.6도 안으로 나오게)
// 평년 기온도 monthNodes로 이음(곧게 이으면 꼭대기 달 평균이 0.3~0.5도 덜 나와 여름 밤 최저가 낮고 열대야가 모자랐음)
const mp = monthNodes;
const ST_ANOM = TEMP_ST.map(([, la, lo, mean, hi, lo2]) => [la, lo, mp(mean.map((v, m) => v - latMean(m, la))), mp(hi.map((v, m) => (v - lo2[m]) / 2)), mp(hi.map((v, m) => (v + lo2[m]) / 2 - mean[m]))]);
const SN_NODE = mp(SEOUL_NORMAL_C), AMP_NODE = mp(SEOUL_AMP_C), MID_NODE = mp(SEOUL_MID_C);
ST_ANOM.push([37.57, 126.97, SEOUL_NORMAL_C.map(() => 0), AMP_NODE, MID_NODE]);
function stMix(lat, lon, m) {
  let w = 0, an = 0, am = 0, aq = 0;
  for (const [la, lo, A, P, Q] of ST_ANOM) { const q = 1 / ((lat - la) ** 2 + ((lon - lo) * .82) ** 2 + .02); w += q; an += q * A[m]; am += q * P[m]; aq += q * Q[m]; }
  return [an / w, am / w, aq / w];
}
// 높이: 관측소(대개 해발 수십 m)보다 높은 자리는 1 km에 6.5도 낮게(표준 기온 감률, 실제 그날 감률은 다름, 추정). 3 km에서 멈춤
const LAPSE = .0065, LAPSE_REF = 50, SNOW_MEAN = -4, KIMJANG_C = 4.5;
const lapseOf = y => Number.isFinite(y) ? LAPSE * Math.max(0, Math.min(3000, y) - LAPSE_REF) : 0;
function normalTempC(now = Date.now(), h = null, lat = 37.5665, damp = 1, lon = NaN, y = NaN, up = 1) {
  const k = new Date(now + 9 * 36e5), m = k.getUTCMonth(), d = (k.getUTCDate() - 1) / new Date(Date.UTC(k.getUTCFullYear(), m + 1, 0)).getUTCDate() - .5;
  const a = SN_NODE[m], b = SN_NODE[(m + (d < 0 ? 11 : 1)) % 12], mb = (m + (d < 0 ? 11 : 1)) % 12, ad = Math.abs(d);
  let mean = a + (b - a) * ad, amp = AMP_NODE[m] + (AMP_NODE[mb] - AMP_NODE[m]) * ad, mid = MID_NODE[m] + (MID_NODE[mb] - MID_NODE[m]) * ad;
  if (Number.isFinite(lon) && Number.isFinite(lat)) { const [n0, p0, q0] = stMix(lat, lon, m), [n1, p1, q1] = stMix(lat, lon, mb); mean += n0 + (n1 - n0) * ad; amp = p0 + (p1 - p0) * ad; mid = q0 + (q1 - q0) * ad; }
  const dLat = Number.isFinite(lat) ? Math.max(-2, Math.min(5, 37.5665 - lat)) : 0;
  const latAdj = dLat ? dLat * (1 + .8 * Math.cos((m + d) / 12 * 2 * Math.PI)) : 0;
  if (!(h >= 0)) h = k.getUTCHours() + k.getUTCMinutes() / 60;
  return Math.round((mean + latAdj - lapseOf(y) + (mid * Math.cos((h - 15) / 12 * 2 * Math.PI) + amp * Math.max(Math.cos((h - 15) / 24 * 2 * Math.PI), 0) * up + amp * Math.min(Math.cos((h - 15) / 24 * 2 * Math.PI), 0)) * damp) * 10) / 10;
}

function createWeatherSystem({ scene, origin = SEOUL_ORIGIN, streamer = null, onToast = null, autoFetch = false }) {
  // 번개(실황 뇌우, 날씨 코드 95~99): 8~25초마다 한 번, 0.3초 동안 두 번 번쩍(main.js가 하늘빛 hemi를 잠깐 키움).
  // 움직임 줄이기(prefers-reduced-motion)면 없음. 놀이로 고른 비에는 없음 (코드가 실황이라서)
  let flash = 0, flashAge = 9, flashNext = 3;
  const noFlash = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const FLASH = [[.07, 1], [.15, .2], [.23, .65], [.3, .15]];
  let cloudO = 0, dustO = 0, nT = 0, curOrigin = origin || SEOUL_ORIGIN, modeIdx = 0, mode = WEATHER_MODES[0], wet = 0, snow = 0, snowCover = 0, wetCover = 0, frost = 0;
  const defaults = tempC => ({ source: 'kma-normal', tempC, windSpeedMs: 3.6, windDirDeg: 285, weatherCode: 0, updatedAt: 0, live: false });
  const liveData = defaults(normalTempC());
  const root = new THREE.Group(); root.name = 'seoul-weather-system'; scene.add(root);
  // 무지개: 비가 막 그친 뒤(땅 물기 wetCover가 아직 많고) 하늘이 개었고 해 고도가 42도 아래일 때, 해 반대쪽(태양 반대점) 둘레 40.6~42.4도에
  //   (빨강이 바깥, 물방울 굴절의 주무지개 각). 실황이나 평년 날씨일 때만(고른 날씨는 비가 언제 그쳤는지 모름). 지평선 아래는 그리지 않음.
  //   보이는 세기(RB_A)와 조건의 문턱은 추정. 그리기 호출은 보일 때만 1개. 바깥 50.1~53.6도에 색 순서가 거꾸로인(빨강이 안쪽) 쌍무지개를
  //   주무지개의 RB_2 배 밝기로(물방울 안 두 번 반사, 흔히 인용하는 약 43%). 두 무지개 사이가 어두운 띠는 더하기 섞기라 그리지 않음(단순화)
  const RB_D = 1200, RB_IN = 40.6, RB_OUT = 42.4, RB2_IN = 50.1, RB2_OUT = 53.6, RB_2 = .43, RB_A = .32, RB_N = 96;
  const rbGeo = new THREE.BufferGeometry(); { const P = [], T = [], I = [], tn = d => RB_D * Math.tan(d * Math.PI / 180);
    for (const [d0, d1, o] of [[RB_IN, RB_OUT, 0], [RB2_IN, RB2_OUT, 2]]) { const r0 = tn(d0), r1 = tn(d1), b = P.length / 3; /* rbT: 주무지개 0~1, 쌍무지개 2~3 */
      for (let i = 0; i <= RB_N; i++) { const a = i / RB_N * Math.PI * 2, c = Math.cos(a), si = Math.sin(a); P.push(c * r0, si * r0, 0, c * r1, si * r1, 0); T.push(o, o + 1); if (i < RB_N) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
    rbGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rbGeo.setAttribute('rbT', new THREE.Float32BufferAttribute(T, 1)); rbGeo.setIndex(I); }
  const rbMat = new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uY: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute float rbT; varying float vT; varying float vY; void main() { vT = rbT; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uA; uniform float uY; varying float vT; varying float vY; void main() { if (vY < uY) discard; float s2 = step(1.5, vT), t = vT - 2.0 * s2, h = mix(1.0 - t, t, s2) * 0.8; vec3 c = clamp(vec3(abs(h * 6.0 - 3.0) - 1.0, 2.0 - abs(h * 6.0 - 2.0), 2.0 - abs(h * 6.0 - 4.0)), 0.0, 1.0); float e = smoothstep(0.0, 0.15, t) * smoothstep(1.0, 0.85, t) * mix(1.0, ' + RB_2.toFixed(2) + ', s2); gl_FragColor = vec4(c * uA * e, 1.0); }' });
  const rbMesh = new THREE.Mesh(rbGeo, rbMat); rbMesh.name = 'weather-rainbow'; rbMesh.frustumCulled = false; rbMesh.visible = false; rbMesh.renderOrder = 3; root.add(rbMesh);
  let rbK = 0, sunL = null; const _rbS = new THREE.Vector3();
  // 무지개 세기 목표(0~1): 해 고도 sinAlt, 땅 물기 wc(비 그친 뒤 .8에서 줄어듦), 구름 덮임 co, 지금 날씨 모드
  const rainbowOn = (sinAlt, wc, co, m) => m !== 'rain' && m !== 'snow' && m !== 'haze' && wc > .5 && co < .45 && sinAlt > .035 && sinAlt < Math.sin(RB_OUT * Math.PI / 180) ? 1 : 0;

  // 비와 눈은 app-ext/precip.js(정점 셰이더): 처음 내릴 때만 받아서 만든다. 맑으면 받지도 그리지도 않음
  let precip = null, precipP = null;
  const pRain = { k: 0, amt: 0 }, pSnow = { k: 0, amt: 0 };
  function drawPrecip(dt, x, y, z) {
    const live = autoMode !== null && mode === autoMode || climOn; /* 고른 비, 눈은 가장 세게 */
    if (mode === 'rain') pRain.k = live ? rainK(liveData.precipMm) : 1; else if (mode === 'snow') pSnow.k = live ? snowK(liveData.snowCm) : 1;
    const under=tracks?.field.sheltered(x,y,z);
    pRain.amt = under?0:wet; pSnow.amt = under?0:snow;
    if (precip) precip.update(dt, _pf.set(x, y, z), pRain, pSnow, getWindVector(x, y + 15, z, _cw));
    else if (!precipP && (mode === 'rain' || mode === 'snow')) precipP = import(/* @vite-ignore */ new URL('./precip.js', import.meta.url).href).then(m => { if (!gone) precip = m.createPrecip({ THREE, scene, root }); }).catch(e => { console.warn('precip', e); setTimeout(() => { precipP = null; }, 2e4); });
  }
  const _pf = new THREE.Vector3(); let gone = false;

  const ground = { wet: 0, lying: 0 };
  let snowAge = 0; // 0 갓 내린 눈, 1 묵은 눈(차도는 치워지고 길가와 잔디에 남음), 서리는 그릴 때 -1
  // 지금 내리는 양(0~1): 실황이나 평년 값이 있으면 그 세기, 고른 날씨면 1
  const known = () => autoMode !== null && mode === autoMode || climOn;
  const fallK = () => mode === 'rain' ? { rain: known() ? rainK(liveData.precipMm) : 1 } : mode === 'snow' ? { snow: known() ? snowK(liveData.snowCm) : 1 } : {};
  const sync = (k, tW = +(mode === 'rain'), tS = +(mode === 'snow')) => {
    const mv = (v, t) => Math.abs(v - t) < 1e-3 ? t : v + (t - v) * k;
    wet = mv(wet, tW); snow = mv(snow, tS);
    const gw = Math.max(ground.wet, wetCover); // 땅은 비 그친 뒤 마르는 중인 물기도 (하늘, 교통 감속은 내리는 비만)
    streamer?.setWeatherPbr?.(gw, Math.max(ground.lying, snowCover, frost), wet, frost > Math.max(ground.lying, snowCover) ? -1 : snowAge); // 땅의 눈은 쌓인 눈도 (하늘은 내리는 눈만 흐리게, main.js)
  };

  function getWindVector(x, y, z, out = _sw) {
    const lon = curOrigin.lon + x / curOrigin.kx, lat = curOrigin.lat - z / curOrigin.kz;
    const rad = liveData.windDirDeg * .0174533, spd = liveData.windSpeedMs * (1 + Math.min(2, Math.max(0, y - 20) * .0045));
    let wx = -Math.sin(rad) * spd, wy = 0, wz = Math.cos(rad) * spd;
    const ph = (lon - 126.95) * 13.5, dR = (lat - (37.532 + .022 * Math.sin(ph))) / .024;
    if (Math.abs(lon - 126.98) < .28 && Math.abs(dR) < 2.5) {
      const e = Math.exp(-dR * dR), wR = e * 5.6;
      wx += wR * .96; wz -= wR * .18 * Math.cos(ph); wy += .25 * e;
    }
    for (const m of M_FLOWS) {
      const dLa = lat - m[0], dLo = lon - m[1], r2 = (dLa * dLa + dLo * dLo) / (m[2] * m[2]);
      if (r2 > 1e-4 && r2 < 4) {
        const k = m[3] * Math.exp(-r2 * .65), s = k / (Math.sqrt(r2) * m[2]);
        wx += dLo * s; wz -= dLa * s; wy -= k * .12;
      }
    }
    out.x = wx; out.y = wy; out.z = wz; return out;
  }

  // haze는 마스크와 대기질 UI가 공유한다. 짙은 안개 여부만 렌더링에 별도로 전달한다.
  let stormClock=0;
  let airNow = false, foggy = false, air = Infinity, lakeFog = null;
  function setWeather(nextMode, silent = false, instant = false, denseFog = false) {
    const idx = WEATHER_MODES.indexOf(nextMode);
    if (idx < 0) return mode;
    modeIdx = idx; mode = WEATHER_MODES[idx]; foggy = denseFog;
    if (instant) { snowAge = 0; ground.wet = +(mode === 'rain'); ground.lying = +(mode === 'snow'); air = Infinity; airNow = true; if (mode === 'haze') { cloudO = foggy ? .9 : 0; dustO = foggy ? 0 : .45; } sync(1); }
    if (!silent) onToast?.(WEATHER_LABELS[mode]);
    return mode;
  }

  // mode가 autoMode와 다르면 사용자 선택을 유지한다.
  let liveAt = null, liveT = 0, pending = null, autoMode = null, revision = 0, cancel;
  function retire() {
    revision++;
    cancel?.();
    cancel = null;
  }
  const LIVE_EVERY = 15 * 60e3, LIVE_MOVE = 25000;
  const llOf = p => [curOrigin.lat - (p?.z || 0) / curOrigin.kz, curOrigin.lon + (p?.x || 0) / curOrigin.kx];
  function localNormals([lat, lon]) {
    // 참조를 유지하면서 이전 지역의 관측값을 비운다.
    climM = autoMode ?? climM;
    autoMode = null;
    for (const key of Object.keys(liveData)) liveData[key] = null;
    Object.assign(liveData, defaults(normalTempC(Date.now(), null, lat, 1, lon, hereY)));
    nT = -1;
  }

  async function syncLiveWeather(fetchFn = globalThis.fetch, at = null) {
    if (gone) return liveData;
    pending = null;
    retire();
    if (typeof fetchFn !== 'function') fetchFn = globalThis.fetch;
    const id = revision, p = at || llOf(null);
    const la = Math.round(p[0] * 10) / 10, lo = Math.round(p[1] * 10) / 10;
    if (la !== liveData.lat || lo !== liveData.lon) localNormals(p);
    const fb = () => { if (id === revision && !gone) localNormals(p); };
    if (globalThis.navigator?.onLine === false) { fb(); return liveData; }
    const ctrl = globalThis.AbortController ? new AbortController() : null;
    // 취소를 무시하는 요청도 대기 해제.
    const stopped = new Promise(resolve => {
      cancel = () => { clearTimeout(timer); ctrl?.abort(); resolve(null); };
    });
    const timer = setTimeout(cancel, 3200);
    try {
      const get = url => Promise.race([fetchFn(url, { signal: ctrl?.signal }).then(r => r?.ok ? r.json() : null), stopped]);
      const optional = url => get(url).catch(() => null);
      const aq = optional(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${la}&longitude=${lo}&current=pm10,pm2_5,ozone&hourly=pm2_5&forecast_days=2&timezone=Asia%2FSeoul`);
      const sea = optional(`https://marine-api.open-meteo.com/v1/marine?latitude=${la}&longitude=${lo}&current=sea_surface_temperature,wave_height`); // 수온(℃), 유의 파고(m), 자료 없으면 null
      const js = await get(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&${forecastFields}&hourly=rain,snowfall&past_hours=3&forecast_hours=1&minutely_15=snowfall&past_minutely_15=4&forecast_minutely_15=1&wind_speed_unit=ms`);
      const cur = js?.current;
      if (!cur || !observations.some(key => Number.isFinite(cur[key]))) throw 0;
      // 세 응답을 한 번에 반영한다. 이동 전 응답은 버린다.
      const aqj = await aq, sc = (await sea)?.current;
      if (id !== revision || gone) return liveData;
      // 최근 3시간 내 마지막 강수 뒤 경과 시간. 응답은 GMT.
      const hr = js?.hourly;
      const since = (series, threshold) => {
        if (Array.isArray(hr?.time) && Array.isArray(series)) for (let i = hr.time.length - 1; i >= 0; i--) {
          const t = Date.parse(hr.time[i] + 'Z');
          if (t <= Date.now() && series[i] >= threshold) return (Date.now() - t) / 36e5;
        }
        return null;
      };
      liveData.dryH = since(hr?.rain, .2);
      liveData.snowH = since(hr?.snowfall, .1);
      climOn = false;
      liveData.source = 'open-meteo'; liveData.live = true; liveData.lat = la; liveData.lon = lo;
      const num = (v, d = null) => Number.isFinite(v) ? v : d;
      liveData.elevM = num(js.elevation); /* 실황 값이 맞춰진 격자 높이(m) */
      liveData.tempLive = num(cur.temperature_2m, liveData.tempLive ?? liveData.tempC); liveData.tempC = Math.round((liveTempAt(liveData.tempLive) - liveLapse(hereY)) * 10) / 10; liveData.liveAt = Date.now();
      liveData.windSpeedMs = Math.max(.8, num(cur.wind_speed_10m, liveData.windSpeedMs));
      liveData.windDirDeg = num(cur.wind_direction_10m, liveData.windDirDeg);
      liveData.weatherCode = num(cur.weather_code, liveData.weatherCode);
      // traffic-ext/regional.js wetSpeed에 쓰는 가시거리와 적설 깊이는 m 단위.
      liveData.visM = num(cur.visibility); liveData.cloudPct = num(cur.cloud_cover); liveData.feelsLive = num(cur.apparent_temperature); liveData.rhLive = num(cur.relative_humidity_2m); /* 체감온도(습도, 바람 반영): 폭염 기준이 체감온도라서 */ liveData.snowDepthM = num(cur.snow_depth);
      liveData.precipMm = num(cur.precipitation); liveData.snowCm = liveSnowHour(cur, js.minutely_15);
      liveData.updatedAt = Date.now();
      const c = liveData.weatherCode;
      const air = aqj?.current;
      { /* 초미세먼지 평균 예보(한국 시각). 오늘 0~16시, 내일 하루 */ const H = aqj?.hourly, d0 = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), d1 = new Date(Date.now() + 33 * 36e5).toISOString().slice(0, 10), mean = (f, min) => { const v = []; if (Array.isArray(H?.time) && Array.isArray(H.pm2_5)) H.time.forEach((t, i) => { if (f(String(t)) && typeof H.pm2_5[i] === 'number') v.push(H.pm2_5[i]); }); return v.length >= min ? v.reduce((x, y) => x + y, 0) / v.length : null; }; liveData.pm25Am = mean(t => t.startsWith(d0) && +t.slice(11, 13) < 16, 12); liveData.pm25Tmr = mean(t => t.startsWith(d1), 18); /* 17시 이후 내일 요건 판정. 그 전에는 오늘 예보로 추정 */ const kh = new Date(Date.now() + 9 * 36e5).getUTCHours(), tAll = mean(t => t.startsWith(d0), 18); if (kh >= 17 && (liveData.pm25Tmr > 75 || liveData.pm25Tmr > 50 && liveData.pm25Am > 50)) liveData.planDay = d1; else if (kh < 17 && tAll > 75) liveData.planDay = d0; }
      liveData.pm25 = num(air?.pm2_5); liveData.pm10 = num(air?.pm10); liveData.o3 = num(air?.ozone); /* 오존 ㎍/㎥ (안전안내문자 오존주의보) */ liveData.sst = num(sc?.sea_surface_temperature); liveData.waveM = num(sc?.wave_height);
      const want = liveMode(cur, c, liveData.windSpeedMs, liveData);
      if (mode === (autoMode ?? climM ?? 'clear')) {
        // 안개를 제외한 미세먼지 알림은 한 번만.
        if (want === 'haze' && mode !== 'haze' && !fogCode(c)) onToast?.('🌫️ 실제 미세먼지가 나빠서 하늘이 뿌옇게 보여요');
        const first = autoMode === null; setWeather(want, true, false, fogCode(c)); autoMode = want;
        if (first) { if (want === 'rain') ground.wet = 1; else if (want === 'snow') ground.lying = Math.max(ground.lying, .5 * snowK(liveData.snowCm)); airNow = true; } // 들어왔을 때 이미 내리던 비, 눈
      } else autoMode ??= climM ?? 'clear';
    } catch { ctrl?.abort(); fb(); }
    finally { clearTimeout(timer); if (id === revision) cancel = null; }
    return liveData;
  }

  const liveOn = autoFetch && globalThis.navigator && !navigator.webdriver;
  function request(p) {
    liveT = Date.now();
    const job = syncLiveWeather(globalThis.fetch, p).finally(() => {
      if (job !== pending) return;
      pending = null;
      if (gone) return;
      if (p !== liveAt) return request(liveAt);
      climTick(p);
    });
    return pending = job;
  }
  function liveTick(focusPos, force = false, p = llOf(focusPos)) {
    const far = liveAt && Math.hypot((p[0] - liveAt[0]) * 111000, (p[1] - liveAt[1]) * 89000) > LIVE_MOVE;
    if (gone || !far && liveAt && (pending || !force && Date.now() - liveT < LIVE_EVERY)) return null;
    if (far) {
      retire();
      ground.wet = ground.lying = snowCover = wetCover = frost = 0;
      localNormals(p);
      climTick(p);
    }
    liveAt = p;
    return pending || request(p);
  }
  // 실황이 없으면 가까운 관측소의 평년 날씨를 적용한다. 사용자 선택은 유지한다.
  const WET_DAMP = .5; /* 강수 시 일교차 절반(추정) */
  // 실황 격자와 플레이어의 고도 차에 표준 감률 적용(추정).
  const liveLapse = y => Number.isFinite(y) && Number.isFinite(liveData.elevM) ? LAPSE * (Math.max(0, Math.min(3000, y)) - liveData.elevM) : 0;
  const climRd = { dryH: null, snowDepthM: 0, tempLive: null }; /* 평년 날씨의 길 상태(교통 wetSpeed가 실황 liveData 대신 읽음): 마지막 평년 비 뒤 시간, 쌓인 눈(m), 게임 시각 기온 */
  let climM = null, climOn = false, hereLL = [NaN, NaN], hereY = NaN; /* hereY 단위 100 m, hereLL 위경도 */
  function climTick(p) {
    if (liveData.live) { climM = null; return; }
    const D = climDays(p[0], p[1]), want = climateMode(Date.now(), normalTempC(Date.now(), null, p[0], 1, p[1], hereY) + climAnom(), D); /* 눈, 비 가름도 그날 치우침(climAnom)을 더한 기온으로 */
    const fg = want === 'haze' && !climDust() && climFog(Date.now(), D); /* 평년 안개: 짙은 안개로 */
    if (climM === null ? mode === 'clear' : mode === climM) { if (want !== mode || (want === 'haze' && foggy !== fg)) setWeather(want, true, false, fg); climM = want; }
  }
  if (liveOn) liveTick(null, true);

  let tracks, makeTracks, loadingTracks, retryTracks=0;
  function footprints(dt,pos){
    const g=globalThis.__game,cover=Math.max(ground.lying,snowCover);
    const wetCold=(liveData.tempC??20)<3 && Math.max(ground.wet,wetCover)>.05;
    if(!pos || (cover<.07 && !wetCold && !tracks?.field.moist) || !g?.streamer?.collider || !g.surfaceAt || g.st.mode==='fly'){
      tracks?.dispose();tracks=null;return;
    }
    if(!makeTracks && !loadingTracks && (retryTracks-=dt)<=0){
      loadingTracks=import('./snow-tracks.js').then(m=>{if(!gone)makeTracks=m.createSnowTracks;})
        .catch(e=>{retryTracks=30;console.warn('Snow tracks',e);}).finally(()=>{loadingTracks=null;});
    }
    if(makeTracks){
      tracks??=makeTracks(THREE,scene,g);
      tracks.update(dt,pos,cover,mode==='snow'?fallK().snow:0);
    }
  }
  function update(dt, focusPos, todId = 'noon') {
    if (mode === 'rain' && (autoMode !== null && mode === autoMode && liveData.weatherCode >= 95 || climThunder(climOn, liveData.precipMm)) && !noFlash()) { if ((flashNext -= dt) <= 0) { flashAge = 0; flashNext = 8 + Math.random() * 17; } }
    flashAge += dt; flash = flashAge < .3 ? FLASH.find(f => flashAge < f[0])?.[1] ?? 0 : 0;
    const cY = hereY = Math.round((focusPos?.y ?? NaN) / 100) * 100, cP = hereLL = focusPos ? llOf(focusPos) : [curOrigin.lat, curOrigin.lon], cLa = Math.round(cP[0] * 2) / 2, cLo = Math.round(cP[1] * 2) / 2, cD = climDays(cP[0], cP[1]);
    if (liveOn && focusPos) liveTick(focusPos, false, cP);
    climOn = climM !== null && mode === climM && !liveData.live;
    if ((nT -= dt) < 0) { nT = 10; const gh = globalThis.__game?.clockH?.(); if (gh >= 0) liveData.tempC = liveData.live ? Math.round((liveTempAt(liveData.tempLive, gh) - liveLapse(focusPos?.y)) * 10) / 10 : normalTempC(Date.now(), gh, cP[0], climOn && (mode === 'rain' || mode === 'snow') ? WET_DAMP : climOn ? skyAmp(Date.now(), ...cP) : 1, cP[1], focusPos?.y, climOn && mode !== 'rain' && mode !== 'snow' ? dryUp(Date.now(), ...cP) : 1) + (climOn ? climAnom() + wetShift(Date.now(), ...cP, !!rainBlock(Date.now(), cD)) : 0); if (climOn) { const w = climWind(Date.now(), gh, mode === 'rain' || mode === 'snow', true, hereLL[0]); liveData.windSpeedMs = w.s; liveData.windDirDeg = w.d; const cd = climDays(hereLL[0], hereLL[1]), cr = climRainMm(Date.now(), cd, climMm(hereLL[0], hereLL[1])); liveData.precipMm = mode === 'rain' ? cr : null; liveData.snowCm = mode === 'snow' ? (wetAt(Date.now(), cd) ? Math.round(cr * snowK0(cd) * 10) / 10 : FLURRY_MM) : null; const pm = climPm(Date.now(), hereLL[0], mode === 'rain' || mode === 'snow'); liveData.pm25 = pm.pm25; liveData.pm10 = pm.pm10; liveData.o3 = null; /* 평년 날씨의 비상저감조치 날: 오늘 PM2.5가 75 넘거나, 오늘과 어제 모두 50 넘음(예보가 맞았다고 봄) */ const pmY = climPm(Date.now() - 864e5, hereLL[0]).pm25, pmT = climPm(Date.now(), hereLL[0]).pm25; if (pmT > 75 || pmT > 50 && pmY > 50) liveData.planDay = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); } } // 평년 추정 기온도 게임 시각과 위도를 따른다. 실황(tempLive)은 게임 시각만큼 하루 곡선으로 옮긴다(tempC, 추정)
    // 쌓인 눈(실황 snow_depth): 눈이 그쳐도 땅에 남아 있으면 그만큼 하얗게. 5 mm부터, 3 cm면 다 덮음(추정). 날씨를 바꿔 두었으면 쓰지 않음
    // 실황이 없고 평년 날씨(climTick)가 하늘을 맡고 있으면 평년 눈 쌓임, 젖은 땅(climGround)
    const cg = climOn ? climGround(Date.now(), ms => normalTempC(ms, null, cLa, 1, cLo, cY) + climAnom(ms), cLa + ':' + cLo + ':' + cY + ':' + CLIM_ST.findIndex(c => c[3] === cD), cD) : null; /* 그 자리 위도(0.5도 칸)의 평년 기온과 가까운 관측소 강수일수로 */
    const sd = cg ? cg.cm / 100 : liveData.snowDepthM;
    if (cg) { climRd.dryH = cg.dryH; climRd.snowDepthM = cg.cm / 100; climRd.tempLive = liveData.tempC; }
    snowCover = (cg || autoMode !== null && mode === autoMode) && sd >= .005 ? Math.min(1, sd / .03) : 0;
    // 묵은 눈: 서울 차도는 제설로 몇 시간이면 드러난다(CLEAR_H, 추정). 실황은 지난 3시간만 보므로 그 안에 눈이 없었으면 다 치운 것으로 본다.
    // 고른 날씨로 쌓인 눈은 놀이 시간에 맞춰 CLEAR_S초에 걸쳐 묵는다.
    if (mode === 'snow') snowAge = Math.max(0, snowAge - dt / 20);
    else if (snowCover >= ground.lying && snowCover > 0) { const h = cg ? cg.snowH : liveData.snowH; snowAge = h == null ? 1 : Math.min(1, h / CLEAR_H); }
    else if (ground.lying > 0) snowAge = Math.min(1, snowAge + dt / CLEAR_S);
    else snowAge = 0;
    // 서리: 실황 맑은(구름 40% 아래) 아침, 게임 시각 기온이 0도 이하면 4.5~9.5시 땅과 지붕이 옅게 하얗다(최대 FROST, 6시 가장 짙고 해 뜬 뒤 녹음, 추정)
    { const gh = globalThis.__game?.clockH?.() ?? globalThis.__game?.hour, t = liveData.tempC;
      frost = (autoMode !== null && mode === autoMode && liveData.live && liveData.cloudPct != null && liveData.cloudPct < 40 || climOn && climSkyCloud(Date.now(), cD, cP[0], cP[1]) < 40) && mode === 'clear' && t <= 0 && gh >= 4.5 && gh < 9.5
        ? FROST * Math.min(1, (gh - 4.5) / 1.5, (9.5 - gh) / 3.5) * Math.min(1, -t / 3 + .4) : 0; }
    // 젖은 땅: 비가 그친 뒤 3시간에 걸쳐 마름 (처음 0.8, 추정: 기온, 햇볕, 바람을 따로 보지 않음)
    const dh = liveData.dryH != null ? liveData.dryH + (Date.now() - (liveData.updatedAt || Date.now())) / 36e5 : null;
    wetCover = cg ? (mode !== 'snow' && cg.dryH != null ? .8 * Math.max(0, 1 - cg.dryH / 3) : 0) : autoMode !== null && mode === autoMode && mode !== 'snow' && dh != null ? .8 * Math.max(0, 1 - dh / 3) : 0;
    { const t = foggy && mode === 'haze' ? .9 : autoMode !== null && mode === autoMode && (mode === 'clear' || mode === 'wind') ? cloudOvc(liveData.cloudPct) : climOn && mode === 'clear' ? cloudOvc(climSkyCloud(Date.now(), cD, cP[0], cP[1])) : 0; cloudO += (t - cloudO) * Math.min(1, dt * .5); if (Math.abs(t - cloudO) < 1e-3) cloudO = t; } // 천천히 흐려지고 갬
    { const lv = autoMode !== null && mode === autoMode, t = mode !== 'haze' || foggy ? 0 : lv && dustBad(liveData) ? dustLevel(liveData) : .45; dustO += (t - dustO) * Math.min(1, dt * .5); if (Math.abs(t - dustO) < 1e-3) dustO = t; } /* 먼지 하늘: 실황이면 그 값, 고른 박무는 0.45 */
    if (ground.wet || ground.lying || mode === 'rain' || mode === 'snow') groundStep(ground, dt, { ...fallK(), tempC: known() ? liveData.tempC : null });
    sync(Math.min(1, dt * .8));
    footprints(dt,focusPos);
    const cx = focusPos ? focusPos.x : 0, cy = focusPos ? focusPos.y : 20, cz = focusPos ? focusPos.z : 0;
    stormClock+=dt;
    const fog = scene.fog;
    if (fog) {
      // main.upFog가 매 프레임 설정하는 시간대와 고도별 시정에서 먼지로는 3%만 감쇠.
      // 안개색을 매 프레임 회색으로 섞으면 맑아진 뒤에도 하늘색이 돌아오지 않는다.
      // 실황 가시거리(visibility, m): 지금 모드가 실황이 정한 것일 때, 그보다 멀리 보이지 않게 (선형 안개 끝 = 가시거리, 높이 오르면 near만큼 더)
      const vis = autoMode !== null && mode === autoMode ? liveData.visM : null;
      if (Number.isFinite(vis) && vis > 0 && fog.near + vis < fog.far) fog.far = Math.max(fog.near + 150, fog.near + vis);
      // 비, 눈, 먼지, 안개는 눈앞부터 거리만큼 흐려짐: 음수 fog.near가 그 길이(scripts/patches/air-depth.mjs). 하늘색과 이어지게 몇 초에 걸쳐 바뀜
      const auto = known(), stillAir = airLength(mode, { mm: auto ? liveData.precipMm : null, cm: auto ? liveData.snowCm : null, pm25: auto ? liveData.pm25 : null, pm10: auto ? liveData.pm10 : null, visM: auto ? vis : null, foggy });
      const gust=mode==='snow'&&!tracks?.field.sheltered(cx,cy,cz)?snowSquall(liveData?.windSpeedMs||0,stormClock):0;
      const want=gust>0?1/(1/stillAir+gust/62):stillAir;
      if (want < Infinity || air < Infinity) {
        const k = airNow ? 1 : 1 - Math.exp(-dt / 4), q = 1 / air + (1 / want - 1 / air) * k;
        air = want === Infinity && q < 1 / 12000 ? Infinity : 1 / q;
      }
      airNow = false;
      const lake = streamer?.lakeUniforms;
      if (air < Infinity) {
        // 위로 오르면 공기가 옅어짐(먼지와 비안개 층, 추정)
        const L = air * (1 + Math.max(0, cy - 60) / 260);
        fog.near = -L; fog.far = Math.min(fog.far, Math.max(150, KOSCH * L));
        if (lake?.uFogNear) { if (lake.uFogNear.value >= 0) lakeFog = [lake.uFogNear.value, lake.uFogCol.value.clone()]; lake.uFogNear.value = -L; lake.uFogCol.value.copy(fog.color); }
      } else if (lakeFog) { if (lake.uFogNear.value < 0) { lake.uFogNear.value = lakeFog[0]; lake.uFogCol.value.copy(lakeFog[1]); } lakeFog = null; }
    }
    { /* 무지개(위 rainbowOn): 그려진 해(장면의 방향광) 반대쪽 */
      if (!sunL) scene.traverse(o => { if (!sunL && o.isDirectionalLight) sunL = o; });
      if (sunL) _rbS.copy(sunL.position).sub(sunL.target.position).normalize();
      const want = sunL && focusPos && (liveOn || climOn) ? rainbowOn(_rbS.y, wetCover, cloudO, mode) * RB_A : 0;
      rbK += (want - rbK) * Math.min(1, dt * .4); rbMesh.visible = rbK > .01;
      if (rbMesh.visible) { rbMesh.position.set(cx - _rbS.x * RB_D, cy - _rbS.y * RB_D, cz - _rbS.z * RB_D); rbMesh.lookAt(cx, cy, cz); rbMat.uniforms.uA.value = rbK; rbMat.uniforms.uY.value = cy - 2; }
    }
    if (mode === 'rain' || mode === 'snow' || precip?.on) drawPrecip(dt, cx, cy, cz);
  }

  return {
    root, modes: WEATHER_MODES, labels: WEATHER_LABELS,
    get winter(){return tracks?.field;},
    // Do not let scripted weather borrow the sky during a regional handoff.
    get livePending() { return !!pending && !liveData.live; },
    get mode() { return mode; }, get label() { return WEATHER_LABELS[mode]; }, /* 하늘 말(맑음일 때 구름 양으로, 기상청 하늘상태: 0~5할 맑음, 6~8할 구름많음, 9~10할 흐림). 실황은 cloud_cover, 평년 날씨는 climSkyCloud(추정) */ get skyLabel() { if (mode === 'haze' && foggy) return SKY_LABELS.fog; /* 짙은 안개(실황 코드 45, 48 또는 평년 새벽 안개) */ if (mode !== 'clear') return WEATHER_LABELS[mode]; const c = autoMode !== null && mode === autoMode ? liveData.cloudPct : climOn ? climSkyCloud(Date.now(), climDays(hereLL[0], hereLL[1]), hereLL[0], hereLL[1]) : null; return c >= 85 ? SKY_LABELS.ovc : c > 55 ? SKY_LABELS.mc : WEATHER_LABELS.clear; }, get liveData() { return liveData; }, get liveOn() { return autoMode !== null && mode === autoMode; },
    get wet() { return wet; }, get foggy() { return foggy && mode === 'haze'; }, get snow() { return snow; }, get snowCover() { return snowCover; }, /* 땅에 놓인 눈(0~1), 땅 물기(0~1): 그림용. 내리는 동안 늘고 그치면 줄어듦 */ get lying() { return Math.max(ground.lying, snowCover); }, /* 공기층 높이(m)를 대비가 줄어드는 거리로 나눈 값: 하늘도 지평선부터 같은 색으로 흐려짐(environment.js uAirK), 맑으면 0 */ get air() { return air < Infinity ? (foggy ? 220 : mode === 'haze' ? 1600 : 420) / air : 0; }, get groundWet() { return Math.max(ground.wet, wetCover); }, get snowAge() { return snowAge; }, get frost() { return frost; }, get wetCover() { return wetCover; }, get cloudO() { return cloudO; }, get dust() { return dustO; }, get dustY() { return autoMode !== null && mode === autoMode && yellowDust(liveData) || climOn && mode === 'haze' && climDust(); }, get flash() { return flash; },
    // 체감온도(게임 시각): 게임 시각 기온(tempC)에 실황 체감과 기온의 차를 더함. 실황 체감이 없으면 기온. 폭염 기준(체감 33, 35도)을 보는 곳이 씀
    // 실황 체감이 없으면(오프라인 평년 기온이나 체감 값 빠짐) 기상청 겨울철 체감온도 식(JAG/TI): 기온 10도 이하, 바람 4.8 km/h 이상일 때만
    get feelsC() { const L = liveData; if (L.live && L.feelsLive != null && L.tempLive != null) return L.tempC + (L.feelsLive - L.tempLive); const now = Date.now(), mo = new Date(now + 9 * 36e5).getUTCMonth(); return mo >= 4 && mo <= 8 ? Math.round(heatFeel(L.tempC, climRH(now, globalThis.__game?.clockH?.(), mode === 'rain' || mode === 'snow', hereLL[0], hereLL[1])) * 10) / 10 : windChill(L.tempC, L.windSpeedMs); }, /* 실황 없으면 여름엔 평년 습도로 기상청 여름 체감, 겨울엔 바람 체감 */
    // 언 땅(추정): 실황 그대로이고 지금 실제 기온이 0도 이하인데 땅이 젖어 있거나(비 그친 뒤) 눈이 쌓여 있음. 시민은 뛰지 않고 자전거는 눈 오는 날처럼 덜 탐
    /* 겨울 내내 눈 덮인 높이(m): 그날 평년 하루 평균 기온(높이 뺀 관측소 섞음)이 높이 따라 -4도(SNOW_MEAN, 높은 산은 눈이 많이 와 1.5 km에서 -2도까지 올림) 아래가 되는 해발. 한라산 12월 중순 약 1,650, 서울 북한산 1월 약 350, 여름엔 없음 9999(추정) */ snowLine(t = Date.now(), la = hereLL[0], lo = hereLL[1]) { if (!Number.isFinite(la)) { la = curOrigin.lat; lo = curOrigin.lon; } const m = normalTempC(t, 21, la, 1, lo); for (let y = 0; y <= 3000; y += 25) if (m - LAPSE * Math.max(0, y - LAPSE_REF) <= SNOW_MEAN + 2 * Math.min(1, Math.max(0, (y - 300) / 1200))) return y; return 9999; },
    /* 김장 적기(기상청 기준: 하루 평균 기온이 4도 아래로 이어지고 최저 0도 아래인 무렵): 그 자리 평년 하루 평균이 처음 4.5도(KIMJANG_C: 평년값은 매끈해 실제 4도 아래로 이어지는 첫날보다 늦어 0.5도 올려 어림) 아래로 내려가는 날(10월 15일부터), 높이 뺀 관측소 섞음, 추정. on은 그날부터 14일 */ kimjang(t = Date.now(), la = hereLL[0], lo = hereLL[1]) { if (!Number.isFinite(la)) { la = curOrigin.lat; lo = curOrigin.lon; } const k = new Date(t + 9 * 36e5), y = k.getUTCFullYear() - (k.getUTCMonth() < 6), d0 = Date.UTC(y, 9, 15, 3); for (let i = 0; i < 110; i++) { const at = d0 + i * 864e5; if (normalTempC(at, 21, la, 1, lo) <= KIMJANG_C) { const m = new Date(at + 9 * 36e5); return { start: at, m: m.getUTCMonth() + 1, d: m.getUTCDate(), on: t >= at - 3e7 && t < at + 14 * 864e5, soon: t >= at - 7 * 864e5 && t < at - 3e7 }; } } return null; },
    /* 평년 날씨 모형의 이번 주(추정): 평년 날씨가 하늘을 맡을 때 게임이 실제로 낼 날씨(같은 해시: 비 덩어리, 기온 치우침, 맑은 날 일교차, 비 세기). wet 비나 눈, snow 눈, mm 세기(mm/h), c 구름 */ climWeek(t = Date.now(), n = 7, la = hereLL[0], lo = hereLL[1], y = hereY) { if (!Number.isFinite(la)) { la = curOrigin.lat; lo = curOrigin.lon; } const D = climDays(la, lo), M = climMm(la, lo), out = []; for (let i = 0; i < n; i++) { const ti = t + i * 864e5, a = skyAmp(ti, la, lo), an = climAnom(ti), b = rainBlock(ti, D), tw = b ? normalTempC(ti, (b[0] + b[1]) / 2 % 24, la, WET_DAMP, lo, y) + an : NaN; const ty = tyDay(ti, la), tb = !b && ty.from != null ? [ty.from, ty.to] : null; /* 태풍 비바람(비 덩어리 없는 날은 그 시간이 비) */ out.push({ t: ti, lo: normalTempC(ti, 3, la, b ? WET_DAMP : a, lo, y) + an + wetShift(ti, la, lo, !!b), hi: normalTempC(ti, 15, la, b ? WET_DAMP : a, lo, y, b ? 1 : dryUp(ti, la, lo)) + an + wetShift(ti, la, lo, !!b), wet: !!(b || tb), snow: !!b && tw < snowT(D), from: b ? b[0] : tb ? tb[0] : null, to: b ? b[1] : tb ? tb[1] : null, mm: b ? climRainMm(ti, D, M) : tb ? Math.round((climRainMm(ti - ((ti + 9 * 36e5) % 864e5) + ty.pk * 36e5, D, M) - TY_MM * ty.k + TY_MM * ty.km) * 10) / 10 : 0, /* 태풍 날은 비바람 시간 평균 세기 */ ty: ty.k, tyFrom: ty.from, tyTo: ty.to, c: climSkyCloud(ti, D, la, lo), cm: b && tw < snowT(D) ? Math.round(climRainMm(ti, D, M) * snowK0(D) * (b[1] - b[0]) * 10) / 10 : 0, fl: (f => f && normalTempC(ti, (f[0] + f[1]) / 2, la, a, lo, y) + an < flurryT(D) ? f : null)(b ? null : flurryBlock(ti, D)), fg: (g => g && !(b && b[0] < g[1]) ? g : null)(climFogBlock(ti, D)) }); } return out; } /* fl: 잠깐 눈발 [시작, 끝] 또는 null, fg: 새벽 안개 [4, 걷힘] 또는 null(비 덩어리가 그 사이 시작하면 없음) */,
    /* 평년 주간(추정, 실황 예보를 못 받을 때): 오늘부터 n일 그 자리 평년 최저(3시), 최고(15시, 높이 뺀 관측소 섞음)와 가까운 관측소의 그 달 강수일수로 비 올 확률(%, 5 단위) */ normalDays(t = Date.now(), n = 7, la = hereLL[0], lo = hereLL[1], y = hereY) { if (!Number.isFinite(la)) { la = curOrigin.lat; lo = curOrigin.lon; } const D = climDays(la, lo), out = []; for (let i = 0; i < n; i++) { const ti = t + i * 864e5, k = new Date(ti + 9 * 36e5), mo = k.getUTCMonth(), ml = new Date(Date.UTC(k.getUTCFullYear(), mo + 1, 0)).getUTCDate(); out.push({ t: ti, lo: normalTempC(ti, 3, la, 1, lo, y), hi: normalTempC(ti, 15, la, 1, lo, y), p: Math.round(D[mo] / ml * 20) * 5, c: climSky(ti, la, lo) }); } return out; },
    /* 호수, 저수지 얼음(0~1, 추정): 그 자리 그날 평년 하루 평균 기온(높이 뺀 관측소 섞음)이 0도에서 -3도로 내려가는 동안 얼음 조각이 넓어짐. 서울 1월 약 0.8, 춘천 1월 1, 대전 1월 약 0.3, 광주 부산 제주 0. 실황 기온이 8도 넘으면 0(포근한 날). 한강 본류는 흐르는 큰 물이라 쓰지 않음 */ get lakeIce() { let [la, lo] = hereLL; if (!Number.isFinite(la)) { la = curOrigin.lat; lo = curOrigin.lon; } if (liveData.live && liveData.tempLive > 8) return 0; const m = normalTempC(Date.now(), null, la, 0, lo, hereY) + (climOn ? climAnomAvg() : 0); /* 평년 날씨면 지난 닷새 치우침 평균만큼(얼음은 며칠 추위가 쌓여야, 추정) */ return Math.max(0, Math.min(1, -m / 3)); },
    /* 실황 기온과 이 시각 평년 기온(실황 격자 자리, 격자 높이 elevM, 관측소 섞음)의 차(도, 소수 한 자리). 실황 없으면 null. 평년 쪽은 추정 */ get anomC() { const L = liveData; if (climOn && Number.isFinite(L.tempC)) { const gh = globalThis.__game?.clockH?.(); return Math.round((L.tempC - normalTempC(Date.now(), gh >= 0 ? gh : null, hereLL[0], 1, hereLL[1], hereY)) * 10) / 10; } /* 평년 날씨면 그날 치우침과 맑은 날 일교차만큼(모두 추정) */ if (!L.live || typeof L.tempLive !== 'number' || !Number.isFinite(L.lat)) return null; return Math.round((L.tempLive - normalTempC(Date.now(), null, +L.lat, 1, +L.lon, L.elevM ?? NaN)) * 10) / 10; },
    get climOn() { return climOn; }, get rainbow() { return rbK > .1; }, /* 무지개가 하늘에 보이는 중 */ anomAvg(n = 5, t = Date.now()) { return climOn ? climAnomAvg(t, n) : 0; }, /* 평년 날씨면 지난 n일 치우침 평균, 아니면 0 */ get climRoad() { return climOn ? climRd : null; }, get rh() { const L = liveData; return L.live && L.rhLive != null ? L.rhLive : climRH(Date.now(), globalThis.__game?.clockH?.(), mode === 'rain' || mode === 'snow', hereLL[0], hereLL[1]); }, /* 상대습도(%): 실황, 없으면 평년 추정 */ get icy() { return (autoMode !== null && mode === autoMode && liveData.tempLive != null && liveData.tempLive <= 0 || climOn && liveData.tempC <= 0) && (wetCover > 0 || snowCover > 0); },
    setOrigin(o) { curOrigin = o || SEOUL_ORIGIN; }, setWeather,
    cycleWeather(silent = false) { return setWeather(WEATHER_MODES[(modeIdx + 1) % WEATHER_MODES.length], silent); },
    getWindVector, syncLiveWeather, liveTick, update,
    dispose() { tracks?.dispose();tracks=null; retire(); ground.wet = ground.lying = snowCover = wetCover = frost = 0; sync(1, 0, 0); scene.remove(root); gone = true; precip?.dispose(); rbGeo.dispose(); rbMat.dispose(); },
  };
}
return { WEATHER_MODES, WEATHER_LABELS, DUST_BAD, dustBad, liveMode, normalTempC, liveTempAt, createWeatherSystem };
}
