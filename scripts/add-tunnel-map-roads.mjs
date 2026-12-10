#!/usr/bin/env node
// 터널,지하차도 차로를 교통 그래프에 잇는다: public/data/tunnel-roads.json (mapRoads와 같은 [등급, 폭, x0, z0, ...] 줄)
// src/lazy-entry.js가 교통 관리자를 만들 때 manifest.mapRoads 뒤에 붙인다 (manifest를 고치지 않아 다른 시험의 교통 표본은 그대로).
// mapRoads는 build-seoul-25gu.mjs가 터널 구간을 빼고 만들어 터널 앞에서 도로가 끊겼고, AI 차량이 터널로 들어가지 못했다.
// public/data/road-structures.bin의 산악 터널(type 2)과 지하차도 덮인 구간(type 4) 경로를 양 끝 20 m 안의 mapRoads 꼭짓점에
// 정확히 붙여(같은 4 m 칸을 나눠 교통 그래프 교차점이 됨) 덧붙인다. 등급,폭은 붙는 길에서 가져온다.
// 청크,manifest를 새로 구운 뒤와 snap-map-roads.mjs 뒤에 다시 돌린다.
// 노면 높이는 런타임에 public/structs/tunnels.js가 이 길 위 차량에 터널 노면을 준다(edge.tun).
// Usage: node scripts/add-tunnel-map-roads.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAN = path.join(ROOT, 'public/chunks/manifest.json');
const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const roads = man.mapRoads;

const b = fs.readFileSync(path.join(ROOT, 'public/data/road-structures.bin')), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
const items = [];
for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
  const t = dv.getUint8(o), m = dv.getUint16(o + 2, true), P = [];
  o += 4;
  for (let i = 0; i < m; i++, o += 10) P.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]);
  items.push({ t, P });
}
// mapRoads 선분 격자 (c <= 4: 교통 그래프가 쓰는 등급). 터널 끝은 25 m 안의 길 끝 꼭짓점(터널에서 끊긴 길)에 붙인다
const G = 25, grid = new Map(), key = (i, j) => i * 100003 + j;
roads.forEach((r, ri) => {
  if (r[0] <= 4) for (let i = 2; i + 3 < r.length; i += 2) {
    const x0 = Math.min(r[i], r[i + 2]), x1 = Math.max(r[i], r[i + 2]), z0 = Math.min(r[i + 1], r[i + 3]), z1 = Math.max(r[i + 1], r[i + 3]);
    for (let gi = Math.floor(x0 / G); gi <= Math.floor(x1 / G); gi++) for (let gj = Math.floor(z0 / G); gj <= Math.floor(z1 / G); gj++) { const k = key(gi, gj); (grid.get(k) || grid.set(k, []).get(k)).push([ri, i]); }
  }
});
const snap = (p, q) => {
  // 바깥 방향(p에서 q 반대)으로 이어지는 길 우선: 18 m 안 (뒤쪽 점은 8 m 벌점)
  const ux = p[0] - q[0], uz = p[1] - q[1], ul = Math.hypot(ux, uz) || 1;
  let best = null, bd = 25;
  const seen = new Set();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ri, si] of grid.get(key(Math.floor(p[0] / G) + i, Math.floor(p[1] / G) + j)) || []) {
    if (seen.has(ri * 1e5 + si)) continue; seen.add(ri * 1e5 + si);
    // 끝점만: 길 처음,끝 꼭짓점 (터널에서 끊긴 길의 끝). 길 중간에 꼭짓점을 끼우면 기존 간선이 갈라져 교통 흐름이 바뀐다(노량진 이탈 1.2 -> 5%)
    const r = roads[ri], first = si == 2, last = si + 4 >= r.length;
    if (!first && !last) continue;
    const t = first && (!last || Math.hypot(r[2] - p[0], r[3] - p[1]) < Math.hypot(r.at(-2) - p[0], r.at(-1) - p[1])) ? 0 : 1, x = t ? r[si + 2] : r[si], z = t ? r[si + 3] : r[si + 1];
    const d = Math.hypot(x - p[0], z - p[1]), s = ((x - p[0]) * ux + (z - p[1]) * uz) / ul;
    const sc = d + (s < -3 ? 8 : 0); // 터널 안쪽(뒤) 점은 벌점 (덮인 구간이 OSM 터널보다 길게 잡힌 곳은 길 끝이 안쪽에 있음)
    if (sc < bd) { bd = sc; best = [Math.round(x), Math.round(z), ri, si, t]; }
  }
  return best;
};
const added = [];
let skipped = 0;
for (const it of items) {
  if ((it.t != 2 && it.t != 4) || it.P.length < 2) continue;
  const P = it.P, a = snap(P[0], P[1]), z = snap(P.at(-1), P.at(-2));
  if (!a || !z || a[2] === z[2] && Math.hypot(a[0] - z[0], a[1] - z[1]) < 1) { skipped++; continue; }
  const ra = roads[a[2]], rz = roads[z[2]], cls = Math.min(ra[0], rz[0]), w = Math.min(ra[1], rz[1]);
  const pts = [a[0], a[1]];
  for (const p of P) { const x = Math.round(p[0]), y = Math.round(p[1]); if (Math.hypot(x - pts.at(-2), y - pts.at(-1)) > 3) pts.push(x, y); }
  if (Math.hypot(z[0] - pts.at(-2), z[1] - pts.at(-1)) < 3) pts.length -= 2;
  pts.push(z[0], z[1]);
  added.push([cls, w + .25, ...pts]); // 폭 소수 .25 = 터널 차로 표시 (tunnels.js가 이 간선에만 터널 노면을 단다)
}
console.log(`[tunnel-map-roads] ${added.length} tunnel and underpass roads for the traffic graph, ${skipped} without a road at both ends`);
if (!process.argv.includes('--check')) fs.writeFileSync(path.join(ROOT, 'public/data/tunnel-roads.json'), JSON.stringify(added));
