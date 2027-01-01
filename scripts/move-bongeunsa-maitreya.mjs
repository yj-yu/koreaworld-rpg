// Moves the Maitreya court inside bongeunsa.glb, as gen_a52_bongeunsa.py writes it, from behind the main hall to its true place
// (OpenStreetMap, 95 m west) and drops the stand-in screen and galleries. node scripts/move-bongeunsa-maitreya.mjs in.glb out.glb, once, then watermark-assets.mjs --register
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { MeshoptDecoder: D, MeshoptEncoder: E } = await import(pathToFileURL(path.resolve('node_modules/meshoptimizer/index.js')).href).catch(() => import(pathToFileURL(path.resolve('node_modules/meshoptimizer/index.module.js')).href));
await D.ready; await E.ready;
const [, , IN, OUT] = process.argv, b = fs.readFileSync(IN), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), raw = b.subarray(28 + n);
const RY = .458, O = [6999.03, 39.8, 5636.27], C = [9.2, 0, -15.8];                    // model origin in the world, court centre in the model
const TO = [6899, 5658], YAW = .873, DY = .25;                                            // world place, facing 130 degrees, lift
const c = Math.cos(RY), s = Math.sin(RY), dx = TO[0] - O[0], dz = TO[1] - O[2], N = [dx * c - dz * s, DY, dx * s + dz * c], a = YAW - RY, ca = Math.cos(a), sa = Math.sin(a);
const view = i => { const v = j.bufferViews[i], x = v.extensions.EXT_meshopt_compression, u = new Uint8Array(x.count * x.byteStride); D.decodeGltfBuffer(u, x.count, x.byteStride, raw.subarray(x.byteOffset, x.byteOffset + x.byteLength), x.mode, x.filter); return u; };
const views = j.bufferViews.map((_, i) => view(i)); console.log('court centre in the model now', N.map(v => +v.toFixed(2)));
for (const node of j.nodes) {
  const p = j.meshes[node.mesh].primitives[0], A = j.accessors[p.attributes.POSITION], M = j.accessors[p.attributes.NORMAL], pv = views[A.bufferView], nv = views[M.bufferView];
  const P = new Int16Array(pv.buffer), Q = new Int8Array(nv.buffer), k = node.scale[0], t = node.translation, w = [], court = [];
  for (let i = 0; i < A.count; i++) { const v = [0, 1, 2].map(q => P[i * 4 + q] / 32767 * k + t[q]); court.push(v[2] < 0); w.push(v); }
  const drop = (i0, i1, i2) => { if (!court[i0]) return false; if (/Palace/.test(node.name)) return true; const m = [0, 1, 2].map(q => (w[i0][q] + w[i1][q] + w[i2][q]) / 3); return m[2] - C[2] < -4.08 && m[1] > 1.7 };
  for (const id of [p.indices, ...(p.extras?.far || [])]) { const I = j.accessors[id], X = new Uint16Array(views[I.bufferView].buffer, I.byteOffset || 0, I.count); let d = 0; for (let i = 0; i < I.count; i += 3) if (drop(X[i], X[i + 1], X[i + 2])) { X[i + 1] = X[i + 2] = X[i]; d++; } console.log(node.name, id, 'dropped', d, 'of', I.count / 3); }
  const used = court.map((q, i) => q && !/Palace/.test(node.name));
  for (let i = 0; i < A.count; i++) if (court[i]) {
    if (!used[i]) { w[i] = [0, 0, 10]; continue; }                                         // vertices of dropped parts: anywhere inside the hall
    const x = w[i][0] - C[0], z = w[i][2] - C[2]; w[i] = [N[0] + x * ca + z * sa, w[i][1] + N[1], N[2] - x * sa + z * ca];
    const nx = Q[i * 4], nz = Q[i * 4 + 2]; Q[i * 4] = Math.round(nx * ca + nz * sa); Q[i * 4 + 2] = Math.round(-nx * sa + nz * ca);
  }
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const v of w) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], v[q]); hi[q] = Math.max(hi[q], v[q]); }
  const T = lo.map((v, q) => (v + hi[q]) / 2), K = Math.max(...lo.map((v, q) => (hi[q] - v) / 2)); node.translation = T; node.scale = [K, K, K];
  const mn = [9e9, 9e9, 9e9], mx = [-9e9, -9e9, -9e9]; w.forEach((v, i) => { for (let q = 0; q < 3; q++) { const r = Math.round((v[q] - T[q]) / K * 32767); P[i * 4 + q] = r; mn[q] = Math.min(mn[q], r); mx[q] = Math.max(mx[q], r); } }); A.min = mn; A.max = mx;
  console.log(node.name, lo.map(v => +v.toFixed(1)), hi.map(v => +v.toFixed(1)));
}
const parts = []; let at = 0;
j.bufferViews.forEach((v, i) => { const x = v.extensions.EXT_meshopt_compression, e = E.encodeGltfBuffer(views[i], x.count, x.byteStride, x.mode); x.byteOffset = at; x.byteLength = e.length; const pad = -e.length & 3; parts.push(Buffer.from(e), Buffer.alloc(pad)); at += e.length + pad; });
const bin = Buffer.concat(parts); j.buffers[0].byteLength = bin.length; let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
const h = Buffer.alloc(20); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bin.length, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); const g = Buffer.alloc(8); g.writeUInt32LE(bin.length, 0); g.write('BIN\0', 4);
fs.writeFileSync(OUT, Buffer.concat([h, js, g, bin])); console.log(OUT, 28 + js.length + bin.length);
