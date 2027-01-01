#!/usr/bin/env node
// 전국 공식 파일을 저장소용으로 줄인다: data/bus/official/stops.tsv.gz(전국 정류장), routes.tsv.gz(군 지역 50곳의 노선과 운행 횟수)
// 먼저: node scripts/bus/get.mjs 15067528 15105964 15106249 15150451      출처와 기준일은 data/bus/README.md
import { attachDaily, dailyRows } from './daily-calendar.mjs';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DIR, clean, hhmm, key, readRaw } from './lib.mjs';
import { korea } from '../lib/korea-cells.mjs';

const out = (f, rows) => { const b = zlib.gzipSync(rows.map(r => r.join('\t')).join('\n') + '\n', { level: 9 }); fs.mkdirSync(path.join(DIR, 'official'), { recursive: true }); fs.writeFileSync(path.join(DIR, 'official', f), b); console.log(f, rows.length, (b.length / 1e6).toFixed(1) + ' MB'); };
const times = readRaw('15150451');
const daily = dailyRows(times);
// Refresh only the independent daily column without redownloading three
// other snapshots or changing the checked-in national stop IDs.
if (process.argv.includes('--daily')) {
  const old = zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'official/routes.tsv.gz'))).toString()
    .replace(/\n$/, '').split('\n').map(row=>row.split('\t'));
  const updated = attachDaily(old,daily);
  if (!updated.some(r=>r[10]) || old.some((r,i)=>r[10] && !updated[i][10])) {
    throw Error('Review missing daily services before replacing the archive');
  }
  out('routes.tsv.gz',updated);
  process.exit(0);
}
const ok = (la, lo) => la > 33 && la < 38.7 && lo > 124.5 && lo < 132 && korea(lo, la);

// 정류장: 도시가 다른 두 목록에 같은 곳이 겹친다. 같은 이름이 10 m 안에 있으면 하나만 남긴다
const S = [], grid = new Map(), ids = new Set(), alias = new Map();
const add = (id, name, la, lo, city, ars) => {
  if (!ok(la, lo) || ids.has(id)) return;
  const gx = Math.floor(lo * 5000), gz = Math.floor(la * 5000), k = key(name);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get(gx + a + ',' + (gz + b)) || [])
    if (q[6] === k && Math.hypot((q[3] - lo) * 88000, (q[2] - la) * 111000) < 10) { alias.set(id, q[0]); return; }
  const r = [id, clean(name), la.toFixed(6), lo.toFixed(6), city, ars, k];
  S.push(r); ids.add(id); const c = gx + ',' + gz; if (!grid.has(c)) grid.set(c, []); grid.get(c).push(r);
};
for (const r of readRaw('15067528')) add(r['정류장번호'], r['정류장명'], +r['위도'], +r['경도'], clean(r['도시명']), clean(r['모바일단축번호']));
const n0 = S.length;
for (const r of readRaw('15106249')) add('K' + r['정류소노드 아이디'], r['정류소명'], +r['위도'], +r['경도'], clean(r['지자체명']), '');
console.log('국토교통부', n0, '한국교통안전공단에만 있는 곳', S.length - n0);
out('stops.tsv.gz', S.map(r => r.slice(0, 6)));

const day = new Map(), at = id => alias.get('K' + id) || 'K' + id;
for (const r of times) {
  const n = +r['일일운행횟수'] || 0, L = [r['기점첫차출발시각'], r['종점첫차출발시각']].map(hhmm).filter(Boolean).sort(), H = [r['기점막차출발시각'], r['종점막차출발시각']].map(hhmm).filter(Boolean).sort();
  if (!day.has(r['노선 아이디'])) day.set(r['노선 아이디'], {});
  if (L.length && n) day.get(r['노선 아이디'])[{ 평일: 'wd', 토요일: 'sat', 공휴일: 'sun', 일요일: 'sun' }[r['요일']]] = `${L[0]} ${H.at(-1) || L[0]} ${n}`;
}
const routes = readRaw('15105964').map(r => { const d = day.get(r['노선 아이디']) || {}; return [r['노선 아이디'], clean(r['노선명']), clean(r['지자체명']), at(r['기점노드 아이디']), at(r['종점노드 아이디']), clean(r['기점정류장']), clean(r['종점정류장']), d.wd || '', d.sat || '', d.sun || '']; });
out('routes.tsv.gz', attachDaily(routes,daily));
