#!/usr/bin/env node
// Tunnel entrances that stood halfway up the hillside (data step, runtime JS 0 B).
//   The tunnel line of the map runs until deep in the slope of the 10 m ground model, and its floor took the height of the ground
//   there: Bugak Tunnel began 20 m above its street, and the street climbed the slope like a ramp with a step at the top.
//   Each entrance listed here moves out along the axis to the foot of the slope, down to the level of the street. The floor climbs
//   from there at GRADE at most until it meets the old one. The street ends at the new entrance.
//   ESTIMATE: no survey of the portals is used, the place and level come from the ground model.
// 산비탈 중턱에 떠 있던 터널 입구를 비탈 아래 길 높이로 내린다 (추정).
// Order: before fix-tunnel-cover.mjs and add-tunnel-map-roads.mjs. A second run changes nothing.
// Usage: node scripts/lower-tunnel-portals.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { heightAt as ground } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const GRADE = .06, LIFT = .15, CEILING = 6.7, STEP = 2;
// name, the old end of the tunnel (metres), metres to move out, direction to move in when it is not the tunnel's own axis
export const PORTALS = [
  ['북악터널', 1053.5, -5024.1, 20], ['일원터널', 8635.6, 9069.8, 11], ['일원터널', 8662.2, 9063.9, 11],
  // two lines through one bore (tunnel-pairs.js): they move side by side
  ['남산2호터널', 1066, 2430.8, 20, .655, -.7556], ['남산2호터널', 1063.2, 2427.5, 20, .655, -.7556], ['삼청터널', 500.8, -3256, 15],
  // expressways north, west and south of Seoul, class 0
  ['고속도로 터널', 9455.4, -12308, 35], ['고속도로 터널', 9438.9, -12270.8, 28], ['고속도로 터널', -15006.3, -2149.4, 30], ['고속도로 터널', 7323.7, 10268.1, 10],
];
const at = f => path.join(ROOT, f), read = f => fs.readFileSync(at(f)), json = f => JSON.parse(read(f)), { hypot, floor, round, min } = Math;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), out = new Map();

// road-structures.bin (RSTR): decimetres
const F = 'public/data/road-structures.bin', buf = read(F), items = [];
let o = 8;
for (let k = 0, n = buf.readUInt32LE(4); k < n; k++) {
  const t = buf[o], w = buf[o + 1], m = buf.readUInt16LE(o + 2), P = []; o += 4;
  for (let i = 0; i < m; i++, o += 10) P.push([buf.readInt32LE(o), buf.readInt32LE(o + 4), buf.readInt16LE(o + 8)]);
  items.push({ t, w, P });
}
const tail = buf.subarray(o), moved = [];
for (const [name, X, Z, shift, DX, DZ] of PORTALS) {
  const is = p => p[0] === round(X * 10) && p[1] === round(Z * 10);
  const it = items.find(q => q.t === 2 && (is(q.P[0]) || is(q.P.at(-1))));
  if (!it) continue; // moved by an earlier run
  const back = is(it.P.at(-1)), P = back ? it.P.reverse() : it.P;
  const inner = P.find((p, i) => i && hypot(p[0] - P[0][0], p[1] - P[0][1]) > 50), L = hypot(inner[0] - P[0][0], inner[1] - P[0][1]);
  const ux = DX ?? (inner[0] - P[0][0]) / L, uz = DZ ?? (inner[1] - P[0][1]) / L, x = X - ux * shift, z = Z - uz * shift, y = ground(x, z) + LIFT;
  // stations every 2 m near the entrance, so the bend in the floor and the opening in the ground follow the slope
  const line = [[round(x * 10), round(z * 10), round(y * 10)]];
  let d = shift;
  P.forEach((p, i) => {
    if (i) {
      const a = P[i - 1], l = hypot(p[0] - a[0], p[1] - a[1]) / 10, n = d < 400 ? Math.ceil(l / 20) : 1;
      for (let k = 1; k < n; k++) { const f = k / n, h = a[2] + (p[2] - a[2]) * f, cap = (y + GRADE * (d + l * f)) * 10; if (cap < h) line.push([round(a[0] + (p[0] - a[0]) * f), round(a[1] + (p[1] - a[1]) * f), round(cap)]); }
      d += l;
    }
    line.push([p[0], p[1], round(min(p[2], (y + GRADE * d) * 10))]);
  });
  const hole = items.findIndex(q => q.t === 5 && (is(q.P[0]) || is(q.P.at(-1)))), Q = [];
  for (let s = 0; s < 60; s += STEP) { const a = x + ux * s, b = z + uz * s; if (s && ground(a, b) > y + GRADE * s + CEILING) break; Q.push([round(a * 10), round(b * 10), 0]); }
  if (hole < 0 || Q.length < 2) throw Error('no opening in the ground at ' + name);
  items[hole].P = [Q[0], Q.at(-1)];
  it.P = back ? line.reverse() : line;
  moved.push({ name, X, Z, x, z, ux, uz, shift, half: it.w / 20 });
  console.log(`[lower-tunnel-portals] ${name}: ${(P[0][2] / 10 - y).toFixed(1)} m lower, ${shift} m further out, opening ${(Q.length - 1) * STEP} m`);
}

// Ends that hang over their street: the floor stood up to 5.5 m above the ground, so the open approach ended in the air like a
// jump ramp (Namsan Tunnel 1 above Hannam-daero). They come down to the street, unless a raised road arrives at that height.
const near = new Map(), decks = (x, z) => {
  const out = [];
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const k = (floor(x / 500) + a) + '_' + (floor(z / 500) + b), f = `public/chunks/c_${k}.bin`;
    if (!near.has(k)) near.set(k, fs.existsSync(at(f)) ? decodeChunk(ab(read(f))).roads.filter(r => r.c <= 4 && r.flags & RFLAG_BRIDGE) : []);
    out.push(...near.get(k));
  }
  return out;
};
const legD = (x, z, p, i) => { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, t = Math.max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - ax - dx * t, z - az - dz * t); };
let lowered = 0;
for (const it of items) if (it.t === 2) for (const back of [false, true]) {
  const P = back ? it.P.toReversed() : it.P, [x, z, h] = P[0].map(v => v / 10), g = ground(x, z);
  if (!(h - g > .3) || decks(x, z).some(r => { for (let i = 2; i < r.pts.length; i += 2) if (legD(x, z, r.pts, i) < 6) return true; })) continue;
  // a short tunnel between two streets of different height climbs as steeply as it must to meet the other one
  const far = P.at(-1), L = P.reduce((l, p, i) => i ? l + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) / 10 : 0, 0), y = g + LIFT;
  const rise = Math.max(GRADE, (min(far[2] / 10, ground(far[0] / 10, far[1] / 10) + LIFT) - y) / L), line = [[P[0][0], P[0][1], round(y * 10)]];
  for (let i = 1, d = 0; i < P.length; i++) {
    const a = P[i - 1], p = P[i], l = hypot(p[0] - a[0], p[1] - a[1]) / 10, n = d < 200 ? Math.ceil(l / 10) : 1;
    for (let k = 1; k < n; k++) { const f = k / n, cap = (y + rise * (d + l * f)) * 10; if (cap < a[2] + (p[2] - a[2]) * f) line.push([round(a[0] + (p[0] - a[0]) * f), round(a[1] + (p[1] - a[1]) * f), round(cap)]); }
    d += l; line.push([p[0], p[1], round(min(p[2], (y + rise * d) * 10))]);
  }
  it.P = back ? line.reverse() : line; lowered++;
}
console.log(`[lower-tunnel-portals] ${lowered} tunnel ends brought down to their street`);
if (!moved.length && !lowered) { console.log('[lower-tunnel-portals] nothing to move'); process.exit(0); }
{
  const nb = Buffer.alloc(8 + tail.length + items.reduce((s, q) => s + 4 + q.P.length * 10, 0)); buf.copy(nb, 0, 0, 8);
  let p = 8;
  for (const { t, w, P } of items) { nb[p] = t; nb[p + 1] = w; nb.writeUInt16LE(P.length, p + 2); p += 4; for (const [x, z, y] of P) { nb.writeInt32LE(x, p); nb.writeInt32LE(z, p + 4); nb.writeInt16LE(y, p + 8); p += 10; } }
  tail.copy(nb, p); out.set(F, nb);
}

// the street ends where the tunnel begins now
const man = json('public/chunks/manifest.json'), ARCH = 'public/data/arch-map/index.json', arch = json(ARCH), seen = new Set();
for (const m of moved) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) seen.add((floor(m.x / 500) + a) + '_' + (floor(m.z / 500) + b));
for (const k of seen) {
  const f = `public/chunks/c_${k}.bin`; if (!fs.existsSync(at(f))) continue;
  const c = decodeChunk(ab(read(f))); let cut = 0;
  for (const r of c.roads) for (const m of moved) {
    if (r.c > 3) continue;
    const p = []; for (let i = 0; i < r.pts.length; i += 2) p.push([r.pts[i], r.pts[i + 1]]);
    const s = q => (q[0] - m.x) * m.ux + (q[1] - m.z) * m.uz, side = q => Math.abs((q[1] - m.z) * m.ux - (q[0] - m.x) * m.uz);
    const inside = q => s(q) > .05 && s(q) < m.shift + 14 && side(q) < m.half + 3;
    if (!p.some(inside)) continue;
    let q = p;
    for (const end of [0, 1]) {
      if (end) q = q.slice().reverse();
      while (q.length > 1 && inside(q[0]) && inside(q[1])) q = q.slice(1);
      if (inside(q[0]) && q.length > 1 && s(q[1]) <= 0) { const [A, B] = q, t = s(A) / (s(A) - s(B)); q = [[A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], ...q.slice(1)]; }
      if (end) q = q.slice().reverse();
    }
    // a piece that lay wholly in the slope shrinks to a stub at the entrance: road numbers must not shift
    if (q.length < 2 || q.every(inside)) q = [[m.x - m.ux * .6, m.z - m.uz * .6], [m.x, m.z]];
    r.pts = q.flat(); cut++;
    console.log(`[lower-tunnel-portals] street in c_${k} (class ${r.c}, ${r.w.toFixed(1)} m) ends at the entrance of ${m.name}`);
  }
  if (!cut) continue;
  const raw = Buffer.from(encodeChunk(c.tx, c.tz, c.buildings, c.roads)), dg = createHash('sha256').update(raw).digest(), inst = `public/data/arch-inst/${k}.bin`, name = `c_${k}.bin`;
  out.set(f, raw);
  if (fs.existsSync(at(inst))) { const b = read(inst); dg.copy(b, 16, 0, 32); out.set(inst, b); }
  if (arch.chunks[name]) arch.chunks[name].chunkSha256 = dg.toString('hex');
  const key = k.replace('_', ','); man.chunks[key] = { ...man.chunks[key], bytes: raw.length };
}
out.set(ARCH, JSON.stringify(arch)); out.set('public/chunks/manifest.json', JSON.stringify(man));
if (CHECK) process.exit(1);
for (const [f, b] of out) fs.writeFileSync(at(f), b);
