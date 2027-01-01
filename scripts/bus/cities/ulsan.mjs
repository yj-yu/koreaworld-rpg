#!/usr/bin/env node
// 울산광역시: 노선별 정류장 차례가 파일로 없어, 시가 공개한 버스 위치 기록(2025-12-31 오전 7시부터 한 시간)에서 버스가 지난 지점 번호와 순번을 모아 차례를 되살린다.
// 첫차와 막차, 횟수는 그 한 시간에 지나간 버스 수로 추정한다. 양산시 파일에 출발 시각이 있는 울산 노선은 그것을 쓴다.
// 먼저: node scripts/bus/get.mjs 15157478 15052671 15160355
import { clean, hhmm, key, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, graphOf } from '../path.mjs';
import { clock, dist, noRepeat, source, turnOf } from './_gyeongnam.mjs';

const DEPOT = /기점|종점|차고지/, national = nationalStops().filter(s => /^(울산|경상남도 양산|부산|경상북도 경주)/.test(s.city));
const byId = new Map(national.filter(s => /^U[SL]B/.test(s.id)).map(s => [s.id.slice(3), s]));
const local = readRaw('15052671').map(r => ({ id: 'UL' + r['서비스아이디'], name: clean(r['정류장명']), lat: +r['위도'], lon: +r['경도'] })).filter(s => s.lat);
const R = new Map(), at = new Map();
for (const x of readRaw('15157478')) {
  const p = x['아이디(통과 지점)'], r = x['아이디(노선)'], n = +x['통과 지점 순번'], how = x['버스 위치 구분'];
  if (p === '0' || r === '0' || !n) continue;
  if (!R.has(r)) R.set(r, { at: new Map(), by: new Map() });
  const q = R.get(r); q.at.set(n, p); if (!q.by.has(n)) q.by.set(n, new Set()); q.by.get(n).add(x['아이디(OBE)']);
  // 1은 지점에 닿기 45 m쯤 앞, 2는 24 m쯤 지난 뒤에 적힌다
  if (how !== '3') { if (!at.has(p)) at.set(p, { 1: [], 2: [] }); at.get(p)[how].push([+x['좌표(Y)'], +x['좌표(X)']]); }
}
const mid = a => a.length ? [0, 1].map(k => a.map(v => v[k]).sort((x, y) => x - y)[a.length >> 1]) : null, found = new Map();
/** 지점 번호 → 정류장. 번호가 전국 목록에 없으면 버스가 앞뒤로 남긴 자리 사이에서 가장 가까운 정류장. 열 자리 번호는 교차로 */
function stopOf(p) {
  if (p.length !== 9) return null;
  if (byId.has(p)) return byId.get(p);
  if (found.has(p)) return found.get(p);
  const a = mid(at.get(p)?.[1] || []), b = mid(at.get(p)?.[2] || []), q = a && b ? { lat: (a[0] * 24 + b[0] * 45) / 69, lon: (a[1] * 24 + b[1] * 45) / 69 } : null;
  const s = q && [...local, ...national].map(s => [dist(s, q), s]).filter(v => v[0] < 40).sort((x, y) => x[0] - y[0])[0]?.[1] || null;
  found.set(p, s); return s;
}
const GU = { 192: '중구', 193: '남구', 194: '동구', 195: '북구', 196: '울주' };
/** 노선 번호 아홉 자리 = 구군 셋 + 노선 다섯 + 갈래 하나 */
function decode(r) {
  const gu = r.slice(0, 3), n = +r.slice(3, 8), way = r[8];
  if (gu === '388') return n === 2100 || n === 2300 ? { no: String(n), kind: 'express', way } : null; // 양산 노선은 양산 파일에
  if (n > 90000) { const m = n % 1000; return m < 100 ? { no: '순환' + m, kind: 'loop', way } : { no: String(m), kind: 'city', way }; }
  return n < 100 ? { no: GU[gu] + String(n).padStart(2, '0'), kind: gu === '196' ? 'rural' : 'village', way } : { no: String(n), kind: n >= 1000 ? 'express' : 'city', way };
}
const base = new Map(); for (const [r, q] of R) { const d = decode(r); if (!d) continue; const k = r.slice(0, 8); if (!base.has(k)) base.set(k, []); base.get(k).push({ id: r, ...d, ...q }); }
const T = new Map(); for (const r of readRaw('15160355')) { const no = clean(r['노선명']), t = hhmm(r['기점출발시간']); if (t && /^(1154|1214|2100|2300|414)$/.test(no)) T.set(no, [...T.get(no) || [], { n: +r['순번'], t }]); }
const routes = [], skipped = [];
let graph = null; const tail = (a, b) => (graph ||= graphOf(national.filter(s => s.city.startsWith('울산')))) && fill(graph, [a, b]).stops;
for (const V of base.values()) {
  V.sort((a, b) => b.at.size - a.at.size);
  const seen = new Set();
  for (const v of V) {
    const N = [...v.at.keys()].sort((a, b) => a - b), pts = N.map(n => ({ n, s: stopOf(v.at.get(n)) })).filter(p => p.s);
    // 같은 노선의 갈래는 새로 서는 곳이 셋에 하나가 넘을 때만 따로 둔다
    const fresh = pts.filter(p => !seen.has(p.s.id)).length; if (pts.length < 5 || seen.size && fresh < pts.length / 3) { if (!seen.size) skipped.push(v.no + '-' + v.way); continue; }
    pts.forEach(p => seen.add(p.s.id));
    let est = N[0] > 6 && !DEPOT.test(pts[0].s.name) && v === V[0]; const L = [];
    for (const [i, p] of pts.entries()) {
      const a = pts[i - 1];
      if (a && p.n - a.n > 1 && dist(a.s, p.s) > 700 && N.filter(n => n > a.n && n < p.n).length < p.n - a.n - 1) { est = true; L.push(...tail(a.s, p.s).slice(1, -1)); }
      L.push(p.s);
    }
    const S = noRepeat(L), turn = turnOf(S);
    // 한 시간 동안 한 지점을 지난 버스 수가 시간당 횟수. 기록이 가끔 빠져서 평균 대신 많은 쪽 1/4 자리의 값을 쓴다
    const flow = N.map(n => v.by.get(n).size).sort((a, b) => a - b)[Math.floor(N.length * .75)], small = v.kind === 'village' || v.kind === 'rural', [a, b] = small ? [380, 1290] : [330, 1350];
    const runs = Math.max(small ? 5 : 6, Math.round(flow * (b - a) / 60 * (flow < 1.2 ? .55 : .85)));
    const rows = T.get(v.no), day = k => { const by = new Map(); for (const r of rows) by.set(r.n, [...by.get(r.n) || [], r.t].sort()); const L = [...by.values()].filter(x => x[k]).map(x => x[k]).sort(); return L; };
    const time = rows ? { wd: day(0), sat: day(1).length > 3 ? day(1) : day(0), sun: day(2).length > 3 ? day(2) : day(1).length > 3 ? day(1) : day(0) } : { wd: [clock(a), clock(b), runs], sat: [clock(a), clock(b), Math.round(runs * .87)], sun: [clock(a), clock(b), Math.round(runs * .8)] };
    const e = [...est ? ['stops'] : [], ...rows ? [] : ['runs', 'hours']];
    routes.push({ id: v.id, no: v.no, kind: v.kind, from: S[0].name, to: S[turn || S.length - 1].name, ...(turn && { turn }), stops: S, ...time, ...(e.length && { est: e }) });
    if (rows) console.log(v.no, '평일 실제', time.wd.length, '추정식', runs);
  }
}
routes.sort((a, b) => a.id < b.id ? -1 : 1);
writeCity('gyeongnam', 'ulsan', {
  city: '울산광역시', routes,
  sources: [
    source(15157478, '울산광역시_버스정보시스템 실시간 버스위치 GPS데이터', '2025-12-31', '노선 번호, 버스가 지난 지점의 순번으로 되살린 정류장 순서, 시간당 버스 수'), source(15052671, '울산광역시_버스 정류소 위치 정보', '2026-12-07', '정류장 위치와 이름'),
    source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 번호와 위치'), source(15160355, '경상남도 양산시_시내버스 기종점 출발시간 정보', '2026-07-14', '양산을 지나는 노선의 출발 시각'),
  ],
});
console.log('번호로 못 찾아 자리로 맞춘 지점', [...found.values()].filter(Boolean).length + '/' + found.size, '건너뛴 갈래', skipped.join(', '));
