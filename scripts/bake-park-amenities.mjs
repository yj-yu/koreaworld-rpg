#!/usr/bin/env node
/**
 * bake-park-amenities.mjs, 실제 음수대,분수,안내판,이정표,수거함,우체통 위치(OSM, Overture)에 소품을 굽는다(public/chunks/bake.json, 런타임 JS 0 B).
 *   입력: raw/overture/park-amenities.json (scripts/fetch-overture-park-amenities.py, base/infrastructure drinking_water|fountain|information, ODbL, 실내,지하 제외).
 *   슬롯: 음수대 = park-drinking-fountain-illustrative-drain-grid(43), 안내판(board,map) = park-trail-sign-illustrative-frame-fasteners(102),
 *         이정표(guidepost) = seoul-trail-waymarker-illustrative-vc(143), 분수 = plaza-fountain-round|rect(scripts/gen-facility-props.mjs),
 *         의류수거함 = clothes-bin, 분리수거함 = recycling-bins(scripts/gen-shop-alley-props.mjs), 우체통 = seoul-postbox(27).
 *   분수: OSM 면이면 크기를 면에 맞춤(둥근형 반지름 = 넓이 원 반지름, 가로세로비 1.6 넘으면 네모형을 긴 축으로), 점이면 반지름 2.4 m 둥근형.
 *     수반이 건물,차도(c <= 5)에 걸리거나 땅 높낮이 0.6 m 넘으면 뺀다.
 *   나머지 규칙은 bake-street-furniture.mjs와 같다(건물 안 제외, 길에서 밀어내기, 가까운 길 쪽을 봄). 모양,방향은 추정(estimated).
 * 사용: node scripts/bake-park-amenities.mjs [--check] [--stats]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/park-amenities.json');
if (!fs.existsSync(RAW)) { console.log('[bake-park-amenities] raw/overture/park-amenities.json 없음, python3 scripts/fetch-overture-park-amenities.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const SLOT = { drinking_water: 'park-drinking-fountain-illustrative-drain-grid', information: 'park-trail-sign-illustrative-frame-fasteners', guidepost: 'seoul-trail-waymarker-illustrative-vc', clothes_bin: 'clothes-bin', recycling: 'recycling-bins', post_box: 'seoul-postbox', round: 'plaza-fountain-round', rect: 'plaza-fountain-rect' };
// 반폭(로컬 X), 반깊이(로컬 Z): 길과 떨어질 거리 판정용
const SIZE = { drinking_water: [.26, .23], information: [.34, .1], guidepost: [.1, .1], clothes_bin: [.6, .4], recycling: [1.7, .6], post_box: [.24, .26] };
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
const clear = []; // 분수 둘레 나무 제외 원(public/data/landmark-tree-clear.json, 워커 수목 배치가 읽음)
function fountain(p, x, z, B, R) {
  let k = 'round', yaw = 0, sx = .8, sz = .8, hx = 2.4, hz = 2.4;
  if (p.ring) {
    const q = p.ring.slice(0, -1).map(([lo, la]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]);
    let A = 0, cx = 0, cz = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const c = q[j][0] * q[i][1] - q[i][0] * q[j][1]; A += c; cx += (q[j][0] + q[i][0]) * c; cz += (q[j][1] + q[i][1]) * c; }
    if (Math.abs(A) < 1e-6) return inc('fountain:degenerate'); cx /= 3 * A; cz /= 3 * A; A = Math.abs(A) / 2; x = cx; z = cz;
    // 주축(PCA)과 그 축의 길이
    let sxx = 0, szz = 0, sxz = 0; for (const [a, b] of q) { sxx += (a - x) ** 2; szz += (b - z) ** 2; sxz += (a - x) * (b - z); }
    const th = .5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [a, b] of q) { const u = (a - x) * ux + (b - z) * uz, v = -(a - x) * uz + (b - z) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const L = u1 - u0, W = v1 - v0;
    if (L / W > 1.6 && W >= 2) { k = 'rect'; hx = L * .45; hz = W * .45; sx = hx / 3; sz = hz / 2; yaw = Math.atan2(uz, ux) * -1; x += ux * (u0 + u1) / 2 - uz * (v0 + v1) / 2; z += uz * (u0 + u1) / 2 + ux * (v0 + v1) / 2; }
    else { const r = Math.min(12, Math.max(1.2, Math.sqrt(A / Math.PI) * .95)); sx = sz = r / 3; hx = hz = r; }
  }
  // 로컬 X = (cos yaw, -sin yaw), 로컬 Z = (sin yaw, cos yaw)
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  const pts = [[0, 0], [hx, 0], [-hx, 0], [0, hz], [0, -hz], [hx * .7, hz * .7], [-hx * .7, hz * .7], [hx * .7, -hz * .7], [-hx * .7, -hz * .7]].map(([u, v]) => at(u, v));
  if (Math.hypot(x - 266, z - 567) < 12) return inc('fountain:moved'); // before the Bank of Korea: taken down in September 2026
  if (Math.hypot(x + 333, z - 67) < 12) return inc('fountain:landmark'); // the Seokjojeon model has this fountain
  if (B.some(q => pts.some(([px, pz]) => pipF(px, pz, q)))) return inc('fountain:building');
  for (const r of R) { if (r.c > 5) continue; for (let i = 2; i < r.pts.length; i += 2) for (const [px, pz] of pts) if (segN(px, pz, r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1])[0] < r.w / 2 + .3) return inc('fountain:road'); }
  const hs = pts.map(([px, pz]) => heightAt(px, pz)), y0 = Math.min(...hs), y1 = Math.max(...hs);
  if (y1 - y0 > .6) return inc('fountain:slope');
  if ([...out.round, ...out.rect].some(o => Math.hypot(o[0] - x, o[2] - z) < 3)) return inc('fountain:dup');
  out[k].push([x, y1, z, yaw, sx, 1, sz]); clear.push([x, z, Math.max(hx, hz) + 1.5]); inc('fountain:' + k);
}
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8')).rows;
const out = { drinking_water: [], information: [], guidepost: [], clothes_bin: [], recycling: [], post_box: [], round: [], rect: [] }, st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
for (const p of raw) {
  const kind = p.c; if (!out[kind] && kind !== 'fountain') continue;
  let x = (p.lon - O.lon) * O.kx, z = -(p.lat - O.lat) * O.kz;
  // The Mulbit splash pad has its own two mapped surfaces and jets.
  if (kind === 'fountain' && Math.hypot(x+4346,z-3980.4)<3) continue;
  const { B, R } = near(x, z);
  if (kind === 'fountain') { fountain(p, x, z, B, R); continue; }
  // 수거함,우체통은 OSM에서 건물 벽에 붙여 찍힌 경우가 많다: 4 m 안 벽 밖으로 내놓는다(등을 벽에)
  let wall = null;
  { const q = B.find(q => pipF(x, z, q));
    if (q && /^(clothes_bin|recycling|post_box)$/.test(kind)) {
      let bd = 4, bx = 0, bz = 0; for (let i = 0, n = q.length / 2; i < n; i++) { const j = (i + 1) % n, [d, qx, qz] = segN(x, z, q[i * 2], q[i * 2 + 1], q[j * 2], q[j * 2 + 1]); if (d < bd) { bd = d; bx = qx; bz = qz; } }
      if (bd < 4) { const ux = (bx - x) / (bd || 1), uz = (bz - z) / (bd || 1), m = SIZE[kind][1] + .2; x = bx + ux * m; z = bz + uz * m; wall = [ux, uz]; inc(kind + ':offWall'); }
    } }
  if (B.some(q => pipF(x, z, q))) { inc(kind + ':inBuilding'); continue; }
  const [, hz] = SIZE[kind], rad = hz + .1;
  // 차도,보행로에서 밀어내기(두 번까지)
  let ok = true;
  for (let it = 0; it < 3; it++) {
    let worst = null;
    for (const r of R) {
      const need = r.w / 2 + (r.c <= 5 ? rad + .5 : rad + .15);
      for (let k = 2; k < r.pts.length; k += 2) { const [d, qx, qz] = segN(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); if (d < need && (!worst || need - d > worst[0])) worst = [need - d, qx, qz, d]; }
    }
    if (!worst) break;
    if (it === 2 || worst[0] > 6) { ok = false; break; }
    const [push, qx, qz, d] = worst, ux = d > .01 ? (x - qx) / d : 1, uz = d > .01 ? (z - qz) / d : 0;
    x += ux * (push + .05); z += uz * (push + .05);
  }
  if (!ok) { inc(kind + ':road'); continue; }
  if (B.some(q => pipF(x, z, q))) { inc(kind + ':inBuilding2'); continue; }
  // 방향: OSM direction, 아니면 20 m 안 가장 가까운 길 쪽
  let fx = 0, fz = 1, best = 20;
  if (wall) { fx = wall[0]; fz = wall[1]; }
  else if (p.dir && (DIR[p.dir] !== undefined || isFinite(+p.dir))) { const a = (DIR[p.dir] ?? +p.dir) * Math.PI / 180; fx = Math.sin(a); fz = -Math.cos(a); best = -1; }
  else for (const r of R) for (let k = 2; k < r.pts.length; k += 2) { const [d, qx, qz] = segN(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); const e = d - r.w / 2; if (e < best && d > .05) { best = e; fx = (qx - x) / d; fz = (qz - z) / d; } }
  const yaw = Math.atan2(fx, fz); // 로컬 +Z(앞) → (fx, fz)
  if (out[kind].some(o => Math.hypot(o[0] - x, o[2] - z) < 1.5)) { inc(kind + ':dup'); continue; }
  out[kind].push([x, heightAt(x, z), z, yaw]);
  inc(kind + ':ok');
}
console.log('[bake-park-amenities]', JSON.stringify(st));
// 런타임 슬롯 상한 200(반경 400 m) 확인
for (const [k, rows] of Object.entries(out)) {
  const G = new Map(); for (const [x, , z] of rows) { const g = Math.floor(x / 400) + ',' + Math.floor(z / 400); G.set(g, (G.get(g) || 0) + 1); }
  let worst = 0; for (const [x, , z] of rows) { let n = 0; const gx = Math.floor(x / 400), gz = Math.floor(z / 400); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += G.get((gx + a) + ',' + (gz + b)) || 0; worst = Math.max(worst, n); }
  console.log(`[bake-park-amenities] ${k}: ${rows.length}개, 1.2 km 칸 최대 ${worst}`);
}
if (process.argv.includes('--stats')) process.exit(0);
for (const k of Object.keys(out)) console.log('[bake-park-amenities]', k, JSON.stringify(bakeSlot(SLOT[k], out[k]) ?? {}));
// 분수 수반 안에 절차 수목이 서지 않게 나무 제외 원을 갱신한다(같은 설명의 이전 원은 지우고 다시 씀)
{
  const TC = path.join(ROOT, 'public/data/landmark-tree-clear.json'), TAG = '분수 (OSM, bake-park-amenities)';
  const j = JSON.parse(fs.readFileSync(TC, 'utf8'));
  const mine = clear.map(([x, z, r]) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6), Math.round(r * 10) / 10, TAG]);
  // 같은 원 묶음이면 다른 스크립트가 뒤에 붙인 원과의 순서는 그대로 둔다
  if (JSON.stringify(j.circles.filter(c => c[3] === TAG)) !== JSON.stringify(mine)) j.circles = j.circles.filter(c => c[3] !== TAG).concat(mine);
  const s = JSON.stringify(j, null, 2), old = fs.readFileSync(TC, 'utf8');
  if (process.argv.includes('--check')) console.log('[bake-park-amenities] tree-clear', s === old ? '변화 없음' : '다름');
  else if (s !== old) { fs.writeFileSync(TC, s); console.log(`[bake-park-amenities] tree-clear 원 ${clear.length}개 갱신`); }
}
