#!/usr/bin/env node
// 경남 양산시: 시가 공개한 노선별 정차 정류장, 시내버스와 마을버스 출발 시각 전체
// 먼저: node scripts/bus/get.mjs 15160339 15156436 15160355 15171622
import { clean, hhmm, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, locate, report, resolve, routeNo, source, times, turnOf } from './_gyeongnam.mjs';

const at = new Map(readRaw('15156436').map(r => [r['정류장아이디'], { id: 'YS' + r['정류장아이디'], name: r['정류장명'], lat: +r['위도'], lon: +r['경도'], pass: r['교차로여부'] === '1' }]));
const P = new Map(), lost = new Map();
for (const r of readRaw('15160339')) {
  const id = String(+r['노선아이디']); if (!P.has(id)) P.set(id, { id, no: routeNo(r['노선명']), L: [] });
  P.get(id).L.push({ n: +r['순번'], s: at.get(r['정류장아이디']) || { name: r['정류장명'] } });
}
const text = v => clean(v).replace(/&#40;/g, '(').replace(/&#41;/g, ')').replace(/ ?발+$/, '').replace(/\(참조\)/, '');
const T = new Map(), put = (id, r, day) => { const t = hhmm(String(r['기점출발시간']).replace(/[="]/g, '')); if (!t || t === '00:00') return; if (!T.has(id)) T.set(id, { from: text(r['기점정류장']), to: text(r['회차지정류장']), no: routeNo(r['노선명']), rows: [] }); T.get(id).rows.push({ t, n: +r['순번'], day }); };
for (const r of readRaw('15171622')) put(String(+r['노선아이디']), r, r['요일구분']);
const dayed = new Set(T.keys()); // 요일이 적힌 마을버스 표가 있으면 그것만 쓴다
for (const r of readRaw('15160355')) { const id = String(+r['노선아이디'].replace(/'/g, '')); if (!dayed.has(id)) put(id, r, ''); }
/** 시내버스 표에는 요일 칸이 없고 같은 순번이 평일, 토요일, 일요일 차례로 겹쳐 있다. 많이 다니는 날일수록 같은 순번의 시각이 이르다 */
function days(rows) {
  if (rows[0].day) { const g = d => rows.filter(r => r.day === d).map(r => r.t), sun = times(g('휴일')); return { wd: times(g('평일')), sat: sun, sun }; }
  const by = new Map(), abs = t => (minutes(t) < 180 ? 1440 : 0) + minutes(t);
  for (const r of rows) by.set(r.n, [...by.get(r.n) || [], r.t].sort((a, b) => abs(a) - abs(b)));
  const w = Math.max(...[...by.values()].map(v => v.length)), g = [0, 1, 2].map(k => times([...by.values()].filter(v => v[k]).map(v => v[k])));
  return w < 2 ? { wd: g[0] } : w === 2 ? { wd: g[0], sat: g[1], sun: g[1] } : { wd: g[0], sat: g[1], sun: g[2] };
}
const kind = no => /심야/.test(no) ? 'night' : /^(웅상|웅진|법서|양산|지산)/.test(no) ? 'village' : /^도시형/.test(no) ? 'rural' : /순환/.test(no) ? 'loop' : /^\d{4}$/.test(no) ? 'express' : 'city';
const routes = [], bare = [], used = new Set();
// 부산과 울산 회사의 노선은 그 도시 파일에 적는다
const OTHER = /^(37|50|302|414|1002|1154|1214.*|2100|2300|언양직행)$/;
for (const p of P.values()) {
  if (OTHER.test(p.no)) continue;
  const L = locate(p.L.sort((a, b) => a.n - b.n).map(q => q.s).filter(s => !s.pass && !/미정차|가상/.test(s.name)), lost);
  const t = T.get(p.id) || [...T].find(([, v]) => v.no === p.no && ![...P.values()].some(q => T.get(q.id) === v))?.[1];
  if (L.length < 2) continue;
  if (!t) { bare.push(p.no); continue; }
  used.add(t); const turn = turnOf(L, t.to);
  routes.push({ id: p.id, no: p.no, kind: kind(p.no), from: L[0].name, to: turn ? L[turn].name : L.at(-1).name, ...(turn && { turn }), stops: L, ...days(t.rows) });
}
// 정류장 순서가 없는 마을버스 본선은 순서가 있는 갈래(학교 경유나 학교 앞까지)의 것을 쓴다(추정)
const LIKE = { 웅상2: '웅상2-웅상고경유', 웅상4: '웅상4-웅상고경유', 웅상5: '웅상5-웅상고등교', '웅상5-1': '웅상5-1-웅상고등교', 웅진10: '웅진10-북부마을' };
for (const [id, t] of T) {
  const p = LIKE[t.no] && !used.has(t) && [...P.values()].find(v => v.no === LIKE[t.no]); if (!p) continue;
  const L = locate(p.L.map(q => q.s).filter(s => !s.pass), lost), turn = turnOf(L, t.to); used.add(t);
  routes.push({ id, no: t.no, kind: 'village', from: L[0].name, to: turn ? L[turn].name : L.at(-1).name, ...(turn && { turn }), stops: L, ...days(t.rows), est: ['stops'] });
}
// 웅상1, 웅상3, 지산1은 두 끝만 안다: 길을 따라 정류장을 채운다(추정)
const box = [35.33, 128.95, 35.52, 129.22], near = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3]), graph = roadGraph(box);
for (const [id, t] of T) {
  if (!['웅상1', '웅상3', '지산1'].includes(t.no) || used.has(t)) continue;
  const a = along(fill, graph, near, resolve([t.from, t.to], near)); if (!a || a.stops.length < 5) continue; used.add(t);
  console.log(t.no, '채운 길', a.km, 'km', a.stops.map(s => s.name).join('>')); routes.push({ id, no: t.no, kind: 'village', from: a.stops[0].name, to: a.stops[a.turn].name, turn: a.turn, stops: a.stops, ...days(t.rows), est: ['stops'] });
}
writeCity('gyeongnam', 'yangsan', {
  city: '경남 양산시', routes,
  sources: [
    source(15160339, '경상남도 양산시_버스노선별 정차 정류장 정보', '2026-06-16', '정류장 순서'), source(15156436, '경상남도 양산시_버스정류장 현황', '2025-12-12', '정류장 위치'),
    source(15160355, '경상남도 양산시_시내버스 기종점 출발시간 정보', '2026-07-14', '시내버스 출발 시각(요일 칸이 없어 겹친 순번으로 평일과 휴일을 나눔)'), source(15171622, '경상남도 양산시_마을버스 기종점 출발시간 정보', '2026-09-30', '마을버스 출발 시각'),
  ],
});
report(lost);
console.log('시각이 없는 노선', bare.join(', ')); console.log('정류장 순서가 없는 노선', [...T.values()].filter(t => !used.has(t)).map(t => t.no + '(' + t.rows.length + ')').join(', '));
