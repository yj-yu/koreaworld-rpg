#!/usr/bin/env node
/**
 * bake-alley-hydrants.mjs — [BLDG-A49] 상가 골목 지상 소화전(seoul-hydrant, rooftop-props FILES 슬롯 11)을 빌드 단계에서 public/chunks/bake.json(A48·A50 형식)에 굽는다.
 *   런타임 소화전(rooftop-props rebuild)은 큰길(c ≤ 3, 폭 ≥ 7m) 보도에만 놓여 상가 골목엔 없었다 — 이 스크립트는 골목만.
 *
 * estimated: true — 절차적 추정. 실제 소화전 위치 데이터는 쓰지 않음(서울시 소방용수시설 공공데이터는 API 키 필요 — 미사용).
 *   간격 근거: 소방기본법 시행규칙 별표 3(소방용수시설 설치기준) — 주거·상업·공업지역은 소방대상물과 수평거리 100m 이하.
 *   → 골목을 따라 서로 120m 이상 떨어뜨려(한 줄 위 어느 점이든 가장 가까운 소화전까지 60m 안팎) 놓는 '있을 법한 자리'일 뿐 실측 아님.
 *
 * 규칙(결정적: 청크 파일 이름순 → 청크 안 도로 순서 → 선 따라 4m 걸음 → 왼쪽·오른쪽):
 *   골목 = 도로 등급 c 5·6, 교량 아님. 후보 = 중심선에서 반폭 + 0.35m 바깥(골목 가장자리, 보도 없음 → 지면 높이 그대로)
 *   ① 상가: 후보 8m 안에 상업(k=3) 건물 외곽선  ② 어느 건물 안도 아니고 외곽선에서 2.2m 이상(골목 화분·입간판 자리 비킴 — A49 계수: 0.3m일 때 1m 안 겹침 13, 1.6m일 때 2, 2.2m일 때 아래 보고)
 *   ③ 모든 도로(자기 포함) 차도 가장자리에서 0.3m 이상  ④ 특화 구역(manifest.zones)·히어로 랜드마크 밖
 *   ⑤ 지반: 후보와 ±0.3m 네 점 높이 차 ≤ 0.3m  ⑥ 이미 구운 소화전과 120m 이상
 *   방향 = 골목 쪽을 봄(런타임 소화전과 같은 yaw = atan2(−nx, −nz), n = 골목 → 소화전).
 * 사용: node scripts/bake-alley-hydrants.mjs [--dir <청크 폴더>] [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { bakeSlot, heightAt } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), argv = process.argv.slice(2), ai = argv.indexOf('--dir');
const DIR = ai >= 0 ? path.resolve(argv[ai + 1]) : path.join(ROOT, 'public/chunks'), man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const SPACING = 120, STEP = 4, COMM_R = 8, G = 50;

const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segD(x, z, P[j * 2], P[j * 2 + 1], P[i * 2], P[i * 2 + 1])); return d; };

// 격자 색인(50m): 건물(bbox)·도로 선분
const grid = new Map(), add = (x0, z0, x1, z1, it) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(it); } };
const near = (x, z) => grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || [];
const files = fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort(), alleys = [];
for (const f of files) {
  const b = fs.readFileSync(path.join(DIR, f)), { buildings, roads } = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const B of buildings) { const P = B.pts; if (P.length < 6) continue; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } add(x0 - COMM_R, z0 - COMM_R, x1 + COMM_R, z1 + COMM_R, { b: 1, k: B.k, P, x0, z0, x1, z1 }); }
  for (const r of roads) { const P = r.pts, hw = r.w / 2; for (let i = 0; i + 3 < P.length; i += 2) add(Math.min(P[i], P[i + 2]) - hw - 1, Math.min(P[i + 1], P[i + 3]) - hw - 1, Math.max(P[i], P[i + 2]) + hw + 1, Math.max(P[i + 1], P[i + 3]) + hw + 1, { s: 1, ax: P[i], az: P[i + 1], bx: P[i + 2], bz: P[i + 3], hw }); if ((r.c === 5 || r.c === 6) && !(r.flags & RFLAG_BRIDGE) && P.length >= 4) alleys.push(r); }
}
const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, v => v, v => v)), zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const placed = new Map(), farOK = (x, z) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const [a, c] of placed.get((Math.floor(x / 40) + i) + ',' + (Math.floor(z / 40) + j)) || []) if (Math.hypot(a - x, c - z) < SPACING) return false; return true; };
const rows = [];
for (const r of alleys) {
  const P = r.pts, hw = r.w / 2;
  for (let i = 0, acc = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, L = Math.hypot(dx, dz);
    if (L < 1) continue;
    const tx = dx / L, tz = dz / L;
    for (let t = (STEP - acc % STEP) % STEP; t <= L; t += STEP) for (const s of [1, -1]) {
      const nx = tz * s, nz = -tx * s, x = ax + tx * t + nx * (hw + 0.35), z = az + tz * t + nz * (hw + 0.35), cell = near(x, z);
      if (!cell.some(o => o.b && o.k === 3 && edgeD(x, z, o.P) <= COMM_R)) continue;
      if (cell.some(o => o.b && x > o.x0 - 2.2 && x < o.x1 + 2.2 && z > o.z0 - 2.2 && z < o.z1 + 2.2 && (pip(x, z, o.P) || edgeD(x, z, o.P) < 2.2))) continue;
      if (cell.some(o => o.s && segD(x, z, o.ax, o.az, o.bx, o.bz) - o.hw < 0.3)) continue;
      if (zones.some(p => pip(x, z, p)) || lms.some(l => inHeroLandmarkExclusion(l, x, z, 2))) continue;
      const y = heightAt(x, z), hs = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([a, c]) => heightAt(x + a, z + c));
      if (Math.max(y, ...hs) - Math.min(y, ...hs) > 0.3 || !farOK(x, z)) continue;
      rows.push([x, y, z, Math.atan2(-nx, -nz)]);
      const k = Math.floor(x / 40) + ',' + Math.floor(z / 40); (placed.get(k) || placed.set(k, []).get(k)).push([x, z]);
    }
    acc += L;
  }
}
// 런타임 상한(슬롯당 200, 반경 400m) 확인: 100m 격자 점마다 400m 안 구운 소화전 수 최대
let peak = 0; const bin = new Map(); for (const [x, , z] of rows) { const k = Math.floor(x / 100) + ',' + Math.floor(z / 100); bin.set(k, (bin.get(k) || 0) + 1); }
for (const k of bin.keys()) { const [i, j] = k.split(',').map(Number); let n = 0; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) if (a * a + c * c <= 20) n += bin.get((i + a) + ',' + (j + c)) || 0; peak = Math.max(peak, n); }
console.log(`[alley-hydrants] 골목 ${alleys.length}개 → 소화전 ${rows.length}개 · 400m 원 안 최대 약 ${peak}개(슬롯 상한 200, 큰길 런타임 소화전과 공유)`);
bakeSlot('seoul-hydrant', rows, { dir: DIR });
