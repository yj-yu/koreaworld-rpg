#!/usr/bin/env node
// OpenStreetMap의 버스 노선 관계(ODbL)를 받는다: 광주, 순천, 광양, 익산은 정류장 차례가 이미 그려져 있다 → raw/bus/osm-jeolla.json
// 아래 곳의 작은 상자를 지나는 노선만 모은다. 이미 받은 상자는 건너뛴다: node scripts/bus/cities/jeolla-osm.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAW } from '../lib.mjs';

const API = 'https://www.openstreetmap.org/api/0.6/', F = path.join(RAW, 'osm-jeolla.json');
const AT = `35.146,126.915 35.153,126.85 35.165,126.909 35.16,126.879 35.137,126.792 35.219,126.85 35.213,126.875 35.175,126.915 35.19,126.82 35.21,126.80 35.12,126.87 35.134,126.90 35.13,126.95 35.09,126.89 35.105,126.90
35.18,126.94 35.20,126.90 35.23,126.84 35.115,126.93 35.06,126.99 35.15,126.93 35.09,126.80 35.22,126.93 35.135,126.857 35.175,126.86 35.17,126.77 35.23,126.77 35.02,126.79 35.065,126.985
34.947,127.49 34.955,127.52 34.93,127.50 34.97,127.48 34.925,127.55 34.94,127.70 34.975,127.585 34.915,127.655 35.94,126.947 35.96,126.96 35.835,127.13 34.76,127.66 34.80,126.41 35.965,126.72 35.32,126.985`.trim().split(/\s+/).map(s => s.split(',').map(Number));
const get = u => { for (let i = 0; i < 5; i++) try { return execFileSync('curl', ['-sSf', '-m', '60', '-A', 'bus-route-tool/1.0', API + u], { maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8'); } catch { /* 연결이 끊기면 다시 */ } throw Error('못 받음 ' + u); };
const un = s => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const tags = b => Object.fromEntries([...b.matchAll(/<tag k="([^"]*)" v="([^"]*)"/g)].map(m => [m[1], un(m[2])]));
const D = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : { done: [], routes: {}, nodes: {} };
const save = () => fs.writeFileSync(F, JSON.stringify(D));
for (const [la, lo] of AT) {
  const k = la + ',' + lo; if (D.done.includes(k)) continue;
  const d = .0025, x = get(`map?bbox=${(lo - d).toFixed(4)},${(la - d).toFixed(4)},${(lo + d).toFixed(4)},${(la + d).toFixed(4)}`); let n = 0;
  for (const [, id, b] of x.matchAll(/<relation id="(\d+)"[^>]*>([\s\S]*?)<\/relation>/g)) {
    const t = tags(b); if (t.type !== 'route' || t.route !== 'bus' || D.routes[id]) continue;
    const m = [...b.matchAll(/<member type="(\w+)" ref="(\d+)" role="([^"]*)"/g)].map(q => [q[1][0], q[2], q[3]]);
    D.routes[id] = { t, m }; n++;
  }
  D.done.push(k); save(); console.log(k, '새 노선', n, '모두', Object.keys(D.routes).length);
}
const need = [...new Set(Object.values(D.routes).flatMap(r => r.m.filter(m => m[0] === 'n').map(m => m[1])))].filter(i => !D.nodes[i]);
for (let i = 0; i < need.length; i += 600) {
  for (const [, id, la, lo, b] of get('nodes?nodes=' + need.slice(i, i + 600).join(',')).matchAll(/<node id="(\d+)"[^>]*? lat="([^"]*)" lon="([^"]*)"(?:\/>|>([\s\S]*?)<\/node>)/g)) D.nodes[id] = [+la, +lo, tags(b || '')];
  save();
}
console.log('노선', Object.keys(D.routes).length, '정류장', Object.keys(D.nodes).length);
