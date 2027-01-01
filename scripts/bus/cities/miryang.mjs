#!/usr/bin/env node
// 경남 밀양시: 관광지 가까운 정류장 파일(2022년)에 노선마다 적힌 전체 노선을 정류장 차례로 쓴다. 첫차와 막차도 그 파일, 하루 횟수는 시의 배차 현황(2020년).
// 정류장 자리는 그 파일에 있으면 번호로, 없으면 이름으로 맞춘다.
// 먼저: node scripts/bus/get.mjs 15111088 15071999
import { clean, hhmm, key, minutes, readRaw, writeCity } from '../lib.mjs';
import { clock, dist, matchNames, noRepeat, report, source } from './_gyeongnam.mjs';

const P = new Map(), at = new Map(), lost = new Map(), cut = v => /^\[(\d+)\](.*)$/.exec(clean(v)) || [0, '', clean(v)];
for (const r of readRaw('15111088')) {
  const [, id, name] = cut(r['버스정류장명']), lat = +r['버스정류장 좌표정보(위도)'], lon = +r['버스정류장 좌표정보(경도)']; if (id && lat > 35 && lon > 128) at.set(id, { id: 'MY' + id, name, lat, lon });
  const no = clean(r['버스노선번호']).replace(/\.$/, ''); if (!P.has(no)) P.set(no, { path: r['전체노선'].split(/-(?=\[)/).map(cut), when: clean(r['배차정보']) });
}
const G = new Map();
for (const r of readRaw('15071999')) {
  const name = clean(r['노선번호']); if (!G.has(name)) G.set(name, { n: 0, t: [], hol: /공휴일/.test(r['출발시각']) });
  const g = G.get(name), t = hhmm(/\d+:\d+/.exec(r['출발시각'])?.[0]); g.n += +clean(r['운행횟수(1일)']).replace(/"/g, '') || 0; if (t) g.t.push(minutes(t));
}
const box = s => s.lat > 35.3 && s.lat < 35.68 && s.lon > 128.55 && s.lon < 129.05, routes = [], none = [];
for (const [name, p] of P) {
  // 이름으로 먼저 다 맞추고, 번호로 자리를 아는 정류장은 그 자리로 바꾼다
  const known = p.path.map(([, id]) => at.get(id)), rest = p.path.filter((_, i) => !known[i]).map(v => v[2]), hit = new Map(matchNames(p.path.map(v => v[2]), lost, { only: box }).map(s => [key(s.name), s]));
  const L = noRepeat(p.path.map((v, i) => known[i] || (rest.includes(v[2]) && hit.get(key(v[2])))).filter(Boolean)), g = G.get(name), T = [...p.when.matchAll(/\d+:\d+/g)].map(m => minutes(hhmm(m[0]))); if (!T.length && g) T.push(...g.t);
  if (L.length < 5 || !T.length) { none.push(name); continue; }
  const est = [], n = g?.n || (est.push('runs'), T.length > 1 ? 4 : 1), a = Math.min(...T); let b = Math.max(...T); if (n > 1 && a === b) { b = Math.min(1230, a + (n - 1) * 150); est.push('hours'); }
  let turn = 0; if (dist(L[0], L.at(-1)) < 1500) for (let i = 1; i < L.length - 1; i++) if (dist(L[0], L[i]) > dist(L[0], L[turn])) turn = i;
  const w = [clock(a), clock(b), n], hol = /공휴일/.test(p.when) || g?.hol;
  routes.push({ id: name, no: name.replace(/번$/, ''), kind: /^\d.*번$/.test(name) ? 'city' : 'rural', from: L[0].name, to: L[turn || L.length - 1].name, ...(turn && { turn }), stops: L, ...(hol ? { sat: [w[0], w[1], 0], sun: w } : { wd: w }), ...(est.length && { est }) });
}
writeCity('gyeongnam', 'miryang', { city: '경남 밀양시', routes, sources: [source(15111088, '경상남도 밀양시_관광지인근 버스정류장정보', '2022-09-08', '정류장 순서, 첫차와 막차, 정류장 위치 일부'), source(15071999, '경상남도 밀양시_시내버스노선별 배차 현황', '2020-10-27', '하루 횟수'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '나머지 정류장 위치(이름으로 맞춤)')] });
report(lost); console.log('넣지 않은 노선', none.join(', '));
