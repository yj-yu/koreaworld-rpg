#!/usr/bin/env node
// 경남 통영시: 시가 공개한 편마다의 기점, 출발 시각, 경유지, 종점. 경유지 사이의 정류장은 길을 따라 채웠다(추정).
// 먼저: node scripts/bus/get.mjs 3067173
import { clean, hhmm, key, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, noRepeat, resolve, source, times } from './_gyeongnam.mjs';

const box = [34.72, 128.25, 35.0, 128.52], list = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3] && /통영|고성|거제/.test(s.city)), graph = roadGraph(box);
const SAY = { 토성: '토성고개', 시외터미널: '시외버스터미널', 한선: '한선1차아파트', 고려: '통영고려병원', 무전: '무전동주민센터', 무전동: '무전동주민센터', 거제대교: '거제대교종점', 해양과학대: '경상국립대학교해양과학대학', 보건: '통영시보건소', 보건소: '통영시보건소', 인평동: '인평종점', 봉평: '봉평오거리', 시청: '통영시청', 도산: '도산종점', 풍화리: '풍화리해란', 원문: '원문고개', 휴먼시아: '미수휴먼시아', 신봉: '신봉종점', 미수광바위: '미수광바위종점', 충무고: '충무고등학교', 정량: '정량새마을금고', 안정: '안정마을', 청구: '청구아파트', 달아: '달아마을', 남동해: '남동해수산연구소' };
const say = v => { const n = clean(v).replace(/\(.*/, ''); return SAY[n] || n; }, G = new Map(), cache = new Map(), miss = new Map(), none = [];
for (const r of readRaw('3067173')) {
  const t = hhmm(clean(r['출발시간'])), a = clean(r['기점']), b = clean(r['종점']), no = clean(r['노선']); if (!t || !a || !b) continue;
  const k = [no, a, b].join('|'); if (!G.has(k)) G.set(k, { no, a, b, t: [], v: new Map() }); const g = G.get(k), v = [r['경유1'], clean(r['무전동']) ? '무전동' : '', r['경유2']].flatMap(x => clean(x).split('-')).filter(Boolean).join('-'); g.t.push(t); g.v.set(v, (g.v.get(v) || 0) + 1);
}
const exact = n => list.find(s => key(s.name) === key(n));
const routes = [], done = new Set();
for (const [k, g] of G) {
  if (done.has(k)) continue; done.add(k); const v = [...g.v].sort((a, b) => b[1] - a[1])[0][0], lost = [];
  const id = [g.a, v, g.b].join('-'); let o = cache.get(id);
  if (!o) { const via = resolve([g.a, ...v.split('-'), g.b].map(say), list, { miss: lost, cap: 4000 }); o = along(fill, graph, list, via, false); cache.set(id, o); for (const m of lost) miss.set(m, (miss.get(m) || 0) + 1); }
  if (!o || o.stops.length < 4) { none.push(`${g.no}(${g.a}-${g.b})`); continue; }
  routes.push({ id: `${g.no}-${routes.filter(r => r.no === g.no).length + 1}`, no: g.no, kind: 'city', from: o.stops[0].name, to: o.stops.at(-1).name, stops: o.stops, wd: times(g.t), est: ['stops'] });
}
writeCity('gyeongnam', 'tongyeong', { city: '경남 통영시', routes, sources: [source(3067173, '경상남도 통영시_버스운행정보', '2026-06-30', '기점, 종점, 경유지, 모든 편의 출발 시각'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치. 경유지 사이의 정류장은 길을 따라 채운 추정')] });
console.log('못 찾은 경유지', [...miss].map(v => v.join(' ')).join(', ')); console.log('넣지 않은 노선', none.join(', '));
