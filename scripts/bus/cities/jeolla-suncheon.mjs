#!/usr/bin/env node
// 순천(과 OSM에 그려진 광양, 익산 노선): 시가 공개한 "정류장별 노선"에는 어느 정류장에 서는지만 있고 차례가 없다. 차례는 OSM에 있으면 그대로, 없으면 두 끝에서 가장 짧게 이어 풀었다(추정)
// 먼저: node scripts/bus/get.mjs 15125349 15180274 15129754; node scripts/bus/cities/jeolla-osm.mjs      --check: 푼 차례를 OSM과 견준다
import { hhmm, key, readRaw } from '../lib.mjs';
import { HEADS, NATIONAL, OSM, SRC, byGap, dist, headers, named, osmRoutes, region, save } from './jeolla-lib.mjs';

const here = region().filter(s => /순천|광양|여수|보성|곡성|구례/.test(s.city)), ars = new Map(here.filter(s => s.ars.length > 4).map(s => [s.ars, s])), byName = new Map();
for (const s of here) { const k = key(s.name); if (!byName.has(k)) byName.set(k, []); byName.get(k).push(s); }
/** 두 끝을 정해 두고 모두 지나는 짧은 길: 가까운 곳부터 끼워 넣고 두 변 바꾸기와 옮겨 끼우기로 줄인다 */
export function order(S, a, b) {
  const P = [a, b], rest = S.filter(s => s !== a && s !== b), D = (x, y) => { const d = dist(x, y); return d + (d > 3000 ? (d - 3000) * .5 : 0); };
  while (rest.length) {
    let best = [Infinity];
    rest.forEach((s, i) => { for (let j = 1; j < P.length; j++) { const w = D(P[j - 1], s) + D(s, P[j]) - D(P[j - 1], P[j]); if (w < best[0]) best = [w, i, j]; } });
    P.splice(best[2], 0, rest.splice(best[1], 1)[0]);
  }
  for (let go = true, n = 0; go && n < 60; n++) {
    go = false;
    for (let i = 1; i < P.length - 2; i++) for (let j = i + 1; j < P.length - 1; j++) if (D(P[i - 1], P[j]) + D(P[i], P[j + 1]) + 1 < D(P[i - 1], P[i]) + D(P[j], P[j + 1])) { P.splice(i, j - i + 1, ...P.slice(i, j + 1).reverse()); go = true; }
    for (let L = 1; L < 4; L++) for (let i = 1; i + L < P.length; i++) {
      const seg = P.slice(i, i + L), Q = [...P.slice(0, i), ...P.slice(i + L)], cut = D(P[i - 1], P[i]) + D(P[i + L - 1], P[i + L]) - D(P[i - 1], P[i + L]); let best = [cut - 1];
      for (let j = 1; j < Q.length; j++) if (j !== i) for (const f of [0, 1]) { const [x, y] = f ? [seg.at(-1), seg[0]] : [seg[0], seg.at(-1)], w = D(Q[j - 1], x) + D(y, Q[j]) - D(Q[j - 1], Q[j]); if (w < best[0]) best = [w, j, f]; }
      if (best[1]) { Q.splice(best[1], 0, ...(best[2] ? seg.reverse() : seg)); P.splice(0, P.length, ...Q); go = true; }
    }
  }
  return P;
}
/** OSM 관계 끝에 멀리 떨어진 정류장이 덧붙은 노선(68번)은 끊기지 않는 가장 긴 토막만 쓴다 */
const whole = r => { const P = [[]]; r.stops.forEach((s, i) => { if (i && dist(s, r.stops[i - 1]) > 11.5e3) P.push([]); P.at(-1).push(s); }); return P.length > 1 ? { ...r, stops: P.sort((a, b) => b.length - a.length)[0] } : r; };
const sets = new Map(), lost = new Set();
for (const r of readRaw('15125349')) {
  const k = [r['노선명'], r['노선 상_하행'], r['운행횟수']].join('/'); if (!sets.has(k)) sets.set(k, { no: r['노선명'], dir: r['노선 상_하행'], n: +r['운행횟수'] || 1, raw: [] });
  sets.get(k).raw.push(r);
}
const mid = L => ({ lat: L.map(s => s.lat).sort((a, b) => a - b)[L.length >> 1], lon: L.map(s => s.lon).sort((a, b) => a - b)[L.length >> 1] });
const H = headers(/^4670/), base = v => v.replace(/-\d+$/, ''), day = new Map(readRaw('15180274').map(r => [r['노선번호'], r]));
const osm = new Map(); for (const r of osmRoutes()) if (!r.network && /^\d/.test(r.ref) && r.ref !== '87') { if (!osm.has(r.ref)) osm.set(r.ref, []); osm.get(r.ref).push(r); }
const routes = [], seen = new Map(), at = new Map(), check = process.argv.includes('--check');
for (const q of sets.values()) {
  const S = [], open = []; for (const r of q.raw) { const s = ars.get(r['정류장검색ID']); if (s && (byName.get(key(r['정류장명'])) || []).includes(s)) S.push(s); else open.push(r['정류장명']); }
  if (S.length + open.length < 4) continue;
  const m = S.length ? mid(S) : here[0];
  for (const n of open) { const L = (byName.get(key(n)) || []).filter(s => !S.includes(s) && dist(s, m) < 35e3); if (L.length) { const near = s => Math.min(...S.map(t => dist(s, t)), 1e6); S.push(L.sort((a, b) => near(a) - near(b))[0]); } else lost.add(n); }
  q.S = [...new Set(S)];
}
for (const no of new Set([...sets.values()].map(q => q.no))) {
  const Q = [...sets.values()].filter(q => q.no === no && q.S?.length > 3); if (!Q.length) continue;
  const d = day.get(no), first = d && hhmm(d['기점첫차시간']), last = d && hhmm(d['기점막차시간']), days = n => ({ wd: [first, last, Math.max(1, Math.round(n * d['운행횟수(평일)']))], ...['토요일', '일요일'].reduce((o, k, i) => ({ ...o, [i ? 'sun' : 'sat']: +d[`운행횟수(${k})`] ? [first, last, Math.max(1, Math.round(n * d[`운행횟수(${k})`]))] : ['06:00', '06:00', 0] }), {}) });
  const O = osm.get(no); if (O && d) at.set(no, O);
  if (O && !check) { O.map(whole).forEach((r, i) => { const share = O.filter(p => p.from === r.from).length > 1 ? .5 : 1; routes.push({ id: no + '-' + (i + 1), no, kind: 'city', from: r.stops[0].name, to: r.stops.at(-1).name, stops: r.stops, ...(d ? days(share) : { wd: byGap('06:20', '20:30', 850 / Math.max(1, Math.max(...Q.map(q => q.n)) - 1)), est: ['hours'] }) }); }); continue; }
  const ends = H.filter(h => base(h.no) === no || h.no === no), all = { 상행: 0, 하행: 0, 순환: 0 }; for (const q of Q) all[q.dir] += q.n;
  // 차례가 없는 노선마다: 이 노선 번호의 기점과 종점 가운데 정류장 묶음에 둘 다 들어 있고 정류장 수가 가까운 것
  for (const q of Q) {
    const find = n => q.S.filter(s => key(s.name).replace(/종점|회관/g, '') === key(n).replace(/종점|회관/g, ''))[0], c = ends.map(h => [find(h.from), find(h.to), Math.abs(h.n - q.S.length)]).filter(c => c[0] && c[1]).sort((a, b) => a[2] - b[2] || dist(b[0], b[1]) - dist(a[0], a[1]));
    let a = c.find(c => c[0] !== c[1])?.[0], b = c.find(c => c[0] !== c[1])?.[1];
    if (!a) { let bd = -1; for (const x of q.S) for (const y of q.S) if (dist(x, y) > bd) { bd = dist(x, y); a = x; b = y; } const hub = c[0]?.[0]; if (hub && dist(hub, b) > dist(hub, a)) [a, b] = [hub, b]; else if (hub) [a, b] = [hub, a]; }
    if (q.dir === '하행' && !c.some(c => c[0] !== c[1])) [a, b] = [b, a];
    const stops = order(q.S, a, b), sig = no + stops.map(s => s.id).join(); if (check) { (at.get(no + '?') || at.set(no + '?', []).get(no + '?')).push(stops); }
    if (stops.some((s, i) => i && dist(s, stops[i - 1]) > 11.5e3)) { lost.add(no + '번 먼 정류장'); continue; }
    const share = d ? days(q.n / Math.max(all[q.dir], +d['운행횟수(평일)'] || 1)) : { wd: byGap('06:20', '20:30', 850 / Math.max(1, q.n - 1)) }, est = d ? ['stops'] : ['stops', 'hours'];
    if (seen.has(sig)) { const r = seen.get(sig); for (const k of ['wd', 'sat', 'sun']) if (r[k] && share[k]?.[2]) r[k] = [share[k][0], share[k][1], r[k][2] + share[k][2]]; continue; }
    const r = { id: `${no}-${routes.filter(r => r.no === no).length + 1}`, no, kind: 'city', from: stops[0].name, to: stops.at(-1).name, stops, ...share, est }; seen.set(sig, r); routes.push(r);
  }
}
if (check) {
  let good = 0, all = 0; for (const [no, O] of at) if (!no.endsWith('?')) for (const r of O) for (const S of at.get(no + '?') || []) { const N = r.stops.map(s => key(s.name)), I = S.map(s => N.indexOf(key(s.name))).filter(i => i >= 0); if (I.length < N.length * .7) continue; const up = I.filter((v, i) => i && v > I[i - 1]).length / (I.length - 1); if (up < .5) continue; good += up * (I.length - 1); all += I.length - 1; }
  console.log('OSM과 같은 방향으로 이어지는 짝', (good / all * 100).toFixed(1) + '%', all);
} else {
  save('suncheon', { city: '전남 순천시', sources: [SRC(15125349, '전라남도 순천시_정류장별 노선 정보', '2023-12-05', '노선마다 서는 정류장(차례는 없음)'), OSM, NATIONAL, SRC(15180274, '전남광주통합특별시 순천시_시내버스 노선별 운행시간표', '2026-12-22', '첫차, 막차, 평일과 주말 횟수'), HEADS], routes });
  console.log('OSM 차례', routes.filter(r => !r.est).length, '푼 것', routes.filter(r => r.est).length, '못 찾은 정류장', lost.size, [...lost].slice(0, 25).join(' '));
}
