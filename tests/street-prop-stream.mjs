// Exercise the shared per-frame budget and actual Three.js upload ranges.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as street from '../src/street-props.js';
import { make as forecourts } from '../public/props/ktx-forecourts.js';

const scene = new THREE.Scene();
const ways = [[{ c: 5, w: 4, pts: [[430, 240], [480, 240]] }], [{ c: 5, w: 4, pts: [[505, 240], [550, 240]] }]];
const streamer = {
  root: { children: [] }, committedCount: 1, hasTerrainAt: () => true,
  roadsOfChunk: (x, z) => z ? [] : ways[x] || [],
  roadWaysAround: (x, z) => streamer.roadsOfChunk(Math.floor(x / 500), Math.floor(z / 500)),
};
const coll = { byChunk: new Map(), quads: b => [b] };
const options = { scene, streamer, coll, heightAt: () => 0, isLowSpec: () => false };
const make = extra => street.createStreetProps({
  ...options, geometry: new THREE.BoxGeometry(), maxCount: 8, col: true,
  radius: [100, 75], move: 5, ...extra,
});
const batch = tx => [0, 1, 2, 3].map(i => ({ x: 450 + tx * 60 + i * 10, y: 2, z: 250, yaw: 0, col: [tx, i / 4, 1] }));
const pos = { x: 495, z: 250 };
async function frame(...layers) {
  for (const a of layers) a.update(.016, pos);
  await Promise.resolve(); // the frame deadline is shared until the next microtask
}
function check(mesh, count, full = count === 8) {
  assert.equal(mesh.count, count);
  for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
    assert.deepEqual(attr.updateRanges, full ? [] : [{ start: 0, count: count * attr.itemSize }]);
  }
}

const original = Object.getOwnPropertyDescriptor(performance, 'now');
let now = 0;
Object.defineProperty(performance, 'now', { configurable: true, value: () => now += .005 });
try {
  let ready = false, waits = 0, starts = 0, writes = 0;
  const a = make({
    *compute({ tx }) {
      if (!tx) {
        starts++;
        while (!ready) { waits++; yield 'wait'; }
      }
      yield; yield; // ordinary computation can continue in the same frame
      return batch(tx);
    },
    onRebuild() { writes++; },
  });
  const b = make({ *compute({ tx }) { yield; return batch(tx); } });
  await frame(a, b);
  check(a.mesh, 4);
  assert.deepEqual(a.items, batch(1), 'the next chunk finishes before the first file arrives');
  for (let i = 0; i < 8; i++) await frame(a, b);
  assert.equal(starts, 1);
  assert.equal(waits, 9);
  assert.equal(writes, 1, 'no new instances while waiting');
  assert.ok(a.busy && !b.busy);
  check(b.mesh, 8);
  ready = true;
  await frame(a, b);
  assert.ok(!a.busy);
  check(a.mesh, 8);
  assert.deepEqual(a.items, [...batch(0), ...batch(1)]);
  // Skip a draw, shrink the range twice, then grow it to capacity.
  pos.x = 400; await frame(a); check(a.mesh, 4);
  pos.x = 375; await frame(a); check(a.mesh, 3);
  pos.x = 495; await frame(a); check(a.mesh, 8);
  for (const [i, p] of a.items.entries()) {
    assert.equal(a.mesh.instanceMatrix.array[16 * i + 12], p.x);
    assert.deepEqual([...a.mesh.instanceColor.array.slice(3 * i, 3 * i + 3)], p.col);
  }
  const version = a.mesh.instanceMatrix.version;
  pos.x = 250; await frame(a);
  assert.equal(a.mesh.count, 0);
  assert.equal(a.mesh.instanceMatrix.version, version);
  a.dispose(); b.dispose();

  // A shop can repartition a mesh on a clock change between two draws.
  // Its own full upload must not inherit a smaller placement range.
  const shops = make({
    *compute({ tx }) { return tx ? [] : batch(0).slice(0, 1); },
    write() {},
    onRebuild() {
      const mesh = shops.mesh;
      mesh.count = 3;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  });
  pos.x = 425;
  for (let i = 0; i < 3; i++) await frame(shops);
  assert.equal(shops.items.length, 1);
  check(shops.mesh, 3, true);
  shops.dispose();

  // A neighbour that arrives farther away than the layer shows does not lay out this tile again. It does once the player is near.
  let laid = 0;
  const far = make({ *compute({ tx }) { if (tx === 1) laid++; return tx === 1 ? batch(1) : []; } });
  pos.x = 520;
  for (let i = 0; i < 6; i++) await frame(far);
  assert.equal(laid, 1);
  ways[2] = [{ c: 5, w: 4, pts: [[1005, 240], [1050, 240]] }];
  streamer.committedCount++;
  for (let i = 0; i < 40; i++) await frame(far);
  assert.equal(laid, 1, 'tile 2 is 480 m away');
  assert.ok(!far.busy && far.items.length, 'the finished layout stays');
  pos.x = 860;
  for (let i = 0; i < 6; i++) await frame(far);
  assert.equal(laid, 2, 'within reach of the new neighbour');
  ways[1] = [{ c: 5, w: 4, pts: [[505, 240], [560, 240]] }];
  pos.x = 520; streamer.committedCount++;
  for (let i = 0; i < 40; i++) await frame(far);
  assert.equal(laid, 3, 'a change of the tile itself counts anywhere');
  far.dispose(); ways.length = 2;

  // An error in the middle of a layout, or of the lists the layers share, is reported as it is and the work starts again.
  // The dead job used to stay in the cache and end without a value on every later frame.
  let broken = true;
  const flaky = make({ *compute({ tx }) { yield 'wait'; if (broken) throw Error('no height here'); return tx === 1 ? batch(1) : []; } });
  pos.x = 560;
  await frame(flaky);
  for (let i = 0; i < 4; i++) {
    await assert.rejects(async () => { for (let n = 0; n < 5; n++) await frame(flaky); }, /no height here/);
    await Promise.resolve();
  }
  broken = false;
  for (let i = 0; i < 30; i++) await frame(flaky);
  assert.ok(!flaky.busy && flaky.items.length === 4, 'the layer comes back after the error');
  flaky.dispose();
  const quads = coll.quads;
  coll.quads = () => { throw Error('no walls yet'); };
  coll.byChunk.set('1,1', [{ x0: 510, z0: 510, x1: 520, z1: 520, pts: [510, 510, 520, 510, 520, 520, 510, 520] }]);
  const first = make({ *compute({ tx }) { return tx === 1 ? batch(1) : []; } }), second = make({ *compute({ tx }) { return tx === 1 ? batch(1) : []; } });
  for (let i = 0; i < 6; i++) for (const l of [first, second]) await assert.rejects(async () => { for (let n = 0; n < 40; n++) await frame(l); }, /no walls yet/);
  coll.quads = quads;
  for (let i = 0; i < 40; i++) await frame(first, second);
  assert.ok(first.items.length === 4 && second.items.length === 4, 'both layers come back');
  first.dispose(); second.dispose(); coll.byChunk.clear();

  // The dynamically loaded station layer must also give back the budget.
  let release;
  const ktxStations = new Promise(resolve => { release = resolve; });
  coll.byChunk.set('0,0', [{ x0: 1, z0: 1, x1: 4, z1: 4, pts: [1,1,4,1,4,4,1,4] }]);
  const station = forecourts({ ...street, THREE }).create({ ...options, ktxStations, manifest: { chunks: {} } });
  pos.x = 250;
  await frame(station);
  const before = now;
  await frame(station);
  assert.ok(station.busy && now - before < .2, 'one pending station cannot use the whole 3 ms slice');
  release([]); await Promise.resolve();
  await frame(station);
  assert.ok(!station.busy);
  station.dispose();
  assert.equal(scene.children.length, 0);
} finally {
  if (original) Object.defineProperty(performance, 'now', original);
  else delete performance.now;
}
console.log('[PASS] Street prop scheduling, skipped draws, shop batches and pending KTX data');
