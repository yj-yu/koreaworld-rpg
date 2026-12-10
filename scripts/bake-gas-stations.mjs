#!/usr/bin/env node
/**
 * bake-gas-stations.mjs, 실제 주유소,LPG 충전소 자리에 캐노피(gas-canopy-{sk,gs,soil,hd,etc}.glb)를 굽는다(public/chunks/bake.json, 런타임 JS 0 B).
 *   입력: raw/overture/fuel.json (scripts/fetch-overture-fuel.py, Overture places gas_station,fueling_station)
 *         + public/chunks/s_*.json 상가 이름이 '주유소','충전소'로 끝나는 점(소상공인 상가정보, 이미 저장소 데이터). 80 m 안 중복은 하나만.
 *   정유사 계열(띠 색)은 이름,브랜드 글자로 고름(SK,에스케이 / GS,지에스,칼텍스 / S-OIL,에쓰오일 / 현대오일뱅크 / 그 밖). 모르면 etc.
 *   자리: 가장 가까운 차도(c <= 5) 옆, 캐노피 앞 가장자리가 차도 끝에서 1.5 m 떨어지게, 길과 나란히. 건물,차도와 겹치면 길 따라 ±5, ±10 m, 축척 0.8 순으로 다시 해 보고 안 되면 뺌.
 *     땅 높낮이 1.2 m 넘으면 뺌(기둥,섬은 -1.2 m까지 내려감). 위치는 데이터 점 근처, 캐노피 모양,정확한 자리,띠 색은 추정(estimated).
 * 사용: node scripts/bake-gas-stations.mjs [--check] [--stats]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/fuel.json');
if (!fs.existsSync(RAW)) { console.log('[bake-gas-stations] raw/overture/fuel.json 없음, python3 scripts/fetch-overture-fuel.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, HX = 8, HZ = 5;
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + '_' + tz;
  if (!cache.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  return cache.get(k);
};
const pipF = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segN = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t; return [Math.hypot(x - qx, z - qz), qx, qz, dx, dz]; };
const brandOf = s => /SK|에스케이/i.test(s) ? 'sk' : /GS|지에스|칼텍스/i.test(s) ? 'gs' : /S-?OIL|에쓰오일|에스오일/i.test(s) ? 'soil' : /현대오일|오일뱅크|HD현대/.test(s) ? 'hd' : 'etc';
// 입력 모으기
const pts = [];
for (const r of JSON.parse(fs.readFileSync(RAW, 'utf8')).rows) pts.push({ x: (r.lon - O.lon) * O.kx, z: -(r.lat - O.lat) * O.kz, name: r.name, b: brandOf(r.name + ' ' + r.brand), src: 'ov' });
for (const f of fs.readdirSync(path.join(ROOT, 'public/chunks')).filter(f => /^s_-?\d+_-?\d+\.json$/.test(f)).sort())
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks', f), 'utf8'))) if (/(주유소|충전소)$/.test(s[4] || '')) pts.push({ x: s[0], z: s[1], name: s[4], b: brandOf(s[4]), src: 'sg' });
const uniq = [];
for (const p of pts.sort((a, b) => (a.b === 'etc') - (b.b === 'etc') || (a.src < b.src ? -1 : a.src > b.src ? 1 : 0) || a.x - b.x || a.z - b.z)) if (!uniq.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 80)) uniq.push(p);
const rows = { sk: [], gs: [], soil: [], hd: [], etc: [] }, st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
for (const p of uniq) {
  const tx = Math.floor(p.x / 500), tz = Math.floor(p.z / 500), B = [], R = [], A = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ch = chunk(tx + a, tz + b); if (!ch) continue; for (const q of ch.buildings) B.push(q.pts); for (const r of ch.roads) { A.push(r); if (r.c <= 5) R.push(r); } }
  // 가장 가까운 차도
  let best = null;
  for (const r of R) for (let k = 2; k < r.pts.length; k += 2) { const n = segN(p.x, p.z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1]); const e = n[0] - r.w / 2; if (e < 60 && (!best || e < best.e)) best = { e, n, w: r.w }; }
  if (!best) { inc('noRoad'); continue; }
  const [d, qx, qz, dx, dz] = best.n, L = Math.hypot(dx, dz) || 1, ex = [dx / L, dz / L];
  let tz0 = d > .01 ? [(qx - p.x) / d, (qz - p.z) / d] : [-ex[1], ex[0]]; // 지점 → 길 방향(캐노피 +Z)
  let placed = null;
  for (const sc of [1, .8]) for (const sh of [0, 5, -5, 10, -10]) {
    const off = best.w / 2 + 1.5 + HZ * sc, cx = qx - tz0[0] * off + ex[0] * sh, cz = qz - tz0[1] * off + ex[1] * sh;
    // 로컬 X = ex, 로컬 Z = tz0 (길 쪽). yaw: 로컬 +Z → (sin, cos)
    const at = (u, v) => [cx + ex[0] * u * sc + tz0[0] * v * sc, cz + ex[1] * u * sc + tz0[1] * v * sc];
    const S = []; for (let u = -HX; u <= HX; u += 4) for (let v = -HZ; v <= HZ; v += 2.5) S.push(at(u, v));
    let bad = B.some(q => S.some(([x, z]) => pipF(x, z, q)));
    if (!bad) for (const q of B) { for (let k = 0; k < q.length; k += 2) { const ux = q[k] - cx, uz = q[k + 1] - cz, u = (ux * ex[0] + uz * ex[1]) / sc, v = (ux * tz0[0] + uz * tz0[1]) / sc; if (Math.abs(u) < HX + .3 && Math.abs(v) < HZ + .3) { bad = true; break; } } if (bad) break; }
    if (!bad) for (const r of R) { for (let k = 2; k < r.pts.length && !bad; k += 2) for (const [x, z] of S) if (segN(x, z, r.pts[k - 2], r.pts[k - 1], r.pts[k], r.pts[k + 1])[0] < r.w / 2 + .5) { bad = true; break; } if (bad) break; }
    if (bad) continue;
    const hs = S.map(([x, z]) => heightAt(x, z)), y0 = Math.min(...hs), y1 = Math.max(...hs);
    if (y1 - y0 > 1.2) { inc('slope'); continue; }
    placed = [cx, y1, cz, Math.atan2(tz0[0], tz0[1]), sc, sc, sc]; break;
  }
  if (!placed) { inc('blocked'); continue; }
  if (placed[4] === 1) placed.length = 4;
  rows[p.b].push(placed); inc('ok:' + p.b);
}
console.log(`[bake-gas-stations] 점 ${pts.length}, 중복 뺀 ${uniq.length}`, JSON.stringify(st));
if (process.argv.includes('--stats')) process.exit(0);
for (const [b, r] of Object.entries(rows)) console.log('[bake-gas-stations]', b, JSON.stringify(bakeSlot('gas-canopy-' + b, r) ?? {}));
