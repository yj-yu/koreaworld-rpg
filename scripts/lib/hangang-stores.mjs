/**
 * lib/hangang-stores.mjs, 한강공원 편의점(실제 매장 위치) 매점 행. scripts/bake-bike-parks.mjs(슬롯 hanriver-ramen-kiosk 주인)와 scripts/bake-hangang-stores.mjs 가 같이 쓴다.
 *   입력: data/hangang/park-stores.json (Overture places, 한강공원 지점명이 붙은 편의점만; 운영 브랜드는 바뀌었을 수 있음).
 *   모델: hanriver-ramen-kiosk (4.9 x 2.9 m, 앞 = 로컬 +Z). 모양과 방향은 추정(estimated), 위치는 Overture 점에서 최대 8 m 안.
 *   규칙: 매장 사각형(+0.4 m) 귀퉁이와 변 중점이 건물(청크 풋프린트)이나 길(반폭 + 0.3 m)과 겹치면 8 m 안에서 가장 가까운 빈 자리로 옮기고,
 *     8 m 안에 빈 자리가 없거나 점 바로 옆(4 m 안)에 건물이 있으면 이미 매장 건물이 그려진 것으로 보고 뺀다. 땅 높낮이 0.6 m 넘으면 뺀다.
 *     방향 = 30 m 안 가장 가까운 길(산책로,자전거길 포함) 쪽. 같은 매장 10 m 안 중복은 하나만.
 *   mergeStores(rows): 추정 매점 행(hanriver-parks.json k) 중 실제 매장 15 m 안의 것은 빼고 실제 매장 행을 더한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { heightAt } from '../bake-props.mjs';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const HX = 2.46 + .4, HZ = 1.43 + .4, MOVE = 8, NEAR_BLDG = 4;
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + '_' + tz;
  if (!cache.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  return cache.get(k);
};
const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segN = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t; return [Math.hypot(x - qx, z - qz), qx, qz]; };
const polyDist = (x, z, p) => { if (pip(x, z, p)) return 0; let d = 1e9; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segN(x, z, p[j * 2], p[j * 2 + 1], p[i * 2], p[i * 2 + 1])[0]); return d; };
const near = (x, z) => {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), B = [], R = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ch = chunk(tx + a, tz + b); if (!ch) continue; for (const q of ch.buildings) B.push(q.pts); for (const r of ch.roads) R.push(r); }
  return { B, R };
};
// 30 m 안 가장 가까운 길 쪽을 보는 방향
const facing = (x, z, R) => {
  let fx = 0, fz = 1, best = 30;
  for (const r of R) for (let k = 2; k < r.pts.length; k += 2) { const [d, qx, qz] = segN(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); const e = d - r.w / 2; if (e < best && d > .05) { best = e; fx = (qx - x) / d; fz = (qz - z) / d; } }
  return Math.atan2(fx, fz);
};
const corners = (x, z, yaw) => {
  const ex = [Math.cos(yaw), -Math.sin(yaw)], ez = [Math.sin(yaw), Math.cos(yaw)];
  return [[0, 0], [HX, HZ], [HX, -HZ], [-HX, HZ], [-HX, -HZ], [HX, 0], [-HX, 0], [0, HZ], [0, -HZ]].map(([u, v]) => [x + ex[0] * u + ez[0] * v, z + ex[1] * u + ez[1] * v]);
};
const fits = (x, z, yaw, B, R) => {
  const pts = corners(x, z, yaw);
  if (B.some(q => pts.some(([px, pz]) => pip(px, pz, q)))) return null;
  for (const r of R) for (let k = 2; k < r.pts.length; k += 2) for (const [px, pz] of pts) if (segN(px, pz, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1])[0] < r.w / 2 + .3) return null;
  const hs = pts.map(([px, pz]) => heightAt(px, pz)), y0 = Math.min(...hs), y1 = Math.max(...hs);
  return y1 - y0 > .6 ? null : y0;
};

export function hangangStoreRows(log = () => {}) {
  const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/park-stores.json'), 'utf8')).rows;
  const rows = [], st = {};
  const inc = k => { st[k] = (st[k] || 0) + 1; };
  for (const p of src) {
    const x0 = (p.lon - O.lon) * O.kx, z0 = -(p.lat - O.lat) * O.kz, { B, R } = near(x0, z0);
    if (B.some(q => polyDist(x0, z0, q) < NEAR_BLDG)) { inc('storeBuildingDrawn'); log(`[hangang-stores] ${p.n}: 매장 건물이 이미 있음, 뺌`); continue; }
    let hit = null;
    for (let r = 0; r <= MOVE && !hit; r += 1) for (let a = 0, n = r ? Math.ceil(2 * Math.PI * r / 1.5) : 1; a < n && !hit; a++) {
      const x = x0 + r * Math.cos(2 * Math.PI * a / n), z = z0 + r * Math.sin(2 * Math.PI * a / n), yaw = facing(x, z, R), y = fits(x, z, yaw, B, R);
      if (y !== null) hit = [x, y, z, yaw, r];
    }
    if (!hit) { inc('noSpace'); log(`[hangang-stores] ${p.n}: ${MOVE} m 안 빈 자리 없음, 뺌`); continue; }
    if (rows.some(o => Math.hypot(o[0] - hit[0], o[2] - hit[2]) < 10)) { inc('dup'); continue; }
    rows.push([+hit[0].toFixed(2), +(hit[1] + .02).toFixed(2), +hit[2].toFixed(2), +hit[3].toFixed(3)]);
    inc('ok'); log(`[hangang-stores] ${p.n}: 배치 (${hit[4]} m 이동)`);
  }
  log('[hangang-stores] ' + JSON.stringify(st));
  return rows;
}
export const mergeStores = (old, real) => [...old.filter(r => !real.some(o => Math.hypot(o[0] - r[0], o[2] - r[2]) < 15)), ...real];
