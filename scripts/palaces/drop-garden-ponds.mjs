#!/usr/bin/env node
// The model of the Secret Garden brought its own basins for Buyongji and Aeryeonji: stone boxes above the ground with turquoise water. Takes them out,
// public/palaces/ponds.js builds both ponds into the soil. Aeryeonjeong stood 2.7 m above the ground around it and comes down with its pond.
// Edits the built model, so run it again after build-palaces.sh. A second run changes nothing.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..'), GLB = 'public/models/heroes/palace-huwon.glb', META = path.join(ROOT, 'public/data/landmarks-meta.json');
// Basins in the frame of the model: centre, turn, half width and depth with the wall, height of the water. `keep` is the box of the pavilion in the pond,
// `down` its way down, `box` the box that stops a person there before: top and first corner
const BASINS = [
  { x: 177.7, z: 316.6, a: .4406, u: 17.6, v: 15, water: -24.72, keep: [-6, 6, 8, 21], island: 7 },
  { x: 197.9, z: 188.3, a: .0181, u: 12.7, v: 13.7, water: -21.85, keep: [-5, 5, -17.5, -7.5], down: 2.73, box: [-12.28, 194.93, 172.9] },
  // Gwallamji hung over the slope like a drum. The plinths under the fan pavilion reach lower than a leaf of the other ponds
  { x: 202.8, z: 72.6, a: 0, u: 9.6, v: 4, water: -13.29, keep: [-4, 2.6, -8, -2.6], leaf: .1, down: 7.1, box: [-5.85, 204.32, 69.04] },
];
const before = JSON.parse(fs.readFileSync(META, 'utf8')).meta.find(m => m.id === 'palace-huwon').coll;
for (const b of BASINS) if (b.down) b.at = before.find(q => q.h === b.box[0] && Math.hypot(q.pts[0][0] - b.box[1], q.pts[0][1] - b.box[2]) < .1); // none: already down
const buf = fs.readFileSync(path.join(ROOT, GLB)), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl)), bin = Buffer.from(buf.subarray(28 + jl, 28 + jl + buf.readUInt32LE(20 + jl)));
if (J.bufferViews.some(v => v.extensions)) throw Error('a compressed view');
const read = i => { const a = J.accessors[i], o = (J.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0); if (a.componentType !== 5123) throw Error('indices of 16 bits expected'); return Array.from({ length: a.count }, (_, k) => bin.readUInt16LE(o + k * 2)); };
const lists = new Map(); // accessor of indices -> what stays
let gone = 0, moved = 0;
for (const node of J.nodes) for (const p of J.meshes[node.mesh]?.primitives || []) {
  const acc = J.accessors[p.attributes.POSITION], view = J.bufferViews[acc.bufferView], at = i => view.byteOffset + (acc.byteOffset || 0) + i * view.byteStride;
  const [sx, sy, sz] = node.scale, [tx, ty, tz] = node.translation, tri = read(p.indices), name = new Map(), root = [], own = [], find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const P = Array.from({ length: acc.count }, (_, i) => {
    const o = at(i), q = [0, 2, 4].map(k => bin.readUInt16LE(o + k)), key = q.join();
    if (!name.has(key)) { name.set(key, root.length); root.push(root.length); }
    own.push(name.get(key)); return [q[0] * sx + tx, q[1] * sy + ty, q[2] * sz + tz];
  });
  for (let t = 0; t < tri.length; t += 3) { const a = find(own[tri[t]]); root[find(own[tri[t + 1]])] = a; root[find(own[tri[t + 2]])] = a; }
  const parts = new Map(); for (const i of new Set(tri)) { const c = find(own[i]); if (!parts.has(c)) parts.set(c, []); parts.get(c).push(i); }
  const drop = new Set();
  for (const part of parts.values()) for (const b of BASINS) {
    const c = Math.cos(b.a), s = Math.sin(b.a), q = part.map(i => { const x = P[i][0] - b.x, z = P[i][2] - b.z; return [x * c - z * s, x * s + z * c, P[i][1]]; });
    const [[u0, u1], [v0, v1], [y0, y1]] = [0, 1, 2].map(k => [Math.min(...q.map(r => r[k])), Math.max(...q.map(r => r[k]))]);
    if (u0 < -b.u || u1 > b.u + 2 || v0 < -b.v - 4 || v1 > b.v + 6) continue;
    const pavilion = u0 > b.keep[0] && u1 < b.keep[1] && v0 > b.keep[2] && v1 < b.keep[3], leaf = y0 > b.water - .1 && y1 < b.water + (b.leaf || .5);
    if (!pavilion || leaf) { if (y1 < b.water + 1.2 || b.island && Math.max(-u0, u1, -v0, v1) < b.island) part.forEach(i => drop.add(i)); else throw Error('part of a basin or of the pavilion? ' + [u0, u1, v0, v1, y0, y1].map(n => n.toFixed(1)).join(' ')); }
    else if (b.at) { part.forEach(i => { const o = at(i) + 2; bin.writeUInt16LE(bin.readUInt16LE(o) - Math.round(b.down / sy), o); }); moved += part.length; }
  }
  for (const i of [p.indices, ...(p.extras?.far || [])]) { const l = read(i), keep = []; for (let t = 0; t < l.length; t += 3) if (!drop.has(l[t])) keep.push(l[t], l[t + 1], l[t + 2]); lists.set(i, keep); gone += (l.length - keep.length) / 3; }
}
if (!gone) { console.log('[garden ponds] no basins left'); process.exit(0); }
// Views of indices are packed again, all other bytes stay
const chunks = []; let end = 0;
J.bufferViews.forEach((v, n) => {
  const users = J.accessors.map((a, i) => [a, i]).filter(([a]) => a.bufferView === n);
  let data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  if (users.some(([, i]) => lists.has(i))) {
    const out = []; let at = 0;
    for (const [a, i] of users.sort((p, q) => (p[0].byteOffset || 0) - (q[0].byteOffset || 0))) { const l = lists.get(i), b = Buffer.alloc(l.length * 2); l.forEach((k, m) => b.writeUInt16LE(k, m * 2)); a.byteOffset = at; a.count = l.length; if (a.min) { a.min = [Math.min(...l)]; a.max = [Math.max(...l)]; } out.push(b); at += b.length; }
    data = Buffer.concat(out);
  }
  const pad = -data.length & 3; v.byteOffset = end; v.byteLength = data.length; chunks.push(data, Buffer.alloc(pad)); end += data.length + pad;
});
J.buffers[0].byteLength = end;
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
const head = Buffer.alloc(20), mid = Buffer.alloc(8);
[0x46546c67, 2, 28 + js.length + end, js.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4)); mid.writeUInt32LE(end, 0); mid.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(path.join(ROOT, GLB), Buffer.concat([head, js, mid, ...chunks]));

// What stops a person at the pavilions, their far shapes, and that of the pine on the island
let meta = fs.readFileSync(META, 'utf8'); const all = JSON.parse(meta), swap = (a, b) => { if (meta.split(a).length !== 2) throw Error('not found once: ' + a); meta = meta.replace(a, b); };
for (const { at, down } of BASINS) if (at) swap(JSON.stringify(at), JSON.stringify({ ...at, h: +(at.h - down).toFixed(2) }));
const far = all.farShapes['palace-huwon'], pine = far.filter(f => Math.hypot(f[1] - BASINS[0].x, f[3] - BASINS[0].z) < 2), low = f => {
  const b = BASINS.find(({ at, x, z, a, keep: [u0, u1, v0, v1] }) => { const p = f[1] - x, q = f[3] - z, u = p * Math.cos(a) - q * Math.sin(a), v = p * Math.sin(a) + q * Math.cos(a); return at && u > u0 && u < u1 && v > v0 && v < v1; });
  return b ? f.with(2, +(f[2] - b.down).toFixed(2)) : f;
};
const list = JSON.stringify(far), next = JSON.stringify(far.filter(f => !pine.includes(f)).map(low)); if (next !== list) swap(list, next);
fs.writeFileSync(META, meta);
execFileSync('node', ['scripts/watermark-assets.mjs', '--register', GLB], { cwd: ROOT, stdio: 'inherit' });
console.log(`[garden ponds] ${gone} triangles out, ${moved} vertices lowered, ${pine.length} far shapes out`);
