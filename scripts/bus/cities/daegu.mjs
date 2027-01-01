#!/usr/bin/env node
// 대구광역시: 정류장마다 적힌 노선별 첫차, 막차, 횟수에서 정류장 차례를 푼다 (data/bus/README.md)
// 막차 한 대가 지나간 시각이 1~2분씩 늘어나므로, 시각의 차이와 정류장 사이 거리가 함께 맞는 차례가 실제 운행 차례다.
// 먼저: node scripts/bus/get.mjs 15060936 15050946 15156114
// Daegu publishes first and last bus per stop and route. The order that fits both the times and the distances is the running order.
import { key, nationalStops, readRaw, writeCity } from '../lib.mjs';

const DAY = { 평일: 'wd', 공통: 'all', 휴일: 'sun', '토요일(감차)': 'sat', '토요일(1,3,5주)': 'sat2' };
const mins = t => { const [h, m] = t.split(':').map(Number); return (h < 4 ? h + 24 : h) * 60 + m; };
const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const dist = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 90.2e3);
const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];

const box = s => s.lat > 35.55 && s.lat < 36.45 && s.lon > 128.2 && s.lon < 129;
const byId = new Map(nationalStops().map(s => [s.id, s])), byName = new Map();
const add = s => { const k = key(s.name); if (!byName.has(k)) byName.set(k, []); if (!byName.get(k).some(o => dist(o, s) < 8)) byName.get(k).push(s); };
readRaw('15050946').forEach((r, i) => add({ id: 'DG' + i, name: r['정류소명'], lat: +r['위도'], lon: +r['경도'], routes: r['경유노선'].split('+') }));
nationalStops().filter(box).forEach(add);

const G = new Map();
for (const r of readRaw('15060936')) {
  const k = r['노선'] + '|' + r['진행방향'], d = DAY[r['시간표유형']]; if (!G.has(k)) G.set(k, new Map());
  const M = G.get(k), s = M.get(r['정류소ID']) || { id: r['정류소ID'], name: r['정류소'], t: {} };
  s.t[d] = [mins(r['첫차']), mins(r['막차']), +r['운행횟수']]; M.set(s.id, s);
}
const info = new Map(); for (const r of readRaw('15156114')) { if (!info.has(r['노선번호'])) info.set(r['노선번호'], []); info.get(r['노선번호']).push(r); }

/** a 다음이 b일 때의 어색함. 거리와, 요일마다 첫차와 막차가 달리는 시간만큼 늘었는지를 본다 */
const cost = (a, b) => {
  const D = dist(a, b), dt = D * 1.3 / 330; let e = 0, n = 0;
  for (const k in a.t) if (b.t[k]) for (let i = 0; i < 2; i++) { e += Math.min(6, Math.abs(b.t[k][i] - a.t[k][i] - dt)); n++; }
  return D / 300 + 2 * (n ? e / n : 6);
};
/** 한 바퀴로 가장 자연스러운 차례(막차 순서에서 시작해 토막을 옮겨 본다) */
function solve(S) {
  const n = S.length, C = S.map(a => S.map(b => cost(a, b))), d = Object.keys(S[0].t)[0], T = s => (s.t[d] || Object.values(s.t)[0])[1];
  let o = S.map((_, i) => i).sort((a, b) => T(S[a]) - T(S[b]));
  for (let go = n > 3; go;) {
    go = false;
    for (let L = 1; L <= Math.min(40, n - 2); L++) for (let i = 0; i < n; i++) {
      const q = k => o[(i + k + n) % n], a = q(-1), b = q(0), c = q(L - 1), e = q(L), cut = C[a][b] + C[c][e] - C[a][e]; let best = 1e-6, at = -1;
      for (let k = L; k < n - 1; k++) { const g = cut - C[q(k)][b] - C[c][q(k + 1)] + C[q(k)][q(k + 1)]; if (g > best) { best = g; at = k; } }
      if (at < 0) continue;
      const R = Array.from({ length: n }, (_, k) => q(k)); o = [...R.slice(L, at + 1), ...R.slice(0, L), ...R.slice(at + 1)]; go = true;
    }
  }
  return o.map(i => S[i]);
}
/** 바퀴를 끊을 자리를 정해 노선으로: 이어지면 순환(기점에서 끊고 기점으로 끝난다), 아니면 가장 어색한 자리에서 끊는다 */
function open(o, ends, oneWay) {
  const n = o.length, w = o.map((s, i) => cost(o[(i + n - 1) % n], s)), gap = o.map((s, i) => dist(o[(i + n - 1) % n], s)), i = w.indexOf(Math.max(...w)), rot = k => [...o.slice(k), ...o.slice(0, k)];
  if (oneWay && gap[i] < 2500) { const k = o.findIndex(s => ends.has(s.id)); const L = rot(k < 0 ? i : k); return { L: [...L, L[0]], loop: true }; }
  return { L: rot(i), loop: false };
}

const routes = [], stat = { edge: 0, ok: 0, lost: new Set() };
for (const [k, M] of G) {
  const [no, dir] = k.split('|'), S = [...M.values()], days = [...new Set(S.flatMap(s => Object.keys(s.t)))], cnt = s => Math.max(...Object.values(s.t).map(t => t[2]));
  // 자리: 번호, 없으면 같은 이름 가운데 앞뒤 정류장에서 가까운 곳
  const T = s => Object.values(s.t)[0][1], O = [...S].sort((a, b) => T(a) - T(b)), taken = new Set();
  for (const s of S) { const p = byId.get('DGB' + s.id); if (p) Object.assign(s, { lat: p.lat, lon: p.lon, sid: p.id }); }
  O.forEach((s, i) => {
    if (s.sid) return;
    let C = (byName.get(key(s.name)) || []).filter(c => !taken.has(c)); const R = C.filter(c => c.routes?.includes(no)); if (R.length) C = R;
    const near = O.map((o, j) => [o, Math.abs(i - j)]).filter(([o]) => o.lat).sort((a, b) => a[1] - b[1]).slice(0, 3).map(v => v[0]);
    const f = c => near.reduce((m, o) => m + dist(o, c), 0) / (near.length || 1), b = C.sort((a, b) => f(a) - f(b))[0];
    if (!b || near.length && f(b) > 12e3) { stat.lost.add(s.name); return; }
    taken.add(b); Object.assign(s, { lat: b.lat, lon: b.lon, sid: b.id.startsWith('DG') && !b.id.startsWith('DGB') ? 'DGB' + s.id : b.id });
  });
  const P = S.filter(s => s.sid); if (P.length < 2) continue;
  const top = pct(P.map(cnt), .9), trunk = P.filter(s => cnt(s) >= top * .5), rest = P.filter(s => cnt(s) < top * .5);
  // 일부 회차만 가는 곳: 막차 시각이 이어지는 토막으로 나누고, 가까이 이어지고 횟수가 비슷한 토막끼리 묶어 갈래 하나로 본다
  const F = []; for (const s of rest.sort((a, b) => T(a) - T(b))) {
    const f = F.find(f => { const a = f.at(-1), g = T(s) - T(a); return g <= 8 && dist(a, s) < 2500 && Math.max(cnt(a), cnt(s)) <= Math.min(cnt(a), cnt(s)) * 1.3 + 1; });
    if (f) f.push(s); else F.push([s]);
  }
  const V = []; for (const f of F) {
    const v = V.find(v => v.some(g => (Math.min(dist(g.at(-1), f[0]), dist(f.at(-1), g[0])) < 1500) && Math.max(cnt(g[0]), cnt(f[0])) <= Math.min(cnt(g[0]), cnt(f[0])) * 1.6 + 1));
    if (v) v.push(f); else V.push([f]);
  }
  const I = info.get(no) || [], ends = new Set(I.flatMap(r => [r['기점정류소ID'], r['종점정류소ID']])), oneWay = ![...G.keys()].includes(no + '|' + (dir === '정방향' ? '역방향' : '정방향'));
  const used = V.map(v => Math.max(...v.flat().map(cnt))), made = [];
  const put = (list, runsOf, tag, est, own) => {
    const { L, loop } = open(solve(list), ends, oneWay), stops = L.map(s => ({ id: s.sid, name: s.name, lat: s.lat, lon: s.lon })).filter((s, i, a) => !i || s.id !== a[i - 1].id);
    if (stops.length < 2) return;
    let ok = 0; L.forEach((s, i) => { if (i && cost(L[i - 1], s) < 9) ok++; });
    if (!est) { stat.edge += L.length - 1; stat.ok += ok; if (ok < (L.length - 1) * .85) est = ['stops']; }
    const out = {};
    for (const d of days) {
      // 갈래는 갈래에만 있는 정류장의 시각에서 거기까지 가는 시간을 빼서 떠나는 시각을 낸다
      let j = L.findIndex((s, i) => s.t[d] && (own ? own.has(s) : i >= (loop && L.length > 2 ? 1 : 0))); const n = runsOf(d); if (j < 0 || n <= 0) continue;
      let go = 0; if (own) for (let i = 1; i <= j; i++) go += dist(L[i - 1], L[i]) * 1.3 / 330;
      const [f, l] = L[j].t[d].slice(0, 2).map(m => Math.max(300, Math.round(m - go))); out[d] = [hm(Math.min(f, l)), hm(Math.max(f, l)), n];
    }
    const none = ['06:00', '06:00', 0], r = out.all ? { wd: out.all } : { wd: out.wd || none, sat: out.sat || out.sat2 || out.sun || none, sun: out.sun || none };
    if (!Object.values(r).some(d => d[2] > 0)) return;
    const kind = /^(급행|직행)/.test(no) ? 'express' : /^순환/.test(no) ? 'loop' : /^(군위|달성)/.test(no) ? 'rural' : 'city';
    made.push({ id: no + (dir === '정방향' ? 'a' : 'b') + tag, no, kind, from: L[0].name, to: L.at(-1).name, stops, ...r, ...(est && { est }) });
  };
  const share = V.map(v => Object.fromEntries(days.map(d => [d, Math.max(0, ...v.flat().map(s => s.t[d]?.[2] || 0))])));
  if (trunk.length > 1) put(trunk, d => { const n = pct(trunk.map(s => s.t[d]?.[2] || 0), .5), m = share.reduce((a, s) => a + s[d], 0); return V.length ? Math.max(m >= n * .9 ? 0 : 1, n - m) * (n > 0) : n; }, '', null);
  V.forEach((v, i) => { const one = v.flat(); if (one.length > 1) put([...trunk, ...one], d => share[i][d], '-' + (i + 1), ['stops', 'hours'], new Set(one)); });
  routes.push(...made);
}
writeCity('gyeongbuk', 'daegu', {
  city: '대구광역시',
  sources: [
    { name: '대구광역시_시내버스 정류소별_노선별_평균배차간격', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15060936/fileData.do', date: '2026-11-12', for: '정류장별 첫차, 막차, 횟수. 이 시각과 거리로 정류장 차례를 풂' },
    { name: '대구광역시_시내버스 정류소 위치정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15050946/fileData.do', date: '2026-09-02', for: '전국 파일에 없는 정류장의 자리' },
    { name: '대구광역시_시내버스 노선정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15156114/fileData.do', date: '2025-12-02', for: '기점과 종점' },
  ],
  routes,
});
console.log(`이웃한 정류장 ${stat.edge}쌍 가운데 시각과 거리가 맞는 것 ${(100 * stat.ok / stat.edge).toFixed(1)} %`);
if (stat.lost.size) console.log('자리를 모르는 정류장', stat.lost.size, [...stat.lost].slice(0, 20).join(', '));
