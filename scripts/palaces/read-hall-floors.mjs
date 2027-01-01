#!/usr/bin/env node
// Reads from the built palace models how high the floor of every hall stands and writes data/palaces/hall-floors.json. paint-palace-grounds.mjs lets the
// ground follow these floors: the coarse terrain drops up to 9 m beside a hall, which then stood on a stone base as high as a house.
// A floor is the largest level surface that looks up within the box that stops a person. Boxes without one are walls, for them the top counts.
// Run again after build-palaces.sh or after moving a hall. Usage: node scripts/palaces/read-hall-floors.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder } from 'meshoptimizer';

const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'data/palaces/hall-floors.json');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), O = json('public/chunks/manifest.json').origin;
const { meta } = json('public/data/landmarks-meta.json'), world = json('public/data/world-static.json');
const KIND = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
await MeshoptDecoder.ready;

// Level triangles of a model: middle, height, area
function levels(file) {
  const b = fs.readFileSync(path.join(ROOT, 'public', file)), jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), out = [];
  const view = i => {
    const v = J.bufferViews[i], e = v.extensions?.EXT_meshopt_compression;
    if (!e) return Uint8Array.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
    const raw = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter);
    return raw;
  };
  const rows = (i, n) => {
    const a = J.accessors[i], [get, size, full] = KIND[a.componentType], d = new DataView(view(a.bufferView).buffer), st = J.bufferViews[a.bufferView].byteStride || n * size, k = a.normalized ? full : 1;
    return Array.from({ length: a.count }, (_, r) => Array.from({ length: n }, (_, c) => d[get]((a.byteOffset || 0) + r * st + c * size, true) / k));
  };
  for (const { mesh, translation: T = [0, 0, 0], scale: S = [1, 1, 1] } of J.nodes) for (const p of J.meshes[mesh]?.primitives || []) {
    const P = rows(p.attributes.POSITION, 3).map(q => q.map((v, c) => v * S[c] + T[c])), I = rows(p.indices, 1).flat();
    for (let t = 0; t < I.length; t += 3) {
      const [a, c, d] = [P[I[t]], P[I[t + 1]], P[I[t + 2]]];
      if (Math.max(a[1], c[1], d[1]) - Math.min(a[1], c[1], d[1]) > .03) continue;
      const area = ((c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2])) / 2;
      if (area > .3) out.push([(a[0] + c[0] + d[0]) / 3, a[1], (a[2] + c[2] + d[2]) / 3, area]);
    }
  }
  return out;
}
const inside = (p, x, z) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
const halls = [], walls = [];
for (const id of ['gyeongbokgung', 'changdeokgung', 'huwon', 'changgyeonggung', 'deoksugung', 'jongmyo'].map(n => 'palace-' + n)) {
  const e = meta.find(m => m.id === id), at = world.heroLandmarks.find(m => m.id === id), y = world.landmarkDemY[id];
  const X = (at.lon - O.lon) * O.kx, Z = (O.lat - at.lat) * O.kz, flat = levels(e.glb), r = v => Math.round(v * 10) / 10;
  for (const { pts, h } of e.coll) if (pts) {
    let area = 0; const per = {};
    pts.forEach(([a, b], i) => { const [c, d] = pts.at(i - 1); area += (c * b - a * d) / 2; });
    area = Math.abs(area);
    const place = pts.flatMap(([a, b]) => [r(a + X), r(b + Z)]), long = Math.max(...pts.map(([a, b], i) => Math.hypot(a - pts.at(i - 1)[0], b - pts.at(i - 1)[1])));
    if (area / long > 1.5 && area > 12) for (const [a, k, b, s] of flat) if (inside(pts, a, b)) { const key = k.toFixed(1); per[key] = (per[key] || 0) + s; }
    const floor = Object.entries(per).filter(([, s]) => s > area * .4).map(([k]) => +k).sort((a, b) => b - a)[0];
    if (floor !== undefined && floor < h) halls.push([r(floor + y), ...place]); else walls.push([r(h + y), ...place]);
  }
}
const text = '{\n"_doc": "Halls [floor, x, z, ...] and walls [top, x, z, ...] of the palace models in metres, scripts/palaces/read-hall-floors.mjs. Estimates.",\n"halls": [\n' +
  halls.map(h => JSON.stringify(h)).join(',\n') + '\n],\n"walls": [\n' + walls.map(h => JSON.stringify(h)).join(',\n') + '\n]\n}\n';
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('[hall floors] DIFFER, run without --check'); process.exit(1); } }
else fs.writeFileSync(OUT, text);
console.log(`[hall floors] ${halls.length} halls, ${walls.length} walls`);
