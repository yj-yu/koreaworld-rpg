#!/usr/bin/env node
// 강원 강릉시: 시가 공개한 정류소 순서와 한 달치 도착, 출발 기록. 순서 자료에 자리가 없어 이름으로 찾고, 시각표가 없어 기록에서 되풀이되는 출발 시각을 뽑는다
// 먼저: node scripts/bus/get.mjs 15178624 15179972
import fs from 'node:fs';
import path from 'node:path';
import { RAW, minutes, readRaw, writeCity } from '../lib.mjs';
import { place, placeBetween } from './gangwon-place.mjs';

const BOX = [37.45, 128.55, 37.98, 129.15], L = new Map();
for (const r of readRaw('15178624')) { const k = r['노선ID']; if (!L.has(k)) L.set(k, { id: k, no: r['노선번호'], stops: [] }); L.get(k).stops.push({ id: r['정류소ID'], name: r['정류소명'], n: +r['정류소순번'], down: r['상하행구분'] === '하행' }); }
for (const r of L.values()) r.stops.sort((a, b) => a.n - b.n);
const lines = [...L.values()].map(r => r.stops), { at } = place(lines, BOX), between = placeBetween(lines, at, BOX);

// 기록: 날짜, 정류소, 이름, 출발이나 도착, 노선, 시각들
const HOLI = new Set(['2026-09-24', '2026-09-25', '2026-09-26']), days = { wd: new Set(), sat: new Set(), sun: new Set() }, log = new Map();
const kind = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return HOLI.has(d) || !w ? 'sun' : w === 6 ? 'sat' : 'wd'; };
for (const l of new TextDecoder('euc-kr').decode(fs.readFileSync(path.join(RAW, '15179972.csv'))).split('\n').slice(1)) {
  const c = l.trim().split(','); if (c.length < 6) continue;
  const k = kind(c[0]); days[k].add(c[0]); if (c[3] !== '출발') continue;
  const key = c[4].replace(/번$/, '') + '|' + c[1]; if (!log.has(key)) log.set(key, { wd: [], sat: [], sun: [] });
  for (const t of c.slice(5)) if (t) { const m = /^(\d+):(\d+)/.exec(t); if (m) log.get(key)[k].push([+m[1] * 60 + +m[2], c[0]]); }
}
const time = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/** 여러 날에 되풀이된 출발 시각: 12분 안에 모인 기록이 날의 45 %를 넘으면 시각표에 있는 것으로 본다 */
function table(rows, n) {
  let R = [...rows].sort((a, b) => a[0] - b[0]); const out = [];
  while (R.length) {
    let best = [], j = 0;
    for (let i = 0; i < R.length; i++) { while (R[i][0] - R[j][0] > 12) j++; const w = R.slice(j, i + 1); if (w.length > best.length && new Set(w.map(q => q[1])).size > new Set(best.map(q => q[1])).size) best = w; }
    if (new Set(best.map(q => q[1])).size < Math.max(1, n * .45)) break;
    out.push(best[best.length >> 1][0]); const gone = new Set(best); R = R.filter(q => !gone.has(q));
  }
  return out.sort((a, b) => a - b).filter((t, i, A) => !i || t - A[i - 1] > 4).map(time);
}
const routes = [], idle = [], done = new Set(); let lost = 0, all = 0;
for (const r of [...L.values()].sort((a, b) => a.id.localeCompare(b.id))) {
  if (done.has(r.no)) continue; // 같은 번호의 휴일 갈래(4209...)는 기록에서 나눌 수 없다
  const S = r.stops, head = S.slice(0, 8).filter(s => S.filter(q => q.id === s.id).length === 1).map(s => log.get(r.no + '|' + s.id)).filter(Boolean);
  const src = head.sort((a, b) => b.wd.length + b.sat.length + b.sun.length - a.wd.length - a.sat.length - a.sun.length)[0];
  const T = src && Object.fromEntries(['wd', 'sat', 'sun'].map(k => [k, table(src[k], days[k].size)]));
  if (!T || !T.wd.length && !T.sat.length && !T.sun.length) { idle.push(r.no); continue; }
  done.add(r.no);
  const put = S.filter(s => at.has(s.id)).map(s => { const p = at.get(s.id); return { id: 'GN' + s.id, name: s.name.replace(/\(미정차\)/, ''), lat: p.lat, lon: p.lon, down: s.down }; }).filter((s, i, A) => !i || s.id !== A[i - 1].id);
  all += S.length; lost += S.length - put.length; const turn = put.findIndex(s => s.down);
  // 시각이 셋이면 [첫차, 막차, 횟수]와 헷갈리지 않는다: 셋째도 "HH:MM" 글자다
  const day = a => a.length ? a : ['06:00', '06:00', 0];
  routes.push({ id: r.id, no: r.no, kind: /^9|^110$/.test(r.no) ? 'rural' : 'city', from: S[0].name, to: S.at(-1).name, ...(turn > 0 && { turn }), stops: put, wd: day(T.wd), sat: day(T.sat), sun: day(T.sun), est: ['hours'] });
}
writeCity('gangwon', 'gangneung', {
  city: '강원 강릉시',
  sources: [[15178624, '노선별 정류소정보', '2026-11-13', '정류장 순서'], [15179972, '시내버스 정류장별 도착 및 출발 이력', '2026-09-30', '출발 시각(2026년 9월 기록에서 되풀이된 시각을 뽑은 추정)']].map(([n, name, date, use]) => ({ name: '강원특별자치도 강릉시_' + name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: use }))
    .concat({ name: '국토교통부 전국 버스정류장 위치정보, OpenStreetMap', license: '이용허락범위 제한 없음, ODbL', for: '정류장 위치(이름으로 찾음)' }),
  routes,
});
console.log(`자리 못 찾은 정류장 ${lost}/${all}, 사이로 짝지은 것 ${between}, 기록이 없어 뺀 노선 ${idle.join(', ')}`);
if (process.argv.includes('-v')) for (const r of routes) console.log(r.no, r.stops.length, r.wd.length, r.sat.length, r.sun.length, r.wd.join(' '));
