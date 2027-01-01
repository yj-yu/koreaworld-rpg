#!/usr/bin/env node
// The galleries round the court of Myeongjeongjeon stood 2.5 m above the court on a stone base, because the coarse terrain has a pit north of them.
// Lets them down to 0.7 m above the court. The north gallery runs on to the street, 4 m lower, so from the edge of the court it follows the ground.
// Its long base and ridge are cut there first. Edits the built model, so run it again after build-palaces.sh and before paint-palace-grounds.mjs
// (galleryLift). The small house north of the gallery comes up with the ground. A second run changes nothing. All heights are estimates.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.resolve(import.meta.dirname, '../..'), GLB = 'public/models/heroes/palace-changgyeonggung.glb', META = path.join(ROOT, 'public/data/landmarks-meta.json');
const DROP = 1.8, BEND = 90, END = 145.5, FALL = 4.2, RISE = 2.1; // metres in the frame of the model, x to the east
const fall = x => FALL * Math.max(0, Math.min(1, (x - BEND) / (END - BEND)));
let meta = fs.readFileSync(META, 'utf8');
const all = JSON.parse(meta), entry = all.meta.find(m => m.id === 'palace-changgyeonggung');
// Boxes that stop a person: the north gallery with its gate, then the wings of the court
const near = (q, x, z) => q.pts && q.pts.some(p => Math.hypot(p[0] - x, p[1] - z) < .1);
const [NORTH, ...REST] = [[12.54, 246.97], [81.6, 235.91], [90.66, 249.79], [-8.58, 266.99], [-2.61, 271.78], [24.33, 254.64]].map(([x, z]) => entry.coll.find(q => near(q, x, z)));
const HOUSE = entry.coll.find(q => near(q, 103.16, 236.69));
if (!HOUSE || !NORTH || REST.some(q => !q)) throw Error('boxes not found');
if (NORTH.h !== 16.89) { console.log('[changgyeong gallery] already low'); process.exit(0); }
const inside = (p, x, z) => {
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  let c = false;
  const P = p.map(([a, b]) => { const l = Math.hypot(a - cx, b - cz); return [a + (a - cx) / l, b + (b - cz) / l]; }); // one metre wider
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const buf = fs.readFileSync(path.join(ROOT, GLB)), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(28 + jl);
const views = J.bufferViews.map(v => {
  const e = v.extensions.EXT_meshopt_compression, raw = new Uint8Array(e.count * e.byteStride);
  MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter);
  return Buffer.from(raw);
});
const KIND = { 5120: ['Int8', 1], 5121: ['UInt8', 1], 5122: ['Int16', 2], 5123: ['UInt16', 2] }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const lists = new Map();
let moved = 0, cuts = 0;
for (const node of J.nodes) for (const p of J.meshes[node.mesh]?.primitives || []) {
  const attrs = Object.entries(p.attributes).map(([name, i]) => {
    const a = J.accessors[i], [kind, size] = KIND[a.componentType], st = J.bufferViews[a.bufferView].byteStride, le = size > 1 ? 'LE' : '', b = views[a.bufferView];
    return { name, i, view: a.bufferView, rows: Array.from({ length: a.count }, (_, k) => Array.from({ length: SIZE[a.type] }, (_, c) => b['read' + kind + le](k * st + c * size))), kind: kind + le, size, st };
  });
  const pos = attrs.find(a => a.name === 'POSITION').rows, S = node.scale[0] / 32767, T = node.translation, X = i => pos[i][0] * S + T[0], Z = i => pos[i][2] * S + T[2];
  const index = [p.indices, ...(p.extras?.far || [])];
  for (const i of index) { const a = J.accessors[i], b = views[a.bufferView]; lists.set(i, Array.from({ length: a.count }, (_, k) => b.readUInt16LE((a.byteOffset || 0) + k * 2))); }
  // Parts that hang together, told by the place of their corners
  const name = new Map(), root = [], own = pos.map(q => { const k = q.slice(0, 3).join(); if (!name.has(k)) { name.set(k, root.length); root.push(root.length); } return name.get(k); });
  const find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (const i of index) { const l = lists.get(i); for (let t = 0; t < l.length; t += 3) { const a = find(own[l[t]]); root[find(own[l[t + 1]])] = a; root[find(own[l[t + 2]])] = a; } }
  const parts = new Map(); pos.forEach((_, i) => { const c = find(own[i]); if (!parts.has(c)) parts.set(c, []); parts.get(c).push(i); });
  const down = new Map(), up = []; // corner -> does it follow the ground (north gallery) or not
  for (const part of parts.values()) {
    const mid = f => { const v = part.map(f); return (Math.min(...v) + Math.max(...v)) / 2; }, x = mid(X), z = mid(Z), north = inside(NORTH.pts, x, z);
    if (north || REST.some(q => inside(q.pts, x, z))) for (const i of part) down.set(i, north);
    else if (inside(HOUSE.pts, x, z)) up.push(...part);
  }
  // Cuts the north gallery at the bend
  const at = (BEND - T[0]) / S, made = new Map(), split = (a, b) => {
    const k = a < b ? a + ',' + b : b + ',' + a;
    if (!made.has(k)) { const t = (at - pos[a][0]) / (pos[b][0] - pos[a][0]); made.set(k, pos.length); down.set(pos.length, true); for (const { rows } of attrs) rows.push(rows[a].map((v, c) => Math.round(v + (rows[b][c] - v) * t))); }
    return made.get(k);
  };
  for (const i of index) {
    const l = lists.get(i), out = [];
    for (let t = 0; t < l.length; t += 3) {
      const v = l.slice(t, t + 3), side = v.map(k => Math.sign(Math.round(pos[k][0] - at)));
      if (!down.get(v[0]) || !side.includes(1) || !side.includes(-1)) { out.push(...v); continue; }
      const halves = [[], []];
      v.forEach((a, k) => { const b = v[(k + 1) % 3], s = side[k], n = side[(k + 1) % 3]; if (s <= 0) halves[0].push(a); if (s >= 0) halves[1].push(a); if (s * n < 0) { const m = split(a, b); halves[0].push(m); halves[1].push(m); } });
      for (const h of halves) for (let k = 2; k < h.length; k++) out.push(h[0], h[k - 1], h[k]);
      cuts++;
    }
    lists.set(i, out);
  }
  for (const [i, north] of down) { pos[i][1] = Math.max(-32767, pos[i][1] - Math.round((DROP + (north ? fall(X(i)) : 0)) / S)); moved++; }
  for (const i of up) { pos[i][1] += Math.round(RISE / S); moved++; }
  if (pos.length > 65535) throw Error('too many corners');
  for (const { i, view, rows, kind, size, st } of attrs) {
    const b = Buffer.alloc(rows.length * st); rows.forEach((r, k) => r.forEach((v, c) => b['write' + kind](v, k * st + c * size)));
    views[view] = b; J.accessors[i].count = rows.length;
    if (J.accessors[i].min) for (const [f, k] of [['min', -1], ['max', 1]]) J.accessors[i][f] = [0, 1, 2].map(c => rows.reduce((m, r) => k * r[c] > k * m ? r[c] : m, rows[0][c]));
  }
}
J.bufferViews.forEach((v, n) => {
  const users = J.accessors.map((a, i) => [a, i]).filter(([a, i]) => a.bufferView === n && lists.has(i)).sort((a, b) => (a[0].byteOffset || 0) - (b[0].byteOffset || 0));
  let at = 0; const out = [];
  for (const [a, i] of users) { const l = lists.get(i), b = Buffer.alloc(l.length * 2); l.forEach((k, m) => b.writeUInt16LE(k, m * 2)); a.byteOffset = at; a.count = l.length; at += b.length; out.push(b); }
  if (out.length) views[n] = Buffer.concat(out);
});
let end = 0, plain = 0; const chunks = [];
J.bufferViews.forEach((v, n) => {
  const e = v.extensions.EXT_meshopt_compression, raw = views[n];
  e.count = raw.length / e.byteStride; delete e.filter;
  const b = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(raw), e.count, e.byteStride, e.mode)), pad = -b.length & 3;
  e.byteOffset = end; e.byteLength = b.length; end += b.length + pad; chunks.push(b, Buffer.alloc(pad));
  v.byteOffset = plain; v.byteLength = raw.length; plain += raw.length + (-raw.length & 3);
});
J.buffers[0].byteLength = end; J.buffers[1].byteLength = plain;
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
const head = Buffer.alloc(20), mid = Buffer.alloc(8);
[0x46546c67, 2, 28 + js.length + end, js.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4)); mid.writeUInt32LE(end, 0); mid.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(path.join(ROOT, GLB), Buffer.concat([head, js, mid, ...chunks]));

const swap = (a, b) => { if (meta.split(a).length !== 2) throw Error('not found once: ' + a); meta = meta.replace(a, b); };
for (const q of [NORTH, ...REST]) swap(JSON.stringify(q), JSON.stringify({ ...q, h: +(q.h - DROP).toFixed(2) }));
swap(JSON.stringify(HOUSE), JSON.stringify({ ...HOUSE, h: +(HOUSE.h + RISE).toFixed(2) }));
const far = all.farShapes[entry.id];
swap(JSON.stringify(far), JSON.stringify(far.map(f => [NORTH, ...REST].some(q => inside(q.pts, f[1], f[3])) ? f.with(2, +(f[2] - DROP).toFixed(2)) : f)));
fs.writeFileSync(META, meta);
execFileSync('node', ['scripts/watermark-assets.mjs', '--register', GLB], { cwd: ROOT, stdio: 'inherit' });
console.log(`[changgyeong gallery] ${moved} corners moved, ${cuts} triangles cut`);
