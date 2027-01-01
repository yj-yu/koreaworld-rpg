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
import { decodeChunk } from '../src/chunk-decode.js';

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
  let best = null, bd = 30;
  const seen = new Set();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ri, si] of grid.get(key(Math.floor(p[0] / G) + i, Math.floor(p[1] / G) + j)) || []) {
    if (seen.has(ri * 1e5 + si)) continue; seen.add(ri * 1e5 + si);
    // 길 처음,끝 꼭짓점(터널에서 끊긴 길의 끝)이 먼저, 없으면 바깥 방향 40도 안의 길 중간 꼭짓점 (+5 m 벌점).
    // mapRoads(manifest)는 고치지 않는다: 중간 꼭짓점에 붙으면 런타임 그래프에서만 그 자리가 교차점이 된다.
    // (manifest에 꼭짓점을 끼우면 traffic-drive 표본이 크게 흔들림: 노량진 이탈 1.2 -> 5%)
    const r = roads[ri];
    for (const vi of [si, si + 2]) {
      const x = r[vi], z = r[vi + 1], end = vi == 2 || vi + 2 >= r.length;
      const d = Math.hypot(x - p[0], z - p[1]), s = ((x - p[0]) * ux + (z - p[1]) * uz) / ul;
      let sc;
      if (end) sc = d + (s < -3 ? 8 : 0); // 터널 안쪽(뒤) 점은 벌점 (덮인 구간이 OSM 터널보다 길게 잡힌 곳은 길 끝이 안쪽에 있음)
      else if (s > 2 && s > d * .76) sc = d + 5; else continue;
      if (sc < bd) { bd = sc; best = [x, z, ri, vi]; }
    }
  }
  return best;
};
// 길 끝이 30 m 밖이면(터널 앞 짧은 구간이 mapRoads에서 빠진 곳) 청크 차도(c <= 4)를 따라 바깥으로 300 m까지 걸으며 mapRoads 꼭짓점(8 m 안)을 찾는다
const CG = 25, cg = new Map();
for (const f of fs.readdirSync(path.join(ROOT, 'public/chunks'))) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const raw = fs.readFileSync(path.join(ROOT, 'public/chunks', f));
  for (const r of decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)).roads) {
    if (r.c > 4) continue;
    for (let i = 2; i + 1 < r.pts.length; i += 2) {
      const sg = [r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1]];
      for (let gi = Math.floor(Math.min(sg[0], sg[2]) / CG); gi <= Math.floor(Math.max(sg[0], sg[2]) / CG); gi++)
        for (let gj = Math.floor(Math.min(sg[1], sg[3]) / CG); gj <= Math.floor(Math.max(sg[1], sg[3]) / CG); gj++) { const k = key(gi, gj); (cg.get(k) || cg.set(k, []).get(k)).push(sg); }
    }
  }
}
const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };
const vgrid = new Map();
roads.forEach((r, ri) => { if (r[0] <= 4) for (let i = 2; i + 1 < r.length; i += 2) { const k = key(Math.floor(r[i] / CG), Math.floor(r[i + 1] / CG)); (vgrid.get(k) || vgrid.set(k, []).get(k)).push([r[i], r[i + 1], ri, i]); } });
function walk(p, q) {
  let ud = [p[0] - q[0], p[1] - q[1]]; const l0 = Math.hypot(...ud) || 1; ud = [ud[0] / l0, ud[1] / l0];
  const path = []; let tip = p, L = 0;
  for (let k = 0; k < 80 && L < 300; k++) {
    let best = null, bs = .5;
    for (const sg of cg.get(key(Math.floor(tip[0] / CG), Math.floor(tip[1] / CG))) || []) {
      if (segD(tip[0], tip[1], sg) > (k ? 2.5 : 7)) continue;
      for (const [a, b] of [[[sg[0], sg[1]], [sg[2], sg[3]]], [[sg[2], sg[3]], [sg[0], sg[1]]]]) {
        const vx = b[0] - a[0], vz = b[1] - a[1], vl = Math.hypot(vx, vz) || 1, ahead = (b[0] - tip[0]) * ud[0] + (b[1] - tip[1]) * ud[1];
        if ((vx * ud[0] + vz * ud[1]) / vl > .8 && ahead > bs) { bs = ahead; best = b; }
      }
    }
    if (!best) return null;
    const d = Math.hypot(best[0] - tip[0], best[1] - tip[1]);
    ud = [(best[0] - tip[0]) / d, (best[1] - tip[1]) / d]; tip = best; L += d; path.push([Math.round(best[0]), Math.round(best[1])]);
    // 지나온 선분 둘레 8 m 안의 mapRoads 꼭짓점
    let hit = null, hd = 8;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of vgrid.get(key(Math.floor(tip[0] / CG) + i, Math.floor(tip[1] / CG) + j)) || []) { const e = Math.hypot(v[0] - tip[0], v[1] - tip[1]); if (e < hd) { hd = e; hit = v; } }
    if (hit) return { v: [hit[0], hit[1], hit[2], hit[3]], path };
  }
  return null;
}
let nWalk = 0;
const added = [];
let skipped = 0;
for (const it of items) {
  if ((it.t != 2 && it.t != 4) || it.P.length < 2) continue;
  const P = it.P.slice();
  let a = snap(P[0], P[1]), z = snap(P.at(-1), P.at(-2));
  // 이촌 지하차도 서행. 가장 가까운 지상 차로는 21 m 북쪽 이촌동 출구다.
  // NGII A2 579/580, 583/584, 585/586 (A2238C800, VWorld) 두 차로의
  // 가운데를 따라 실제 분기점에서 열린 진입로로 잇는다. 주행 폭은 갓길 제외 추정.
  const ichon = it.t === 4 && P[0][0] === -959.7 && P[0][1] === 5187 && P.at(-1)[0] === -1037.4;
  if (ichon) {
    const ri = roads.findIndex(r => r[0] === 0 && r.at(-2) === -781 && r.at(-1) === 5268);
    const ramp = items.find(r => r.t === 3 && r.P[0][0] === P[0][0] && r.P[0][1] === P[0][1]);
    if (ri < 0 || !ramp) throw Error('이촌 지하차도 동쪽 분기점 누락');
    a = [-781, 5268, ri];
    P.unshift([-835,5243], ramp.P.at(-1));
  }
  if (!a) { const w = walk(P[0], P[1]); if (w) { a = w.v; P.unshift(...w.path.reverse()); nWalk++; } }
  if (!z) { const w = walk(P.at(-1), P.at(-2)); if (w) { z = w.v; P.push(...w.path); nWalk++; } }
  if (!a || !z || a[2] === z[2] && Math.hypot(a[0] - z[0], a[1] - z[1]) < 1) { skipped++; continue; }
  const ra = roads[a[2]], rz = roads[z[2]], cls = Math.min(ra[0], rz[0]), w = ichon ? 8 : Math.min(ra[1], rz[1]);
  const pts = [a[0], a[1]];
  for (const p of P) { const x = Math.round(p[0]), y = Math.round(p[1]); if (Math.hypot(x - pts.at(-2), y - pts.at(-1)) > 3) pts.push(x, y); }
  if (Math.hypot(z[0] - pts.at(-2), z[1] - pts.at(-1)) < 3) pts.length -= 2;
  pts.push(z[0], z[1]);
  added.push([cls, w + .25, ...pts]); // 폭 소수 .25 = 터널 차로 표시 (tunnels.js가 이 간선에만 터널 노면을 단다)
}
console.log(`[tunnel-map-roads] ${added.length} tunnel and underpass roads for the traffic graph (${nWalk} ends reached along chunk roads), ${skipped} without a road at both ends`);
if (!process.argv.includes('--check')) fs.writeFileSync(path.join(ROOT, 'public/data/tunnel-roads.json'), JSON.stringify(added));
