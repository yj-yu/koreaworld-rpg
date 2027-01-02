// 깃든 시민의 동네 여가 자리를 실제 장소로 (번들 밖 모듈, npc-ui.js가 살아보기 동안만 부른다)
//   11차 비평: 산책, 운동, 반려견 산책의 목적지가 기록된 여가 장소 쪽으로 방향만 따라간 "어느 동네" 점이던 것을
//   실제 공원(public/data/npc/parks.json: OpenStreetMap 공원 면의 이름, 중심, 넓이)으로 바꾼다.
//   어느 공원인가: 도시공원 및 녹지 등에 관한 법률 시행규칙 별표 3의 유치거리를 공원 크기별 생활권으로 쓴다
//     (어린이공원 250 m, 근린생활권 근린공원 1만 m2 이상 500 m, 도보권 근린공원 3만 m2 이상 1 km, 그보다 큰 공원은 제한 없음).
//   생활권 안의 공원 가운데 넓고 가까운 곳을 고르고(가까움이 더 세다: 넓이의 제곱근 / 거리 제곱), 사람마다 늘 가는 곳이 조금씩 다르다 (점수식과 취향 흔들림은 추정).
//   생활권 안에 없으면 걸어갈 거리 안에서 가장 가까운 공원. 그마저 없으면 부르는 쪽이 이제까지의 동네 자리(추정)를 쓴다.
import { gameNow } from '../lib/game-day.js';
import { isOpenAt } from '../lib/shop-hours.js';
import { cityRules, shopPatterns } from '../lib/city-rules.js';
const D = globalThis.document, CELL = .004; // 약 440 m x 350 m 칸
const KY = 111e3, KX = 88.4e3; // npc-ui.js mll 과 같은 서울 위도 근사
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const PARK_ACT = /^(?:park_leisure|dog_walk|exercise_run|night_fountain)$/;
// 별표 3 유치거리 (m). lim 은 그 사람이 걸어갈 거리(75세 이상 1 km, 그 밖 2 km: npc-ui.js nearLeisure)
export const catchment = (area, lim = 2000) => Math.min(lim, area < 1e4 ? 250 : area < 3e4 ? 500 : area < 1e5 ? 1000 : Infinity);
// 도착으로 치는 반지름: 같은 넓이 원의 0.6배 (긴 공원은 중심이 가장자리에서 멀다, 단순화), 45 m ~ 200 m
export const arriveR = area => Math.round(Math.max(45, Math.min(200, Math.sqrt(area / Math.PI) * .6)));

let grid = null, loading = null;
export function indexParks(rows) {
  const g = new Map();
  for (const r of rows) { const k = Math.floor(r[1] / CELL) + ',' + Math.floor(r[2] / CELL); let a = g.get(k); if (!a) g.set(k, a = []); a.push(r); }
  g.n = rows.length;
  return g;
}
export const setParks = rows => { grid = rows ? indexParks(rows) : null; };
export const parksReady = () => !!grid;
export const loadParks = () => loading ||= fetch(new URL('data/npc/parks.json', D.baseURI)).then(r => r.json()).then(j => { setParks(j.parks); }, () => { loading = null; });

/** base {lat, lon} 에서 lim m 안의 공원 가운데 이 사람이 가는 곳. 없으면 null. 같은 사람, 같은 자리면 늘 같은 공원 */
export function parkFor(base, lim, id = '', act = 'park_leisure', g = grid) {
  if (!g || !base) return null;
  const cy = Math.ceil(lim / KY / CELL), cx = Math.ceil(lim / KX / CELL), y0 = Math.floor(base.lat / CELL), x0 = Math.floor(base.lon / CELL);
  let best = null, bs = -1, near = null, nd = Infinity;
  for (let y = y0 - cy; y <= y0 + cy; y++) for (let x = x0 - cx; x <= x0 + cx; x++) for (const r of g.get(y + ',' + x) || []) {
    const d = Math.hypot((r[1] - base.lat) * KY, (r[2] - base.lon) * KX), edge = Math.max(0, d - Math.sqrt(r[3] / Math.PI));
    if (edge > lim) continue;
    // 달리기는 한 바퀴 돌 만한 곳(근린공원 크기)만 생활권으로 친다
    const served = edge <= catchment(r[3], lim) && (act !== 'exercise_run' || r[3] >= 1e4);
    if (served) { const s = Math.sqrt(r[3]) / (edge + 150) ** 2 * (.75 + (h32(id + r[0]) % 1000) / 2000); if (s > bs) { bs = s; best = r; } }
    // 생활권 안에 없을 때: 가장 가까운 곳. 달리기는 작은 공원보다 근린공원 크기를 먼저 (800 m 더 가까운 셈으로 친다, 추정)
    const e2 = edge + (act === 'exercise_run' && r[3] < 1e4 ? 800 : 0);
    if (e2 < nd) { nd = e2; near = r; }
  }
  const r = best || near;
  return r ? { lat: r[1], lon: r[2], label: r[0], r: arriveR(r[3]), park: 1, area: r[3] } : null;
}

// 카페에서 휴식, 점심 식사, 장보기(12차): 기록된 자리 둘레의 실제 가게 간판으로 (가게 종류와 영업시간은 가게 카드, 자동 생활과 같은 규칙)
//   가게 목록은 간판과 같은 청크 자료(streamer.shopsAt: [x, z, 방향, 분류, 이름]), 400 m 안에서 지금 문을 연 곳.
//   가까운 곳을 고르되 사람마다 단골이 조금 다르다 (120 m까지의 취향 흔들림은 추정). 목록에는 층이 없어 위층 카페면 그 건물 앞까지.
export const CAFE_R = 400;
let CI = null, ciP = null;
export const setShopRules = j => { CI = j ? { ...j, openDay: j.openDay || null, re: shopPatterns(j) } : null; };
export const loadShopRules = () => ciP ||= cityRules().then(setShopRules, () => { ciP = null; });
export const shopRules = () => CI;
export function shopKind(name, cat) {
  if (!CI || typeof name !== 'string') return '';
  let hit = CI.re.find(([, re]) => !re || re.test(name));
  if (cat === 0 && CI.notFood?.includes(hit?.[0])) hit = CI.re.at(-1);
  return hit && (hit[1] || cat === 0) ? hit[0] : 'info';
}
// 일과별로 찾는 가게 종류 (가게 카드의 종류 이름). 점심은 밥을 파는 집, 장보기는 meetsPlan(npc-ui.js)이 받아 주는 가게
export const PLAN_KINDS = { cafe_break: ['cafe'], lunch_local: ['food', 'noodle', 'snack', 'burger', 'meat', 'chicken'], errand_shop: ['conv', 'mart', 'grocer', 'butcher', 'bakery', 'flower', 'book'] };
/** (x, z) 둘레 CAFE_R 안에서 h 시에 문을 연 kinds 종류의 가게. rowsAt(tx, tz) 는 받은 청크의 가게 행 배열, 아직이면 null (그러면 undefined: 조금 뒤 다시) */
export function shopNear(x, z, h, id, rowsAt, kinds = PLAN_KINDS.cafe_break, now = gameNow()) {
  if (!CI) return undefined;
  let best = null, bs = Infinity, bk = '', wait = false;
  for (let tx = Math.floor((x - CAFE_R) / 500); tx <= Math.floor((x + CAFE_R) / 500); tx++) for (let tz = Math.floor((z - CAFE_R) / 500); tz <= Math.floor((z + CAFE_R) / 500); tz++) {
    const rows = rowsAt(tx, tz); if (!rows) { wait = true; continue; }
    for (const r of rows) {
      const d = Math.hypot(r[0] - x, r[1] - z); if (d > CAFE_R) continue;
      const k = shopKind(r[4], r[3]); if (!kinds.includes(k)) continue;
      if (!isOpenAt(k, h, CI, now, r[4] + '@' + Math.round(r[0]) + ',' + Math.round(r[1]))) continue;
      const s = d + (h32(id + r[4]) % 120);
      if (s < bs) { bs = s; best = r; bk = k; }
    }
  }
  return wait ? undefined : best ? { x: best[0], z: best[1], label: best[4], kind: bk, shop: 1 } : null;
}
export const cafeNear = (x, z, h, id, rowsAt, now) => shopNear(x, z, h, id, rowsAt, PLAN_KINDS.cafe_break, now);

// 공원에 나갈 만한 날씨와 시각인가 (공원 경계와 밤 닫는 시간 남은 일 가운데 밤과 날씨): 산책, 달리기, 반려견 산책 칸이
//   폭우, 폭염, 한파, 한밤의 동네 공원에도 그대로 공원으로 갔다. 나가지 않는 까닭을 돌려주고 ('' 이면 간다), 부르는 쪽(npc-ui.js)이 집에 머문다.
//   - 폭염, 한파: 기상청 폭염주의보(체감온도 33도 이상), 한파주의보(아침 최저 -12도 이하) 기준을 지금 체감온도에 그대로 쓴다 (npc-places.js HARSH_T 와 같은 값, 지금 기온에 쓰는 것은 추정).
//   - 비: 강수량을 모르거나 시간당 1 mm 이상이면 쉰다. 그 아래 약한 비는 반려견 산책은 나가고 나머지는 절반만 (1 mm와 절반은 추정, 우산 몫 umbShare 와 같은 경계).
//   - 눈: 달리기는 쉰다 (미끄러운 길, 추정). 산책은 시간당 1 cm 이상 쌓일 때만 쉰다 (추정).
//   - 밤 23시 ~ 5시: 10만 m2 아래 동네 공원은 가지 않는다 (시각과 넓이 경계는 추정). 한강공원처럼 큰 공원과 물가 공원은 밤에도 걷고 뛴다.
//     넓이를 모르는 자리(기록된 여가 장소, 동네 자리)는 이름으로만 본다 (단순화). 밤 분수(night_fountain)는 밤 일과라 시각은 보지 않는다.
//   u: 사람과 날짜로 정한 0 ~ 1 (parkDice), 같은 날 같은 사람은 같은 답.
export const PARK_WX = { hot: 33, cold: -12, rainMm: 1, snowCm: 1, lightGo: .5, night: [23, 5], bigArea: 1e5, nightName: /한강|강변|수변|호수/ };
export const parkDice = (id, day, act = '') => (h32(id + '|' + day + '|' + act) % 1000) / 1000;
export function parkOk({ act = 'park_leisure', hour, rain = false, snow = false, mm = null, snowCm = null, tempC = null, area = null, name = '', u = 0 } = {}) {
  const K = PARK_WX;
  if (Number.isFinite(tempC) && tempC >= K.hot) return 'heat';
  if (Number.isFinite(tempC) && tempC <= K.cold) return 'cold';
  if (rain && (mm == null || mm >= K.rainMm || act !== 'dog_walk' && u >= K.lightGo)) return 'rain';
  if (snow && (act === 'exercise_run' || snowCm >= K.snowCm)) return 'snow';
  if (act !== 'night_fountain' && Number.isFinite(hour) && (hour % 24 >= K.night[0] || hour % 24 < K.night[1]) && !(area >= K.bigArea) && !K.nightName.test(name)) return 'night';
  return '';
}
// 지금 날씨를 parkOk 가 받는 값으로 (__game.weather: mode, feelsC, 실황이나 평년 날씨일 때만 liveData 의 강수량과 눈)
export function parkWx(W = globalThis.__game?.weather, rain = W?.mode === 'rain') {
  const L = (W?.liveOn || W?.climOn) && W.liveData || {}, num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  return { rain: !!rain, snow: !rain && W?.mode === 'snow', mm: W?.mode === 'rain' ? num(L.precipMm) : null, snowCm: num(L.snowCm), tempC: num(W?.feelsC) ?? num(W?.liveData?.tempC) };
}
// 장소 카드 한 줄에 붙는 까닭 (npc-ui.js an.pre)
export const PARK_WHY = { rain: '비가 와서 집에서:', snow: '눈이 와서 집에서:', heat: '폭염이라 집에서:', cold: '한파라 집에서:', night: '밤이 깊어 집에서:' };
