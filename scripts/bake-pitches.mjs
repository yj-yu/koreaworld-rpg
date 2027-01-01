#!/usr/bin/env node
/**
 * bake-pitches.mjs, 공원,동네 운동장(OSM 운동장 면, 종목 태그) 자리에 코트 판을 굽는다(public/chunks/bake.json, 런타임 JS 0 B).
 *   입력: raw/overture/pitches.json (scripts/fetch-overture-pitches.py, Overture base/land_use class pitch, OSM ODbL).
 *   종목: tennis, basketball, badminton은 규격 모듈(pitch-*.glb)을 면의 최소 외접 사각형 축으로 여러 면 깐다(주차장과 같은 규칙).
 *         soccer, futsal, multi는 축구장 판 하나를 면 크기에 맞춰 늘이고 줄인다(긴 변 18 m 이상, 가로세로비 1.1~2.4). 종목 없는 면,야구장 등은 뺀다.
 *   학교 운동장(bake school-yard 슬롯 31 행 40 m 안, 초등학교,유치원 면 안)은 이미 흙 운동장이 있어 뺀다.
 *   판 네 귀퉁이와 가운데가 면 안, 건물,큰길(c <= 5) 차도 밖, 땅 높낮이 1.4 m 이하(판 치마 1.6 m)일 때만. 코트 배치,색은 추정(estimated), 위치,모양은 OSM 면 그대로.
 * 사용: node scripts/bake-pitches.mjs [--check] [--stats]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/pitches.json');
if (!fs.existsSync(RAW)) { console.log('[bake-pitches] raw/overture/pitches.json 없음, python3 scripts/fetch-overture-pitches.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const MOD = { tennis: [36, 18], basketball: [32, 19], badminton: [16, 9] }, KIND = s => /^(tennis|basketball|badminton)$/.test(s) ? s : /^(soccer|futsal|multi)$/.test(s) ? 'soccer' : null;
const toXZ = ([lo, la]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const SCH = fs.existsSync(path.join(ROOT, 'raw/overture/schools.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'raw/overture/schools.json'), 'utf8')).rows.map(r => r.ring.map(toXZ)) : [];
const YARD = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/bake.json'), 'utf8')).filter(r => r[0] === 31).map(r => [r[1], r[3]]);
const cache = new Map(), chunk = (tx, tz) => {
  const k = tx + '_' + tz;
  if (!cache.has(k)) { const f = path.join(ROOT, `public/chunks/c_${k}.bin`); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  return cache.get(k);
};
const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length, j = n - 1; i < n; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const pipF = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
// 최소 넓이 외접 사각형(볼록 껍질 변 방향 중)
function minRect(p) {
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < .5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of p) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 };
  }
  return best;
}
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8')).rows.sort((a, b) => a.id < b.id ? -1 : 1);
const rows = { tennis: [], basketball: [], badminton: [], soccer: [] }; let lots = 0, used = 0, rejFit = 0, rejBlk = 0, rejSlope = 0, rejSchool = 0, rejKind = 0;
for (const lot of raw) {
  const kind = KIND(lot.sport); if (!kind) { rejKind++; continue; }
  const p = lot.ring.map(toXZ); p.pop();
  if (p.length < 3) continue; lots++;
  const pcx = p.reduce((a, q) => a + q[0], 0) / p.length, pcz = p.reduce((a, q) => a + q[1], 0) / p.length;
  if (YARD.some(([x, z]) => Math.hypot(x - pcx, z - pcz) < 40) || SCH.some(q => pip(pcx, pcz, q))) { rejSchool++; continue; }
  const r = minRect(p); if (!r) continue;
  const [MX, MZ] = MOD[kind] || [100, 64];
  const Lu = r.a1 - r.a0, Lv = r.b1 - r.b0;
  // 두 방향 중 모듈이 더 많이 들어가는 쪽
  let best = null;
  for (const [lx, lz, rot] of [[Lu, Lv, 0], [Lv, Lu, 1]]) {
    // 축척이 0.85~1.15에 들면 꽉 채우고, 아니면 축척 1로 들어가는 만큼(가운데 정렬)
    const fit = kind === 'soccer' ? (l, m) => [1, l / m] : (l, m) => { const n = Math.round(l / m), s = n ? l / (n * m) : 0; return s >= .85 && s <= 1.15 ? [n, s] : [Math.floor(l / m), 1]; };
    if (kind === 'soccer' && (Math.max(lx, lz) < 18 || lx < lz || lx / lz < 1.1 || lx / lz > 2.4)) continue;
    const [nx, sx] = fit(lx, MX), [nz, sz] = fit(lz, MZ); if (!nx || !nz) continue;
    if (!best || nx * nz > best.nx * best.nz) best = { nx, nz, sx, sz, rot };
  }
  if (!best) { rejFit++; continue; }
  const { nx, nz, sx, sz, rot } = best;
  // 로컬 X 축 방향(월드): rot 0 = u, rot 1 = v
  const ex = rot ? [-r.uz, r.ux] : [r.ux, r.uz], ez = rot ? [r.ux, r.uz] : [-r.uz, r.ux];
  const cA = (r.a0 + r.a1) / 2, cB = (r.b0 + r.b1) / 2, cx = cA * r.ux - cB * r.uz, cz = cA * r.uz + cB * r.ux;
  const yaw = -Math.atan2(ex[1], ex[0]); // makeRotationY(yaw): 로컬 +X → (cos yaw, -sin yaw)
  const tx0 = Math.floor(cx / 500), tz0 = Math.floor(cz / 500), blds = [], roads = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ch = chunk(tx0 + a, tz0 + b); if (!ch) continue; blds.push(...ch.buildings.map(q => q.pts)); roads.push(...ch.roads.filter(q => q.c <= 4)); }
  const hx = MX * sx / 2, hz = MZ * sz / 2;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const ox = (i - (nx - 1) / 2) * MX * sx, oz = (j - (nz - 1) / 2) * MZ * sz, mx = cx + ex[0] * ox + ez[0] * oz, mz = cz + ex[1] * ox + ez[1] * oz;
    const at = (u, v) => [mx + ex[0] * u + ez[0] * v, mz + ex[1] * u + ez[1] * v];
    const pts = [[0, 0], [hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz], [hx, 0], [-hx, 0], [0, hz], [0, -hz]].map(([u, v]) => at(u * .97, v * .97));
    if (!pts.every(([x, z]) => pip(x, z, p))) { rejBlk++; continue; }
    let bad = false;
    for (const q of blds) {
      if (pts.some(([x, z]) => pipF(x, z, q))) { bad = true; break; }
      for (let k = 0; k < q.length && !bad; k += 2) { const dx = q[k] - mx, dz = q[k + 1] - mz, u = dx * ex[0] + dz * ex[1], v = dx * ez[0] + dz * ez[1]; if (Math.abs(u) < hx && Math.abs(v) < hz) bad = true; }
      if (bad) break;
    }
    if (!bad) for (const rd of roads) { for (let k = 2; k < rd.pts.length && !bad; k += 2) for (const [x, z] of pts) if (segD(x, z, rd.pts[k - 2], rd.pts[k - 1], rd.pts[k], rd.pts[k + 1]) < rd.w / 2 + .3) { bad = true; break; } if (bad) break; }
    if (bad) { rejBlk++; continue; }
    let y0 = 1e9, y1 = -1e9;
    for (let u = -hx; u <= hx + .01; u += hx / Math.ceil(hx / 5)) for (let v = -hz; v <= hz + .01; v += hz / Math.ceil(hz / 5)) { const [x, z] = at(u, v), h = heightAt(x, z); y0 = Math.min(y0, h); y1 = Math.max(y1, h); }
    if (y1 - y0 > 1.4) { rejSlope++; continue; }
    rows[kind].push([mx, y1, mz, yaw, sx, 1, sz]); used++;
  }
}
console.log(`[bake-pitches] 면 ${lots}곳(종목 없음,기타 ${rejKind}, 학교 ${rejSchool}), 판 ${used}개 (맞지 않음 ${rejFit}곳, 막힘 ${rejBlk}, 경사 ${rejSlope})`, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.length])));
if (process.argv.includes('--stats')) process.exit(0);
for (const [k, r] of Object.entries(rows)) console.log('[bake-pitches]', k, JSON.stringify(bakeSlot('pitch-' + k, r) ?? {}));
