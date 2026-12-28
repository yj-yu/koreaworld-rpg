import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { toXZ } from '../scripts/bake-farm-regions.mjs';
import { readFarmDistricts } from '../public/nature/farm-districts.js';
import { CELL, regionAt } from '../public/nature/farmland-plan.js';
import { createFarmland } from '../public/nature/farmland.js';
import { createPaddies } from '../public/countryside/paddy/index.js';
import { KEPT } from '../public/countryside/paddy/blocks.js';
import { SIDE, firstBlock } from '../public/countryside/paddy/uniforms.js';

const data = JSON.parse(readFileSync('public/data/nature/farmland.json'));
const turn = () => new Promise(resolve => setImmediate(resolve));

function visit(t, x, z) {
  const scene = new THREE.Scene(), frames = new Map();
  let id = 0;
  const map = new Uint32Array(SIDE * SIDE / 2);
  globalThis.__koopPaddy = { uPad: { value: new Float32Array(8) }, uPadMap: { value: map }, uPadLook: { value: new Uint32Array(56) } };
  globalThis.__game = { streamer: { collider: { extra: [] }, roadWaysAround: () => [] } };
  globalThis.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  globalThis.cancelAnimationFrame = n => frames.delete(n);
  function draw(limit = 2000) {
    for (let n = 0; n < limit && frames.size; n++) {
      const [key, fn] = frames.entries().next().value;
      frames.delete(key);
      fn();
    }
    if (limit > 1) assert.equal(frames.size, 0);
  }
  const env = {
    THREE, xz: toXZ, H: () => 4, cover: () => 11, free: () => true, low: true, day: 215,
    county: (a, b) => regionAt(data, a, b),
  };
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  const paddies = createPaddies(env, scene);
  function tick(px = x, y = 100) {
    paddies.tick(px, z, null, y);
    const k = (j - firstBlock(z, CELL)) * SIDE + i - firstBlock(px, CELL);
    return map[k >> 1] >>> (16 * (k % 2)) & 65535;
  }
  t.after(() => {
    paddies.dispose();
    delete globalThis.__koopPaddy;
    delete globalThis.__game;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  return { scene, env, key: i + ',' + j, frames, draw, tick, paddies };
}

test('late county map preserves an occupied field, then retires the rice shader when the grower replaces it', async t => {
  const x = -9960, z = 160440; // 서천군 nearest centre, 부여군 in the district file
  const { scene, env, key, draw, tick } = visit(t, x, z);
  const bytes = inflateSync(readFileSync('public/data/nature/farm-districts.bin'));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gate = Promise.withResolvers();
  env.json = async file => file.endsWith('salt-pans.json') ? JSON.parse(readFileSync('public/data/nature/salt-pans.json')) : data;
  env.unzip = () => gate.promise;
  const layer = createFarmland(env, scene);
  const { blocks } = scene.userData.farms;
  layer.tick(x, z, () => true);
  await turn();
  layer.tick(x, z, () => true);
  draw();
  const old = blocks.get(key);
  assert.equal(old.farm, 'rice');
  const rice = tick();
  assert(rice > KEPT);

  gate.resolve(buffer);
  await turn();
  const district = readFarmDistricts(buffer, data, CELL);
  env.county = (a, b) => regionAt(data, a, b, district);
  layer.tick(x, z, () => true);
  draw();
  assert.equal(blocks.get(key), old);
  assert.equal(tick(), rice);
  const away = x + 3 * CELL;
  layer.tick(away, z, () => true);
  draw();
  assert.equal(blocks.get(key).farm, 'tunnels');
  assert.equal(tick(away), KEPT);
  layer.dispose();
  assert.equal(tick(away), 0);
});

test('Muan dry fields refresh both cached exclusions and row angles at the same address', t => {
  const { scene, key, tick, env } = visit(t, ...toXZ(34.99, 126.48));
  const blocks = new Map();
  scene.userData.farms = { blocks };
  let directions = 0;
  scene.userData.farms.direction = () => { directions++; return 0; };
  blocks.set(key, { farm: 'tunnels' });
  assert.equal(tick(), KEPT);
  blocks.set(key, { farm: 'film' });
  const film = tick();
  assert(film > KEPT);
  const county = t.mock.method(env, 'county');
  for (let n = 0; n < 10; n++) assert.equal(tick(), film);
  assert.equal(directions, 1);
  assert.equal(county.mock.callCount(), 10, 'only the far-field profile is read each tick');
  blocks.set(key, { farm: 'film', angle: .8 });
  const rotated = tick();
  assert(rotated > KEPT && rotated !== film);
  blocks.set(key, { farm: 'orchard' });
  assert.equal(tick(), KEPT);
  blocks.delete(key);
  assert.equal(tick(), 0);
  delete scene.userData.farms;
  assert.equal(tick(), 0);
});

test('a queued low-detail plant job cannot restore retired rice after the land changes', t => {
  const x = -9960;
  const { scene, frames, tick, key, draw, paddies } = visit(t, x, 160440);
  const blocks = new Map([[key, { farm: 'rice', angle: 0 }]]);
  scene.userData.farms = { blocks };
  let clock = 0;
  t.mock.method(performance, 'now', () => clock += 2);
  tick(x, 4);
  draw(1);
  assert.equal(frames.size, 1);
  blocks.set(key, { farm: 'tunnels', angle: 0 });
  assert.equal(tick(x, 4), KEPT);
  assert.equal(frames.size, 1);
  draw();
  assert.equal(paddies.stats.plants, 0);
  assert.equal(scene.children.length, 0);
  blocks.set(key, { farm: 'rice', angle: 0 });
  tick(x, 4);
  draw();
  assert(paddies.stats.plants > 0);
  assert.equal(scene.children.length, 1);
  blocks.clear();
  tick(x, 4);
  draw();
  assert.equal(scene.children.length, 0);
});
