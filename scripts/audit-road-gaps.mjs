#!/usr/bin/env node
// 도로 끊김 감사: 지상 도로(동네길 이상과 보행로)의 끝점이 다른 도로 띠 안에 닿지 않고 가까이(0.3 ~ 12 m)에서 멈춘 곳을 찾는다.
// 막다른 길(근처에 다른 도로 없음)은 정상으로 본다. 청크 경계를 넘는 도로도 같은 도로망으로 합쳐 본다.
//   node scripts/audit-road-gaps.mjs [--near=lat,lon,r] [--max=12] [--json=out.json] [--top=20]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { RFLAG_BRIDGE } from '../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CH = path.join(ROOT, 'public/chunks');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const MAXG = +(arg('max') ?? 12), MAXC = +(arg('class') ?? 6);
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6)];
let keys = Object.keys(manifest.chunks), area = null;
if (arg('near')) {
  const [la, lo, r = 800] = arg('near').split(',').map(Number), [x, z] = toXZ(la, lo);
  area = [x, z, r];
  keys = keys.filter(k => { const [tx, tz] = k.split(',').map(Number); return Math.abs((tx + .5) * 500 - x) < r + 500 && Math.abs((tz + .5) * 500 - z) < r + 500; });
}
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

// 같은 도로가 이웃 청크에 겹쳐 들어 있으므로 (c, w, 점들)로 중복을 지운다
const roads = [], seen = new Set();
for (const k of keys) {
  const f = path.join(CH, `c_${k.replace(',', '_')}.bin`);
  if (!fs.existsSync(f)) continue;
  let ch; try { ch = decodeChunk(ab(f)); } catch { continue; }
  for (const r of ch.roads) {
    if (r.c > MAXC || r.pts.length < 4) continue;
    const P = Array.from(r.pts), sig = r.c + ':' + r.w + ':' + P.map(v => Math.round(v * 2)).join(',');
    if (seen.has(sig)) continue;
    seen.add(sig);
    roads.push({ c: r.c, w: r.w, br: !!(r.flags & RFLAG_BRIDGE), P });
  }
}
// 25 m 격자에 선분을 넣는다
const G = new Map(), gk = (i, j) => i * 100003 + j;
roads.forEach((r, ri) => {
  for (let i = 2; i < r.P.length; i += 2) {
    const ax = r.P[i - 2], az = r.P[i - 1], bx = r.P[i], bz = r.P[i + 1], pad = r.w / 2 + MAXG;
    for (let gi = Math.floor((Math.min(ax, bx) - pad) / 25); gi <= Math.floor((Math.max(ax, bx) + pad) / 25); gi++)
      for (let gj = Math.floor((Math.min(az, bz) - pad) / 25); gj <= Math.floor((Math.max(az, bz) + pad) / 25); gj++) {
        const q = gk(gi, gj); (G.get(q) || G.set(q, []).get(q)).push([ri, i]);
      }
  }
});
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };

const gaps = [], cls = {};
let ends = 0;
roads.forEach((r, ri) => {
  if (r.br) return; // 교량 끝은 road-continuity 시험이 본다
  for (const e of [0, 1]) {
    const n = r.P.length, x = r.P[e ? n - 2 : 0], z = r.P[e ? n - 1 : 1];
    if (area && Math.hypot(x - area[0], z - area[1]) > area[2]) continue;
    ends++;
    let best = Infinity, bw = 0, bc = -1, touch = false;
    for (const [rj, i] of G.get(gk(Math.floor(x / 25), Math.floor(z / 25))) || []) {
      const o = roads[rj];
      // 자기 도로의 끝 가까운 선분은 빼되, 자기 자신과 다시 만나는 고리(끝에서 20 m 넘게 떨어진 부분)는 본다
      if (rj === ri) { const k = e ? n - 2 : 0; if (Math.abs(i - k) <= 12) continue; }
      const d = segD(x, z, o.P[i - 2], o.P[i - 1], o.P[i], o.P[i + 1]) - o.w / 2;
      if (d <= .3) { touch = true; break; }
      if (d < best) best = d, bw = o.w, bc = o.c;
    }
    if (touch || best > MAXG) continue;
    // 자기 폭의 절반 안이면 띠끼리 겹쳐 보이므로 끊김이 아니다
    if (best <= r.w / 2 - .2) continue;
    const kind = `${r.c <= 4 ? 'car' : 'foot'}->${bc <= 4 ? 'car' : 'foot'}`;
    cls[kind] = (cls[kind] || 0) + 1;
    gaps.push({ ll: toLL(x, z), x: Math.round(x), z: Math.round(z), gapM: +best.toFixed(1), c: r.c, w: r.w, toC: bc, toW: bw, kind });
  }
});
gaps.sort((a, b) => (a.c - b.c) || (b.gapM - a.gapM));
const sum = { roads: roads.length, ends, gaps: gaps.length, carGaps: gaps.filter(g => g.c <= 4).length, byKind: cls };
console.log(JSON.stringify(sum));
for (const g of gaps.slice(0, +(arg('top') ?? 20))) console.log(JSON.stringify(g));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ sum, gaps }));
