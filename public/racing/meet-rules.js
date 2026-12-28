// 같은 서버 사람들과 함께하는 레이스의 약속: 외형 토큰 한 개(16자)에 담는 값, 모인 사람, 출발 자리, 등수. DOM 없음, node로 시험한다 (tests/race-meet.mjs)
//   서버는 그대로다. 저마다 제 토큰만 보내고, 모두가 같은 토큰들을 보고 같은 답을 셈한다. 시계는 metro-clock.js의 serviceClock (오차 약 0.13초).
import { RACE as TOKEN } from '../online/look-extra.js';
import { CLASSES, LENT, classOf, entry } from './prize-rules.js';
const { max, min, round, floor } = Math;
export const FIELD = 6, MOST = 8;             // 사람과 상대 차를 합친 수. 사람이 더 많으면 여덟까지 사람만 달린다
export const GATHER = 45, SHUT = 3, LOAD = 45; // 모으는 시간, 출발 전에 자리를 정하는 시간, 다른 사람의 불러오기를 기다리는 시간 (초)
export const LEAD = 6;                         // 모두 선 뒤 출발까지: 토큰이 다 퍼지고 3, 2, 1을 셀 만큼
export const GROUPS = [...Object.keys(CLASSES), 'lent'];
/** g 모으는 사람, j 함께 가는 사람, r 출발선에 섰다, f 들어왔다, x 그만두었거나 완주하지 못했다 */
const TICK = 50, TURN = 36 ** 4, code = (v, n) => max(0, min(36 ** n - 1, floor(v))).toString(36).padStart(n, '0');
/** 시각을 네 글자로(50 ms 눈금, 약 23시간마다 돈다). 0은 아직 정하지 않았다는 뜻 */
export const stamp = ms => { const v = round(ms / TICK) % TURN; return v || 1; };
/** 네 글자를 지금 가까운 시각으로 */
export const near = (v, now) => { const n = round(now / TICK), d = ((v - n) % TURN + TURN) % TURN; return (n + (d > TURN / 2 ? d - TURN : d)) * TICK; };

/** { phase, course: 코스 차례, group: 차급 이름, id: 레이스 번호(다섯 글자), end: 모으기가 끝나는 시각, go: 출발 시각, time: 기록(초), out: 부서진 상대 차(자리마다 1비트) } */
export const pack = m => 'q' + m.phase + code(m.course, 1) + GROUPS.indexOf(m.group) + m.id + code(m.phase === 'f' ? m.time * 1000 : m.phase === 'r' ? m.go ? stamp(m.go) : 0 : m.end ? stamp(m.end) : 0, 4) + code(m.out || 0, 1) + '00';
export function unpack(t, now) {
  if (!TOKEN.test(t || '')) return null;
  const phase = t[1], v = parseInt(t.slice(9, 13), 36), o = { phase, course: parseInt(t[2], 36), group: GROUPS[+t[3]], id: t.slice(4, 9), end: 0, go: 0, time: null, out: parseInt(t[13], 36) };
  if (phase === 'f') o.time = v / 1000; else if (v && phase === 'r') o.go = near(v, now); else if (v && phase !== 'x') o.end = near(v, now);
  return o;
}
export const freshId = (r = Math.random) => code(r() * 36 ** 5, 5);
export const seedOf = id => parseInt(id, 36) % 99991;

/** 누구의 화면에서나 같은 차례. list: [{ tag }] */
export const order = list => [...list].sort((a, b) => a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0);
export const rivalsFor = people => max(0, FIELD - people);
/** 출발 자리: 상대 차가 앞, 사람은 뒤. 앞뒤 차례는 판마다 돈다 */
export function gridOf(list, tag, id) { const o = order(list), n = o.length, i = o.findIndex(p => p.tag === tag); return rivalsFor(n) + (i + seedOf(id)) % n; }
/** 출발 시각은 한 사람이 정한다: 출발선에 선 사람 가운데 차례의 맨 앞. 누가 이미 정했으면 그 시각이다. 아직이면 0 */
export function goTime(list, tag, end, now) {
  const set = order(list.filter(p => p.go)); if (set.length) return set[0].go;
  if (order(list.filter(p => p.phase === 'r'))[0]?.tag !== tag) return 0;
  return list.every(p => p.phase !== 'g' && p.phase !== 'j') || now > end + LOAD * 1000 ? now + LEAD * 1000 : 0;
}
/** 내 등수: 나보다 먼저 들어온 사람과 상대 차의 수 + 1. 같은 기록이면 차례가 앞선 사람이 먼저 */
export const placeOf = (time, tag, people, rivals) => 1 + people.filter(p => p.time != null && (p.time < time || p.time === time && p.tag < tag)).length + rivals.filter(t => t != null && t < time).length;

/** 이 차급의 레이스에 나갈 차: 같은 급의 내 차, 없거나 상했으면 대회가 빌려주는 같은 급의 차. mine: 내 차들, 지금 타는 차가 맨 앞 */
export function seat(group, mine, vehicle) {
  if (group === 'lent') return entry(vehicle, true);
  const car = mine.find(id => classOf(id) === group); if (car) return entry(car);
  const { rival } = CLASSES[group]; return { ...LENT, key: 'lent', car: rival, lent: true, rival };
}
/** 상금 없이 함께 달린다: 오늘 상금을 이미 받았거나 참가비가 모자랄 때 */
export const free = e => ({ ...e, fee: 0, prize: [0, 0, 0], first: 0, free: true });
