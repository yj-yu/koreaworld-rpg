// 출동 거점의 크기: 소방서, 119안전센터, 경찰서, 지구대마다 차 몇 대와 지금 근무하는 사람 몇 명이 있나.
// 원본 data/bases/strength/official.json(공공데이터포털에서 추린 것), 쓰는 곳 scripts/bake-bases.mjs와 scripts/bake-seoul-bases.mjs, 규칙은 data/bases/README.md "거점의 크기".
//
// strengthen(region, out) adds [cars, ambulances, people on duty, estimated] to every row of a baked bases file.
//   cars: fire engines (fire), patrol cars (police, box), 0 for hospitals. estimated: 1 cars + 2 ambulances + 4 people are estimates, not taken from a list
import fs from 'node:fs';
import path from 'node:path';

const J = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../data/bases/strength/official.json'), 'utf8'));
export const COLS = ['name', 'x', 'z', 'grade', 'cars', 'ambulances', 'people', 'estimated'];
export const SOURCE = `공공데이터포털 ${J.sources.map(s => s[0]).join(', ')} (이용허락범위 제한 없음)`;
const SIDO = { seoul: ['서울'], 'gyeonggi-south': ['경기', '경기남부', '경기북부', '인천'], 'gyeonggi-north': ['경기북부', '인천', '경기', '경기남부'], gangwon: ['강원'], chungcheong: ['충남', '충북', '대전', '세종'], jeolla: ['전남', '전북', '광주'],
  gyeongbuk: ['경북', '대구'], gyeongnam: ['경남', '창원', '부산', '울산'], jeju: ['제주'] };
const { round, max, min, hypot, floor } = Math;
const groupBy = (L, f) => { const m = new Map(); for (const q of L) { const k = f(q); if (m.has(k)) m.get(k).push(q); else m.set(k, [q]); } return m; };

// ---- 어림에 쓰는 비율 ----
const ALIAS = { 경남고성: '고성', 인천제물포: '인천중부' }, boxes = groupBy(J.box, b => b[0] + ' ' + b[1]), boxesOf = { get: p => boxes.get(p[0] + ' ' + (ALIAS[p[1]] || p[1])) || [] };
const known = J.police.filter(p => p[3] != null); // 112순찰차 대수를 아는 경찰서
// 순찰차 = a x 경찰관 정원 + b x 지구대와 파출소 수 (최소제곱)
const fit = (() => {
  let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0; for (const p of known) { const [,, x, z] = p, y = boxesOf.get(p).length; xx += x * x; xy += x * y; yy += y * y; xz += x * z; yz += y * z; }
  const d = xx * yy - xy * xy, a = (xz * yy - yz * xy) / d, b = (yz * xx - xz * xy) / d, m = known.reduce((s, p) => s + p[3], 0) / known.length;
  return { a, b, n: known.length, r2: 1 - known.reduce((s, p) => s + (p[3] - a * p[2] - b * boxesOf.get(p).length) ** 2, 0) / known.reduce((s, p) => s + (p[3] - m) ** 2, 0) };
})();
const drill = J.police.filter(p => p[4] != null), perHead = drill.reduce((s, p) => s + p[2] * p[4], 0) / drill.reduce((s, p) => s + p[2] ** 2, 0); // 경찰서 정원 한 명당 교통순찰차
export { fit };
const JIGU = 1.6;                  // 지구대는 파출소보다 이만큼 크다고 친다(추정)
/** 여러 곳에 n대를 무게대로 나눈다. 저마다 적어도 한 대 */
function share(n, weights) {
  const W = weights.reduce((s, w) => s + w, 0), out = weights.map(w => max(1, floor(n * w / W))); let rest = n - out.reduce((s, v) => s + v, 0);
  const order = weights.map((w, i) => [n * w / W - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]); for (let k = 0; rest > 0; k++, rest--) out[order[k % order.length][1]]++;
  return out;
}
// 119지역대와 안전센터의 펌프차: 소방서 대수를 알면 나누고, 모르면 그 시도의 곳마다 평균(2019)으로 어림한다. 지역대는 한 대, 남는 것은 큰 안전센터부터
function engines(units, rate) {
  const by = groupBy(units, u => u.sido + ' ' + u.st);
  for (const [k, L] of by) {
    const centres = L.filter(u => !u.sub).sort((a, b) => b.amb - a.amb || a.i - b.i), real = J.pumps[k], total = real ?? round(rate(L[0].sido) * (centres.length + L.length) / 2);
    for (const u of L) { const n = u.sub ? null : J.pumpsAt[`${u.sido} ${u.st} ${u.name}`]; u.carsReal = n != null; u.cars = u.carsReal ? max(1, n - L.filter(q => q.sub && q.name === u.name).length) : 1; /* 표의 대수에는 딸린 지역대의 차가 들어 있다 */ }
    if (centres.every(u => u.carsReal)) continue;
    for (let rest = total - L.length, n = 0; rest > 0 && n < centres.length * 3; n++) { const u = centres[n % centres.length]; if (u.cars < 4) { u.cars++; rest--; } }
  }
}

const short = n => n.replace(/\s/g, '').replace(/(119안전센터|119지역대|안전센터|지역대|소방서|경찰서)$/, '');
/** 목록의 이름과 자리를 잇는다. 같은 이름이 여럿이면 이름이 하나뿐인 이웃들에 가까운 쪽 */
function pair(rows, units, same, group) {
  const cand = rows.map(r => units.filter(u => same(r, u))), spots = new Map();
  rows.forEach((r, i) => { if (cand[i].length === 1 && rows.filter((q, k) => cand[k].includes(cand[i][0])).length === 1) { const k = group(cand[i][0]); (spots.get(k) || spots.set(k, []).get(k)).push(r); } });
  const all = []; rows.forEach((r, i) => { for (const u of cand[i]) { const P = spots.get(group(u)); all.push([P ? min(...P.filter(q => q !== r || P.length === 1).map(q => hypot(q[1] - r[1], q[2] - r[2]))) : 4e4, r, u]); } });
  const got = new Map(), used = new Set(); for (const [d, r, u] of all.sort((a, b) => a[0] - b[0])) if (!got.has(r) && !used.has(u) && d < 9e4) { got.set(r, u); used.add(u); }
  return got;
}

export function strengthen(region, out) {
  const S = SIDO[region], stats = {}, end = (r, cars, amb, people, est) => { r.length = 4; r[3] ||= 0; r.push(cars, amb, people, est); };
  { // 불과 구급
    const units = J.fire.map(([sido, st, name, sub, amb], i) => ({ sido, st, name: name || '', sub, amb, i })).filter(u => S.includes(u.sido)), places = groupBy(units, u => u.sido);
    const national = { 전남: '전남', 창원: '경남', 경기북부: '경기' }, sum = s => units.length && J.fire.filter(u => (national[u[0]] || u[0]) === s).reduce((n, u) => n + (u[3] ? .5 : 1), 0);
    const rate = s => { const k = national[s] || s; return places.size && J.pumpsBySido[k] / sum(k) || 1; };
    engines(units, rate);
    const rows = out.fire, isHQ = r => /소방서$/.test(r[0]), got = pair(rows.filter(r => !isHQ(r)), units, (r, u) => /지역대$/.test(r[0]) ? u.sub && short(u.sub) === short(r[0]) : !u.sub && u.name === short(r[0]), u => u.sido + u.st);
    // 소방서 건물에는 안전센터가 함께 있다: 자리를 찾지 못한 안전센터 가운데 가장 큰 곳, 충남처럼 구급대가 따로 있으면 그것도
    const stations = [...groupBy(units, u => u.sido + ' ' + u.st)].map(([k, L]) => ({ k, L, name: L[0].st })), used = new Set(got.values());
    const near = new Map([...got].map(([r, u]) => [u, r])), hq = rows.filter(isHQ);
    const at = new Map(); const all = [];
    for (const r of hq) for (const s of stations) if (s.name === r[0] || s.name.endsWith(r[0]) || r[0].endsWith(s.name)) { const D = s.L.filter(u => near.has(u)).map(u => hypot(near.get(u)[1] - r[1], near.get(u)[2] - r[2])).sort((a, b) => a - b); all.push([(D[0] ?? 3e4) + (s.name === r[0] ? 0 : 8e3), r, s]); }
    for (const [, r, s] of all.sort((a, b) => a[0] - b[0])) if (!at.has(r) && ![...at.values()].includes(s)) at.set(r, s);
    let miss = 0, real = 0;
    for (const r of rows) {
      const s = isHQ(r) ? at.get(r) : null, squad = s?.L.filter(u => !u.sub && /구조/.test(u.name) && !used.has(u)) || [], home = s?.L.filter(u => !u.sub && !/구조/.test(u.name) && !used.has(u)).sort((a, b) => b.cars - a.cars || b.amb - a.amb)[0], U = isHQ(r) ? [home, ...squad].filter(Boolean) : got.has(r) ? [got.get(r)] : [];
      if (!U.length) { miss++; const sub = /지역대$/.test(r[0]); end(r, 1, sub ? 0 : 1, sub ? 3 : 8, sub ? 5 : 7); continue; } // 목록에서 못 찾았다: 종류로만
      real++; for (const u of U) used.add(u);
      const cars = home || !s ? U[0].cars : 1, amb = U.reduce((n, u) => n + u.amb, 0), p = U[0], staff = J.peopleAt[`${p.sido} ${p.st} ${p.sub || p.name}`];
      // 세 조가 돌아가며 근무한다. 인원을 모르면 펌프차 한 대에 다섯(지역대 셋), 구급차 한 대에 셋(창녕, 밀양소방서 안전센터의 실제 구성에서 어림)
      end(r, cars, amb, staff ? round(staff / 3) : cars * (p.sub ? 3 : 5) + amb * 3, (p.carsReal ? 0 : 1) + (staff ? 0 : 4));
    }
    stats.fire = [real, miss];
  }
  { // 경찰
    const S2 = new Set(S), list = J.police.filter(p => S2.has(p[0])).map(p => ({ sido: p[0], name: p[1], staff: p[2], cars: p[3], traffic: p[4], L: boxesOf.get(p) }));
    const units = []; for (const s of list) if (s.L.length) { const L = s.L, n = s.cars ?? round(fit.a * s.staff + fit.b * L.length), W = share(max(n, L.length), L.map(b => /지구대$/.test(b[2]) ? JIGU : 1)); L.forEach((b, i) => units.push({ st: s, name: b[2], cars: min(6, W[i]) })); }
    const plain = n => n.replace(/\s/g, ''), pol = pair(out.police, list, (r, u) => { const a = short(r[0]); return a === (ALIAS[u.name] || u.name) || u.name === u.sido + a || a === u.sido + u.name || a.endsWith(u.name) && a.length > u.name.length && u.name.length > 1; }, u => u.name);
    let miss = 0;
    for (const r of out.police) { const s = pol.get(r); if (!s) { miss++; end(r, 2, 0, 6, 5); continue; } const n = s.traffic ?? max(1, round(perHead * s.staff)); end(r, n, 0, n * 2 + 2, (s.traffic == null ? 1 : 0) + 4); }
    stats.police = [out.police.length - miss, miss]; miss = 0;
    const where = new Map([...pol].map(([r, s]) => [s, r])), got = pair(out.box, units, (r, u) => plain(r[0]) === u.name, u => u.st.name);
    { // 이름이 같은 곳은 그 경찰서에 가까운 쪽
      const L = []; for (const r of out.box) for (const u of units) if (plain(r[0]) === u.name) { const p = where.get(u.st); L.push([p ? hypot(p[1] - r[1], p[2] - r[2]) : 5e4, r, u]); }
      got.clear(); const used = new Set(); for (const [d, r, u] of L.sort((a, b) => a[0] - b[0])) if (!got.has(r) && !used.has(u) && d < 8e4) { got.set(r, u); used.add(u); }
    }
    for (const r of out.box) { const u = got.get(r), big = /지구대$/.test(r[0]); if (!u) miss++; const n = u ? u.cars : big ? 3 : 2; end(r, n, 0, n * 2 + 2, 5); } // 네 조가 돌아가며 근무하는 한 조: 순찰차마다 둘, 소내근무 둘(추정)
    stats.box = [out.box.length - miss, miss];
  }
  // 응급실 병원의 구급차 (이송용 특수구급차): 공개된 병원별 대수가 없어 등급으로 어림한다
  for (const r of out.hospital) { const n = r[3] === 1 ? 3 : r[3] === 2 ? 2 : 1; end(r, 0, n, n * 3, 7); }
  out.cols = COLS; out.license += ', ' + SOURCE;
  return stats;
}
