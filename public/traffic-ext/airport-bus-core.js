// 지방 공항 버스 덧자료 읽기 (번들 밖, 화면과 three 없이 돈다). 굽기: scripts/bake-airport-bus.mjs
// 한국공항공사 전국공항 버스노선(공공누리 제1유형)이 실은 첫차, 막차, 횟수, 출발 시각, 요금을 게임이 이미 가진 노선에 얹는다.
// public/data/airport-bus/index.json: { source, license, release, commit, estimated, method, a: [[공항, 실린 줄 수, 채운 시내버스, 채운 시외와 리무진, 요금을 아는 행선지], ...] }
// public/data/airport-bus/<공항>.json: {
//   b: [[노선 id(버스 타일의 id), 기준 정류장의 노선 안 차례, 지울 추정 표시(bus-net.js EST), 평일, 휴일(0이면 평일과 같음)], ...],
//   c: [[기점, 종점, 기준 정류장 이름, 지울 추정 표시, 평일(0이면 게임 시각 그대로), 어른 현금 요금(원, 0이면 모름)], ...] }
//   하루는 bus-net.js와 같은 꼴(분)이고, 기준 정류장에서 떠나는 시각이다. 게임의 하루는 기점 출발이라 기준 정류장까지 가는 시간만큼 앞당겨 쓴다
//   (가는 시간은 게임의 표정 속도로 셈한 추정). 공사 자료에는 날짜가 없어 오늘의 실제 시각과 다를 수 있다.
// Listed airport bus times and fares laid over routes the game already runs. Times are departures at the anchor stop.
import { countOf, minuteAt } from './bus-net.js';

const DAY = 1440;
// The listing accepts times through 29:59 (scripts/airport-bus/parse.mjs).
// A compact day's count sizes the three-day departures array in trips().
const natural = n => Number.isSafeInteger(n) && n >= 0;
const validClear = n => n === 0 || n === 2 || n === 4 || n === 6;
function validDay(day) {
  if (!Array.isArray(day) || !day.length) return false;
  if (day.length === 3) return natural(day[0]) && natural(day[1]) && day[0] <= day[1] &&
    day[1] < 1800 && natural(day[2]) && day[2] <= 1800;
  const n = day.length === 4 && day[3] === -1 ? 3 : day.length;
  for (let i = 0; i < n; i++) {
    if (!natural(day[i]) || day[i] >= 1800 || (i && day[i] < day[i - 1])) return false;
  }
  return true;
}

/** 공항 파일 → { bus: Map(노선 id → { anchor, clear, wd, hol }), coach: Map('기점>종점' → { from, to, anchor, clear, wd, fare }) } */
export function decode(file) {
  if (!file || !Array.isArray(file.b) || !Array.isArray(file.c)) return;
  // Build the maps directly and publish neither if a later row is bad.
  const bus = new Map(), coach = new Map();
  for (let i = 0; i < file.b.length; i++) {
    const r = file.b[i];
    if (!Array.isArray(r) || typeof r[0] !== 'string' || !r[0] || !natural(r[1]) ||
        !validClear(r[2]) || !validDay(r[3]) || (r[4] !== 0 && !validDay(r[4]))) return;
    bus.set(r[0], { anchor: r[1], clear: r[2], wd: r[3], hol: r[4] });
  }
  for (let i = 0; i < file.c.length; i++) {
    const r = file.c[i];
    if (!Array.isArray(r) || !validClear(r[3]) || (r[4] !== 0 && !validDay(r[4])) || !natural(r[5])) return;
    for (let j = 0; j < 3; j++) if (typeof r[j] !== 'string' || !r[j]) return;
    if ((r[2] !== r[0] && r[2] !== r[1]) || (!r[4] && !r[5])) return;
    coach.set(r[0] + '>' + r[1], { from: r[0], to: r[1], anchor: r[2], clear: r[3], wd: r[4], fare: r[5] });
  }
  if (bus.size !== file.b.length || coach.size !== file.c.length) return;
  return { bus, coach };
}

/** 하루의 시각을 m분 앞당긴다. [첫차, 막차, 횟수]는 횟수를 그대로 둔다 */
export function shift(day, m) {
  if (!day || !m) return day;
  if (day.length === 3 && day.at(-1) >= 0) return [day[0] - m, day[1] - m, day[2]];
  return day.map(t => (t < 0 ? t : t - m));
}

/** 노선 r(bus-net.js joinTiles, joinCoach)에 맞는 줄. 없으면 null */
export const entryOf = (set, r) => (r.coach ? set.coach.get(r.from + '>' + r.to) : set.bus.get(r.id)) || null;

/** 기준 정류장의 노선 거리(m). 그 정류장의 타일이 아직 오지 않았으면 -1 */
export function anchorAt(r, e) {
  const s = r.coach ? r.stops.find(s => !s.via && s.name === e.anchor) : r.stops.find(s => s.i === e.anchor);
  return s ? s.d : -1;
}

/** 노선 r의 하루를 공사가 실은 값으로 바꾼다. speed: 그 노선의 표정 속도(m/s). 바꿨으면 true
 *  기준 정류장을 찾지 못하면 손대지 않는다. 받은 타일은 여러 번 쓰이므로 배열을 고치지 않고 새로 넣는다 */
export function amend(set, r, speed) {
  const e = entryOf(set, r); if (!e?.wd) return false;
  const d = anchorAt(r, e); if (d < 0 || !(speed > 0)) return false;
  const m = Math.round(d / speed / 60);
  r.wd = shift(e.wd, m); r.sat = r.sun = e.hol ? shift(e.hol, m) : 0;
  r.est &= ~e.clear;
  return true;
}

/** 공항이 기점인 노선의 종점까지 공사가 실은 어른 현금 요금(원). 모르면 0. 중간 정류장까지의 요금은 자료에 없다 */
export const fareTo = (set, from, to) => { const e = set.coach.get(from + '>' + to); return e && e.anchor === e.from ? e.fare : 0; };

/** 하루에서 minute(하루의 분) 뒤 첫 출발까지 남은 분. 오늘 더 없으면 내일 첫차까지, 운행이 없으면 null */
export function minutesToNext(day, minute) {
  const n = countOf(day);
  if (!n) return null;
  const now = ((minute % DAY) + DAY) % DAY;
  // A service day can extend past midnight. Search yesterday's remaining
  // runs as well as today's, without expanding the headway into an array.
  let wait = day[0] + DAY - now;
  for (let at = now; at <= now + DAY && at <= minuteAt(day, n - 1); at += DAY) {
    let lo = 0, hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (minuteAt(day, mid) < at) lo = mid + 1;
      else hi = mid;
    }
    wait = Math.min(wait, minuteAt(day, lo) - at);
  }
  return wait;
}
