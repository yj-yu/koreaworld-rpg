// Takes the 98 planters (a grey tub with a green lump) out of public/models/heroes/jeonju-hanok-street.glb and their boxes out of
// landmarks-meta.json. The lanterns and benches stay as they are. public/props-ext/jeonju-streets.js puts stone planters where they belong.
// Run once: node scripts/bukchon/jeonju-planters.mjs, then node scripts/watermark-assets.mjs --register public/models/heroes/jeonju-hanok-street.glb
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const F = 'public/models/heroes/jeonju-hanok-street.glb', M = 'public/data/landmarks-meta.json';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const s = readFileSync(M, 'utf8'), meta = JSON.parse(s).meta.find(m => m.id === 'jeonju-hanok-street');
const tubs = meta.coll.filter(c => c[1] - c[0] > .9 && c[3] - c[2] > .9), inTub = (x, z) => tubs.some(c => x > c[0] - .15 && x < c[1] + .15 && z > c[2] - .15 && z < c[3] + .15);
if (!tubs.length) throw new Error('already done');
const doc = await io.read(F), node = doc.getRoot().listNodes().find(n => n.getMesh()?.listPrimitives()[0].getMaterial().getName() === 'Street_Stone');
const [tx, , tz] = node.getTranslation(), [k] = node.getScale(), p = node.getMesh().listPrimitives()[0], P = p.getAttribute('POSITION'), I = p.getIndices(), a = I.getArray(), v = [];
const out = i => { P.getElement(i, v); return inTub(v[0] * k + tx, v[2] * k + tz); }, keep = [];
for (let i = 0; i < a.length; i += 3) if (!(out(a[i]) && out(a[i + 1]) && out(a[i + 2]))) keep.push(a[i], a[i + 1], a[i + 2]);
console.log('triangles', a.length / 3, '->', keep.length / 3, 'tubs', tubs.length);
// close the ranks of the vertices
const map = new Map(), idx = keep.map(i => { if (!map.has(i)) map.set(i, map.size); return map.get(i); }), order = [...map.keys()];
for (const name of p.listSemantics()) { const A = p.getAttribute(name), n = A.getElementSize(), src = A.getArray(), dst = new src.constructor(order.length * n); order.forEach((o, i) => { for (let j = 0; j < n; j++) dst[i * n + j] = src[o * n + j]; }); A.setArray(dst); }
I.setArray(new (order.length < 65536 ? Uint16Array : Uint32Array)(idx));
await io.write(F, doc);
let t = s; const old = JSON.stringify(meta.coll), at = t.indexOf(old, t.indexOf('"id":"jeonju-hanok-street"'));
if (at < 0) throw new Error('coll text not found');
t = t.slice(0, at) + JSON.stringify(meta.coll.filter(c => !tubs.includes(c))) + t.slice(at + old.length); JSON.parse(t); writeFileSync(M, t);
