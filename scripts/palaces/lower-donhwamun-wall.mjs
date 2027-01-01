#!/usr/bin/env node
// The palace wall east of Donhwamun stood on a heap of the coarse terrain, 3 m above the street and 4 m short of the gate.
// Lets the two runs down onto the ground of paint-palace-grounds.mjs (donCap) and joins the first to the base of the gate.
// Edits the vertices of the built model, so run it again after build-palaces.sh. A second run changes nothing. All heights are estimates.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.resolve(import.meta.dirname, '../..'), GLB = 'public/models/heroes/palace-changdeokgung.glb', META = path.join(ROOT, 'public/data/landmarks-meta.json');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
// Frame of the gate (public/palaces/terrace.js) seen from the origin of the palace model
const GX = -137.03, GZ = 197.49, cs = Math.cos(.1819), sn = Math.sin(.1819), DROP = 3.2, JOIN = 3.9;
const into = (x, z) => [(x - GX) * cs - (z - GZ) * sn, (x - GX) * sn + (z - GZ) * cs];
const back = (u, v) => [GX + u * cs + v * sn, GZ - u * sn + v * cs];
// Run A goes along u from the gate, run B from its end down to the street
const A = [18.5, 0, 33, -.4], B = [33, -.7, 55.2, 36];
const near = ([a, b, c, d], u, v) => { const l = Math.hypot(c - a, d - b), t = ((u - a) * (c - a) + (v - b) * (d - b)) / l, o = Math.abs((u - a) * (d - b) - (v - b) * (c - a)) / l; return t > -.9 && t < l + .9 && o < 1.7 ? t / l : null; };
function shift(u, v) {
  const a = near(A, u, v), b = near(B, u, v);
  if (a === null && b === null) return null;
  return [a !== null && u < 19.6 ? -JOIN : 0, -DROP * (b === null ? 1 : 1 - Math.max(0, Math.min(1, b)) ** 2)];
}

const buf = fs.readFileSync(path.join(ROOT, GLB)), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(28 + jl, 28 + jl + buf.readUInt32LE(20 + jl));
const parts = J.bufferViews.map(v => { const e = v.extensions?.EXT_meshopt_compression; return e ? Buffer.from(bin.subarray(e.byteOffset, e.byteOffset + e.byteLength)) : null; });
if (parts.includes(null)) throw Error('an uncompressed view');
let moved = 0, high = 0;
const raws = new Map(), edits = [];
for (const node of J.nodes) for (const p of J.meshes[node.mesh]?.primitives || []) {
  const acc = J.accessors[p.attributes.POSITION], view = J.bufferViews[acc.bufferView], e = view.extensions.EXT_meshopt_compression;
  const raw = raws.get(acc.bufferView) || new Uint8Array(e.count * e.byteStride);
  if (!raws.has(acc.bufferView)) MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, parts[acc.bufferView], e.mode, e.filter);
  raws.set(acc.bufferView, raw);
  const d = new DataView(raw.buffer), [sx, sy, sz] = node.scale, [tx, ty, tz] = node.translation, // nothing falls below the lowest point of the model, whose feet lie deep in the soil
    set = (o, k, m) => d.setUint16(o + k * 2, Math.max(0, Math.round(m)), true);
  const list = [];
  for (let i = 0; i < acc.count; i++) {
    const o = acc.byteOffset + i * e.byteStride, x = d.getUint16(o, true) * sx + tx, y = d.getUint16(o + 2, true) * sy + ty, z = d.getUint16(o + 4, true) * sz + tz, [u, v] = into(x, z), s = shift(u, v);
    if (s) { list.push([o, u, v, y, s]); if (near(A, u, v) !== null) high = Math.max(high, y + 20); }
  }
  edits.push(() => {
    for (const [o, u, v, y, [du, dy]] of list) { const [x, z] = back(u + du, v); set(o, 0, (x - tx) / sx); set(o, 1, (y + dy - ty) / sy); set(o, 2, (z - tz) / sz); moved++; }
  });
}
if (high < 20 - 3) { console.log('[donhwamun wall] already low'); process.exit(0); }
for (const f of edits) f();
for (const [i, raw] of raws) { const e = J.bufferViews[i].extensions.EXT_meshopt_compression; parts[i] = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, e.byteStride, 'ATTRIBUTES')); }
let at = 0; const chunks = [];
J.bufferViews.forEach((v, i) => { const e = v.extensions.EXT_meshopt_compression, pad = -parts[i].length & 3; e.byteOffset = at; e.byteLength = parts[i].length; chunks.push(parts[i], Buffer.alloc(pad)); at += parts[i].length + pad; });
J.buffers[0].byteLength = at;
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + at, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(at, 0); mid.writeUInt32LE(0x4e4942, 4);
fs.writeFileSync(path.join(ROOT, GLB), Buffer.concat([head, js, mid, ...chunks]));

// What stops a person: the two boxes of the same runs
let meta = fs.readFileSync(META, 'utf8'), boxes = 0;
const e = JSON.parse(meta).meta.find(m => m.id === 'palace-changdeokgung');
for (const q of e.coll) {
  if (!q.pts || Math.abs(q.h + 1.67) > .02) continue;
  const L = q.pts.map(p => into(...p));
  if (!L.every(([u, v]) => shift(u, v))) continue;
  const was = JSON.stringify(q), pts = L.map(([u, v]) => back(u < 19.6 ? u - JOIN : u, v).map(n => +n.toFixed(2)));
  if (meta.split(was).length !== 2) throw Error('box not found once');
  meta = meta.replace(was, JSON.stringify({ ...q, pts, h: -4.7 })); boxes++;
}
fs.writeFileSync(META, meta);
execFileSync('node', ['scripts/watermark-assets.mjs', '--register', GLB], { cwd: ROOT, stdio: 'inherit' });
console.log(`[donhwamun wall] ${moved} vertices, ${boxes} boxes`);
