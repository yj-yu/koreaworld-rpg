// The renderer may publish a tile after the simulation has already packed a
// forest. Compare both passes to a forced fresh scan before any GPU upload.
import assert from 'node:assert/strict';
import { Group, Matrix4, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera } from 'three';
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
assert.equal(checks,0,'swapping a tile must not retest the neighbouring forest');
const n = test.far.im.count;
pass(f=>detachTrees(f.tile));
assert.equal(checks,0,'eviction must not invalidate the remaining forest');
assert.equal(test.far.im.count,n-1);
pass(f=>attachTrees(f.tile));
assert.equal(test.far.im.count,n);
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
  if (p === f.far) {
    assert.equal(p.active.size,0);
    assert.equal(p.order.length,0);
    assert.equal(p.arrivals.length,0);
  }
  p.im.dispose();
}

// The camera can still see the edge of a crown when all the trunks are
// outside the picture. Only skip the patch after its last crown is gone.
{
  const cam = new OrthographicCamera(-50, 38, 80, -80, .1, 800);
  const im = treeInstances(undefined, material, 8);
  im.treeSlot = 'farC';
  const p = { im, hs: new Set() }, pack = treePacker([p]), a = new Float32Array(8 * 16);
  for (let i = 0; i < 8; i++)
    new Matrix4().makeScale(10, 10, 10).setPosition(41 + i % 4 * 125, 0, i < 4 ? -150 : -275).toArray(a, i * 16);
  const h = { p, a, on: false };
  prepareStands(h);
  attachTrees(h);
  let tests = 0;
  for (const c of h.cells) {
    const bounds = c.bounds;
    Object.defineProperty(c, 'bounds', { get() { tests++; return bounds; } });
  }
  for (const x of [0, -2, 0]) {
    cam.position.x = x;
    cam.updateMatrixWorld();
    tests = 0;
    pack(cam, false);
    assert.equal(im.count, x === 0 ? 2 : 0);
    if (x === -2) assert.equal(tests, 0);
  }
  im.dispose();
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

// A rail deck can arrive after a shared tree patch has already been
// partitioned. Keep every trunk, crown and distant stand on the same rows,
// even if the eye stays still. Also cover an upload waiting to be shown.
for (const pending of [false, true]) {
  const { railReserve } = await import('../public/metro/rail-reserve.js');
  const rail = railReserve(), lod = { pine: true };
  const eye = { x: 0, y: 0, z: 0 };
  const cam = new OrthographicCamera(-260, 260, 100, -100, .1, 1200);
  cam.position.set(0, 8, 48);
  cam.updateMatrixWorld();
  const source = new Float32Array(5 * 16);
  [26, 0, -32, -235, -282].forEach((z, i) =>
    new Matrix4().makeScale(8, 8, 8).setPosition(0, 0, z).toArray(source, 16 * i));
  const original = source.slice();
  const pools = ['pineC', 'pineT', 'farC'].map(slot => {
    const im = treeInstances(undefined, material, 16);
    im.treeSlot = slot;
    return { im, hs: new Set() };
  });
  const handles = pools.map(p => ({ p, a: source, lod, b: [0, 0, -130, 200], on: false }));
  const tile = { waiting: pending, group: { userData: { shell: [{ q: [] }, ...handles] } } };
  const pack = treePacker(pools);
  function check(close, far) {
    pack(cam, true, eye);
    for (const { im, near } of pools) {
      const a = im.instanceMatrix.array.subarray(0, im.count * 16);
      assert.ok(a.every(Number.isFinite), im.treeSlot);
      const roots = Array.from({ length: im.count }, (_, i) => a[16 * i + 14]);
      assert.deepEqual(roots.sort((a, b) => a - b), im.treeSlot === 'farC' ? far : close);
      if (im.treeSlot !== 'farC') assert.equal(near, close.length);
    }
  }
  function track(z) {
    const points = [-70, 70].map(x => ({ x, z: z - 2, farX: x, farZ: z + 2, y: 2, kind: 1 }));
    rail.add({ points }, z);
    rail.refresh(pools, [tile]);
  }
  handles.forEach(prepareStands);
  if (!pending) {
    handles.forEach(attachTrees);
    check([-32, 0, 26], [-282, -235]);
  }
  track(0);
  if (pending) {
    tile.waiting = false;
    handles.forEach(attachTrees);
  }
  check([-32, 26], [-282, -235]);
  assert.ok(handles.every(h => h.a === handles[0].a));
  const trimmed = handles[0].a;
  rail.refresh(pools, [tile]);
  assert.ok(handles.every(h => h.a === trimmed), 'a station update with no change reuses the rows');
  track(-235);
  check([-32, 26], [-282]);
  cam.rotation.y = .004;
  cam.updateMatrixWorld();
  track(-282);
  check([-32, 26], []);
  track(26);
  check([-32], []);
  track(-32);
  check([], []);
  assert.deepEqual(source, original, 'the original matrices may still belong to another mesh');
  for (const { im } of pools) im.dispose();
}

// A signal edit rebuilds distant street trees from their saved positions,
// including rows that were inside the player's near ring at the last draw.
{
  const { railReserve } = await import('../public/metro/rail-reserve.js');
  const rail = railReserve();
  const rows = [45, 0, -24, 4, -16].map(z => ({ x: 430, y: 0, z, h: 8 }));
  const untouched = rows.slice(2, 3);
  const streets = new Map([[1, { list: rows }], [2, { list: untouched }]]);
  const xOf = t => t.x;
  const line = z => ({ points: [400, 460].map(x => ({ x, z, farX: x, farZ: z, y: 1, kind: 1 })) });
  rail.add(line(0), 'outbound');
  rail.refresh([], [], streets, xOf);
  assert.deepEqual(streets.get(1).list, [rows[0], rows[2], rows[4]]);
  assert.equal(streets.get(2).list, untouched);
  const kept = streets.get(1).list;
  rail.refresh([], [], streets, xOf);
  assert.equal(streets.get(1).list, kept);
  rail.add(line(-24), 'return');
  rail.refresh([], [], streets, xOf);
  assert.deepEqual(streets.get(1).list, [rows[0]]);
  assert.deepEqual(streets.get(2).list, []);
  assert.equal(rows.length, 5);
  assert.deepEqual(rail.trimStreet(rows, xOf), streets.get(1).list);

  // At the edge of the clearance, the species marker can put the
  // rendered trunk on the other side of the line from the survey point.
  const { markCherry } = await import('../src/tree-wind.js');
  const edge = railReserve();
  edge.add({ points: [-30, 30].map(z => ({ x: 0, z, farX: 0, farZ: z, y: 1, kind: 1 })) }, 'edge');
  const t = { x: 9.245, y: 0, z: 0, h: 8 };
  assert.equal(edge.tree(t.x, t.z, t.y, t.h), false);
  const marked = v => markCherry(v.x, false);
  const a = new Float32Array(16);
  new Matrix4().makeScale(8, 8, 8).setPosition(marked(t), 0, 0).toArray(a);
  assert.equal(edge.trim(a).length, 0);
  assert.deepEqual(edge.trimStreet([t], marked), []);
}
material.dispose();

// Leaving a boulevard at speed must also retire the rows outside the
// player's local ring, even if there is no time to start another planting job.
{
  const { THREE, S, manifest, overviewBuf, createZeroHitch, fakeRender } = await import('../scripts/stream-test-world.mjs');
  const { railReserve } = await import('../public/metro/rail-reserve.js');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 2000);
  const key = '-3,7', chunks = { ...manifest.chunks };
  // Use one of the nine initial neighbours, preserving Seoul's outer boundary.
  for (const [k, { tx, tz }] of Object.entries(chunks))
    if (k !== key && Math.abs(tx + 2) <= 1 && Math.abs(tz - 7) <= 1) delete chunks[k];
  const stream = S.createChunkStreamer(scene, { ...manifest, chunks }, overviewBuf, null, createZeroHitch({ scene, camera }));
  stream.setQuality('low');
  const pos = new THREE.Vector3(-707, 50, 3656), speed = new THREE.Vector3();
  const rail = railReserve(), { refresh } = rail;
  let streets, tiles;
  rail.refresh = (p, t, b, x) => { streets = b; tiles = t; refresh(p, t, b, x); };
  stream.reserveRail(rail);
  // The same tile reaches into the player's local ring. Ask for a stem
  // on either side of the ring so both placement paths see this upload.
  const near = { x: -1037, y: 10, z: 3700, h: 8, k: 0, rot: 0 };
  stream.setTreePlacer(({ cx, cz, R }) => R === 360 ? [near]
    : cx === -1250 && cz === 3750 ? [{ ...near, x: cx, z: cz }] : []);
  const clock = performance.now;
  // Hold periodic streaming until the forced flight step below.
  performance.now = () => 1;
  try {
    await stream.ensureInitial(pos.x, pos.z);
    assert.ok(tiles.get(key).waiting);
    for (let i = 0; i < 6; i++) stream.update(pos, speed, false, camera);
    assert.ok(stream.roadsOfChunk(-3, 7).length, 'road queries already work');
    assert.equal(streets.size, 0, 'no distant trees before the road is visible');
    assert.equal(stream.boulevardTrees.length, 0, 'no local trees before the road is visible');
    for (let i = 0; i < 12; i++) {
      fakeRender(scene, stream.root, camera);
      stream.update(pos, speed, false, camera);
    }
    assert.equal(streets.size, 1);
    assert.ok(streets.get(key)?.e === tiles.get(key));
    assert.deepEqual(stream.boulevardTrees, [near], 'the upload wakes local planting at a stationary camera');
    const street = streets.get(key), [first] = street.hs;
    assert.ok(first.p.hs.has(first));

    // Move the ring over the distant stem. A signal can change between
    // placement slices. The displayed ring still owns both sides.
    const distant = street.list[0];
    let time = 1;
    performance.now = () => time;
    stream.setTreePlacer({ *steps({ cx }) {
      time += 4;
      yield;
      return cx < -900 ? [near, distant] : [near];
    } });
    const step = () => stream.update(pos, speed, false, camera);
    pos.x = -960;
    step();
    stream.setTreeSignals([{ x: 0, z: 1 }]);
    assert.deepEqual(stream.boulevardTrees, [near]);
    assert.equal(street.hs.length, 1, 'the far stem disappeared while local placement was pending');
    assert.ok(street.hs[0] === first, 'a signal need not repack the far rows');
    step();
    assert.deepEqual(stream.boulevardTrees, [near, distant]);
    assert.equal(street.hs.length, 0);
    assert.equal(first.p.hs.has(first), false);
    pos.x = -707;
    step();
    stream.setTreeSignals([]);
    assert.equal(street.hs.length, 0, 'the stem must not be in both draws');
    step();
    assert.deepEqual(stream.boulevardTrees, [near]);
    const [h] = street.hs;
    assert.ok(h.p.hs.has(h));

    // Seongbukcheon's light trees use a far pool even in the local ring.
    // Moving closer keeps one stem and adds the five boughs only once.
    const { more } = await import('../public/props-ext/stream-trees.js');
    const spots = [[near.x, near.z, 0]];
    stream.setTreePlacer(() => []);
    stream.setMoreTrees((args, list) => more(spots, args, list));
    const lite = () => [...h.p.hs].filter(v => v.a[14] === near.z);
    step();
    assert.equal(stream.boulevardTrees.length, 1);
    assert.equal(lite().length, 1);
    assert.equal(lite()[0].a.length, 16);
    pos.x = -960;
    step();
    assert.equal(lite().length, 1);
    assert.equal(lite()[0].a.length, 16 * 6);
    stream.setTreeSignals([{ x: 0, z: 3 }]);
    assert.equal(lite().length, 1);
    assert.equal(lite()[0].a.length, 16 * 6);
    stream.setMoreTrees(null);
    step();
    assert.equal(lite().length, 0);
    assert.equal(stream.boulevardTrees.length, 0);
    pos.x = -707;
    step();
    assert.equal(street.hs.length, 1);
    assert.ok(h.p.hs.has(street.hs[0]), 'the distant row is live before flight');

    speed.x = 240;
    pos.y = 250;
    stream.update(pos, speed, false, camera);
    pos.x += 7500;
    stream.update(pos, speed, true, camera);
    assert.equal(tiles.size, 0);
    assert.equal(streets.size, 0, 'evicted rows must not wait for the flight to stop');
    assert.equal(h.p.hs.size, 0, 'no detached tree can remain in the far pool');
  } finally { performance.now = clock; }
}

// The last preparation step can finish just after its deadline. Between
// that step and commit, neither a simulation tick nor a late rail survey
// should mistake the waiting trees for a displayed patch.
for (const uploaded of [false, true]) {
  const { THREE, S, manifest, overviewBuf, createZeroHitch, fakeRender, tick } = await import('../scripts/stream-test-world.mjs');
  const { railReserve } = await import('../public/metro/rail-reserve.js');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, .1, 2300);
  const key = '-3,7', chunks = { ...manifest.chunks };
  for (const [k, { tx, tz }] of Object.entries(chunks))
    if (k !== key && Math.abs(tx + 3) <= 9 && Math.abs(tz - 7) <= 9) delete chunks[k];
  const stream = S.createChunkStreamer(scene, { ...manifest, chunks }, overviewBuf, null, createZeroHitch({ scene, camera }));
  stream.setQuality('low');
  const pos = new THREE.Vector3(-1250, 40, 3750);
  camera.position.set(pos.x, 460, pos.z + .02);
  camera.lookAt(pos);
  camera.updateMatrixWorld(true);
  const rail = railReserve(), { refresh, trim } = rail;
  const patches = [], clock = performance.now;
  let tiles, pools, time = 3000;
  rail.refresh = (...args) => { [pools, tiles] = args; refresh(...args); };
  rail.trim = a => {
    if (a.length) { time += 20; patches.push(a); }
    return trim(a);
  };
  stream.reserveRail(rail);
  const stems = a => {
    const rows = [];
    for (let i = 0; i < a.length; i += 16) rows.push([a[i + 12], a[i + 14]]);
    return rows;
  };
  const drawn = () => [...pools.values()].flatMap(({ im }) =>
    im.visible && !im.treeSlot.endsWith('T') ? stems(im.instanceMatrix.array.subarray(0, im.count * 16)) : []).sort();
  const frame = () => fakeRender(scene, stream.root, camera);
  try {
    performance.now = () => time;
    stream.update(pos, null, true, camera);
    for (let i = 0; i < 1300 && !patches.length; i++) {
      await tick();
      stream.flushCommits(1.8);
    }
    assert.ok(patches.length && !tiles.has(key), 'last slice is waiting for the next commit');
    assert.ok([...pools.values()].every(p => !p.hs.size), 'unfinished tile joined a visible batch');
    if (uploaded) {
      const [x, y, z] = patches[0].subarray(12, 15);
      rail.add({ points: [z - 10, z + 10].map(z => ({ x, z, farX: x, farZ: z, y, kind: 1 })) }, 'late');
      stream.reserveRail(rail);
      assert.ok(trim(patches[0]).length < patches[0].length);
      for (let i = 0; i < 12; i++) frame();
    }
    const expected = patches.flatMap(a => stems(trim(a))).sort();
    assert.ok(expected.length);
    stream.update(pos, null, false, camera);
    frame();
    const tile = tiles.get(key);
    assert.equal(!tile.waiting, uploaded);
    if (!uploaded) assert.deepEqual(drawn(), [], 'trees appeared before their street');
    for (let i = 0; i < 12 && tile.waiting; i++) frame();
    assert.ok(!tile.waiting);
    assert.deepEqual(drawn(), expected, 'draw each remaining tree once on the first visible frame');

    // A park planting uses the same assembler but has no tile reveal.
    const matrix = new Matrix4().makeScale(8, 8, 8).setPosition(pos.x, 15, pos.z);
    const free = stream.addTrees('zelk', new Float32Array(matrix.elements), [pos.x, 19, pos.z, 12]);
    frame();
    assert.deepEqual(drawn(), [...expected, [pos.x, pos.z]].sort());
    free();
    frame();
    assert.deepEqual(drawn(), expected, 'a detached grove left a tree in the next frame');
  } finally { performance.now = clock; }
}
// A distant-only patch may arrive after the tick, before the draw that
// consumes the near buffers. Preserve both the pending upload and its
// shadow prefix. A short move within one LOD cell still changes shade.
{
  const cam = new OrthographicCamera(-240, 240, 60, -60, .1, 800);
  cam.updateMatrixWorld();
  const pools = ['pineC', 'farC', 'pineT'].map(slot => {
    const im = treeInstances(undefined, material, 12);
    im.treeSlot = slot;
    return { im, hs: new Set() };
  });
  const pack = treePacker(pools), [crown, far, trunk] = pools;
  const place = (z, xs) => {
    const a = new Float32Array(xs.length * 16), lod = { pine: true };
    xs.forEach((x, i) => new Matrix4().makeScale(6, 6, 6).setPosition(x, 0, z).toArray(a, i * 16));
    const handles = pools.map(p => ({ p, a, lod, b: [47, 0, z, 62], on: false }));
    handles.forEach(attachTrees);
    return handles;
  };
  const buffers = () => [crown, trunk].map(({ im }) => {
    const m = im.instanceMatrix;
    return [im.count, m.version, m.updateRanges.map(r => [r.start, r.count]), ...m.array.subarray(0, im.count * 16)];
  });
  place(-20, [0, 94]);
  pack(cam, true);
  assert.equal(crown.near, 1);
  const before = buffers(), distant = place(-390, [0, 20]);
  pack(cam, true);
  assert.equal(far.im.count, 2);
  assert.deepEqual(buffers(), before, 'empty full-detail handles rewrote the local trees');
  pack(cam, true, { x: 4, y: 0, z: 0 });
  const third = place(-510, [40]);
  pack(cam, true, { x: 4, y: 0, z: 0 });
  assert.equal(crown.near, 2);
  assert.equal(trunk.near, 2);
  pack(cam, false);
  const low = buffers();
  distant.forEach(detachTrees);
  pack(cam, false);
  assert.equal(far.im.count, 1);
  assert.deepEqual(buffers(), low, 'retiring a distant range uploaded the near buffer');
  cam.position.set(40, 0, -486);
  cam.updateMatrixWorld();
  pack(cam, true);
  assert.equal(crown.im.count, 1);
  assert.equal(crown.near, 1);
  assert.equal(trunk.im.instanceMatrix.array[14], -510);
  assert.equal(far.im.count, 0);
  third.forEach(detachTrees);
  pack(cam, true);
  for (const { im } of pools) {
    assert.equal(im.count, 0);
    im.dispose();
  }
}

// Looking from a different spot does not always change the near
// stands. Preserve a pending upload, then leave the clean buffers alone.
{
  const cam = new OrthographicCamera(-360, 360, 80, -80, .1, 1200);
  cam.updateMatrixWorld();
  for (const slots of [['pineC', 'farC', 'pineT'], ['farC', 'pineT', 'pineC']]) {
    const pools = slots.map(treeSlot => {
      const im = treeInstances(undefined, material, 16);
      im.treeSlot = treeSlot;
      return { im, hs: new Set() };
    });
    const lod = { pine: true }, a = new Float32Array(32);
    new Matrix4().setPosition(0, 0, -25).toArray(a, 0);
    new Matrix4().setPosition(0, 0, -163).toArray(a, 16);
    for (const p of pools) attachTrees({ p, a, lod, b: [0, 0, -90, 99], on: false });
    const pack = treePacker(pools);
    const pair = pools.filter(p => p.im.treeSlot !== 'farC');
    const capture = () => pair.map(({ im }) => {
      const m = im.instanceMatrix;
      return [im.count, m.version, m.array[14], ...m.updateRanges.map(r => [r.start, r.count])];
    });
    const view = (x, z) => pack(cam, false, { x, y: 0, z });
    view(0, 0);
    const pending = capture();
    assert.ok(pending.every(([n,,z]) => n === 1 && z === -25));
    view(13, 0);
    assert.deepEqual(capture(), pending, 'same visible trunks and crowns before first upload');
    for (const p of pair) p.im.instanceMatrix.clearUpdateRanges();
    const clean = capture();
    view(26, 0);
    assert.deepEqual(capture(), clean, 'unchanged stands do not send matrices again');
    view(0, -188);
    assert.ok(capture().every(([n, v, z, range]) => n === 1 && z === -163 && v > clean[0][1] && range[1] === 16),
      'same number of stems, different stands');
    for (const { im } of pools) im.dispose();
  }
}

// At the edge of the screen an arriving tree can use the slot another
// just left. A distant tree that stays visible should keep its slot.
{
  const im = treeInstances(undefined, material, 8);
  im.treeSlot = 'farC';
  const p = { im, hs: new Set() }, pack = treePacker([p]);
  const view = new OrthographicCamera(-80, 80, 80, -80, .1, 800);
  view.updateMatrixWorld();
  const gpu = new Float32Array(8 * 16), m = im.instanceMatrix, rows = new Map();
  function show(ids, upload = true) {
    for (const [id, h] of rows) if (!ids.includes(id)) {
      detachTrees(h);
      rows.delete(id);
    }
    for (const id of ids) if (!rows.has(id)) {
      const a = Float32Array.from(new Matrix4().setPosition(id, 0, -200).elements);
      const h = { p, a, on: false };
      rows.set(id, h);
      attachTrees(h);
    }
    pack(view, false);
    assert.equal(im.count, ids.length);
    if (!upload) return;
    for (const { start, count } of m.updateRanges) gpu.set(m.array.subarray(start, start + count), start);
    assert.deepEqual(gpu.subarray(0, im.count * 16), m.array.subarray(0, im.count * 16));
    assert.deepEqual(ids.map((_, i) => gpu[16 * i + 12]).sort((a, b) => a - b), ids);
    m.clearUpdateRanges();
  }
  show([1, 2, 3, 4]);
  show([2, 3, 4, 5], false);
  assert.deepEqual(m.updateRanges.map(r => [r.start, r.count]), [[0, 16]], 'only the arriving row');
  assert.equal(m.array[3 * 16 + 12], 4);
  // Publish another change before drawing, then shrink and grow
  // with a mix of departures from the middle and the old tail.
  show([2, 4, 5, 6]);
  show([1, 2, 3, 4, 6, 7, 8]);
  show([1, 4, 5, 7]);
  show([1, 4, 5, 7], false);
  show([1, 7]);
  show([], false);
  show([6, 8]);
  im.dispose();
}

console.log('Tree stand replay and proxy transitions passed');
