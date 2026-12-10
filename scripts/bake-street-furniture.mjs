#!/usr/bin/env node
/**
 * bake-street-furniture.mjs, 실제 벤치,휴지통,공중화장실 위치(OSM, Overture)에 소품을 굽는다(public/chunks/bake.json, 런타임 JS 0 B).
 *   입력: raw/overture/street-furniture.json (scripts/fetch-overture-street-furniture.py, base/infrastructure class bench|waste_basket|toilets, ODbL, 실내,지하 제외).
 *   슬롯: 벤치 = park-bench-illustrative-front-stretcher-gussets-vc(148, E 키로 앉기 가능), 휴지통 = park-litter-bin-illustrative-service-hinges(58),
 *         화장실 = public-toilet(150, scripts/gen-public-toilet-glb.mjs, 모양은 일반형 예시).
 *   규칙: 점이 건물(청크 풋프린트) 안이면 뺌(실내,건물 자체). 차도(c <= 5) 안이면 가장자리 밖(반폭 + 여유)으로 밀고, 보행로(c 6,7) 위면 가장자리로 비킴.
 *     방향 = 20 m 안 가장 가까운 길(보행로 포함) 쪽을 봄(벤치 앉는 쪽, 휴지통 투입구, 화장실 출입구). OSM direction 태그가 있으면 그것.
 *     화장실은 6 x 4 m 사각형 귀퉁이까지 건물,길과 떨어져야 하고 땅 높낮이 0.6 m 이하. 같은 종류 1.5 m 안 중복은 하나만.
 *   방향,모양은 추정(estimated), 위치는 OSM 점 그대로(밀어낸 경우 최대 수 m).
 * 사용: node scripts/bake-street-furniture.mjs [--check] [--stats]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/street-furniture.json');
if (!fs.existsSync(RAW)) { console.log('[bake-street-furniture] raw/overture/street-furniture.json 없음, python3 scripts/fetch-overture-street-furniture.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const SLOT = { bench: 'park-bench-illustrative-front-stretcher-gussets-vc', waste_basket: 'park-litter-bin-illustrative-service-hinges', toilets: 'public-toilet' };
// 반폭(로컬 X), 반깊이(로컬 Z): 길과 떨어질 거리 판정용
const SIZE = { bench: [.9, .34], waste_basket: [.3, .23], toilets: [3.05, 2.05] };
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + '_' + tz;
  if (!cache.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  return cache.get(k);
};
const pipF = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
// 선분 최근접점: [거리, 최근접 x, z]
const segN = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t; return [Math.hypot(x - qx, z - qz), qx, qz]; };
const near = (x, z) => {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), B = [], R = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ch = chunk(tx + a, tz + b); if (!ch) continue; for (const q of ch.buildings) B.push(q.pts); for (const r of ch.roads) R.push(r); }
  return { B, R };
};
const DIR = { N: 0, NNE: 22.5, NE: 45, ENE: 67.5, E: 90, ESE: 112.5, SE: 135, SSE: 157.5, S: 180, SSW: 202.5, SW: 225, WSW: 247.5, W: 270, WNW: 292.5, NW: 315, NNW: 337.5 };
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8')).rows;
const out = { bench: [], waste_basket: [], toilets: [] }, st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
for (const p of raw) {
  const kind = p.c; if (!out[kind]) continue;
  let x = (p.lon - O.lon) * O.kx, z = -(p.lat - O.lat) * O.kz;
  const { B, R } = near(x, z);
  if (p.area && kind === 'toilets') { inc(kind + ':area'); continue; }  // 화장실 건물 면은 이미 청크 건물
  if (B.some(q => pipF(x, z, q))) { inc(kind + ':inBuilding'); continue; }
  const [hx, hz] = SIZE[kind], rad = kind === 'toilets' ? hz : hz + .1;
  // 차도,보행로에서 밀어내기(두 번까지)
  let ok = true;
  for (let it = 0; it < 3; it++) {
    let worst = null;
    for (const r of R) {
      const need = r.w / 2 + (r.c <= 5 ? rad + .5 : rad + .15);
      for (let k = 2; k < r.pts.length; k += 2) { const [d, qx, qz] = segN(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); if (d < need && (!worst || need - d > worst[0])) worst = [need - d, qx, qz, d]; }
    }
    if (!worst) break;
    if (it === 2 || worst[0] > (kind === 'toilets' ? 4 : 6)) { ok = false; break; }
    const [push, qx, qz, d] = worst, ux = d > .01 ? (x - qx) / d : 1, uz = d > .01 ? (z - qz) / d : 0;
    x += ux * (push + .05); z += uz * (push + .05);
  }
  if (!ok) { inc(kind + ':road'); continue; }
  if (B.some(q => pipF(x, z, q))) { inc(kind + ':inBuilding2'); continue; }
  // 방향: OSM direction, 아니면 20 m 안 가장 가까운 길 쪽
  let fx = 0, fz = 1, best = 20;
  if (p.dir && (DIR[p.dir] !== undefined || isFinite(+p.dir))) { const a = (DIR[p.dir] ?? +p.dir) * Math.PI / 180; fx = Math.sin(a); fz = -Math.cos(a); best = -1; }
  else for (const r of R) for (let k = 2; k < r.pts.length; k += 2) { const [d, qx, qz] = segN(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); const e = d - r.w / 2; if (e < best && d > .05) { best = e; fx = (qx - x) / d; fz = (qz - z) / d; } }
  const yaw = Math.atan2(fx, fz); // 로컬 +Z(앞) → (fx, fz)
  const ex = [Math.cos(yaw), -Math.sin(yaw)], ez = [fx, fz];
  if (kind === 'toilets') {
    const at = (u, v) => [x + ex[0] * u + ez[0] * v, z + ex[1] * u + ez[1] * v];
    const pts = [[0, 0], [hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz], [hx, 0], [-hx, 0], [0, hz], [0, -hz]].map(([u, v]) => at(u, v));
    let bad = B.some(q => pts.some(([px, pz]) => pipF(px, pz, q)));
    if (!bad) for (const r of R) { for (let k = 2; k < r.pts.length && !bad; k += 2) for (const [px, pz] of pts) if (segN(px, pz, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1])[0] < r.w / 2 + .2) { bad = true; break; } if (bad) break; }
    if (bad) { inc(kind + ':footprint'); continue; }
    const hs = pts.map(([px, pz]) => heightAt(px, pz)), y0 = Math.min(...hs), y1 = Math.max(...hs);
    if (y1 - y0 > .6) { inc(kind + ':slope'); continue; }
    if (out[kind].some(o => Math.hypot(o[0] - x, o[2] - z) < 8)) { inc(kind + ':dup'); continue; }
    out[kind].push([x, y0 + .02, z, yaw]);
  } else {
    if (out[kind].some(o => Math.hypot(o[0] - x, o[2] - z) < 1.5)) { inc(kind + ':dup'); continue; }
    out[kind].push([x, heightAt(x, z), z, yaw]);
  }
  inc(kind + ':ok');
}
console.log('[bake-street-furniture]', JSON.stringify(st));
// 런타임 슬롯 상한 200(반경 400 m) 확인
for (const [k, rows] of Object.entries(out)) {
  const G = new Map(); for (const [x, , z] of rows) { const g = Math.floor(x / 400) + ',' + Math.floor(z / 400); G.set(g, (G.get(g) || 0) + 1); }
  let worst = 0; for (const [x, , z] of rows) { let n = 0; const gx = Math.floor(x / 400), gz = Math.floor(z / 400); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += G.get((gx + a) + ',' + (gz + b)) || 0; worst = Math.max(worst, n); }
  console.log(`[bake-street-furniture] ${k}: ${rows.length}개, 1.2 km 칸 최대 ${worst}`);
}
if (process.argv.includes('--stats')) process.exit(0);
for (const k of Object.keys(out)) console.log('[bake-street-furniture]', k, JSON.stringify(bakeSlot(SLOT[k], out[k]) ?? {}));
