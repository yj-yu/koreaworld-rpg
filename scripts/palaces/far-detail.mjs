// Adds light triangle lists to landmark GLBs for the view from afar. They index the same vertices, so they cost
// index bytes only: hair-thin parts (tile rolls, lattice bars, rafters, rails) are left out and the rest is simplified.
// Each list is one more accessor that no mesh refers to. primitive.extras.far names them, extras.farFrom are the distances in
// metres from the middle of the place, and src/landmarks/index.js draws each from there on. Other glTF readers see the full model.
// THIN and ERROR are about 1 pixel at that distance.
// --trim also takes 3 cm of detail out of the full list itself and starts the light lists 50 m from the edge, not 180 m.
// Run that once on a fresh export: the 3 cm do not come back. Sites with fine ridges (Bukchon) lose too much at 50 m.
// Usage: node scripts/palaces/far-detail.mjs [--preview dir tier] [--trim] [--tiers 1,2] <glb ...>   (after compress-heroes.mjs, safe to run again)
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const ROOT = path.resolve(import.meta.dirname, '../..'), EXT = 'EXT_meshopt_compression';
const TIERS = [{ beyond: 50, thin: .1, error: .06 }, { beyond: 180, thin: .24, error: .14 }, { beyond: 600, thin: .8, error: .45 }], TRIM = .03, WORTH = 3000;
const MAP = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 1], 5126: [Float32Array, 1] };
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const args = process.argv.slice(2), [, show, tier] = args[0] === '--preview' ? args.splice(0, 3) : [], trim = args[0] === '--trim' && args.shift(), use = args[0] === '--tiers' ? args.splice(0, 2)[1].split(',').map(i => TIERS[i]) : trim ? TIERS : TIERS.slice(1);
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'), 'utf8')).meta;

function thickness(points) {
  // Principal axes by power iteration on the covariance, then the extent along each.
  const n = points.length / 3, c = [0, 0, 0], K = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) c[a] += points[i * 3 + a] / n;
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) K[a][b] += (points[i * 3 + a] - c[a]) * (points[i * 3 + b] - c[b]);
  const axes = [];
  for (let k = 0; k < 2; k++) {
    let v = [0.61, 0.53, 0.59];
    for (let s = 0; s < 60; s++) {
      let w = K.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
      for (const u of axes) { const d = w[0] * u[0] + w[1] * u[1] + w[2] * u[2]; w = w.map((x, i) => x - d * u[i]); }
      const l = Math.hypot(...w); if (l < 1e-12) break; v = w.map(x => x / l);
    }
    axes.push(v);
  }
  axes.push([axes[0][1] * axes[1][2] - axes[0][2] * axes[1][1], axes[0][2] * axes[1][0] - axes[0][0] * axes[1][2], axes[0][0] * axes[1][1] - axes[0][1] * axes[1][0]]);
  const size = axes.map(u => { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const d = points[i * 3] * u[0] + points[i * 3 + 1] * u[1] + points[i * 3 + 2] * u[2]; lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi - lo; });
  // A lamp post or a flagpole stands alone and is seen from afar even when it is thin.
  const long = size.indexOf(Math.max(...size));
  return Math.abs(axes[long][1]) > 0.9 && size[long] > 3.5 ? 1 : [...size].sort((a, b) => b - a)[1];
}

for (const file of args) {
  const src = fs.readFileSync(file), jl = src.readUInt32LE(12), json = JSON.parse(src.subarray(20, 20 + jl)), bin = src.subarray(28 + jl);
  const entry = meta.find(m => m.glb?.endsWith('/' + path.basename(file)));
  if (!entry) { console.log(path.basename(file), 'not placed'); continue; }
  const views = json.bufferViews.map(v => {
    const x = v.extensions?.[EXT], at = x || v;
    return { x, bytes: Buffer.from(bin.subarray(at.byteOffset || 0, (at.byteOffset || 0) + at.byteLength)) };
  });
  const raw = i => {
    const V = views[i]; if (V.raw) return V.raw; if (!V.x) return V.raw = V.bytes;
    V.raw = Buffer.alloc(V.x.count * V.x.byteStride); MeshoptDecoder.decodeGltfBuffer(V.raw, V.x.count, V.x.byteStride, V.bytes, V.x.mode, V.x.filter); return V.raw;
  };
  // Drop the list of an earlier run.
  const old = new Set();
  for (const m of json.meshes) for (const p of m.primitives) if (p.extras?.far != null) { for (const a of [p.extras.far].flat()) old.add(a); delete p.extras; }
  if (old.size) {
    const from = Math.min(...old), view = json.accessors[from].bufferView;
    if (old.size !== json.accessors.length - from || json.accessors.slice(from).some(a => a.bufferView < view)) throw new Error(file + ': far lists are not last');
    json.accessors.length = from; json.bufferViews.length = views.length = view;
  }
  // Reads an accessor as floats, count x size.
  const read = (id, size) => {
    const a = json.accessors[id], [T, max] = MAP[a.componentType], b = raw(a.bufferView), n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const stride = json.bufferViews[a.bufferView].byteStride || T.BYTES_PER_ELEMENT * n, dv = new DataView(b.buffer, b.byteOffset), out = new Float32Array(a.count * size);
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < Math.min(size, n); k++) { const q = dv[get]((a.byteOffset || 0) + i * stride + k * T.BYTES_PER_ELEMENT, true); out[i * size + k] = a.normalized ? Math.max(q / max, -1) : q; }
    return out;
  };
  // Parts without a picture of their own are merged into one draw on phones, which a second list would prevent.
  const image = p => json.materials?.[p.material]?.pbrMetallicRoughness?.baseColorTexture?.index, uses = {};
  for (const m of json.meshes) for (const p of m.primitives) uses[image(p)] = (uses[image(p)] || 0) + 1;
  const alone = /^(gwanghwamun-statues|national-palace-museum|seoul-central-mosque|bongeunsa|seodaemun-prison)$/.test(entry.id); // large enough to be worth a phone draw
  let all = 0, far = 0; const lists = [];
  for (const node of json.nodes) {
    if (node.mesh == null) continue;
    for (const p of json.meshes[node.mesh].primitives) {
      if (p.indices == null) continue;
      const count = json.accessors[p.indices].count; all += count;
      const lone = alone || image(p) != null && uses[image(p)] === 1;
      if (count < WORTH || !trim && !lone || node.rotation || node.matrix || node.extras?.standardCount || (p.mode ?? 4) !== 4) { far += count; continue; }
      const pos = read(p.attributes.POSITION, 3), n = pos.length / 3, sc = node.scale || [1, 1, 1], I = Uint32Array.from(read(p.indices, 1));
      for (let i = 0; i < pos.length; i++) pos[i] *= sc[i % 3];
      const up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map();
      for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(a => Math.round(pos[i * 3 + a] * 500)).join(); if (at.has(k)) up[find(i)] = find(at.get(k)); else at.set(k, i); }
      for (let i = 0; i < count; i += 3) { up[find(I[i])] = find(I[i + 1]); up[find(I[i + 1])] = find(I[i + 2]); }
      const parts = new Map(); for (let i = 0; i < count; i += 3) { const r = find(I[i]); let a = parts.get(r); if (!a) parts.set(r, a = []); a.push(i); }
      for (const [r, tris] of parts) {
        const pts = []; for (const t of tris) for (let k = 0; k < 3; k++) pts.push(...pos.subarray(I[t + k] * 3, I[t + k] * 3 + 3));
        parts.set(r, [tris, thickness(pts)]);
      }
      const N = p.attributes.NORMAL != null ? read(p.attributes.NORMAL, 3) : new Float32Array(n * 3), U = p.attributes.TEXCOORD_0 != null ? read(p.attributes.TEXCOORD_0, 2) : new Float32Array(n * 2), C = p.attributes.COLOR_0 != null ? read(p.attributes.COLOR_0, 3) : new Float32Array(n * 3);
      const A = new Float32Array(n * 8); for (let i = 0; i < n; i++) { A.set(N.subarray(i * 3, i * 3 + 3), i * 8); A.set(U.subarray(i * 2, i * 2 + 2), i * 8 + 3); A.set(C.subarray(i * 3, i * 3 + 3), i * 8 + 5); }
      const light = (thin, error) => {
        const keep = []; for (const [tris, t] of parts.values()) if (t >= thin) for (const i of tris) keep.push(i);
        const K = Uint32Array.from(keep.sort((a, b) => a - b).flatMap(t => [I[t], I[t + 1], I[t + 2]]));
        return K.length ? MeshoptSimplifier.simplifyWithAttributes(K, pos, 3, A, 8, [.06, .06, .06, .1, .1, .2, .2, .2], null, 0, error, ['ErrorAbsolute', 'Prune', 'Permissive'])[0] : K;
      };
      const full = trim ? light(0, TRIM) : I, own = []; let last = full.length;
      // A list is worth its bytes when it draws clearly less than the one before.
      if (lone) for (const T of use) { const S = light(T.thin, T.error); if (S.length && last - S.length > Math.max(last * .12, 1500)) { own.push([S, Math.round(entry.r + T.beyond)]); last = S.length; } }
      if (full.length - last < WORTH && full.length > count * .9) { far += count; continue; }
      far += last; lists.push([p, own, n, full]);
    }
  }
  if (!lists.length) { console.log(path.basename(file), all / 3, 'nothing to save'); continue; }
  for (const [p, own, n, full] of lists) {
    const like = json.accessors[p.indices].bufferView, wide = n > 65535, size = wide ? 4 : 2, pack = views[0].x;
    const bytes = S => { const flat = Buffer.from((wide ? S : Uint16Array.from(S)).buffer); return [flat, pack ? Buffer.from(MeshoptEncoder.encodeGltfBuffer(flat, S.length, size, 'TRIANGLES')) : flat]; };
    if (trim) {
      // Several index lists can share a view: write them all again, this one shorter.
      const a = json.accessors[p.indices], all = json.accessors.filter(b => b.bufferView === like).sort((b, c) => (b.byteOffset || 0) - (c.byteOffset || 0)), T = MAP[a.componentType][0], data = [];
      let at = 0;
      for (const b of all) {
        if (b.componentType !== a.componentType) throw new Error(file + ': mixed index view');
        const list = b === a ? full : read(json.accessors.indexOf(b), 1);
        data.push([b, at, list]); at += list.length;
      }
      const flat = new T(at); for (const [, o, list] of data) flat.set(list, o);
      for (const [b, o, list] of data) { b.byteOffset = o * T.BYTES_PER_ELEMENT; b.count = list.length; delete b.min; delete b.max; }
      const V = views[like]; V.raw = Buffer.from(flat.buffer); json.bufferViews[like].byteLength = V.raw.length;
      if (V.x) Object.assign(V.x, { count: at, byteStride: T.BYTES_PER_ELEMENT, mode: 'TRIANGLES' });
      V.bytes = V.x ? Buffer.from(MeshoptEncoder.encodeGltfBuffer(V.raw, at, T.BYTES_PER_ELEMENT, 'TRIANGLES')) : V.raw;
    }
    if (own.length) p.extras = { ...p.extras, far: [], farFrom: own.map(o => o[1]) };
    for (const [S] of own) {
      const [flat, b] = bytes(S), view = { ...json.bufferViews[like] };
      p.extras.far.push(json.accessors.length);
      json.accessors.push({ bufferView: json.bufferViews.length, componentType: wide ? 5125 : 5123, count: S.length, type: 'SCALAR' });
      delete view.name; delete view.byteOffset; delete view.byteStride; view.byteLength = flat.length; view.target = 34963;
      if (pack) {
        view.byteOffset = json.bufferViews.reduce((m, v) => v.buffer === view.buffer ? Math.max(m, (v.byteOffset || 0) + v.byteLength) : m, 0); view.byteOffset += -view.byteOffset & 3;
        json.buffers[view.buffer].byteLength = Math.max(json.buffers[view.buffer].byteLength, view.byteOffset + flat.length);
        view.extensions = { [EXT]: { buffer: 0, byteOffset: 0, byteLength: 0, byteStride: size, count: S.length, mode: 'TRIANGLES' } };
      }
      views.push({ x: view.extensions?.[EXT], bytes: b });
      json.bufferViews.push(view);
    }
    if (show && p.extras.far[tier] != null) p.indices = p.extras.far[tier];
  }
  const chunks = []; let off = 0;
  json.bufferViews.forEach((v, i) => { const at = views[i].x || v, b = views[i].bytes; at.byteOffset = off; at.byteLength = b.length; chunks.push(b); off += b.length; const pad = -off & 3; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } });
  json.buffers[0].byteLength = off;
  let J = Buffer.from(JSON.stringify(json)); J = Buffer.concat([J, Buffer.alloc(-J.length & 3, 32)]);
  const h = Buffer.alloc(20), t = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + J.length + off, 8); h.writeUInt32LE(J.length, 12); h.writeUInt32LE(0x4e4f534a, 16); t.writeUInt32LE(off, 0); t.writeUInt32LE(0x004e4942, 4);
  const out = show ? path.join(show, path.basename(file)) : file;
  fs.writeFileSync(out, Buffer.concat([h, J, t, ...chunks]));
  console.log(path.basename(file), all / 3, '->', far / 3, 'from afar,', (src.length / 1024 | 0) + ' ->', (fs.statSync(out).size / 1024 | 0) + ' KB');
}
