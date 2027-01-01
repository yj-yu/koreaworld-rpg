#!/usr/bin/env node
// Shops (public/chunks/s_*.json, Overture places) that stand on no building: a ground floor shop needs a building within a few metres.
// Lists clusters of such shops (3 or more within 40 m), largest first: these are places where the chunk data lacks buildings that
// exist (the blocks south of Mangwon market were one). Usage: node scripts/audit-shops-without-buildings.mjs [--json] [--min=3] [--gap=12]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CHK = path.join(ROOT, 'public/chunks');
const arg = (k, d) => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
const MIN = arg('min', 3), GAP = arg('gap', 12), JSONOUT = process.argv.includes('--json');
const origin = JSON.parse(fs.readFileSync(path.join(CHK, 'manifest.json'), 'utf8')).origin;
const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
// buildings in a 25 m grid
const BG = new Map();
let nb = 0;
for (const f of fs.readdirSync(CHK)) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const raw = fs.readFileSync(path.join(CHK, f)), d = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  for (const b of d.buildings) {
    const P = b.pts; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    const q = { P, x0, x1, z0, z1 }; nb++;
    for (let x = Math.floor((x0 - GAP) / 25); x <= Math.floor((x1 + GAP) / 25); x++) for (let z = Math.floor((z0 - GAP) / 25); z <= Math.floor((z1 + GAP) / 25); z++) (BG.get(x + ',' + z) || BG.set(x + ',' + z, []).get(x + ',' + z)).push(q);
  }
}
const near = (x, z) => {
  for (const q of BG.get(Math.floor(x / 25) + ',' + Math.floor(z / 25)) || []) {
    if (x < q.x0 - GAP || x > q.x1 + GAP || z < q.z0 - GAP || z > q.z1 + GAP) continue;
    if (pip(x, z, q.P)) return true;
    const P = q.P, n = P.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (segD(x, z, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]) < GAP) return true; }
  }
  return false;
};
const seen = new Set(), orphan = [];
let ns = 0;
for (const f of fs.readdirSync(CHK)) {
  if (!/^s_-?\d+_-?\d+\.json$/.test(f)) continue;
  for (const [x, z, , , label] of JSON.parse(fs.readFileSync(path.join(CHK, f), 'utf8'))) {
    const k = Math.round(x) + ',' + Math.round(z) + ',' + label;
    if (!label || seen.has(k)) continue;
    seen.add(k); ns++;
    if (!near(x, z)) orphan.push([x, z, label]);
  }
}
// clusters: single link within 40 m
const cl = [], used = new Uint8Array(orphan.length);
for (let i = 0; i < orphan.length; i++) {
  if (used[i]) continue;
  const c = [i]; used[i] = 1;
  for (let k = 0; k < c.length; k++) for (let j = 0; j < orphan.length; j++) if (!used[j] && Math.hypot(orphan[j][0] - orphan[c[k]][0], orphan[j][1] - orphan[c[k]][1]) < 40) { used[j] = 1; c.push(j); }
  if (c.length >= MIN) {
    const xs = c.map(j => orphan[j][0]), zs = c.map(j => orphan[j][1]), x = xs.reduce((a, b) => a + b) / c.length, z = zs.reduce((a, b) => a + b) / c.length;
    cl.push({ n: c.length, x: +x.toFixed(1), z: +z.toFixed(1), lat: +(origin.lat - z / origin.kz).toFixed(5), lon: +(origin.lon + x / origin.kx).toFixed(5), names: c.slice(0, 4).map(j => orphan[j][2]) });
  }
}
cl.sort((a, b) => b.n - a.n);
if (JSONOUT) console.log(JSON.stringify({ buildings: nb, shops: ns, orphans: orphan.length, clusters: cl }, null, 1));
else {
  console.log(`[audit-shops-without-buildings] ${ns} shops, ${orphan.length} with no building within ${GAP} m, ${cl.length} clusters of ${MIN}+`);
  for (const c of cl.slice(0, 40)) console.log(`${String(c.n).padStart(4)}  ${c.lat},${c.lon}  (${c.x}, ${c.z})  ${c.names.join(', ')}`);
}
