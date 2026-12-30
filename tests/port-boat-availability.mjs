import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createPortBoats } from '../public/hanriver/port-boats.js';
import { createWear } from '../public/traffic-ext/vehicle-wear.js';

const bytes = readFileSync('public/data/port-boats.bin');
const { fetch, __game, __koopWear } = globalThis;
const wear = globalThis.__koopWear = createWear();
globalThis.__game = { streamer: { hasTerrainAt: () => true }, coverAt: () => 3 };
globalThis.fetch = async () => new Response(bytes);
const scene = new THREE.Scene();
const boats = createPortBoats({ THREE, scene, assetUrl: path => path });
try {
  await new Promise(resolve => setImmediate(resolve));
  const [first, next] = boats.nearest(0, 300000, 2);
  const { x, z, i } = first;
  const id = 'port-' + i;
  boats.update(1, first, 'noon');
  assert.equal(boats.near(x, z, 8)?.i, i);
  const damage = percent => {
    wear.collide({ id, x, y: 0, z, fx: 0, fz: 1, craft: 'fishingBoat' }, percent, 7);
    wear.tick(1 / 60);
  };
  damage(80);
  assert.ok(wear.pace(id) > 0 && wear.pace(id) < 1);
  assert.equal(boats.nearest(x, z)[0].i, i, 'a slow boat can still work');
  damage(20);
  assert.equal(wear.pace(id), 0);
  assert.notEqual(boats.near(x, z, 8)?.i, i);
  assert.equal(boats.nearest(0, 300000)[0].i, next.i, 'the fishing job must skip a wreck');
  for (const n of [1, 14, 33]) {
    assert.ok(!boats.nearest(x, z, n).some(b => b.i === i));
    assert.deepEqual(boats.nearest(x, z, n, (u, v) => u === x && v === z), []);
  }
  wear.tick(300);
  assert.equal(wear.pace(id), 1);
  assert.equal(boats.nearest(x, z)[0].i, i, 'a replacement can work from the same berth');
  assert.equal(boats.near(x, z, 8)?.i, i);
  boats.take(i);
  assert.notEqual(boats.near(x, z, 8)?.i, i);
  assert.notEqual(boats.nearest(x, z)[0].i, i, 'the berth is still taken');
  boats.free(i);
  boats.update(1, first, 'noon');
  assert.equal(boats.nearest(x, z)[0].i, i);
  assert.equal(boats.near(x, z, 8)?.i, i);
} finally {
  boats.dispose();
  Object.assign(globalThis, { fetch, __game, __koopWear });
}
