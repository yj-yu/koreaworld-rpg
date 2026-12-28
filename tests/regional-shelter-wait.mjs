import assert from 'node:assert/strict';
import * as THREE from 'three';
import { make } from '../public/props/rural-stops.js';
import { mergeParts, warm } from '../src/street-props.js';
import { createShelterWait, WAIT_MAX, WAIT_SH } from '../public/npc/regional-crowd.js';
import { underBusRoof } from '../public/npc/npc-places.js';

const scene = new THREE.Scene(), data = scene.userData;
const layer = make({ THREE, mergeParts, warm }).create({ scene, isLowSpec: () => true, heightAt: () => 0 });
const village = { x: 55000, z: 180000, tx: .6, tz: .8, v: 1 };
const pole = { ...village, x: village.x + 50, v: 0, k: 2 };
const player = { px: village.x, pz: village.z, unseen: () => true, ok: () => true };
function layout(rows) {
  data.xs = rows;
  data.xsV = (data.xsV || 0) + 1;
  layer.update(.016, village);
  return data.waitingStops;
}
data.xsK = [pole];
data.xsE = [{ ...pole, z: village.z + 50 }];
const stops = layout([village, { ...village, z: village.z + 300 }]);
assert.equal(layer.stops.length, 3, 'estimated pole drawn, distant village outside low setting');
assert.deepEqual(stops.map(s => s.k), [1, 2]);
const wait = createShelterWait(null, { sido: () => '경남' });
const crowd = Array.from({ length: 12 }, (_, i) => ({
  x: village.x + i, z: village.z, y: 0, hs0: i, wt: 0, ab: 0,
}));
for (let t = 0; t < 200; t++) wait.frame(.1, t / 10, 8, stops, [], crowd, player);
assert.equal(wait.stats.shelters, 2);
assert.ok(wait.stats.joined > 0 && wait.stats.maxWait <= WAIT_MAX);
const a = crowd.find(p => p.st?.qk?.roof === 1);
assert.ok(a);
a.x = a.st.x;
a.z = a.st.z;
assert.equal(underBusRoof(a), true);
const q = a.st.qk;
function under(u, v, roof = 1) {
  const x = q.x + q.ux * u + q.nx * v, z = q.z + q.uz * u + q.nz * v;
  return underBusRoof({ ...a, x, z, st: { qk: { ...q, roof } } });
}
assert.equal(under(1.9, 1.05), true);
assert.equal(under(2, 0), false);
assert.equal(under(0, -1.2), false);
assert.equal(under(0, 0, 2), false, 'pole has no roof');
assert.equal(under(0, -.3, 3), true);
assert.equal(under(0, -.6, 3), false);
assert.equal(under(3.7, 0, 0), true);
assert.equal(underBusRoof({ ...a, gaitMode: 1 }), false);
assert.equal(underBusRoof({ ...a, sit: true }), false);
assert.equal(underBusRoof({ ...a, _rd: 11 }), false);
assert.equal(underBusRoof({ x: 0, z: 0 }, [{ x: 0, z: 0, tx: 1, tz: 0 }]), true);
const changed = [{ ...stops[0], k: 2 }];
wait.frame(1.1, 21, 8, changed, [], crowd, player);
assert.equal(a.st.qk, q);
assert.equal(underBusRoof(a), false, 'late pole replaces roof without discarding the queue');
wait.frame(1.1, 22, 8, [], [], [], player);
assert.equal(wait.spots.length, 0);
assert.ok(crowd.every(p => !p._rd));
data.xsK = [];
const many = layout(Array.from({ length: 250 }, (_, i) => ({ ...village, x: village.x + i })));
assert.equal(many.length, layer.stops.length);
assert.ok(many.length < 250, 'no invisible queues after the instance limit');
wait.frame(1.1, 23, 8, many, [], [], player);
assert.equal(wait.stats.shelters, WAIT_SH);
layer.dispose();
assert.deepEqual(data.waitingStops, []);
console.log('[PASS] rural shelter queues, rain cover, retirement and capacity');
