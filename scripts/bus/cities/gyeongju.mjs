#!/usr/bin/env node
// 경북 경주시: 시가 공개한 노선별 정류장 순서와 노선별 하루 횟수, 배차간격 (data/bus/README.md)
// 먼저: node scripts/bus/get.mjs 15179692  (확장자는 csv이지만 zip이고, 안에 정류장 순서 csv와 노선 현황 hwpx가 있다)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAW, parseCsv, writeCity } from '../lib.mjs';
import { STOPS, chain, hours, names, portal, tidy } from './gyeongbuk-lib.mjs';

const unzip = (f, n) => execFileSync('unzip', ['-p', f, n], { maxBuffer: 1 << 28 }), zip = path.join(RAW, '15179692.csv');
const [head, ...rows] = parseCsv(unzip(zip, '*.csv')), at = n => head.indexOf(n), I = [at('노선ID'), at('노선명'), at('정류장순서'), at('정류장명')];
// 노선 현황: 번호, 대수, 하루 횟수, 구간, 배차간격
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gj-')), 'a.hwpx'); fs.writeFileSync(tmp, unzip(zip, '*.hwpx'));
const xml = unzip(tmp, 'Contents/section*.xml').toString('utf8'), info = new Map(); fs.rmSync(path.dirname(tmp), { recursive: true });
for (const tr of xml.match(/<hp:tr[ >][\s\S]*?<\/hp:tr>/g)) {
  const c = [...tr.matchAll(/<hp:tc[ >][\s\S]*?<\/hp:tc>/g)].map(m => [...m[0].matchAll(/<hp:t>([^<]*)/g)].map(t => t[1]).join('').trim());
  if (/^\d+$/.test(c[0]) && /^[\d-]+$/.test(c[1] || '') && /^\d+$/.test(c[3] || '')) info.set(c[1], { runs: +c[3], gap: +c[5] || 0 });
}
const M = names([35.55, 36.13, 128.9, 129.55], '경주'), G = new Map(), lost = new Map(), routes = [];
for (const r of rows) { const [id, no, n, name] = I.map(i => r[i]); if (!G.has(id)) G.set(id, { no, L: [] }); G.get(id).L.push([parseInt(n), name, n.includes('회차')]); }
const base = no => info.has(no) ? no : no.replace(/-\d+$/, ''), many = {}; for (const { no } of G.values()) many[base(no)] = (many[base(no)] || 0) + 1;
const seen = {};
for (const [id, { no, L }] of G) {
  L.sort((a, b) => a[0] - b[0]); const l = L.filter(q => q[1] && !q[1].includes('더미')), c = chain(l.map(q => q[1]), M), S = tidy(c.stops), b = base(no), i = info.get(b), k = seen[b] = (seen[b] ?? -1) + 1;
  for (const n of c.lost) lost.set(n, (lost.get(n) || 0) + 1);
  if (S.length < 2) continue;
  // 한 번호의 하루 횟수는 노선마다 고르게 나눈다(어느 갈래가 몇 번인지는 자료에 없다)
  const all = i?.runs ?? many[b], n = Math.floor(all / many[b]) + (k < all % many[b] ? 1 : 0); if (!n) continue;
  const h = hours(n, (i?.gap || 120) * many[b]), t = l.findIndex(q => q[2]), turn = t < 0 ? -1 : S.indexOf(c.stops[c.at[t]]);
  if (n < 6 && k) { const m = v => +v.slice(0, 2) * 60 + +v.slice(3) + k * 20 % 200, f = v => String(Math.floor(m(v) / 60)).padStart(2, '0') + ':' + String(m(v) % 60).padStart(2, '0'); h[0] = f(h[0]); h[1] = f(h[1]); }
  routes.push({ id, no: b, kind: b === '1000' ? 'airport' : /^(11|12|16)00$|^1150$/.test(b) ? 'express' : +b < 100 ? 'city' : 'rural', from: S[0].name, to: S.at(-1).name, ...(turn > 0 && { turn }), stops: S, wd: h, est: i ? many[b] > 1 ? ['hours', 'runs'] : ['hours'] : ['hours', 'runs'] });
}
writeCity('gyeongbuk', 'gyeongju', { city: '경북 경주시', sources: [portal(15179692, '경상북도 경주시_시내버스 노선별 현황', '2026-06-30', '정류장 순서, 하루 횟수, 배차간격. 첫차와 막차는 추정'), STOPS], routes });
console.log('자리를 모르는 이름', lost.size, [...lost].sort((a, b) => b[1] - a[1]).slice(0, 25).map(v => v.join(' ')).join(', '));
