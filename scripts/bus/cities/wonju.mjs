#!/usr/bin/env node
// 강원 원주시: 시가 공개한 정류장 순서와 시내버스 시간표(번호마다 첫차, 막차, 하루 횟수). 한 번호의 여러 갈래에 횟수를 나누는 것은 추정이다
// 먼저: node scripts/bus/get.mjs 15101024 15180308 (시간표는 xlsx)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAW, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';

// 시간표: xlsx의 둘째 시트. 압축을 풀어 칸 값을 읽는다
const part = f => execFileSync('unzip', ['-p', path.join(RAW, '15180308.xlsx'), f], { maxBuffer: 1 << 26 }).toString('utf8');
const text = v => v.replace(/<rPh[\s\S]*?<\/rPh>/g, '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const shared = [...part('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => text(m[1]));
const rows = [...part('xl/worksheets/sheet2.xml').matchAll(/<row [\s\S]*?<\/row>/g)].map(r => { const o = {}; for (const c of r[0].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const v = text(c[3]?.replace(/<f>[\s\S]*?<\/f>/, '') || ''); o[c[1]] = /t="s"/.test(c[2]) ? shared[+v] : v; } return o; });
const clock = v => { const m = /^(\d+):(\d+)/.exec(v || ''); const n = m ? +m[1] * 60 + +m[2] : v && +v < 1 ? Math.round(+v * 1440) : NaN; return Number.isNaN(n) ? null : String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
const T = new Map();
for (const r of rows) {
  const a = clock(r.D), b = clock(r.E) || a, n = Math.round(parseFloat(r.F)); if (!a || !n) continue;
  // 5-2와 16-1은 표 프로그램이 날짜로 바꾼 칸이다
  const raw = /^\d{5}$/.test(r.A) ? { 46144: '5-2', 46038: '16-1' }[r.A] : r.A, no = raw?.replace(/\(.*/, '').trim(), when = /\((.*)\)/.exec(raw || '')?.[1] || '';
  if (!no) { console.log('시간표 줄을 못 읽음', r.A); continue; }
  if (!T.has(no)) T.set(no, {}); const t = T.get(no), v = [a, b, n];
  if (!when) t.wd = v; if (/평일/.test(when)) t.wd = v; if (/토요일|주말|휴일$/.test(when) && !/^일/.test(when)) t.sat = v; if (/공휴일|주말|휴일/.test(when)) t.sun = v;
}

const all = nationalStops().filter(s => /원주|횡성|영월|제천|양평|여주|충주/.test(s.city)), ars = new Map(all.filter(s => /원주/.test(s.city) && s.ars && s.ars !== '0').map(s => [s.ars, s])), byId = new Map(all.map(s => [s.id, s])), L = new Map();
for (const r of readRaw('15101024')) { const k = r['노선명'].trim(); if (!L.has(k)) L.set(k, []); L.get(k).push({ no: r['정류장번호'], name: r['정류장이름'], n: +r['순서'], down: r['방향'] === '하행' }); }
const lost = new Set(), routes = [];
/** 번호로, 없으면 같은 이름 가운데 바로 앞 정류장에서 가까운 것으로 */
function locate(q, prev) {
  const s = ars.get(q.no) || byId.get('WJB' + q.no), g = byId.get('GGB' + q.no); if (s) return s; if (g && key(g.name) === key(q.name)) return g;
  const c = all.filter(o => key(o.name) === key(q.name)).map(o => [prev ? Math.hypot(o.lat - prev.lat, (o.lon - prev.lon) * .8) : 0, o]).sort((a, b) => a[0] - b[0])[0];
  if (!c || c[0] > .06) { lost.add(q.name); return null; } return c[1];
}
// 종점 이름이 서로 다른 갈래만 남겨 횟수를 나눈다. 첫차나 하교, 막차만 다른 갈래는 뺀다
const SPLIT = { 31: ['31(귀래)', '31(단강)', '31(용암)', '31(귀래3리-운남)'], 8: ['8(성문사)', '8(국형사)'], 13: ['13(성문사)'], 32: ['32(서곡)'], 57: ['57번(상구현(기업도시 경유))'], 82: ['82번(흥양초교)'], 111: ['111번(혁신도시-기업도시)'] };
const no = k => /^[\d-]+/.exec(k)[0], group = new Map();
for (const k of L.keys()) { const n = no(k); if (!group.has(n)) group.set(n, []); group.get(n).push(k); }
const idle = [];
for (const [n, keys] of group) {
  const t = T.get(n) || (n === '55-1' ? null : T.get(n)); if (!t) { idle.push(n); continue; }
  const use = SPLIT[n]?.filter(k => L.has(k)) || [keys[0]]; if (SPLIT[n] && use.length < SPLIT[n].length) console.log('없는 갈래', n, SPLIT[n], keys);
  use.forEach((k, u) => {
    const Q = L.get(k).sort((a, b) => a.n - b.n), S = []; let prev = null;
    for (const q of Q) { const s = locate(q, prev); if (!s) continue; prev = s; if (s.id !== S.at(-1)?.id) S.push({ ...s, id: 'WJ' + s.id, name: q.name, down: q.down }); }
    for (let i = S.length - 1; i; i--) if (S[i].id === S[i - 1].id) S.splice(i, 1);
    const turn = S.findIndex(s => s.down), share = v => v && [v[0], v[1], Math.max(1, Math.round(v[2] / use.length))];
    const wd = share(t.wd || t.sat || t.sun), sat = share(t.sat || t.wd), sun = share(t.sun || t.sat || t.wd), late = v => minutes(v[1]) < minutes(v[0]) ? [v[1], v[0], v[2]] : v;
    routes.push({ id: 'WJ' + n + '-' + (u + 1), no: n, kind: 'city', from: S[0].name, to: (turn > 0 ? S[turn] : S.at(-1)).name, ...(turn > 0 && { turn }), stops: S, wd: late(wd), sat: late(sat), sun: late(sun), ...(use.length > 1 && { est: ['runs'] }) });
  });
}
writeCity('gangwon', 'wonju', {
  city: '강원 원주시',
  sources: [[15101024, '버스 노선 현황', '2025-06-15', '정류장 순서'], [15180308, '버스정보', '2026-12-22', '첫차, 막차, 하루 횟수']].map(([n, name, date, use]) => ({ name: '강원특별자치도 원주시_' + name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: use })).concat({ name: '국토교통부 전국 버스정류장 위치정보', license: '이용허락범위 제한 없음', for: '정류장 위치' }),
  routes,
});
console.log('시간표에 없어 뺀 번호', idle.join(', '), '/ 순서가 없는 번호', [...T.keys()].filter(k => !group.has(k)).join(', '), '/ 자리를 모르는 정류장', [...lost].join(', '));
if (process.argv.includes('-v')) for (const r of routes) console.log(r.no, r.from, r.to, r.turn, r.stops.length, r.wd, r.sat, r.sun);
