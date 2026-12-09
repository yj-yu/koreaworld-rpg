#!/usr/bin/env node
/**
 * bake-alley-bags.mjs — [BLDG-A53] 상가 골목 종량제 봉투 무리(GLB 2종: alley-bags-3 세 봉투 · alley-bags-2 두 봉투, rooftop-props FILES 끝 슬롯)를
 *   빌드 단계에서 public/chunks/bake.json(A48·A50 형식)에 굽는다. 런타임 코드 0줄(FILES 이름만).
 *
 * estimated: true — 절차적 추정. 실제 배출 위치·요일·봉투 색 데이터 없음. '상가 골목 가장자리에 저녁마다 내놓는 봉투'가 있을 법한 자리일 뿐.
 * '복사 티' 줄이기: 모델 2종(해시로 고름) × yaw(골목 방향 ± 0.5rad) × 크기 0.8~1.15 × 가로·깊이 비 ±12% × 좌우 뒤집기 없음(뒤집으면 면 감김이 뒤집혀 빛이 틀림).
 *
 * 모델: gpu-a asset3d a3 alley_trash_bags_c_v2_s2(세 봉투)·v2_s1(두 봉투) _vc.glb(600tri, 정점색 RGBA8) — 원래 색(하늘·자주)은 서울 봉투와 달라
 *   --glb <a3 lod 폴더>를 주면 색만 바꿔 public/models/alley-bags-{3,2}.glb로 씀: 밝기(최대 채널)는 0.62~1 배로 남기고 색조만 —
 *   R > G(자주 쪽) → 연노랑(236,224,168), 아니면(하늘 쪽) → 흰색(234,236,232). 정점 위치·삼각형·크기는 그대로(바이트 수 같음).
 *
 * 규칙(결정적: 청크 파일 이름순 → 청크 안 도로 순서 → 선 따라 3m 걸음 → 왼쪽·오른쪽, bake-alley-hydrants와 같은 골목·격자):
 *   골목 = 도로 등급 c 5·6, 교량 아님. 후보 = 중심선에서 반폭 + 0.6m 바깥(봉투 무리 중심, 깊이 반폭 ≤ 0.5m라 차도 가장자리에 닿지 않음)
 *   ① 상가: 후보 8m 안에 상업(k=3) 건물 외곽선  ② 어느 건물 안도 아니고 외곽선에서 2.0m 이상(런타임 골목 화분 무리·대야+봉투(벽 앞 ≤ 1.2m)·입간판(벽 앞 0.85~1.35m)과 바닥이 겹치지 않게 — 실제 배치 계수: 0.9m일 때 화분 22·입간판 6 → 2.0m일 때 0)
 *   ③ 모든 도로(자기 포함) 차도 가장자리에서 0.5m 이상  ④ 특화 구역(manifest.zones)·히어로 랜드마크 밖
 *   ⑤ 지반: 후보와 ±0.5m 네 점 높이 차 ≤ 0.25m  ⑥ 상가 밀집: 후보 25m 안 상업 건물(외곽선 상자 중심) DENSE 동 이상  ⑦ 이미 구운 봉투와 SPACING m 이상  ⑧ 구운 소화전(슬롯 11)과 3m 이상
 *   밀도 근거(bake.json gzip 상한 150KB 안): DENSE·SPACING 4·40 → 2,025무리(+30KB), 전 상가 골목(밀집 조건 없음)은 6천~1만 무리(+60~150KB)라 제외
 *   y = 다섯 점 중 최저(봉투가 뜨지 않게).
 * [BLDG-A56] --glb로 다시 만든 뒤엔 scripts/recolor-bldg-glb.mjs --from <그 출력 사본>으로 봉투별 색(연회색·연노랑·흰색)과 반전본 3m·2m을 만들 것.
 * 사용: node scripts/bake-alley-bags.mjs [--dir <청크 폴더>] [--check] [--glb <a3 lod 폴더>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { bakeSlot, heightAt } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), argv = process.argv.slice(2), arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const DIR = arg('--dir') ? path.resolve(arg('--dir')) : path.join(ROOT, 'public/chunks'), man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const DENSE = 4, SPACING = 40, STEP = 3, COMM_R = 8, BLD = 2.0, OFF = 0.6, ROAD = 0.5, G = 50;

// --glb: 색만 바꿔 쓰기(정점색 COLOR_0 RGBA8 normalized — 아니면 실패)
if (arg('--glb')) for (const [src, dst] of [['alley_trash_bags_c_v2_s2_vc.glb', 'alley-bags-3.glb'], ['alley_trash_bags_c_v2_s1_vc.glb', 'alley-bags-2.glb']]) {
  const b = Buffer.from(fs.readFileSync(path.join(arg('--glb'), src))), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = 20 + n + 8;
  for (const m of j.meshes) for (const p of m.primitives) {
    const a = j.accessors[p.attributes.COLOR_0], v = j.bufferViews[a.bufferView];
    if (a.componentType !== 5121 || a.type !== 'VEC4' || !a.normalized) throw new Error('[alley-bags] COLOR_0 형식 다름: ' + src);
    for (let i = 0, o = bin + (v.byteOffset || 0) + (a.byteOffset || 0), s = v.byteStride || 4; i < a.count; i++, o += s) {
      const r = b[o], g = b[o + 1], L = 0.62 + 0.38 * Math.max(r, g, b[o + 2]) / 255, t = r > g ? [236, 224, 168] : [234, 236, 232];
      for (let c = 0; c < 3; c++) b[o + c] = Math.round(t[c] * L);
    }
  }
  fs.writeFileSync(path.join(ROOT, 'public/models', dst), b);
}

const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segD(x, z, P[j * 2], P[j * 2 + 1], P[i * 2], P[i * 2 + 1])); return d; };
// 위치 해시(결정적, 0~1)
const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

const grid = new Map(), add = (x0, z0, x1, z1, it) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(it); } };
const near = (x, z) => grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || [];
const files = fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort(), alleys = [];
for (const f of files) {
  const b = fs.readFileSync(path.join(DIR, f)), { buildings, roads } = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const B of buildings) { const P = B.pts; if (P.length < 6) continue; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } add(x0 - COMM_R, z0 - COMM_R, x1 + COMM_R, z1 + COMM_R, { b: 1, k: B.k, P, x0, z0, x1, z1 }); }
  for (const r of roads) { const P = r.pts, hw = r.w / 2; for (let i = 0; i + 3 < P.length; i += 2) add(Math.min(P[i], P[i + 2]) - hw - 1, Math.min(P[i + 1], P[i + 3]) - hw - 1, Math.max(P[i], P[i + 2]) + hw + 1, Math.max(P[i + 1], P[i + 3]) + hw + 1, { s: 1, ax: P[i], az: P[i + 1], bx: P[i + 2], bz: P[i + 3], hw }); if ((r.c === 5 || r.c === 6) && !(r.flags & RFLAG_BRIDGE) && P.length >= 4) alleys.push(r); }
}
// 상가 밀집: 후보 25m 안 상업 건물(외곽선 상자 중심) 수
const dense = (x, z) => { const seen = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get((Math.floor(x / G) + i) + ',' + (Math.floor(z / G) + j)) || []) if (o.b && o.k === 3 && Math.hypot((o.x0 + o.x1) / 2 - x, (o.z0 + o.z1) / 2 - z) < 25) seen.add(o); return seen.size; };
const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, v => v, v => v)), zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const cellOf = (x, z, c) => Math.floor(x / c) + ',' + Math.floor(z / c), push = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
const within = (m, c, x, z, d) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, e] of m.get((Math.floor(x / c) + i) + ',' + (Math.floor(z / c) + j)) || []) if (Math.hypot(a - x, e - z) < d) return true; return false; };
const hyd = new Map(), placed = new Map();
const bakePath = path.join(DIR, 'bake.json');
if (fs.existsSync(bakePath)) for (const r of JSON.parse(fs.readFileSync(bakePath, 'utf8'))) if (r[0] === 11) push(hyd, cellOf(r[1], r[3], 10), [r[1], r[3]]);
const rows = { 3: [], 2: [], '3m': [], '2m': [] }; // [BLDG-A56] + 좌우 반전 모델 2종(scripts/recolor-bldg-glb.mjs가 만든 alley-bags-3m·2m)
for (const r of alleys) {
  const P = r.pts, hw = r.w / 2;
  for (let i = 0, acc = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, L = Math.hypot(dx, dz);
    if (L < 1) continue;
    const tx = dx / L, tz = dz / L;
    for (let t = (STEP - acc % STEP) % STEP; t <= L; t += STEP) for (const s of [1, -1]) {
      const nx = tz * s, nz = -tx * s, x = ax + tx * t + nx * (hw + OFF), z = az + tz * t + nz * (hw + OFF), cell = near(x, z);
      if (!cell.some(o => o.b && o.k === 3 && edgeD(x, z, o.P) <= COMM_R)) continue;
      if (dense(x, z) < DENSE) continue;
      if (cell.some(o => o.b && x > o.x0 - BLD && x < o.x1 + BLD && z > o.z0 - BLD && z < o.z1 + BLD && (pip(x, z, o.P) || edgeD(x, z, o.P) < BLD))) continue;
      if (cell.some(o => o.s && segD(x, z, o.ax, o.az, o.bx, o.bz) - o.hw < ROAD)) continue;
      if (zones.some(p => pip(x, z, p)) || lms.some(l => inHeroLandmarkExclusion(l, x, z, 2))) continue;
      if (within(placed, 50, x, z, SPACING) || within(hyd, 10, x, z, 3)) continue;
      const hs = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([a, c]) => heightAt(x + a, z + c)), y = Math.min(...hs);
      if (Math.max(...hs) - y > 0.25) continue;
      // 모양 고르기: 모델 4종(세 봉투·두 봉투 × 원본·좌우 반전) · yaw(로컬 X = 골목 방향) ± 0.5, 반은 180° 돌려 뒷면 · 크기 0.8~1.15 · 가로/깊이 ±20% · 높이 0.82~1.12
      //   [BLDG-A56] gpu-a b76 '같은 두 봉투 모양이 비슷한 크기로 보여 복사 티' → 반전 모델·뒷면·높이 비를 더함(봉투 깊이 반폭 ≤ 0.5m 그대로라 ③ 차도 거리 판정 불변)
      const h0 = hash(x, z, 0), h1 = hash(x, z, 1), h2 = hash(x, z, 2), h3 = hash(x, z, 3), h4 = hash(x, z, 4), k = h0 < 0.28 ? 3 : h0 < 0.55 ? '3m' : h0 < 0.78 ? 2 : '2m';
      const sc = 0.8 + 0.35 * h2, w = 1 + 0.4 * (h3 - 0.5);
      rows[k].push([x, y, z, Math.atan2(-tz, tx) + (h1 - 0.5) + (h4 < 0.5 ? 0 : Math.PI), sc * w, sc * (0.82 + 0.3 * hash(x, z, 5)), sc / w]);
      push(placed, cellOf(x, z, 50), [x, z]);
    }
    acc += L;
  }
}
// 런타임 상한(슬롯당 200, 반경 400m) 확인: 100m 격자 점마다 400m 안 수 최대
const peakOf = list => { let p = 0; const bin = new Map(); for (const [x, , z] of list) { const k = cellOf(x, z, 100); bin.set(k, (bin.get(k) || 0) + 1); }
  for (const k of bin.keys()) { const [i, j] = k.split(',').map(Number); let n = 0; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) if (a * a + c * c <= 20) n += bin.get((i + a) + ',' + (j + c)) || 0; p = Math.max(p, n); } return p; };
console.log(`[alley-bags] 골목 ${alleys.length}개 → 세 봉투 ${rows[3].length}+${rows['3m'].length} · 두 봉투 ${rows[2].length}+${rows['2m'].length} · 400m 원 안 최대 ${['3', '3m', '2', '2m'].map(q => peakOf(rows[q])).join('·')}(슬롯 상한 200)`);
// [BLDG-B91] 골목 화분 무리의 빨간 대야 옆 봉투 더미(B75의 똑같은 공 3개 대신) — 같은 두 슬롯에 함께 굽는다(bakeSlot은 슬롯째 바꿈). 규칙은 scripts/lib/tub-bags.mjs
//   A53 무리와 2m 안이면 대야 쪽을 생략. --dir를 주면(다른 청크 폴더) 대야 쪽은 생략(런타임 워커 재현이 public/chunks 기준)
if (!arg('--dir')) {
  const { tubBagRows } = await import('./lib/tub-bags.mjs'), tb = await tubBagRows(), mine = [...rows[3], ...rows[2], ...rows['3m'], ...rows['2m']]; // [BLDG-A56] 반전본 행도 A53 무리
  let n = 0;
  for (const k of [3, 2]) for (const t of tb[k]) if (!mine.some(m => Math.abs(m[0] - t[0]) < 2 && Math.abs(m[2] - t[2]) < 2 && Math.hypot(m[0] - t[0], m[2] - t[2]) < 2)) { rows[hash(t[0], t[2], 6) < 0.5 ? k : k + 'm'].push(t); n++; } // [BLDG-A56] 대야 옆도 반은 좌우 반전 모델(자리·yaw·배율 그대로)
  console.log(`[alley-bags] [B91] 대야 옆 봉투 ${n}무리 추가 → 세 봉투 ${rows[3].length}+${rows['3m'].length} · 두 봉투 ${rows[2].length}+${rows['2m'].length} · 400m 원 안 최대 ${['3', '3m', '2', '2m'].map(q => peakOf(rows[q])).join('·')}(슬롯 상한 200)`);
}
bakeSlot('alley-bags-3', rows[3], { dir: DIR });
bakeSlot('alley-bags-2', rows[2], { dir: DIR });
bakeSlot('alley-bags-3m', rows['3m'], { dir: DIR });
bakeSlot('alley-bags-2m', rows['2m'], { dir: DIR });
