// Daehanmun, the gate of Deoksugung: the light copy of the survey (scripts/bake-palace-gate.mjs) that stands until the survey has arrived.
// Only the middle bay is open, as in the survey. What is drawn, what is solid and the height one walks at have to agree.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'daehanmun', coll = new ChunkCollider(), warn = console.warn;
console.warn = () => {}; // no model is fetched here
const { lm, models } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id), o = models.specs.DAEHANMUN_SPEC, file = 'public/' + models.meta[0].glb;
console.warn = warn;
await MeshoptDecoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).readBinary(new Uint8Array(fs.readFileSync(file)));
const root = doc.getRoot(), [node] = root.listNodes(), [prim, ...more] = root.listMeshes()[0].listPrimitives();
assert.equal(more.length + root.listMeshes().length, 1, 'one draw');
assert.ok(prim.getIndices().getCount() / 3 < 6500 && fs.statSync(file).size < 420000, 'light');
const [w, h] = root.listTextures()[0].getSize(); assert.ok(w <= 1536 && h <= 768);
const P = prim.getAttribute('POSITION'), at = new Float32Array(P.getCount() * 3);
for (let i = 0, v = []; i < P.getCount(); i++) { P.getElement(i, v); at.set(v, i * 3); }
const gate = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setIndex(new BufferAttribute(new Uint32Array(prim.getIndices().getArray()), 1)), new MeshBasicMaterial({ side: DoubleSide }));
gate.matrixAutoUpdate = false; gate.matrix.fromArray(node.getWorldMatrix()); gate.updateMatrixWorld(true);

const c = Math.cos(o.ry), s = Math.sin(o.ry);
const local = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x);
const ray = (p, dy, dz) => new Raycaster(p, local(0, dy, dz)).intersectObject(gate)[0]?.distance ?? Infinity;
// Both the light copy and the streamed model must sit on the same level
// as the 10 m terrain tile. No half-metre jump as the tile comes in.
const seat = e.y;
assert.ok(Math.abs(seat - heightAt(e.x, e.z)) < .003, 'stale gate height');
lm.update(e);
assert.ok(Math.abs(seat - e.y) < .003, 'gate moves when approaching');
for (const x of [-1, -.5, 0, .5, 1]) {
  for (const h of [.5, 1.6]) assert.ok(ray(local(x, h, 7), 0, -1) > 14, 'the middle is open at ' + x);
  for (let i = -80; i <= 80; i++) {
    const z = i / 10, p = local(x, 0, z).add(new Vector3(e.x, 0, e.z)), terrain = heightAt(p.x, p.z), floor = lm.platformAt(p.x, p.z);
    assert.ok(!coll.push(p, .4, Math.max(terrain, floor) + .5), `the way is blocked at ${x}, ${z}`);
    if (z < -3.2 || z > 3.2) continue;
    assert.ok(floor >= terrain && floor - terrain < .17);
    assert.ok(Math.abs(floor - e.y - (1.5 - ray(local(x, 1.5, z), -1, 0))) < .16, `the feet leave the drawn floor at ${x}, ${z}`);
    assert.ok(ray(local(x, 1.5, z), 1, 0) > 1.2, 'headroom');
  }
}
for (const side of [-1, 1]) for (const x of [2.8, 4.5, 6]) {
  const d = ray(local(side * x, 1.5, 7), 0, -1); assert.ok(d > 3 && d < 7.6, `the side door stands at ${7 - d}`);
  const p = local(side * x, 0, .2).add(new Vector3(e.x, e.y + .5, e.z)); assert.ok(coll.push(p, .35, p.y), 'a closed door is solid');
}
for (const x of o.colX) for (const z of o.colZ) {
  const p = local(x + .25, .5, z).add(new Vector3(e.x, e.y, e.z)); assert.ok(coll.push(p, .35, p.y), 'solid column');
}
const ridge = 14 - ray(local(0, 14, 0), -1, 0); assert.ok(ridge > 11.5 && ridge < 13, `ridge at ${ridge} m`);
// Once the survey stands, its own paving carries the walker.
const slots = e.khs;
e.khs = [{ obj: {} }]; assert.equal(lm.platformAt(e.x, e.z), -Infinity);
e.khs = slots; assert.ok(Math.abs(lm.platformAt(e.x, e.z) - e.y - .1) < .003);
lm.dispose();
console.log('[PASS] Deoksugung gate, light copy of the survey, open middle, closed sides, walking height');
