#!/usr/bin/env node
// Move the food carts of models/heroes/myeongdong-street.glb off the yellow guide strip, in place and without Blender.
//   60 of the 96 carts stood on the strip that the pavement shader draws 2.2 to 2.5 m behind the edge of the paving. Every row steps
//   .3 to 1.05 m toward its customers until a cart is 3 cm clear of the strip. The facing rows keep 4.7 m between them.
//   Leaving the strip free is an estimate of a tidy evening: carts on it are seen in the real street as well.
//   The new places are in scripts/blender/myeongdong-layout.json already. This moves the model from the old ones and does nothing when
//   the carts stand at the new ones. Run node scripts/fit-myeongdong-stalls.mjs --write afterwards.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { EXTMeshoptCompression, ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { heightAt } from '../bake-props.mjs';
import { watermarkFile } from '../watermark-assets.mjs';

const FILE = 'public/models/heroes/myeongdong-street.glb';
const json = p => JSON.parse(readFileSync(p, 'utf8'));
// [first cart, last cart, metres toward the customer]
const ROWS = [[0, 6, 1.05], [9, 9, .3], [10, 18, .95], [21, 35, .85], [43, 47, .85], [54, 65, .85], [74, 74, .3], [78, 79, .3], [85, 89, .3], [93, 95, .3]];
const layout = json('scripts/blender/myeongdong-layout.json'), { origin: O } = json('public/chunks/manifest.json');
const site = json('public/data/world-static.json').heroLandmarks.find(a => a.id === 'myeongdong-street');
const X = (site.lon - O.lon) * O.kx, Z = (O.lat - site.lat) * O.kz, Y = heightAt(X, Z);
const carts = ROWS.flatMap(([a, b, d]) => Array.from({ length: b - a + 1 }, (_, k) => {
  const [x, z, yaw] = layout.stalls[a + k], s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: x - s * d, z: z - c * d, s, c, dx: s * d, dz: c * d, dy: heightAt(x, z) - heightAt(x - s * d, z - c * d), n: 0, old: 0, now: 0 };
}));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(FILE);
const moves = [], done = new Map();
for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
  const flat = prim.getMaterial().getName() === 'Light on paving', T = node.getTranslation(), S = node.getScale();
  const P = prim.getAttribute('POSITION'), pos = P.getArray().slice(), index = prim.getIndices().getArray(), n = pos.length / 3;
  // pieces that hang together, by triangle and by equal position
  const up = Int32Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const seen = new Map();
  for (let i = 0; i < n; i++) { const k = pos[i * 3] + ',' + pos[i * 3 + 1] + ',' + pos[i * 3 + 2]; if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); }
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) up[top(index[t + k])] = top(index[t]);
  const parts = new Map();
  for (let i = 0; i < n; i++) { const r = top(i); if (!parts.has(r)) parts.set(r, []); parts.get(r).push(i); }
  const at = i => [pos[i * 3] * S[0] + T[0] + X, pos[i * 3 + 2] * S[2] + T[2] + Z];
  for (const list of parts.values()) {
    const b = [1e9, -1e9, 1e9, -1e9];
    for (const i of list) { const [x, z] = at(i); b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); }
    const mx = (b[0] + b[1]) / 2, mz = (b[2] + b[3]) / 2;
    const own = q => { const dx = mx - q.x, dz = mz - q.z; return Math.abs(q.c * dx - q.s * dz) < 1.25 && Math.abs(q.s * dx + q.c * dz) < 1.1; };
    const q = carts.find(own);
    if (q) moves.push([pos, S, list, q, flat, at, T[1] + Y]);
  }
  for (const q of carts) for (let i = 0; i < n && !flat; i++) { // is anything of a cart's back edge still at the old place?
    const [x, z] = at(i), dx = x - q.x, dz = z - q.z, u = q.c * dx - q.s * dz, v = q.s * dx + q.c * dz;
    if (Math.abs(u) < 1.03 && Math.abs(v + .51) < .012) q.old++;
    if (Math.abs(u) < 1.03 && Math.abs(v + .51 - Math.hypot(q.dx, q.dz)) < .012) q.now++;
  }
  done.set(P, pos);
}
if (carts.every(q => q.now > q.old)) { console.log('myeongdong carts: already off the guide strip'); process.exit(); }
for (const [pos, S, list, q, flat, at, Y0] of moves) {
  for (const i of list) {
    // the skirt, the wheels and the light on the ground follow the slope at the new place, the body stays rigid
    const [x, z] = at(i), low = flat || pos[i * 3 + 1] * S[1] + Y0 < heightAt(x, z) + .3, dy = low ? heightAt(x + q.dx, z + q.dz) - heightAt(x, z) : q.dy;
    [q.dx, dy, q.dz].forEach((d, k) => {
      const v = pos[i * 3 + k] + Math.round(d / S[k]);
      if (v < 0 || v > 65535) throw new Error('outside the grid of the model');
      pos[i * 3 + k] = v;
    });
  }
  q.n += list.length;
}
if (carts.some(q => q.n < 400)) throw new Error('a cart was not found ' + carts.map(q => q.n));
for (const [P, pos] of done) P.setArray(pos);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const out = await io.writeBinary(doc);
rmSync(FILE); // other checkouts may share the file by a hard link
writeFileSync(FILE, out);
const mark = watermarkFile(FILE);
console.log('myeongdong carts:', carts.length, 'moved,', out.length, 'bytes, mark', mark.zScore ?? mark.result?.zScore);
