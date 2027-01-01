#!/usr/bin/env node
// 경남 거제시: 노선마다의 정류장 순서와 시각표가 파일로 없다. 대중교통 노선현황에 적힌 두 끝과 노선 길이만 실제이고, 사이의 정류장은 길을 따라 채운 추정이다.
// 채운 길이가 적힌 길이와 많이 다르면(돌아가는 노선) 넣지 않는다. 출발지와 도착지가 같은 순환 노선도 어디를 도는지 몰라 넣지 않는다.
// 먼저: node scripts/bus/get.mjs 15129754
import { clean, key, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, dist, source } from './_gyeongnam.mjs';

const box = [34.68, 128.48, 35.06, 128.8], list = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3] && /거제/.test(s.city)), graph = roadGraph(box);
const SAY = { '고현터미널(일반)': '고현버스터미널', '고현터미널(순환)': '고현버스터미널', 저구마을: '저구', 발포: '발포', '홍포종점': '홍포', '해금강종점': '해금강', '여차종점': '여차', '예구종점': '예구', '옥화선창종점': '옥화', '능포종점': '능포' };
const say = v => list.some(s => clean(s.name) === clean(v)) ? clean(v) : SAY[clean(v)] || clean(v).replace(/종점$/, '').replace(/아파트$/, 'APT'), G = new Map();
for (const r of readRaw('15129754')) {
  if (r['교통수단 상세구분명'] !== '709거제시내') continue;
  const m = /^(.+?)\((\d+)\)$/.exec(clean(r['노선번호'])); if (!m || /통학/.test(m[1])) continue;
  const a = clean(r['기점 정류장 명']), b = clean(r['종점 정류장 명']), k = m[1]; if (!G.has(k)) G.set(k, []); G.get(k).push({ code: m[2], a, b, km: +r['노선길이'] / 1000 });
}
/** 이름이 같은 정류장 가운데 서로 700 m 넘게 떨어진 것들 */
const ends = v => { const k = key(say(v)), L = list.filter(s => key(s.name) === k), out = []; for (const s of L.length ? L : list.filter(s => key(s.name).startsWith(k))) if (!out.some(q => dist(q, s) < 700)) out.push(s); if (!out.length) miss.add(v); return out; };
const routes = [], none = [], miss = new Set();
for (const [no, V] of G) {
  let best = null;
  for (const v of V.sort((a, b) => a.code - b.code)) {
    if (say(v.a) === say(v.b) || !(v.km > 0)) continue;
    // 같은 이름이 다른 동네에도 있어, 모든 짝을 이어 보고 적힌 길이에 가장 가까운 것을 고른다
    for (const A of ends(v.a)) for (const B of ends(v.b)) {
      const o = along(fill, graph, list, [A, B]); if (!o || o.stops.length < 8) continue;
      const q = o.km / 2 / v.km; if (q > .58 && q < 1.3 && (!best || Math.abs(q - 1) < Math.abs(best.q - 1))) best = { ...v, q, o };
    }
  }
  if (!best) { none.push(no); continue; }
  const S = best.o.stops, main = /^\d{2}$/.test(no), n = main ? 14 : /-/.test(no) ? 3 : 8;
  routes.push({ id: best.code, no, kind: best.km > 28 ? 'rural' : 'city', from: S[0].name, to: S[best.o.turn].name, turn: best.o.turn, stops: S, wd: ['06:10', n > 8 ? '21:30' : '20:00', n], est: ['stops', 'runs', 'hours'] });
}
writeCity('gyeongnam', 'geoje', { city: '경남 거제시', routes, sources: [source(15129754, '국토교통부_대중교통 노선현황', '2026-07-03', '번호, 기점과 종점, 노선 길이'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치. 두 끝 사이의 정류장은 길을 따라 채운 추정')] });
console.log(routes.map(r => r.no + ' ' + r.from + '>' + r.to).join(', ')); console.log('못 찾은 이름', [...miss].join(', ')); console.log('넣지 않은 노선', none.join(', '));
