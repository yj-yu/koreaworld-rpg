#!/usr/bin/env node
/**
 * build-korea-bus-stops.mjs, 서울 밖 전국 버스정류장 자리를 16 km 타일 public/korea/bs_{gx}_{gz}.json으로 만든다.
 *   입력: data/bus/official/stops.tsv.gz (국토교통부 전국 버스정류장 위치정보, 한국교통안전공단 버스정류장정보, 이용허락범위 제한 없음),
 *         data/bus/official/osm-stops.tsv.gz (OSM via Overture 2026-11-18.0, ODbL). 공식 정류장이 60 m 안에 없는 곳만 OSM으로 채운다.
 *         data/bus/routes의 평창군, 세종시, 양산시, 밀양시 정류장과 노선별 정차 순서(이용허락범위 제한 없음). 기존 표지에서 60 m 이상 떨어진 곳만 보완한다.
 *   서울(청크가 있는 곳), 북한(대략 군사분계선 북쪽), 규슈는 뺀다.
 *   자리, 방향: scripts/lib/bus-place.mjs. 정류장 점을 25 m 안 도로 옆 쉘터 자리로 옮기고, 도로가 없거나 쉘터가 차도에 걸리면 뺀다.
 *   노선 자료(data/bus/routes)가 1.5 km 안에 있는 곳은 그 노선이 서는 정류장만 둔다. 그 둘레에는 자료의 버스만 다니므로, 다른 정류장은 기다려도 버스가 오지 않는다
 *   (단순화: 실제로는 있지만 노선을 아직 모르는 정류장도 빠진다). 노선 자료가 없는 동네는 모두 둔다.
 *   런타임: public/props-ext/korea-stops.js가 가까운 타일을 받아 scene.userData.xs(쉘터 자리 후보)로 넘긴다.
 *   출력 타일: [[쉘터 x, z, tx, tz, 이름, 정류장 번호, 노선 "r1;r2"]] (x,z 0.1 m, tx,tz 0.001), 타일 목록은 public/data/korea-bus-stops.json { k }.
 *   노선 칸은 OSM에 적힌 번호뿐이다. 실제 노선은 public/bus 타일(scripts/bake-bus.mjs)에 있다.
 * 사용: node scripts/build-korea-bus-stops.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { localMarkers } from './bus/local-markers.mjs';
import { nationalStops } from './bus/lib.mjs';
import { PASS, placeStop } from './lib/bus-place.mjs';
import { xz } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/korea'), IDX = path.join(ROOT, 'public/data/korea-bus-stops.json'), CHECK = process.argv.includes('--check');
const seoulChunk = new Set(fs.readdirSync(path.join(ROOT, 'public/chunks')).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4)));
const st = {}, inc = k => { st[k] = (st[k] || 0) + 1; }, T = new Map(), near = new Map(), NEAR = 60;
const cell = v => Math.floor(v / NEAR);
const add = (x, z, r) => { const k = Math.floor(x / 16000) + '_' + Math.floor(z / 16000); if (!T.has(k)) T.set(k, []); T.get(k).push(r); };
// 노선이 서는 자리: 15 m 격자(서는 곳인가)와 1.5 km 격자(노선 자료가 있는 동네인가)
const HIT = 15, AREA = 1500, sites = new Map(), towns = new Map();
const put = (M, w, x, z) => { const k = Math.floor(x / w) + ',' + Math.floor(z / w); M.has(k) ? M.get(k).push([x, z]) : M.set(k, [[x, z]]); };
const within = (M, w, x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of M.get(Math.floor(x / w) + a + ',' + (Math.floor(z / w) + b)) || []) if (Math.hypot(q[0] - x, q[1] - z) < w) return true; return false; };
const ROUTES = path.join(ROOT, 'data/bus/routes'), seen = new Set();
for (const g of fs.readdirSync(ROUTES)) for (const f of fs.readdirSync(path.join(ROUTES, g))) {
  if (!f.endsWith('.json')) continue;
  const j = JSON.parse(fs.readFileSync(path.join(ROUTES, g, f), 'utf8')), used = new Set(j.routes.flatMap(r => r.stops));
  for (const i of used) {
    const [, name, lat, lon] = j.stops[i];
    if (PASS.test(name)) continue;
    const k = lat + ',' + lon; if (seen.has(k)) continue; seen.add(k);
    const [x, z] = xz(lon, lat), p = placeStop(x, z), q = typeof p === 'string' ? { x, z } : p;
    put(sites, HIT, q.x, q.z); put(towns, AREA, q.x, q.z);
  }
}
const noBus = (x, z) => !within(sites, HIT, x, z) && within(towns, AREA, x, z);
for (const s of nationalStops()) {
  if (PASS.test(s.name)) { inc('pass'); continue; }
  const [x, z] = xz(s.lon, s.lat);
  if (seoulChunk.has(Math.floor(x / 500) + '_' + Math.floor(z / 500))) { inc('seoul'); continue; }
  const p = placeStop(x, z);
  if (typeof p === 'string') { inc(p); continue; }
  if (noBus(p.x, p.z)) { inc('noRoute'); continue; }
  const g = cell(p.x) + ',' + cell(p.z), row = [Math.round(p.x * 10), Math.round(p.z * 10), Math.round(p.tx * 1000), Math.round(p.tz * 1000), s.name, s.ars, ''], N = near.get(g) || near.set(g, []).get(g);
  // 이름만 다른 같은 자리(시군 경계의 겹친 목록)는 하나만
  if (N.some(q => Math.hypot(q[0] - row[0], q[1] - row[1]) < 60)) { inc('same'); continue; }
  N.push(row); add(x, z, row); inc('official');
}
for (const l of zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'data/bus/official/osm-stops.tsv.gz'))).toString('utf8').trimEnd().split('\n')) {
  const f = l.split('\t'), r = [+f[0], +f[1], +f[2], +f[3], f[4], f[5] || '', f[6] || ''], x = r[0] / 10, z = r[1] / 10;
  // Filter before merging too: a closed point must not donate route numbers.
  if (PASS.test(r[4])) { inc('osmPass'); continue; }
  let twin = null;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of near.get(cell(x) + a + ',' + (cell(z) + b)) || []) { const d = Math.hypot(q[0] - r[0], q[1] - r[1]); if (d < NEAR * 10 && (!twin || d < twin[0])) twin = [d, q]; }
  if (twin) { if (r[6] && !twin[1][6] && twin[1][2] * r[2] + twin[1][3] * r[3] > 0) twin[1][6] = r[6]; inc('osmTwin'); continue; }
  if (noBus(x, z)) { inc('osmNoRoute'); continue; }
  add(x, z, r); inc('osm');
}
// Keep official and OSM placements intact. The route data only fills gaps.
for (const { x, z, row } of localMarkers(ROUTES, T, seoulChunk)) {
  add(x, z, row);
  inc('local');
}
const keys = [...T.keys()].sort(), want = new Map(keys.map(k => [`bs_${k}.json`, JSON.stringify(T.get(k).sort((a, b) => a[0] - b[0] || a[1] - b[1]))]));
let diff = 0, bytes = 0, top = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) if (!want.has(f)) { diff++; if (!CHECK) fs.unlinkSync(path.join(DIR, f)); }
for (const [f, s] of want) { bytes += s.length; top = Math.max(top, s.length); const p = path.join(DIR, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) { diff++; if (!CHECK) fs.writeFileSync(p, s); } }
const idx = JSON.stringify({ src: '국토교통부 전국 버스정류장 위치정보 2026-11-09, 한국교통안전공단 버스정류장정보 2026-07-16, OSM via Overture 2026-11-18.0 (ODbL), 평창군, 세종시, 양산시, 밀양시 노선별 정류장 (data/bus/routes)', k: keys.flatMap(k => k.split('_').map(Number)) });
if (!fs.existsSync(IDX) || fs.readFileSync(IDX, 'utf8') !== idx) { diff++; if (!CHECK) fs.writeFileSync(IDX, idx); }
console.log('[korea-bus-stops]', JSON.stringify(st), `타일 ${keys.length}, ${(bytes / 1e6).toFixed(1)} MB, 가장 큰 타일 ${(top / 1e3).toFixed(0)} KB`);
if (CHECK) { if (diff) { console.log(`[korea-bus-stops] --check: 다른 파일 ${diff}`); process.exit(1); } console.log('[korea-bus-stops] --check 같음'); }
