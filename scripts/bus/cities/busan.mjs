#!/usr/bin/env node
// 부산광역시 시내버스: 노선별 승하차 파일(2023년 7월)의 정류장 순서. 정류장 자리가 없어 이름으로 맞춘다.
// 첫차, 막차, 배차는 영도구와 기장군 파일에 있으면 그것을 쓰고, 없으면 출발지 쪽 30분 단위 승차 기록과 승객 수로 추정한다.
// 먼저: node scripts/bus/get.mjs 15123610 15053334 15053837
import { clean, hhmm, minutes, readRaw, writeCity } from '../lib.mjs';
import { clock, matchNames, report, source, turnOf } from './_gyeongnam.mjs';

const R = new Map(), lost = new Map(), n0 = v => +String(v || 0).replace(/,/g, '') || 0;
for (const r of readRaw('15123610')) { if (!R.has(r['노선번호'])) R.set(r['노선번호'], []); R.get(r['노선번호']).push(r); }
const SLOT = Object.keys(R.values().next().value[0]).filter(k => /승차건수/.test(k)).map(k => { const m = /^(오전|오후)(\d+)시(\d+)분/.exec(k), h = +m[2] % 12 + (m[1] === '오후' ? 12 : 0); return [k, (h < 4 ? h + 24 : h) * 60 + +m[3]]; });
// 공식 배차
const real = new Map(), late = new Map(), T = v => { const t = hhmm(clean(v)); return t && minutes(t); }, day = v => v < 180 ? v + 1440 : v;
for (const r of readRaw('15053837')) {
  const o = Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim(), clean(v)])), a = T(o['첫차']), b = day(T(o['막차']));
  real.set(o['노선번호'], [a, b, Math.round((b - a) / +o['배차간격(분)']) + 1, o]);
  if (o['심야첫차']) { const x = T(o['심야첫차']), y = T(o['심야막차']); late.set(o['노선번호'], [x, y, Math.max(1, Math.round((y - x) / (+o['심야배차간격(분)'] || 30)) + 1)]); }
}
for (const r of readRaw('15053334')) { // 두 회사가 같이 다니는 190번은 횟수가 회사마다 같은 합계로 적혀 있다
  const no = clean(r['버스노선']).replace('ㅡ', '-'), a = T(r['운행시간_첫차']), b = day(T(r['운행시간_막차'])); real.set(no, [a, b, +r['운행횟수'], { 기점: r['운행구간_기점'], 종점: r['운행구간_종점'] }]);
}
const list = [];
for (const [name, L] of R) {
  const night = /심야/.test(name), no = name.replace(/\((급행|통합|공항|산성|용원|[AB])\)/, ''), total = L.reduce((a, r) => a + n0(r['승차합계']), 0);
  L.sort((a, b) => +a['정류장순서'] - +b['정류장순서']);
  const head = L.slice(0, Math.ceil(L.length / 6)), on = SLOT.filter(([k]) => head.reduce((a, r) => a + n0(r[k]), 0) > 0).map(v => v[1]);
  list.push({ name, no, night, L, total, on, known: night ? late.get(no.replace('(심야)', '')) : real.get(no) });
}
// 횟수를 모르는 노선: 아는 노선들에서 하루 승객 수와 정류장 수로 맞춘 식
const fit = list.filter(q => !q.night && q.known && q.total > 100).map(q => [1, Math.log(q.total), Math.log(q.L.length), Math.log(q.known[2])]);
const A = [0, 1, 2].map(i => [0, 1, 2].map(j => fit.reduce((s, f) => s + f[i] * f[j], 0))), B = [0, 1, 2].map(i => fit.reduce((s, f) => s + f[i] * f[3], 0));
for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const m = A[k][i] / A[i][i]; for (let j = 0; j < 3; j++) A[k][j] -= m * A[i][j]; B[k] -= m * B[i]; }
const W = B.map((v, i) => v / A[i][i]), guess = q => Math.max(4, Math.min(180, Math.round(Math.exp(W[0] + W[1] * Math.log(Math.max(20, q.total)) + W[2] * Math.log(q.L.length)))));
const err = fit.map(f => Math.abs(Math.exp(W[0] + W[1] * f[1] + W[2] * f[2] - f[3]) - 1)).sort((a, b) => a - b); console.log('횟수 추정식', W.map(v => v.toFixed(2)).join(' '), '아는 노선', fit.length, '오차 가운뎃값', err[err.length >> 1].toFixed(2));
const routes = [], none = [];
for (const q of list) {
  if (!q.total && !q.known) { none.push(q.name); continue; }
  const S = matchNames(q.L.map(r => r['정류장명']), lost); if (S.length < 5) { none.push(q.name); continue; }
  const turn = turnOf(S), est = []; let a, b, n;
  if (q.known) [a, b, n] = q.known;
  else {
    a = (q.on[0] ?? 330) + 10; b = (q.on.at(-1) ?? 1320) + 10; if (q.night) { const L = q.on.filter(m => m >= 1260); a = (L[0] ?? 1350) + 10; b = (L.at(-1) ?? 1350) + 10; if (a === b) b += 70; /* 05:30 한 건처럼 잘못 찍힌 카드는 뺀다. 한 시간대뿐이면 35분 간격 세 번(추정) */ } else { a = Math.max(270, Math.min(a, 420)); b = Math.max(a + 600, Math.min(b, 1370)); }
    n = q.night ? 3 : /아침/.test(q.name) ? 2 : guess(q); if (/아침/.test(q.name)) { a = 390; b = 420; } est.push('runs', 'hours');
  }
  const cut = f => q.night || n < 8 ? n : Math.max(1, Math.round(n * f)), t = [clock(a), clock(b)];
  routes.push({
    id: q.name.replace(/[()]/g, '-').replace(/-$/, ''), no: q.no, kind: q.night ? 'night' : /급행/.test(q.name) ? 'express' : /공항/.test(q.name) ? 'airport' : 'city', from: S[0].name, to: S[turn || S.length - 1].name, ...(turn && { turn }), stops: S,
    wd: [...t, n], sat: [...t, cut(.85)], sun: [...t, cut(.78)], est: [...new Set([...est, 'runs'])],
  });
}
writeCity('gyeongnam', 'busan', {
  city: '부산광역시', routes,
  sources: [
    source(15123610, '부산광역시_버스노선별 승하차 정보', '2023-07-31', '정류장 순서, 첫차와 막차 추정에 쓴 30분 단위 승차 수'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치(이름으로 맞춤)'),
    source(15053837, '부산광역시 기장군_시내버스 운행 현황', '2026-11-12', '기장군을 지나는 노선의 첫차, 막차, 배차'), source(15053334, '부산광역시 영도구_시내버스 노선현황', '2025-12-04', '영도구를 지나는 노선의 첫차, 막차, 횟수'),
  ],
});
report(lost); console.log('넣지 않은 노선', none.join(', ')); console.log('공식 배차는 있으나 정류장 순서가 없는 노선', [...real.keys()].filter(k => !list.some(q => q.no === k)).join(', '));
