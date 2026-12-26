// 원본 터미널을 게임의 고속, 시외버스 터미널(data/bus/coach/terminals.tsv)과 맞춘다. 파일도 시계도 읽지 않는다.
// 같은 곳으로 보는 규칙(위에서부터 먼저 맞는 것):
//   1. ANY m 안이면 이름이 달라도 같은 곳이다(한 건물의 고속과 시외 창구, 승차장과 건물)
//   2. 곳 이름(stem)이 한쪽에 들어 있고 PART m 안: 연무대고속터미널과 연무시외버스터미널
//   3. 곳 이름이 같고 SAME m 안: 터미널을 옮겼거나 지도마다 찍은 자리가 다른 경우
//   4. 띄어쓰기만 다른 같은 이름이고 MOVED m 안
// 그보다 멀면 이름이 같아도 다른 곳이다: 전남 강진과 전북 임실 강진면, 강원 고성과 경남 고성.
// 새 터미널로 받는 것(accept): TAGO 번호가 있거나, 이름이 고속, 시외, 공용 터미널이거나,
//   그 밖의 이름(정류장, 정류소, 터미널)은 CORROB m 안에 역 이름을 가진 공식 정류장이 있을 때만.
// Matching rule between upstream terminals and the game's coach terminals. Pure: no files, no clock.
import { full, stationWord, stem } from './upstream.mjs';

export const RULE = { ANY: 150, PART: 400, SAME: 1200, MOVED: 5000, CORROB: 250 };
export const metres = (a, b) => Math.hypot((a.lat - b.lat) * 110950, (a.lon - b.lon) * 88240);
const RANK = { combined: 0, express: 1, intercity: 2, airport: 3, local: 4 };

/** 두 곳이 같은 터미널인가. 같으면 맞은 규칙의 이름, 아니면 '' */
export function same(a, b, R = RULE) {
  const d = metres(a, b);
  if (d <= R.ANY) return 'near';
  const s = stem(a.name), t = stem(b.name);
  if (d <= R.PART && s.length > 1 && t.length > 1 && (s.includes(t) || t.includes(s))) return 'part';
  if (d <= R.SAME && s === t) return 'name';
  if (d <= R.MOVED && full(a.name) === full(b.name)) return 'moved';
  return '';
}

/** 새 터미널로 받을 만한가. near(row, m): 그 둘레의 공식 정류장 이름들. 받지 않으면 까닭(글자), 받으면 '' */
export function accept(row, near, R = RULE) {
  if (row.exp || row.sub) return '';
  if (!stationWord(row.name)) return 'not named as a station';
  if (row.type !== 'local') return '';
  return near(row, R.CORROB).some(stationWord) ? '' : 'no official stop named as a station nearby';
}

const better = (a, b) => (+!!(b.exp || b.sub) - +!!(a.exp || a.sub)) || RANK[a.type] - RANK[b.type] || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || a.lat - b.lat;

/** existing: [{ id, name, lat, lon }], upstream: readRow의 줄들
 *  → { matched: [{ at: existing 번호, row, rule }] (터미널마다 가장 가까운 줄 하나),
 *      added: [row (also: 같은 곳으로 묶인 다른 줄의 이름들)], rejected: [{ row, why }], absorbed: [짝이 된 줄과 같은 곳이라 뺀 줄] } */
export function reconcile(existing, upstream, near = () => [], R = RULE) {
  const best = new Map(), rest = [], rejected = [];
  for (const row of upstream) {
    let hit = -1, hd = Infinity, rule = '';
    existing.forEach((e, i) => { const r = same(e, row, R), d = metres(e, row); if (r && d < hd) { hit = i; hd = d; rule = r; } });
    if (hit < 0) { rest.push(row); continue; }
    const was = best.get(hit);
    if (!was || hd < was.d) best.set(hit, { at: hit, row, rule, d: hd });
  }
  // 게임의 터미널과 짝이 된 줄과 같은 곳인 줄(이름을 잘못 적은 겹침)은 새 터미널이 아니다
  const paired = [...best.values()].map(m => m.row), pool = [], absorbed = [];
  for (const row of rest) {
    if (paired.some(p => same(p, row, R))) { absorbed.push(row); continue; }
    const why = accept(row, near, R); if (why) rejected.push({ row, why }); else pool.push(row);
  }
  // 원본 안의 겹침: 가장 나은 줄을 남기고 같은 곳의 나머지는 그 줄의 다른 이름으로 둔다
  const added = [];
  for (const row of pool.sort(better)) {
    const head = added.find(a => same(a, row, R));
    if (head) { if (row.name !== head.name && !head.also.includes(row.name)) head.also.push(row.name); } else added.push({ ...row, also: [] });
  }
  added.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.lat - b.lat));
  return { matched: [...best.values()].sort((a, b) => a.at - b.at).map(({ at, row, rule }) => ({ at, row, rule })), added, rejected, absorbed };
}
