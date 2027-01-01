#!/usr/bin/env node
// Halls and galleries that the palace models carry too high. The builder set them on the highest ground beside them, so the front galleries of
// Hamhwadang (Gyeongbokgung) and Yeongyeongdang (Secret Garden) and one range of Changdeokgung stood on stone bases of up to 7 m.
// Moves their corners in the built model, their stop boxes and their far shapes, and raises the garden wall before Hamhwadang, which lets
// paint-palace-grounds.mjs lift the pit behind it. Edits the built models: run it again after build-palaces.sh, then read-hall-floors.mjs and
// paint-palace-grounds.mjs. A second run changes nothing. All heights are estimates.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.resolve(import.meta.dirname, '../..'), META = path.join(ROOT, 'public/data/landmarks-meta.json');
// [middle of the stop box x, z in game metres, height of its top before, rise in metres]. A rise [z1, r1, z2, r2] runs from r1 at z1 to r2 at z2.
// The top of a long garden wall follows the old ground, so its rise is a line of [x, rise] and the new top of the box is given.
const MOVES = {
  'palace-gyeongbokgung': [
    [-119.6, -1649.8, 55.7, -2.1], [-88.2, -1652.5, 56.1, -2.1], [-120.3, -1657.6, 54.9, -2.1], [-135.6, -1654.3, 54.8, -2.1], [-103.4, -1654.3, 54.8, -2.1],
    [-135.9, -1663.7, 55.9, -1.2], [-105, -1661.6, 55.4, -1.2], [-104.6, -1666.3, 54.7, -1.2], [-80.6, -1660.9, 57.9, -1.6],
    [-98.8, -1643.2, 45.5, { x: [[-119, 3.8], [-111, 4.2], [-95, 5.8], [-79, 5.4]], top: 49.3 }], [-77.9, -1645.6, 44.9, 5.2], [-76.1, -1652, 46.7, 2.8], [-119.2, -1627.8, 45.5, [-1643.7, 3.8, -1611.8, 2]], [-117.9, -1610, 43.3, 2],
    [-88, -1608.5, 48.5, { x: [[-116, 2], [-108, 3.6], [-96, 3.4], [-80, 2], [-60, 0]], top: 49 }],
  ],
  'palace-huwon': [
    [1265.5, -1843, 59.1, -5.3], [1288.5, -1848, 58.9, -5.3], [1244.5, -1861.8, 58.9, [-1847, -5.3, -1876.7, -2.6]],
    [1266.6, -1867.9, 57.4, -1], [1278.4, -1862.1, 56.9, -1], [1256.7, -1863.1, 57.9, -1], [1282.9, -1865.2, 56.3, -1], [1295.3, -1862.7, 59.4, -1],
    [1270.1, -1857.9, 53, -.8], [1267, -1854, 52.2, -.8], [1264.7, -1848.9, 51.7, -.8], [1302.9, -1852.8, 53.7, -1], [1315.2, -1856.5, 53.6, -1],
    [1260.4, -1882.4, 63.6, -1.2], [1254.1, -1888.1, 63.5, -1.2],
  ],
  // Round Gwallamji: Seungjaejeong, Pyeomusa and Jondeokjeong come down with the pond, the garden wall below it goes up
  'palace-huwon/pond': [[1328.8, -1901.2, 61.4, -2.5], [1302.7, -1936, 70.4, -7], [1313.2, -1957.4, 72.4, -7], [1367.6, -1876.8, 47.6, { x: [[1358, 0], [1366, 1], [1377, 1.8]], top: 49.4 }]],
  'palace-changdeokgung': [[1125.1, -1241.5, 48.1, -2.2], [1129.2, -1256.2, 48.2, [-1271.5, 0, -1240, -2.2]], [1116.4, -1254.7, 48.5, -1.2]],
};
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), O = json('public/chunks/manifest.json').origin, world = json('public/data/world-static.json');
let meta = fs.readFileSync(META, 'utf8');
let all = JSON.parse(meta); const swap = (a, b) => { if (meta.split(a).length !== 2) throw Error('not found once: ' + a.slice(0, 200)); meta = meta.replace(a, () => b); };
const line = (p, x) => { const i = Math.max(1, p.findIndex(q => q[0] >= x)), k = x > p.at(-1)[0] ? p.length - 1 : i, [a, b] = [p[k - 1], p[k]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); };
const rise = (r, z, x) => r.x ? line(r.x, x) : Array.isArray(r) ? r[1] + (r[3] - r[1]) * Math.max(0, Math.min(1, (z - r[0]) / (r[2] - r[0]))) : r;
const middle = p => [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length);
const gap = (p, x, z) => { // metres from the outline of a box, 0 inside
  let c = false, beside = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [[a, b], [u, v]] = [p[i], p[j]], t = Math.max(0, Math.min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / (Math.hypot(u - a, v - b) ** 2 || 1)));
    beside = Math.min(beside, Math.hypot(a + (u - a) * t - x, b + (v - b) * t - z));
    if ((b > z) !== (v > z) && x < (u - a) * (z - b) / (v - b) + a) c = !c;
  }
  return c ? 0 : beside;
};
const inside = (p, x, z) => gap(p, x, z) < 1; // garden walls are thin
const KIND = { 5122: ['Int16LE', 2, 32767], 5123: ['UInt16LE', 2, 65535], 5125: ['UInt32LE', 4, 1] };

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
for (const [name, moves] of Object.entries(MOVES)) {
  const id = name.split('/')[0];
  const e = all.meta.find(m => m.id === id), at = world.heroLandmarks.find(m => m.id === id), Y = world.landmarkDemY[id];
  const X = (at.lon - O.lon) * O.kx, Z = (O.lat - at.lat) * O.kz;
  const boxes = moves.map(([x, z, top, r]) => {
    const near = e.coll.filter(q => q.pts).map(q => { const [a, b] = middle(q.pts); return [Math.hypot(a + X - x, b + Z - z), q]; }).filter(q => q[0] < 1.5).sort((a, b) => a[0] - b[0]);
    const local = r.x ? { x: r.x.map(([a, b]) => [a - X, b]) } : Array.isArray(r) ? [r[0] - Z, r[1], r[2] - Z, r[3]] : r, mid = r.x ? r.top - top : rise(local, z - Z);
    const box = near.map(q => q[1]).find(q => Math.min(Math.abs(q.h + Y - top), Math.abs(q.h + Y - top - mid)) < .11);
    if (!box) throw Error(`${id}: no box at ${x},${z} with top ${top}: ` + near.map(q => (q[1].h + Y).toFixed(2)));
    return { box, r: local, mid, done: Math.abs(box.h + Y - top) > .11 };
  });
  if (boxes.every(b => b.done)) { console.log(`[lower halls] ${id} already done`); continue; }
  if (boxes.some(b => b.done)) throw Error(id + ': only a part is done, rebuild the model first');

  const file = path.join(ROOT, 'public', e.glb), buf = fs.readFileSync(file), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(28 + jl);
  const plain = new Map(), view = i => {
    if (!plain.has(i)) {
      const v = J.bufferViews[i], c = v.extensions?.EXT_meshopt_compression;
      let raw;
      if (c) MeshoptDecoder.decodeGltfBuffer(raw = new Uint8Array(c.count * c.byteStride), c.count, c.byteStride, bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength), c.mode, c.filter);
      else raw = Uint8Array.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
      plain.set(i, Buffer.from(raw.buffer));
    }
    return plain.get(i);
  };
  const changed = new Set(), seen = new Set(), count = boxes.map(() => 0);
  for (const node of J.nodes) for (const p of J.meshes[node.mesh]?.primitives || []) {
    const a = J.accessors[p.attributes.POSITION], [kind, size, full] = KIND[a.componentType], v = J.bufferViews[a.bufferView], b = view(a.bufferView), st = v.byteStride;
    if (seen.has(a)) throw Error('corners used twice');
    seen.add(a);
    const S = node.scale[0] / (a.normalized ? full : 1), T = node.translation, off = (k, c) => (a.byteOffset || 0) + k * st + c * size, pos = (k, c) => b['read' + kind](off(k, c)) * S + T[c];
    // Parts that hang together, told by the place of their corners
    const name = new Map(), root = [], own = Array.from({ length: a.count }, (_, k) => { const q = b.toString('latin1', off(k, 0), off(k, 3)); if (!name.has(q)) { name.set(q, root.length); root.push(root.length); } return name.get(q); });
    const find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    for (const i of [p.indices, ...(p.extras?.far || [])]) {
      const q = J.accessors[i], [k, s] = KIND[q.componentType], l = view(q.bufferView), n = t => own[l['read' + k]((q.byteOffset || 0) + t * s)];
      for (let t = 0; t < q.count; t += 3) { const c = find(n(t)); root[find(n(t + 1))] = c; root[find(n(t + 2))] = c; }
    }
    const parts = new Map(); own.forEach((q, k) => { const c = find(q); if (!parts.has(c)) parts.set(c, []); parts.get(c).push(k); });
    let least = Infinity, most = -Infinity;
    for (const part of parts.values()) {
      const mid = c => { let lo = Infinity, hi = -Infinity; for (const k of part) { const q = pos(k, c); lo = Math.min(lo, q); hi = Math.max(hi, q); } return (lo + hi) / 2; };
      // The box that holds the part, else the nearest: a corner column of a gallery stands less than one metre from the garden wall
      const x = mid(0), z = mid(2), away = p => { const [u, v] = middle(p); return Math.hypot(u - x, v - z); };
      const hit = boxes.map((q, i) => [q, i, gap(q.box.pts, x, z), away(q.box.pts)]).filter(q => q[2] < 1).sort((p, q) => p[2] - q[2] || p[3] - q[3])[0];
      if (!hit) continue;
      changed.add(a.bufferView); count[hit[1]] += part.length;
      for (const k of part) b['write' + kind](b['read' + kind](off(k, 1)) + Math.round(rise(hit[0].r, pos(k, 2), pos(k, 0)) / S), off(k, 1));
    }
    if (a.min) { for (let k = 0; k < a.count; k++) { const q = b['read' + kind](off(k, 1)); least = Math.min(least, q); most = Math.max(most, q); } a.min[1] = least; a.max[1] = most; }
  }
  if (count.includes(0)) throw Error(`${id}: box without a part, ` + count);

  let end = 0; const out = [];
  J.bufferViews.map((v, i) => [v, i]).forEach(([v, i]) => {
    const c = v.extensions?.EXT_meshopt_compression, q = c || v, from = q.byteOffset || 0;
    let bytes = bin.subarray(from, from + q.byteLength);
    if (changed.has(i)) { bytes = plain.get(i); if (c) { delete c.filter; bytes = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(bytes), c.count, c.byteStride, c.mode)); } }
    const pad = -bytes.length & 3; q.byteOffset = end; q.byteLength = bytes.length; end += bytes.length + pad; out.push(bytes, Buffer.alloc(pad));
  });
  J.buffers[0].byteLength = end;
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + js.length + end, js.length, 0x4e4f534a].forEach((n, i) => head.writeUInt32LE(n, i * 4)); mid.writeUInt32LE(end, 0); mid.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([head, js, mid, ...out]));
  for (const { box, mid: m } of boxes) swap(JSON.stringify(box), JSON.stringify({ ...box, h: +(box.h + m).toFixed(2) }));
  const far = all.farShapes[id], low = far.map(f => { const q = boxes.find(k => inside(k.box.pts, f[1], f[3])); return q ? f.with(2, +(f[2] + rise(q.r, f[3], f[1])).toFixed(2)) : f; });
  if (JSON.stringify(far) !== JSON.stringify(low)) swap(JSON.stringify(far), JSON.stringify(low));
  fs.writeFileSync(META, meta);
  execFileSync('node', ['scripts/watermark-assets.mjs', '--register', 'public/' + e.glb], { cwd: ROOT, stdio: 'inherit' });
  console.log(`[lower halls] ${id}: ${boxes.length} boxes, corners ${count}, ${buf.length} to ${fs.statSync(file).size} bytes`);
}
