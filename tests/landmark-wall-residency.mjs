// Reuse one packed neighbourhood on a round trip. Cover the case where
// the player only crossed the outline ring and never requested its GLB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';

const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const { origin } = JSON.parse(readFileSync('public/chunks/manifest.json'));
const site = (id, dx) => ({
  id, inline:true, glb:true, near:600, r:60, h:6, lat:36.7, lon:127.5 + dx/origin.kx, collF:1
});
pack.meta = [
  ...[1000,1200,1400].map((dx,i) => ({ ...site('block'+i,dx), collG:'block' })),
  { ...site('porch',0), viewColl:[0], viewWalls:[[-4,4,0,1,5,6]] }
];
delete pack.trim;
const block = Object.fromEntries(pack.meta.slice(0,3).map(m => [m.id,
  Array.from({length:512}, (_,i) => [i%32,i%32+.5,i>>5,(i>>5)+.5,4])]));
let reads = 0, finish;
const waiting = new Promise(resolve => { finish = resolve; });
globalThis.fetch = async url => {
  if (url === 'data/landmarks-meta.json') return Response.json(pack);
  reads++;
  if (url === 'data/lm-coll/block.json') return Response.json(block);
  assert.equal(url,'data/lm-coll/porch.json');
  await waiting;
  return Response.json([[-4,4,0,1,5]]);
};
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider(), camera = createWalkCamera(coll);
const lm = createLandmarkManager({ scene:new Scene(), origin, coll });
for (const e of lm.entries) e.retryAt = Infinity; // Test collision streaming independently of model loading.
const porch = lm.get('porch'), blocks = lm.entries.slice(0,3);
const other = { x0:0, x1:1, z0:0, z1:1, top:4 };
coll.addExtra([other]);
const move = d => lm.update({ x:porch.x + d, z:porch.z });
const head = new Vector3(porch.x,porch.y + 1.6,porch.z + 3);
function arm() {
  const eye = head.clone(); eye.z -= 7;
  camera(eye, head, 1/30);
  return eye.distanceTo(head);
}
const [canopy] = coll.viewWalls;
let batches = 0;
const remove = coll.removeExtra.bind(coll);
coll.removeExtra = list => { batches++; remove(list); };
move(0);
// A round trip before the first response must not start a second install.
const pending = porch.collP;
move(-6000);
move(0);
assert.equal(porch.collP,pending);
await Promise.all(blocks.map(e => e.collP));
assert.equal(coll.extra.length,1537);
coll.lastRoof = blocks[0].footprints[0];
move(-6000);
assert.equal(batches,1);
assert.equal(coll.lastRoof,null);
assert.deepEqual(coll.extra,[other]);
// The last HTTP response arrives after the player left. No extra update
// should be needed to keep the collider and the camera clear.
const awayWalls = coll.viewWalls;
finish();
await porch.collP;
assert.deepEqual(coll.extra,[other]);
assert.equal(coll.viewWalls,awayWalls);
assert.equal(porch.footprints.length,0);
assert.equal(porch.collF,1);
move(-6000);
assert.equal(porch.footprints.length,0);
assert.deepEqual(coll.viewWalls,[canopy]);

for (let i = 0; i < 3; i++) {
  move(0);
  // Distant work is staggered. The doorway must work on the first frame,
  // even though its entry follows three other buildings in the list.
  assert.equal(porch.collF,3);
  assert.ok(arm() < 2);
  assert.ok(blocks.some(e => e.footprints.length === 0));
  for (let f = 0; f < 5; f++) move(0);
  assert.equal(coll.extra.length,1538);
  assert.equal(new Set(coll.extra).size,1538);
  move(-3599);
  assert.equal(porch.collF,3);
  porch.fitPending = true;
  move(-3601);
  assert.equal(porch.collF,3);
  porch.fitPending = false;
  move(-3601);
  assert.equal(porch.collF,1);
  assert.deepEqual(coll.extra,[other]);
  for (let f = 0; f < 30; f++) arm();
  assert.ok(arm() > 6.99);
  move(-2101);
  assert.equal(porch.footprints.length,0);
  move(-2099);
  assert.equal(porch.footprints.length,1);
  move(-6000);
}
move(0);
lm.dispose();
assert.deepEqual(coll.extra,[other]);
assert.equal(coll.viewWalls,undefined);
assert.equal(reads,2);
console.log('[PASS] live doorway and camera, batched release, late outline, three returns, two source reads');
