#!/usr/bin/env node
// 세종특별자치시: 시가 공개한 노선별 정류장 차례(2025년 5월)와 운행현황(2026년 12월). 운행현황에 없는 노선은 없어진 것으로 보고 뺀다
// 먼저: node scripts/bus/get.mjs 15114229 3077230 (15114229는 이름만 csv인 zip이다)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { RAW, hhmm, key, minutes, parseCsv, readRaw, writeCity } from '../lib.mjs';

const zip = path.join(RAW, '15114229.csv'), KIND = { BRT: 'express', 광역: 'metro', 지선: 'city', 간선: 'city', 마을: 'village' };
const [, ...rows] = parseCsv(execFileSync('unzip', ['-p', zip, '20250514*.csv'], { maxBuffer: 1 << 28 }));
const dirs = new Map();
for (const [name, id, , stop, n, lat, lon] of rows) { if (!dirs.has(name)) dirs.set(name, []); dirs.get(name).push({ n: +n, id: 'SJB' + id, name: stop, lat: +lat, lon: +lon }); }
const byNo = new Map();
for (const [name, L] of dirs) { const no = /^[^\s(]+/.exec(name)[0].replace(/번$/, ''); if (!byNo.has(no)) byNo.set(no, []); // 같은 이름에 갈래가 둘이면 순번이 겹쳐 적혀 있다: 순번마다 첫째, 둘째로 나눈다
  const V = []; for (const s of L.sort((a, b) => a.n - b.n)) { const k = V.findIndex(v => (v.at(-1)?.n ?? 0) < s.n); if (k < 0) V.push([s]); else V[k].push(s); }
  // 짧은 쪽이 먼저 끝난 뒤의 정류장은 긴 쪽 것이다. 겹치는 정류장이 이어지면 하나로
  byNo.get(no).push(...V.map(v => v.filter((s, i) => s.id !== v[i - 1]?.id))); }
// B2는 세종터미널에서 떠나는 짧은 갈래가 더 있는데 표의 횟수는 반석역까지 가는 것이라 뺀다
byNo.set('B2', byNo.get('B2').filter(L => !L[0].name.startsWith('세종고속시외')));
const late = t => { const h = +t.slice(0, 2); return h < 4 ? String(h + 24) + t.slice(2) : t; };
const time = new Map();
for (const r of readRaw('3077230')) { const no = r['노선번호']; if (!time.has(no)) time.set(no, []); time.get(no).push(r); }
const near = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * .8) < .006;
const join = (a, b) => { const o = [...a]; for (const s of b) if (s.id !== o.at(-1).id) o.push(s); return o; };
const routes = [], old = [];
for (const [no, D] of byNo) {
  const T = time.get(no); if (!T) { old.push(no); continue; }
  const pair = D.length === 2 && near(D[0].at(-1), D[1][0]) && near(D[1].at(-1), D[0][0]) && !near(D[0][0], D[0].at(-1));
  // 표의 기점지에서 떠나는 방향을 앞에 둔다
  if (pair && !key(D[0][0].name).includes(key(T[0]['기점지']).slice(0, 3)) && key(D[1][0].name).includes(key(T[0]['기점지']).slice(0, 3))) D.reverse();
  const list = pair ? [{ stops: join(D[0], D[1]), turn: D[0].length - 1 }] : D.map(stops => ({ stops }));
  const day = want => {
    const r = T.find(r => want.test(r['운행 구분'])); if (!r) return ['06:00', '06:00', 0];
    const first = hhmm(r['첫차 시각']), last = late(hhmm(r['막차 시각'])), both = +r['운행횟수(왕복_순환)'], one = +r['운행횟수(편도_순환)'];
    // 도는 노선은 표의 왕복 횟수와 편도 횟수 가운데 배차간격과 맞는 쪽이 한 바퀴 횟수다
    const [a, b = a] = r['배차간격'].split('~').map(Number), gap = (minutes(last) - minutes(first)) / ((a + b) / 2) + 1, far = n => n ? Math.abs(Math.log(n / gap)) : 9;
    const n = (pair || D.length > 1 ? (one ? one / 2 : both) : far(one) < far(both) ? one : both) / (D.length > 2 ? D.length / 2 : 1);
    return [first, minutes(last) < minutes(first) ? first : last, Math.max(1, Math.round(n))];
  };
  const wd = day(/^$|전일|평일/), sat = day(/^$|전일|휴일$|주말|\/토/), sun = day(/^$|전일|휴일|주말/);
  list.forEach((r, i) => routes.push({ id: no + (list.length > 1 ? '-' + (i + 1) : ''), no, kind: KIND[T[0]['노선'].slice(0, 3).replace('마을(', '마을')] || 'village', from: r.stops[0].name, to: r.stops[r.turn ?? r.stops.length - 1].name, ...(r.turn && { turn: r.turn }), stops: r.stops, wd, sat, sun }));
}
writeCity('chungcheong', 'sejong', {
  city: '세종특별자치시',
  sources: [
    { name: '세종특별자치시_버스노선 및 버스정류장', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15114229/fileData.do', date: '2025-05-14', for: '정류장 순서와 위치' },
    { name: '세종특별자치시_시내버스 노선별 운행현황', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/3077230/fileData.do', date: '2026-12-24', for: '첫차, 막차, 하루 횟수' },
  ],
  routes,
});
console.log('운행현황에 없어 뺀 노선', old.join(', '), '| 정류장 차례가 없는 노선', [...time.keys()].filter(k => !byNo.has(k)).join(', '));
