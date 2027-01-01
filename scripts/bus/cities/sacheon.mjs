#!/usr/bin/env node
// 경남 사천시: 노선마다 적힌 상행과 하행 안내 글자(경유지)를 길로 이어 정류장 차례를 채웠다(추정). 노선별 시각표는 없어 횟수와 시간도 추정.
// 먼저: node scripts/bus/get.mjs 15155895
import { clean, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, resolve, source } from './_gyeongnam.mjs';

const box = [34.82, 127.85, 35.2, 128.2], list = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3]), graph = roadGraph(box);
const SAY = { 부두: '부두', 사천시장: '사천읍시장', 완사: '완사시장', 한국항공: '한국항공우주산업', 사천TR: '사천터미널', 사천행: '사천터미널', 곤양TR: '곤양터미널', 삼천포TR: '삼천포터미널', 시청: '사천시청', 구사천터미널: '구.사천터미널/하나병원', 읍시장: '사천읍시장', '비토': '비토', 남양: '남양동행정복지센터' };
const say = v => SAY[clean(v).replace(/\(.*/, '')] || clean(v).replace(/\(.*/, ''), routes = [], none = [], miss = [], seen = new Set();
for (const r of readRaw('15155895')) {
  const no = clean(r['노선명']), home = /^[1]/.test(no) ? '삼천포터미널' : /^3[1678]/.test(no) ? '곤양터미널' : '사천터미널', far = say(r['상행명']), start = say(r['하행명'] || home), mids = clean(r['엘이디표시 상행']).split('-').map(say).filter(Boolean), one = /편도/.test(r['엘이디표시 하행']);
  const lost = [], via = resolve([...(start === far ? [home] : [start]), ...mids, ...(mids.at(-1) === far ? [] : [far])], list, { miss: lost, cap: 7000 }), o = along(fill, graph, list, via, !one); if (lost.length) miss.push(no + ':' + lost.join('/'));
  if (!o || o.stops.length < 5) { none.push(no); continue; }
  const id = seen.has(no) ? no + '-b' : no; seen.add(id); const busy = /^(110|111|113|100|101|230|230-1|500|501)$/.test(no), n = one ? 1 : busy ? 10 : 4;
  routes.push({ id, no, kind: busy ? 'city' : 'rural', from: o.stops[0].name, to: o.stops[o.turn || o.stops.length - 1].name, ...(o.turn && { turn: o.turn }), stops: o.stops, wd: ['06:30', n === 1 ? '06:30' : '20:30', n], est: ['stops', 'runs', 'hours'] });
}
writeCity('gyeongnam', 'sacheon', { city: '경남 사천시', routes, sources: [source(15155895, '경상남도 사천시_버스노선 정보', '2026-06-12', '번호, 상행과 하행의 경유지'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치. 경유지 사이의 정류장은 길을 따라 채운 추정')] });
console.log('못 찾은 경유지', miss.join(', ')); console.log('넣지 않은 노선', none.join(', '));
