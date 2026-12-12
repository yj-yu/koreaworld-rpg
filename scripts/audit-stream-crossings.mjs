#!/usr/bin/env node
// 다리 없이 하천 골(물 피복 또는 깊은 골)을 건너는 지상 도로 찾기: 도로 중심선을 2 m마다 따라가며
// 양쪽 30 m 안의 지면을 이은 선보다 DEPTH m 넘게 꺼진 구간(골)을 찾는다.
//   node scripts/audit-stream-crossings.mjs [--near=lat,lon,r] [--json=f] [--top=N]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile, RFLAG_BRIDGE } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CH = path.join(ROOT, 'public/chunks');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const DEPTH = +(arg('depth') ?? 2), MAXSPAN = 40;
const man = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8')), O = man.origin;
const toLL = (x, z) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6)];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const tiles = new Map();
const tile = (x, z) => { const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz; if (!tiles.has(k)) { const p = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(p) ? decodeTerrainTile(ab(fs.readFileSync(p)), 1) : null); } return tiles.get(k); };
const hAt = (x, z) => { const t = tile(x, z); if (!t) return NaN; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = t.n, H = t.heights, o = j * n + i; return H[o] * (1 - u) * (1 - v) + H[o + 1] * u * (1 - v) + H[o + n] * (1 - u) * v + H[o + n + 1] * u * v; };
const cvAt = (x, z) => { const t = tile(x, z); if (!t) return -1; return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)]; };
let keys = Object.keys(man.chunks), area = null;
if (arg('near')) { const [la, lo, r = 600] = arg('near').split(',').map(Number), x = (lo - O.lon) * O.kx, z = -(la - O.lat) * O.kz; area = [x, z, r]; keys = keys.filter(k => { const [a, b] = k.split(',').map(Number); return Math.abs((a + .5) * 500 - x) < r + 250 && Math.abs((b + .5) * 500 - z) < r + 250; }); }
const out = [], seen = new Set();
for (const k of keys) {
  const p = path.join(CH, `c_${k.replace(',', '_')}.bin`); if (!fs.existsSync(p)) continue;
  const ch = decodeChunk(ab(fs.readFileSync(p)));
  ch.roads.forEach((r, ri) => {
    if (r.c > 5 || (r.flags & RFLAG_BRIDGE) || r.pts.length < 4) return;
    // resample the centreline every 2 m
    const S = [];
    for (let i = 2; i < r.pts.length; i += 2) { const ax = r.pts[i - 2], az = r.pts[i - 1], bx = r.pts[i], bz = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 2)); for (let q = i == 2 ? 0 : 1; q <= m; q++) S.push([ax + (bx - ax) * q / m, az + (bz - az) * q / m]); }
    const h = S.map(([x, z]) => hAt(x, z)), n = S.length;
    for (let i = 1; i < n - 1; i++) {
      // dip below the chord between the highest points within 15 m (7 samples) and up to MAXSPAN/2 on each side
      let a = i, b = i;
      for (let j = i - 1; j >= Math.max(0, i - MAXSPAN / 2); j--) if (h[j] > h[a]) a = j;
      for (let j = i + 1; j <= Math.min(n - 1, i + MAXSPAN / 2); j++) if (h[j] > h[b]) b = j;
      if (a == i || b == i) continue;
      const chord = h[a] + (h[b] - h[a]) * (i - a) / (b - a), dip = chord - h[i];
      if (dip < DEPTH) continue;
      const [x, z] = S[i];
      if (area && Math.hypot(x - area[0], z - area[1]) > area[2]) continue;
      const key = Math.round(x / 15) + ',' + Math.round(z / 15);
      if (seen.has(key)) continue;
      // the deepest sample of this dip only
      let best = i; for (let j = a + 1; j < b; j++) if (chord - h[j] > chord - h[best]) best = j;
      if (best != i) continue;
      seen.add(key);
      // water cells within 6 m of the centreline: few along the dip = the road crosses a stream, many = it runs along one
      const wet = S.slice(a, b + 1).filter(([x, z]) => [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].some(([dx, dz]) => cvAt(x + dx, z + dz) == 3)).length;
      const water = wet ? (wet * 2 > (b - a) * 2 * .6 ? 'along' : 'cross') : '';
      out.push({ ll: toLL(x, z), x: Math.round(x), z: Math.round(z), dip: +dip.toFixed(1), span: (b - a) * 2, c: r.c, w: r.w, water, ck: k, ri, a: S[a].map(Math.round), b: S[b].map(Math.round) });
    }
  });
}
out.sort((p, q) => q.dip - p.dip);
console.log(JSON.stringify({ crossings: out.length, cross: out.filter(o => o.water == 'cross').length, along: out.filter(o => o.water == 'along').length, over5m: out.filter(o => o.dip > 5).length }));
for (const o of out.slice(0, +(arg('top') ?? 15))) console.log(JSON.stringify(o));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out));
