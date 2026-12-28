// The renderer may publish a tile after the simulation has already packed a
// forest. Compare both passes to a forced fresh scan before any GPU upload.
import assert from 'node:assert/strict';
import { Group, Matrix4, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera } from 'three';
import { attachTrees, createTilePresentation, detachTrees, waitingTrees } from '../src/tile-presentation.js';
import { railReserve } from '../public/metro/rail-reserve.js';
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
let sweeps = 0;
test.far.active[Symbol.iterator] = function () {
  sweeps++;
  return Set.prototype.values.call(this);
};
pass(f=>attachTrees(f.tile));
assert.equal(checks,0,'new tile must not retest unchanged forest bounds');
assert.equal(sweeps,0,'appending a tile should not sweep already packed trees');
delete test.far.active[Symbol.iterator];
pass(f=>{ f.group.visible=false; });
assert.equal(test.far.im.count,1);
pass(f=>{
  detachTrees(f.tile);
  f.tile = { p:f.far, a:Float32Array.from(new Matrix4().setPosition(44,1,-210).elements), on:false };
  attachTrees(f.tile);
});
assert.equal(test.far.im.count,1);
assert.equal(test.far.im.instanceMatrix.array[12],44,'a same-size replacement must evict the old tree');
pass(f=>{ f.group.visible=true; });
assert.ok(checks>0,'revealed proxy needs a fresh test');
pass(f=>{ detachTrees(f.tile); attachTrees(f.tile); });
assert.equal(checks,0,'restaging one patch must not retest unrelated forest bounds');
pass(f=>detachTrees(f.tile));
assert.equal(checks,0,'departing patch must not retest the forest behind it');
pass(f=>attachTrees(f.tile));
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

// Railway clearance can arrive after the near and distant pools agreed
// on their indices, even while the patch waits offscreen for an upload.
for (const staged of [false, true]) {
  const cam = new OrthographicCamera(-100,100,60,-60,.1,500);
  cam.updateMatrixWorld();
  const reserve = railReserve(), group = new Group(), tile = { group, tx:0, tz:-1 };
  const pools = ['farC','pineC','pineT'].map(slot => {
    const im = treeInstances(undefined,material,16);
    im.treeSlot = slot;
    return { im, hs:new Set() };
  });
  const trees = [-21,-40,-166,-254,-70], a = new Float32Array(16*trees.length), lod = { pine:true };
  trees.forEach((z,i) => new Matrix4().makeScale(9,9,9).setPosition(0,0,z).toArray(a,i*16));
  const handles = pools.map(p => ({ p, a, lod, b:[0,0,-128,160], on:false }));
  handles.forEach(attachTrees);
  const fill = treePacker(pools);
  function paint() {
    fill(cam,true);
    for (const p of pools) {
      const far = p === pools[0], im = p.im;
      const expected = trees.filter(z => far ? z < -130 : z >= -130).sort((a,b) => a-b);
      const data = im.instanceMatrix.array.subarray(0,16*im.count);
      assert.ok(data.every(Number.isFinite));
      assert.deepEqual(Array.from(data.filter((v,i) => i%16===14)).sort((a,b) => a-b), expected);
      if (!far) assert.equal(p.near, expected.length);
    }
  }
  let show;
  if (staged) {
    group.userData.shell = [{ q:[] }, ...handles];
    const pool = { stage(handles,x,z,size,ready) { show = ready; } };
    const view = createTilePresentation(new Group(),pool,()=>{},()=>{},()=>{});
    view.replace(tile,null,500);
    view.prepare(1,()=>0);
    assert.ok(tile.waiting && lod.cells && pools.every(p => !p.hs.size));
  } else paint();
  for (const z of [-21,-166,-40,-254,-70]) {
    const points = [-15,15].map(x => ({ x, z, farX:x, farZ:z, y:3, kind:2 }));
    reserve.add({points},String(z));
    reserve.refresh(pools,waitingTrees([tile]));
    if (show) { show(); show = null; }
    trees.splice(trees.indexOf(z),1);
    assert.equal(new Set(handles.map(h => h.a)).size,1);
    assert.equal(handles[0].a.length,trees.length*16);
    paint();
  }
  assert.equal(a[14],-21);
  for (const p of pools) p.im.dispose();
}

// Rooftop and street views. Turning must not drop shadows on the pavement
// cast by small planted groups beyond the edge of the picture.
{
  const cam = new PerspectiveCamera(70, 1.69, .1, 1500);
  const im = treeInstances(undefined, material, 16);
  im.treeSlot = 'pineC';
  const p = { im, hs: new Set() }, pack = treePacker([p]);
  function plant(x, z, gap = 2) {
    const a = new Float32Array(48);
    for (let i = 0; i < 3; i++)
      new Matrix4().makeScale(11, 11, 11).setPosition(x, 0, z + (i - 1) * gap).toArray(a, i * 16);
    const h = { p, a, vis: new Group(), b: [x, 6, z, gap + 8], lod: { pine: true }, on: false };
    attachTrees(h);
    return h;
  }
  const rear = plant(0, 22);
  plant(-38, 2); plant(0, -36); plant(45, -12);
  function look(angle, pitch = -80, enabled = true, focus) {
    cam.rotation.set(pitch * Math.PI / 180, angle * Math.PI / 180, 0, 'YXZ');
    cam.updateMatrixWorld();
    pack(cam, enabled, focus);
    return Array.from({ length: p.near }, (_, i) => im.instanceMatrix.array[i * 16 + 14]).sort();
  }
  cam.position.set(0, 32, 0);
  const first = look(0);
  assert.equal(first.length, 12);
  for (const pitch of [-80, -48, -10]) for (let i = 0; i < 360; i += 2)
    assert.deepEqual(look(i, pitch), first);
  cam.position.y = 2;
  look(0, 0, false);
  assert.equal(p.near, 0);
  assert.ok(im.count < 12, 'low quality keeps full view culling');
  rear.vis.visible = false;
  assert.equal(look(0, 0).length, 9);
  rear.vis.visible = true;
  assert.equal(look(0, 0).length, 12);
  detachTrees(rear);
  assert.equal(look(0, 0).length, 9);
  plant(0, 96, 10);
  assert.equal(look(0, 0).length, 11);
  assert.equal(im.count, 11, 'no distant third row behind the camera');
  // The road stays at the same distance from the player when the camera
  // circles them. Only the tree at 106 m is outside the 96 m shadow disk.
  const focus = { x: 0, y: 2, z: 0 }, boundary = look(0, 0, true, focus);
  for (const r of [3, 7.25, 15]) for (let i = 0; i < 360; i += 5) {
    const a = i * Math.PI / 180;
    cam.position.set(r * Math.sin(a), 4, r * Math.cos(a));
    assert.deepEqual(look(i, -10, true, focus), boundary, 'fixed player at the shadow boundary');
  }
  focus.z = -20;
  assert.equal(look(0, -10, true, focus).length, 9, 'travelling moves the shadow disk');
  cam.position.set(0, 2, 0);
  look(0, 0);
  // A full buffer belongs to visible trees, whatever order the tiles arrived in.
  const tiny = treeInstances(undefined, material, 3), small = { im: tiny, hs: new Set() };
  tiny.treeSlot = 'pineC';
  const h = [...p.hs];
  for (const row of [h.at(-1), h[1]]) attachTrees({ ...row, p: small, on: false });
  treePacker([small])(cam, true);
  assert.equal(tiny.count, 3);
  for (let i = 14; i < 48; i += 16) assert.ok(tiny.instanceMatrix.array[i] < 0);
  tiny.dispose();
  im.dispose();
}
material.dispose();
console.log('Tree stand replay and proxy transitions passed');
