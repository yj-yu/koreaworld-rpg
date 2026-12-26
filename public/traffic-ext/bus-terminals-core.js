// 전국 버스터미널 목록 읽기 (번들 밖, 화면과 three 없이 돈다). 굽기: scripts/bake-bus-terminals.mjs
// public/data/bus-terminals/index.json: { source, license, release, commit, estimated, method,
//   p: [[파일 이름, 시도, 전에 있던 수, 지금 수, x0, z0, x1, z1], ...] }
// public/data/bus-terminals/<시도>.json: { c: [시군, ...],
//   t: [[이름, x, z (m), 종류(TYPES, 원본에 없으면 -1), 시군 번호, 표시(FLAG), 고속과 시외버스가 서는 곳 이름들, 시내와 농어촌버스 노선 수, 그 번호 몇 개, 다른 이름들(있을 때)], ...] }
// 서는 버스는 거리로 맞춘 추정이고, 찾지 못한 터미널은 service가 'none'이다(자리와 이름만 있는 곳).
// The national bus terminal list: decoding, the provinces a set of points needs, and matching coach destinations to terminals.
export const TYPES = ['combined', 'express', 'intercity', 'airport', 'local'];
export const FLAG = { added: 1, tago: 2 };
/** 고속버스 행선지와 터미널을 같은 곳으로 보는 거리(m). 구울 때 길가로 옮긴 자리와 터미널 건물 사이 */
export const REACH = 1500;

/** 시도 파일 → [{ name, x, z, type, prov, county, added, tago, coach, bus, nos, also, service }] */
export function decode(file, prov = '') {
  return file.t.map(([name, x, z, type, c, flags, coach, bus, nos, also = []]) => ({
    name, x, z, type: TYPES[type] || '', prov, county: file.c[c] || '', added: !!(flags & FLAG.added), tago: !!(flags & FLAG.tago),
    coach, bus, nos, also, service: coach.length ? 'coach' : bus ? 'bus' : 'none',
  }));
}

/** 점 [{ x, z }]들 둘레에 터미널이 있을 수 있는 시도의 파일 이름들 */
export function provincesFor(index, points, pad = REACH) {
  return index.p.filter(([, , , , x0, z0, x1, z1]) => points.some(p => p.x >= x0 - pad && p.x <= x1 + pad && p.z >= z0 - pad && p.z <= z1 + pad)).map(p => p[0]);
}

/** 가장 가까운 터미널 (r m 안, 없으면 null). ok(t): 고를 조건 */
export function nearest(terminals, x, z, r = REACH, ok = null) {
  let best = null, bd = r;
  for (const t of terminals) { const d = Math.hypot(t.x - x, t.z - z); if (d <= bd && (!ok || ok(t))) { bd = d; best = t; } }
  return best;
}

/** 고속버스 행선지 { name, x, z }가 가리키는 터미널: 그 이름으로 버스가 서고 REACH 안에 있는 것 */
export const terminalOf = (terminals, place) => nearest(terminals, place.x, place.z, REACH, t => t.coach.includes(place.name));

/** 행선지를 찾을 때 함께 견줄 말: 터미널의 실제 이름, 다른 이름, 시도와 시군. 화면에 그리지 않는다 */
export const wordsOf = t => [t.name, ...t.also, t.prov, t.county].filter(Boolean).join(' ');

/** 행선지 목록에 터미널을 붙인다: 맞는 터미널이 있으면 { ...place, terminal, words } */
export function tagPlaces(places, terminals) {
  return places.map(p => { const t = terminalOf(terminals, p); return t ? { ...p, terminal: t, words: wordsOf(t) } : p; });
}

/** 시도마다 [시도, 전, 지금] 과 합계 */
export function coverage(index) {
  const rows = index.p.map(([, ko, before, after]) => [ko, before, after]);
  return { rows, before: rows.reduce((n, r) => n + r[1], 0), after: rows.reduce((n, r) => n + r[2], 0) };
}
