// 가게 영업시간(지방 1층 가게 셔터,유리를 시각으로): town-fronts.js, shop-fronts.js가 그릴 때 씀. 절차적 추정(실측 아님: 업종별 영업시간 자료 없음)
// [gpu-a shots-1213-y 충장로 2, 동성로 2] 금요일 21시 번화가 1층이 거의 모두 셔터였음: 두 층이 '밤'(상가 재질 발광 > 0.8)이면 셔터를 내렸기 때문
// 시각 = 게임 시계 globalThis.__game.clockH()(src/weather.js와 같은 시계). 없으면(노드 검사, 시계 전) null: 부르는 쪽은 예전 밤 규칙 그대로
// 가게 열쇠 = 벽 방향 자리(yaw에 직각인 좌표 x cos yaw − z sin yaw, 0.25 m 반올림)와 yaw: 같은 칸 유리,셔터는 벽에서 떨어진 거리만 달라 같은 열쇠(같은 영업시간)
//   town-fronts 띠 칸 유리 부품(st)은 그 칸 shop-fronts 셔터의 그 좌표를 hk로 가짐(부품이 벽 따라 흩어져도 셔터와 같은 열쇠)
// shop-fronts 칸과 town-fronts 띠 칸 부품은 늘 도심 시각(closesAt(r, true)): 두 층이 같은 칸에서 같은 시각에 열고 닫음
// 영업: OPEN시 ~ 닫는 시각. 도심(같은 층 가게 칸 흔적이 60 m 네모 안 DENSE개 이상): ALLDAY(10 %)는 24시간, 나머지 21.5 ~ 23.5시(열쇠 해시로 고르게)
//   읍내(그보다 성김): 5 %만 24시간, 나머지 19.5 ~ 21.5시. 자정 넘어 OPEN시 전은 24시간 가게만 염
// 번들 밖 모듈(public/props, totalJS 밖): 두 층이 import로 같이 받음
// 하루 쉬는 가게 (전국 공통, 추정: 업종별 휴무 통계 없음): 24시간 가게가 아닌 칸 가운데 DAY_OFF.weekly(도심, 읍내) 몫은 한 주에 하루
//   정기 휴무(DAY_OFF.days [요일 0 일 .. 6 토, 몫]: 일요일, 월요일이 흔함), 설날과 추석 당일(lib/shop-hours.js lunarDay)에는 DAY_OFF.lunar 몫이
//   하루 종일 셔터를 내린다. 날짜는 게임의 KST 날짜, __game.weekday(0 ~ 6)가 있으면 그 요일(점검용, 명절 없음)
export const DAY_OFF = { weekly: [0.15, 0.25], days: [[0, 0.45], [1, 0.4], [2, 0.15]], lunar: [0.7, 0.85] };
export const OPEN = 10, DT_CL = [21.5, 23.5], TOWN_CL = [19.5, 21.5], ALLDAY = [0.1, 0.05], DENSE = 24, CELL = 20;
import { gameNow } from '../lib/game-day.js';
import { kstDate } from '../lib/kr-holidays.js';
import { lunarDay } from '../lib/shop-hours.js';

// 게임 시각(0 ~ 24) 또는 null
export function clockHour() {
  const h = globalThis.__game?.clockH?.();
  return typeof h === 'number' && h >= 0 && h <= 24 ? h % 24 : null;
}

const fract = v => v - Math.floor(v);
// 가게 열쇠 해시(0 ~ 1)
export function shopKey(it) {
  const s = Math.sin(it.yaw), c = Math.cos(it.yaw), a = Math.round((it.hk ?? it.x * c - it.z * s) * 4) / 4;
  return fract(Math.sin(a * 12.9898 + it.yaw * 78.233 + 3.1) * 43758.5453);
}

// 같은 시각에 다른 날로 넘어가도 낮 유리와 셔터를 함께 다시 그린다.
const kstDay = t => Math.floor((t + 9 * 36e5) / 864e5);
export function shopQuarter() {
  const h = clockHour();
  return h === null ? -1 : kstDay(gameNow()) * 96 + Math.floor(h * 4);
}
// 한 번 그리는 모든 칸에 같은 날짜를 쓴다. 가게마다 게임 날짜를 다시 읽지 않는다.
export function shopClock() {
  const t = gameNow();
  return { h: clockHour(), t, closesAt: (r, dense) => closesAt(r, dense, t) };
}

// 오늘 요일과 명절 여부
let dc = null, dcDay, dcW;
function today(t) {
  const day = kstDay(t), g = globalThis.__game?.weekday;
  if (dc && day === dcDay && dcW === g) return dc;
  dcDay = day; dcW = g;
  return (dc = { wd: Number.isInteger(g) ? g : kstDate(t).wd, lunar: lunarDay(t) });
}
// 그 가게(열쇠 해시 r, 24시간 가게 아님)가 오늘 하루 쉬나. 몫은 r에서 떼어 낸 다른 해시로 골라 닫는 시각과 엮이지 않음
export function dayOff(r, dense, t = gameNow()) {
  const c = today(t), i = dense ? 0 : 1, v = fract(r * 7919.37 + 0.123);
  if (c.lunar && v < DAY_OFF.lunar[i]) return true;
  if (v >= DAY_OFF.weekly[i]) return false;
  let w = fract(r * 104729.7 + 0.77);
  for (const [d, q] of DAY_OFF.days) { if (w < q) return d === c.wd; w -= q; }
  return false;
}
// 닫는 시각: 24시간 가게는 Infinity, 오늘 쉬는 가게는 0 (하루 종일 닫힘)
export function closesAt(r, dense, t = gameNow()) {
  const p = dense ? ALLDAY[0] : ALLDAY[1], [a, b] = dense ? DT_CL : TOWN_CL;
  return r < p ? Infinity : dayOff(r, dense, t) ? 0 : a + (r - p) / (1 - p) * (b - a);
}
export const isOpen = (h, cl) => cl === Infinity || h >= OPEN && h < cl;

// items 가운데 pick(it)인 가게 칸 항목마다 닫는 시각 Map(it → cl). 도심 = 그 칸 CELL m 격자 3 × 3(60 m) 안 dense(it) 항목(가게 칸 흔적) DENSE개 이상
export function closingTimes(items, pick, dense = pick, t = gameNow()) {
  const P = items.filter(pick), g = new Map(), k = (i, j) => i * 65536 + j;
  for (const it of items.filter(dense)) { const q = k(Math.floor(it.x / CELL), Math.floor(it.z / CELL)); g.set(q, (g.get(q) || 0) + 1); }
  const out = new Map();
  for (const it of P) {
    const i = Math.floor(it.x / CELL), j = Math.floor(it.z / CELL);
    let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += g.get(k(i + a, j + b)) || 0;
    out.set(it, closesAt(shopKey(it), n >= DENSE, t));
  }
  return out;
}
