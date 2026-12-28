// 지방 공항 버스 덧자료 읽기 (번들 밖, 화면과 three 없이 돈다). 굽기: scripts/bake-airport-bus.mjs
// 한국공항공사 전국공항 버스노선(공공누리 제1유형)이 실은 첫차, 막차, 횟수, 출발 시각, 요금을 게임이 이미 가진 노선에 얹는다.
// public/data/airport-bus/index.json: { source, license, release, commit, estimated, method, a: [[공항, 실린 줄 수, 채운 시내버스, 채운 시외와 리무진, 요금을 아는 행선지], ...] }
// public/data/airport-bus/<공항>.json: {
//   b: [[노선 id(버스 타일의 id), 기준 정류장의 노선 안 차례, 지울 추정 표시(bus-net.js EST), 평일, 휴일(0이면 평일과 같음)], ...],
//   c: [[기점, 종점, 기준 정류장 이름, 지울 추정 표시, 평일(0이면 게임 시각 그대로), 어른 현금 요금(원, 0이면 모름)], ...] }
//   하루는 bus-net.js와 같은 꼴(분)이고, 기준 정류장에서 떠나는 시각이다. 게임의 하루는 기점 출발이라 기준 정류장까지 가는 시간만큼 앞당겨 쓴다
//   (가는 시간은 게임의 표정 속도로 셈한 추정). 공사 자료에는 날짜가 없어 오늘의 실제 시각과 다를 수 있다.
// Listed airport bus times and fares laid over routes the game already runs. Times are departures at the anchor stop.
import { departures } from './bus-net.js';

const DAY = 1440;
/** 공항 파일 → { bus: Map(노선 id → { anchor, clear, wd, hol }), coach: Map('기점>종점' → { from, to, anchor, clear, wd, fare }) } */
export function decode(file) {
  const bus = new Map(file.b.map(([id, anchor, clear, wd, hol]) => [id, { anchor, clear, wd, hol }]));
  const coach = new Map(file.c.map(([from, to, anchor, clear, wd, fare]) => [from + '>' + to, { from, to, anchor, clear, wd, fare }]));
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
  const D = departures(day); if (!D.length) return null;
  const now = ((minute % DAY) + DAY) % DAY, next = D.find(t => t >= now);
  return next !== undefined ? next - now : D[0] + DAY - now;
}
