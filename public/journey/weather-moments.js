// 광역시 날씨 순간 (DOM 없음, node 테스트 가능): 게임 날씨(src/weather.js mode: 실시간 서울 관측, 날씨 키, 휴대폰 날씨, 뉴스 사건)가
// 눈이나 비일 때 광역시에 있으면 그 도시 첫눈,첫 비를 한 번 알리고, 밖에서(걷거나 뛰어서: 나는 중,운전 중 아님) 모두 WX_NEED_S 초를 버티면
// 그 도시 '날씨 도장' 한 번. 날씨 모듈엔 비의 세기가 없어 '큰비'가 아닌 '비 오는 날'로 셈. 도시마다 관측이 따로 있지 않음(게임 날씨 하나)
// saved.wx = { 도시: { snow: 처음 본 시각, rain: 처음 본 시각, done: 도장 시각, kind: 'snow' | 'rain' } }. 버틴 시간은 저장 안 함(세션)
export const WX_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];
export const WX_KINDS = { snow: { icon: '❄️', name: '눈' }, rain: { icon: '🌧️', name: '비' } };
export const WX_NEED_S = 60, WX_DT_MAX = 2, WX_REWARD = [60, 600];

export function createWeatherMoments(saved) {
  if (!saved.wx || typeof saved.wx !== 'object' || Array.isArray(saved.wx)) saved.wx = {};
  const S = saved.wx, acc = {};
  let last = null;
  // 한 번 확인: { first: 'snow' | 'rain' | null, stamp: 같은 것 | null, city }
  function step({ city, mode, onFoot, now = Date.now() }) {
    const ev = { first: null, stamp: null, city };
    if (!WX_CITIES.includes(city) || !WX_KINDS[mode]) { last = null; return ev; }
    const r = S[city] && typeof S[city] === 'object' ? S[city] : (S[city] = {});
    if (!r[mode]) { r[mode] = now; ev.first = mode; }
    if (r.done) { last = null; return ev; }
    if (!onFoot) { last = null; return ev; }
    acc[city] = (acc[city] || 0) + (last == null ? 0 : Math.max(0, Math.min(WX_DT_MAX, (now - last) / 1e3)));
    last = now;
    if (acc[city] >= WX_NEED_S) { r.done = now; r.kind = mode; ev.stamp = mode; last = null; }
    return ev;
  }
  const stamped = city => !!S[city]?.done;
  const held = city => Math.min(WX_NEED_S, Math.round(acc[city] || 0));
  const progress = () => ({ got: WX_CITIES.filter(stamped).length, n: WX_CITIES.length });
  return { step, stamped, held, progress, get saved() { return S; } };
}
