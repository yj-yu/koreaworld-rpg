// The observatory of the North Seoul Dream Forest: slope of the climbing building, seat on the hill, room to pass below.
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'dream-forest-tower', coll = new ChunkCollider();
const { lm } = await loadLandmarks(coll, m => m.id === id, heightAt);
const entry = lm.get(id), { x, z, footprints } = entry, far = entry.farMesh.geometry;
const ground = heightAt(x, z), above = (dx, dz) => heightAt(x + dx, z + dz) - ground;
assert.equal(entry.glb, `models/heroes/${id}.glb`);

// The hill behind had been cut flat. The lobby yard lies well below the foot of the tower and the wood rises behind it.
assert.ok(above(40, -36) < -5 && above(-22, 12) > 3, 'the slope of the hill');

await MeshoptDecoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read('public/' + entry.glb);
const pts = [];
let triangles = 0, draws = 0;
for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() ?? []) {
  const p = prim.getAttribute('POSITION'), m = node.getWorldMatrix(), v = [];
  for (let i = 0; i < p.getCount(); i++) { p.getElement(i, v); pts.push([0, 1, 2].map(k => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k])); }
  triangles += prim.getIndices().getCount() / 3; draws++;
}
assert.ok(draws <= 2 && triangles < 4000, `${draws} draws, ${triangles} triangles`);
const top = (cx, cz, r) => Math.max(...pts.filter(p => Math.hypot(p[0] - cx, p[2] - cz) < r).map(p => p[1]));
assert.ok(Math.abs(top(-22, 0, 14) - 42.7) < .3, 'tower roof');
// The roof climbs from the lobby to the glass front of the tower, in two slopes.
const low = top(38, -27, 6), bend = top(16.3, -12, 7), high = top(-6, -2, 7);
assert.ok(low < 5 && bend > 11 && bend < 16 && high > 26 && high < 29, `${low}, ${bend}, ${high}`);

// Walls keep the player out of the tower and the lower half. The way under the upper half stays open.
const inside = (P, a, c) => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return (p[1] > c) !== (q[1] > c) && a < (q[0] - p[0]) * (c - p[1]) / (q[1] - p[1]) + p[0] ? !s : s; }, false);
const blocks = (dx, dz) => footprints.some(f => {
  const P = Array.isArray(f.pts?.[0]) ? f.pts : Array.from({ length: f.pts.length / 2 }, (_, i) => [f.pts[i * 2], f.pts[i * 2 + 1]]);
  return inside(P, x + dx, z + dz) && !(f.low > heightAt(x + dx, z + dz) + 2.2) && f.top > heightAt(x + dx, z + dz) + 1;
});
assert.ok(blocks(-22, 0) && blocks(27, -19) && blocks(39, -36), 'solid parts');
assert.ok(!blocks(0, -5) && !blocks(-8, -1), 'the way under the building');
assert.ok(far.attributes.position.count / 3 <= 130, 'far shape');
lm.dispose();
console.log('[PASS] Dream Forest observatory', { triangles, draws, low, bend, high });
