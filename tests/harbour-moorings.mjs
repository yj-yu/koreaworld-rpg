import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createPortBoats } from '../public/hanriver/port-boats.js';
import { createHarbours, quayClearance } from '../public/harbours/runtime.js';
import { plan, world, inside } from '../public/harbours/quay.js';

const file = readFileSync(new URL('../public/data/port-boats.bin', import.meta.url));
const count = file.readUInt32LE(8);
const fetch0 = globalThis.fetch;
async function fleet(extra = []) {
  const bytes = Buffer.concat([file, Buffer.alloc(extra.length * 10)]);
  bytes.writeUInt32LE(count + extra.length, 8);
  extra.forEach(([x, z], j) => {
    bytes.writeInt32LE(Math.round(x * 10), 12 + (count + j) * 10);
    bytes.writeInt32LE(Math.round(z * 10), 16 + (count + j) * 10);
  });
  globalThis.fetch = async () => new Response(bytes);
  const boats = createPortBoats({ THREE, scene: new THREE.Scene(), assetUrl: x => x });
  await new Promise(setImmediate);
  globalThis.fetch = fetch0;
  assert.equal(boats.count, count + extra.length);
  return boats;
}

// Independent reference for the former full scan, including the sampled channel.
function oldTest(p, way, k) {
  const mid = way.at(way.T * .3), start = way.at(0), path = [];
  for (let t = way.T * .15; t <= way.T; t += 3) path.push(way.at(t));
  return (x, z) => {
    const [a,b] = inside(p, x, z);
    return a > -12 && a < p.back + 6 && Math.abs(b) < k.side ||
      p.pontoon && a > p.pontoon.x0 - 5 && a < p.pontoon.x1 + 3 && b * p.pontoon.e > 0 && Math.abs(b) < 46 ||
      Math.hypot(x - mid.x, z - mid.z) < k.clear || Math.hypot(x - start.x, z - start.z) < 26 ||
      path.some(q => Math.hypot(q.x - x, q.z - z) < k.way);
  };
}

const boats = await fleet();
const service = createHarbours({ THREE, scene: new THREE.Scene(), boats });
const keep = service.ports.map(p => p.i).filter(i => i >= 0);
let baseline = 0, actual = 0;
const probes = [], zones = [];
for (const port of service.ports) {
  const { at, f, yaw, ship, K, l, e } = port;
  const way = l.ways[e];
  const sea = (x,z) => (x-at[0])*Math.cos(yaw) - (z-at[1])*Math.sin(yaw) < (ship ? 45 : 20);
  const p = plan({at, f, yaw, ship, door: K.door}, () => 2, (x,z) => sea(x,z) ? 3 : 0);
  assert.ok(p, port.id);
  const box = quayClearance(p, way), hit = oldTest(p, way, K);
  const old = boats.clear((x,z) => { baseline++; return hit(x,z); }, keep);
  old.forEach(boats.free);
  const found = boats.clear((x,z) => { actual++; return box.hit(x,z); }, keep, box);
  assert.deepEqual(found, old, port.id);
  found.forEach(boats.free);
  const mid = way.at(.3 * way.T), last = way.at(way.T * .15 + 3 * Math.floor(way.T * .85 / 3));
  probes.push(world(p, p.back+5, K.side-1), world(p, -11, 1-K.side), [mid.x + K.clear - 1, mid.z],
    [last.x, last.z + K.way - 1], [box.x0 - 1, box.z0 - 1]);
  if (p.pontoon) probes.push(world(p, p.pontoon.x0, p.pontoon.e * 44));
  zones.push({box, hit});
}
assert.ok(actual < baseline / 10, 'clearance should inspect only local boats');
const trial = await fleet(probes);
for (const {box, hit} of zones) {
  const old = trial.clear(hit, keep);
  assert.ok(old.length >= 4);
  old.forEach(trial.free);
  assert.deepEqual(trial.clear(box.hit, keep, box), old);
  assert.deepEqual(trial.clear(box.hit, keep, box), [], 'already held');
  old.forEach(trial.free);
}
// Moving into a negative cell from a different home cell.
const edge = { x0: -3000, x1: -3000, z0: -1000, z1: -1000 };
trial.steer(0, { x: -3000, z: -1000, yaw: 0 });
assert.deepEqual(trial.clear(() => true, [0], edge), []);
assert.deepEqual(trial.clear(() => true, [], edge), [0]);
trial.free(0);
trial.steer(0, null);
assert.deepEqual(trial.clear(() => true, [], edge), []);
service.dispose();
trial.dispose();
boats.dispose();
console.log({ ports: zones.length, boats: count, baseline, actual, probes: probes.length });
