#!/usr/bin/env node
/**
 * bake-school-clock.mjs — [BLDG-A52] 학교 운동장 시계탑(school-clock-tower.glb, gpu-a asset3d s1 후보 — Apache-2.0, TRELLIS 생성)을
 *   운동장 표(manifest.playgrounds — build-playgrounds.mjs, civic-props B71~B74와 같은 표)에서 자리를 정해 public/chunks/bake.json에 굽는다.
 *
 * estimated: true — 절차적 추정. 실제 시계탑 위치 데이터 없음(한국 초·중·고 운동장 조회대 옆 시계탑이 흔하다는 관찰 수준).
 * 자리: 운동장 축 좌표(p = 주축, k = 폭 방향) p = +10, k = g(조회대 쪽 긴 변 3m 안쪽 — civic 조회대 p −3…3, 게양대 p 5…8.5, 스탠드 p −15…−5와 안 겹침)
 *   ① 행 n & 1(조회대 생략 — 지반 범위 > 0.6m)이면 생략  ② 2.4 × 2.4m 자리 9점이 건물 밖(외곽선 0.5m 이상)·모든 차도 0.5m 밖
 *   ③ 9점 지반 범위 ≤ 0.3m → y = 최저 지반(높은 쪽은 기단이 0.3m까지 묻힘)
 * 방향: 시계 면이 운동장 가운데 쪽(주축 −p — 탑이 p = +10)을 봄 — yaw = −t + FRONT. s1b v0_s2도 밝은 시계 면 정점 무게중심이 로컬 −x 쪽(s1 −0.88,−0.26 · s1b −0.44,−0.04)이라
 *   FRONT = 0(rotY(−t)가 로컬 −x를 −p로 보냄). 재굽기 GLB는 같은 방법(밝은 정점 무게중심)으로 다시 확인
 * 축척: GLB 크기 SIZE → 목표 2 × 6 × 2m(gpu-a 목표 크기)로 축마다(sx, sy, sz)
 * 사용: node scripts/bake-school-clock.mjs [--dir <청크 폴더>] [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { bakeSlot, heightAt } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), argv = process.argv.slice(2), ai = argv.indexOf('--dir');
const DIR = ai >= 0 ? path.resolve(argv[ai + 1]) : path.join(ROOT, 'public/chunks'), man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const SIZE = [3.581, 5.931, 3.532], TARGET = [2, 6, 2], FRONT = 0, P = 10, HALF = 1.2, G = 50; // SIZE = gpu-a s1b(재굽기, 검은 얼룩 수정·500삼각형) school_clock_tower_v0_s2 size_m

const pip = (x, z, Q) => { let c = false; for (let i = 0, n = Q.length / 2, j = n - 1; i < n; j = i++) { const xi = Q[i * 2], zi = Q[i * 2 + 1], xj = Q[j * 2], zj = Q[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const edgeD = (x, z, Q) => { let d = Infinity; for (let i = 0, n = Q.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segD(x, z, Q[j * 2], Q[j * 2 + 1], Q[i * 2], Q[i * 2 + 1])); return d; };
const grid = new Map(), add = (x0, z0, x1, z1, it) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(it); } };
const near = (x, z) => grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || [];
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const b = fs.readFileSync(path.join(DIR, f)), { buildings, roads } = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const B of buildings) { const Q = B.pts; if (Q.length < 6) continue; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < Q.length; i += 2) { x0 = Math.min(x0, Q[i]); x1 = Math.max(x1, Q[i]); z0 = Math.min(z0, Q[i + 1]); z1 = Math.max(z1, Q[i + 1]); } add(x0 - 1, z0 - 1, x1 + 1, z1 + 1, { b: 1, Q, x0, z0, x1, z1 }); }
  for (const r of roads) { const Q = r.pts, hw = r.w / 2; for (let i = 0; i + 3 < Q.length; i += 2) add(Math.min(Q[i], Q[i + 2]) - hw - 1, Math.min(Q[i + 1], Q[i + 3]) - hw - 1, Math.max(Q[i], Q[i + 2]) + hw + 1, Math.max(Q[i + 1], Q[i + 3]) + hw + 1, { s: 1, ax: Q[i], az: Q[i + 1], bx: Q[i + 2], bz: Q[i + 3], hw }); }
}
const rows = [], skip = { n: 0, free: 0, slope: 0 };
for (const k of Object.keys(man.playgrounds || {}).sort()) for (const [mx, mz, t, , g, n = 0] of man.playgrounds[k]) {
  if (n & 1) { skip.n++; continue; }
  const ux = Math.cos(t), uz = Math.sin(t), at = (p, q) => [mx + p * ux - q * uz, mz + p * uz + q * ux];
  const pts = [-HALF, 0, HALF].flatMap(a => [-HALF, 0, HALF].map(c => at(P + a, g + c)));
  if (pts.some(([x, z]) => near(x, z).some(o => o.b ? x > o.x0 - 0.5 && x < o.x1 + 0.5 && z > o.z0 - 0.5 && z < o.z1 + 0.5 && (pip(x, z, o.Q) || edgeD(x, z, o.Q) < 0.5) : segD(x, z, o.ax, o.az, o.bx, o.bz) - o.hw < 0.5))) { skip.free++; continue; }
  const H = pts.map(([x, z]) => heightAt(x, z, DIR));
  if (Math.max(...H) - Math.min(...H) > 0.3) { skip.slope++; continue; }
  const [x, z] = at(P, g);
  rows.push([x, Math.min(...H), z, -t + FRONT, TARGET[0] / SIZE[0], TARGET[1] / SIZE[1], TARGET[2] / SIZE[2]]);
}
console.log(`[school-clock] 운동장 ${Object.values(man.playgrounds || {}).flat().length} → 시계탑 ${rows.length}(생략: 조회대 없음 ${skip.n} · 길·건물 ${skip.free} · 경사 ${skip.slope}) · estimated`);
bakeSlot('school-clock-tower', rows, { dir: DIR });
