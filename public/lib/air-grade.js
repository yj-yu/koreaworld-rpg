// 미세먼지 등급 (환경부 대기질 예보 기준, ㎍/㎥): 0 좋음, 1 보통, 2 나쁨, 3 매우 나쁨. PM2.5와 PM10 중 나쁜 쪽.
// PM2.5 0~15 / 16~35 / 36~75 / 76 이상, PM10 0~30 / 31~80 / 81~150 / 151 이상. 나쁨부터가 app-ext/weather.js DUST_BAD(36, 81)와 같다
export const AQ_CUT = { pm25: [15, 35, 75], pm10: [30, 80, 150] };
const at = (v, cut) => (Number.isFinite(v) ? cut.filter(c => Math.round(v) > c).length : -1);
export const aqGrade = (pm25, pm10) => Math.max(0, at(pm25, AQ_CUT.pm25), at(pm10, AQ_CUT.pm10));
// 내일 미세먼지 예보(환경부 예보처럼 하루 평균 등급): 시간별 예보 time('YYYY-MM-DDTHH:MM', 한국 시각)과 pm2_5, pm10 배열에서 day('YYYY-MM-DD')의
// 24시간 평균. 그날 칸이 18개 미만이면 null. { pm25, pm10, g } (g는 aqGrade, 두 값 중 나쁜 쪽)
export function dayPm(hourly, day) {
  const T = hourly?.time || [], a = hourly?.pm2_5 || [], b = hourly?.pm10 || []; let s25 = 0, s10 = 0, n = 0;
  for (let i = 0; i < T.length; i++) if (String(T[i]).startsWith(day) && Number.isFinite(a[i]) && Number.isFinite(b[i])) { s25 += a[i]; s10 += b[i]; n++; }
  if (n < 18) return null;
  const pm25 = s25 / n, pm10 = s10 / n; return { pm25, pm10, g: aqGrade(pm25, pm10) };
}
// 자외선 지수 단계 (기상청 생활기상지수, WHO 기준과 같음): 0 낮음(0~2), 1 보통(3~5), 2 높음(6~7), 3 매우 높음(8~10), 4 위험(11 이상)
export const UV_CUT = [2, 5, 7, 10];
export const uvGrade = v => at(v, UV_CUT);
// 우산 알림: 앞으로 n시간 시간별 강수확률 가운데 처음으로 cut(기상청이 비 예보로 쓰는 60 %) 이상인 칸 { i, p } 또는 null
export const RAIN_CUT = 60;
export const rainSoon = (probs, n = 12, cut = RAIN_CUT) => { const a = probs || []; for (let i = 0; i < Math.min(n, a.length); i++) if (a[i] >= cut) return { i, p: a[i] }; return null; };
// 큰 일교차: 오늘 최고 - 최저가 cut(기상청 예보 문구가 흔히 쓰는 10도) 이상이면 그 차(반올림), 아니면 0
export const SWING_CUT = 10;
export const daySwing = (lo, hi, cut = SWING_CUT) => Number.isFinite(lo) && Number.isFinite(hi) && hi - lo >= cut ? Math.round(hi - lo) : 0;
// WMO 날씨 코드가 눈인가 (71~77 눈, 85~86 소낙눈)
export const snowCode = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
// 맑은 날 낮 최고 자외선 지수(추정): 그날 남중 고도의 태양 천정각 코사인 mu로 UVI = 12.5 x mu^2.42 (Madronich 2007 맑은 하늘 어림, 오존 평균).
// 적위는 23.44 x sin(2pi(날-81)/365) 어림. 서울 6월 약 11, 12월 약 2. 구름 낀 날은 더 낮다
export const uvClear = (lat = 37.57, t = Date.now()) => { const k = new Date(t + 9 * 36e5), doy = (Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5 + 1, dec = 23.44 * Math.sin(2 * Math.PI * (doy - 81) / 365), mu = Math.cos(Math.abs(lat - dec) * Math.PI / 180); return Math.round(12.5 * Math.max(0, mu) ** 2.42 * 10) / 10; };
// 꽃가루 농도 위험 단계(0 낮음, 1 보통, 2 높음, 3 매우 높음) 또는 철이 아니면 null. 기상청 꽃가루농도위험지수: 3~6월 참나무, 소나무(나무), 8~10월
//   잡초류, 기온 20~30도에 바람 2 m/s 안팎일 때 가장 높음(weather.go.kr 생활기상지수 안내). 달 무게(POLLEN_MONTH, 봄은 4~5월, 가을은 9월이
//   절정), 기온과 바람 무게를 곱한 점수를 단계로 나눈 것은 추정이고, 비나 눈이 오면 씻겨 낮음(추정).
export const POLLEN_MONTH = { 3: .35, 4: .85, 5: 1, 6: .5, 8: .45, 9: 1, 10: .55 }, POLLEN_CUT = [.2, .45, .7];
export function pollenLevel(m, tempC, windMs, wet = false) {
  const mw = POLLEN_MONTH[m]; if (!mw) return null;
  if (wet) return { g: 0, tree: m <= 6 };
  const tw = !Number.isFinite(tempC) ? .6 : tempC >= 20 && tempC <= 30 ? 1 : tempC >= 12 && tempC <= 34 ? .6 : .25;
  const ww = !Number.isFinite(windMs) ? .8 : windMs >= 1 && windMs <= 4 ? 1 : windMs < 1 ? .7 : .6;
  const v = mw * tw * ww; return { g: POLLEN_CUT.filter(c => v >= c).length, tree: m <= 6 };
}
