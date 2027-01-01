#!/usr/bin/env node
// node scripts/patches/street-block-benches.mjs [--write]
// The street model of Hongdae carries block benches (a brown 1.8 m block on a dark plinth) on the very places where the surveyed
// benches of the baked rows (slot 148, OpenStreetMap) stand, so two benches were drawn through each other. This takes the block out
// wherever a surveyed bench stands on it and leaves the other blocks. Run scripts/watermark-assets.mjs --register on the file afterwards.
// lotte-mall-street has two such places as well; it is packed another way and writing it here makes it five times as large, so it is left.
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const PUB = path.resolve(import.meta.dirname, '../../public');
export const FILES = ['hongdae-street'];
const SEAT = [.25, .15, .07], PLINTH = [.1, .09, .08]; // their vertex colours
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

export function surveyed() {
  return fs.readdirSync(PUB + '/chunks').filter(f => /^bake_.*json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(PUB + '/chunks/' + f))).filter(r => r[0] === 148);
}
// loose parts of a primitive in world metres: [{ verts, x, z, color }]
function parts(node, prim, at) {
  const A = prim.getAttribute('POSITION'), C = prim.getAttribute('COLOR_0'), I = prim.getIndices().getArray(), n = A.getCount(), M = node.getWorldMatrix();
  const up = Int32Array.from({ length: n }, (_, i) => i), top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, same = new Map(), v = [];
  for (let i = 0; i < n; i++) { const k = A.getElement(i, v).join(); if (same.has(k)) up[top(i)] = top(same.get(k)); else same.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { up[top(I[i + 1])] = top(I[i]); up[top(I[i + 2])] = top(I[i]); }
  const out = new Map();
  for (let i = 0; i < n; i++) {
    A.getElement(i, v);
    const X = M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12] + at[0], Z = M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14] + at[1], k = top(i);
    let p = out.get(k); if (!p) out.set(k, p = { verts: new Set(), a: [1e9, 1e9], b: [-1e9, -1e9], color: C.getElement(i, []) });
    p.verts.add(i); p.a = [Math.min(p.a[0], X), Math.min(p.a[1], Z)]; p.b = [Math.max(p.b[0], X), Math.max(p.b[1], Z)];
  }
  return [...out.values()].map(p => ({ verts: p.verts, color: p.color, x: (p.a[0] + p.b[0]) / 2, z: (p.a[1] + p.b[1]) / 2 }));
}
const like = (c, want) => want.every((w, i) => Math.abs(c[i] - w) < .012);

// the street model of `id` without the loose parts that take(part, material name) says yes to: [doc, how many]. drop false only counts
export async function without(id, take, drop = false) {
  const spot = JSON.stringify(JSON.parse(fs.readFileSync(PUB + '/data/world-static.json'))).match(new RegExp(`"id":"${id}"[^{}]*?"lat":([\\d.]+),"lon":([\\d.]+)`));
  const at = [(spot[2] - 126.978) * 88237, (37.5665 - spot[1]) * 110950], doc = await io.read(`${PUB}/models/heroes/${id}.glb`); let count = 0;
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
    const gone = new Set(), name = prim.getMaterial()?.getName();
    for (const p of parts(node, prim, at)) if (take(p, name)) { count++; for (const i of p.verts) gone.add(i); }
    if (!drop || !gone.size) continue;
    const idx = prim.getIndices(), I = idx.getArray(), keep = [];
    for (let i = 0; i < I.length; i += 3) if (!gone.has(I[i])) keep.push(I[i], I[i + 1], I[i + 2]);
    const n = prim.getAttribute('POSITION').getCount(), to = new Map();
    for (let i = 0; i < n; i++) if (!gone.has(i)) to.set(i, to.size);
    for (const s of prim.listSemantics()) {
      const a = prim.getAttribute(s), src = a.getArray(), k = a.getElementSize(), arr = new src.constructor(to.size * k);
      for (const [f, t] of to) for (let j = 0; j < k; j++) arr[t * k + j] = src[f * k + j];
      a.setArray(arr);
    }
    idx.setArray(Uint16Array.from(keep, i => to.get(i)));
  }
  return [doc, count];
}
export async function save(id, doc) {
  await doc.transform(prune());
  const bytes = await io.writeBinary(doc), file = `${PUB}/models/heroes/${id}.glb`;
  fs.rmSync(file); fs.writeFileSync(file, bytes); // a new file: other checkouts may hold a link to the old one
}

// [doc, benches with a block under them] for one street
export async function doubled(id, benches = surveyed(), drop = false) {
  const hit = new Set();
  const [doc] = await without(id, (p, material) => {
    if (material !== 'Street_Stone' || !like(p.color, SEAT) && !like(p.color, PLINTH)) return false;
    const b = benches.find(r => Math.hypot(r[1] - p.x, r[3] - p.z) < 1);
    if (b) hit.add(b); return !!b;
  }, drop);
  return [doc, hit.size];
}

if (process.argv[1] === import.meta.filename) {
  const benches = surveyed();
  for (const id of FILES) {
    const [doc, n] = await doubled(id, benches, true);
    console.log(id, n, 'block benches under surveyed ones');
    if (!n || !process.argv.includes('--write')) continue;
    await save(id, doc);
  }
}
