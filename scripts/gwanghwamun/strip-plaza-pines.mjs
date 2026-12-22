#!/usr/bin/env node
/**
 * strip-plaza-pines.mjs: takes the hand-built pines (stacked green blobs) out of the Seoul Plaza model and moves their places to
 * treePts of landmarks-meta.json as [x, z, height, 'pine']. The game stands its own pines there, the same trees as in the streets
 * and hills (src/landmarks/index.js). Trunks closer than 2.2 m to another are left out: the generator let them overlap.
 * A part of the stone mesh is a pine crown when it is a 42 point ball wider than 1.2 m, and a pine stem when it is a six-sided
 * tube 2.4 to 5 m high. Pots, shrubs, lamp posts and planters have other shapes and stay.
 * Run after gen_city_plazas.py (build-city-plazas.sh does). A second run finds nothing and changes nothing. --check: exit 1 if pines are left.
 */
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const FILE = 'public/models/heroes/seoul-plaza.glb', META = 'public/data/landmarks-meta.json';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(FILE);
const node = doc.getRoot().listNodes().find(n => n.getMesh()?.listPrimitives()[0].getMaterial()?.getName() === 'Plaza_Stone');
const prim = node.getMesh().listPrimitives()[0], P = prim.getAttribute('POSITION'), index = prim.getIndices().getArray(), w = node.getWorldMatrix();
const points = Array.from({ length: P.getCount() }, (_, i) => { const a = P.getElement(i, []); return [0, 1, 2].map(k => w[k] * a[0] + w[k + 4] * a[1] + w[k + 8] * a[2] + w[k + 12]); });
const parent = points.map((_, i) => i), find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
const seen = new Map();
points.forEach((p, i) => { const k = p.map(v => v.toFixed(3)).join(); if (seen.has(k)) parent[find(i)] = find(seen.get(k)); else seen.set(k, i); });
for (let f = 0; f < index.length; f += 3) { const a = find(index[f]); parent[find(index[f + 1])] = a; parent[find(index[f + 2])] = find(a); }
const parts = new Map();
points.forEach((p, i) => {
  const r = find(i); let c = parts.get(r);
  if (!c) parts.set(r, c = { faces: 0, lo: [...p], hi: [...p] });
  p.forEach((v, k) => { c.lo[k] = Math.min(c.lo[k], v); c.hi[k] = Math.max(c.hi[k], v); });
});
for (let f = 0; f < index.length; f += 3) parts.get(find(index[f])).faces++;
const crowns = [], stems = [];
for (const c of parts.values()) {
  const [x, y, z] = c.hi.map((v, k) => v - c.lo[k]), wide = Math.max(x, z);
  if (c.faces === 80 && wide > 1.2) crowns.push(c);
  else if (c.faces === 12 && y > 2.4 && y < 5 && wide < .8) stems.push(c);
}
const drop = new Set([...crowns, ...stems]);
if (process.argv.includes('--check')) { console.log(`${drop.size} pine parts left`); process.exit(drop.size ? 1 : 0); }
if (!drop.size) { console.log('no pines in the model, nothing to do'); process.exit(0); }

const mid = c => [(c.lo[0] + c.hi[0]) / 2, (c.lo[2] + c.hi[2]) / 2];
const lower = stems.filter(s => !stems.some(o => o !== s && o.lo[1] < s.lo[1] - 1 && Math.hypot(mid(o)[0] - mid(s)[0], mid(o)[1] - mid(s)[1]) < .9));
// Height from the top of the highest crown ball above each stem.
const pines = [];
for (const s of lower) {
  const [x, z] = mid(s), top = Math.max(...crowns.filter(c => Math.hypot(mid(c)[0] - x, mid(c)[1] - z) < 1.8).map(c => c.hi[1]));
  if (pines.every(p => Math.hypot(p[0] - x, p[1] - z) > 2.2)) pines.push([+x.toFixed(2), +z.toFixed(2), +(top - s.lo[1]).toFixed(1), 'pine']);
}
const keep = [];
for (let f = 0; f < index.length; f += 3) if (!drop.has(parts.get(find(index[f])))) keep.push(index[f], index[f + 1], index[f + 2]);
prim.setIndices(prim.getIndices().clone().setArray(new Uint32Array(keep)));
compactPrimitive(prim);
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }));
await io.write(FILE, doc);
const meta = JSON.parse(fs.readFileSync(META, 'utf8')), plaza = meta.meta.find(m => m.id === 'seoul-plaza');
plaza.treePts = [...(plaza.treePts || []).filter(t => t[3] !== 'pine'), ...pines];
plaza.trees ||= 'zelk';
fs.writeFileSync(META, JSON.stringify(meta));
console.log(`${crowns.length} crowns and ${stems.length} stems out, ${pines.length} pines listed, ${index.length / 3} to ${keep.length / 3} triangles, ${fs.statSync(FILE).size} bytes`);
