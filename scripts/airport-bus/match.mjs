// 공항공사 줄을 게임이 이미 가진 노선에 맞춘다. 새 노선은 만들지 않고, 게임 자료에서 추정(est)인 칸만 공사가 실은 값으로 채운다.
//   시내버스: 번호가 같고, 청사 앞 정류장에 서고, 가는 쪽이 맞고, 그 번호의 갈래가 하나뿐이어야 한다. 가는 쪽은 줄에 처음 적힌 정류장으로 본다:
//     공항이 처음이면 공항 출발 시각이므로 청사 앞 정류장을 기준(anchor)으로, 아니면 그 이름이 게임 노선의 기점과 같을 때 기점을 기준으로 삼는다.
//   시외, 리무진: 공항에서 떠나는 줄은 게임 노선의 그쪽 종점 이름과, 공항으로 오는 줄은 기점 이름과 맞아야 한다.
//     요금은 공항에서 떠나고 행선지가 하나뿐인 줄에서만 그 종점까지의 값으로 쓴다(여러 곳을 묶은 줄은 어느 곳 요금인지 알 수 없다).
// Fit listing rows onto routes the game already has. Only fields the game marks as estimated are filled, and only when number, stop and direction agree.
import { key } from '../bus/lib.mjs';
import { stem } from '../bus-terminals/upstream.mjs';
import { ends, minutes, origin, routeNo, schedule } from './parse.mjs';

export const isCoach = row => /시외|리무진/.test(row.category);
/** 정류장 이름이 같은 곳인가: 괄호와 띄어쓰기를 떼고 같거나, 세 글자 넘는 한쪽이 다른 쪽에 들어 있다 */
export const sameStop = (a, b) => { const x = key(a), y = key(b), [s, l] = x.length < y.length ? [x, y] : [y, x]; return !!s && (s === l || s.length >= 3 && l.includes(s)); };
/** 터미널 이름이 같은 곳인가: 터미널이라는 말을 떼고 같다. 앞에 붙은 광역시 이름은 떼고도 견준다(대전 유성터미널, 유성) */
export function samePlace(listed, { full, short }) {
  const a = stem(listed), b = a.replace(/^(서울|부산|대구|인천|광주|대전|울산)(?=..)/, '');
  return [stem(full), key(short)].some(g => g === a || g === b);
}

/** 게임 자료의 하루('06:00' 글) → [첫차, 막차, 횟수](분) */
function gameDay(d) {
  if (!d?.length) return null;
  if (typeof d[2] === 'number' && d.length === 3) return [minutes(d[0]), minutes(d[1]), d[2]];
  const L = d.map(minutes); return [L[0], L.at(-1), L.length];
}
/** 공사가 실은 하루 K({ T } 또는 { a, b, n })를 게임의 하루 G에 얹는다. 추정인 칸만 바꾼다 → bus-net.js의 하루 꼴(분), 바뀌는 것이 없으면 null */
export function fill(K, G, est) {
  const hours = est.includes('hours'), runs = est.includes('runs'), g = gameDay(G);
  if (!K || !(hours || runs)) return null;
  if (K.T && hours && runs) return K.T.length === 3 ? [...K.T, -1] : K.T;
  const [ka, kb, kn] = K.T ? [K.T[0], K.T.at(-1), K.T.length] : [K.a, K.b, K.n];
  const a = hours ? ka : g?.[0], b = hours ? kb : g?.[1], n = runs && kn != null ? kn : g?.[2];
  if (a == null || b == null || !(n > 0) || g && a === g[0] && b === g[1] && n === g[2]) return null;
  return n === 1 ? [a] : [a, b, n];
}
/** 채운 뒤 지울 추정 표시(bus-net.js EST: runs 2, hours 4). 범위로 셈한 횟수, 읽지 못한 시각, 칸과 다른 목록은 추정으로 남긴다 */
export function cleared(s, est) {
  const counted = s.how !== 'hours' && !s.flags.range && !s.flags.bad;
  return (est.includes('runs') && counted ? 2 : 0) | (est.includes('hours') && !s.flags.differs ? 4 : 0);
}
const none = t => [t, t, 0];
/** 평일과 휴일을 채운다 → { wd, hol(0이면 평일과 같음), clear } 또는 null */
function days(s, r) {
  const t = s.wd || s.hol, a = t.T ? t.T[0] : t.a, wd = s.wd ? fill(s.wd, r.wd, r.est) : none(a);
  if (!wd) return null;
  const hol = s.hol === undefined ? 0 : s.hol ? fill(s.hol, r.sun || r.sat || r.wd, r.est) || 0 : none(a);
  return { wd, hol, clear: cleared(s, r.est) };
}

/** 시내, 농어촌버스 줄 → { entries: [{ row, id, anchor, wd, hol, clear }], left: [{ row, why }] } */
export function matchLocal(rows, routes) {
  const entries = [], left = [], used = new Set(), first = r => (origin(r)?.fromAirport ? 0 : 1);
  for (const row of [...rows].sort((a, b) => first(a) - first(b))) {
    const s = schedule(row), no = routeNo(row.no), C = routes.filter(r => r.no === no), o = origin(row), got = [], why = new Set();
    if (!s.wd && !s.hol) { left.push({ row, why: s.how === 'none' ? 'no time in the listing' : `listing says ${s.how} service` }); continue; }
    if (!C.length) { left.push({ row, why: 'no game route with this number at the terminal stops' }); continue; }
    for (const r of C) {
      if (used.has(r.id)) { why.add('game route already filled from the row that leaves the airport'); continue; }
      if (!r.est.includes('hours') && !r.est.includes('runs')) { why.add('game times are already official'); continue; }
      if (!o) { why.add('listing has no stops, direction unknown'); continue; }
      const anchor = o.fromAirport ? r.calls[0] : sameStop(o.name, r.names[0]) ? 0 : -1;
      // 공사의 줄은 그 번호 전체의 운행이다. 번호가 같은 갈래가 여럿이면 어느 갈래의 시각인지 알 수 없다
      if (o.fromAirport ? C.length > 1 : r.same > 1) { why.add('several game routes share this number'); continue; }
      if (anchor < 0) { why.add('first listed stop is not the origin of the game route'); continue; }
      if (anchor === r.last) { why.add('game route ends at the airport'); continue; }
      const d = days(s, r); if (!d) { why.add('nothing to fill'); continue; }
      used.add(r.id); got.push({ row, id: r.id, anchor, ...d });
    }
    got.length ? entries.push(...got) : left.push({ row, why: [...why].join('; ') });
  }
  return { entries, left };
}

/** 시외, 리무진 줄 → { entries: [{ row, from, to, anchor, wd, clear, fare }], left }. from, to는 가는 쪽의 양 끝(게임의 짧은 이름) */
export function matchCoach(rows, routes) {
  const entries = [], left = [], used = new Set();
  for (const row of rows) {
    const s = schedule(row), e = ends(row), target = e.names.at(-1), got = [];
    if (s.how === 'halted' || s.how === 'reduced') { left.push({ row, why: `listing says ${s.how} service` }); continue; }
    if (e.dir === 'via' || !target) { left.push({ row, why: 'the airport is not an end of the listed line, time reference unknown' }); continue; }
    for (const r of routes) for (const back of r.one ? [0] : [0, 1]) {
      const L = back ? [...r.stops].reverse() : r.stops, at = back ? L.length - 1 - r.at : r.at, k = L[0].short + '>' + L.at(-1).short;
      const fits = e.dir === 'from' ? at < L.length - 1 && [target, ...e.alias].some(n => samePlace(n, L.at(-1))) : at > 0 && [target, ...e.alias].some(n => samePlace(n, L[0]));
      if (!fits || used.has(k)) continue;
      const d = (s.wd || s.hol) && days(s, r), fare = e.dir === 'from' && e.names.length === 1 && row.cash > 0 ? row.cash : 0;
      if (!d && !fare) continue;
      used.add(k); got.push({ row, from: L[0].short, to: L.at(-1).short, anchor: e.dir === 'from' ? L[at].short : L[0].short, wd: d?.wd || 0, clear: d?.clear || 0, fare });
    }
    got.length ? entries.push(...got) : left.push({ row, why: 'no game coach line between the airport and this place, or nothing to fill' });
  }
  return { entries, left };
}
