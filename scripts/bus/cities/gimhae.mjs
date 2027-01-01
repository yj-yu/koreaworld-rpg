#!/usr/bin/env node
// 경남 김해시: 노선별 기점, 종점, 경유지(시 자료)를 길로 이어 정류장 차례를 채우고(추정), 출발 시각은 시가 공개한 운행시간표를 그대로 쓴다.
// 먼저: node scripts/bus/get.mjs 3063197 15180112
import path from 'node:path';
import { RAW, clean, key, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, clock, readXlsx, resolve, source, times } from './_gyeongnam.mjs';

const T = new Map();
for (const [sheet, rows] of readXlsx(path.join(RAW, '15180112.xlsx'))) {
  let no; const day = /휴일/.test(sheet) ? 'sun' : 'wd';
  for (const r of rows) { const m = /^(.+?)번\s*\(코드/.exec(r[0] || ''); if (m) no = m[1]; else if (no && r[2] > 0 && r[2] < 1.2) { if (!T.has(no)) T.set(no, { wd: [], sun: [] }); T.get(no)[day].push(clock(Math.round(+r[2] * 1440))); } }
}
const box = [35.08, 128.62, 35.42, 129.1], list = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3]), graph = roadGraph(box), miss = new Map(), out = [];
// 표의 줄임말 → 정류장 이름
const SAY = { 롯데아울렛: '롯데아울렛(종점)', 김해Tr: '김해여객터미널', 김해TR: '김해여객터미널', 김해터미널: '김해여객터미널', 무접: '무접마을', '마산시외버스Tr': '마산시외버스터미널', 삼계4: '삼계동부산은행', 안동6: '안동육거리', 안동4: '안동사거리', 구산6: '구산육거리', 내동4: '내동사거리', 가락로: '가락중앙경로당', 시청: '시청정문', 중부서: '중부경찰서', 북부동동원: '북부동원아파트', 북부동원A: '북부동원아파트', 주촌선천지구: '주촌농협선천지점', 구산백조: '구산동', 갑을병원: '갑을장유병원', 내덕지구: '내덕도시초등학교', 신용3: '신용삼거리', 남산터미널: '남산버스정류소', 진영시외버스Tr: '진영시외주차장', 분성로: '중부경찰서삼거리', 푸르지오A: '대우푸르지오6차', 연지공원: '연지공원' };
const routes = [];
for (const r of readRaw('3063197')) {
  const no = clean(r['노선번호']).replace(/번$/, ''), t = T.get(no); if (!t?.wd.length) { out.push(no); continue; }
  const lost = [], via = resolve([r['기점'], ...r['경유지'].split('-'), r['종점']].map(n => SAY[clean(n)] || n), list, { miss: lost }), a = along(fill, graph, list, via, r['기점'] !== r['종점']);
  if (lost.length) miss.set(no, lost); if (!a || a.stops.length < 6) { out.push(no + ' 길'); continue; }
  routes.push({ id: no, no, kind: no === '58' ? 'metro' : /공영|버스|도시형/.test(no) ? 'rural' : 'city', from: a.stops[0].name, to: a.stops[a.turn || a.stops.length - 1].name, ...(a.turn && { turn: a.turn }), stops: a.stops, wd: times(t.wd), sat: times(t.sun), sun: times(t.sun), est: ['stops'], km: [a.km, +r['운행거리(키로미터)'] || 0] });
}
const off = routes.map(r => r.km[0] / r.km[1]).filter(isFinite).sort((a, b) => a - b); console.log('길이 비(이은 길 / 공식)', off.map(v => v.toFixed(2)).join(' ')); for (const r of routes) delete r.km;
writeCity('gyeongnam', 'gimhae', { city: '경남 김해시', routes, sources: [source(3063197, '경상남도 김해시_시내버스 운행 현황', '2026-12-02', '번호, 기점, 종점, 경유지'), source(15180112, '경상남도 김해시_시내버스 운행시간표', '2026-12-18', '평일과 휴일 출발 시각'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치. 경유지 사이의 정류장은 길을 따라 채운 추정')] });
console.log('못 찾은 경유지', [...miss].map(([k, v]) => k + ': ' + v.join('/')).join(', ')); console.log('넣지 않은 노선', out.join(', '));
