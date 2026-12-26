// The renderer may publish a tile after the simulation has already packed a
// forest. Compare both passes to a forced fresh scan before any GPU upload.
import assert from 'node:assert/strict';
import { Group, Matrix4, MeshBasicMaterial, OrthographicCamera } from 'three';
import { attachTrees, detachTrees } from '../src/tile-presentation.js';
import { prepareStands, treeInstances, treePacker } from '../src/tree-shadows.js';

const camera = new OrthographicCamera(-360,360,80,-80,.1,1200);
const material = new MeshBasicMaterial();
let phone = false, reach = 1, shadows = true;
function forest() {
  const pools = ['pineC','farC','pineT'].map(slot => {
    const im = treeInstances(undefined,material,64);
    im.treeSlot = slot;
    return { im, hs:new Set() };
  });
  const far = pools[1], group = new Group(), lod = { pine:true };
  const a = new Float32Array(16*16);
  for (let i=0;i<16;i++)
    new Matrix4().makeScale(9,9,9).setPosition(i,0,i<12 ? -48 : -300).toArray(a,i*16);
  for (const p of pools) {
    const h = { p, a, lod, vis:group, b:[0,0,-170,170], on:false };
    prepareStands(h);
    attachTrees(h);
    if (p!==far) p.im.treeFalls = new Map([['0,-48',{current:new Matrix4().makeRotationZ(.6).setPosition(0,0,-48)}]]);
  }
  const tile = { p:far, a:Float32Array.from(new Matrix4().setPosition(40,1,-210).elements), on:false };
  const fill = treePacker(pools,()=>reach,()=>phone);
  return { pools, far, group, tile, lod, fill };
}
const test = forest(), fresh = forest();
let checks = 0;
for (const c of test.lod.cells) {
  const box = c.bounds;
  Object.defineProperty(c,'bounds',{get(){ ++checks; return box; }});
}
function pass(change) {
  if (change) for (const f of [test,fresh]) change(f);
  fresh.far.d = 1;
  camera.updateMatrixWorld();
  checks = 0;
  for (const f of [test,fresh]) f.fill(camera,shadows);
  for (const [i,p] of test.pools.entries()) {
    const q = fresh.pools[i], m = p.im.instanceMatrix, n = q.im.instanceMatrix;
    const state = k => [k.im.count,k.near,k.im.castShadow,k.im.visible,k.im.instanceMatrix.version,
      [...k.hs].map(h=>h.on),k.order?.map(r=>[r.i,r.slot])];
    assert.deepEqual(state(p),state(q));
    assert.deepEqual(m.array,n.array);
    assert.deepEqual(m.updateRanges,n.updateRanges);
  }
}
pass();
assert.ok(test.far.im.count && test.pools[0].im.count);
assert.notEqual(test.pools[0].im.instanceMatrix.array[1],0,'fallen tree pose');
pass(f=>attachTrees(f.tile));
assert.equal(checks,0,'new tile must not retest unchanged forest bounds');
pass(f=>{ f.group.visible=false; });
assert.equal(test.far.im.count,1);
pass(f=>{ f.group.visible=true; });
assert.ok(checks>0,'revealed proxy needs a fresh test');
pass(f=>{ detachTrees(f.tile); attachTrees(f.tile); });
pass(f=>{ f.group.visible=false; });
pass(f=>{ for (const p of f.pools) for (const h of p.hs) h.vis=null; });
assert.ok(checks>0,'cleared proxy restores previously hidden stands');
phone=true; pass();
reach=.5; pass();
shadows=false; pass();
camera.right=10; camera.updateProjectionMatrix(); pass();
camera.rotation.y=Math.PI; pass();
camera.position.set(1240,390,-900); pass();
camera.position.set(0,0,0); camera.rotation.y=0; phone=false; shadows=true; reach=1; pass();
pass(f=>{ for (const p of f.pools) for (const h of p.hs) detachTrees(h); });
for (const f of [test,fresh]) for (const p of f.pools) {
  assert.equal(p.im.count,0);
  assert.equal(p.im.instanceMatrix.updateRanges.length,0);
  p.im.dispose();
}
material.dispose();
console.log('Tree stand replay and proxy transitions passed');
