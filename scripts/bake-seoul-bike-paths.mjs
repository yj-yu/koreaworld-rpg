#!/usr/bin/env node
// 서울 한강 자전거길(public/traffic-ext/bike-paths-seoul.json): 지방 강변 자전거(public/traffic-ext/cyclists.js)를 서울 한강공원에도.
// 서울 Near 청크(public/chunks/c_*.bin, OSM ODbL)의 산책,자전거 길(c 7: footway, path, cycleway, steps)에서 한강 중심선
// 한강 물(지형 타일 public/chunks/height_*.bin 피복 3 중 한강 중심선 public/data/hangang-water.json spine 띠 안 칸)에서 WATER_R m 안,
// 강과 나란하고(COS), 물까지 그은 선이 강변 큰길(c 1, 2)을 건너지 않는(둑 안쪽 한강공원) 조각만 고른다.
// 청크 경계에서 끊긴 조각은 끝점이 JOIN m 안이고 방향이 이어지면 잇고, MIN_PATH m 넘는 길만 남긴다.
// 실제 OSM 선이지만 자전거길(cycleway)과 산책로가 섞여 있다(청크가 종류를 나누지 않음): 한강공원은 둘이 나란히 붙어 있어 같은 띠로 본다(단순화).
//   node scripts/bake-seoul-bike-paths.mjs          -> public/traffic-ext/bike-paths-seoul.json
//   node scripts/bake-seoul-bike-paths.mjs --check  -> 다시 구워 비교
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/traffic-ext/bike-paths-seoul.json');
const DIR = path.join(ROOT, 'public/chunks');
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/hangang-water.json'), 'utf8')).spine;
// 한강 물에서 WATER_R m 안, 강 방향과 이루는 각의 코사인 COS 넘게, 잇는 끝점 거리 JOIN m, 남기는 길 MIN_PATH m
const WATER_R = 220, COS = 0.8, JOIN = 1.5, MIN_PATH = 300;

// 가장 가까운 중심선 점: 거리, 반폭, 접선
function spineAt(x, z) {
  let best = { d: Infinity };
  for (let i = 1; i < S.length; i++) {
    const [ax, az, aw] = S[i - 1], [bx, bz, bw] = S[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best.d) { const l = Math.sqrt(L); best = { d, hw: (aw + (bw - aw) * t) / 2, tx: dx / l, tz: dz / l }; }
  }
  return best;
}
// 한강 물 칸(격자 WCELL m로 묶음)
const WCELL = 100, water = new Map();
function loadWater() {
  for (const f of fs.readdirSync(DIR).sort()) {
    const m = f.match(/^height_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue;
    const q0 = spineAt(+m[1] * 1000 + 500, +m[2] * 1000 + 500); if (q0.d - q0.hw > 1200) continue;
    let t; try { t = decodeTerrainTile(fs.readFileSync(path.join(DIR, f)), false); } catch { continue; }
    for (let j = t.halo; j < t.n - t.halo; j++) for (let i = t.halo; i < t.n - t.halo; i++) {
      if (t.cover[j * t.n + i] !== 3) continue;
      const x = t.x0 + i * t.cell, z = t.z0 + j * t.cell, q = spineAt(x, z); if (q.d > q.hw + 100) continue; // 한강 본류만 (샛강, 연못 뺌)
      const k = Math.floor(x / WCELL) + ',' + Math.floor(z / WCELL); (water.get(k) || water.set(k, []).get(k)).push(x, z);
    }
  }
}
function nearWater(x, z) {
  let best = Infinity, bx = 0, bz = 0; const r = Math.ceil(WATER_R / WCELL), i0 = Math.floor(x / WCELL), j0 = Math.floor(z / WCELL);
  for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) { const a = water.get(i + ',' + j); if (a) for (let k = 0; k < a.length; k += 2) { const d = Math.hypot(a[k] - x, a[k + 1] - z); if (d < best) { best = d; bx = a[k]; bz = a[k + 1]; } } }
  return best <= WATER_R ? [bx, bz] : null;
}
const keepSeg = (x0, z0, x1, z1) => {
  const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.01) return false;
  const q = spineAt((x0 + x1) / 2, (z0 + z1) / 2);
  return Math.abs(((x1 - x0) * q.tx + (z1 - z0) * q.tz) / l) >= COS;
};
// 강변 큰길(c 1, 2: 올림픽대로, 강변북로 등)과 강 사이인지: 점에서 강 쪽으로 물가까지 그은 선이 강과 나란한 큰길을 건너면 둑 바깥 동네 길이라 뺀다
const ROAD_CELL = 200, big = new Map();
const cellsOf = (x0, z0, x1, z1, f) => { for (let i = Math.floor(Math.min(x0, x1) / ROAD_CELL); i <= Math.floor(Math.max(x0, x1) / ROAD_CELL); i++) for (let j = Math.floor(Math.min(z0, z1) / ROAD_CELL); j <= Math.floor(Math.max(z0, z1) / ROAD_CELL); j++) f(i + ',' + j); };
const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
function landward(x, z) {
  const w = nearWater(x, z); if (!w) return true;
  const A = [x, z], B = w;
  let hit = false;
  cellsOf(A[0], A[1], B[0], B[1], k => { if (!hit) for (const s of big.get(k) || []) if (cross(A, B, [s[0], s[1]], [s[2], s[3]])) { hit = true; break; } });
  return hit;
}

function bake() {
  // 0. 서울 청크, 물 칸 읽기: 한강 가까운 것만
  loadWater();
  const chunks = [];
  for (const f of fs.readdirSync(DIR).sort()) {
    const m = f.match(/^c_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue;
    const q = spineAt(+m[1] * 500 + 250, +m[2] * 500 + 250); if (q.d - q.hw > 600) continue;
    try { chunks.push(decodeChunk(fs.readFileSync(path.join(DIR, f)))); } catch { /* 깨진 청크 건너뜀 */ }
  }
  for (const c of chunks) for (const r of c.roads) if (r.c <= 2 && !(r.flags & 1)) {
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), q = spineAt((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      if (l < 0.01 || Math.abs(((p[i + 2] - p[i]) * q.tx + (p[i + 3] - p[i + 1]) * q.tz) / l) < 0.7) continue;
      const s = [p[i], p[i + 1], p[i + 2], p[i + 3]]; cellsOf(s[0], s[1], s[2], s[3], k => (big.get(k) || big.set(k, []).get(k)).push(s));
    }
  }
  // 1. 띠 안, 강과 나란하고 강변 큰길 안쪽인 이어진 조각들
  const pieces = [];
  for (const c of chunks) for (const r of c.roads) {
    if (r.c !== 7 || (r.flags & 1)) continue; // 다리 위 길 뺌
    const p = r.pts; let cur = null;
    for (let i = 0; i + 3 < p.length; i += 2) {
      if (keepSeg(p[i], p[i + 1], p[i + 2], p[i + 3]) && !landward((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2)) { if (!cur) pieces.push(cur = [p[i], p[i + 1]]); cur.push(p[i + 2], p[i + 3]); } else cur = null;
    }
  }
  // 2. 끝점이 JOIN m 안이고 방향이 이어지면 잇기 (한 번에 하나씩, 결정적 순서)
  const r1 = v => Math.round(v * 10) / 10;
  const end = (p, head) => head ? [p[0], p[1], p[0] - p[2], p[1] - p[3]] : [p.at(-2), p.at(-1), p.at(-2) - p.at(-4), p.at(-1) - p.at(-3)];
  const rev = p => { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
  let list = pieces.map(p => p.map(r1)), joined = true;
  while (joined) {
    joined = false;
    outer: for (let a = 0; a < list.length; a++) for (let b = 0; b < list.length; b++) {
      if (a === b) continue;
      for (const [ra, rb] of [[false, false], [false, true], [true, false]]) {
        const A = ra ? rev(list[a]) : list[a], B = rb ? rev(list[b]) : list[b];
        const [ax, az, adx, adz] = end(A, false), [bx, bz, bdx, bdz] = end(B, true);
        if (Math.hypot(ax - bx, az - bz) > JOIN) continue;
        // A 끝의 나가는 방향과 B 머리의 들어오는 방향(-bd)이 60도 안
        const la = Math.hypot(adx, adz) || 1, lb = Math.hypot(bdx, bdz) || 1;
        if ((adx * -bdx + adz * -bdz) / la / lb < 0.5) continue;
        list[a] = A.concat(B.slice(Math.hypot(ax - bx, az - bz) < 0.05 ? 2 : 0)); list.splice(b, 1); joined = true; break outer;
      }
    }
  }
  const len = p => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L; };
  const paths = list.filter(p => len(p) >= MIN_PATH).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {
    version: 1, estimated: false,
    source: 'scripts/bake-seoul-bike-paths.mjs: OpenStreetMap (ODbL) path, footway and cycleway lines of the Seoul near chunks (c 7) along the Han river (public/data/hangang-water.json spine), cycle and walking paths of the riverside parks together',
    rivers: [{ id: 'hangang', name: '한강', city: '서울', paths }],
    km: Math.round(paths.reduce((t, p) => t + len(p), 0) / 100) / 10,
  };
}

const out = JSON.stringify(bake());
if (process.argv.includes('--check')) {
  const old = fs.readFileSync(OUT, 'utf8');
  if (old.trim() !== out) { console.error('bike-paths-seoul.json differs from a new bake'); process.exit(1); }
  console.log('bike-paths-seoul.json ok');
} else {
  fs.writeFileSync(OUT, out + '\n');
  const d = JSON.parse(out);
  console.log('paths', d.rivers[0].paths.length, 'km', d.km, 'bytes', out.length);
}
