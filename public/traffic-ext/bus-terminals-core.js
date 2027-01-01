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

// Integer metre coordinates on the game map. Keep Z in a single stride.
export const kerbKey = (x, z) => Number.isSafeInteger(x) && Number.isInteger(z) && Math.abs(z) < 500000 && Math.abs(x) < 500000
  ? (x * 1000000 + z).toString(36) : null;
const roadside = Symbol();
/** 시도 파일 → [{ name, x, z, type, prov, county, added, tago, coach, bus, nos, also, service }] */
export function decode(file, prov = '') {
  // Each terminal keeps the same object shape. Only the first carries the
  // local word table, which expires with the decoded provincial records.
  return file.t.map(([name, x, z, type, c, flags, coach, bus, nos, also = []], i) => ({
    name, x, z, type: TYPES[type] || '', prov, county: file.c[c] || '', added: !!(flags & FLAG.added), tago: !!(flags & FLAG.tago),
    coach, bus, nos, also, service: coach.length ? 'coach' : bus ? 'bus' : 'none',
    [roadside]: i === 0 ? file.w : undefined,
  }));
}

// Each original cell owns four quadrants. Keep the coarse mask at [4] so
// previous clients can still read new pages. Only for baked coach destinations.
export function kerbTile({ x, z }, bounds) {
  const x0 = bounds[0], z0 = bounds[1], x1 = bounds[2], z1 = bounds[3];
  if (x < x0 || z < z0 || x > x1 || z > z1) return -1;
  const col = Math.floor((x - x0) * 12 / (x1 - x0 + 1));
  const row = Math.floor((z - z0) * 10 / (z1 - z0 + 1));
  return 4 * ((col >> 1) + 6 * (row >> 1)) + (col & 1) + 2 * (row & 1);
}

export function kerbCell(point, bounds) {
  const tile = kerbTile(point, bounds);
  if (tile < 0) return 0;
  const bit = 1 << (tile >> 2);
  return bounds.length === 9 ? bit & bounds[5 + (tile & 3)] : bit;
}

/** 점 [{ x, z }]들 둘레에 터미널이 있을 수 있는 시도의 파일 이름들 */
export function provincesFor(index, points, pad = REACH) {
  const destinations = pad === REACH && points.every(p => typeof p.name === 'string');
  return index.p.filter(([, , , , x0, z0, x1, z1, coach]) => {
    if (destinations && Array.isArray(coach)) {
      if (!coach.length) return false;
      if (Number.isInteger(coach[4])) return points.some(p => coach[4] & kerbCell(p, coach));
    }
    return points.some(p => p.x >= x0 - pad && p.x <= x1 + pad && p.z >= z0 - pad && p.z <= z1 + pad);
  }).map(p => p[0]);
}

/** 가장 가까운 터미널 (r m 안, 없으면 null). ok(t): 고를 조건 */
export function nearest(terminals, x, z, r = REACH, ok = null) {
  let best = null, bd = r;
  for (const t of terminals) {
    const dx = t.x - x;
    if (Math.abs(dx) > bd) continue;
    const dz = t.z - z;
    if (Math.abs(dz) > bd) continue;
    const d = Math.hypot(dx, dz);
    if (d <= bd && (!ok || ok(t))) { bd = d; best = t; }
  }
  return best;
}

/** 고속버스 행선지 { name, x, z }가 가리키는 터미널: 그 이름으로 버스가 서고 REACH 안에 있는 것 */
export const terminalOf = (terminals, place) => nearest(terminals, place.x, place.z, REACH, t => t.coach.includes(place.name));

/** 행선지를 찾을 때 함께 견줄 말: 터미널의 실제 이름, 다른 이름, 시도와 시군. 화면에 그리지 않는다 */
export const wordsOf = t => [t.name, ...t.also, t.prov, t.county].filter(Boolean).join(' ');

/** 행선지 목록에 터미널을 붙인다: 맞는 터미널이 있으면 { ...place, terminal, words } */
export function tagPlaces(places, terminals) {
  let pages;
  return places.map(p => {
    const t = terminalOf(terminals, p);
    if (t) return { ...p, terminal: t, words: wordsOf(t) };
    if (!pages) {
      pages = [];
      for (const row of terminals) if (row[roadside]) pages.push(row[roadside]);
    }
    const key = kerbKey(p.x, p.z);
    if (key === null) return p;
    for (const page of pages) if (typeof page[key] === 'string') return { ...p, words: page[key] };
    return p;
  });
}

/** 시도마다 [시도, 전, 지금] 과 합계 */
export function coverage(index) {
  const rows = index.p.map(([, ko, before, after]) => [ko, before, after]);
  return { rows, before: rows.reduce((n, r) => n + r[1], 0), after: rows.reduce((n, r) => n + r[2], 0) };
}
