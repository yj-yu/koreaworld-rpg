#!/usr/bin/env node
// Take the painted frontage off models/heroes/sinchon-street.glb, in place and without git history.
//   gen-sinchon-street.mjs laid flat dark panes, blank fascia boards and a light strip over four buildings on the east side of Yeonsero,
//   when the city walls behind them were plain. Those walls now have shops with rooms behind the glass, real boards and window
//   frames, and the panes hid them: a black ground floor by night. The pavers, the gutter and the rails of the same script stay.
//   Does nothing when the panes are gone.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';
import { decodeChunk } from '../../src/chunk-format.js';
import { watermarkFile } from '../watermark-assets.mjs';

const FILE = 'public/models/heroes/sinchon-street.glb', X = -3627, Z = 1096, BASE = [58048, 1200]; // vertices of the older street props
const road = decodeChunk(readFileSync('public/chunks/c_-8_2.bin')).roads[86];
const edge = (x, z) => { // metres from the kerb of Yeonsero
  let d = 1e9;
  for (let i = 2; i < road.pts.length; i += 2) {
    const [a, b, c, e] = road.pts.slice(i - 2, i + 2), t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
    d = Math.min(d, Math.hypot(x - a - t * (c - a), z - b - t * (e - b)) - road.w / 2);
  }
  return d;
};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(FILE), root = doc.getRoot();
let cut = 0;
root.listMeshes().forEach((mesh, m) => {
  const node = root.listNodes().find(n => n.getMesh() === mesh), S = node.getScale(), T = node.getTranslation(), prim = mesh.listPrimitives()[0];
  const P = prim.getAttribute('POSITION'), index = prim.getIndices(), old = index.getArray(), keep = [];
  // the pavers reach 2.1 m from the kerb, the panes start further back
  const wall = i => { if (i < BASE[m]) return false; const p = P.getElement(i, []); return edge(p[0] * S[0] + T[0] + X, p[2] * S[2] + T[2] + Z) > 2.2; };
  for (let t = 0; t < old.length; t += 3) if (wall(old[t]) && wall(old[t + 1]) && wall(old[t + 2])) cut++; else keep.push(old[t], old[t + 1], old[t + 2]);
  if (keep.length === old.length) return;
  const to = new Map(), order = [];
  for (const i of keep) if (!to.has(i)) { to.set(i, 0); order.push(i); }
  order.sort((a, b) => a - b).forEach((i, k) => to.set(i, k));
  for (const name of prim.listSemantics()) {
    const a = prim.getAttribute(name), src = a.getArray(), n = a.getElementSize(), out = new src.constructor(order.length * n);
    order.forEach((i, k) => { for (let j = 0; j < n; j++) out[k * n + j] = src[i * n + j]; });
    a.setArray(out);
  }
  index.setArray(new old.constructor(keep.map(i => to.get(i))));
});
if (!cut) { console.log('sinchon frontage: already off'); process.exit(); }
root.listMeshes()[0].setExtras({ approxDims: true });
const out = await io.writeBinary(doc);
rmSync(FILE); // public/ and dist/ may share the file by a hard link
writeFileSync(FILE, out);
watermarkFile(FILE);
console.log('sinchon frontage:', cut, 'triangles off');
