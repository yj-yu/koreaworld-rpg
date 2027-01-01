#!/usr/bin/env node
// 경남의 군 아홉 곳(의령, 함안, 고성, 남해, 하동, 산청, 함양, 거창, 합천): 한국교통안전공단 노선 파일의 기점과 종점 사이를 길로 채웠다(추정).
// 고성은 노선 이름에 경유지가 적힌 국토교통부 노선 현황을, 하동은 군이 공개한 출발 시각을 함께 쓴다. 기점과 종점이 같고 경유지도 모르는 노선은 넣지 않는다.
// 먼저: node scripts/bus/get.mjs 15129754 15159604. 쓰는 법: node scripts/bus/cities/gyeongnam-rural.mjs [slug ...]
import { clean, hhmm, key, minutes, nationalStops, officialRoutes, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, clock, dist, merge, resolve, source, times } from './_gyeongnam.mjs';

const TOWN = { uiryeong: '의령군', haman: '함안군', goseong: '고성군', namhae: '남해군', hadong: '하동군', sancheong: '산청군', hamyang: '함양군', geochang: '거창군', hapcheon: '합천군' };
const all = nationalStops(), byId = new Map(all.map(s => [s.id, s])), ask = process.argv.slice(2), KOTSA = source(15105964, '한국교통안전공단_노선 정보(시간표 15150451 포함)', '2026', '번호, 기점과 종점, 일부 노선의 요일별 첫차, 막차, 횟수'), STOP = source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치. 기점, 경유지, 종점 사이의 정류장은 길을 따라 채운 추정');
/** 공식 길이가 있으면 이은 길과 견준다: 번호|기점|종점 → km */
const real = new Map(); for (const r of readRaw('15129754')) { const km = +r['노선길이'] / 1000; if (km > 0) real.set([clean(r['노선번호']), key(r['기점 정류장 명']), key(r['종점 정류장 명'])].join('|'), km); }
for (const [slug, city] of Object.entries(TOWN)) {
  if (ask.length && !ask.includes(slug)) continue;
  const mine = officialRoutes().filter(r => r.city.includes(city) && (city !== '고성군' || (byId.get(r.fromId)?.lat ?? 0) < 36)), ends = mine.flatMap(r => [byId.get(r.fromId), byId.get(r.toId)]).filter(Boolean), own = all.filter(s => s.city.includes(city) && s.lat < 36);
  const P = [...ends, ...own], box = [Math.min(...P.map(s => s.lat)) - .02, Math.min(...P.map(s => s.lon)) - .02, Math.max(...P.map(s => s.lat)) + .02, Math.max(...P.map(s => s.lon)) + .02], list = all.filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3]), graph = roadGraph(box);
  const routes = [], loops = new Set(), lost = new Set(), ratio = [], known = mine.map(r => r.wd?.[2]).filter(Boolean).sort((a, b) => a - b), extra = [];
  // 하동: 군 파일의 출발 시각
  const T = new Map(); if (slug === 'hadong') { extra.push(source(15159604, '경상남도 하동군_버스정보', '2026-05-26', '노선별 출발 시각')); for (const r of readRaw('15159604')) { const v = Object.values(r).map(clean); T.set(v[1], v.slice(4, 9).map(hhmm).filter(Boolean)); } }
  if (slug === 'goseong') {
    // 11-1(고성-곡용-원산-도산-홍류-광장시장-고성)
    extra.push(source(15129754, '국토교통부_대중교통 노선현황', '2026-07-03', '노선 이름에 적힌 경유지, 길이')); const SAY = { 고성: '고성여객자동차터미널', 배둔: '배둔시외버스터미널', 금곡: '오서', 당동: '당동', 삼산: '삼산면', 상리: '상리면' };
    for (const r of readRaw('15129754')) {
      const m = /^([\d-]+)\((.+)\)$/.exec(clean(r['노선명'])); if (r['교통수단 상세구분명'] !== '경남농어촌버스' || !m || routes.some(q => q.no === m[1])) continue;
      const names = m[2].split('-').map(v => v.replace(/(일주|경유|왕복)$/, '')), via = resolve(names.map(v => SAY[v] || v), list, { cap: 14000 }), loop = names[0] === names.at(-1), o = along(fill, graph, list, loop && names.length === 3 ? via.slice(0, 2) : via, loop && names.length === 3); if (!o || o.stops.length < 5) { lost.add(m[1]); continue; }
      ratio.push(o.km / +r['노선길이']); routes.push({ id: m[1], no: m[1], kind: 'rural', from: o.stops[0].name, to: loop && !o.turn ? via[via.length >> 1].name : o.stops[o.turn || o.stops.length - 1].name, ...(o.turn && { turn: o.turn }), stops: o.stops, wd: ['07:00', '18:30', 3], est: ['stops', 'runs', 'hours'] });
    }
  } else {
    // 같은 번호 묶음에서 두 끝이 같은 줄(갈래와 되짚어 오는 줄)을 한 노선으로 모은다
    const G = new Map();
    for (const r of mine) {
      const a = byId.get(r.fromId), b = byId.get(r.toId), base = r.no.replace(/-\d+$/, ''); if (!a || !b) { lost.add(r.no); continue; }
      if (dist(a, b) < 700) { loops.add(base); continue; }
      const [x, y] = [a, b].map(s => key(s.name)), no = slug === 'hadong' || slug === 'uiryeong' ? r.no : base, k = [no, ...[x, y].sort()].join('|'); if (!G.has(k)) G.set(k, { no, a, b, go: [], back: [], rows: 0 });
      const g = G.get(k), fwd = key(g.a.name) === x; g.rows++; (fwd ? g.go : g.back).push(r);
    }
    for (const g of G.values()) {
      loops.delete(g.no); const o = along(fill, graph, list, [g.a, g.b], g.back.length > 0 && g.go.length > 0); if (!o || o.stops.length < 4) { lost.add(g.no); continue; }
      for (const r of g.go) { const km = real.get([r.no, key(r.from), key(r.to)].join('|')); if (km) ratio.push(o.km / (o.turn ? 2 : 1) / km); }
      const t = T.get(g.no) || g.go.flatMap(r => T.get(r.no) || []), d = k => merge(g.go.map(r => r[k])), wd = t.length ? times(t) : d('wd') || merge(g.back.map(r => r.wd)), has = !!wd, n = Math.max(2, Math.min(14, g.go.length * (known.length ? Math.min(3, known[known.length >> 1]) : 2)));
      const zero = ['06:00', '06:00', 0], sat = has && !t.length && g.go.some(r => r.wd) ? d('sat') || zero : null, sun = has && !t.length && g.go.some(r => r.wd) ? d('sun') || zero : null, id = [g.no, routes.filter(r => r.no === g.no).length].join('-').replace(/-0$/, '');
      routes.push({ id, no: g.no, kind: 'rural', from: o.stops[0].name, to: o.stops[o.turn || o.stops.length - 1].name, ...(o.turn && { turn: o.turn }), stops: o.stops, wd: wd || ['07:00', '18:30', n], ...(sat && { sat }), ...(sun && { sun }), est: has ? ['stops'] : ['stops', 'runs', 'hours'] });
    }
  }
  ratio.sort((a, b) => a - b);
  const seen = new Set(); for (const r of routes) { while (seen.has(r.id)) r.id += 'b'; seen.add(r.id); }
  writeCity('gyeongnam', slug, { city: '경남 ' + city, routes, sources: slug === 'goseong' ? [...extra, STOP] : [KOTSA, ...extra, STOP] });
  console.log('  길이 비 10, 50, 90 %:', [.1, .5, .9].map(q => ratio[ratio.length * q | 0]?.toFixed(2)).join(' '), '경유지를 모르는 순환', [...loops].join(', '), '못 이음', [...lost].join(', '));
}
