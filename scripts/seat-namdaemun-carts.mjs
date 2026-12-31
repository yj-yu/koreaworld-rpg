// Sets the 133 carts of the far model of Namdaemun market (public/models/heroes/namdaemun-street.glb) down on the ground of the height tiles.
//   The model keeps the height of each cart as a number, so it has to be run again after the ground there changes (scripts/ease-namdaemun-slope.mjs).
//   node scripts/seat-namdaemun-carts.mjs          write
//   node scripts/seat-namdaemun-carts.mjs --check  only say how many carts are more than 6 cm off
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { heightAt } from './bake-props.mjs';

const FILE = new URL('../public/models/heroes/namdaemun-street.glb', import.meta.url).pathname, check = process.argv.includes('--check');
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url), 'utf8')).origin;
const at = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url), 'utf8'));
const find = o => { if (!o || typeof o !== 'object') return null; if (o.id === 'namdaemun-street' && o.lat) return o; for (const v of Object.values(o)) { const r = find(v); if (r) return r; } return null; };
const place = find(at), X = (place.lon - O.lon) * O.kx, Z = -(place.lat - O.lat) * O.kz, Y = heightAt(X, Z);
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(FILE), parts = [];
for (const n of doc.getRoot().listNodes()) {
  if (!n.getMesh()) continue;
  const m = n.getWorldMatrix(), p = n.getMesh().listPrimitives()[0], A = p.getAttribute('POSITION'), I = p.getIndices().getArray(), up = [...Array(A.getCount()).keys()];
  const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < I.length; i += 3) { up[top(I[i])] = top(I[i + 1]); up[top(I[i + 1])] = top(I[i + 2]); }
  const own = new Map(), e = [];
  for (let i = 0; i < up.length; i++) {
    A.getElement(i, e); const k = top(i), q = own.get(k) || own.set(k, { A, sy: m[5], v: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }).get(k); q.v.push(i);
    [0, 1, 2].forEach(j => { const w = m[j * 5] * e[j] + m[12 + j]; q.b[j] = Math.min(q.b[j], w); q.b[j + 3] = Math.max(q.b[j + 3], w); });
  }
  parts.push(...own.values());
}
// pieces that touch in plan are one cart; the carts stand metres apart
const up = [...parts.keys()], top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, g = .03;
for (let i = 0; i < parts.length; i++) for (let j = 0; j < i; j++) { const a = parts[i].b, b = parts[j].b; if (a[0] - g < b[3] && b[0] - g < a[3] && a[2] - g < b[5] && b[2] - g < a[5]) up[top(i)] = top(j); }
const carts = new Map(); parts.forEach((p, i) => { const k = top(i); (carts.get(k) || carts.set(k, []).get(k)).push(p); });
let off = 0, most = 0; const e = [];
for (const c of carts.values()) {
  const b = [0, 1, 2].map(j => Math.min(...c.map(p => p.b[j]))), x = (b[0] + Math.max(...c.map(p => p.b[3]))) / 2, z = (b[2] + Math.max(...c.map(p => p.b[5]))) / 2;
  const d = heightAt(X + x, Z + z) - Y - b[1];
  if (process.argv.includes('--list')) console.log((X + x).toFixed(1), (Z + z).toFixed(1), d.toFixed(2));
  if (Math.abs(d) <= .06) continue; off++; most = Math.max(most, Math.abs(d));
  for (const p of c) { const s = d / p.sy; for (const i of p.v) { p.A.getElement(i, e); e[1] += s; p.A.setElement(i, e); } }
}
console.log(`${carts.size} carts, ${off} off the ground, at most ${most.toFixed(2)} m`);
if (check) process.exit(off ? 1 : 0);
if (off) await io.write(FILE, doc);
